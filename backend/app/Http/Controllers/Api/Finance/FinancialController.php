<?php
namespace App\Http\Controllers\Api\Finance;
use App\Http\Controllers\Controller;
use App\Models\{Booking,Business,Payment,Refund,WalletTransaction,Withdrawal};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FinancialController extends Controller
{
    private function sandbox(): void { abort_unless(app()->environment(['local','testing']),403,'Sandbox only.'); }
    private function fils($amount): int { return (int) str_replace('.','',number_format((float)$amount,3,'.','')); }
    private function money(int $amount): string { return number_format($amount/1000,3,'.',''); }
    private function result($data,int $status=200) { return response()->json(['success'=>true,'data'=>$data],$status); }
    private function business(Request $r,int $id): Business { return Business::where('owner_id',$r->user()->id)->where('type','commercial')->lockForUpdate()->findOrFail($id); }
    private function balance(int $id): int {
        // Read current ledger entries under transaction locks.
        $entries = WalletTransaction::where('business_id', $id)
            ->inCurrency()
            ->available()
            ->cashTransactions()
            ->orderBy('id')
            ->lockForUpdate()
            ->get(['amount', 'direction']);

        $balance = 0;

        foreach ($entries as $entry) {
            $amount = $this->fils($entry->amount);
            $balance += $entry->direction === 'credit'
                ? $amount
                : -$amount;
        }

        return $balance;
    }
    private function entry(array $data): void { (new WalletTransaction)->forceFill($data+['currency'=>'JOD','status'=>'available','available_at'=>now()])->save(); }
    public function pay(Request $r,int $booking) {
        $this->sandbox();
        return DB::transaction(function()use($r,$booking){
            // Revalidate the authenticated customer before payment.
            $customer = \App\Models\User::lockForUpdate()
                ->findOrFail($r->user()->id);

            abort_unless(
                $customer->role === 'customer'
                && $customer->status === 'active',
                403
            );

            $b = Booking::where('user_id', $customer->id)
                ->lockForUpdate()
                ->findOrFail($booking);
            $key='sandbox-booking-'.$b->id;
            $existing=Payment::where('idempotency_key',$key)->first();
            if($existing) return $this->result($existing);
            abort_unless($b->status==='pending_payment' && $b->expires_at && $b->expires_at->isFuture() && $b->availabilitySlot->starts_at->isFuture() && $b->currency==='JOD' && $b->requires_online_payment,409,'Booking not payable.');
            $amount=$b->payment_type==='deposit'?$b->deposit_amount:$b->total_amount;
            abort_unless($this->fils($amount)>0 && $this->fils($amount)<=$this->fils($b->total_amount) && !$b->payments()->exists(),409);
            $p=new Payment; $p->forceFill(['user_id'=>$b->user_id,'booking_id'=>$b->id,'amount'=>$amount,'currency'=>'JOD','payment_method'=>'card','provider'=>'manual','idempotency_key'=>$key,'status'=>'paid','paid_at'=>now()])->save();
            $b->forceFill(['status'=>'confirmed','confirmed_at'=>now(),'expires_at'=>null])->save();
            return $this->result($p,201);
        },3);
    }
    public function payments(Request $r)
    {
        $v = $r->validate([
            'scope' => 'sometimes|in:all,booking',
            'status' => 'sometimes|in:pending,paid,failed,cancelled,partially_refunded,refunded',
            'booking_id' => 'sometimes|integer|min:1',
            'page' => 'sometimes|integer|min:1|max:10000',
        ]);
        $userId = $r->user()->id;
        $query = Payment::query()->where('user_id', $userId)
            ->where(fn($q) => $q->whereNull('booking_id')->orWhereHas('booking', fn($b) => $b->where('user_id', $userId)))
            ->select(['id','booking_id','subscription_id','advertisement_id','amount','currency','payment_method','provider',
                'idempotency_key','status','paid_at','created_at','updated_at'])
            ->with([
                'booking:id,booking_number,status',
                // Only amounts, public state and dates are needed to track refunds.
                'refunds' => fn($q) => $q->select('id','payment_id','amount','status','refunded_at','created_at')->orderBy('id','desc'),
            ]);
        // Preserve the existing all-payment default; the customer booking history opts into booking scope.
        if (($v['scope'] ?? 'all') === 'booking' || isset($v['booking_id'])) $query->whereNotNull('booking_id');
        if (isset($v['booking_id'])) $query->where('booking_id', $v['booking_id']);
        if (isset($v['status'])) $query->where('status', $v['status']);
        $page = $query->latest('id')->paginate(15)->through(function(Payment $p) {
            // The existing simulator uses this exact key and provider. Never infer real money was moved.
            return $p->toArray() + ['is_sandbox' => $p->booking_id !== null && $p->provider === 'manual'
                && $p->idempotency_key === 'sandbox-booking-'.$p->booking_id];
        });
        return $this->result($page);
    }
    public function refundablePayments(Request $r)
    {
        $v = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,15,25,50',
            'search' => 'nullable|string|max:200',
        ]);

        $query = Payment::query()
            ->whereNotNull('booking_id')
            ->where('status','paid')
            ->where('provider','manual')
            ->where('currency','JOD')
            ->where('amount','>',0)
            ->whereRaw(
                "idempotency_key = CONCAT('sandbox-booking-', booking_id)"
            )
            ->whereDoesntHave('refunds')
            ->whereHas('booking', function ($b) {
                $b->where('status','confirmed')
                    ->whereNull('checked_in_at')
                    ->where(function ($q) {
                        $q->whereNull('cancellation_policy_snapshot')
                            ->orWhereRaw('JSON_LENGTH(cancellation_policy_snapshot) = 0');
                    })
                    ->whereDoesntHave('walletTransactions')
                    ->whereHas('availabilitySlot', function ($slot) {
                        $slot->where('starts_at','>',now());
                    });
            })
            ->with([
                'user' => fn ($q) => $q->withTrashed()
                    ->select('id','first_name','last_name','email'),
                'booking:id,booking_number,status,availability_slot_id,payment_type',
                'booking.availabilitySlot:id,starts_at,ends_at',
            ]);

        $search = trim($v['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->whereHas('booking', function ($b) use ($search) {
                    $b->where('booking_number','like',"%{$search}%");
                })->orWhereHas('user', function ($u) use ($search) {
                    $u->withTrashed()->where(function ($u) use ($search) {
                        $u->where('first_name','like',"%{$search}%")
                            ->orWhere('last_name','like',"%{$search}%")
                            ->orWhere('email','like',"%{$search}%");
                    });
                });

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $q->orWhere('id',$search)
                        ->orWhere('booking_id',$search);
                }
            });
        }

        return response()->json([
            'success' => true,
            'sandbox' => app()->environment(['local','testing']),
            'data' => $query->latest('id')->paginate($v['per_page'] ?? 15),
        ]);
    }

    public function refund(Request $r,int $booking) {
        $this->sandbox();
        if (is_string($r->input('reason'))) {
            $r->merge(['reason' => trim($r->input('reason'))]);
        }
        $v=$r->validate(['reason'=>'required|string|max:1000']);
        return DB::transaction(function()use($r,$booking,$v){
            $actor = \App\Models\User::lockForUpdate()
                ->findOrFail($r->user()->id);

            abort_unless(
                $actor->role === 'admin' && $actor->status === 'active',
                403
            );

            $b=Booking::lockForUpdate()->findOrFail($booking);
            $p=$b->payments()->where('idempotency_key','sandbox-booking-'.$b->id)->lockForUpdate()->firstOrFail();
            $existing=$p->refunds()->successful()->first(); if($existing) return $this->result($existing);
            abort_unless($b->status==='confirmed' && !$b->checked_in_at && $b->availabilitySlot->starts_at->isFuture() && empty($b->cancellation_policy_snapshot) && $p->status==='paid' && $p->provider==='manual' && $p->currency==='JOD' && $this->fils($p->amount)>0 && !$p->refunds()->exists() && !$b->walletTransactions()->exists(),409,'Manual review required.');
            $refund=new Refund; $refund->forceFill(['payment_id'=>$p->id,'processed_by'=>$r->user()->id,'amount'=>$p->amount,'reason'=>$v['reason'],'status'=>'refunded','refunded_at'=>now()])->save();
            $p->status='refunded'; $p->save();
            $b->forceFill(['status'=>'cancelled','cancelled_at'=>now(),'cancellation_reason'=>$v['reason'],'qr_token_hash'=>null])->save();
            return $this->result($refund,201);
        },3);
    }
    private function settlementPayments()
    {
        return Payment::query()
            ->whereNotNull('booking_id')
            ->where('status', 'paid')
            ->where('provider', 'manual')
            ->where('currency', 'JOD')
            ->where('amount', '>', 0)
            ->whereNotNull('paid_at')
            ->whereRaw(
                "idempotency_key = CONCAT('sandbox-booking-', booking_id)"
            )
            ->whereDoesntHave('refunds')
            ->whereHas('booking', function ($b) {
                $b->where('status', 'completed')
                    ->whereNotNull('completed_at')
                    ->whereNotNull('checked_in_at')
                    ->where('currency', 'JOD')
                    ->where('commission_amount', '>=', 0)
                    ->whereColumn(
                        'bookings.commission_amount',
                        '<=',
                        'payments.amount'
                    )
                    ->whereDoesntHave('walletTransactions')
                    ->whereHas(
                        'availabilitySlot.service.business',
                        fn ($q) => $q->where('type', 'commercial')
                    );
            });
    }

    public function eligibleSettlements(Request $r)
    {
        $v = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,15,25,50',
            'search' => 'nullable|string|max:200',
        ]);

        $base = $this->settlementPayments();

        $query = (clone $base)->with([
            'booking',
            'booking.availabilitySlot.service.business:id,name_en,type',
        ]);

        $search = trim($v['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->whereHas(
                    'booking',
                    fn ($b) => $b->where(
                        'booking_number',
                        'like',
                        "%{$search}%"
                    )
                )->orWhereHas(
                    'booking.availabilitySlot.service.business',
                    fn ($b) => $b->where(
                        'name_en',
                        'like',
                        "%{$search}%"
                    )
                );

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $q->orWhere('id', $search)
                        ->orWhere('booking_id', $search);
                }
            });
        }

        return response()->json([
            'success' => true,
            'sandbox' => app()->environment(['local','testing']),
            'statistics' => [
                'eligible' => (clone $base)->count(),
            ],
            'data' => $query->latest('id')->paginate($v['per_page'] ?? 15),
        ]);
    }

    public function settlementHistory(Request $r)
    {
        $v = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,15,25,50',
            'search' => 'nullable|string|max:200',
        ]);

        $base = WalletTransaction::query()
            ->where('transaction_type', 'booking_revenue')
            ->where('direction', 'credit')
            ->where('currency', 'JOD')
            ->whereNotNull('booking_id')
            ->whereRaw(
                "idempotency_key = CONCAT('settlement-', booking_id, '-revenue')"
            );

        $query = (clone $base)->with([
            'booking:id,booking_number,commission_amount,status',
            'business' => fn ($q) => $q->withTrashed()
                ->select('id','name_en'),
        ]);

        $search = trim($v['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->whereHas(
                    'booking',
                    fn ($b) => $b->where(
                        'booking_number',
                        'like',
                        "%{$search}%"
                    )
                )->orWhereHas(
                    'business',
                    fn ($b) => $b->withTrashed()
                        ->where('name_en','like',"%{$search}%")
                );

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $q->orWhere('booking_id', $search)
                        ->orWhere('payment_id', $search);
                }
            });
        }

        $page = $query->latest('id')->paginate($v['per_page'] ?? 15);

        $fees = WalletTransaction::query()
            ->whereIn('booking_id', $page->getCollection()->pluck('booking_id'))
            ->where('transaction_type', 'commission')
            ->where('direction', 'debit')
            ->where('currency', 'JOD')
            ->whereRaw(
                "idempotency_key = CONCAT('settlement-', booking_id, '-commission')"
            )
            ->get()
            ->keyBy('booking_id');

        $page->through(function ($entry) use ($fees) {
            $fee = $fees->get($entry->booking_id);

            $consistent = $entry->status === 'available'
                && $entry->booking !== null
                && (
                    ($fee === null
                        && $this->fils($entry->booking->commission_amount) === 0)
                    || (
                        $fee !== null
                        && $fee->status === 'available'
                        && $fee->business_id === $entry->business_id
                        && $fee->payment_id === $entry->payment_id
                        && $this->fils($fee->amount) <= $this->fils($entry->amount)
                        && $this->fils($fee->amount) === $this->fils(
                            $entry->booking->commission_amount
                        )
                    )
                );

            return [
                'id' => $entry->id,
                'booking_id' => $entry->booking_id,
                'booking_number' => $entry->booking?->booking_number,
                'business_name' => $entry->business?->name_en,
                'payment_id' => $entry->payment_id,
                'gross' => $entry->amount,
                'commission' => $fee?->amount ?? (
                    $consistent ? '0.000' : null
                ),
                'net' => $consistent
                    ? $this->money(
                        $this->fils($entry->amount)
                        - $this->fils($fee?->amount ?? 0)
                    )
                    : null,
                'status' => $consistent ? 'settled' : 'review_required',
                'created_at' => $entry->created_at,
            ];
        });

        return response()->json([
            'success' => true,
            'statistics' => [
                'recorded' => (clone $base)->count(),
                'gross' => (string) (clone $base)
                    ->where('status','available')
                    ->sum('amount'),
            ],
            'data' => $page,
        ]);
    }

    public function settle(Request $r,int $booking) {
        $this->sandbox();
        return DB::transaction(function()use($r,$booking){
            $actor = \App\Models\User::lockForUpdate()
                ->findOrFail($r->user()->id);

            abort_unless(
                $actor->role === 'admin'
                && $actor->status === 'active',
                403
            );

            $b=Booking::findOrFail($booking);
            $business=Business::lockForUpdate()->findOrFail($b->availabilitySlot->service->business_id);
            $b=Booking::lockForUpdate()->findOrFail($booking);
            abort_unless($b->status==='completed' && $b->completed_at && $b->checked_in_at && $b->currency==='JOD' && $business->type==='commercial',409);
            $key='settlement-'.$b->id;
            if(WalletTransaction::where('idempotency_key',$key.'-revenue')->exists()) return $this->result(['settled'=>true]);
            $p=$b->payments()
                ->where('idempotency_key','sandbox-booking-'.$b->id)
                ->where('status','paid')
                ->where('provider','manual')
                ->where('currency','JOD')
                ->where('amount','>',0)
                ->whereNotNull('paid_at')
                ->lockForUpdate()
                ->first();
            abort_unless($p && !$p->refunds()->exists() && !$b->walletTransactions()->exists(),409,'No eligible online payment.');
            $gross=$this->fils($p->amount); $fee=$this->fils($b->commission_amount);
            abort_if($fee<0 || $fee>$gross,409,'Commission exceeds collected funds; manual reconciliation required.');
            $base=['business_id'=>$business->id,'booking_id'=>$b->id,'payment_id'=>$p->id];
            $this->entry($base+['transaction_type'=>'booking_revenue','direction'=>'credit','amount'=>$p->amount,'idempotency_key'=>$key.'-revenue']);
            if($fee>0) $this->entry($base+['transaction_type'=>'commission','direction'=>'debit','amount'=>$this->money($fee),'idempotency_key'=>$key.'-commission']);
            return $this->result(['settled'=>true,'net'=>$this->money($gross-$fee)]);
        },3);
    }
    public function wallet(Request $r,int $business) {
        return DB::transaction(function()use($r,$business){
            $b=$this->business($r,$business); $reserved=$this->fils($b->withdrawals()->reserved()->where('currency','JOD')->sum('amount'));
            return $this->result(['balance'=>$this->money($this->balance($b->id)),'reserved'=>$this->money($reserved),'available'=>$this->money(max(0,$this->balance($b->id)-$reserved)),'transactions'=>$b->walletTransactions()->latest('id')->paginate(15)]);
        });
    }
    public function withdraw(Request $r,int $business) {
        $this->sandbox(); $v=$r->validate(['amount'=>'required|numeric|decimal:0,3|min:0.001|max:999999999.999','method'=>'required|in:bank_transfer,mobile_wallet']);
        return DB::transaction(function()use($r,$business,$v){
            $b=$this->business($r,$business); abort_unless($b->status==='active' && $b->verification_status==='approved',409);
            $reserved=$this->fils($b->withdrawals()->reserved()->where('currency','JOD')->sum('amount'));
            abort_if($this->fils($v['amount'])>$this->balance($b->id)-$reserved,409,'Insufficient funds.');
            $w=new Withdrawal; $w->forceFill($v+['business_id'=>$b->id,'currency'=>'JOD','status'=>'pending'])->save(); return $this->result($w,201);
        },3);
    }
    public function withdrawals(Request $r,int $business) { return DB::transaction(fn()=> $this->result($this->business($r,$business)->withdrawals()->latest('id')->paginate(15))); }
    public function adminWithdrawals(Request $r)
    {
        $v = $r->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,15,25,50',
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:pending,approved,processing,completed,rejected,failed,cancelled',
            'method' => 'nullable|in:bank_transfer,mobile_wallet',
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                ...($r->filled('date_from')
                    ? ['after_or_equal:date_from']
                    : []),
            ],
        ]);

        $query = Withdrawal::query()->with([
            'business' => fn ($q) => $q->withTrashed()
                ->select('id','owner_id','name_en','name_ar','type','status','verification_status'),
            'business.owner' => fn ($q) => $q->withTrashed()
                ->select('id','first_name','last_name','email','status','owner_status'),
            'reviewer' => fn ($q) => $q->withTrashed()
                ->select('id','first_name','last_name'),
            'walletTransactions:id,withdrawal_id,business_id,transaction_type,direction,amount,currency,status,created_at',
        ]);

        foreach (['status','method'] as $field) {
            if (isset($v[$field])) {
                $query->where($field, $v[$field]);
            }
        }

        if (isset($v['date_from'])) {
            $query->where('created_at','>=',\Carbon\CarbonImmutable::parse($v['date_from'],'Asia/Amman')->startOfDay()->setTimezone(config('app.timezone','UTC')));
        }

        if (isset($v['date_to'])) {
            $query->where('created_at','<',\Carbon\CarbonImmutable::parse($v['date_to'],'Asia/Amman')->startOfDay()->addDay()->setTimezone(config('app.timezone','UTC')));
        }

        $search = trim($v['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->whereHas('business', function ($b) use ($search) {
                    $b->withTrashed()->where(function ($names) use ($search) { $names->where('name_en','like',"%{$search}%")->orWhere('name_ar','like',"%{$search}%"); });
                })->orWhereHas('business.owner', function ($u) use ($search) {
                    $u->withTrashed()->where(function ($u) use ($search) {
                        $u->where('first_name','like',"%{$search}%")
                            ->orWhere('last_name','like',"%{$search}%")
                            ->orWhere('email','like',"%{$search}%");
                    });
                });

                if (ctype_digit($search) && strlen($search) <= 18) {
                    $q->orWhere('id',$search)
                        ->orWhere('business_id',$search);
                }
            });
        }

        $counts = Withdrawal::query()
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total','status');

        return response()->json([
            'success' => true,
            'sandbox' => app()->environment(['local','testing']),
            'statistics' => [
                'total' => (int) $counts->sum(),
                'pending' => (int) ($counts['pending'] ?? 0),
                'approved' => (int) ($counts['approved'] ?? 0),
                'processing' => (int) ($counts['processing'] ?? 0),
                'completed' => (int) ($counts['completed'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
                'failed' => (int) ($counts['failed'] ?? 0),
                'cancelled' => (int) ($counts['cancelled'] ?? 0),
                'pending_amount' => (string) Withdrawal::where('currency','JOD')
                    ->where('status','pending')->sum('amount'),
                'completed_amount' => (string) Withdrawal::where('currency','JOD')
                    ->where('status','completed')->sum('amount'),
            ],
            'data' => $query->latest('id')->paginate($v['per_page'] ?? 15),
        ]);
    }
    public function decide(Request $r,int $withdrawal)
    {
        $this->sandbox();

        if (is_string($r->input('reason'))) {
            $r->merge(['reason' => trim($r->input('reason'))]);
        }

        $v = $r->validate([
            'action' => 'required|in:complete,reject',
            'reason' => 'required_if:action,reject|nullable|string|max:1000',
        ]);

        return DB::transaction(function () use ($r,$withdrawal,$v) {

            $actor = \App\Models\User::lockForUpdate()
                ->findOrFail($r->user()->id);

            abort_unless(
                $actor->role === 'admin'
                && $actor->status === 'active',
                403
            );

            $id = Withdrawal::findOrFail($withdrawal)->business_id;

            $business = Business::withTrashed()
                ->lockForUpdate()
                ->findOrFail($id);

            $w = Withdrawal::lockForUpdate()
                ->findOrFail($withdrawal);

            abort_unless(
                $w->business_id === $business->id
                && $w->currency === 'JOD'
                && $business->type === 'commercial',
                409,
                'Withdrawal requires manual reconciliation.'
            );

            $amount = $this->fils($w->amount);

            abort_if($amount <= 0,409,'Invalid withdrawal amount.');

            $target = $v['action'] === 'complete'
                ? 'completed'
                : 'rejected';

            $entries = WalletTransaction::where(
                'withdrawal_id',$w->id
            )->lockForUpdate()->get();

            if ($w->status === $target) {
                if ($target === 'completed') {
                    $entry = $entries->first();

                    abort_unless(
                        $entries->count() === 1
                        && $entry->idempotency_key === 'withdrawal-'.$w->id
                        && $entry->business_id === $business->id
                        && $entry->direction === 'debit'
                        && $entry->transaction_type === 'withdrawal'
                        && $entry->currency === 'JOD'
                        && $entry->status === 'available'
                        && $this->fils($entry->amount) === $amount,
                        409,
                        'Withdrawal ledger requires reconciliation.'
                    );
                } else {
                    abort_if(
                        $entries->isNotEmpty(),
                        409,
                        'Withdrawal ledger requires reconciliation.'
                    );
                }

                return $this->result($w);
            }

            abort_unless(
                $w->status === 'pending',
                409,
                'Withdrawal is no longer pending.'
            );

            abort_if(
                $entries->isNotEmpty()
                || WalletTransaction::where(
                    'idempotency_key','withdrawal-'.$w->id
                )->exists(),
                409,
                'Withdrawal ledger requires reconciliation.'
            );

            if ($target === 'completed') {

                abort_unless(
                    !$business->trashed()
                    && $business->status === 'active'
                    && $business->verification_status === 'approved',
                    409,
                    'Business is not eligible for withdrawal.'
                );

                abort_unless(
                    in_array(
                        $w->method,
                        ['bank_transfer','mobile_wallet'],
                        true
                    ),
                    409,
                    'Unsupported withdrawal method.'
                );

                $otherReservations = Withdrawal::where('business_id',$id)
                    ->where('id','!=',$w->id)
                    ->where('currency','JOD')
                    ->reserved()
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get(['amount']);

                $reserved = 0;

                foreach ($otherReservations as $reservation) {
                    $reserved += $this->fils($reservation->amount);
                }

                abort_if(
                    $amount > $this->balance($id) - $reserved,
                    409,
                    'Insufficient funds after other reservations.'
                );

                $this->entry([
                    'business_id' => $id,
                    'withdrawal_id' => $w->id,
                    'transaction_type' => 'withdrawal',
                    'direction' => 'debit',
                    'amount' => $w->amount,
                    'idempotency_key' => 'withdrawal-'.$w->id,
                ]);
            }

            $w->forceFill([
                'status' => $target,
                'reviewed_by' => $actor->id,
                'processed_at' => now(),
                'rejection_reason' => $target === 'rejected'
                    ? $v['reason']
                    : null,
            ])->save();

            return $this->result($w);

        },3);
    }
}