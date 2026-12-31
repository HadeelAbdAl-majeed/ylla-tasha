import { searchUnifiedOutings } from "../utils/unifiedOutingRules.mjs";
import api from "./api";

export async function getHomeData(signal) {
    const [response, outings] = await Promise.all([
        api.get("/api/discovery/home", {signal}),
        searchExploreOutings({page:1,per_page:8,sort:"latest"},signal)
    ]);
    // Home and Explore share the same bookable-service catalogue.
    return {...response.data.data,businesses:[],services:outings.data};
}

export async function searchExperiences(params, signal) {
    const response = await api.get("/api/discovery/services", {
        params,
        signal
    });

    return response.data.data;
}

export async function searchPlaces(params, signal) {
    const response = await api.get("/api/discovery/businesses", { params, signal });
    return response.data.data;
}

export function searchExploreOutings(params, signal) {
    return searchUnifiedOutings(params, signal, searchPlaces, searchExperiences);
}

async function getOptions(resource, signal) {
    const items = [];

    for (let page = 1; page <= 10000; page++) {
        const response = await api.get(
            `/api/discovery/${resource}`,
            {
                params: { page, per_page: 50 },
                signal
            }
        );

        const result = response.data.data;

        if (!Array.isArray(result?.data)) {
            throw new Error("Invalid API response");
        }

        items.push(...result.data);

        if (page >= result.last_page) {
            return items;
        }
    }

    throw new Error("Pagination limit exceeded");
}

export function getDiscoveryLocations(signal) {
    return getOptions("locations", signal);
}

export async function getSearchOptions(signal) {
    const [locations, categories] = await Promise.all([
        getOptions("locations", signal),
        getOptions("categories", signal)
    ]);

    return { locations, categories };
}