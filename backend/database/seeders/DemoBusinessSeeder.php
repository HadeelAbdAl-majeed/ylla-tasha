<?php

namespace Database\Seeders;

use App\Models\Business;
use App\Models\Category;
use App\Models\Location;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DemoBusinessSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment('local', 'testing')) {
            return;
        }

        $businesses = [
            [
                'name_en' => 'Amman Heritage Hotel',
                'name_ar' => 'فندق عمّان التراثي',
                'category' => 'hotels',
                'location' => 'Amman',
                'location_type' => 'city',
                'status' => 'active',
                'verification_status' => 'approved',
                'services' => [
                    ['Standard Room', 'غرفة عادية', 'accommodation', '45.000', 'per_night'],
                    ['Deluxe Room', 'غرفة فاخرة', 'accommodation', '75.000', 'per_night'],
                ],
            ],

            [
                'name_en' => 'Petra Sunset Camp',
                'name_ar' => 'مخيم غروب البترا',
                'category' => 'camps',
                'location' => 'Wadi Musa',
                'location_type' => 'city',
                'status' => 'active',
                'verification_status' => 'approved',
                'services' => [
                    ['Traditional Tent', 'خيمة تقليدية', 'accommodation', '30.000', 'per_night'],
                    ['Luxury Tent', 'خيمة فاخرة', 'accommodation', '60.000', 'per_night'],
                ],
            ],

            [
                'name_en' => 'Rum Desert Adventures',
                'name_ar' => 'مغامرات صحراء رم',
                'category' => 'adventure',
                'location' => 'Wadi Rum',
                'location_type' => 'area',
                'status' => 'active',
                'verification_status' => 'approved',
                'services' => [
                    ['Jeep Desert Tour', 'جولة صحراوية بالجيب', 'activity', '40.000', 'per_group'],
                    ['Camel Riding', 'ركوب الجمال', 'activity', '15.000', 'per_person'],
                ],
            ],

            [
                'name_en' => 'Ajloun Forest Retreat',
                'name_ar' => 'استراحة غابات عجلون',
                'category' => 'guesthouses',
                'location' => 'Ajloun',
                'location_type' => 'city',
                'status' => 'active',
                'verification_status' => 'approved',
                'services' => [
                    ['Forest Cabin', 'كوخ الغابة', 'accommodation', '55.000', 'per_night'],
                    ['Forest Walk', 'جولة في الغابة', 'activity', '10.000', 'per_person'],
                ],
            ],

            [
                'name_en' => 'Salt Heritage Kitchen',
                'name_ar' => 'مطبخ السلط التراثي',
                'category' => 'restaurants',
                'location' => 'Salt',
                'location_type' => 'city',
                'status' => 'active',
                'verification_status' => 'approved',
                'services' => [
                    ['Traditional Mansaf', 'منسف أردني', 'dining', '12.000', 'per_person'],
                    ['Family Lunch', 'غداء عائلي', 'dining', '35.000', 'per_group'],
                ],
            ],

            [
                'name_en' => 'Aqaba Blue Adventures',
                'name_ar' => 'مغامرات العقبة الزرقاء',
                'category' => 'water-activities',
                'location' => 'Aqaba',
                'location_type' => 'city',
                'status' => 'active',
                'verification_status' => 'approved',
                'services' => [
                    ['Snorkeling Experience', 'تجربة الغطس السطحي', 'activity', '20.000', 'per_person'],
                    ['Boat Trip', 'رحلة بحرية', 'activity', '50.000', 'per_group'],
                ],
            ],

            [
                'name_en' => 'Jerash Cultural Tours',
                'name_ar' => 'جولات جرش الثقافية',
                'category' => 'guided-tours',
                'location' => 'Jerash',
                'location_type' => 'city',
                'status' => 'active',
                'verification_status' => 'approved',
                'services' => [
                    ['Historical Walking Tour', 'جولة تاريخية سيراً على الأقدام', 'local_experience', '15.000', 'per_person'],
                    ['Private Guided Tour', 'جولة سياحية خاصة', 'local_experience', '45.000', 'per_group'],
                ],
            ],

            [
                'name_en' => 'Madaba Mosaic Studio',
                'name_ar' => 'استوديو فسيفساء مادبا',
                'category' => 'handicrafts',
                'location' => 'Madaba',
                'location_type' => 'city',
                'status' => 'draft',
                'verification_status' => 'pending',
                'services' => [
                    ['Mosaic Workshop', 'ورشة الفسيفساء', 'local_experience', '18.000', 'per_person'],
                    ['Private Art Workshop', 'ورشة فنية خاصة', 'local_experience', '40.000', 'per_group'],
                ],
            ],

            [
                'name_en' => 'Dana Hiking Club',
                'name_ar' => 'نادي ضانا للمسير الجبلي',
                'category' => 'hiking',
                'location' => 'Dana',
                'location_type' => 'area',
                'status' => 'hidden',
                'verification_status' => 'approved',
                'services' => [
                    ['Short Hiking Trail', 'مسار جبلي قصير', 'activity', '10.000', 'per_person'],
                    ['Full Day Hiking', 'مسير جبلي ليوم كامل', 'activity', '25.000', 'per_person'],
                ],
            ],

            [
                'name_en' => 'Irbid Green Farm',
                'name_ar' => 'مزرعة إربد الخضراء',
                'category' => 'farm-experiences',
                'location' => 'Irbid',
                'location_type' => 'city',
                'status' => 'draft',
                'verification_status' => 'not_applied',
                'services' => [
                    ['Farm Visit', 'زيارة المزرعة', 'local_experience', '5.000', 'per_person'],
                    ['Olive Picking Experience', 'تجربة قطف الزيتون', 'local_experience', '12.000', 'per_person'],
                ],
            ],
        ];

        DB::transaction(function () use ($businesses) {

            foreach ($businesses as $index => $data) {

                $owner = User::where(
                    'email',
                    'owner' . ($index + 1) . '@yllatasha.test'
                )
                    ->where('owner_status', 'approved')
                    ->where('status', 'active')
                    ->firstOrFail();

                $category = Category::where(
                    'slug',
                    $data['category']
                )->firstOrFail();

                $location = Location::where(
                    'name_en',
                    $data['location']
                )
                    ->where('type', $data['location_type'])
                    ->firstOrFail();

                $slug = Str::slug($data['name_en']);

                $business = Business::withTrashed()
                    ->where('slug', $slug)
                    ->first();

                if (!$business) {
                    $business = Business::create([
                        'owner_id' => $owner->id,
                        'category_id' => $category->id,
                        'location_id' => $location->id,

                        'name_en' => $data['name_en'],
                        'name_ar' => $data['name_ar'],
                        'slug' => $slug,

                        'description_en' => 'Demo tourism business in Jordan.',
                        'description_ar' => 'منشأة سياحية تجريبية في الأردن.',

                        'type' => 'commercial',

                        'phone' => '079000' . str_pad(
                            (string) ($index + 1),
                            4,
                            '0',
                            STR_PAD_LEFT
                        ),

                        'email' => $slug . '@yllatasha.test',

                        'address_en' => $location->name_en,
                        'address_ar' => $location->name_ar,

                        'verification_status' => $data['verification_status'],
                        'status' => $data['status'],
                    ]);
                }

                if ($business->trashed()) {
                    continue;
                }

                foreach ($data['services'] as $service) {

                    Service::withTrashed()->firstOrCreate(
                        [
                            'business_id' => $business->id,
                            'name_en' => $service[0],
                        ],
                        [
                            'category_id' => $category->id,
                            'name_ar' => $service[1],

                            'description_en' => 'Demo tourism service.',
                            'description_ar' => 'خدمة سياحية تجريبية.',

                            'type' => $service[2],
                            'price' => $service[3],
                            'pricing_unit' => $service[4],

                            'payment_type' => 'full_payment',
                            'deposit_amount' => null,

                            'duration_minutes' => null,
                            'capacity' => 10,
                            'minimum_notice_minutes' => 60,

                            'environment' => 'mixed',
                            'cancellation_policy' => null,

                            'is_bookable' => true,

                            'status' => $business->status === 'active'
                                && $business->verification_status === 'approved'
                                    ? 'active'
                                    : 'inactive',
                        ]
                    );
                }
            }
        });
    }
}