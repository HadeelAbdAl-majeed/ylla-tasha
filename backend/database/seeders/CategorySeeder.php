<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name_en' => 'Stay & Dine',
                'name_ar' => 'الإقامة والمطاعم',
                'slug' => 'stay-and-dine',
                'description_en' => 'Discover accommodation and dining experiences in Jordan.',
                'description_ar' => 'اكتشف أماكن الإقامة وتجارب الطعام في الأردن.',
                'icon' => 'hotel',

                'children' => [
                    ['Hotels', 'الفنادق', 'hotels', 'hotel'],
                    ['Resorts', 'المنتجعات', 'resorts', 'palmtree'],
                    ['Camps', 'المخيمات', 'camps', 'tent'],
                    ['Restaurants', 'المطاعم', 'restaurants', 'utensils'],
                    ['Cafés', 'المقاهي', 'cafes', 'coffee'],
                    ['Guesthouses', 'بيوت الضيافة', 'guesthouses', 'house'],
                ],
            ],

            [
                'name_en' => 'Out & About',
                'name_ar' => 'الأنشطة والترفيه',
                'slug' => 'out-and-about',
                'description_en' => 'Explore outdoor activities, adventures and attractions.',
                'description_ar' => 'استكشف الأنشطة الخارجية والمغامرات والمعالم السياحية.',
                'icon' => 'mountain',

                'children' => [
                    ['Hiking', 'المسير الجبلي', 'hiking', 'footprints'],
                    ['Adventure', 'المغامرات', 'adventure', 'mountain'],
                    ['Nature & Parks', 'الطبيعة والحدائق', 'nature-and-parks', 'trees'],
                    ['Water Activities', 'الأنشطة المائية', 'water-activities', 'waves'],
                    ['Entertainment', 'الترفيه', 'entertainment', 'ticket'],
                    ['Historical Sites', 'المواقع التاريخية', 'historical-sites', 'landmark'],
                ],
            ],

            [
                'name_en' => 'Celebrate Jordan',
                'name_ar' => 'الفعاليات والمناسبات',
                'slug' => 'celebrate-jordan',
                'description_en' => 'Discover festivals, cultural events and celebrations.',
                'description_ar' => 'اكتشف المهرجانات والفعاليات الثقافية والمناسبات.',
                'icon' => 'calendar-days',

                'children' => [
                    ['Festivals', 'المهرجانات', 'festivals', 'party-popper'],
                    ['Concerts', 'الحفلات', 'concerts', 'music'],
                    ['Cultural Events', 'الفعاليات الثقافية', 'cultural-events', 'theater'],
                    ['Exhibitions', 'المعارض', 'exhibitions', 'gallery-horizontal'],
                    ['Seasonal Events', 'الفعاليات الموسمية', 'seasonal-events', 'calendar'],
                ],
            ],

            [
                'name_en' => 'Local Experiences',
                'name_ar' => 'التجارب المحلية',
                'slug' => 'local-experiences',
                'description_en' => 'Experience authentic Jordanian culture and local traditions.',
                'description_ar' => 'استمتع بالثقافة الأردنية الأصيلة والتقاليد المحلية.',
                'icon' => 'compass',

                'children' => [
                    ['Cooking Experiences', 'تجارب الطهي', 'cooking-experiences', 'chef-hat'],
                    ['Handicrafts', 'الحرف اليدوية', 'handicrafts', 'palette'],
                    ['Farm Experiences', 'التجارب الزراعية', 'farm-experiences', 'sprout'],
                    ['Guided Tours', 'الجولات السياحية', 'guided-tours', 'map'],
                    ['Bedouin Experiences', 'التجارب البدوية', 'bedouin-experiences', 'tent'],
                ],
            ],
        ];

        DB::transaction(function () use ($categories) {

            foreach ($categories as $category) {

                $parent = Category::firstOrCreate(
                    [
                        'slug' => $category['slug'],
                    ],
                    [
                        'parent_id' => null,
                        'name_en' => $category['name_en'],
                        'name_ar' => $category['name_ar'],
                        'description_en' => $category['description_en'],
                        'description_ar' => $category['description_ar'],
                        'icon' => $category['icon'],
                        'is_active' => true,
                    ]
                );

                foreach ($category['children'] as $child) {

                    Category::firstOrCreate(
                        [
                            'slug' => $child[2],
                        ],
                        [
                            'parent_id' => $parent->id,
                            'name_en' => $child[0],
                            'name_ar' => $child[1],
                            'description_en' => null,
                            'description_ar' => null,
                            'icon' => $child[3],
                            'is_active' => true,
                        ]
                    );
                }
            }
        });
    }
}