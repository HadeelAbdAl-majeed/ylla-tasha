import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import AdminLanguageProvider from "./AdminLanguageProvider";
import useDashboardLanguage from "../hooks/useDashboardLanguage";

import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import DashboardNavbar from "../components/dashboard/DashboardNavbar";
import DashboardFooter from "../components/dashboard/DashboardFooter";

import "../styles/legacy/admin.css";
import "../styles/legacy/admin/dashboard-unified.css";

export default function DashboardLayout(props) {
    const location = useLocation();

    const shell = <DashboardShell key={location.key} {...props} />;
    return props.portal === "admin"
        ? <AdminLanguageProvider>{shell}</AdminLanguageProvider>
        : shell;
}

function DashboardShell({
    portal = "admin",
    title = "Dashboard",
    menu,
    user,
    onLogout,
    children
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const language = useDashboardLanguage();

    useEffect(() => {
        document.body.classList.add("admin-body");

        return () => {
            document.body.classList.remove(
                "admin-body",
                "sidebar-open"
            );
        };
    }, []);

    useEffect(() => {
        document.body.classList.toggle(
            "sidebar-open",
            sidebarOpen
        );

        const mobile = window.matchMedia("(max-width: 991px)");
        const sidebar = document.getElementById("adminSidebar");
        const trigger = document.querySelector(".sidebar-toggle");

        if (sidebarOpen && mobile.matches) {
            sidebar?.querySelector(".yt-portal-close")?.focus();
        }

        function handleKeyboard(event) {
            if (!sidebarOpen || !mobile.matches) return;
            if (event.key === "Escape") {
                event.preventDefault();
                setSidebarOpen(false);
                trigger?.focus();
                return;
            }
            if (event.key !== "Tab" || !sidebar) return;
            const focusable = [...sidebar.querySelectorAll("a[href], button:not(:disabled), summary")]
                .filter(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first) return;
            if (!sidebar.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) {
                event.preventDefault();
                (event.shiftKey ? last : first)?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }

        function handleResize(event) {
            if (!event.matches) setSidebarOpen(false);
        }

        document.addEventListener("keydown", handleKeyboard);
        mobile.addEventListener("change", handleResize);

        return () => {
            document.body.classList.remove("sidebar-open");
            document.removeEventListener("keydown", handleKeyboard);
            mobile.removeEventListener("change", handleResize);
        };
    }, [sidebarOpen]);

    function closeSidebar() {
        setSidebarOpen(false);
        if (sidebarOpen) document.querySelector(".sidebar-toggle")?.focus();
    }

    function toggleSidebar() {
        setSidebarOpen(previous => !previous);
    }

    return (
        <div className="admin-wrapper" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>

            <DashboardSidebar
                portal={portal}
                menu={menu ?? (portal === "owner" ? [] : undefined)}
                isOpen={sidebarOpen}
                onClose={closeSidebar}
                onLogout={onLogout}
            />

            <div
                className={`admin-overlay ${
                    sidebarOpen ? "is-visible" : ""
                }`}
                onClick={closeSidebar}
                aria-hidden="true"
            />

            <div className="admin-main">

                <DashboardNavbar
                    portal={portal}
                    title={title}
                    user={user}
                    isOpen={sidebarOpen}
                    onToggle={toggleSidebar}
                    onLogout={onLogout}
                />

                <main className="admin-content">
                    {children ?? <Outlet />}
                </main>

                <DashboardFooter portal={portal} />

            </div>

        </div>
    );
}
