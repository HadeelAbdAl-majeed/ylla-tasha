import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';

document.addEventListener('DOMContentLoaded', () => {

    const root = document.getElementById(
        'verificationsManagement'
    );

    if (!root) return;

    const api = '/api/admin/verifications';

    const $ = id => document.getElementById(id);

    const modalElement = $('verificationDetailsModal');

    const modal = new Modal(modalElement);

    const tbody = $('verificationsBody');

    const approveButton = $('approveVerification');

    const rejectButton = $('rejectVerification');

    let currentPage = 1;
    let lastPage = 1;
    let requestNumber = 0;
    let detailsRequestNumber = 0;
    let searchTimer;
    let selectedVerification = null;
    let processing = false;


    // ==================================================
    // INDEX
    // ==================================================

    async function loadVerifications(page = 1) {

        const requestId = ++requestNumber;

        $('verificationPrevious').disabled = true;

        $('verificationNext').disabled = true;

        tableMessage('Loading verification requests...');

        try {

            const response = await window.axios.get(api, {

                params: {

                    page,

                    search: $('verificationSearch').value.trim(),

                    type: $('verificationType').value,

                    status: $('verificationStatus').value,

                }

            });

            if (requestId !== requestNumber) return;

            const result = response.data;

            const pagination = result.data;

            currentPage = pagination.current_page;

            lastPage = pagination.last_page;

            if (
                !pagination.data.length
                && currentPage > lastPage
            ) {

                return loadVerifications(lastPage);

            }

            renderVerifications(pagination.data);

            renderStatistics(result.statistics);

            renderPagination(pagination);

        } catch (error) {

            if (requestId !== requestNumber) return;

            tableMessage('Unable to load verification requests.');

            showError(getError(error));

        }

    }


    // ==================================================
    // RENDER TABLE
    // ==================================================

    function renderVerifications(verifications) {

        tbody.replaceChildren();

        if (!verifications.length) {

            tableMessage('No verification requests found.');

            return;

        }

        verifications.forEach(verification => {

            const row = document.createElement('tr');

            appendCell(row, verification.id);

            // Applicant

            const applicantCell = document.createElement('td');

            const wrapper = document.createElement('div');

            wrapper.className = 'management-user';

            const avatar = document.createElement('div');

            avatar.className = 'management-avatar';

            const icon = document.createElement('i');

            icon.className = 'icon icon-user';

            avatar.appendChild(icon);

            const information = document.createElement('div');

            const name = document.createElement('strong');

            name.textContent = fullName(verification.user);

            const email = document.createElement('small');

            email.textContent = verification.user?.email ?? '—';

            information.append(name, email);

            wrapper.append(avatar, information);

            applicantCell.appendChild(wrapper);

            row.appendChild(applicantCell);

            appendCell(
                row,
                formatLabel(verification.type)
            );

            appendCell(
                row,
                verification.business?.name_en ?? '—'
            );

            appendCell(
                row,
                verification.documents_count ?? 0
            );

            appendBadge(
                row,
                verification.status
            );

            appendCell(
                row,
                formatDate(verification.created_at)
            );

            // Actions

            const actions = document.createElement('td');

            const button = document.createElement('button');

            button.type = 'button';

            button.className = 'management-action-btn';

            button.title = 'Review Verification';

            button.setAttribute(
                'aria-label',
                'Review Verification'
            );

            const actionIcon = document.createElement('i');

            actionIcon.className = 'icon icon-eye';

            button.appendChild(actionIcon);

            button.addEventListener('click', () => {

                viewVerification(verification.id);

            });

            actions.appendChild(button);

            row.appendChild(actions);

            tbody.appendChild(row);

        });

    }


    // ==================================================
    // STATISTICS
    // ==================================================

    function renderStatistics(statistics) {

        $('verificationTotal').textContent =
            statistics.total ?? 0;

        $('verificationPending').textContent =
            statistics.pending ?? 0;

        $('verificationApproved').textContent =
            statistics.approved ?? 0;

        $('verificationRejected').textContent =
            statistics.rejected ?? 0;

    }


    // ==================================================
    // PAGINATION
    // ==================================================

    function renderPagination(pagination) {

        $('verificationPaginationInfo').textContent =
            `Showing ${pagination.from ?? 0}–${pagination.to ?? 0} of ${pagination.total} requests`;

        $('verificationPage').textContent =
            pagination.current_page;

        $('verificationPrevious').disabled =
            pagination.current_page <= 1;

        $('verificationNext').disabled =
            pagination.current_page >= pagination.last_page;

    }


    // ==================================================
    // SHOW DETAILS
    // ==================================================

    async function viewVerification(id) {

        if (processing) return;

        const requestId = ++detailsRequestNumber;

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            if (requestId !== detailsRequestNumber) return;

            const verification = response.data.data;

            selectedVerification = verification;

            const body = $('verificationDetailsBody');

            body.replaceChildren();

            const details = [

                ['Request ID', verification.id],

                ['Applicant', fullName(verification.user)],

                ['Email', verification.user?.email],

                ['Phone', verification.user?.phone],

                ['Account Status', formatLabel(verification.user?.status)],

                ['Owner Status', formatLabel(verification.user?.owner_status)],

                ['Verification Type', formatLabel(verification.type)],

                ['Business', verification.business?.name_en],

                ['Business Verification', formatLabel(
                    verification.business?.verification_status
                )],

                ['Request Status', formatLabel(verification.status)],

                ['Notes', verification.notes],

                ['Rejection Reason', verification.rejection_reason],

                ['Submitted At', formatDate(verification.created_at)],

                ['Reviewed By', fullName(verification.reviewer)],

                ['Reviewed At', formatDate(verification.reviewed_at)],

            ];

            details.forEach(([label, value]) => {

                const row = document.createElement('div');

                row.className = 'management-detail-row';

                const title = document.createElement('strong');

                title.textContent = label;

                const content = document.createElement('span');

                content.textContent =
                    value === null
                    || value === undefined
                    || value === ''
                        ? '—'
                        : String(value);

                row.append(title, content);

                body.appendChild(row);

            });

            renderDocuments(
                verification.id,
                verification.documents ?? []
            );

            const pending = verification.status === 'pending';

            approveButton.classList.toggle(
                'd-none',
                !pending
            );

            rejectButton.classList.toggle(
                'd-none',
                !pending
            );

            approveButton.disabled =
                !verification.documents?.length;

            rejectButton.disabled = false;

            modal.show();

        } catch (error) {

            if (requestId !== detailsRequestNumber) return;

            showError(getError(error));

        }

    }


    // ==================================================
    // DOCUMENTS
    // ==================================================

    function renderDocuments(verificationId, documents) {

        const container = $('verificationDocuments');

        container.replaceChildren();

        if (!documents.length) {

            const message = document.createElement('p');

            message.className = 'text-muted';

            message.textContent = 'No supporting documents uploaded.';

            container.appendChild(message);

            return;

        }

        documents.forEach(documentItem => {

            const row = document.createElement('div');

            row.className = 'verification-document';

            const information = document.createElement('div');

            information.className = 'd-flex align-items-center gap-2';

            const icon = document.createElement('i');

            icon.className = 'icon icon-file-text';

            const title = document.createElement('span');

            title.textContent = formatLabel(
                documentItem.document_type
            );

            information.append(icon, title);

            const button = document.createElement('button');

            button.type = 'button';

            button.className = 'management-secondary-btn';

            button.textContent = 'Download';

            button.addEventListener('click', () => {

                downloadDocument(
                    verificationId,
                    documentItem.id,
                    button
                );

            });

            row.append(information, button);

            container.appendChild(row);

        });

    }


    async function downloadDocument(
        verificationId,
        documentId,
        button
    ) {

        button.disabled = true;

        try {

            const response = await window.axios.get(

                `${api}/${verificationId}/documents/${documentId}`,

                {
                    responseType: 'blob',
                }

            );

            const disposition =
                response.headers['content-disposition'] ?? '';

            const match = disposition.match(
                /filename="?([^";]+)"?/i
            );

            const filename = match
                ? match[1]
                : `verification-document-${documentId}`;

            const url = URL.createObjectURL(response.data);

            const link = document.createElement('a');

            link.href = url;

            link.download = filename;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1000);

        } catch (error) {

            let message = 'Unable to download the document.';

            if (error.response?.data instanceof Blob) {

                try {

                    const data = JSON.parse(
                        await error.response.data.text()
                    );

                    message = data.message ?? message;

                } catch {

                    // Keep fallback message.

                }

            }

            showError(message, modalElement);

        } finally {

            button.disabled = false;

        }

    }


    // ==================================================
    // APPROVE
    // ==================================================

    approveButton.addEventListener('click', async () => {

        if (!selectedVerification || processing) return;

        const verification = selectedVerification;

        processing = true;

        setProcessing(true);

        try {

            const confirmation = await Swal.fire({

                target: modalElement,

                title: 'Approve Verification?',

                text: 'Confirm that you have reviewed the supporting documents.',

                icon: 'question',

                showCancelButton: true,

                confirmButtonText: 'Yes, Approve',

                cancelButtonText: 'Cancel',

                confirmButtonColor: '#197653',

                reverseButtons: true,

                focusCancel: true,

            });

            if (!confirmation.isConfirmed) return;

            const response = await window.axios.patch(
                `${api}/${verification.id}/approve`
            );

            modal.hide();

            selectedVerification = null;

            await loadVerifications(currentPage);

            await showSuccess(response.data.message);

        } catch (error) {

            showError(getError(error), modalElement);

        } finally {

            processing = false;

            setProcessing(false);

        }

    });


    // ==================================================
    // REJECT
    // ==================================================

    rejectButton.addEventListener('click', async () => {

        if (!selectedVerification || processing) return;

        const verification = selectedVerification;

        processing = true;

        setProcessing(true);

        try {

            const confirmation = await Swal.fire({

                target: modalElement,

                title: 'Reject Verification?',

                input: 'textarea',

                inputLabel: 'Rejection Reason',

                inputPlaceholder: 'Enter the reason for rejection...',

                inputAttributes: {
                    maxlength: '5000',
                },

                icon: 'warning',

                showCancelButton: true,

                confirmButtonText: 'Yes, Reject',

                cancelButtonText: 'Cancel',

                confirmButtonColor: '#dc3545',

                reverseButtons: true,

                inputValidator: value => {

                    if (!value || value.trim().length < 5) {

                        return 'Please enter a reason of at least 5 characters.';

                    }

                },

            });

            if (!confirmation.isConfirmed) return;

            const response = await window.axios.patch(

                `${api}/${verification.id}/reject`,

                {
                    rejection_reason: confirmation.value.trim(),
                }

            );

            modal.hide();

            selectedVerification = null;

            await loadVerifications(currentPage);

            await showSuccess(response.data.message);

        } catch (error) {

            showError(getError(error), modalElement);

        } finally {

            processing = false;

            setProcessing(false);

        }

    });


    // ==================================================
    // PROCESSING STATE
    // ==================================================

    function setProcessing(state) {

        approveButton.disabled =
            state || !selectedVerification?.documents?.length;

        rejectButton.disabled = state;

    }


    // ==================================================
    // SEARCH AND FILTERS
    // ==================================================

    $('verificationSearch').addEventListener('input', () => {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {

            loadVerifications(1);

        }, 350);

    });


    [
        'verificationType',
        'verificationStatus',
    ].forEach(id => {

        $(id).addEventListener('change', () => {

            clearTimeout(searchTimer);

            loadVerifications(1);

        });

    });


    $('verificationReset').addEventListener('click', () => {

        clearTimeout(searchTimer);

        $('verificationSearch').value = '';

        $('verificationType').value = '';

        $('verificationStatus').value = '';

        loadVerifications(1);

    });


    // ==================================================
    // PAGINATION EVENTS
    // ==================================================

    $('verificationPrevious').addEventListener('click', () => {

        if (currentPage > 1) {

            loadVerifications(currentPage - 1);

        }

    });


    $('verificationNext').addEventListener('click', () => {

        if (currentPage < lastPage) {

            loadVerifications(currentPage + 1);

        }

    });


    // ==================================================
    // HELPERS
    // ==================================================

    function appendCell(row, value) {

        const cell = document.createElement('td');

        cell.textContent = value ?? '—';

        row.appendChild(cell);

    }


    function appendBadge(row, value) {

        const cell = document.createElement('td');

        const badge = document.createElement('span');

        const colors = {

            pending: 'warning',

            approved: 'success',

            rejected: 'danger',

            cancelled: 'neutral',

        };

        badge.className =
            `management-badge ${colors[value] ?? 'neutral'}`;

        badge.textContent = formatLabel(value);

        cell.appendChild(badge);

        row.appendChild(cell);

    }


    function tableMessage(message) {

        tbody.replaceChildren();

        const row = document.createElement('tr');

        const cell = document.createElement('td');

        cell.colSpan = 8;

        cell.className = 'text-center py-4 text-muted';

        cell.textContent = message;

        row.appendChild(cell);

        tbody.appendChild(row);

    }


    function fullName(user) {

        if (!user) return '—';

        return `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim()
            || '—';

    }


    function formatLabel(value) {

        if (!value) return '—';

        return String(value)
            .replaceAll('_', ' ')
            .replace(/\b\w/g, char => char.toUpperCase());

    }


    function formatDate(value) {

        if (!value) return '—';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return '—';

        return date.toLocaleString('en-GB', {

            timeZone: 'Asia/Amman',

        });

    }


    function getError(error) {

        const data = error.response?.data;

        if (data?.errors) {

            return Object.values(data.errors)
                .flat()
                .join(' ');

        }

        return data?.message
            ?? 'Something went wrong. Please try again.';

    }


    function showSuccess(message) {

        return Swal.fire({

            icon: 'success',

            title: 'Success',

            text: message,

            confirmButtonColor: '#197653',

        });

    }


    function showError(message, target = document.body) {

        return Swal.fire({

            target,

            icon: 'error',

            title: 'Error',

            text: message,

            confirmButtonColor: '#197653',

        });

    }


    // ==================================================
    // INITIAL LOAD
    // ==================================================

    loadVerifications();

});
