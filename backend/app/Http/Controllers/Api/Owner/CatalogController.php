<?php
namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\{Business, Service, AvailabilitySlot, Offer, Media};
use App\Services\Owner\BusinessAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{DB, Storage};
use Illuminate\Validation\Rule;
use Illuminate\Support\Carbon;

class CatalogController extends Controller
{
    public function __construct(private BusinessAccess $access) {}

    // Resolve every resource through its owned parent.
    private function context(Request $request, bool $write = false): array
    {
        $owner = $write ? $this->access->lockOwner($request->user()) : $request->user();
        $business = $this->access->find($owner, (int) $request->route('business'), $write);
        if ($write) {
            abort_if(in_array($business->status, ['suspended','archived']) || $business->verification_status === 'suspended', 409);
        }
        $service = null;
        if ($request->route('service')) {
            $query = $business->services();
            if ($write) $query->lockForUpdate();
            $service = $query->findOrFail($request->route('service'));
        }
        $kind = $request->route('kind');
        $query = match ($kind) {
            'services' => $business->services(),
            'slots' => AvailabilitySlot::where('service_id', $service->id),
            'offers' => $business->offers(),
            'media' => ($service ?? $business)->media(),
            default => abort(404),
        };
        return [$business, $service, $kind, $query];
    }

    public function index(Request $request)
    {
        [, , $kind, $query] = $this->context($request);
        $data = $query->latest('id')->paginate(20);
        if ($kind === 'media') $data->getCollection()->each(fn($m) => $m->append('url'));
        return response()->json(['success'=>true,'data'=>$data]);
    }

    public function show(Request $request)
    {
        [, , $kind, $query] = $this->context($request);
        $record = $query->findOrFail($request->route('record'));
        if ($kind === 'media') $record->append('url');
        return response()->json(['success'=>true,'data'=>$record]);
    }

