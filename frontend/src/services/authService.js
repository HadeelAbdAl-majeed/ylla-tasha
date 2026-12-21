import api from "./api";
import { canAccessPortal } from "../utils/authRules";

const endpoints = {
    admin: {
        login: "/admin/login",
        me: "/api/admin/me",
        logout: "/admin/logout",
    },
    owner: {
        login: "/api/owner/login",
        me: "/api/owner/me",
        logout: "/api/owner/logout",
    },
    customer: {
        login: "/api/customer/login",
        me: "/api/customer/me",
        logout: "/api/customer/logout",
    },
};

function getEndpoints(portal) {
    if (!endpoints[portal]) {
        throw new Error("Invalid authentication portal.");
    }

    return endpoints[portal];
}

export async function getCurrentUser(portal, signal) {
    const response = await api.get(
        getEndpoints(portal).me,
        { signal }
    );

    return response.data.data;
}

export async function restoreSession(signal) {
    const path = window.location.pathname;
    const portals = path.startsWith("/owner")
        ? ["owner", "admin", "customer"]
        : path.startsWith("/admin")
            ? ["admin", "owner", "customer"]
            : ["customer", "admin", "owner"];

    for (const portal of portals) {
        try {
            const user = await getCurrentUser(portal, signal);

            if (canAccessPortal(user, portal)) {
                return user;
            }
        } catch (error) {
            if (signal?.aborted) throw error;

            if (![401, 403].includes(error.response?.status)) {
                throw error;
            }
        }
    }

    return null;
}

export async function login(formData, portal = "admin") {
    const routes = getEndpoints(portal);

    await api.get("/sanctum/csrf-cookie");

    await api.post(routes.login, formData);

    const user = await getCurrentUser(portal);

    if (!canAccessPortal(user, portal)) {
        throw new Error("Unauthorized account.");
    }

    return user;
}

export async function logout(portal = "admin") {
    const response = await api.post(
        getEndpoints(portal).logout
    );

    return response.data;
}

export async function registerCustomer(formData) {
    await api.get("/sanctum/csrf-cookie");
    const response = await api.post("/api/customer/register", formData);
    if (response.status !== 201 || response.data?.success !== true) {
        throw new Error("Unable to verify account creation.");
    }
    return response.data.data;
}
