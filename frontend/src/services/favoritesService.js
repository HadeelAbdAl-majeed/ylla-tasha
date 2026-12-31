import api from "./api";
import { favoriteKey, favoriteType, favoritePage, parseFavoriteList, parseFavoriteStatus } from "../utils/favoriteRules.mjs";

export async function getFavoriteStatus(ids, signal, type = "service") {
    const params = new URLSearchParams({ type });
    ids.forEach(id => params.append("ids[]", String(id)));
    const { data } = await api.get("/api/customer/favorites/status", { params, signal });
    if (data?.success !== true) throw new Error("Unable to verify saved items");
    return parseFavoriteStatus(data.data, ids);
}
export async function getSavedItems(type, page, signal) {
    const params = { page: favoritePage(page), ...(favoriteType(type) === "all" ? {} : { type }) };
    const { data } = await api.get("/api/customer/favorites", { params, signal });
    return parseFavoriteList(data);
}
export async function updateFavorite(type, id, saved) {
    const key = favoriteKey(type, id);
    if (!key) throw new Error("Invalid favorite");
    await api.get("/sanctum/csrf-cookie");
    const url = "/api/customer/favorites/" + key.replace(":", "/");
    const { data } = saved ? await api.put(url) : await api.delete(url);
    if (data?.success !== true) throw new Error("Unable to update saved item");
}