    public function save(Request $request)
    {
        $path = null;
        try {
            $record = DB::transaction(function () use ($request, &$path) {
                [$business, $service, $kind, $query] = $this->context($request, true);
                $id = $request->route('record');
                $record = $id ? $query->lockForUpdate()->findOrFail($id) : match ($kind) {
                    'services' => new Service(), 'slots' => new AvailabilitySlot(),
                    'offers' => new Offer(), 'media' => new Media(),
                };
                $request->validate(['business_id'=>'prohibited','owner_id'=>'prohibited','mediable_id'=>'prohibited','mediable_type'=>'prohibited','file_path'=>'prohibited']);
                $ready = $business->status === 'active' && $business->verification_status === 'approved';
                if ($kind === 'services') {
                    $data = $request->validate([
                        'name_en'=>'required|string|max:200','name_ar'=>'nullable|string|max:200',
                        'description_en'=>'nullable|string|max:5000','description_ar'=>'nullable|string|max:5000',
                        'category_id'=>['nullable','integer',Rule::exists('categories','id')->where('is_active',true)],
                        'type'=>'required|in:accommodation,dining,activity,event,local_experience,other',
                        'price'=>'required|numeric|decimal:0,3|min:0|max:999999999.999',
                        'pricing_unit'=>'required|in:per_person,per_group,per_hour,per_day,per_night,per_unit,fixed',
                        'payment_type'=>'required|in:full_payment,deposit,pay_on_arrival,free_reservation',
                        'deposit_amount'=>'nullable|required_if:payment_type,deposit|numeric|decimal:0,3|min:0|max:999999999.999',
                        'duration_minutes'=>'nullable|integer|min:1|max:4294967295','capacity'=>'nullable|integer|min:1|max:4294967295',
                        'minimum_notice_minutes'=>'required|integer|min:0|max:4294967295','environment'=>'required|in:indoor,outdoor,mixed',
                        'is_bookable'=>'required|boolean','status'=>'required|in:active,inactive,archived','service_id'=>'prohibited',
                    ]);
                    $free = $data['payment_type'] === 'free_reservation';
                    abort_if($free ? (float)$data['price'] !== 0.0 : (float)$data['price'] <= 0, 422, 'Invalid price for payment type.');
                    if ($data['payment_type'] === 'deposit') abort_if($data['deposit_amount'] <= 0 || $data['deposit_amount'] >= $data['price'],422,'Invalid deposit.');
                    else $data['deposit_amount'] = null;
                    abort_if($data['status'] === 'active' && !$ready,409,'Activate the verified business first.');
                    $record->fill($data); $record->business_id = $business->id; $record->status = $data['status'];
                    if ($id && AvailabilitySlot::where('service_id',$id)->exists()) {
                        abort_if($record->isDirty(['price','payment_type','deposit_amount','pricing_unit','capacity']),409,'Remove unused slots before changing pricing or capacity.');
                    }
                } elseif ($kind === 'slots') {
                    $data = $request->validate([
                        'starts_at'=>'required|date|after:now','ends_at'=>'required|date|after:starts_at',
                        'capacity'=>'required|integer|min:1|max:4294967295','price_override'=>'nullable|numeric|decimal:0,3|min:0|max:999999999.999',
                        'status'=>'required|in:available,blocked,closed','service_id'=>'prohibited',
                    ]);
                    abort_if($data['status']==='available' && (!$ready || $service->status!=='active' || !$service->is_bookable),409,'Service is not bookable.');
                    abort_if($service->capacity !== null && $data['capacity'] > $service->capacity,422,'Capacity exceeds service limit.');
                    if (isset($data['price_override'])) {
                        $price = (float)$data['price_override'];
                        abort_if($service->payment_type==='free_reservation' ? $price!==0.0 : $price<=0,422,'Invalid override.');
                        abort_if($service->payment_type==='deposit' && $price <= $service->deposit_amount,422,'Override must exceed deposit.');
                    }
                    abort_if(AvailabilitySlot::where('service_id',$service->id)->when($id,fn($q)=>$q->where('id','!=',$id))->where('starts_at','<',Carbon::parse($data['ends_at']))->where('ends_at','>',Carbon::parse($data['starts_at']))->exists(),409,'Overlapping slot.');
                    $record->fill($data); $record->service_id=$service->id;
                    if ($id && $record->bookings()->exists()) abort_if($record->isDirty(),409,'Booked slots cannot be modified.');
                } elseif ($kind === 'offers') {
                    $data = $request->validate([
                        'service_id'=>'nullable|integer','title_en'=>'required|string|max:200','title_ar'=>'nullable|string|max:200',
                        'description_en'=>'nullable|string|max:5000','description_ar'=>'nullable|string|max:5000',
                        'offer_type'=>'required|in:last_minute,weekday,group,seasonal,family,early_bird,limited,bundle',
                        'discount_type'=>'required|in:percentage,fixed_amount','discount_value'=>'required|numeric|decimal:0,3|gt:0|max:999999999.999',
                        'starts_at'=>'required|date','ends_at'=>'required|date|after:starts_at','minimum_quantity'=>'required|integer|min:1|max:4294967295',
                        'usage_limit'=>'nullable|integer|min:1|max:4294967295','status'=>'required|in:draft,active,inactive',
                    ]);
                    $target = isset($data['service_id']) ? $business->services()->findOrFail($data['service_id']) : null;
                    abort_if($data['discount_type']==='percentage' && $data['discount_value']>100,422,'Invalid percentage.');
                    if ($data['discount_type']==='fixed_amount') abort_if(!$target || $data['discount_value'] >= $target->price,422,'Fixed discounts require a service and must be below its price.');
                    abort_if($data['status']==='active' && (!$ready || Carbon::parse($data['ends_at'])->lte(now()) || ($target && ($target->status!=='active' || !$target->is_bookable || $target->payment_type==='free_reservation'))),409,'Offer cannot be activated.');
                    $record->fill($data); $record->business_id=$business->id; $record->status=$data['status'];
                    if ($id && ($record->bookings()->exists() || $record->advertisements()->exists() || $record->aiPlanItems()->exists())) abort_if($record->isDirty(array_diff(array_keys($data),['status'])),409,'Referenced offer terms are locked.');
                } else {
                    $data = $request->validate([
                        'file'=>$id?'prohibited':'required|image|mimes:jpg,jpeg,png,webp|max:5120|dimensions:max_width=4096,max_height=4096',
                        'alt_text_en'=>'nullable|string|max:255','alt_text_ar'=>'nullable|string|max:255','sort_order'=>'nullable|integer|min:0|max:4294967295','is_primary'=>'sometimes|boolean','media_type'=>'prohibited',
                    ]);
                    $parent=$service ?? $business;
                    if (!$id) {
                        abort_if($parent->media()->count()>=30,409,'Gallery limit reached.');
                        $path=$request->file('file')->store('catalog/'.$parent->getMorphClass().'/'.$parent->id,'public');
                        abort_unless($path,500,'Upload failed.');
                        $record->file_path=$path; $record->media_type='image';
                        $record->mediable_type=$parent->getMorphClass(); $record->mediable_id=$parent->id;
                    }
                    $record->fill(collect($data)->only(['alt_text_en','alt_text_ar','sort_order'])->all());
                    if (array_key_exists('is_primary',$data)) {
                        abort_if($data['is_primary'] && $record->media_type!=='image',422);
                        if ($data['is_primary']) $parent->media()->update(['is_primary'=>false]);
                        $record->is_primary=$data['is_primary'];
                    }
                }
                $record->save();
                return $record->refresh();
            });
        } catch (\Throwable $e) {
            if ($path) Storage::disk('public')->delete($path);
            throw $e;
        }
        if ($record instanceof Media) $record->append('url');
        return response()->json(['success'=>true,'data'=>$record],$request->route('record')?200:201);
    }

    public function destroy(Request $request)
    {
        $path=DB::transaction(function () use ($request) {
            [, , $kind, $query]=$this->context($request,true);
            $record=$query->lockForUpdate()->findOrFail($request->route('record'));
            if ($kind==='services') {
                foreach (['availability_slots','offers','reviews','ai_plan_items'] as $table) abort_if(DB::table($table)->where('service_id',$record->id)->exists(),409,'Related records exist.');
                abort_if($record->media()->exists() || $record->favorites()->exists(),409,'Related records exist.');
            }
            if ($kind==='slots') abort_if($record->bookings()->exists(),409,'Bookings exist.');
            if ($kind==='offers') abort_if($record->bookings()->exists() || $record->advertisements()->exists() || $record->aiPlanItems()->exists(),409,'Related records exist.');
            $path=$kind==='media'?$record->file_path:null;
            $record->delete();
            return $path;
        });
        // Only remove files created by this module, never arbitrary legacy paths.
        if ($path && preg_match('~^catalog/(business|service)/[0-9]+/[A-Za-z0-9]+\.(jpg|jpeg|png|webp)$~D',$path)) Storage::disk('public')->delete($path);
        return response()->json(['success'=>true]);
    }
}