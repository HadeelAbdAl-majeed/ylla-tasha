<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Adds deterministic, repeatable demo data to Ylla-Tasha's existing schema.
 * Does not truncate tables, alter migrations, create real payment transactions,
 * or run outside local/testing environments.
 */
class DemoPlatformDataSeeder extends Seeder
{
    private string $stamp;

    public function run(): void
    {
        if (!app()->environment(['local', 'testing'])) {
            $this->command?->warn('DemoPlatformDataSeeder skipped: local/testing only.');
            return;
        }

        $this->stamp = now()->format('Y-m-d H:i:s');

        DB::transaction(function (): void {
            $admin = DB::table('users')->where('email', 'admin@yllatasha.test')->first();
            $customers = DB::table('users')
                ->where('email', 'like', 'customer%@yllatasha.test')
                ->where('role', 'customer')->where('status', 'active')
                ->orderBy('id')->get();
            $businesses = DB::table('businesses')
                ->where('status', 'active')->where('verification_status', 'approved')
                ->whereNull('deleted_at')->orderBy('id')->get();
            $services = DB::table('services')->where('status', 'active')
                ->where('is_bookable', true)->orderBy('id')->get();

            if (!$admin || $customers->count() < 3 || $businesses->count() < 3 || $services->isEmpty()) {
                throw new RuntimeException('Run AdminSeeder, DemoUserSeeder and DemoBusinessSeeder before this seeder.');
            }

            $this->seedOffers($businesses, $services);
            $this->seedSubscriptions($businesses, $admin);
            $this->seedAdvertisements($businesses, $admin);
            $this->seedTrips($customers, $businesses);
            $this->seedReviews($customers, $businesses, $services);
            $this->seedPaymentsAndWallet($admin, $businesses);
            $this->seedAiPlans($customers, $businesses, $services);
            $this->seedReports($customers, $businesses);
            $this->seedMedia($businesses, $services);
        });

        $this->printCounts();
    }

