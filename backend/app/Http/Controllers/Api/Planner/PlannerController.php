<?php
namespace App\Http\Controllers\Api\Planner;
use App\Http\Controllers\Controller;
use App\Models\{AiPlan,AiPlanItem,User,Service,Business,Location,AvailabilitySlot};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;

class PlannerController extends Controller
{
    private function result($data,int $status=200) { return response()->json(['success'=>true,'data'=>$data],$status); }
    private function owned(Request $r) { return AiPlan::where('user_id',$r->user()->id); }
    public function index(Request $r) { return $this->result($this->owned($r)->latest('id')->paginate(15)); }
    public function show(Request $r,int $plan) { return $this->result($this->owned($r)->with('primaryItems')->findOrFail($plan)); }
    public function save(Request $r,int $plan) {
        $v=$r->validate(['is_saved'=>'required|boolean']);
        $p=$this->owned($r)->generated()->findOrFail($plan); $p->forceFill($v)->save(); return $this->result($p);
    }
    public function destroy(Request $r,int $plan) { $this->owned($r)->findOrFail($plan)->delete(); return $this->result(null); }
    public function generate(Request $r) {
        $v=$r->validate(['location_id'=>'required|integer|exists:locations,id','plan_type'=>'required|in:budget_challenge,real_time_trip_planner','prompt'=>'required|string|max:2000','language'=>'required|in:en,ar','budget'=>'required_if:plan_type,budget_challenge|nullable|numeric|decimal:0,3|min:0|max:999999999.999','participants_count'=>'required|integer|min:1|max:50','transportation'=>'nullable|in:walking,private_car,public_transport,taxi,mixed','starts_at'=>'required|date|after:now','ends_at'=>'required|date|after:starts_at','category_id'=>'nullable|integer|exists:categories,id']);
        $start=Carbon::parse($v['starts_at'])->setTimezone(config('app.timezone'));
        $end=Carbon::parse($v['ends_at'])->setTimezone(config('app.timezone'));
        $v['starts_at']=$start->toDateTimeString();
        $v['ends_at']=$end->toDateTimeString();
        abort_if($end->gt($start->copy()->addDays(7)) || $start->gt(now()->addDays(90)),422,'Plan dates exceed supported range.');
        $userId=$r->user()->id;
        abort_if(AiPlan::where('user_id',$userId)->where('created_at','>=',now()->startOfDay())->count()>=10,429,'Daily plan limit reached.');
        $preferred=[];
        if(config('planner_ai.key') && config('planner_ai.model')) {
            // Limit external calls independently of saved or deleted plans.
            $limiter='planner-ai:'.$userId;
            // Serialize quota checks for concurrent requests.
            \Illuminate\Support\Facades\Cache::lock(
                'planner-quota-lock:'.$userId, 15
            )->block(5, function () use ($limiter) {
                abort_if(
                    \Illuminate\Support\Facades\RateLimiter::tooManyAttempts($limiter, 10),
                    429,
                    'Daily AI request limit reached.'
                );

                \Illuminate\Support\Facades\RateLimiter::hit($limiter, 86400);
            });
            [$catalog,$slots]=$this->candidates($v,$start,$end,$userId);
            $options=[];
            foreach($slots as $slot) {
                $s=$catalog->get($slot->service_id); $n=$v['participants_count'];
                $cost=(int)round((float)($slot->price_override??$s->price)*1000)*$n;
                if($slot->starts_at->lt(now()->addMinutes($s->minimum_notice_minutes)) || min($slot->capacity,$s->capacity??$slot->capacity)-(int)$slot->occupied<$n || $cost<0 || (isset($v['budget']) && $cost>(int)round((float)$v['budget']*1000))) continue;
                $options[]=['id'=>$slot->id,'name'=>$s->name_en,'name_ar'=>$s->name_ar,'type'=>$s->type,'environment'=>$s->environment,'cost_jod'=>$cost/1000,'starts_at'=>$slot->starts_at->toIso8601String(),'ends_at'=>$slot->ends_at->toIso8601String()];
                if(count($options)>=100) break;
            }
            $preferred=app(\App\Services\Planner\GeminiPlanner::class)->select($v,$options);
        }
        return DB::transaction(function()use($r,$v,$start,$end,$preferred){
            $u=User::lockForUpdate()->findOrFail($r->user()->id);
            abort_unless($u->role==='customer' && $u->status==='active',403);
            abort_if(AiPlan::where('user_id',$u->id)->where('created_at','>=',now()->startOfDay())->count()>=10,429,'Daily plan limit reached.');
            [$catalog,$slots]=$this->candidates($v,$start,$end,$u->id);
            $budget=isset($v['budget'])?(int)round((float)$v['budget']*1000):999999999999;
            $engine='rules_v1';
            $passes=$preferred ? [$slots->whereIn('id',$preferred),$slots] : [$slots];
            foreach($passes as $passIndex=>$pool) {
            $total=0; $selected=[]; $used=[]; $cursor=$start;
            foreach($pool as $slot){
                $s=$catalog->get($slot->service_id); $n=$v['participants_count'];
                if(isset($used[$s->id]) || $slot->starts_at->lt($cursor) || $slot->starts_at->lt(now()->addMinutes($s->minimum_notice_minutes)) || min($slot->capacity,$s->capacity??$slot->capacity)-(int)$slot->occupied<$n) continue;
                $cost=(int)round((float)($slot->price_override??$s->price)*1000)*$n;
                if($cost<0 || $total+$cost>$budget || ($s->payment_type==='free_reservation' && $cost!==0)) continue;
                $selected[]=[$s,$slot,$cost]; $used[$s->id]=true; $total+=$cost; $cursor=$slot->ends_at->copy()->addMinutes(30);
                if(count($selected)>=14) break;
            }
            if($selected) { $engine=$preferred && $passIndex===0 ? 'gemini_v1' : 'rules_v1'; break; }
            }
            if (!$selected) {
                return $this->unavailable($catalog,$slots,$v,$start,$end,$budget);
            }
            $money=fn($n)=>number_format($n/1000,3,'.','');
            $p=new AiPlan; $p->fill(collect($v)->except('category_id')->all());
            $p->forceFill(['user_id'=>$u->id,'title'=>$v['language']==='ar'?'خطة رحلة':'Trip plan','estimated_total'=>$money($total),'status'=>'generated','is_saved'=>false,'preferences_snapshot'=>['category_id'=>$v['category_id']??null,'engine'=>$engine]])->save();
            foreach($selected as $i=>[$s,$slot,$cost]) {
                $item=new AiPlanItem; $item->forceFill(['ai_plan_id'=>$p->id,'business_id'=>$s->business_id,'service_id'=>$s->id,'title'=>$v['language']==='ar'?($s->name_ar?:$s->name_en):$s->name_en,'estimated_cost'=>$money($cost),'starts_at'=>$slot->starts_at,'ends_at'=>$slot->ends_at,'sort_order'=>$i])->save();
            }
            return $this->result($p->load('primaryItems'),201);
        },3);
    }
    private function unavailable($catalog,$slots,array $v,Carbon $start,Carbon $end,int $budget)
    {
        $n=(int)$v['participants_count'];
        $reason=$catalog->isEmpty()?'catalog':'window';
        $minimum=null;
        $suggestion=null;
        $eligibleCost=static function ($slot) use ($catalog,$n) {
            $s=$catalog->get($slot->service_id);
            if ($slot->starts_at->lt(now()->addMinutes($s->minimum_notice_minutes))) return null;
            if (min($slot->capacity,$s->capacity??$slot->capacity)-(int)$slot->occupied<$n) return null;
            $price=(int)round((float)($slot->price_override??$s->price)*1000)*$n;
            if ($price<0 || ($s->payment_type==='free_reservation' && $price!==0)) return null;
            return $price;
        };
        foreach ($slots as $slot) {
            $price=$eligibleCost($slot);
            if ($price!==null) $minimum=$minimum===null?$price:min($minimum,$price);
        }
        if ($slots->isNotEmpty()) $reason=$minimum!==null && $minimum>$budget?'budget':'eligibility';
        $local=$start->copy()->setTimezone('Asia/Amman');
        if ($catalog->isNotEmpty() && $local->isSameDay($end->copy()->setTimezone('Asia/Amman'))) {
            $future=$this->slotsFor($catalog,$start->copy()->addDay(),$end->copy()->addDays(7));
            foreach ($future as $slot) {
                $days=(int)$local->copy()->startOfDay()->diffInDays($slot->starts_at->copy()->setTimezone('Asia/Amman')->startOfDay(),false);
                if ($days<1 || $days>7) continue;
                $from=$start->copy()->addDays($days);
                if ($from->gt(now()->addDays(90)) || $slot->starts_at->lt($from) || $slot->ends_at->gt($end->copy()->addDays($days))) continue;
                $price=$eligibleCost($slot);
                if ($price===null || $price>$budget) continue;
                $suggestion=$local->copy()->addDays($days)->toDateString();
                break;
            }
        }
        return response()->json(['success'=>false,'message'=>'No matching available services within the budget and dates.',
            'reason'=>$reason,'minimum_group_fils'=>$minimum,'suggested_date'=>$suggestion],422);
    }

