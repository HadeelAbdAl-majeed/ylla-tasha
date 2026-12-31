import {
    Wallet,
    Clock,
    CircleCheck,
    List,
} from "lucide-react";

import {
    formatMoney,
} from "../../utils/ownerFinanceRules";

export default function FinanceBalanceCards({
    wallet,
    loading,
    error,
    withdrawalMode,
    ar, t,
}) {
    const visible = wallet && !loading && !error;

    const cards = [
        {
            label: "Balance",
            value: formatMoney(wallet?.balance, "JOD", ar),
            icon: Wallet,
            color: "green",
            description: "Recorded cash balance",
        },
        {
            label: "Reserved Balance",
            value: formatMoney(wallet?.reserved, "JOD", ar),
            icon: Clock,
            color: "gold",
            description: "Reserved withdrawal funds",
        },
        {
            label: "Available Balance",
            value: formatMoney(wallet?.available, "JOD", ar),
            icon: CircleCheck,
            color: "green",
            description: "Available for withdrawal",
        },
        {
            label: withdrawalMode
                ? "Withdrawal Requests"
                : "Wallet Transactions",
            value: wallet?.records?.length ?? 0,
            icon: List,
            color: "gold",
            description: "Loaded financial records",
        },
    ];

    return (
        <div className="dashboard-statistics">
            {cards.map(card => {
                const Icon = card.icon;

                return (
                    <article
                        key={card.label}
                        className={
                            `dashboard-stat-card stat-card-${card.color}`
                        }
                    >
                        <div className="stat-card-icon">
                            <Icon size={30} aria-hidden="true" />
                        </div>

                        <div className="stat-card-content">
                            <span className="stat-card-label">
                                {t(card.label)}
                            </span>

                            <h2>
                                {visible ? card.value : "—"}
                            </h2>

                            <p>{t(card.description)}</p>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
