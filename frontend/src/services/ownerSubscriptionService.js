import api from "./api";

import {
    makeSubscriptionPayload,
} from "../utils/ownerSubscriptionRules";

function endpoint(businessId) {
    return `/api/owner/businesses/${businessId}/subscriptions`;
}

export async function getSubscriptionOptions(signal) {
    const records = [];
    let page = 1;

    const plansRequest = api.get(
        "/api/discovery/subscription-plans",
        { signal }
    );

    async function loadBusinesses() {
        while (true) {
            signal?.throwIfAborted();

            const response = await api.get(
                "/api/owner/businesses",
                { params: { page }, signal }
            );

            const pagination = response.data.data;

            records.push(...pagination.data);

            if (page >= pagination.last_page) {
                return records.filter(
                    item => item.type === "commercial"
                );
            }

            page += 1;
        }
    }

    const [plans, businesses] = await Promise.all([
        plansRequest,
        loadBusinesses(),
    ]);

    return {
        plans: plans.data.data,
        businesses,
    };
}

export async function getSubscriptions(businessId, signal) {
    const history = [];
    let current = null;
    let page = 1;

    while (true) {
        signal?.throwIfAborted();

        const response = await api.get(
            endpoint(businessId),
            { params: { page }, signal }
        );

        const data = response.data.data;

        if (page === 1) {
            current = data.current;
        }

        history.push(...data.history.data);

        if (page >= data.history.last_page) {
            return { current, history };
        }

        page += 1;
    }
}

export async function subscribe(businessId, planId, requestId) {
    const response = await api.post(
        endpoint(businessId),
        makeSubscriptionPayload(planId, requestId)
    );

    return response.data.data;
}