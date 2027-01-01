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
        $v=$r->validate(['location_id'=>'required|integer|exists:locations,id','plan_type'=>'required|in:budget_challenge,real_time_trip_planner','prompt'=>'required|string|max:2000','language'=>'required|in:en,ar','budget'=>'required_if:plan_type,budget_challenge|nullable|numeric|decimal:0,3|min:0|max:999999999.999','participants_count'=>'required|integer|min:1|max:50','transportation'=>'nullable|in:walking,private_car,public_transport,taxi,mixed','starts_at'=>'required|date|after:now','ends_at'=>'required|date|after:starts_at','category_id'=>'nullable|integer|exists:categories,id','transport_budget'=>'nullable|numeric|decimal:0,3|min:0|max:999999999.999']);
        // A group travel estimate is supplied by the customer, never invented by AI.
        $travelFils = (int) round((float) ($v['transport_budget'] ?? 0) * 1000);
        $groupBudgetFils = isset($v['budget']) ? (int) round((float) $v['budget'] * 1000) : null;
        if ($groupBudgetFils !== null && $travelFils > $groupBudgetFils) {
            throw \Illuminate\Validation\ValidationException::withMessages(['transport_budget' => 'Travel allowance must fit within the group budget.']);
        }
        $activityBudget = ($groupBudgetFils ?? 999999999999) - $travelFils;
        $start=Carbon::parse($v['starts_at'])->setTimezone(config('app.timezone'));
        $end=Carbon::parse($v['ends_at'])->setTimezone(config('app.timezone'));
        $v['starts_at']=$start->toDateTimeString();
        $v['ends_at']=$end->toDateTimeString();
        abort_if($end->gt($start->copy()->addDays(7)) || $start->gt(now()->addDays(90)),422,'Plan dates exceed supported range.');
        $userId=$r->user()->id;
        abort_if(AiPlan::where('user_id',$userId)->where('created_at','>=',now()->startOfDay())->count()>=10,429,'Daily plan limit reached.');
        $preferred=[]; $hybrid=[];
        // YLLA_WEATHER_V1: only real-time plans require a forecast.
        $weather = null;
        if ($v['plan_type'] === 'real_time_trip_planner') {
            $weather = app(\App\Services\Planner\WeatherForecast::class)
                ->get(Location::findOrFail($v['location_id']), $start, $end);
            if ($weather['status'] !== 'available') {
                return response()->json([
                    'success' => false, 'reason' => 'weather_'.$weather['status'],
                    'message' => 'A forecast is required for weather-adaptive planning.',
                ], 422);
            }
        }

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
            if ($weather !== null) {
                $slots = $slots->filter(fn ($slot) => \App\Services\Planner\WeatherPolicy::allows(
                    $weather, (string) $catalog->get($slot->service_id)->environment,
                    $slot->starts_at, $slot->ends_at
                ))->values();
            }

            $options=[];
            foreach($slots as $slot) {
                $s=$catalog->get($slot->service_id); $n=$v['participants_count'];
                $cost=(int)round((float)($slot->price_override??$s->price)*1000)*($s->pricing_unit === 'per_group' ? 1 : $n);
                if($slot->starts_at->lt(now()->addMinutes($s->minimum_notice_minutes)) || min($slot->capacity,$s->capacity??$slot->capacity)-(int)$slot->occupied<$n || $cost<0 || $cost > $activityBudget) continue;
                $options[]=['id'=>$slot->id,'name'=>$s->name_en,'name_ar'=>$s->name_ar,'type'=>$s->type,'environment'=>$s->environment,'cost_jod'=>$cost/1000,'starts_at'=>$slot->starts_at->toIso8601String(),'ends_at'=>$slot->ends_at->toIso8601String()];
                if(count($options)>=100) break;
            }
            $aiInput = $v;
            $aiInput['starts_at'] = $start->toIso8601String();
            $aiInput['ends_at'] = $end->toIso8601String();
            if ($groupBudgetFils !== null) $aiInput['budget'] = $activityBudget / 1000;
            $location = Location::findOrFail($v['location_id']);

            $destination = $v['language'] === 'ar'
                ? ($location->name_ar ?: $location->name_en)
                : $location->name_en;

            $hybrid = $weather === null
                ? app(\App\Services\Planner\HybridGeminiPlanner::class)
                    ->generate($aiInput, $destination, $options, $activityBudget)
                : app(\App\Services\Planner\WeatherAdaptiveGeminiPlanner::class)
                    ->generate($aiInput, $destination, $options, $activityBudget, $weather);

            $preferred = collect($hybrid)
                ->where('source', 'catalog')
                ->pluck('slot_id')
                ->all();
        }
        return DB::transaction(function()use($r,$v,$start,$end,$preferred,$activityBudget,$travelFils,$hybrid,$weather){
            $u=User::lockForUpdate()->findOrFail($r->user()->id);
            abort_unless($u->role==='customer' && $u->status==='active',403);
            abort_if(AiPlan::where('user_id',$u->id)->where('created_at','>=',now()->startOfDay())->count()>=10,429,'Daily plan limit reached.');
            [$catalog,$slots]=$this->candidates($v,$start,$end,$u->id);
            if ($weather !== null) {
                $slots = $slots->filter(fn ($slot) => \App\Services\Planner\WeatherPolicy::allows(
                    $weather, (string) $catalog->get($slot->service_id)->environment,
                    $slot->starts_at, $slot->ends_at
                ))->values();
            }

            $budget=$activityBudget;
            $engine='rules_v1';
            $passes=$preferred ? [$slots->whereIn('id',$preferred),$slots] : [$slots];
            foreach($passes as $passIndex=>$pool) {
            $total=0; $selected=[]; $used=[]; $cursor=$start;
            foreach($pool as $slot){
                $s=$catalog->get($slot->service_id); $n=$v['participants_count'];
                if(isset($used[$s->id]) || $slot->starts_at->lt($cursor) || $slot->starts_at->lt(now()->addMinutes($s->minimum_notice_minutes)) || min($slot->capacity,$s->capacity??$slot->capacity)-(int)$slot->occupied<$n) continue;
                $cost=(int)round((float)($slot->price_override??$s->price)*1000)*($s->pricing_unit === 'per_group' ? 1 : $n);
                if($cost<0 || $total+$cost>$budget || ($s->payment_type==='free_reservation' && $cost!==0)) continue;
                $selected[]=[$s,$slot,$cost]; $used[$s->id]=true; $total+=$cost; $cursor=$slot->ends_at->copy()->addMinutes(30);
                if(count($selected)>=14) break;
            }
            if($selected) { $engine=$preferred && $passIndex===0 ? 'gemini_v1' : 'rules_v1'; break; }
            }
            $external = [];

            if ($hybrid) {
                $catalogSelection = [];
                $selectedServices = [];
                $total = 0;
                $cursor = $start->copy();
                $slotsById = $slots->keyBy('id');

                foreach ($hybrid as $entry) {
                    $from = Carbon::parse($entry['starts_at'])
                        ->setTimezone(config('app.timezone'));

                    $to = Carbon::parse($entry['ends_at'])
                        ->setTimezone(config('app.timezone'));

                    if ($from->lt($cursor)
                        || $from->lt($start)
                        || $to->gt($end)
                        || $to->lte($from)) {
                        continue;
                    }

                    if ($entry['source'] === 'catalog') {
                        $slot = $slotsById->get($entry['slot_id']);

                        if (!$slot) continue;

                        $s = $catalog->get($slot->service_id);
                        $n = $v['participants_count'];

                        if (!$s || isset($selectedServices[$s->id])) continue;

                        if ($slot->starts_at->lt(now()->addMinutes($s->minimum_notice_minutes))
                            || min($slot->capacity, $s->capacity ?? $slot->capacity)
                                - (int) $slot->occupied < $n) {
                            continue;
                        }

                        $cost = (int) round(
                            (float) ($slot->price_override ?? $s->price) * 1000
                        ) * ($s->pricing_unit === 'per_group' ? 1 : $n);

                        if ($cost < 0 || $total + $cost > $budget
                            || ($s->payment_type === 'free_reservation' && $cost !== 0)) {
                            continue;
                        }

                        $catalogSelection[] = [$s, $slot, $cost];
                        $selectedServices[$s->id] = true;
                    } else {
                        if ($weather !== null && !\App\Services\Planner\WeatherPolicy::allows(
                            $weather, (string) ($entry['environment'] ?? 'mixed'), $from, $to
                        )) continue;
                        $cost = $entry['cost_fils'];

                        if ($cost < 0 || $total + $cost > $budget) {
                            continue;
                        }

                        $external[] = $entry;
                    }

                    $total += $cost;
                    $cursor = $to->copy()->addMinutes(30);
                }

                if ($catalogSelection || $external) {
                    $selected = $catalogSelection;
                    $engine = 'hybrid_gemini_v1';
                } else {
                    $total = array_sum(array_column($selected, 2));
                    $engine = 'rules_v1';
                }
            }

            if (!$selected && !$external) {
                if ($weather !== null) {
                    return response()->json([
                        'success' => false, 'reason' => 'weather_no_match',
                        'message' => 'No suitable weather-aware itinerary could be generated.',
                    ], 422);
                }
                return $this->unavailable($catalog,$slots,$v,$start,$end,$budget,$travelFils);
            }
            $money=fn($n)=>number_format($n/1000,3,'.','');
            $p=new AiPlan; $p->fill(collect($v)->except(['category_id','transport_budget'])->all());
            $p->forceFill(['user_id'=>$u->id,'title'=>$v['language']==='ar'?'خطة رحلة':'Trip plan','estimated_total'=>$money($total+$travelFils),'status'=>'generated','is_saved'=>false,'preferences_snapshot'=>['category_id'=>$v['category_id']??null,'engine'=>$engine,'transport_budget_fils'=>$travelFils,'transport_estimate_provided'=>isset($v['transport_budget'])]])->save();
            foreach($selected as $i=>[$s,$slot,$cost]) {
                $item=new AiPlanItem; $item->forceFill(['ai_plan_id'=>$p->id,'business_id'=>$s->business_id,'service_id'=>$s->id,'title'=>$v['language']==='ar'?($s->name_ar?:$s->name_en):$s->name_en,'estimated_cost'=>$money($cost),'starts_at'=>$slot->starts_at,'ends_at'=>$slot->ends_at,'sort_order'=>$i])->save();
            }
            foreach ($external as $entry) {
                $item = new AiPlanItem;

                $item->forceFill([
                    'ai_plan_id' => $p->id,
                    'business_id' => null,
                    'service_id' => null,
                    'source' => 'external',
                    'price_status' => 'estimated',
                    'external_location' => $entry['location'],
                    'title' => $entry['title'],
                    'description' => $entry['description'],
                    'recommendation_reason' => $entry['reason'],
                    'estimated_cost' => $money($entry['cost_fils']),
                    'starts_at' => Carbon::parse($entry['starts_at'])
                        ->setTimezone(config('app.timezone')),
                    'ends_at' => Carbon::parse($entry['ends_at'])
                        ->setTimezone(config('app.timezone')),
                    'sort_order' => 0,
                ])->save();
            }

            foreach (AiPlanItem::where('ai_plan_id', $p->id)->orderBy('starts_at')->orderBy('id')->get() as $index => $item) {
                $item->forceFill(['sort_order' => $index])->save();
            }

            // Save the actual forecast plus each stop's environment for later rechecks.
            if ($weather !== null) {
                $weather['stop_environments'] = [];
                foreach (AiPlanItem::where('ai_plan_id', $p->id)->get() as $weatherItem) {
                    $environment = $weatherItem->service_id
                        ? ($catalog->get($weatherItem->service_id)?->environment ?? 'mixed')
                        : 'mixed';
                    if (!$weatherItem->service_id) {
                        foreach ($external as $entry) {
                            if ($weatherItem->title === $entry['title']
                                && $weatherItem->starts_at->equalTo(Carbon::parse($entry['starts_at']))) {
                                $environment = $entry['environment'] ?? 'mixed';
                                break;
                            }
                        }
                    }
                    $weather['stop_environments'][$weatherItem->id] = $environment;
                }
                $p->forceFill(['weather_snapshot' => $weather])->save();
            }
            return $this->result($p->load('primaryItems'),201);
        },3);
    }
    private function unavailable($catalog,$slots,array $v,Carbon $start,Carbon $end,int $budget,int $travelFils=0)
    {
        $n=(int)$v['participants_count'];
        $reason=$catalog->isEmpty()?'catalog':'window';
        $minimum=null;
        $suggestion=null;
        $eligibleCost=static function ($slot) use ($catalog,$n) {
            $s=$catalog->get($slot->service_id);
            if ($slot->starts_at->lt(now()->addMinutes($s->minimum_notice_minutes))) return null;
            if (min($slot->capacity,$s->capacity??$slot->capacity)-(int)$slot->occupied<$n) return null;
            $price=(int)round((float)($slot->price_override??$s->price)*1000)*($s->pricing_unit === 'per_group' ? 1 : $n);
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
            'reason'=>$reason,'minimum_group_fils'=>$minimum===null?null:$minimum+$travelFils,'suggested_date'=>$suggestion],422);
    }

    private function candidates(array $v,Carbon $start,Carbon $end,int $userId): array {
            // Resolve descendants without trusting client supplied business IDs.
            $ids=[$v['location_id']]; $front=$ids;
            while($front){ $front=array_values(array_diff(Location::whereIn('parent_id',$front)->pluck('id')->all(),$ids)); $ids=array_merge($ids,$front); }
            $services=Service::where('status','active')->where('is_bookable',true)->whereIn('pricing_unit',['per_person','per_group'])->where(fn($q)=>$q->whereNull('category_id')->orWhereHas('category',fn($q)=>$q->where('is_active',true)))->whereHas('business',fn($q)=>$q->whereIn('location_id',$ids)->where('type','commercial')->where('status','active')->where('verification_status','approved')->where('owner_id','!=',$userId)->whereHas('category',fn($q)=>$q->where('is_active',true))->whereHas('owner',fn($q)=>$q->where('role','customer')->where('status','active')->where('owner_status','approved')));
            if(!empty($v['category_id'])) $services->where('category_id',$v['category_id']);
            $catalog=$services->orderBy('id')->limit(300)->get()->keyBy('id');
            return [$catalog,$this->slotsFor($catalog,$start,$end)];
    }

    private function slotsFor($catalog,Carbon $start,Carbon $end)
    {
        return AvailabilitySlot::available()->whereIn('service_id',$catalog->keys())->where('starts_at','>=',$start)->where('ends_at','<=',$end)->withSum(['bookings as occupied'=>fn($q)=>$q->occupyingCapacity()],'quantity')->orderBy('starts_at')->orderBy('id')->limit(1000)->get();
    }
}
