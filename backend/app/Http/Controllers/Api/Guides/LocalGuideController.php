<?php
namespace App\Http\Controllers\Api\Guides;

use App\Http\Controllers\Controller;
use App\Models\{LocalGuide, LocalGuideRequest, User};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Carbon\CarbonImmutable;

class LocalGuideController extends Controller
{
    private function response($data, int $code=200) { return response()->json(['success'=>true,'data'=>$data], $code); }
    private function publicGuides()
    {
        return LocalGuide::query()->where('status','approved')
            ->whereHas('user', fn($q)=>$q->where('role','customer')->where('status','active'))
            ->with(['user:id,first_name','location:id,name_en,name_ar']);
    }

    // Only approved guide profiles are listed. Never publish review notes or account contacts.
    private function card(LocalGuide $guide): array
    {
        return $guide->only(['id','user_id','location_id','title','bio','languages','duration_minutes','max_people','price_per_person'])
            + ['first_name'=>$guide->user?->first_name, 'location'=>$guide->location];
    }
    public function index(Request $request)
    {
        $filters=$request->validate([
            'location_id'=>'nullable|integer|min:1','q'=>'nullable|string|max:100',
            'budget'=>'nullable|numeric|min:0|max:9999999','page'=>'nullable|integer|min:1|max:10000',
        ]);
        $query=$this->publicGuides();
        if (isset($filters['location_id'])) $query->where('location_id',$filters['location_id']);
        if (isset($filters['budget'])) $query->where('price_per_person','<=',$filters['budget']);
        if (!empty($filters['q'])) {
            $term='%'.str_replace(['!','%','_'],['!!','!%','!_'],$filters['q']).'%';
            $query->where(fn($q)=>$q->whereRaw("title LIKE ? ESCAPE '!'",[$term])->orWhereRaw("languages LIKE ? ESCAPE '!'",[$term]));
        }
        return $this->response($query->latest('id')->paginate(9)->through(fn($g)=>$this->card($g)));
    }
    public function myProfile(Request $request)
    {
        return $this->response(LocalGuide::where('user_id',$request->user()->id)->first());
    }
    public function saveProfile(Request $request)
    {
        $data=$request->validate([
            'location_id'=>['required','integer',Rule::exists('locations','id')->where('type','governorate')],
            'title'=>'required|string|max:160','bio'=>'required|string|max:3000','languages'=>'required|string|max:120',
            'meeting_point'=>'required|string|max:255','duration_minutes'=>'required|integer|min:30|max:720',
            'max_people'=>'required|integer|min:1|max:30','price_per_person'=>'required|numeric|decimal:0,3|min:0|max:9999999',
        ]);
        return DB::transaction(function() use($request,$data) {
            // Serialize first application and edits for this customer.
            $user=User::lockForUpdate()->findOrFail($request->user()->id);
            $guide=LocalGuide::where('user_id',$user->id)->lockForUpdate()->first() ?? new LocalGuide;
            if ($guide->exists) {
                abort_if(LocalGuideRequest::where('local_guide_id',$guide->id)->whereIn('status',['pending','accepted'])->where('ends_at','>',now())->exists(),409,'Resolve upcoming requests before editing.');
            }
            $guide->fill($data);
            $guide->forceFill(['user_id'=>$user->id,'status'=>'pending','review_note'=>null])->save();
            return $this->response($guide);
        },3);
    }

    public function requestVisit(Request $request,int $guide)
    {
        $data=$request->validate(['starts_at'=>'required|date|after:now|before:2038-01-01','people'=>'required|integer|min:1|max:30','message'=>'nullable|string|max:1000']);
        return DB::transaction(function() use($request,$guide,$data) {
            $g=$this->publicGuides()->lockForUpdate()->findOrFail($guide);
            abort_if((int)$g->user_id===(int)$request->user()->id,409,'Cannot book yourself.');
            abort_if($data['people']>$g->max_people,422,'Group exceeds capacity.');
            $start=CarbonImmutable::parse($data['starts_at'])->setTimezone(config('app.timezone'));
            $end=$start->addMinutes($g->duration_minutes);
            abort_if($start->lte(now()),422,'Choose a future time.');
            $overlap=LocalGuideRequest::where('local_guide_id',$g->id)->where('starts_at','<',$end)->where('ends_at','>',$start);
            abort_if((clone $overlap)->where('status','accepted')->exists(),409,'Guide already has a confirmed request for this time.');
            abort_if((clone $overlap)->where('user_id',$request->user()->id)->where('status','pending')->exists(),409,'Request already pending.');
            $visit=new LocalGuideRequest;
            $visit->forceFill(['local_guide_id'=>$g->id,'user_id'=>$request->user()->id,'starts_at'=>$start,'ends_at'=>$end,
                'people'=>$data['people'],'price_per_person'=>$g->price_per_person,'meeting_point'=>$g->meeting_point,
                'message'=>$data['message']??null,'status'=>'pending'])->save();
            return $this->response(['id'=>$visit->id,'status'=>$visit->status],201);
        },3);
    }

