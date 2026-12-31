import api from "./api";
import { notificationCount, notificationFilter, notificationId, notificationPage, validateNotifications } from "../utils/customerNotificationRules.mjs";

const root = "/api/customer/notifications";
export const notificationRefreshEvent = "yt:activity-refresh";

export async function getNotificationCount(signal) {
    const response = await api.get(root + "/count", { signal });
    return notificationCount(response.data?.data);
}
export async function getNotifications(filter, page, signal) {
    const response = await api.get(root, {
        signal, params: { filter: notificationFilter(filter), page: notificationPage(page) }
    });
    return validateNotifications(response.data?.data);
}
export async function markNotificationRead(id, signal) {
    if (!notificationId(id)) throw new Error("Invalid notification ID");
    const response = await api.patch(root + "/" + id + "/read", {}, { signal });
    return notificationCount(response.data?.data);
}
export async function markAllNotificationsRead(signal) {
    const response = await api.patch(root + "/read-all", {}, { signal });
    return notificationCount(response.data?.data);
}
