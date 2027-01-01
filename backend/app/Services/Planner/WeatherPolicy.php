<?php

namespace App\Services\Planner;

use Carbon\CarbonImmutable;
use DateTimeInterface;

/** Conservative product rules, not official weather warnings or safety guarantees. */
final class WeatherPolicy
{
    public const ZONE = 'Asia/Amman';

    public static function reasons(array $hour): array
    {
        $reasons = [];
        if (max($hour['temp_c'] ?? $hour['feels_like_c'], $hour['feels_like_c']) >= 32) $reasons[] = 'heat';
        if (min($hour['temp_c'] ?? $hour['feels_like_c'], $hour['feels_like_c']) <= 5) $reasons[] = 'cold';
        if ($hour['rain_probability'] >= 55 || $hour['weather_code'] >= 51) $reasons[] = 'precipitation';
        if ($hour['wind_gust_kmh'] >= 40) $reasons[] = 'wind';
        if (in_array($hour['weather_code'], [45, 48, 95, 96, 99], true)) $reasons[] = 'visibility_storm';
        return $reasons;
    }

    public static function hoursBetween(array $hours, DateTimeInterface $start, DateTimeInterface $end): array
    {
        $from = CarbonImmutable::instance($start)->setTimezone(self::ZONE);
        $until = CarbonImmutable::instance($end)->setTimezone(self::ZONE);
        return array_values(array_filter($hours, static function (array $hour) use ($from, $until) {
            $time = CarbonImmutable::parse($hour['time']);
            return $time->lt($until) && $time->addHour()->gt($from);
        }));
    }

    public static function allows(?array $forecast, string $environment, DateTimeInterface $start, DateTimeInterface $end): bool
    {
        if ($forecast === null) return true; // Budget Challenge remains unchanged.
        $hours = self::hoursBetween($forecast['hours'], $start, $end);
        if (!$hours) return false;
        if ($environment === 'indoor') return true;
        // Indoor-only when adverse; mixed or unknown is conservatively outdoor.
        foreach ($hours as $hour) {
            if ($hour['reasons']) return false;
        }
        return true;
    }
}
