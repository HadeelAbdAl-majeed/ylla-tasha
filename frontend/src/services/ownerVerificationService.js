import api from "./api";

import {
    getVerifications,
    submitVerification,
} from "./ownerBusinessService";

async function getAllPages(requestPage, signal) {
    const records = [];
    let page = 1;
    let lastPage;

    do {
        signal?.throwIfAborted();

        const pagination = await requestPage(page);

        records.push(...pagination.data);
        lastPage = pagination.last_page;
        page += 1;
    } while (page <= lastPage);

    return records;
}

export async function getVerificationCenter(signal) {
    const businesses = await getAllPages(
        async page => {
            const response = await api.get(
                "/api/owner/businesses",
                {
                    params: { page },
                    signal,
                }
            );

            return response.data.data;
        },
        signal
    );

    const records = [];

    // Limit parallel requests to four businesses.
    for (let offset = 0; offset < businesses.length; offset += 4) {
        const group = businesses.slice(offset, offset + 4);

        const histories = await Promise.all(
            group.map(async business => {
                const history = await getAllPages(
                    async page => {
                        const response = await getVerifications(
                            business.id,
                            page,
                            signal
                        );

                        return response.data;
                    },
                    signal
                );

                return history.map(item => ({
                    ...item,
                    business,
                    business_id: business.id,
                }));
            })
        );

        records.push(...histories.flat());
    }

    records.sort((first, second) =>
        Number(second.id) - Number(first.id)
    );

    return {
        businesses,
        records,
    };
}

export async function createVerification(businessId, form) {
    const payload = new FormData();

    payload.append("document_type", form.document_type);
    payload.append("document", form.document);

    if (form.notes?.trim()) {
        payload.append("notes", form.notes.trim());
    }

    return submitVerification(businessId, payload);
}