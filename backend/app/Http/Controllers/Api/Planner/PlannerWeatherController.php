<?php

namespace App\Http\Controllers\Api\Planner;

use App\Http\Controllers\Controller;
use App\Models\Location;
use App\Services\Planner\WeatherForecast;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

final class PlannerWeatherController extends Controller
{
    public function __invoke(Request $request, WeatherForecast $forecast)
    {
        $data = $request->validate([
            'location_id' => 'required|integer|exists:locations,id',
            'starts_at' => 'required|date',
            'ends_at' => 'required|date|after:starts_at',
        ]);
        return response()->json(['success' => true, 'data' => $forecast->get(
            Location::findOrFail($data['location_id']),
            CarbonImmutable::parse($data['starts_at']),
            CarbonImmutable::parse($data['ends_at'])
        )]);
    }
}
