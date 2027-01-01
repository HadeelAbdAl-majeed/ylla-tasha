import useDashboardLanguage from "../../hooks/useDashboardLanguage";

export default function DashboardFooter({ portal = "admin" }) {
    const ar = useDashboardLanguage() === "ar";
    return (
        <footer className="admin-footer">
            <span>
                © {new Date().getFullYear()} Ylla-Tasha.
                {ar ? "جميع الحقوق محفوظة." : "All rights reserved."}
            </span>

            <span>
                {portal === "admin"
                    ? (ar ? "بوابة الإدارة" : "Administration Portal")
                    : (ar ? "بوابة مالك المنشأة" : "Business Owner Portal")}
            </span>
        </footer>
    );
}
