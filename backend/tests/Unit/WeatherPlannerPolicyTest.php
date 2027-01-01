<?php

namespace Tests\Unit;

use App\Services\Planner\WeatherPolicy;
use App\Services\Planner\WeatherAdaptiveGeminiPlanner;
use App\Services\Planner\WeatherForecast;
use App\Models\Location;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WeatherPlannerPolicyTest extends TestCase
{
    private function fixture(): array
    {
        return ['hours' => [
            ['time'=>'2027-01-02T10:00:00+03:00','temp_c'=>18,'feels_like_c'=>18,'rain_probability'=>0,'weather_code'=>0,'wind_gust_kmh'=>10,'reasons'=>[]],
            ['time'=>'2027-01-02T11:00:00+03:00','temp_c'=>13,'feels_like_c'=>10,'rain_probability'=>80,'weather_code'=>61,'wind_gust_kmh'=>20,'reasons'=>['precipitation']],
        ]];
    }

    public function test_temperature_and_rain_policy(): void
    {
        $this->assertContains('heat', WeatherPolicy::reasons(['feels_like_c'=>35,'rain_probability'=>0,'weather_code'=>0,'wind_gust_kmh'=>5]));
        $this->assertContains('precipitation', WeatherPolicy::reasons(['feels_like_c'=>18,'rain_probability'=>80,'weather_code'=>61,'wind_gust_kmh'=>5]));
        $start = CarbonImmutable::parse('2027-01-02T08:00:00Z');
        $end = $start->addHour();
        $this->assertFalse(WeatherPolicy::allows($this->fixture(), 'outdoor', $start, $end));
        $this->assertFalse(WeatherPolicy::allows($this->fixture(), 'mixed', $start, $end));
        $this->assertTrue(WeatherPolicy::allows($this->fixture(), 'indoor', $start, $end));
    }

    public function test_ai_output_cannot_schedule_outdoor_activity_during_rain(): void
    {
        $item = ['source'=>'external','environment'=>'outdoor','title'=>'Walk','location'=>'Ajloun','description'=>'A walk','reason'=>'Local scenery','cost_fils'=>5000,'starts_at'=>'2027-01-02T11:00:00+03:00','ends_at'=>'2027-01-02T12:00:00+03:00'];
        $request = ['starts_at'=>'2027-01-02T10:00:00+03:00','ends_at'=>'2027-01-02T12:00:00+03:00'];
        $planner = new WeatherAdaptiveGeminiPlanner;
        $this->assertSame([], $planner->validateItems([$item], $request, [], 5000, $this->fixture()));
        $item['environment'] = 'indoor';
        $this->assertCount(1, $planner->validateItems([$item], $request, [], 5000, $this->fixture()));
        $this->assertSame([], $planner->validateItems([$item], $request, [], 4999, $this->fixture()));
        $this->assertSame([], $planner->validateItems([['source'=>'catalog','slot_id'=>999]], $request, [], 5000, $this->fixture()));
    }

    public function test_forecast_uses_actual_provider_fields_and_handles_failure(): void
    {
        config(['cache.default'=>'array','planner_weather.forecast_url'=>'https://api.open-meteo.com/v1/forecast','planner_weather.key'=>null]);
        Http::preventStrayRequests();
        $day = CarbonImmutable::tomorrow(WeatherPolicy::ZONE);
        $raw = ['time'=>[$day->format('Y-m-d').'T10:00',$day->format('Y-m-d').'T11:00'],
            'temperature_2m'=>[18,13],'apparent_temperature'=>[18,10],
            'precipitation_probability'=>[0,80],'weather_code'=>[0,61],'wind_gusts_10m'=>[10,20]];
        Http::fake(['https://api.open-meteo.com/*'=>Http::response(['hourly'=>$raw])]);
        $location = new Location(['name_en'=>'Ajloun','type'=>'city','latitude'=>32.33,'longitude'=>35.75]);
        $location->id = 1;
        $start = $day->setHour(10);
        $result = (new WeatherForecast)->get($location,$start,$start->addHours(2));
        $this->assertSame('available',$result['status']);
        $this->assertEquals(13,$result['minimum_c']);
        $this->assertSame(1,$result['adverse_hours']);
        $this->assertSame('outside_range',(new WeatherForecast)->get($location,$start->addDays(20),$start->addDays(20)->addHour())['status']);
        // Missing hours must not be treated as favourable weather.
        $this->assertSame('unavailable',(new WeatherForecast)->get($location,$start,$start->addHours(3))['status']);
    }
}
