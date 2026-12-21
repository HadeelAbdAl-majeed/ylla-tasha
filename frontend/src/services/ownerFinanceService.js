import api from "./api";

import {
    makeWithdrawalPayload,
} from "../utils/ownerFinanceRules";

async function getAllPages(url, signal) {
    const records = [];
    let page = 1;

    while (true) {
        const response = await api.get(url, {
            params: { page },
            signal,
        });

        const pagination = response.data.data;

        records.push(...pagination.data);

        if (page >= pagination.last_page) break;

        page += 1;
    }

    return records;
}

function endpoint(businessId) {
    if (!/^[1-9]\d*$/.test(String(businessId))) {
        throw new Error("Invalid business ID.");
    }

    return `/api/owner/businesses/${businessId}`;
}

export async function getFinanceBusinesses(signal) {
    const records = await getAllPages(
        "/api/owner/businesses",
        signal
    );

    return records.filter(
        business => business.type === "commercial"
    );
}

export async function getWallet(businessId, signal) {
    const url = `${endpoint(businessId)}/wallet`;

    const response = await api.get(url, { signal });

    return response.data.data;
}

export async function getWalletHistory(businessId, signal) {
    const url = `${endpoint(businessId)}/wallet`;

    const first = await getWallet(businessId, signal);
    const records = [...first.transactions.data];

    for (
        let page = 2;
        page <= first.transactions.last_page;
        page += 1
    ) {
        const response = await api.get(url, {
            params: { page },
            signal,
        });

        records.push(
            ...response.data.data.transactions.data
        );
    }

    return {
        balance: first.balance,
        reserved: first.reserved,
        available: first.available,
        records: Array.from(
            new Map(
                records.map(record => [record.id, record])
            ).values()
        ),
    };
}

export async function getWithdrawals(businessId, signal) {
    const [wallet, records] = await Promise.all([
        getWallet(businessId, signal),
        getAllPages(
            `${endpoint(businessId)}/withdrawals`,
            signal
        ),
    ]);

    return {
        balance: wallet.balance,
        reserved: wallet.reserved,
        available: wallet.available,
        records,
    };
}

export async function createWithdrawal(businessId, form) {
    const response = await api.post(
        `${endpoint(businessId)}/withdrawals`,
        makeWithdrawalPayload(form)
    );

    return response.data.data;
}