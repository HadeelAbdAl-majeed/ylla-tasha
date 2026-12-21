export default function DashboardFooter({ portal = "admin" }) {
    return (
        <footer className="admin-footer">
            <span>
                © {new Date().getFullYear()} Ylla-Tasha.
                All rights reserved.
            </span>

            <span>
                {portal === "admin"
                    ? "Administration Portal"
                    : "Business Owner Portal"}
            </span>
        </footer>
    );
}
