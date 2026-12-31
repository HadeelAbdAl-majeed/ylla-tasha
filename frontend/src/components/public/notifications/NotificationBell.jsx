import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Bell } from "lucide-react";
import { getNotificationCount, notificationRefreshEvent } from "../../../services/customerNotificationService";
import "../../../styles/public/components/customer-notifications.css";

export default function NotificationBell({ ar, onClick }) {
    const [count, setCount] = useState(null);
    useEffect(() => {
        let controller;
        function load() {
            if (document.visibilityState === "hidden") return;
            controller?.abort();
            const current = controller = new AbortController();
            getNotificationCount(current.signal).then(value => {
                if (!current.signal.aborted) setCount(value);
            }).catch(() => {
                if (!current.signal.aborted) setCount(null);
            });
        }
        load();
        const interval = window.setInterval(load, 60000);
        window.addEventListener(notificationRefreshEvent, load);
        document.addEventListener("visibilitychange", load);
        return () => {
            controller?.abort();
            window.clearInterval(interval);
            window.removeEventListener(notificationRefreshEvent, load);
            document.removeEventListener("visibilitychange", load);
        };
    }, []);
    const label = ar ? "الإشعارات" : "Notifications";
    const unread = count > 0 ? ar ? "، غير مقروءة: " + count : ", " + count + " unread" : "";
    return <NavLink to="/account/notifications" className="yt-notification-bell" aria-label={label + unread} onClick={onClick}>
        <Bell size={21} aria-hidden="true" />
        {count > 0 && <span className="yt-notification-badge" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
    </NavLink>;
}
