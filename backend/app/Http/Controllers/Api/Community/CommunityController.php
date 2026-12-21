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
    private function target(string $type,int $id) {
        return match($type){
            'business'=>$this->businesses()->findOrFail($id),
            'service'=>Service::where('status','active')->whereIn('business_id',$this->businesses()->select('id'))->where(fn($q)=>$q->whereNull('category_id')->orWhereHas('category',fn($q)=>$q->where('is_active',true)))->findOrFail($id),
            'trip'=>Trip::discoverable()->whereHas('organizer',fn($q)=>$q->where('role','customer')->where('status','active'))->where(fn($q)=>$q->whereNull('business_id')->orWhereIn('business_id',$this->businesses()->select('id')))->findOrFail($id),
            'review'=>Review::published()->whereIn('business_id',$this->businesses()->select('id'))->findOrFail($id),
            'user'=>User::where('role','customer')->where('status','active')->findOrFail($id),
            default=>abort(422,'Invalid target.')
        };
    }
    private function actor(Request $r): User {
        $u=User::lockForUpdate()->findOrFail($r->user()->id);
        abort_unless($u->role==='customer' && $u->status==='active',403); return $u;
    }
    public function favorites(Request $r) {
        $f=$r->validate(['type'=>'sometimes|in:business,service,trip']);
        $q=Favorite::where('user_id',$r->user()->id);
        if(isset($f['type'])) $q->where('favoritable_type',$f['type']);
        return $this->result($q->latest('id')->paginate(15)->through(function($item){
            try { $m=$this->target($item->favoritable_type,$item->favoritable_id); $target=$m->only(['id','name_en','name_ar','title','price','estimated_cost']); } catch(\Illuminate\Database\Eloquent\ModelNotFoundException $e){ $target=null; }
            return $item->toArray()+['target'=>$target];
        }));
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
    public function reviews(Request $r) { return $this->result(Review::where('user_id',$r->user()->id)->latest('id')->paginate(15)); }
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
    public function reports(Request $r) { return $this->result(Report::where('reporter_id',$r->user()->id)->select(['id','reportable_type','reportable_id','reason','description','status','created_at','resolved_at'])->latest('id')->paginate(15)); }
    public function report(Request $r) {
        $f=$r->validate(['type'=>'required|in:business,trip,review,user','id'=>'required|integer|min:1','reason'=>'required|string|max:255','description'=>'nullable|string|max:3000']);
        return DB::transaction(function()use($r,$f){ $u=$this->actor($r); $this->target($f['type'],$f['id']); abort_if($f['type']==='user' && (int)$f['id']===$u->id,422); $key=['reporter_id'=>$u->id,'reportable_type'=>$f['type'],'reportable_id'=>$f['id']]; abort_if(Report::where($key)->open()->exists(),409,'Open report already exists.'); $m=new Report; $m->forceFill($key+['reason'=>$f['reason'],'description'=>$f['description']??null,'status'=>'pending'])->save(); return $this->result($m,201); },3);
    }
    public function adminReviews() { return $this->result(Review::latest('id')->paginate(15)); }
    public function moderate(Request $r,int $review) {
        $f=$r->validate(['status'=>'required|in:published,hidden,removed']);
        return DB::transaction(function()use($review,$f){ $m=Review::lockForUpdate()->findOrFail($review); abort_if($m->status==='removed' && $f['status']!=='removed',409); $m->forceFill($f)->save(); return $this->result($m); },3);
    }
    public function adminReports(Request $r) { $f=$r->validate(['status'=>'sometimes|in:pending,reviewing,resolved,dismissed']); $q=Report::query(); if(isset($f['status'])) $q->where('status',$f['status']); return $this->result($q->latest('id')->paginate(15)); }
    public function decide(Request $r,int $report) {
        $f=$r->validate(['status'=>'required|in:reviewing,resolved,dismissed','resolution'=>'required_if:status,resolved,dismissed|nullable|string|max:3000']);
        return DB::transaction(function()use($r,$report,$f){ $m=Report::lockForUpdate()->findOrFail($report); abort_unless($m->is_open,409); $m->forceFill(['status'=>$f['status'],'reviewed_by'=>$r->user()->id,'resolution'=>$f['resolution']??null,'resolved_at'=>$f['status']==='reviewing'?null:now()])->save(); return $this->result($m); },3);
    }
}