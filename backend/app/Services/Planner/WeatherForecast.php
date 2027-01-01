<?php

namespace App\Services\Planner;

use App\Models\Location;
use Carbon\CarbonImmutable;
use DateTimeInterface;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

final class WeatherForecast
{
    private const FIELDS = ['temperature_2m', 'apparent_temperature', 'precipitation_probability', 'weather_code', 'wind_gusts_10m'];

    public function get(Location $location, DateTimeInterface $start, DateTimeInterface $end): array
    {
        $from = CarbonImmutable::instance($start)->setTimezone(WeatherPolicy::ZONE);
        $until = CarbonImmutable::instance($end)->setTimezone(WeatherPolicy::ZONE);
        $today = CarbonImmutable::today(WeatherPolicy::ZONE);
        if ($from->lt($today) || $until->gt($today->addDays(16)->startOfDay()) || $until->lte($from)
            || !$from->isSameDay($until)) {
            return ['status' => 'outside_range'];
        }
        if ($location->type === 'country') return ['status' => 'location_required'];

        try {
            $point = $this->coordinates($location);
            if ($point === null) return ['status' => 'location_required'];
            $date = $from->toDateString();
            $key = 'planner-weather:v1:'.hash('sha256', json_encode([$point, $date], JSON_THROW_ON_ERROR));
            $forecast = Cache::remember($key, now()->addMinutes((int) config('planner_weather.cache_minutes', 10)),
                fn () => $this->fetchDay($point, $date));
            $hours = WeatherPolicy::hoursBetween($forecast['hours'], $from, $until);
            // Reject partial data: every hour intersecting the interval must exist.
            $cursor = $from->startOfHour();
            $expected = [];
            while ($cursor->lt($until)) {
                $expected[] = $cursor->toIso8601String();
                $cursor = $cursor->addHour();
            }
            if (array_column($hours, 'time') !== $expected) throw new RuntimeException('Incomplete forecast');
            $forecast['hours'] = $hours;
            $forecast['location_id'] = $location->id;
            $forecast['location_name'] = $location->name_en;
            $forecast['location_name_ar'] = $location->name_ar;
            $forecast['minimum_c'] = min(array_column($hours, 'temp_c'));
            $forecast['maximum_c'] = max(array_column($hours, 'temp_c'));
            $forecast['max_rain_probability'] = max(array_column($hours, 'rain_probability'));
            $forecast['max_wind_gust_kmh'] = max(array_column($hours, 'wind_gust_kmh'));
            $forecast['adverse_hours'] = count(array_filter($hours, fn ($hour) => $hour['reasons'] !== []));
            return $forecast;
        } catch (Throwable $error) {
            Log::warning('Planner weather unavailable', ['type' => get_class($error)]);
            return ['status' => 'unavailable'];
        }
    }

    private function coordinates(Location $location): ?array
    {
        if ($this->validPoint($location->latitude, $location->longitude)) {
            return ['lat' => (float) $location->latitude, 'lon' => (float) $location->longitude,
                'name' => $location->name_en, 'scope' => 'catalog_area'];
        }
        // Older seed data has no coordinates. Resolve place names only inside Jordan.
        $aliases = ['Salt' => 'As Salt', 'Balqa' => 'As Salt', 'Umm Qais' => 'Umm Qays',
            'Petra' => 'Wadi Musa', 'Maan' => "Ma'an", 'Tafilah' => 'At Tafilah',
            'Karak' => 'Al Karak', 'Mafraq' => 'Al Mafraq', 'Aqaba' => 'Aqaba'];
        $name = $aliases[$location->name_en] ?? $location->name_en;
        return Cache::remember('planner-geocode:v1:'.hash('sha256', $location->id.'|'.$name), now()->addDays(7),
            function () use ($name, $location) {
                $response = Http::connectTimeout(3)->timeout(5)->get(config('planner_weather.geocoding_url'), $this->query([
                    'name' => $name, 'countryCode' => 'JO', 'count' => 10, 'language' => 'en', 'format' => 'json',
                ]));
                if (!$response->successful()) throw new RuntimeException('Geocoding unavailable');
                foreach ($response->json('results', []) as $result) {
                    if (($result['country_code'] ?? '') !== 'JO'
                        || !$this->validPoint($result['latitude'] ?? null, $result['longitude'] ?? null)) continue;
                    // Search result is a representative point, not exact venue coordinates.
                    return ['lat' => (float) $result['latitude'], 'lon' => (float) $result['longitude'],
                        'name' => (string) $result['name'], 'scope' => 'representative_area'];
                }
                return null;
            });
    }

    private function validPoint(mixed $lat, mixed $lon): bool
    {
        return is_numeric($lat) && is_numeric($lon)
            && (float) $lat >= 29 && (float) $lat <= 33.5 && (float) $lon >= 34.8 && (float) $lon <= 39.5;
    }

    private function query(array $parameters): array
    {
        if (filled(config('planner_weather.key'))) $parameters['apikey'] = config('planner_weather.key');
        return $parameters;
    }

    private function fetchDay(array $point, string $date): array
    {
        $response = Http::connectTimeout(3)->timeout(7)->get(config('planner_weather.forecast_url'), $this->query([
            'latitude' => $point['lat'], 'longitude' => $point['lon'], 'timezone' => WeatherPolicy::ZONE,
            'start_date' => $date, 'end_date' => $date,
            'hourly' => implode(',', self::FIELDS), 'temperature_unit' => 'celsius', 'wind_speed_unit' => 'kmh',
        ]));
        if (!$response->successful()) throw new RuntimeException('Forecast unavailable');
        $raw = $response->json('hourly');
        if (!is_array($raw) || !is_array($raw['time'] ?? null)) throw new RuntimeException('Invalid forecast');
        $hours = [];
        foreach ($raw['time'] as $index => $time) {
            if (!is_string($time)) throw new RuntimeException('Invalid time');
            foreach (self::FIELDS as $field) {
                if (!is_numeric($raw[$field][$index] ?? null)) throw new RuntimeException('Missing hourly observation');
            }
            $hour = [
                'time' => CarbonImmutable::parse($time, WeatherPolicy::ZONE)->toIso8601String(),
                'temp_c' => round((float) $raw['temperature_2m'][$index], 1),
                'feels_like_c' => round((float) $raw['apparent_temperature'][$index], 1),
                'rain_probability' => (int) $raw['precipitation_probability'][$index],
                'weather_code' => (int) $raw['weather_code'][$index],
                'wind_gust_kmh' => round((float) $raw['wind_gusts_10m'][$index], 1),
            ];
            if ($hour['rain_probability'] < 0 || $hour['rain_probability'] > 100 || $hour['wind_gust_kmh'] < 0) {
                throw new RuntimeException('Invalid weather values');
            }
            $hour['reasons'] = WeatherPolicy::reasons($hour);
            $hours[] = $hour;
        }
        return ['status' => 'available', 'provider' => 'Open-Meteo', 'fetched_at' => now()->toIso8601String(),
            'timezone' => WeatherPolicy::ZONE, 'point' => $point, 'date' => $date, 'hours' => $hours];
    }
}
