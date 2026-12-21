<?php

namespace Database\Seeders;

use App\Models\Location;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class LocationSeeder extends Seeder
{
    public function run(): void
    {
        $governorates = [
            [
                'name_en' => 'Amman',
                'name_ar' => 'العاصمة',
                'children' => [
                    ['Amman', 'عمّان', 'city'],
                    ['Sahab', 'سحاب', 'city'],
                    ['Naour', 'ناعور', 'area'],
                ],
            ],

            [
                'name_en' => 'Irbid',
                'name_ar' => 'إربد',
                'children' => [
                    ['Irbid', 'إربد', 'city'],
                    ['Ramtha', 'الرمثا', 'city'],
                    ['Umm Qais', 'أم قيس', 'area'],
                    ['Beit Ras', 'بيت راس', 'area'],
                ],
            ],

            [
                'name_en' => 'Ajloun',
                'name_ar' => 'عجلون',
                'children' => [
                    ['Ajloun', 'عجلون', 'city'],
                    ['Anjara', 'عنجرة', 'city'],
                    ['Kufranjah', 'كفرنجة', 'city'],
                ],
            ],

            [
                'name_en' => 'Jerash',
                'name_ar' => 'جرش',
                'children' => [
                    ['Jerash', 'جرش', 'city'],
                    ['Souf', 'سوف', 'area'],
                    ['Sakib', 'ساكب', 'area'],
                ],
            ],

            [
                'name_en' => 'Balqa',
                'name_ar' => 'البلقاء',
                'children' => [
                    ['Salt', 'السلط', 'city'],
                    ['Fuheis', 'الفحيص', 'city'],
                    ['Mahis', 'ماحص', 'city'],
                    ['Sweimeh', 'السويمة', 'area'],
                ],
            ],

            [
                'name_en' => 'Zarqa',
                'name_ar' => 'الزرقاء',
                'children' => [
                    ['Zarqa', 'الزرقاء', 'city'],
                    ['Russeifa', 'الرصيفة', 'city'],
                    ['Azraq', 'الأزرق', 'area'],
                ],
            ],

            [
                'name_en' => 'Mafraq',
                'name_ar' => 'المفرق',
                'children' => [
                    ['Mafraq', 'المفرق', 'city'],
                    ['Umm Al-Jimal', 'أم الجمال', 'area'],
                    ['Safawi', 'الصفاوي', 'area'],
                ],
            ],

            [
                'name_en' => 'Madaba',
                'name_ar' => 'مادبا',
                'children' => [
                    ['Madaba', 'مادبا', 'city'],
                    ['Dhiban', 'ذيبان', 'area'],
                    ['Mount Nebo', 'جبل نيبو', 'area'],
                    ['Main', 'ماعين', 'area'],
                ],
            ],

            [
                'name_en' => 'Karak',
                'name_ar' => 'الكرك',
                'children' => [
                    ['Karak', 'الكرك', 'city'],
                    ['Mutah', 'مؤتة', 'area'],
                    ['Qatraneh', 'القطرانة', 'area'],
                ],
            ],

            [
                'name_en' => 'Tafilah',
                'name_ar' => 'الطفيلة',
                'children' => [
                    ['Tafilah', 'الطفيلة', 'city'],
                    ['Busaira', 'بصيرا', 'area'],
                    ['Dana', 'ضانا', 'area'],
                ],
            ],

            [
                'name_en' => 'Maan',
                'name_ar' => 'معان',
                'children' => [
                    ['Maan', 'معان', 'city'],
                    ['Wadi Musa', 'وادي موسى', 'city'],
                    ['Shobak', 'الشوبك', 'area'],
                    ['Petra', 'البترا', 'area'],
                ],
            ],

            [
                'name_en' => 'Aqaba',
                'name_ar' => 'العقبة',
                'children' => [
                    ['Aqaba', 'العقبة', 'city'],
                    ['Quweira', 'القويرة', 'area'],
                    ['Wadi Rum', 'وادي رم', 'area'],
                ],
            ],
        ];

        DB::transaction(function () use ($governorates) {

            $country = Location::firstOrCreate(
                [
                    'name_en' => 'Jordan',
                    'type' => 'country',
                    'parent_id' => null,
                ],
                [
                    'name_ar' => 'الأردن',
                    'latitude' => null,
                    'longitude' => null,
                ]
            );

            foreach ($governorates as $governorate) {

                $parent = Location::firstOrCreate(
                    [
                        'name_en' => $governorate['name_en'],
                        'type' => 'governorate',
                        'parent_id' => $country->id,
                    ],
                    [
                        'name_ar' => $governorate['name_ar'],
                        'latitude' => null,
                        'longitude' => null,
                    ]
                );

                foreach ($governorate['children'] as $child) {

                    Location::firstOrCreate(
                        [
                            'name_en' => $child[0],
                            'type' => $child[2],
                            'parent_id' => $parent->id,
                        ],
                        [
                            'name_ar' => $child[1],
                            'latitude' => null,
                            'longitude' => null,
                        ]
                    );
                }
            }
        });
    }
}