    public function myRequests(Request $request)
    {
        $id=$request->user()->id;
        $filters=$request->validate([
            'direction'=>'sometimes|in:incoming,outgoing',
            'status'=>'sometimes|in:pending,accepted,rejected,withdrawn',
            'page'=>'sometimes|integer|min:1|max:10000',
        ]);
        $query=LocalGuideRequest::query()->where(fn($q)=>$q->where('user_id',$id)->orWhereHas('guide',fn($q)=>$q->where('user_id',$id)));
        if (($filters['direction']??null)==='incoming') {
            $query->whereHas('guide',fn($q)=>$q->where('user_id',$id));
        } elseif (($filters['direction']??null)==='outgoing') {
            $query->where('user_id',$id);
        }
        if (isset($filters['status'])) $query->where('status',$filters['status']);
        $rows=$query->with(['guide:id,user_id,title','guide.user:id,first_name','user:id,first_name'])
            ->orderByRaw("CASE WHEN status = 'pending' AND starts_at > ? THEN 0 ELSE 1 END",[now()])
            ->latest('id')->paginate(20);
        return $this->response($rows->through(function($row) use($id) {
            $incoming=(int)$row->guide->user_id===(int)$id;
            return $row->only(['id','starts_at','ends_at','people','price_per_person','status','message'])
                + ['title'=>$row->guide->title,'incoming'=>$incoming,'requester'=>$incoming?$row->user?->first_name:null,
                    'guide_name'=>$row->guide->user?->first_name,
                    'meeting_point'=>$row->status==='accepted'?$row->meeting_point:null];
        }));
    }
    public function decide(Request $request,int $visit)
    {
        $data=$request->validate(['status'=>'required|in:accepted,rejected,withdrawn']);
        return DB::transaction(function() use($request,$visit,$data) {
            $initial=LocalGuideRequest::findOrFail($visit);
            $guide=LocalGuide::lockForUpdate()->findOrFail($initial->local_guide_id);
            $row=LocalGuideRequest::lockForUpdate()->findOrFail($visit);
            abort_unless($row->starts_at->isFuture(),409,'Request has started.');
            $actor=$request->user()->id;
            if ($data['status']==='withdrawn') {
                abort_unless((int)$row->user_id===(int)$actor,403);
                abort_unless(in_array($row->status,['pending','accepted'],true),409);
            } else {
                abort_unless((int)$guide->user_id===(int)$actor,403);
                abort_unless($row->status==='pending',409);
                if ($data['status']==='accepted') {
                    abort_unless($this->publicGuides()->whereKey($guide->id)->exists(),409,'Guide is not approved.');
                    abort_unless(User::whereKey($row->user_id)->where('role','customer')->where('status','active')->exists(),409,'Requester is no longer active.');
                    abort_if(LocalGuideRequest::where('local_guide_id',$guide->id)->where('status','accepted')
                        ->where('starts_at','<',$row->ends_at)->where('ends_at','>',$row->starts_at)->exists(),409,'Time already reserved.');
                }
            }
            $row->forceFill(['status'=>$data['status']])->save();
            return $this->response(['id'=>$row->id,'status'=>$row->status]);
        },3);
    }

    // Approval is platform moderation, not proof of a professional tourism licence.
    public function adminIndex()
    {
        return $this->response(LocalGuide::with(['user:id,first_name,last_name','location:id,name_en,name_ar'])->orderByRaw("CASE WHEN status = 'pending' THEN 0 ELSE 1 END")->latest('id')->paginate(20));
    }
    public function review(Request $request,int $guide)
    {
        $data=$request->validate(['status'=>'required|in:approved,rejected','review_note'=>'nullable|string|max:1000']);
        return DB::transaction(function() use($guide,$data) {
            $g=LocalGuide::lockForUpdate()->findOrFail($guide);
            abort_unless($g->status==='pending',409,'Application already reviewed.');
            $g->forceFill(['status'=>$data['status'],'review_note'=>$data['review_note']??null])->save();
            return $this->response($g);
        },3);
    }
}
