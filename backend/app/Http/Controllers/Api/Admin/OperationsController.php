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

        $query = Payment::query()->with([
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

        if (isset($validated['date_from'])) {
            $query->where(
                'created_at',
                '>=',
                $validated['date_from'].' 00:00:00'
            );
        }

        if (isset($validated['date_to'])) {
            $query->where(
                'created_at',
                '<',
                \Illuminate\Support\Carbon::parse(
                    $validated['date_to']
                )->addDay()->startOfDay()
            );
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
            $query->whereDate('created_at', '>=', $v['date_from']);
        }

        if (isset($v['date_to'])) {
            $query->whereDate('created_at', '<=', $v['date_to']);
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
    public function ledger(Request $r) { return $this->listing($r,WalletTransaction::query(),['business_id'=>'nullable|integer|min:1','status'=>'nullable|in:pending,available,reversed','direction'=>'nullable|in:credit,debit']); }
    public function slots(Request $r) { return $this->listing($r,AvailabilitySlot::with('service:id,business_id,name_en'),['service_id'=>'nullable|integer|min:1','status'=>'nullable|in:available,blocked,closed']); }
    public function offers(Request $r) { return $this->listing($r,Offer::query(),['business_id'=>'nullable|integer|min:1','status'=>'nullable|in:draft,active,inactive,expired']); }
    public function plans(Request $r) { return $this->listing($r,AiPlan::select('id','location_id','plan_type','language','status','estimated_total','created_at'),['status'=>'nullable|in:pending,generated,failed','plan_type'=>'nullable|in:budget_challenge,real_time_trip_planner']); }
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