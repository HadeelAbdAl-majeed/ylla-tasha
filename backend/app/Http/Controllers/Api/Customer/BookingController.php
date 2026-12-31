<?php
namespace App\Http\Controllers\Api\Customer;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\AvailabilitySlot;
use Illuminate\Database\Eloquent\Builder;
use App\Services\Booking\BookingService;
use Illuminate\Http\Request;
class BookingController extends Controller
{
    public function __construct(private BookingService $service) {}
    private function query(Request $r) { return Booking::query()->where('user_id',$r->user()->id); }
    // Limit historical booking relations to the fields required by the customer's account.
    private function details(Builder $query): Builder
    {
        return $query->withExists('reviews')->with([
            'availabilitySlot:id,service_id,starts_at,ends_at',
            'availabilitySlot.service'=>fn($q)=>$q->withTrashed()->select('id','business_id','category_id','name_en','name_ar','pricing_unit'),
            'availabilitySlot.service.category:id,name_en,name_ar',
            'availabilitySlot.service.business'=>fn($q)=>$q->withTrashed()->select('id','location_id','name_en','name_ar'),
            'availabilitySlot.service.business.location:id,name_en,name_ar',
        ]);
    }

    private function filtered(Builder $query, string $filter, $now): Builder
    {
        return match ($filter) {
            'upcoming' => $query->where('status','confirmed')->whereHas('availabilitySlot',fn($q)=>$q->where('ends_at','>',$now)),
            'pending' => $query->where('status','pending_payment')->where('expires_at','>',$now)
                ->whereHas('availabilitySlot',fn($q)=>$q->where('starts_at','>',$now)),
            'completed' => $query->where('status','completed'),
            default => $query,
        };
    }

    private function display(Booking $item, $now): array
    {
        $slot=$item->availabilitySlot;
        $status=$item->status;
        if ($status==='pending_payment' && (!$item->expires_at || $item->expires_at->lte($now)
            || !$slot || $slot->starts_at->lte($now))) $status='expired';
        return $item->toArray()+['display_status'=>$status,
            'can_review'=>$status==='completed' && !$item->reviews_exists];
    }

    public function index(Request $r)
    {
        $input=$r->validate(['filter'=>'sometimes|in:all,upcoming,pending,completed','dashboard'=>'sometimes|boolean']);
        $now=now();
        $filter=$input['filter']??'all';
        $base=$this->query($r);
        $list=$this->details($this->filtered(clone $base,$filter,$now));
        if ($filter==='upcoming') {
            $list->orderBy(AvailabilitySlot::select('starts_at')->whereColumn('availability_slots.id','bookings.availability_slot_id'))->orderBy('id');
        } else $list->latest('id');
        $page=$list->paginate(15)->through(fn(Booking $item)=>$this->display($item,$now));
        $result=['success'=>true,'data'=>$page];
        if ($r->boolean('dashboard')) {
            $summary=[];
            foreach (['upcoming','pending','completed'] as $key) {
                $summary[$key]=$this->filtered(clone $base,$key,$now)->count();
            }
            $upcoming=$this->details($this->filtered(clone $base,'upcoming',$now))
                ->orderBy(AvailabilitySlot::select('starts_at')->whereColumn('availability_slots.id','bookings.availability_slot_id'))->orderBy('id')->limit(3)->get();
            $pending=$this->details($this->filtered(clone $base,'pending',$now))->orderBy('expires_at')->orderBy('id')->limit(3)->get();
            $recent=$this->details($this->filtered(clone $base,'completed',$now))->latest('id')->limit(1)->get();
            $result['dashboard']=[
                'summary'=>$summary,
                'upcoming'=>$upcoming->map(fn(Booking $item)=>$this->display($item,$now))->values(),
                'pending'=>$pending->map(fn(Booking $item)=>$this->display($item,$now))->values(),
                'recent'=>$recent->map(fn(Booking $item)=>$this->display($item,$now))->values(),
            ];
        }
        return response()->json($result);
    }

    public function show(Request $r,int $booking) {
        $item=$this->details($this->query($r))->findOrFail($booking);
        $now=now();
        $data=$this->display($item,$now);
        $canCancel=in_array($data['display_status'],['pending_payment','confirmed'],true)
            && !$item->checked_in_at && $item->availabilitySlot && $item->availabilitySlot->starts_at->gt($now)
            && empty($item->cancellation_policy_snapshot)
            && !$item->payments()->whereIn('status',['pending','paid','partially_refunded'])->exists();
        return response()->json(['success'=>true,'data'=>$data+[
            'sandbox_payment_available'=>app()->environment(['local','testing']),
            'can_cancel'=>$canCancel,
        ]]);
    }
    public function cancel(Request $r,int $booking) { $v=$r->validate(['reason'=>'nullable|string|max:1000']); return response()->json(['success'=>true,'data'=>$this->service->change($r->user(),$booking,'cancel',false,$v['reason']??null)]); }
    private function input(Request $r): array { return $r->validate(['availability_slot_id'=>'required|integer|min:1','quantity'=>'required|integer|min:1|max:1000','offer_id'=>'nullable|integer|min:1']); }
    public function preview(Request $r) { return response()->json(['success'=>true,'data'=>$this->service->quote($r->user(),$this->input($r))]); }
    public function store(Request $r) {
        $input=$this->input($r);
        $checkout=$r->validate([
            'checkout_key'=>'required_with:expected_quote|uuid',
            'expected_quote'=>'required_with:checkout_key|string|regex:/^[a-f0-9]{64}$/D',
        ]);
        return response()->json(['success'=>true,'data'=>$this->service->quote($r->user(),$input+$checkout,true)],201);
    }
}
