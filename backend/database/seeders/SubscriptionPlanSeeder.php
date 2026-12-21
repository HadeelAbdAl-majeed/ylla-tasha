<?php

namespace Database\Seeders;

use App\Models\SubscriptionPlan;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SubscriptionPlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'name_en' => 'Basic',
                'name_ar' => 'الباقة الأساسية',
                'slug' => 'basic',

                'description_en' => 'Essential tools for businesses starting on Ylla-Tasha.',
                'description_ar' => 'الأدوات الأساسية للمنشآت التي تبدأ العمل على يلّا طشّة.',

                'monthly_price' => '0.000',
                'commission_rate' => '10.00',
                'advertising_credit' => '0.000',

                'features' => [
                    'business_profile' => true,
                    'service_management' => true,
                    'booking_management' => true,
                    'basic_reports' => true,
                    'advanced_analytics' => false,
                    'premium_analytics' => false,
                    'report_export' => false,
                    'ai_suggestions' => false,
                    'priority_support' => false,
                ],

                'is_active' => true,
            ],

            [
                'name_en' => 'Pro',
                'name_ar' => 'الباقة الاحترافية',
                'slug' => 'pro',

                'description_en' => 'Advanced business tools and reduced booking commission.',
                'description_ar' => 'أدوات متقدمة لإدارة المنشآت وعمولة حجوزات مخفضة.',

                'monthly_price' => '15.000',
                'commission_rate' => '7.00',
                'advertising_credit' => '0.000',

                'features' => [
                    'business_profile' => true,
                    'service_management' => true,
                    'booking_management' => true,
                    'basic_reports' => true,
                    'advanced_analytics' => true,
                    'premium_analytics' => false,
                    'report_export' => true,
                    'ai_suggestions' => true,
                    'priority_support' => false,
                ],

                'is_active' => true,
            ],

            [
                'name_en' => 'Premium',
                'name_ar' => 'الباقة المميزة',
                'slug' => 'premium',

                'description_en' => 'Complete business management tools with the lowest booking commission.',
                'description_ar' => 'أدوات متكاملة لإدارة المنشآت مع أقل نسبة عمولة على الحجوزات.',

                'monthly_price' => '35.000',
                'commission_rate' => '4.00',
                'advertising_credit' => '0.000',

                'features' => [
                    'business_profile' => true,
                    'service_management' => true,
                    'booking_management' => true,
                    'basic_reports' => true,
                    'advanced_analytics' => true,
                    'premium_analytics' => true,
                    'report_export' => true,
                    'ai_suggestions' => true,
                    'priority_support' => true,
                ],

                'is_active' => true,
            ],
        ];

        DB::transaction(function () use ($plans) {

            foreach ($plans as $plan) {

                SubscriptionPlan::firstOrCreate(
                    [
                        'slug' => $plan['slug'],
                    ],
                    $plan
                );
            }
        });
    }
}