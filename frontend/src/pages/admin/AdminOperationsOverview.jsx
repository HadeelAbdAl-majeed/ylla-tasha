import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { ledgerText } from "../../utils/adminLedgerPresentation.mjs";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    ShieldCheck,
    Flag,
    Megaphone,
    Wallet,
    Sparkles
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";

import {
    getOperationsOverview
} from "../../services/adminOperationsService";

import {
    formatMoney,
    formatLabel
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

const metrics = [
    ["Pending Verifications", "pending_verifications", ShieldCheck, "verifications"],
    ["Open Reports", "open_reports", Flag, "reports"],
    ["Pending Advertisements", "pending_ads", Megaphone, "advertisements"],
    ["Pending Withdrawals", "pending_withdrawals", Wallet, "withdrawals"],
    ["Generated AI Plans", "generated_plans", Sparkles, "ai-plans"]
];

export default function AdminOperationsOverview() {
    const {language,toggleLanguage}=useAdminCatalogLanguage();
    const t=text=>ledgerText(language,text);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        getOperationsOverview(controller.signal)
            .then(result => {
                if (controller.signal.aborted) return;

                if (!result || typeof result !== "object") {
                    throw new Error("Invalid overview response.");
                }

                setData(result);
                setLoading(false);
            })
            .catch(requestError => {
                if (controller.signal.aborted) return;

                setError(getApiError(
                    requestError,
                    "Unable to load operations overview."
                ));

                setLoading(false);
            });

        return () => controller.abort();
    }, [version]);

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    return (
        <div className="dashboard-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">{t("YLLA-TASHA ADMIN PORTAL")}</span>

                    <h1>{t("Operations Overview")}</h1>

                    <p>{t("Monitor pending administrative work and platform activity.")}</p>
                </div>

                <button
                    className="management-btn-secondary"
                    disabled={loading}
                    onClick={refresh}
                >{t("Refresh")}</button>
                <button type="button" className="management-btn-secondary" onClick={toggleLanguage}>{language==="ar"?"English":"العربية"}</button>
            </header>
            <p className="alert alert-warning">{t("Ledger entries are read-only. Amounts are recorded values, not verified bank balances or withdrawable funds.")} <Link to="/admin/ledger">{t("View financial ledger")}</Link></p>

            {loading && (
                <div className="dashboard-loading" role="status">{t("Loading operations...")}</div>
            )}

            {error && (
                <div className="alert alert-danger" role="alert">
                    {t(error)}
                </div>
            )}

            {!loading && !error && data && (
                <>
                    <div className="dashboard-statistics mb-4">
                        {metrics.map(([title, key, Icon, path], index) => (
                            <div key={key}>
                                <DashboardStatCard
                                    label={t(title)}
                                    value={data[key] ?? 0}
                                    icon={Icon}
                                    color={index % 2 ? "gold" : "green"}
                                    description={t("Platform records")}
                                />

                                <Link
                                    to={`/admin/${path}`}
                                    className="d-block mt-2"
                                >{t("View Records")}</Link>
                            </div>
                        ))}
                    </div>

                    <section className="dashboard-card mb-4">
                        <h5>{t("Payments by Currency and Status")}</h5>

                        <div className="table-responsive">
                            <table className="table management-table">
                                <thead>
                                    <tr>
                                        <th>{t("Currency")}</th>
                                        <th>{t("Status")}</th>
                                        <th>{t("Records")}</th>
                                        <th>{t("Amount")}</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {(data.payments_by_currency_status ?? []).map(row => (
                                        <tr key={`${row.currency}-${row.status}`}>
                                            <td>{row.currency}</td>
                                            <td>{t(formatLabel(row.status))}</td>
                                            <td>{row.total}</td>
                                            <td>{formatMoney(row.amount, row.currency)}</td>
                                        </tr>
                                    ))}

                                    {!data.payments_by_currency_status?.length && (
                                        <tr>
                                            <td colSpan={4}>{t("No payment records.")}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="dashboard-card">
                        <h5>{t("Completed Booking Value")}</h5>

                        <p className="text-muted">{t("Assessed commissions are not necessarily settled revenue.")}</p>

                        <div className="table-responsive">
                            <table className="table management-table">
                                <thead>
                                    <tr>
                                        <th>{t("Currency")}</th>
                                        <th>{t("Booking Value")}</th>
                                        <th>{t("Assessed Commission")}</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {(data.completed_booking_value_by_currency ?? []).map(row => (
                                        <tr key={row.currency}>
                                            <td>{row.currency}</td>
                                            <td>{formatMoney(row.booking_value, row.currency)}</td>
                                            <td>{formatMoney(row.assessed_commission, row.currency)}</td>
                                        </tr>
                                    ))}

                                    {!data.completed_booking_value_by_currency?.length && (
                                        <tr>
                                            <td colSpan={3}>{t("No completed bookings.")}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
