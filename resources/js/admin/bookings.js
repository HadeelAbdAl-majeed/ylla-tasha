import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';

const root = document.getElementById('bookingsManagement');

if (root) {

    const api = '/api/admin/bookings';
    const $ = id => document.getElementById(id);

    const body = $('bookingsBody');
    const detailsBody = $('bookingDetailsBody');

    const detailsModal = new Modal(
        $('bookingDetailsModal')
    );

    let currentPage = 1;
    let lastPage = 1;
    let searchTimer;
    let listRequestId = 0;
    let detailsRequestId = 0;

    // ==========================================
    // HELPERS
    // ==========================================

    function createElement(tag, className = '', value = '') {

        const element = document.createElement(tag);

        element.className = className;
        element.textContent = value ?? '—';

        return element;
    }

    function formatLabel(value) {

        if (!value) return '—';

        return String(value)
            .replaceAll('_', ' ')
            .replace(/\b\w/g, char => char.toUpperCase());
    }

    function formatMoney(value, currency = 'JOD') {

        if (value === null || value === undefined) {
            return '—';
        }

        const amount = Number(value);

        if (!Number.isFinite(amount)) return '—';

        return `${amount.toLocaleString('en-US', {
            minimumFractionDigits: 3,
            maximumFractionDigits: 3
        })} ${currency}`;
    }

    function formatDate(value) {

        if (!value) return '—';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return '—';

        return date.toLocaleString('en-GB', {
            timeZone: 'Asia/Amman',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function fullName(user) {

        if (!user) return 'Unavailable Customer';

        return [
            user.first_name,
            user.last_name
        ].filter(Boolean).join(' ');
    }

    function showError(error) {

        Swal.fire({
            icon: 'error',
            title: 'Request Failed',
            text: error.response?.data?.message
                || 'Something went wrong. Please try again.'
        });
    }

    function showTableMessage(message) {

        body.replaceChildren();

        const row = document.createElement('tr');

        const cell = createElement(
            'td',
            'text-center py-4',
            message
        );

        cell.colSpan = 10;

        row.appendChild(cell);
        body.appendChild(row);
    }

    // ==========================================
    // STATUS BADGES
    // ==========================================

    function statusBadge(status) {

        const colors = {
            confirmed: 'success',
            completed: 'success',
            pending_payment: 'warning',
            cancelled: 'danger',
            expired: 'neutral',
            no_show: 'danger'
        };

        return createElement(
            'span',
            `management-badge ${colors[status] || 'neutral'}`,
            formatLabel(status)
        );
    }

    // ==========================================
    // LOAD BOOKINGS
    // ==========================================

    async function loadBookings(page = 1) {

        const requestId = ++listRequestId;

        const dateFrom = $('bookingDateFrom').value;
        const dateTo = $('bookingDateTo').value;

        if (dateFrom && dateTo && dateFrom > dateTo) {

            showTableMessage(
                'End date must be on or after the start date.'
            );

            $('bookingPaginationInfo').textContent =
                'Invalid date range';

            $('bookingPrevious').disabled = true;
            $('bookingNext').disabled = true;

            return;
        }

        showTableMessage('Loading bookings...');

        $('bookingPrevious').disabled = true;
        $('bookingNext').disabled = true;

        try {

            const response = await window.axios.get(api, {

                params: {
                    page,
                    search: $('bookingSearch').value.trim() || undefined,
                    status: $('bookingStatus').value || undefined,
                    payment_type: $('bookingPayment').value || undefined,
                    date_from: dateFrom || undefined,
                    date_to: dateTo || undefined
                }

            });

            if (requestId !== listRequestId) return;

            const result = response.data;
            const pagination = result.data;

            currentPage = pagination.current_page;
            lastPage = pagination.last_page;

            renderStatistics(result.statistics);
            renderBookings(pagination.data);
            renderPagination(pagination);

        } catch (error) {

            if (requestId !== listRequestId) return;

            showTableMessage('Unable to load bookings.');

            $('bookingPaginationInfo').textContent =
                'Unable to load';

            showError(error);
        }
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function renderStatistics(statistics) {

        $('bookingTotal').textContent =
            statistics.total;

        $('bookingConfirmed').textContent =
            statistics.confirmed;

        $('bookingCompleted').textContent =
            statistics.completed;

        $('bookingPending').textContent =
            statistics.pending_payment;
    }

    // ==========================================
    // RENDER BOOKINGS TABLE
    // ==========================================

    function renderBookings(bookings) {

        body.replaceChildren();

        if (!bookings.length) {

            showTableMessage('No bookings found.');

            return;
        }

        bookings.forEach(booking => {

            const row = document.createElement('tr');

            const slot = booking.availability_slot;
            const service = slot?.service;
            const business = service?.business;

            const numberCell = createElement(
                'td',
                'fw-semibold',
                booking.booking_number
            );

            row.appendChild(numberCell);

            // Customer

            const customerCell = document.createElement('td');

            const customerName = createElement(
                'div',
                'fw-semibold',
                fullName(booking.user)
            );

            const customerEmail = createElement(
                'small',
                'text-muted',
                booking.user?.email || '—'
            );

            customerCell.append(
                customerName,
                customerEmail
            );

            row.appendChild(customerCell);

            // Booking Information

            [
                business?.name_en || '—',
                service?.name_en || '—',
                formatDate(slot?.starts_at),
                booking.quantity,
                formatMoney(
                    booking.total_amount,
                    booking.currency
                ),
                formatLabel(booking.payment_type)

            ].forEach(value => {

                row.appendChild(
                    createElement('td', '', value)
                );
            });

            // Status

            const statusCell = document.createElement('td');

            statusCell.appendChild(
                statusBadge(booking.status)
            );

            row.appendChild(statusCell);

            // Actions

            const actionCell = document.createElement('td');

            const viewButton = createElement(
                'button',
                'management-action-btn'
            );

            viewButton.type = 'button';
            viewButton.title = 'View Booking';

            viewButton.setAttribute(
                'aria-label',
                `View booking ${booking.booking_number}`
            );

            viewButton.appendChild(
                createElement('i', 'icon icon-eye')
            );

            viewButton.addEventListener('click', () => {

                showBooking(booking.id);

            });

            actionCell.appendChild(viewButton);
            row.appendChild(actionCell);
            body.appendChild(row);
        });
    }

    // ==========================================
    // PAGINATION
    // ==========================================

    function renderPagination(data) {

        $('bookingPaginationInfo').textContent =
            `Showing ${data.from || 0}–${data.to || 0} of ${data.total} bookings`;

        $('bookingPage').textContent =
            data.current_page;

        $('bookingPrevious').disabled =
            currentPage <= 1;

        $('bookingNext').disabled =
            currentPage >= lastPage;
    }

    // ==========================================
    // SHOW BOOKING DETAILS
    // ==========================================

    async function showBooking(id) {

        const requestId = ++detailsRequestId;

        detailsBody.textContent =
            'Loading booking details...';

        detailsModal.show();

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            if (requestId !== detailsRequestId) return;

            renderBookingDetails(response.data.data);

        } catch (error) {

            if (requestId !== detailsRequestId) return;

            detailsBody.textContent =
                'Unable to load booking details.';

            showError(error);
        }
    }

    function addSection(title, fields) {

        const section = createElement(
            'section',
            'booking-details-section'
        );

        section.appendChild(
            createElement('h6', '', title)
        );

        fields.forEach(([label, value]) => {

            const row = createElement(
                'div',
                'management-detail-row'
            );

            row.appendChild(
                createElement('strong', '', label)
            );

            if (value instanceof HTMLElement) {

                row.appendChild(value);

            } else {

                row.appendChild(
                    createElement(
                        'span',
                        '',
                        value ?? '—'
                    )
                );
            }

            section.appendChild(row);
        });

        detailsBody.appendChild(section);
    }

    function renderBookingDetails(booking) {

        detailsBody.replaceChildren();

        const slot = booking.availability_slot;
        const service = slot?.service;
        const business = service?.business;

        const money = value => formatMoney(
            value,
            booking.currency
        );

        // Booking Information

        addSection('Booking Information', [

            ['Booking ID', booking.id],

            ['Booking Number', booking.booking_number],

            ['Status', statusBadge(booking.status)],

            ['Created At', formatDate(booking.created_at)],

            ['Quantity', booking.quantity],

            ['Offer', booking.offer?.title_en || 'No Offer']

        ]);

        // Customer Information

        addSection('Customer Information', [

            ['Customer', fullName(booking.user)],

            ['Email', booking.user?.email],

            ['Phone', booking.user?.phone]

        ]);

        // Service & Schedule

        addSection('Service & Schedule', [

            ['Business', business?.name_en],

            ['Service', service?.name_en],

            ['Service Type', formatLabel(service?.type)],

            ['Pricing Unit', formatLabel(service?.pricing_unit)],

            ['Starts At', formatDate(slot?.starts_at)],

            ['Ends At', formatDate(slot?.ends_at)]

        ]);

        // Financial Information

        addSection('Financial Information', [

            ['Payment Type', formatLabel(booking.payment_type)],

            ['Unit Price', money(booking.unit_price)],

            ['Subtotal', money(booking.subtotal)],

            ['Discount', money(booking.discount_amount)],

            ['Total Amount', money(booking.total_amount)],

            ['Deposit Amount', money(booking.deposit_amount)],

            [
                'Commission Rate',
                booking.commission_rate != null
                    ? `${booking.commission_rate}%`
                    : '—'
            ],

            ['Commission Amount', money(booking.commission_amount)],

            ['Currency', booking.currency]

        ]);

        // Booking Timeline

        addSection('Booking Timeline', [

            ['Expires At', formatDate(booking.expires_at)],

            ['Confirmed At', formatDate(booking.confirmed_at)],

            ['Checked In At', formatDate(booking.checked_in_at)],

            ['Completed At', formatDate(booking.completed_at)],

            ['Cancelled At', formatDate(booking.cancelled_at)],

            ['Cancellation Reason', booking.cancellation_reason]

        ]);
    }

    // ==========================================
    // SEARCH
    // ==========================================

    $('bookingSearch').addEventListener('input', () => {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {

            loadBookings(1);

        }, 350);
    });

    // ==========================================
    // FILTERS
    // ==========================================

    [
        'bookingStatus',
        'bookingPayment',
        'bookingDateFrom',
        'bookingDateTo'

    ].forEach(id => {

        $(id).addEventListener('change', () => {

            clearTimeout(searchTimer);

            loadBookings(1);
        });
    });

    // ==========================================
    // RESET FILTERS
    // ==========================================

    $('bookingReset').addEventListener('click', () => {

        clearTimeout(searchTimer);

        [
            'bookingSearch',
            'bookingStatus',
            'bookingPayment',
            'bookingDateFrom',
            'bookingDateTo'

        ].forEach(id => {

            $(id).value = '';
        });

        loadBookings(1);
    });

    // ==========================================
    // PAGINATION EVENTS
    // ==========================================

    $('bookingPrevious').addEventListener('click', () => {

        if (currentPage > 1) {

            loadBookings(currentPage - 1);
        }
    });

    $('bookingNext').addEventListener('click', () => {

        if (currentPage < lastPage) {

            loadBookings(currentPage + 1);
        }
    });

    $('bookingDetailsModal').addEventListener(
        'hidden.bs.modal',
        () => {
            detailsRequestId++;
        }
    );

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    loadBookings();
}
