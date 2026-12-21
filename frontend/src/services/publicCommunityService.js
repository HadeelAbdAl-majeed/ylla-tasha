import api from "./api";

export async function getUpcomingTrips(signal) {
    const response = await api.get(
        "/api/discovery/trips",
        {
            params: { per_page: 12 },
            signal
        }
    );

    const trips = response.data?.data?.data;

    if (!Array.isArray(trips)) {
        throw new Error("Invalid trips response.");
    }

    return trips;
}