<?php

namespace App\Http\Controllers\Api\Finance;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class AdminFinancialDashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return DB::transaction(function () {

            $payments = DB::table('payments')
                ->where('currency', 'JOD')
                ->whereNotNull('paid_at')
                ->whereIn('status', [
                    'paid',
                    'partially_refunded',
                    'refunded',
                ]);

            $refunds = DB::table('refunds')
                ->join(
                    'payments',
                    'payments.id',
                    '=',
                    'refunds.payment_id'
                )
                ->where('payments.currency', 'JOD')
                ->where('refunds.status', 'refunded')
                ->whereNotNull('refunds.refunded_at');

            $ledger = DB::table('wallet_transactions')
                ->where('currency', 'JOD')
                ->where('status', 'available')
                ->where('transaction_type', '!=', 'advertising_credit');

            $withdrawals = DB::table('withdrawals')
                ->where('currency', 'JOD');

            $statistics = [
                'gross_payments' => (string) (clone $payments)
                    ->sum('amount'),

                'booking_payments' => (string) (clone $payments)
                    ->whereNotNull('booking_id')
                    ->sum('amount'),

                'subscription_payments' => (string) (clone $payments)
                    ->whereNotNull('subscription_id')
                    ->sum('amount'),

                'advertisement_payments' => (string) (clone $payments)
                    ->whereNotNull('advertisement_id')
                    ->sum('amount'),

                'total_refunds' => (string) (clone $refunds)
                    ->sum('refunds.amount'),

                'settled_commissions' => (string) (clone $ledger)
                    ->where('transaction_type', 'commission')
                    ->where('direction', 'debit')
                    ->sum('amount'),

                'settled_booking_revenue' => (string) (clone $ledger)
                    ->where('transaction_type', 'booking_revenue')
                    ->where('direction', 'credit')
                    ->sum('amount'),

                'owner_wallet_balance' => (string) (clone $ledger)
                    ->selectRaw("
                        COALESCE(
                            SUM(
                                CASE
                                    WHEN direction = 'credit'
                                    THEN amount
                                    ELSE -amount
                                END
                            ),
                            0
                        ) AS balance
                    ")
                    ->first()->balance,

                'pending_withdrawals' => (string) (clone $withdrawals)
                    ->where('status', 'pending')
                    ->sum('amount'),

                'completed_withdrawals' => (string) (clone $withdrawals)
                    ->where('status', 'completed')
                    ->sum('amount'),

                'settled_bookings' => (clone $ledger)
                    ->where('transaction_type', 'booking_revenue')
                    ->whereNotNull('booking_id')
                    ->distinct()
                    ->count('booking_id'),
            ];

            $start = now()->startOfDay()->subDays(29);

            $dailyPayments = (clone $payments)
                ->where('paid_at', '>=', $start)
                ->where('paid_at', '<=', now())
                ->selectRaw(
                    'DATE(paid_at) AS day, SUM(amount) AS total'
                )
                ->groupByRaw('DATE(paid_at)')
                ->pluck('total', 'day');

            $dailyRefunds = (clone $refunds)
                ->where('refunds.refunded_at', '>=', $start)
                ->where('refunds.refunded_at', '<=', now())
                ->selectRaw(
                    'DATE(refunds.refunded_at) AS day,
                    SUM(refunds.amount) AS total'
                )
                ->groupByRaw('DATE(refunds.refunded_at)')
                ->pluck('total', 'day');

            $activity = [];

            for ($index = 0; $index < 30; $index++) {

                $day = $start->copy()->addDays($index);

                $key = $day->format('Y-m-d');

                $activity[] = [
                    'date' => $key,
                    'label' => $day->format('d M'),
                    'payments' => (string) ($dailyPayments[$key] ?? 0),
                    'refunds' => (string) ($dailyRefunds[$key] ?? 0),
                ];
            }

            $recentPayments = DB::table('payments')
                ->where('currency', 'JOD')
                ->select([
                    'id',
                    'booking_id',
                    'subscription_id',
                    'advertisement_id',
                    'amount',
                    'currency',
                    'status',
                    'provider',
                    'created_at',
                    'paid_at',
                ])
                ->latest('id')
                ->limit(10)
                ->get();

            $paymentStatuses = DB::table('payments')
                ->where('currency', 'JOD')
                ->selectRaw('status, COUNT(*) AS total')
                ->groupBy('status')
                ->pluck('total', 'status');

            return response()->json([
                'success' => true,
                'data' => [
                    'currency' => 'JOD',
                    'statistics' => $statistics,
                    'activity' => $activity,
                    'payment_statuses' => $paymentStatuses,
                    'recent_payments' => $recentPayments,
                    'generated_at' => now()->toIso8601String(),
                    'sandbox' => app()->environment([
                        'local',
                        'testing',
                    ]),
                ],
            ]);
        });
    }
}