    private function seedOffers($businesses, $services): void
    {
        $types = ['last_minute', 'weekday', 'group', 'seasonal', 'family', 'early_bird', 'limited', 'bundle'];
        foreach ($businesses->take(8) as $i => $business) {
            $service = $services->firstWhere('business_id', $business->id) ?? $services[$i % $services->count()];
            $key = 'YLLA-DEMO-OFFER-' . str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT);
            $this->insertOnce('offers', ['title_en' => $key], [
                'business_id' => $business->id,
                'service_id' => $service->id,
                'title_en' => $key,
                'title_ar' => ['عرض نهاية الأسبوع', 'خصم للعائلات', 'عرض موسمي', 'احجز مبكراً'][$i % 4],
                'description_en' => 'Demo promotion for presentation and QA only.',
                'description_ar' => 'عرض تجريبي لأغراض العرض والاختبار فقط.',
                'offer_type' => $types[$i],
                'discount_type' => $i % 2 ? 'fixed_amount' : 'percentage',
                'discount_value' => $i % 2 ? '5.000' : '10.000',
                'starts_at' => now()->subDays(2), 'ends_at' => now()->addDays(30),
                'minimum_quantity' => 1, 'usage_limit' => 100,
                'status' => $i === 7 ? 'draft' : 'active',
                'created_at' => now()->subDays(8 - $i), 'updated_at' => now(),
            ]);
        }
    }

    private function seedSubscriptions($businesses, $admin): void
    {
        $plans = DB::table('subscription_plans')->where('is_active', true)->orderBy('monthly_price')->get();
        if ($plans->isEmpty()) return;
        foreach ($businesses->take(6) as $i => $business) {
            $plan = $plans[$i % $plans->count()];
            $exists = DB::table('subscriptions')->where('business_id', $business->id)
                ->where('subscription_plan_id', $plan->id)->exists();
            if (!$exists) {
                DB::table('subscriptions')->insert([
                    'business_id' => $business->id, 'subscription_plan_id' => $plan->id,
                    'price' => $plan->monthly_price, 'commission_rate' => $plan->commission_rate,
                    'features_snapshot' => $plan->features, 'starts_at' => now()->subDays(10),
                    'ends_at' => now()->addDays(20), 'status' => $i === 5 ? 'pending' : 'active',
                    'auto_renew' => false, 'created_at' => now()->subDays(10), 'updated_at' => now(),
                ]);
            }
        }
    }

    private function seedAdvertisements($businesses, $admin): void
    {
        $offers = DB::table('offers')->orderBy('id')->get();
        $types = ['featured', 'homepage_banner', 'category', 'sponsored_offer'];
        foreach ($businesses->take(4) as $i => $business) {
            $key = 'YLLA-DEMO-AD-' . str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT);
            $this->insertOnce('advertisements', ['title_en' => $key], [
                'business_id' => $business->id,
                'offer_id' => $offers->isNotEmpty() ? $offers[$i % $offers->count()]->id : null,
                'reviewed_by' => $admin->id,
                'title_en' => $key,
                'title_ar' => ['إعلان مميز', 'اكتشف وجهة جديدة', 'أفضل التجارب', 'عرض ممول'][$i],
                'type' => $types[$i], 'image_path' => null, 'price' => (string) (25 + ($i * 10)) . '.000',
                'starts_at' => now()->subDay(), 'ends_at' => now()->addDays(14),
                'impressions' => 1200 + ($i * 340), 'clicks' => 70 + ($i * 13),
                'status' => $i === 3 ? 'pending' : 'active', 'rejection_reason' => null,
                'created_at' => now()->subDays(4 - $i), 'updated_at' => now(),
            ]);
        }
    }

    private function seedTrips($customers, $businesses): void
    {
        $locations = DB::table('locations')->whereIn('type', ['city', 'area'])->orderBy('id')->get();
        $categories = DB::table('categories')->whereNull('parent_id')->orderBy('id')->get();
        if ($locations->isEmpty()) return;
        $tripIds = [];
        $titles = [
            ['Petra Discovery Day', 'يوم استكشاف البتراء'],
            ['Wadi Rum Stargazing', 'مراقبة النجوم في وادي رم'],
            ['Ajloun Forest Escape', 'رحلة غابات عجلون'],
            ['Dead Sea Weekend', 'عطلة نهاية الأسبوع في البحر الميت'],
        ];
        foreach ($titles as $i => $title) {
            $key = 'YLLA-DEMO-TRIP-' . ($i + 1);
            $row = DB::table('trips')->where('title', $key)->first();
            if (!$row) {
                $id = DB::table('trips')->insertGetId([
                    'organizer_id' => $customers[$i % $customers->count()]->id,
                    'location_id' => $locations[$i % $locations->count()]->id,
                    'category_id' => $categories->isNotEmpty() ? $categories[$i % $categories->count()]->id : null,
                    'business_id' => $businesses[$i % $businesses->count()]->id,
                    'title' => $key, 'description' => 'A curated demo community trip in Jordan. This listing is for QA and presentation.',
                    'meeting_point' => $locations[$i % $locations->count()]->name_en,
                    'starts_at' => now()->addDays(7 + ($i * 4)), 'ends_at' => now()->addDays(7 + ($i * 4))->addHours(6),
                    'max_participants' => 12 + $i, 'estimated_cost' => (string) (15 + ($i * 5)) . '.000',
                    'status' => $i === 3 ? 'full' : 'open', 'created_at' => now()->subDays(3), 'updated_at' => now(),
                ]);
            } else { $id = $row->id; }
            $tripIds[] = $id;
            foreach ($customers->slice(4, 3) as $j => $customer) {
                $exists = DB::table('trip_participants')->where('trip_id', $id)->where('user_id', $customer->id)->exists();
                if (!$exists) DB::table('trip_participants')->insert([
                    'trip_id' => $id, 'user_id' => $customer->id,
                    'status' => $j === 0 ? 'accepted' : ($j === 1 ? 'pending' : 'withdrawn'),
                    'message' => 'Demo participant request.', 'responded_at' => $j === 1 ? null : now()->subDay(),
                    'created_at' => now()->subDays(2), 'updated_at' => now(),
                ]);
            }
        }
    }

    private function seedReviews($customers, $businesses, $services): void
    {
        $bookings = DB::table('bookings')->orderBy('id')->get();
        if ($bookings->isEmpty()) return;
        foreach ($bookings->take(20) as $i => $booking) {
            $service = DB::table('services')->where('id', DB::table('availability_slots')->where('id', $booking->availability_slot_id)->value('service_id'))->first();
            if (!$service) continue;
            $exists = DB::table('reviews')->where('booking_id', $booking->id)->where('user_id', $booking->user_id)->exists();
            if ($exists) continue;
            DB::table('reviews')->insert([
                'user_id' => $booking->user_id, 'business_id' => $service->business_id,
                'service_id' => $service->id, 'booking_id' => $booking->id,
                'rating' => 3 + ($i % 3),
                'comment' => ['Great experience and friendly staff.', 'Beautiful place and excellent service.', 'Good value and well organised.', 'A memorable Jordanian experience.'][$i % 4],
                'owner_reply' => $i % 3 === 0 ? 'Thank you for visiting us. We hope to welcome you again.' : null,
                'replied_at' => $i % 3 === 0 ? now()->subDay() : null,
                'status' => $i === 19 ? 'hidden' : 'published',
                'created_at' => now()->subDays(20 - $i), 'updated_at' => now(),
            ]);
        }
    }

    private function seedPaymentsAndWallet($admin, $businesses): void
    {
        $bookings = DB::table('bookings')->whereIn('status', ['completed', 'confirmed'])->orderBy('id')->take(12)->get();
        foreach ($bookings as $i => $booking) {
            $paymentKey = 'YLLA-DEMO-PAY-BOOKING-' . $booking->id;
            $payment = DB::table('payments')->where('idempotency_key', $paymentKey)->first();
            if (!$payment) {
                $paymentId = DB::table('payments')->insertGetId([
                    'user_id' => $booking->user_id, 'booking_id' => $booking->id,
                    'subscription_id' => null, 'advertisement_id' => null,
                    'amount' => $booking->total_amount, 'currency' => 'JOD',
                    'payment_method' => 'card', 'provider' => 'manual', 'provider_reference' => null,
                    'idempotency_key' => $paymentKey, 'status' => 'paid', 'paid_at' => now()->subDays(2),
                    'created_at' => now()->subDays(3), 'updated_at' => now()->subDays(2),
                ]);
            } else { $paymentId = $payment->id; }

            $businessId = DB::table('services')->where('id', DB::table('availability_slots')->where('id', $booking->availability_slot_id)->value('service_id'))->value('business_id');
            if (!$businessId) continue;
            $commission = (float) $booking->commission_amount;
            $revenue = max(0.001, (float) $booking->total_amount - $commission);
            $this->walletOnce($businessId, $booking->id, $paymentId, 'booking_revenue', $revenue, 'credit', 'available', 'booking-revenue-' . $booking->id);
            if ($commission > 0) $this->walletOnce($businessId, $booking->id, $paymentId, 'commission', $commission, 'debit', 'available', 'booking-commission-' . $booking->id);

            if ($i === 0) {
                $refund = DB::table('refunds')->where('payment_id', $paymentId)->first();
                if (!$refund) {
                    $refundId = DB::table('refunds')->insertGetId([
                        'payment_id' => $paymentId, 'processed_by' => $admin->id,
                        'amount' => number_format(max(0.001, (float) $booking->total_amount / 2), 3, '.', ''),
                        'reason' => 'Demo partial refund for QA; no real money was moved.',
                        'provider_reference' => null, 'status' => 'refunded', 'refunded_at' => now()->subDay(),
                        'created_at' => now()->subDays(2), 'updated_at' => now()->subDay(),
                    ]);
                } else { $refundId = $refund->id; }
                DB::table('payments')->where('id', $paymentId)->update([
                    'status' => 'partially_refunded', 'updated_at' => now(),
                ]);
                $this->walletOnce($businessId, $booking->id, $paymentId, 'refund', (float) ($refund->amount ?? max(0.001, (float) $booking->total_amount / 2)), 'debit', 'available', 'demo-refund-' . $paymentId, $refundId);
            }
        }

        foreach ($businesses->take(4) as $i => $business) {
            $key = 'YLLA-DEMO-WITHDRAWAL-' . $business->id;
            $withdrawal = DB::table('withdrawals')->where('business_id', $business->id)->where('amount', '20.000')->first();
            if (!$withdrawal) {
                $id = DB::table('withdrawals')->insertGetId([
                    'business_id' => $business->id, 'reviewed_by' => $i === 0 ? null : $admin->id,
                    'amount' => '20.000', 'currency' => 'JOD', 'method' => $i % 2 ? 'mobile_wallet' : 'bank_transfer',
                    'status' => ['pending', 'approved', 'completed', 'rejected'][$i],
                    'rejection_reason' => $i === 3 ? 'Demo request rejected for workflow testing.' : null,
                    'processed_at' => $i >= 2 ? now()->subDay() : null,
                    'created_at' => now()->subDays(4 - $i), 'updated_at' => now(),
                ]);
            } else { $id = $withdrawal->id; }
            if ($i === 2) $this->walletOnce($business->id, null, null, 'withdrawal', 20, 'debit', 'available', 'demo-withdrawal-' . $id, null, $id);
        }
    }

    private function walletOnce(int $businessId, ?int $bookingId, ?int $paymentId, string $type, float $amount, string $direction, string $status, string $key, ?int $refundId = null, ?int $withdrawalId = null): void
    {
        if (DB::table('wallet_transactions')->where('idempotency_key', $key)->exists()) return;
        DB::table('wallet_transactions')->insert([
            'business_id' => $businessId, 'booking_id' => $bookingId, 'payment_id' => $paymentId,
            'refund_id' => $refundId, 'withdrawal_id' => $withdrawalId,
            'transaction_type' => $type, 'amount' => number_format(max(0.001, $amount), 3, '.', ''),
            'currency' => 'JOD', 'direction' => $direction, 'status' => $status,
            'description' => 'DEMO DATA ONLY - no real funds were transferred.',
            'idempotency_key' => $key, 'available_at' => now(), 'created_at' => now()->subDay(),
        ]);
    }

    private function seedAiPlans($customers, $businesses, $services): void
    {
        $locations = DB::table('locations')->whereIn('type', ['city', 'area'])->orderBy('id')->get();
        if ($locations->isEmpty()) return;
        foreach (['budget_challenge', 'real_time_trip_planner', 'real_time_trip_planner'] as $i => $type) {
            $key = 'YLLA-DEMO-AI-' . ($i + 1);
            $plan = DB::table('ai_plans')->where('title', $key)->first();
            if (!$plan) {
                $id = DB::table('ai_plans')->insertGetId([
                    'user_id' => $customers[$i % $customers->count()]->id,
                    'location_id' => $locations[$i % $locations->count()]->id,
                    'title' => $key, 'plan_type' => $type,
                    'prompt' => 'Create a practical Jordan itinerary with local experiences and a clear budget.',
                    'language' => $i === 1 ? 'ar' : 'en', 'budget' => $type === 'budget_challenge' ? '120.000' : null,
                    'estimated_total' => '95.000', 'participants_count' => 2,
                    'transportation' => 'mixed', 'preferences_snapshot' => json_encode(['nature' => true, 'local_food' => true]),
                    'weather_snapshot' => null, 'starts_at' => now()->addDays(14), 'ends_at' => now()->addDays(14)->addHours(8),
                    'status' => 'generated', 'is_saved' => true, 'created_at' => now()->subDays(2), 'updated_at' => now(),
                ]);
            } else { $id = $plan->id; }
            foreach ($businesses->take(2) as $j => $business) {
                $service = $services->firstWhere('business_id', $business->id);
                if (!$service) continue;
                $exists = DB::table('ai_plan_items')->where('ai_plan_id', $id)->where('business_id', $business->id)->exists();
                if (!$exists) DB::table('ai_plan_items')->insert([
                    'ai_plan_id' => $id, 'business_id' => $business->id,
                    'service_id' => $service->id, 'offer_id' => null, 'alternative_to_id' => null,
                    'title' => $service->name_en, 'description' => 'Suggested demo stop in the itinerary.',
                    'recommendation_reason' => 'Selected to demonstrate location-aware recommendations.',
                    'estimated_cost' => $service->price, 'starts_at' => now()->addDays(14)->addHours($j * 2),
                    'ends_at' => now()->addDays(14)->addHours(($j * 2) + 1), 'sort_order' => $j + 1,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
    }

    private function seedReports($customers, $businesses): void
    {
        $reviews = DB::table('reviews')->orderBy('id')->take(2)->get();
        $trips = DB::table('trips')->orderBy('id')->take(2)->get();
        $targets = [];
        if ($businesses->count()) $targets[] = ['business', $businesses[0]->id, 'Business information needs review'];
        if ($reviews->count()) $targets[] = ['review', $reviews[0]->id, 'Review content requires moderation'];
        if ($trips->count()) $targets[] = ['trip', $trips[0]->id, 'Trip details need clarification'];
        $targets[] = ['user', $customers[0]->id, 'Demo user report for moderation workflow'];
        foreach ($targets as $i => [$type, $id, $reason]) {
            $exists = DB::table('reports')->where('reporter_id', $customers[1]->id)
                ->where('reportable_type', $type)->where('reportable_id', $id)->exists();
            if (!$exists) DB::table('reports')->insert([
                'reporter_id' => $customers[1]->id, 'reviewed_by' => $i === 0 ? null : DB::table('users')->where('email', 'admin@yllatasha.test')->value('id'),
                'reportable_type' => $type, 'reportable_id' => $id, 'reason' => $reason,
                'description' => 'DEMO report created for admin moderation and QA.',
                'status' => ['pending', 'reviewing', 'resolved', 'dismissed'][$i] ?? 'pending',
                'resolution' => $i >= 2 ? 'Reviewed as demo data; no real user action was taken.' : null,
                'resolved_at' => $i >= 2 ? now()->subDay() : null,
                'created_at' => now()->subDays(3 - $i), 'updated_at' => now(),
            ]);
        }
    }

    private function seedMedia($businesses, $services): void
    {
        $targets = [];
        foreach ($businesses->take(6) as $business) $targets[] = ['business', $business->id, $business->name_en];
        foreach ($services->take(6) as $service) $targets[] = ['service', $service->id, $service->name_en];
        foreach ($targets as $i => [$type, $id, $label]) {
            $path = 'demo-media/' . $type . '-' . $id . '.svg';
            if (!Storage::disk('public')->exists($path)) {
                $safe = htmlspecialchars(Str::limit($label, 34, ''), ENT_QUOTES | ENT_XML1, 'UTF-8');
                $hue = 145 + (($i * 23) % 70);
                $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(' . $hue . ',38%,18%)"/><stop offset="1" stop-color="hsl(' . ($hue + 35) . ',48%,48%)"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/><circle cx="950" cy="170" r="115" fill="#e7c77a" opacity=".85"/><path d="M0 620 Q220 470 440 620 T880 600 T1200 580 V800 H0Z" fill="#102d29" opacity=".65"/><text x="70" y="650" fill="#fff" font-size="42" font-family="Arial">' . $safe . '</text><text x="70" y="710" fill="#f4d99a" font-size="24" font-family="Arial">Ylla-Tasha • DEMO VISUAL</text></svg>';
                Storage::disk('public')->put($path, $svg);
            }
            $exists = DB::table('media')->where('mediable_type', $type)->where('mediable_id', $id)->where('file_path', $path)->exists();
            if (!$exists) DB::table('media')->insert([
                'mediable_type' => $type, 'mediable_id' => $id, 'file_path' => $path,
                'media_type' => 'image', 'alt_text_en' => $label . ' demo visual',
                'alt_text_ar' => 'صورة توضيحية تجريبية', 'sort_order' => 0, 'is_primary' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    private function insertOnce(string $table, array $lookup, array $values): void
    {
        if (DB::table($table)->where($lookup)->exists()) return;
        DB::table($table)->insert($values);
    }

    private function printCounts(): void
    {
        $tables = ['offers','advertisements','subscriptions','trips','trip_participants','reviews','payments','refunds','withdrawals','wallet_transactions','ai_plans','ai_plan_items','reports','media'];
        $this->command?->info('YLLA-TASHA DEMO DATA COUNTS');
        foreach ($tables as $table) $this->command?->line(str_pad($table, 24) . DB::table($table)->count());
        $this->command?->info('Demo-only records added. No real payment provider was contacted.');
    }
}
