import api from "./api";
import { isOwnerProfile, profileActions, makeProfilePayload, validAvatarFile } from "../utils/ownerProfileRules.mjs";

const root = "/api/customer/profile";

export async function getOwnerProfile(signal) {
    const response = await api.get(root, { signal });
    const data = response.data?.data;
    if (response.data?.success !== true || !isOwnerProfile(data)) throw new Error("Invalid owner profile.");
    return data;
}

export async function saveOwnerProfile(action, values) {
    if (!Object.hasOwn(profileActions, action)) throw new Error("Invalid profile action.");
    const route = profileActions[action];
    let data;
    if (action === "avatar") {
        if (!validAvatarFile(values.avatar)) throw new Error("Invalid avatar.");
        data = new FormData();
        data.append("avatar", values.avatar);
    } else if (action !== "removeAvatar") {
        data = makeProfilePayload(action, values);
    }
    await api.get("/sanctum/csrf-cookie");
    const response = await api.request({ method: route.method, url: root + route.path, data });
    if (response.data?.success !== true) throw new Error("Unconfirmed profile change.");
    return isOwnerProfile(response.data.data) ? response.data.data : null;
}
