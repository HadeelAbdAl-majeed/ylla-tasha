import api from "./api";

async function post(path, data = {}) {
    await api.get("/sanctum/csrf-cookie");
    return (await api.post("/api/auth/google/" + path, data)).data;
}

export async function startGoogleAuth(context) {
    const result = await post("start", context);
    const url = new URL(result.url);
    if (url.origin !== "https://accounts.google.com" || url.pathname !== "/o/oauth2/v2/auth") {
        throw new Error("Unexpected Google authorization URL.");
    }
    window.location.assign(url.href);
}

export async function getGooglePending(signal) {
    return (await api.get("/api/auth/google/pending", { signal })).data;
}

export async function completeGoogleAuth(data) {
    const result = await post("complete", data);
    if (result?.success !== true) throw new Error("Google sign-in failed.");
}
export async function cancelGoogleAuth() {
    await post("cancel");
}
