// Use the actual hourly intervals from the backend (ISO strings carry the Jordan offset).
export function stopForecast(hours, startsAt, endsAt) {
    const from = Date.parse(startsAt), to = Date.parse(endsAt);
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return null;
    const covered = (hours || []).filter(hour => {
        const time = Date.parse(hour.time);
        return time < to && time + 3600000 > from;
    });
    if (!covered.length) return null;
    return {
        min: Math.min(...covered.map(hour => hour.temp_c)),
        max: Math.max(...covered.map(hour => hour.temp_c)),
        rain: Math.max(...covered.map(hour => hour.rain_probability)),
        reasons: [...new Set(covered.flatMap(hour => hour.reasons || []))],
    };
}
export function weatherRequest(locationId, day, start, end) {
    if (!locationId || !day || !start || !end || end <= start) return null;
    return {location_id: Number(locationId), starts_at: day+'T'+start+':00+03:00', ends_at: day+'T'+end+':00+03:00'};
}
export function weatherWarnings(plan, forecast) {
    if (forecast?.status !== 'available') return [];
    return (plan.primary_items || []).filter(item => {
        const environment = plan.weather_snapshot?.stop_environments?.[item.id];
        const weather = stopForecast(forecast.hours, item.starts_at, item.ends_at);
        return environment !== 'indoor' && weather?.reasons.length > 0;
    });
}
