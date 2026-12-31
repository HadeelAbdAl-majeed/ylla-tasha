import { isBookableDetail } from "../utils/unifiedOutingRules.mjs";
import api from "./api";

export async function getExperience(id, signal) {
    const response = await api.get(`/api/discovery/services/${id}`, { signal });
    const service=response.data.data;
    if (!isBookableDetail(service)) {
        const error=new Error("Experience not available for booking.");
        error.response={status:404};
        throw error;
    }
    return service;
}

export async function getExperienceAvailability(id, date, page, signal) {
    const params = { per_page: date ? 50 : 1, page };
    if (date) params.date = date;
    const response = await api.get(`/api/discovery/services/${id}/availability`, { params, signal });
    return response.data.data;
}

export async function getExperienceReviews(id, page, signal) {
    const response = await api.get(`/api/discovery/services/${id}/reviews`, {
        params: { per_page: 2, page }, signal
    });
    return response.data.data;
}

// Read-only booking quote. This does not create a booking or payment.
export async function previewExperienceBooking(slotId, quantity, signal) {
    await api.get("/sanctum/csrf-cookie", { signal });
    const response = await api.post("/api/customer/bookings/preview", {
        availability_slot_id: slotId, quantity
    }, { signal });
    return response.data.data;
}
