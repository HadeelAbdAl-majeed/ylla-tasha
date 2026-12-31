<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Models\{Payment,Refund,WalletTransaction,AvailabilitySlot,Offer,AiPlan,SubscriptionPlan,User,Business,Service,Booking,VerificationRequest,Report,Advertisement,Withdrawal};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
class OperationsController extends Controller
{
    private function result($data) { return response()->json(['success'=>true,'data'=>$data]); }
    private function listing(Request $request, $query, array $filters) {
        $rules=['page'=>'nullable|integer|min:1','per_page'=>'nullable|integer|min:1|max:100'];
        foreach($filters as $field=>$rule) $rules[$field]=$rule;
        $v=$request->validate($rules);
        foreach($filters as $field=>$rule) if(isset($v[$field])) $query->where($field,$v[$field]);
        return $this->result($query->latest('id')->paginate($v['per_page']??20));
    }
    public function payments(Request $r)
    {
        $validated = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:pending,paid,failed,cancelled,partially_refunded,refunded',
            'target_type' => 'nullable|in:booking,subscription,advertisement',
            'payment_method' => 'nullable|in:card,cash,wallet,bank_transfer',
            'provider' => 'nullable|in:stripe,manual',
            'record_scope' => 'nullable|in:sandbox,unverified',
            'date_basis' => 'nullable|in:created,paid',
            'user_id' => 'nullable|integer|min:1',
            'booking_id' => 'nullable|integer|min:1',
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                ...($r->filled('date_from')
                    ? ['after_or_equal:date_from']
                    : []),
            ],
        ]);

        $scopeSql = \App\Support\AdminPaymentRecordScope::SQL;
        $query = Payment::query()->select('payments.*')->selectRaw($scopeSql.' AS record_scope')->with([
            'user' => fn ($query) => $query
                ->withTrashed()
                ->select('id', 'first_name', 'last_name', 'email'),
            'booking:id,booking_number,status',
            'subscription:id,business_id,status',
            'advertisement:id,business_id,title_en,status',
            'refunds:id,payment_id,amount,status,refunded_at',
        ]);

        foreach ([
            'status',
            'payment_method',
            'provider',
            'user_id',
            'booking_id',
        ] as $field) {
            if (isset($validated[$field])) {
                $query->where($field, $validated[$field]);
            }
        }

        if (isset($validated['target_type'])) {
            $targetColumns = [
                'booking' => 'booking_id',
                'subscription' => 'subscription_id',
                'advertisement' => 'advertisement_id',
            ];

            $query->whereNotNull(
                $targetColumns[$validated['target_type']]
            );
        }

        if (isset($validated['record_scope'])) {
            $query->whereRaw('('.$scopeSql.') = ?', [$validated['record_scope']]);
        }
        $dateColumn = ($validated['date_basis'] ?? 'created') === 'paid' ? 'paid_at' : 'created_at';
        if (isset($validated['date_from'])) {
            $query->where($dateColumn, '>=', \Carbon\CarbonImmutable::parse($validated['date_from'], 'Asia/Amman')->startOfDay()->setTimezone(config('app.timezone','UTC')));
        }
        if (isset($validated['date_to'])) {
            $query->where($dateColumn, '<', \Carbon\CarbonImmutable::parse($validated['date_to'], 'Asia/Amman')->startOfDay()->addDay()->setTimezone(config('app.timezone','UTC')));
        }

        $search = trim($validated['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($query) use ($search) {
                $query->whereHas('user', function ($user) use ($search) {
                    $user->withTrashed()->where(function ($user) use ($search) {
                        $user->where('first_name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhereRaw(
                                "CONCAT(first_name, ' ', last_name) LIKE ?",
                                ["%{$search}%"]
                            );
                    });
                })->orWhereHas('booking', function ($booking) use ($search) {
                    $booking->where(
                        'booking_number',
                        'like',
                        "%{$search}%"
                    );
                });

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $query->orWhere('id', $search)
                        ->orWhere('booking_id', $search);
                }
            });
        }

        $counts = Payment::query()
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return response()->json([
            'success' => true,
            'sandbox' => app()->environment(['local','testing']),
            'statistics' => [
                'total' => (int) $counts->sum(),
                'paid' => (int) ($counts['paid'] ?? 0),
                'pending' => (int) ($counts['pending'] ?? 0),
                'failed' => (int) ($counts['failed'] ?? 0),
                'cancelled' => (int) ($counts['cancelled'] ?? 0),
                'refunded' => (int) ($counts['refunded'] ?? 0),
                'partially_refunded' => (int) ($counts['partially_refunded'] ?? 0),
            ],
            'data' => $query
                ->latest('id')
                ->paginate($validated['per_page'] ?? 15),
        ]);
    }
    public function refunds(Request $r)
    {
        $v = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:pending,processing,refunded,failed,rejected',
            'payment_id' => 'nullable|integer|min:1',
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                ...($r->filled('date_from') ? ['after_or_equal:date_from'] : []),
            ],
        ]);

        $query = Refund::with([
            'payment',
            'payment.booking:id,booking_number,status',
            'payment.user' => fn ($q) => $q->withTrashed()
                ->select('id','first_name','last_name','email'),
            'processor' => fn ($q) => $q->withTrashed()
                ->select('id','first_name','last_name'),
        ]);

        foreach (['status','payment_id'] as $field) {
            if (isset($v[$field])) {
                $query->where($field, $v[$field]);
            }
        }

        if (isset($v['date_from'])) {
            $query->where('created_at', '>=', \Carbon\CarbonImmutable::parse($v['date_from'],'Asia/Amman')->startOfDay()->setTimezone(config('app.timezone','UTC')));
        }

        if (isset($v['date_to'])) {
            $query->where('created_at', '<', \Carbon\CarbonImmutable::parse($v['date_to'],'Asia/Amman')->startOfDay()->addDay()->setTimezone(config('app.timezone','UTC')));
        }

        $search = trim($v['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('reason', 'like', "%{$search}%")
                    ->orWhereHas('payment.booking', function ($b) use ($search) {
                        $b->where('booking_number', 'like', "%{$search}%");
                    })
                    ->orWhereHas('payment.user', function ($u) use ($search) {
                        $u->withTrashed()->where(function ($u) use ($search) {
                            $u->where('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        });
                    });

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $q->orWhere('id', $search)
                        ->orWhere('payment_id', $search);
                }
            });
        }

        $counts = Refund::query()
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total','status');

        return response()->json([
            'success' => true,
            'statistics' => [
                'total' => (int) $counts->sum(),
                'refunded' => (int) ($counts['refunded'] ?? 0),
                'pending' => (int) ($counts['pending'] ?? 0),
                'processing' => (int) ($counts['processing'] ?? 0),
                'failed' => (int) ($counts['failed'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
            ],
            'data' => $query->latest('id')
                ->paginate($v['per_page'] ?? 15),
        ]);
    }
    public function ledger(Request $r)
    {
        $v=$r->validate([
            'page'=>'nullable|integer|min:1',
            'per_page'=>'nullable|integer|min:1|max:100',
            'business_id'=>'nullable|integer|min:1',
            'status'=>'nullable|in:pending,available,reversed',
            'direction'=>'nullable|in:credit,debit',
            'transaction_type'=>'nullable|in:booking_revenue,commission,refund,withdrawal,withdrawal_reversal,adjustment,advertising_credit',
            'scope'=>'nullable|in:cash,advertising',
            'currency'=>['nullable','regex:/^[A-Z]{3}$/D'],
            'date_from'=>'nullable|date_format:Y-m-d',
            'date_to'=>['nullable','date_format:Y-m-d',...($r->filled('date_from')?['after_or_equal:date_from']:[])],
        ]);
        $query=WalletTransaction::query();
        foreach(['business_id','status','direction','transaction_type','currency'] as $field) {
            if(isset($v[$field])) $query->where($field,$v[$field]);
        }
        if(($v['scope']??null)==='cash') $query->where('transaction_type','!=','advertising_credit');
        if(($v['scope']??null)==='advertising') $query->where('transaction_type','advertising_credit');
        if(isset($v['date_from'])) $query->where('created_at','>=',\Carbon\CarbonImmutable::parse($v['date_from'],'Asia/Amman')->startOfDay()->setTimezone(config('app.timezone','UTC')));
        if(isset($v['date_to'])) $query->where('created_at','<',\Carbon\CarbonImmutable::parse($v['date_to'],'Asia/Amman')->startOfDay()->addDay()->setTimezone(config('app.timezone','UTC')));

        // These are matched ledger entries, never a bank balance or a withdrawal entitlement.
        $scopeSql="CASE WHEN transaction_type = 'advertising_credit' THEN 'advertising' ELSE 'cash' END";
        $summary=(clone $query)->selectRaw("currency, status, direction, ".$scopeSql." AS scope, COUNT(*) AS total, SUM(amount) AS amount")
            ->groupBy('currency','status','direction','scope')->orderBy('currency')->orderBy('scope')->orderBy('status')->orderBy('direction')->get();
        $page=$query->select(['id','business_id','booking_id','payment_id','refund_id','withdrawal_id','transaction_type','direction','amount','currency','status','available_at','created_at'])
            ->with(['business'=>fn($q)=>$q->withTrashed()->select('id','name_en','name_ar')])
            ->latest('id')->paginate($v['per_page']??20);
        return $this->result($page->toArray()+['summary'=>$summary,'sandbox'=>app()->environment(['local','testing'])]);
    }
    public function slots(Request $r)
    {
        $v = $r->validate([
            'page'=>'nullable|integer|min:1',
            'per_page'=>'nullable|integer|min:1|max:100',
            'service_id'=>'nullable|integer|min:1',
            'status'=>'nullable|in:available,blocked,closed',
            'search'=>'nullable|string|max:200',
            'date_from'=>'nullable|date_format:Y-m-d',
            'date_to'=>['nullable','date_format:Y-m-d',...($r->filled('date_from') ? ['after_or_equal:date_from'] : [])],
        ]);
        $query = AvailabilitySlot::query()->with([
            'service'=>fn ($q) => $q->withTrashed()->select('id','business_id','name_en','name_ar','capacity','deleted_at'),
            'service.business'=>fn ($q) => $q->withTrashed()->select('id','name_en','name_ar'),
        ])->withSum(['bookings as occupied_quantity'=>fn ($q) => $q->occupyingCapacity()], 'quantity');
        foreach (['service_id','status'] as $key) {
            if (isset($v[$key])) $query->where($key,$v[$key]);
        }
        if ($search = trim($v['search'] ?? '')) {
            $query->whereHas('service', function ($service) use ($search) {
                $service->withTrashed()->where(function ($names) use ($search) {
                    $names->where('name_en','like',"%{$search}%")
                        ->orWhere('name_ar','like',"%{$search}%")
                        ->orWhereHas('business', function ($business) use ($search) {
                            $business->withTrashed()->where(function ($names) use ($search) {
                                $names->where('name_en','like',"%{$search}%")->orWhere('name_ar','like',"%{$search}%");
                            });
                        });
                });
            });
        }
        $zone = config('app.timezone','UTC');
        if (isset($v['date_from'])) {
            $query->where('starts_at','>=',\Carbon\CarbonImmutable::createFromFormat('!Y-m-d',$v['date_from'],'Asia/Amman')->setTimezone($zone));
        }
        if (isset($v['date_to'])) {
            $query->where('starts_at','<',\Carbon\CarbonImmutable::createFromFormat('!Y-m-d',$v['date_to'],'Asia/Amman')->addDay()->setTimezone($zone));
        }
        $page = $query->orderByDesc('starts_at')->orderByDesc('id')->paginate($v['per_page'] ?? 20);
        $page->through(function ($slot) {
            $occupied = (int) ($slot->occupied_quantity ?? 0);
            $capacity = $slot->service
                ? min((int) $slot->capacity, (int) ($slot->service->capacity ?? $slot->capacity))
                : null;
            $slot->setAttribute('occupied_quantity',$occupied);
            $slot->setAttribute('effective_capacity',$capacity);
            $slot->setAttribute('remaining_capacity',$capacity === null ? null : max(0,$capacity-$occupied));
            return $slot;
        });
        return $this->result($page);
    }
    public function offers(Request $r)
    {
        $v = $r->validate([
            'page'=>'nullable|integer|min:1',
            'per_page'=>'nullable|integer|min:1|max:100',
            'business_id'=>'nullable|integer|min:1',
            'status'=>'nullable|in:draft,active,inactive,expired',
            'offer_type'=>'nullable|in:last_minute,weekday,group,seasonal,family,early_bird,limited,bundle',
            'discount_type'=>'nullable|in:percentage,fixed_amount',
            'period'=>'nullable|in:upcoming,current,ended',
            'search'=>'nullable|string|max:200',
        ]);
        $now = now();
        $query = Offer::query()->with([
            'business'=>fn ($q) => $q->withTrashed()->select('id','name_en','name_ar'),
            'service'=>fn ($q) => $q->withTrashed()->select('id','name_en','name_ar'),
        ])->withCount(['bookings as used_count'=>fn ($q) => $q->occupyingCapacity()]);
        foreach (['business_id','status','offer_type','discount_type'] as $key) {
            if (isset($v[$key])) $query->where($key,$v[$key]);
        }
        $search = trim($v['search'] ?? '');
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title_en','like',"%{$search}%")->orWhere('title_ar','like',"%{$search}%")
                    ->orWhereHas('business', function ($business) use ($search) {
                        $business->withTrashed()->where(function ($names) use ($search) {
                            $names->where('name_en','like',"%{$search}%")->orWhere('name_ar','like',"%{$search}%");
                        });
                    });
            });
        }
        match ($v['period'] ?? null) {
            'ended' => $query->where('ends_at','<=',$now),
            'upcoming' => $query->where('starts_at','>',$now)->where('ends_at','>',$now),
            'current' => $query->where('starts_at','<=',$now)->where('ends_at','>',$now),
            default => null,
        };
        $page = $query->latest('id')->paginate($v['per_page'] ?? 20);
        $page->through(function ($offer) use ($now) {
            $used = (int) $offer->used_count;
            $remaining = $offer->usage_limit === null ? null : max(0,(int) $offer->usage_limit-$used);
            $period = $offer->ends_at->lte($now) ? 'ended' : ($offer->starts_at->gt($now) ? 'upcoming' : 'current');
            $offer->setAttribute('used_count',$used);
            $offer->setAttribute('remaining_uses',$remaining);
            $offer->setAttribute('period_state',$period);
            return $offer;
        });
        return $this->result($page);
    }
    public function plans(Request $r) {
        // Operational metadata only: do not select prompts, user identifiers, titles or plan snapshots.
        return $this->listing($r,AiPlan::select('id','location_id','plan_type','language','status','estimated_total','created_at')
            ->with('location:id,name_en,name_ar'),[
                'status'=>'nullable|in:pending,generated,failed','plan_type'=>'nullable|in:budget_challenge,real_time_trip_planner',
                'language'=>'nullable|in:en,ar','location_id'=>'nullable|integer|min:1',
            ]);
    }
    public function subscriptionPlans() { return $this->result(SubscriptionPlan::orderBy('id')->get()); }
    public function updatePlan(Request $r,int $plan) {
        $v=$r->validate(['monthly_price'=>'sometimes|required|numeric|decimal:0,3|min:0|max:999999999.999','commission_rate'=>'sometimes|required|numeric|decimal:0,2|min:0|max:100']);
        abort_if(!$v,422,'No pricing changes supplied.');
        return DB::transaction(function() use($r,$plan,$v){
            $actor=User::lockForUpdate()->findOrFail($r->user()->id);
            abort_unless($actor->role==='admin' && $actor->status==='active',403);
            $p=SubscriptionPlan::lockForUpdate()->findOrFail($plan);
            $p->fill($v)->save();
            return $this->result($p);
        },3);
    }
    public function overview() {
        return $this->result([
            'pending_verifications'=>VerificationRequest::where('status','pending')->count(),
            'open_reports'=>Report::whereIn('status',['pending','reviewing'])->count(),
            'pending_ads'=>Advertisement::where('status','pending')->count(),
            'pending_withdrawals'=>Withdrawal::where('status','pending')->count(),
            'generated_plans'=>AiPlan::where('status','generated')->count(),
            'payments_by_currency_status'=>Payment::query()->selectRaw('currency,status,COUNT(*) as total,SUM(amount) as amount')->groupBy('currency','status')->get(),
            'completed_booking_value_by_currency'=>Booking::where('status','completed')->selectRaw('currency,SUM(total_amount) as booking_value,SUM(commission_amount) as assessed_commission')->groupBy('currency')->get(),
        ]);
    }
}
