<?php
namespace App\Http\Controllers\Api\Community;
use App\Http\Controllers\Controller;
use App\Models\{Business,Service,Trip,User,Favorite,Review,Report,Booking};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CommunityController extends Controller
{
    private function result($data,int $status=200) { return response()->json(['success'=>true,'data'=>$data],$status); }
    private function businesses() {
        return Business::where('status','active')->whereHas('category',fn($q)=>$q->where('is_active',true))->where(fn($q)=>$q->where('type','public_place')->orWhere(fn($q)=>$q->where('type','commercial')->where('verification_status','approved')->whereHas('owner',fn($q)=>$q->where('role','customer')->where('status','active')->where('owner_status','approved'))));
    }
    private function targetQuery(string $type) {
        return match($type){
            'business'=>$this->businesses(),
            'service'=>Service::where('status','active')->whereIn('business_id',$this->businesses()->select('id'))->where(fn($q)=>$q->whereNull('category_id')->orWhereHas('category',fn($q)=>$q->where('is_active',true))),
            'trip'=>Trip::discoverable()->whereHas('organizer',fn($q)=>$q->where('role','customer')->where('status','active'))->where(fn($q)=>$q->whereNull('category_id')->orWhereHas('category',fn($q)=>$q->where('is_active',true)))->where(fn($q)=>$q->whereNull('business_id')->orWhereIn('business_id',$this->businesses()->select('id'))),
            'review'=>Review::published()->whereIn('business_id',$this->businesses()->select('id')),
            'user'=>User::where('role','customer')->where('status','active'),
            default=>abort(422,'Invalid target.')
        };
    }
    private function target(string $type,int $id) { return $this->targetQuery($type)->findOrFail($id); }
    private function actor(Request $r): User {
        $u=User::lockForUpdate()->findOrFail($r->user()->id);
        abort_unless($u->role==='customer' && $u->status==='active',403); return $u;
    }
    public function favorites(Request $r) {
        $f=$r->validate(['type'=>'sometimes|in:business,service,trip','page'=>'sometimes|integer|min:1|max:10000']);
        $q=Favorite::where('user_id',$r->user()->id);
        if(isset($f['type'])) $q->where('favoritable_type',$f['type']);
        $page=$q->latest('id')->paginate(15);
        $targets=[];
        foreach($page->getCollection()->groupBy('favoritable_type') as $type=>$items) {
            $relations=$type==='service'
                ? ['category:id,name_en,name_ar','business:id,name_en,name_ar,location_id','business.location:id,name_en,name_ar','primaryMedia']
                : ['category:id,name_en,name_ar','location:id,name_en,name_ar','primaryMedia'];
            $models=$this->targetQuery($type)->whereIn('id',$items->pluck('favoritable_id'))->with($relations)->get();
            foreach($models as $m) {
                $target=$m->only(['id','name_en','name_ar','title','price','pricing_unit','estimated_cost']);
                $target['location']=($type==='service' ? $m->business?->location : $m->location)?->only(['id','name_en','name_ar']);
                $target['category']=$m->category?->only(['id','name_en','name_ar']);
                $media=$m->primaryMedia;
                $target['primary_media']=$media ? ['id'=>$media->id,'url'=>$media->url,'media_type'=>$media->media_type,'alt_text_en'=>$media->alt_text_en,'alt_text_ar'=>$media->alt_text_ar,'is_primary'=>$media->is_primary] : null;
                $targets[$type.':'.$m->id]=$target;
            }
        }
        return $this->result($page->through(fn($item)=>$item->only(['id','user_id','favoritable_type','favoritable_id','created_at'])+
            ['target'=>$targets[$item->favoritable_type.':'.$item->favoritable_id]??null]));
    }
    public function favoriteStatus(Request $r) {
        $f=$r->validate(['type'=>'required|in:business,service,trip','ids'=>'required|array|min:1|max:50','ids.*'=>'required|integer|min:1|distinct']);
        $ids=Favorite::where('user_id',$r->user()->id)->where('favoritable_type',$f['type'])
            ->whereIn('favoritable_id',$f['ids'])->pluck('favoritable_id')->map(fn($id)=>(int)$id)->values();
        return $this->result(['saved_ids'=>$ids]);
    }
    public function saveFavorite(Request $r,string $type,int $id) {
        return DB::transaction(function()use($r,$type,$id){
            $u=$this->actor($r); $this->target($type,$id);
            $key=['user_id'=>$u->id,'favoritable_type'=>$type,'favoritable_id'=>$id];
            $item=Favorite::where($key)->first(); if($item) return $this->result($item);
            $item=new Favorite; $item->forceFill($key)->save(); return $this->result($item,201);
        },3);
    }
    public function deleteFavorite(Request $r,string $type,int $id) {
        return DB::transaction(function()use($r,$type,$id){ $u=$this->actor($r); Favorite::where('user_id',$u->id)->where('favoritable_type',$type)->where('favoritable_id',$id)->delete(); return $this->result(null); },3);
    }
    public function reviews(Request $r) {
        $input=$r->validate(['view'=>'sometimes|in:ready,submitted','page'=>'sometimes|integer|min:1|max:10000','service_id'=>'sometimes|integer|min:1']);
        $userId=$r->user()->id;
        // Any prior review (including hidden or removed) consumes the booking's eligibility.
        $ready=Booking::where('user_id',$userId)->where('status','completed')->whereDoesntHave('reviews');
        $submitted=Review::where('user_id',$userId);
        // Scope review history to the requested experience. Booking ownership and
        // completed/unreviewed eligibility remain enforced by the original query.
        if (isset($input['service_id'])) {
            $serviceId = (int) $input['service_id'];
            $ready->whereHas('availabilitySlot', fn($query) => $query->where('service_id', $serviceId));
            $submitted->where('service_id', $serviceId);
        }
        $view=$input['view']??'submitted';
        if ($view==='ready') {
            $page=(clone $ready)->select('id','booking_number','availability_slot_id','status','completed_at')->with([
                'availabilitySlot:id,service_id,starts_at,ends_at',
                'availabilitySlot.service'=>fn($q)=>$q->withTrashed()->select('id','business_id','name_en','name_ar'),
                'availabilitySlot.service.business'=>fn($q)=>$q->withTrashed()->select('id','location_id','name_en','name_ar'),
                'availabilitySlot.service.business.location:id,name_en,name_ar',
            ])->latest('id')->paginate(15);
        } else {
            $page=(clone $submitted)->with([
                'booking'=>fn($q)=>$q->where('user_id',$userId)->select('id','booking_number','availability_slot_id'),
                'booking.availabilitySlot:id,service_id,starts_at,ends_at',
                'service'=>fn($q)=>$q->withTrashed()->select('id','name_en','name_ar'),
                'business'=>fn($q)=>$q->withTrashed()->select('id','location_id','name_en','name_ar'),
                'business.location:id,name_en,name_ar',
            ])->latest('id')->paginate(15);
        }
        return response()->json(['success'=>true,'data'=>$page,'summary'=>[
            'ready'=>$view==='ready'?$page->total():$ready->count(),
            'submitted'=>$view==='submitted'?$page->total():$submitted->count(),
        ]]);
    }
    public function createReview(Request $r,int $booking) {
        $f=$r->validate(['rating'=>'required|integer|min:1|max:5','comment'=>'nullable|string|max:3000']);
        return DB::transaction(function()use($r,$booking,$f){
            $u=$this->actor($r); $b=Booking::where('user_id',$u->id)->lockForUpdate()->findOrFail($booking);
            abort_unless($b->status==='completed',409,'Booking must be completed.');
            abort_if(Review::where('booking_id',$b->id)->exists(),409,'Booking already reviewed.');
            $s=$b->availabilitySlot->service()->withTrashed()->firstOrFail();
            $review=new Review; $review->forceFill($f+['user_id'=>$u->id,'booking_id'=>$b->id,'business_id'=>$s->business_id,'service_id'=>$s->id,'status'=>'published'])->save();
            return $this->result($review,201);
        },3);
    }
    public function updateReview(Request $r,int $review) {
        $f=$r->validate(['rating'=>'required|integer|min:1|max:5','comment'=>'nullable|string|max:3000']);
        return DB::transaction(function()use($r,$review,$f){ $u=$this->actor($r); $m=Review::where('user_id',$u->id)->lockForUpdate()->findOrFail($review); abort_unless($m->status==='published',409); $m->fill($f)->save(); return $this->result($m); },3);
    }
    public function ownerReviews(Request $r) { return $this->result(Review::whereIn('business_id',Business::where('owner_id',$r->user()->id)->where('type','commercial')->select('id'))->published()->latest('id')->paginate(15)); }
    public function reply(Request $r,int $review) {
        $f=$r->validate(['reply'=>'required|string|max:3000']);
        return DB::transaction(function()use($r,$review,$f){ $u=$this->actor($r); abort_unless($u->owner_status==='approved',403); $m=Review::whereIn('business_id',Business::where('owner_id',$u->id)->where('type','commercial')->select('id'))->lockForUpdate()->findOrFail($review); abort_unless($m->status==='published',409); $m->forceFill(['owner_reply'=>$f['reply'],'replied_at'=>now()])->save(); return $this->result($m); },3);
    }
    public function reports(Request $r) {
        $filters=$r->validate(['status'=>'sometimes|in:pending,reviewing,resolved,dismissed','page'=>'sometimes|integer|min:1|max:10000']);
        $query=Report::where('reporter_id',$r->user()->id)
            ->select(['id','reportable_type','reportable_id','reason','description','status','created_at','resolved_at']);
        if(isset($filters['status'])) $query->where('status',$filters['status']);
        $page=$query->latest('id')->paginate(15);
        // Only labels of currently public places/outings are returned. No private user or moderator details.
        $businesses=$this->targetQuery('business')->whereIn('id',$page->getCollection()->where('reportable_type','business')->pluck('reportable_id'))
            ->get(['id','name_en','name_ar'])->keyBy('id');
        $trips=$this->targetQuery('trip')->whereIn('id',$page->getCollection()->where('reportable_type','trip')->pluck('reportable_id'))
            ->get(['id','title'])->keyBy('id');
        $page->through(function($report)use($businesses,$trips){
            $label=match($report->reportable_type){
                'business'=>$businesses->get($report->reportable_id)?->only(['name_en','name_ar']),
                'trip'=>$trips->get($report->reportable_id)?->only(['title']),
                default=>null,
            };
            return $report->toArray()+['target'=>$label];
        });
        return $this->result($page);
    }
    public function report(Request $r) {
        $f=$r->validate(['type'=>'required|in:business,trip,review,user','id'=>'required|integer|min:1','reason'=>'required|string|max:255','description'=>'nullable|string|max:3000']);
        return DB::transaction(function()use($r,$f){ $u=$this->actor($r); $this->target($f['type'],$f['id']); abort_if($f['type']==='user' && (int)$f['id']===$u->id,422); $key=['reporter_id'=>$u->id,'reportable_type'=>$f['type'],'reportable_id'=>$f['id']]; abort_if(Report::where($key)->open()->exists(),409,'Open report already exists.'); $m=new Report; $m->forceFill($key+['reason'=>$f['reason'],'description'=>$f['description']??null,'status'=>'pending'])->save(); return $this->result($m,201); },3);
    }
    public function adminReviews(Request $r) {
        $f=$r->validate(['status'=>'sometimes|in:published,hidden,removed','rating'=>'sometimes|integer|min:1|max:5',
            'business_id'=>'sometimes|integer|min:1','user_id'=>'sometimes|integer|min:1','per_page'=>'sometimes|integer|in:10,15,25,50',
            'search'=>'sometimes|string|max:200']);
        $q=Review::query();
        foreach (['status','rating','business_id','user_id'] as $key) if(isset($f[$key])) $q->where($key,$f[$key]);
        if(isset($f['search'])) {
            $term='%'.trim($f['search']).'%';
            $q->where(fn($sub)=>$sub->where('comment','like',$term)->orWhere('owner_reply','like',$term));
        }
        return $this->result($q->latest('id')->paginate($f['per_page']??15));
    }
    public function moderate(Request $r,int $review) {
        $f=$r->validate(['status'=>'required|in:published,hidden,removed']);
        return DB::transaction(function()use($review,$f){ $m=Review::lockForUpdate()->findOrFail($review); abort_if($m->status==='removed' && $f['status']!=='removed',409); $m->forceFill($f)->save(); return $this->result($m); },3);
    }
    public function adminReports(Request $r) {
        $f=$r->validate(['status'=>'sometimes|in:pending,reviewing,resolved,dismissed','reportable_type'=>'sometimes|in:business,trip,review,user',
            'reportable_id'=>'sometimes|integer|min:1','reporter_id'=>'sometimes|integer|min:1',
            'per_page'=>'sometimes|integer|in:10,15,25,50','search'=>'sometimes|string|max:200']);
        $q=Report::query();
        foreach (['status','reportable_type','reportable_id','reporter_id'] as $key) if(isset($f[$key])) $q->where($key,$f[$key]);
        if(isset($f['search'])) {
            $term='%'.trim($f['search']).'%';
            $q->where(fn($sub)=>$sub->where('reason','like',$term)->orWhere('description','like',$term));
        }
        return $this->result($q->latest('id')->paginate($f['per_page']??15));
    }
    public function decide(Request $r,int $report) {
        $f=$r->validate(['status'=>'required|in:reviewing,resolved,dismissed','resolution'=>'required_if:status,resolved,dismissed|nullable|string|max:3000']);
        return DB::transaction(function()use($r,$report,$f){ $m=Report::lockForUpdate()->findOrFail($report); abort_unless($m->is_open,409); $m->forceFill(['status'=>$f['status'],'reviewed_by'=>$r->user()->id,'resolution'=>$f['resolution']??null,'resolved_at'=>$f['status']==='reviewing'?null:now()])->save(); return $this->result($m); },3);
    }
}
