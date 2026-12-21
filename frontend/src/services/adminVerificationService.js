import api from "./api";

const endpoint = "/api/admin/verifications";

export async function getVerifications(params, signal) {
    const response = await api.get(endpoint, {
        params,
        signal
    });

    return response.data;
}

export async function getVerification(id) {
    const response = await api.get(`${endpoint}/${id}`);

    return response.data.data;
}

export async function approveVerification(id) {
    const response = await api.patch(
        `${endpoint}/${id}/approve`
    );

    return response.data;
}

export async function rejectVerification(id, reason) {
    const response = await api.patch(
        `${endpoint}/${id}/reject`,
        {
            rejection_reason: reason.trim()
        }
    );

    return response.data;
}

export async function downloadVerificationDocument(
    verificationId,
    documentId
) {
    return api.get(
        `${endpoint}/${verificationId}/documents/${documentId}`,
        {
            responseType: "blob"
        }
    );
}