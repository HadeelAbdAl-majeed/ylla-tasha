import { useEffect, useRef, useState } from "react";

import {
    Menu,
    House,
    ChevronRight,
    ChevronDown,
    Bell,
    LogOut
} from "lucide-react";

import { Link } from "react-router-dom";

export default function DashboardNavbar({
    portal = "admin",
    title = "Dashboard",
    user,
    isOpen,
    onToggle,
    onLogout
}) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const isAdmin = portal === "admin";

    const firstName = user?.first_name ?? "";
    const lastName = user?.last_name ?? "";

    const initials =
        `${firstName.charAt(0)}${lastName.charAt(0)}`
            .toUpperCase();

    useEffect(() => {
        function handleOutsideClick(event) {
            if (!dropdownRef.current?.contains(event.target)) {
                setDropdownOpen(false);
            }
        }

        function handleEscape(event) {
            if (event.key === "Escape") {
                setDropdownOpen(false);
            }
        }

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    return (
        <header className="admin-navbar">
            <div className="navbar-left">
                <button
                    type="button"
                    className="btn-icon sidebar-toggle"
                    aria-label="Toggle sidebar"
                    aria-controls="adminSidebar"
                    aria-expanded={isOpen}
                    onClick={onToggle}
                >
                    <Menu data-lucide="menu" />
                </button>

                <nav
                    className="admin-breadcrumb"
                    aria-label="Breadcrumb"
                >
                    <Link to={`/${portal}`} aria-label="Dashboard home">
                        <House data-lucide="house" />
                    </Link>

                    <ChevronRight data-lucide="chevron-right" />

                    <span>{isAdmin ? "Admin" : "Owner"}</span>

                    <ChevronRight data-lucide="chevron-right" />

                    <strong aria-current="page">{title}</strong>
                </nav>
            </div>

            <div className="navbar-right">
                <button
                    type="button"
                    className="navbar-notification"
                    aria-label="Notifications - coming soon"
                    disabled
                >
                    <Bell data-lucide="bell" />
                </button>

                <div className="navbar-separator" />

                <div className="dropdown" ref={dropdownRef}>
                    <button
                        type="button"
                        className="admin-profile"
                        aria-expanded={dropdownOpen}
                        aria-label="Account menu"
                        onClick={() => setDropdownOpen(value => !value)}
                    >
                        <div className="admin-avatar">
                            {initials || "—"}
                        </div>

                        <div className="admin-profile-info">
                            <strong>{firstName} {lastName}</strong>

                            <span>
                                {isAdmin ? "Administrator" : "Business Owner"}
                            </span>
                        </div>

                        <ChevronDown data-lucide="chevron-down" />
                    </button>

                    {dropdownOpen && (
                        <ul
                            className="dropdown-menu dropdown-menu-end show"
                            style={{ right: 0, left: "auto" }}
                        >
                            <li className="dropdown-header">
                                {user?.email}
                            </li>

                            <li>
                                <hr className="dropdown-divider" />
                            </li>

                            <li>
                                <button
                                    type="button"
                                    className="dropdown-item text-danger"
                                    disabled={!onLogout}
                                    onClick={() => {
                                        setDropdownOpen(false);
                                        onLogout?.();
                                    }}
                                >
                                    <LogOut data-lucide="log-out" />
                                    Logout
                                </button>
                            </li>
                        </ul>
                    )}
                </div>
            </div>
        </header>
    );
}
