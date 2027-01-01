<?php
namespace App\Http\Controllers\Api\Community;
use App\Http\Controllers\Controller;
use App\Models\{Trip,TripParticipant,User,Business,Category,Location};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class TripController extends Controller
{
    private function result($data, int $status=200) { return response()->json(['success'=>true,'data'=>$data],$status); }
    private function visible() {
        return Trip::discoverable()->whereHas('organizer',fn($q)=>$q->where('role','customer')->where('status','active'))->where(fn($q)=>$q->whereNull('category_id')->orWhereHas('category',fn($q)=>$q->where('is_active',true)))->where(fn($q)=>$q->whereNull('business_id')->orWhereHas('business',fn($q)=>$q->where('status','active')->whereHas('category',fn($q)=>$q->where('is_active',true))->where(fn($q)=>$q->where('type','public_place')->orWhere(fn($q)=>$q->where('type','commercial')->where('verification_status','approved')->whereHas('owner',fn($q)=>$q->where('role','customer')->where('status','active')->where('owner_status','approved'))))));
    }
    private function cards($q, bool $withMedia=true) {
        $q=$q->withCount('acceptedParticipants')->with(['organizer:id,first_name,last_name','location:id,name_en,name_ar','category:id,name_en,name_ar','business:id,type,verification_status']);
        return $withMedia ? $q->with('primaryMedia') : $q;
    }
    private function card(Trip $t, bool $admin = false) {
        $data=$t->toArray(); $media=$t->primaryMedia;
        $data['approved_provider'] = $t->business?->type === 'commercial' && $t->business?->verification_status === 'approved';
        unset($data['business']);
        $data['primary_media']=$media ? ['id'=>$media->id,'url'=>$media->url,'media_type'=>$media->media_type,'alt_text_en'=>$media->alt_text_en,'alt_text_ar'=>$media->alt_text_ar,'is_primary'=>$media->is_primary] : null;
        // Do not send full surnames to public trip browsers.
        if (!$admin && isset($data['organizer'])) unset($data['organizer']['last_name']);
        return $data+['remaining_seats'=>$t->remaining_seats];
    }
    // Include cities and districts under the selected governorate.
    private function locationIds(int $id): array
    {
        $ids = [$id];
        $front = [$id];
        while ($front) {
            $front = array_values(array_diff(Location::whereIn('parent_id', $front)->pluck('id')->all(), $ids));
            $ids = array_merge($ids, $front);
        }
        return $ids;
    }

    public function index(Request $r)
    {
        $f = $r->validate([
            'q'=>'sometimes|string|max:100', 'location_id'=>'sometimes|integer|min:1',
            'category_id'=>'sometimes|integer|min:1', 'budget'=>'sometimes|numeric|min:0|max:999999999',
            'from'=>'sometimes|date_format:Y-m-d|before:2038-01-01',
            'to'=>'sometimes|date_format:Y-m-d|before:2038-01-01',
            'audience'=>'sometimes|in:anyone,women,men,families', 'age'=>'sometimes|integer|min:18|max:99',
            'sort'=>'sometimes|in:soonest,latest,price_asc', 'posted_by'=>'sometimes|in:member,provider',
            'per_page'=>'sometimes|integer|min:1|max:50', 'page'=>'sometimes|integer|min:1|max:10000',
        ]);
        abort_if(isset($f['from'],$f['to']) && $f['from'] > $f['to'], 422, 'Invalid date range.');
        $q = $this->cards($this->visible());
        if (isset($f['location_id'])) $q->whereIn('location_id', $this->locationIds($f['location_id']));
        if (isset($f['category_id'])) $q->where('category_id', $f['category_id']);
        if (isset($f['budget'])) $q->where('estimated_cost','<=',$f['budget']);
        if (isset($f['q'])) $q->whereRaw("title LIKE ? ESCAPE '!'",['%'.str_replace(['!','%','_'],['!!','!%','!_'],$f['q']).'%']);
        // Dates are calendar days in Jordan, not in the visitor's browser timezone.
        $zone = config('app.timezone');
        if (isset($f['from'])) $q->where('starts_at','>=',\Carbon\CarbonImmutable::createFromFormat('!Y-m-d',$f['from'],'Asia/Amman')->setTimezone($zone));
        if (isset($f['to'])) $q->where('starts_at','<',\Carbon\CarbonImmutable::createFromFormat('!Y-m-d',$f['to'],'Asia/Amman')->addDay()->setTimezone($zone));
        if (($f['posted_by'] ?? null) === 'member') $q->where(fn($q)=>$q->whereNull('business_id')->orWhereHas('business',fn($q)=>$q->where('type','public_place')));
        if (($f['posted_by'] ?? null) === 'provider') {
            $q->whereHas('business', fn($q) => $q->where('type','commercial')->where('verification_status','approved'));
        }
        if (isset($f['audience'])) $q->where('audience',$f['audience']);
        if (isset($f['age'])) {
            $q->where(fn($q)=>$q->whereNull('min_age')->orWhere('min_age','<=',$f['age']))
              ->where(fn($q)=>$q->whereNull('max_age')->orWhere('max_age','>=',$f['age']));
        }
        match ($f['sort'] ?? 'soonest') {
            'latest' => $q->orderByDesc('created_at'),
            'price_asc' => $q->orderBy('estimated_cost'),
            default => $q->orderBy('starts_at'),
        };
        return $this->result($q->orderBy('id')->paginate($f['per_page']??15)->through(fn($t)=>$this->card($t)));
    }
    public function show(int $trip) { return $this->result($this->card($this->cards($this->visible())->findOrFail($trip))); }
    public function customerShow(Request $r,int $trip) {
        $id=$r->user()->id;
        $t=$this->cards(Trip::query())->findOrFail($trip);
        $own=(int)$t->organizer_id===(int)$id;
        $participation=$t->participants()->where('user_id',$id)->first();
        $visible=$this->visible()->whereKey($trip)->exists();
        abort_unless($own || $participation || $visible,404);
        $upcoming=in_array($t->status,['open','full'],true) && $t->starts_at->isFuture();
        $active=$own && $t->participants()->whereIn('status',['pending','accepted'])->exists();
        return $this->result($this->card($t)+[
            'is_organizer'=>$own,
            'pending_requests_count'=>$own && $upcoming ? $t->pendingParticipants()->count() : 0,
            'participation_status'=>$participation?->status,
            'can_join'=>!$own && !$participation && $visible && $t->remaining_seats>0,
            'can_save'=>$visible,
            'can_edit'=>$own && $upcoming && $t->business_id===null && !$active,
            'can_decide'=>$own && $upcoming,
            'can_cancel'=>$own && $upcoming,
            'can_complete'=>$own && in_array($t->status,['open','full'],true) && $t->ends_at && $t->ends_at->lte(now()),
            'can_withdraw'=>!$own && $upcoming && ($participation?->is_withdrawable ?? false),
        ]);
    }
    public function mine(Request $r) { return $this->result($this->cards(Trip::where('organizer_id',$r->user()->id))->withCount('pendingParticipants')->latest('id')->paginate(15)->through(fn($t)=>$this->card($t))); }
    public function joined(Request $r) {
        return $this->result(TripParticipant::where('user_id',$r->user()->id)->with(['trip'=>fn($q)=>$this->cards($q)])->latest('id')->paginate(15)->through(function($m) {
            $data=$m->toArray(); $data['trip']=$m->trip ? $this->card($m->trip) : null;
            return $data;
        }));
    }
    private function actor(Request $r, string $role='customer') { $u=User::lockForUpdate()->findOrFail($r->user()->id); abort_unless($u->role===$role && $u->status==='active',403); return $u; }
    private function fields(Request $r) {
        $fields=$r->validate(['title'=>'required|string|max:200','description'=>'required|string|max:5000','meeting_point'=>'required|string|max:255','location_id'=>'required|integer|exists:locations,id','category_id'=>['nullable','integer',Rule::exists('categories','id')->where('is_active',true)],'business_id'=>'prohibited','starts_at'=>'required|date|after:now|before:2038-01-01','ends_at'=>'required|date|after:starts_at|before:2038-01-01','max_participants'=>'required|integer|min:1|max:100','estimated_cost'=>'required|numeric|decimal:0,3|min:0|max:999999999.999','organizer_id'=>'prohibited','status'=>'prohibited','audience'=>'sometimes|in:anyone,women,men,families','min_age'=>'nullable|integer|min:18|max:99','max_age'=>'nullable|integer|min:18|max:99','cost_basis'=>'sometimes|in:estimate,per_person,shared_total']);
        abort_if(isset($fields['min_age'],$fields['max_age']) && $fields['min_age'] > $fields['max_age'], 422, 'Invalid age range.');
        foreach (['starts_at','ends_at'] as $key) $fields[$key]=\Illuminate\Support\Carbon::parse($fields[$key])->setTimezone(config('app.timezone'))->toDateTimeString();
        return $fields;
    }
    public function store(Request $r) {
        $f=$this->fields($r);
        return DB::transaction(function()use($r,$f){ $u=$this->actor($r); $t=new Trip; $t->forceFill($f+['organizer_id'=>$u->id,'status'=>'open','business_id'=>null])->save(); return $this->result($t,201); },3);
    }
    private function owned(User $u,int $id) { return Trip::where('organizer_id',$u->id)->lockForUpdate()->findOrFail($id); }
    private function upcoming(Trip $t) { abort_unless(in_array($t->status,['open','full'],true)&&$t->starts_at->isFuture(),409,'Trip is not editable.'); }
    public function update(Request $r,int $trip) {
        $f=$this->fields($r);
        return DB::transaction(function()use($r,$trip,$f){ $t=$this->owned($this->actor($r),$trip); $this->upcoming($t); abort_if($t->business_id!==null,409); abort_if($t->participants()->whereIn('status',['pending','accepted'])->exists(),409,'Active requests prevent changes.'); $t->fill($f)->save(); return $this->result($t); },3);
    }
    public function join(Request $r,int $trip) {
        $f=$r->validate(['message'=>'nullable|string|max:1000','preferences_confirmed'=>'sometimes|accepted']);
        return DB::transaction(function()use($r,$trip,$f){ $u=$this->actor($r); $t=Trip::lockForUpdate()->findOrFail($trip); abort_if($t->organizer_id===$u->id,409); abort_unless($t->status==='open'&&$t->starts_at->isFuture(),409); $this->visible()->findOrFail($trip);
            $restricted = $t->audience !== 'anyone' || $t->min_age !== null || $t->max_age !== null;
            // Audience membership is self-declared; never imply identity or gender verification.
            abort_if($restricted && empty($f['preferences_confirmed']),422,'Confirm the participation preferences.');
            if ($u->date_of_birth && ($t->min_age !== null || $t->max_age !== null)) {
                $age = $u->date_of_birth->age;
                abort_if(($t->min_age !== null && $age < $t->min_age) || ($t->max_age !== null && $age > $t->max_age),422,'Age does not match trip preferences.');
            }
            abort_if($t->acceptedParticipants()->count()>=$t->max_participants,409); abort_if($t->participants()->where('user_id',$u->id)->exists(),409,'Request already exists.'); $m=new TripParticipant; $m->forceFill(['trip_id'=>$trip,'user_id'=>$u->id,'status'=>'pending','message'=>$f['message']??null])->save(); return $this->result($m,201); },3);
    }
    public function participants(Request $r,int $trip) { $t=Trip::where('organizer_id',$r->user()->id)->findOrFail($trip); return $this->result($t->participants()->with('user:id,first_name,last_name')->orderByRaw("CASE WHEN status = 'pending' THEN 0 ELSE 1 END")->latest('id')->paginate(15)); }
    private function sync(Trip $t) { $t->forceFill(['status'=>$t->acceptedParticipants()->count()>=$t->max_participants?'full':'open'])->save(); }
    public function decide(Request $r,int $trip,int $participant) {
        $f=$r->validate(['status'=>'required|in:accepted,rejected']);
        return DB::transaction(function()use($r,$trip,$participant,$f){ $t=$this->owned($this->actor($r),$trip); $this->upcoming($t); $m=$t->participants()->lockForUpdate()->findOrFail($participant); abort_unless($m->status==='pending',409); if($f['status']==='accepted'){ abort_if($t->acceptedParticipants()->count()>=$t->max_participants,409,'Trip is full.'); abort_unless(User::where('role','customer')->where('status','active')->whereKey($m->user_id)->exists(),409); } $m->forceFill(['status'=>$f['status'],'responded_at'=>now()])->save(); $this->sync($t); return $this->result($m); },3);
    }
    public function withdraw(Request $r,int $trip) {
        return DB::transaction(function()use($r,$trip){ $u=$this->actor($r); $t=Trip::lockForUpdate()->findOrFail($trip); $this->upcoming($t); $m=$t->participants()->where('user_id',$u->id)->lockForUpdate()->firstOrFail(); abort_unless($m->is_withdrawable,409); $m->forceFill(['status'=>'withdrawn','responded_at'=>now()])->save(); $this->sync($t); return $this->result($m); },3);
    }
    private function close(Trip $t,string $status) { abort_unless(in_array($t->status,['open','full'],true),409); $t->forceFill(['status'=>$status])->save(); $t->pendingParticipants()->update(['status'=>'rejected','responded_at'=>now()]); return $this->result($t); }
    public function cancel(Request $r,int $trip) { return DB::transaction(function()use($r,$trip){ $t=$this->owned($this->actor($r),$trip); $this->upcoming($t); return $this->close($t,'cancelled'); },3); }
    public function complete(Request $r,int $trip) { return DB::transaction(function()use($r,$trip){ $t=$this->owned($this->actor($r),$trip); abort_unless($t->ends_at && $t->ends_at->lte(now()),409); return $this->close($t,'completed'); },3); }
    public function adminIndex(Request $r) {
        $f=$r->validate(['status'=>'sometimes|in:open,full,completed,cancelled','location_id'=>'sometimes|integer|min:1',
            'organizer_id'=>'sometimes|integer|min:1','search'=>'sometimes|string|max:200',
            'per_page'=>'sometimes|integer|in:10,15,25,50','page'=>'sometimes|integer|min:1']);
        $q=Trip::query();
        foreach(['status','location_id','organizer_id'] as $key) if(isset($f[$key])) $q->where($key,$f[$key]);
        if(isset($f['search'])) $q->whereRaw("title LIKE ? ESCAPE '!'",['%'.str_replace(['!','%','_'],['!!','!%','!_'],trim($f['search'])).'%']);
        return $this->result($this->cards($q)->withCount('pendingParticipants')->latest('id')->paginate($f['per_page']??15));
    }
    public function adminCancel(Request $r,int $trip) { return DB::transaction(function()use($r,$trip){ $this->actor($r,'admin'); return $this->close(Trip::lockForUpdate()->findOrFail($trip),'cancelled'); },3); }
}
