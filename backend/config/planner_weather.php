<?php

return [
    // Public Open-Meteo endpoint is for non-commercial projects.
    'forecast_url' => env('PLANNER_WEATHER_URL', 'https://api.open-meteo.com/v1/forecast'),
    'geocoding_url' => env('PLANNER_WEATHER_GEOCODING_URL', 'https://geocoding-api.open-meteo.com/v1/search'),
    'key' => env('PLANNER_WEATHER_KEY'),
    'cache_minutes' => 10,
];