    private function candidates(array $v,Carbon $start,Carbon $end,int $userId): array {
            // Resolve descendants without trusting client supplied business IDs.
            $ids=[$v['location_id']]; $front=$ids;
            while($front){ $front=array_values(array_diff(Location::whereIn('parent_id',$front)->pluck('id')->all(),$ids)); $ids=array_merge($ids,$front); }
            $services=Service::where('status','active')->where('is_bookable',true)->whereIn('pricing_unit',['per_person'])->where(fn($q)=>$q->whereNull('category_id')->orWhereHas('category',fn($q)=>$q->where('is_active',true)))->whereHas('business',fn($q)=>$q->whereIn('location_id',$ids)->where('type','commercial')->where('status','active')->where('verification_status','approved')->where('owner_id','!=',$userId)->whereHas('category',fn($q)=>$q->where('is_active',true))->whereHas('owner',fn($q)=>$q->where('role','customer')->where('status','active')->where('owner_status','approved')));
            if(!empty($v['category_id'])) $services->where('category_id',$v['category_id']);
            $catalog=$services->orderBy('id')->limit(300)->get()->keyBy('id');
            return [$catalog,$this->slotsFor($catalog,$start,$end)];
    }

    private function slotsFor($catalog,Carbon $start,Carbon $end)
    {
        return AvailabilitySlot::available()->whereIn('service_id',$catalog->keys())->where('starts_at','>=',$start)->where('ends_at','<=',$end)->withSum(['bookings as occupied'=>fn($q)=>$q->occupyingCapacity()],'quantity')->orderBy('starts_at')->orderBy('id')->limit(1000)->get();
    }
}
