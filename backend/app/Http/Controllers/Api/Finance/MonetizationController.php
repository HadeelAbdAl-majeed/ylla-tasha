<?php
namespace App\Http\Controllers\Api\Finance;
use App\Http\Controllers\Controller;
use App\Models\{Business,User,Subscription,SubscriptionPlan,Advertisement,Payment,Refund,Offer,Booking,Category,Service};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MonetizationController extends Controller
{
    private function result($data,int $status=200) { return response()->json(['success'=>true,'data'=>$data],$status); }
    private function sandbox(): void { abort_unless(app()->environment(['local','testing']),403,'Sandbox only.'); }
    private function owned(Request $r,int $id,bool $write=false): Business {
        if($write) {
            $u=User::lockForUpdate()->findOrFail($r->user()->id);
            abort_unless($u->role==='customer' && $u->status==='active' && $u->owner_status==='approved',403);
        }
        $q=Business::where('owner_id',$r->user()->id)->where('type','commercial');
        if($write) $q->lockForUpdate();
        $b=$q->findOrFail($id);
        if($write) abort_unless($b->status==='active' && $b->verification_status==='approved',409);
        return $b;
    }
    private function payment(Request $r,string $target,int $id,$amount,string $key): void {
        (new Payment)->forceFill(['user_id'=>$r->user()->id,$target=>$id,'amount'=>$amount,'currency'=>'JOD','payment_method'=>'card','provider'=>'manual','idempotency_key'=>$key,'status'=>'paid','paid_at'=>now()])->save();
    }
    public function plans() { return $this->result(SubscriptionPlan::active()->orderBy('monthly_price')->get()); }
    public function subscriptions(Request $r,int $business) {
        $b=$this->owned($r,$business);
        return $this->result(['current'=>$b->currentSubscription()->with('subscriptionPlan')->first(),'history'=>$b->subscriptions()->latest('id')->paginate(15)]);
    }
    public function subscribe(Request $r,int $business) {
        $this->sandbox(); $v=$r->validate(['plan_id'=>'required|integer|min:1','request_id'=>'required|uuid']);
        return DB::transaction(function()use($r,$business,$v){
            $b=$this->owned($r,$business,true);
            $key='subscription-'.$b->id.'-'.$v['request_id'];
            $existing=Payment::where('idempotency_key',$key)->lockForUpdate()->first();
            if($existing) { $s=$b->subscriptions()->findOrFail($existing->subscription_id); abort_unless($s->subscription_plan_id==(int)$v['plan_id'],409); return $this->result($s); }
            $p=SubscriptionPlan::active()->lockForUpdate()->findOrFail($v['plan_id']);
            abort_if($p->monthly_price<0 || $p->commission_rate<0 || $p->commission_rate>100,409);
            $current=$b->subscriptions()->active()->lockForUpdate()->get();
            // Avoid forfeiting a paid period; renew or switch after expiry.
            abort_if($current->contains(fn($s)=>$s->price>0),409,'Paid subscription is still active.');
            if($current->count()===1 && $current->first()->subscription_plan_id===$p->id) return $this->result($current->first());
            $b->subscriptions()->where('status','active')->where('ends_at','<=',now())->update(['status'=>'expired']);
            $b->subscriptions()->active()->update(['status'=>'cancelled']);
            $s=new Subscription; $s->forceFill(['business_id'=>$b->id,'subscription_plan_id'=>$p->id,'price'=>$p->monthly_price,'commission_rate'=>$p->commission_rate,'features_snapshot'=>$p->features,'starts_at'=>now(),'ends_at'=>now()->addMonthNoOverflow(),'status'=>'active','auto_renew'=>false])->save();
            if($s->price>0) $this->payment($r,'subscription_id',$s->id,$s->price,$key);
            return $this->result($s,201);
        },3);
    }
    public function ads(Request $r,int $business) { return $this->result(Advertisement::where('business_id',$this->owned($r,$business)->id)->latest('id')->paginate(15)); }
    public function createAd(Request $r,int $business) {
        $v=$r->validate(['title_en'=>'required|string|max:200','title_ar'=>'nullable|string|max:200','type'=>'required|in:featured,homepage_banner,category,sponsored_offer','offer_id'=>'required_if:type,sponsored_offer|nullable|integer|min:1','starts_at'=>'required|date|after:now']);
        return DB::transaction(function()use($r,$business,$v){
            $b=$this->owned($r,$business,true);
            $start=\Illuminate\Support\Carbon::parse($v['starts_at']); $end=$start->copy()->addDays(7);
            abort_if($start->gt(now()->addDays(90)),422);
            if($v['type']==='sponsored_offer') { $o=$b->offers()->lockForUpdate()->findOrFail($v['offer_id']); abort_unless($o->status==='active' && $o->starts_at->lte($start) && $o->ends_at->gte($end),409); }
            else abort_if(!empty($v['offer_id']),422);
            $price=match($v['type']){'featured'=>7,'homepage_banner'=>21,'category'=>10,'sponsored_offer'=>7};
            $a=new Advertisement; $a->forceFill(array_merge($v,['business_id'=>$b->id,'starts_at'=>$start,'ends_at'=>$end,'price'=>$price,'status'=>'pending']))->save(); return $this->result($a,201);
        },3);
    }
    public function payAd(Request $r,int $business,int $ad) {
        $this->sandbox(); return DB::transaction(function()use($r,$business,$ad){
            $b=$this->owned($r,$business,true); $a=Advertisement::where('business_id',$b->id)->lockForUpdate()->findOrFail($ad);
            $key='sandbox-ad-'.$a->id; $p=Payment::where('idempotency_key',$key)->lockForUpdate()->first(); if($p) return $this->result($p);
            abort_unless($a->status==='approved' && $a->starts_at->isFuture() && $a->price>0,409);
            $this->payment($r,'advertisement_id',$a->id,$a->price,$key); $a->status='active'; $a->save(); return $this->result($a,201);
        },3);
    }
    public function adminAds(Request $r)
    {
        $v = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,15,25,50',
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:pending,approved,rejected,active,expired,cancelled',
            'type' => 'nullable|in:featured,homepage_banner,category,sponsored_offer',
            'business_id' => 'nullable|integer|min:1',
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                ...($r->filled('date_from')
                    ? ['after_or_equal:date_from']
                    : []),
            ],
        ]);

        $query = Advertisement::query()->with([
            'business' => fn ($q) => $q->withTrashed()
                ->select(
                    'id','owner_id','category_id','name_en','name_ar',
                    'type','status','verification_status','deleted_at'
                ),
            'business.owner' => fn ($q) => $q->withTrashed()
                ->select(
                    'id','first_name','last_name','email',
                    'role','status','owner_status','deleted_at'
                ),
            'business.category:id,name_en,is_active',
            'offer:id,business_id,title_en,status,starts_at,ends_at',
            'reviewer' => fn ($q) => $q->withTrashed()
                ->select('id','first_name','last_name'),
            'payments:id,advertisement_id,amount,currency,status,provider,paid_at',
        ]);

        foreach (['status','type','business_id'] as $field) {
            if (isset($v[$field])) {
                $query->where($field,$v[$field]);
            }
        }

        if (isset($v['date_from'])) {
            $query->where('starts_at','>=',\Carbon\CarbonImmutable::parse($v['date_from'],'Asia/Amman')->startOfDay()->setTimezone(config('app.timezone','UTC')));
        }

        if (isset($v['date_to'])) {
            $query->where('starts_at','<',\Carbon\CarbonImmutable::parse($v['date_to'],'Asia/Amman')->startOfDay()->addDay()->setTimezone(config('app.timezone','UTC')));
        }

        $search = trim($v['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title_en','like',"%{$search}%")
                    ->orWhere('title_ar','like',"%{$search}%")
                    ->orWhereHas('business',function ($b) use ($search) {
                        $b->withTrashed()
                            ->where(function ($names) use ($search) { $names->where('name_en','like',"%{$search}%")->orWhere('name_ar','like',"%{$search}%"); });
                    });

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $q->orWhere('id',$search)
                        ->orWhere('business_id',$search);
                }
            });
        }

        $counts = Advertisement::query()
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total','status');

        return response()->json([
            'success' => true,
            'statistics' => [
                'total' => (int) $counts->sum(),
                'pending' => (int) ($counts['pending'] ?? 0),
                'approved' => (int) ($counts['approved'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
                'active' => (int) ($counts['active'] ?? 0),
                'expired' => (int) ($counts['expired'] ?? 0),
                'cancelled' => (int) ($counts['cancelled'] ?? 0),
            ],
            'data' => $query->latest('id')->paginate($v['per_page'] ?? 15),
        ]);
    }
    public function moderate(Request $r,int $ad)
    {
        if (is_string($r->input('reason'))) {
            $r->merge(['reason' => trim($r->input('reason'))]);
        }

        $v = $r->validate([
            'action' => 'required|in:approve,reject',
            'reason' => 'required_if:action,reject|nullable|string|max:1000',
        ]);

        return DB::transaction(function () use ($r,$ad,$v) {

            $actor = User::lockForUpdate()
                ->findOrFail($r->user()->id);

            abort_unless(
                $actor->role === 'admin'
                && $actor->status === 'active',
                403
            );

            $snapshot = Advertisement::findOrFail($ad);

            $business = Business::withTrashed()
                ->lockForUpdate()
                ->findOrFail($snapshot->business_id);

            $a = Advertisement::lockForUpdate()->findOrFail($ad);

            abort_unless(
                $a->business_id === $business->id
                && $a->status === 'pending',
                409,
                'Advertisement is no longer pending.'
            );

            abort_if(
                Payment::where('advertisement_id',$a->id)
                    ->lockForUpdate()->get(['id'])->isNotEmpty(),
                409,
                'Advertisement payment requires reconciliation.'
            );

            if ($v['action'] === 'approve') {

                abort_unless(
                    !$business->trashed()
                    && $business->type === 'commercial'
                    && $business->status === 'active'
                    && $business->verification_status === 'approved',
                    409,
                    'Business is not eligible for advertising.'
                );

                abort_unless(
                    $business->owner()->where('role','customer')
                        ->where('status','active')
                        ->where('owner_status','approved')
                        ->exists(),
                    409,
                    'Business owner is not eligible.'
                );

                abort_unless(
                    $business->category()->where('is_active',true)->exists(),
                    409,
                    'Business category is inactive.'
                );

                abort_unless(
                    $a->starts_at
                    && $a->ends_at
                    && $a->starts_at->isFuture()
                    && $a->ends_at->equalTo(
                        $a->starts_at->copy()->addDays(7)
                    ),
                    409,
                    'Advertisement schedule is invalid.'
                );

                $expectedPrice = match ($a->type) {
                    'featured' => '7.000',
                    'homepage_banner' => '21.000',
                    'category' => '10.000',
                    'sponsored_offer' => '7.000',
                    default => null,
                };

                abort_unless(
                    $expectedPrice !== null
                    && $a->price === $expectedPrice,
                    409,
                    'Advertisement price requires review.'
                );

                if ($a->type === 'sponsored_offer') {
                    $offer = Offer::where('business_id',$business->id)
                        ->lockForUpdate()
                        ->find($a->offer_id);

                    abort_unless(
                        $offer
                        && $offer->status === 'active'
                        && $offer->starts_at
                        && $offer->ends_at
                        && $offer->starts_at->lte($a->starts_at)
                        && $offer->ends_at->gte($a->ends_at),
                        409,
                        'Sponsored offer does not cover the advertisement period.'
                    );
                } else {
                    abort_unless($a->offer_id === null,409);
                }
            }

            $a->forceFill([
                'status' => $v['action'] === 'approve'
                    ? 'approved'
                    : 'rejected',
                'reviewed_by' => $actor->id,
                'rejection_reason' => $v['action'] === 'reject'
                    ? $v['reason']
                    : null,
            ])->save();

            return $this->result($a);

        },3);
    }
    public function publicAds(Request $r)
    {
        $v = $r->validate([
            'type' => 'sometimes|in:featured,homepage_banner,category,sponsored_offer',
            'category_id' => 'required_if:type,category|prohibited_unless:type,category|integer|min:1',
            'per_page' => 'sometimes|integer|min:1|max:15',
            'page' => 'sometimes|integer|min:1|max:10000',
        ]);

        $query = Advertisement::active()
            ->whereHas('business', fn ($q) => $q->where('type', 'commercial')
                ->where('status', 'active')->where('verification_status', 'approved')
                ->whereHas('category', fn ($q) => $q->where('is_active', true))
                ->whereHas('owner', fn ($q) => $q->where('status', 'active')
                    ->where('role', 'customer')->where('owner_status', 'approved')))
            ->whereHas('payments', fn ($q) => $q->paid())
            ->where(function ($q) {
                $q->where(fn ($q) => $q->whereIn('type', ['featured', 'homepage_banner', 'category'])
                    ->whereNull('offer_id'))
                    ->orWhere(fn ($q) => $q->where('type', 'sponsored_offer')
                        ->whereHas('offer', function ($offer) {
                            // Keep promotion links aligned with public, bookable offer cards.
                            $used = Booking::query()->occupyingCapacity()
                                ->whereColumn('bookings.offer_id', 'offers.id')->selectRaw('COUNT(*)');
                            $base = 'ROUND(services.price*1000)*offers.minimum_quantity';
                            $cut = "CASE WHEN offers.discount_type='percentage' THEN ROUND(($base)*offers.discount_value/100) ELSE ROUND(offers.discount_value*1000) END";
                            $eligible = Service::query()->whereColumn('services.business_id', 'offers.business_id')
                                ->where(fn ($s) => $s->whereNull('offers.service_id')
                                    ->orWhereColumn('services.id', 'offers.service_id'))
                                ->where('services.status', 'active')->where('is_bookable', true)
                                ->where('price', '>', 0)->where('payment_type', '!=', 'free_reservation')
                                ->where(fn ($s) => $s->whereNull('services.category_id')
                                    ->orWhereHas('category', fn ($c) => $c->where('is_active', true)))
                                ->where(fn ($s) => $s->whereNull('capacity')
                                    ->orWhereColumn('services.capacity', '>=', 'offers.minimum_quantity'))
                                ->whereRaw("($base)<=999999999999 AND ($cut)>0 AND (($base)-($cut))>=0")
                                ->selectRaw('1');
                            $offer->active()->whereColumn('offers.business_id', 'advertisements.business_id')
                                ->where('discount_value', '>', 0)->whereBetween('minimum_quantity', [1, 1000])
                                ->where(fn ($o) => $o->whereNull('usage_limit')
                                    ->orWhereRaw('('.$used->toSql().') < offers.usage_limit', $used->getBindings()))
                                ->whereExists($eligible->toBase());
                        }));
            });
        if (isset($v['type'])) {
            $query->where('type', $v['type']);
        }
        if (isset($v['category_id'])) {
            $root = Category::where('is_active', true)->find($v['category_id']);
            if (!$root) {
                $query->whereRaw('1 = 0');
            } else {
                $ids = [$root->id];
                $front = $ids;
                while ($front) {
                    $front = array_values(array_diff(Category::where('is_active', true)
                        ->whereIn('parent_id', $front)->pluck('id')->all(), $ids));
                    $ids = array_merge($ids, $front);
                }
                $query->whereHas('business', fn ($b) => $b->whereIn('category_id', $ids));
            }
        }

        // Only public placement fields; never expose payments, owner contacts or moderation details.
        return $this->result($query->select([
            'id', 'business_id', 'offer_id', 'title_en', 'title_ar', 'type', 'starts_at', 'ends_at',
        ])->with('business:id,name_en,name_ar')
            ->withExists(['payments as is_sandbox' => fn ($p) => $p->paid()
                ->where('provider', 'manual')
                ->whereRaw("payments.idempotency_key = CONCAT('sandbox-ad-', advertisements.id)")])
            ->latest('id')->paginate($v['per_page'] ?? 15)->withQueryString());
    }
    public function adminSubscriptions(Request $r)
    {
        $v = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,15,25,50',
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:pending,active,expired,cancelled',
            'plan_id' => 'nullable|integer|min:1',
            'period' => 'nullable|in:current,scheduled,ended',
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                ...($r->filled('date_from')
                    ? ['after_or_equal:date_from']
                    : []),
            ],
        ]);

        $now = now();

        $query = Subscription::query()->with([
            'business' => fn ($q) => $q->withTrashed()
                ->select('id','owner_id','name_en','name_ar','status','deleted_at'),
            'business.owner' => fn ($q) => $q->withTrashed()
                ->select('id','first_name','last_name','email'),
            'subscriptionPlan:id,name_en,name_ar,monthly_price,commission_rate,is_active',
            'payments:id,subscription_id,amount,currency,status,provider,paid_at',
        ]);

        if (isset($v['status'])) {
            $query->where('status',$v['status']);
        }

        if (isset($v['plan_id'])) {
            $query->where('subscription_plan_id',$v['plan_id']);
        }

        if (isset($v['period'])) {
            $query->where('status','active');
            if ($v['period'] === 'current') $query->where('starts_at','<=',$now)->where('ends_at','>',$now);
            elseif ($v['period'] === 'scheduled') $query->where('starts_at','>',$now)->where('ends_at','>',$now);
            else $query->where('ends_at','<=',$now);
        }

        if (isset($v['date_from'])) {
            $query->where('starts_at','>=',\Carbon\CarbonImmutable::parse($v['date_from'],'Asia/Amman')->startOfDay()->setTimezone(config('app.timezone','UTC')));
        }

        if (isset($v['date_to'])) {
            $query->where('starts_at','<',\Carbon\CarbonImmutable::parse($v['date_to'],'Asia/Amman')->startOfDay()->addDay()->setTimezone(config('app.timezone','UTC')));
        }

        $search = trim($v['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->whereHas('business',function ($b) use ($search) {
                    $b->withTrashed()
                        ->where(function ($names) use ($search) { $names->where('name_en','like',"%{$search}%")->orWhere('name_ar','like',"%{$search}%"); });
                })->orWhereHas('subscriptionPlan',function ($p) use ($search) {
                    $p->where('name_en','like',"%{$search}%")
                        ->orWhere('name_ar','like',"%{$search}%");
                })->orWhereHas('business',function ($b) use ($search) {
                    $b->withTrashed()->whereHas('owner',function ($u) use ($search) {
                        $u->withTrashed()->where(function ($u) use ($search) {
                            $u->where('first_name','like',"%{$search}%")
                                ->orWhere('last_name','like',"%{$search}%")
                                ->orWhere('email','like',"%{$search}%");
                        });
                    });
                });

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $q->orWhere('id',$search)
                        ->orWhere('business_id',$search);
                }
            });
        }

        $counts = Subscription::query()
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total','status');

        $valid = Subscription::query()
            ->where('status','active')
            ->where('starts_at','<=',$now)
            ->where('ends_at','>',$now)
            ->count();

        $elapsed = Subscription::query()
            ->where('status','active')
            ->where('ends_at','<=',$now)
            ->count();

        $gross = Payment::query()
            ->whereNotNull('subscription_id')
            ->where('currency','JOD')
            ->whereNotNull('paid_at')
            ->whereIn('status',['paid','partially_refunded','refunded'])
            ->sum('amount');

        return response()->json([
            'success' => true,
            'statistics' => [
                'total' => (int) $counts->sum(),
                'active' => $valid,
                'pending' => (int) ($counts['pending'] ?? 0),
                'expired' => (int) ($counts['expired'] ?? 0),
                'cancelled' => (int) ($counts['cancelled'] ?? 0),
                'elapsed_active' => $elapsed,
                'gross_payments_jod' => (string) $gross,
            ],
            'data' => $query->latest('id')->paginate($v['per_page'] ?? 15),
        ]);
    }
}
