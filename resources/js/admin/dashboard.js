import Chart from 'chart.js/auto';

document.addEventListener('DOMContentLoaded', () => {

    const dashboard = document.getElementById('adminDashboard');

    if (!dashboard) return;

    const statusConfig = {
        pending_payment: {
            label: 'Pending Payment',
            color: '#D9A441',
            badge: 'text-bg-warning',
        },

        confirmed: {
            label: 'Confirmed',
            color: '#197653',
            badge: 'text-bg-success',
        },

        completed: {
            label: 'Completed',
            color: '#0B392D',
            badge: 'text-bg-primary',
        },

        cancelled: {
            label: 'Cancelled',
            color: '#DC6262',
            badge: 'text-bg-danger',
        },

        expired: {
            label: 'Expired',
            color: '#ADB5BD',
            badge: 'text-bg-secondary',
        },

        no_show: {
            label: 'No Show',
            color: '#64776D',
            badge: 'text-bg-dark',
        },
    };

    let activityChart = null;
    let statusChart = null;

    const numberFormatter = new Intl.NumberFormat('en-US');

    /* ========================================
       LOAD DASHBOARD DATA
    ======================================== */

    async function loadDashboard() {

        const loading =
            document.getElementById('dashboardLoading');

        const errorBox =
            document.getElementById('dashboardError');

        errorBox.classList.add('d-none');

        try {

            const response = await window.axios.get(
                '/api/admin/dashboard'
            );

            const data = response.data.data;

            renderStatistics(data.statistics);

            renderBookingActivity(data.booking_activity);

            renderBookingStatus(data.booking_status);

            renderRecentBookings(data.recent_bookings);

        } catch (error) {

            console.error('Dashboard API Error:', error);

            errorBox.textContent =
                'Unable to load dashboard data. Please try again.';

            errorBox.classList.remove('d-none');

            renderTableMessage('Unable to load bookings.');

        } finally {

            loading.classList.add('d-none');

        }

    }

    /* ========================================
       STATISTICS
    ======================================== */

    function renderStatistics(statistics) {

        document.getElementById('totalUsers').textContent =
            numberFormatter.format(statistics.total_users);

        document.getElementById('totalBusinesses').textContent =
            numberFormatter.format(statistics.total_businesses);

        document.getElementById('totalServices').textContent =
            numberFormatter.format(statistics.total_services);

        document.getElementById('totalBookings').textContent =
            numberFormatter.format(statistics.total_bookings);

    }

    /* ========================================
       BOOKING ACTIVITY CHART
    ======================================== */

    function renderBookingActivity(activity) {

        const canvas =
            document.getElementById('bookingActivityChart');

        const context = canvas.getContext('2d');

        if (activityChart) {
            activityChart.destroy();
        }

        activityChart = new Chart(canvas, {

            type: 'line',

            data: {

                labels: activity.map(item => item.label),

                datasets: [{

                    label: 'Bookings',

                    data: activity.map(
                        item => Number(item.total)
                    ),

                    borderColor: '#197653',

                    backgroundColor: chartContext => {

                        const area =
                            chartContext.chart.chartArea;

                        if (!area) {
                            return 'rgba(25, 118, 83, 0.12)';
                        }

                        const gradient =
                            context.createLinearGradient(
                                0,
                                area.top,
                                0,
                                area.bottom
                            );

                        gradient.addColorStop(
                            0,
                            'rgba(25, 118, 83, 0.25)'
                        );

                        gradient.addColorStop(
                            1,
                            'rgba(25, 118, 83, 0.01)'
                        );

                        return gradient;

                    },

                    fill: true,
                    tension: 0.35,

                    borderWidth: 2.5,

                    pointRadius: 0,
                    pointHoverRadius: 5,

                    pointBackgroundColor: '#197653',
                    pointBorderColor: '#FFFFFF',
                    pointBorderWidth: 2,

                }],

            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                interaction: {
                    mode: 'index',
                    intersect: false,
                },

                plugins: {

                    legend: {
                        display: false,
                    },

                    tooltip: {
                        backgroundColor: '#0B392D',
                        titleColor: '#FFFFFF',
                        bodyColor: '#FFFFFF',
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false,
                    },

                },

                scales: {

                    x: {

                        grid: {
                            display: false,
                        },

                        border: {
                            display: false,
                        },

                        ticks: {
                            color: '#718078',
                            maxTicksLimit: 7,
                            maxRotation: 0,

                            font: {
                                size: 10,
                            },
                        },

                    },

                    y: {

                        beginAtZero: true,

                        border: {
                            display: false,
                        },

                        grid: {
                            color: '#E8EEE9',
                        },

                        ticks: {

                            color: '#718078',
                            precision: 0,

                            font: {
                                size: 10,
                            },

                        },

                    },

                },

            },

        });

    }

    /* ========================================
       BOOKING STATUS CHART
    ======================================== */

    function renderBookingStatus(statuses) {

        const canvas =
            document.getElementById('bookingStatusChart');

        const legend =
            document.getElementById('bookingStatusLegend');

        const totalElement =
            document.getElementById('bookingStatusTotal');

        const entries = Object.entries(statuses).map(
            ([status, count]) => {

                const config = statusConfig[status] ?? {
                    label: formatStatus(status),
                    color: '#ADB5BD',
                };

                return {
                    status,
                    count: Number(count),
                    ...config,
                };

            }
        );

        const total = entries.reduce(
            (sum, item) => sum + item.count,
            0
        );

        totalElement.textContent =
            numberFormatter.format(total);

        if (statusChart) {
            statusChart.destroy();
        }

        statusChart = new Chart(canvas, {

            type: 'doughnut',

            data: {

                labels: total > 0
                    ? entries.map(item => item.label)
                    : ['No Bookings'],

                datasets: [{

                    data: total > 0
                        ? entries.map(item => item.count)
                        : [1],

                    backgroundColor: total > 0
                        ? entries.map(item => item.color)
                        : ['#E8EEE9'],

                    borderColor: '#FFFFFF',
                    borderWidth: 3,

                    hoverOffset: total > 0 ? 4 : 0,

                }],

            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                cutout: '76%',

                plugins: {

                    legend: {
                        display: false,
                    },

                    tooltip: {

                        enabled: total > 0,

                        backgroundColor: '#0B392D',
                        padding: 10,

                        callbacks: {

                            label(context) {

                                const count =
                                    Number(context.raw);

                                const percentage =
                                    total > 0
                                        ? (count / total) * 100
                                        : 0;

                                return `${context.label}: ${count} (${percentage.toFixed(1)}%)`;

                            },

                        },

                    },

                },

            },

        });

        /* Custom Legend */

        legend.replaceChildren();

        entries.forEach(item => {

            const percentage = total > 0
                ? (item.count / total) * 100
                : 0;

            const legendItem =
                document.createElement('div');

            legendItem.className =
                'status-legend-item';

            const dot =
                document.createElement('span');

            dot.className =
                'status-legend-dot';

            dot.style.backgroundColor =
                item.color;

            const label =
                document.createElement('span');

            label.className =
                'status-legend-label';

            label.textContent =
                item.label;

            const value =
                document.createElement('span');

            value.className =
                'status-legend-value';

            value.textContent =
                `${item.count} (${percentage.toFixed(1)}%)`;

            legendItem.append(dot, label, value);

            legend.appendChild(legendItem);

        });

    }

    /* ========================================
       RECENT BOOKINGS
    ======================================== */

    function renderRecentBookings(bookings) {

        const tableBody =
            document.getElementById('recentBookingsBody');

        tableBody.replaceChildren();

        if (bookings.length === 0) {

            renderTableMessage('No bookings found.');

            return;

        }

        bookings.forEach(booking => {

            const row = document.createElement('tr');

            appendCell(
                row,
                booking.booking_number
            );

            appendCustomerCell(
                row,
                booking.customer
            );

            appendCell(
                row,
                booking.business
            );

            appendCell(
                row,
                booking.service
            );

            const amount = Number(booking.amount);

            appendCell(
                row,
                booking.amount != null && Number.isFinite(amount)
                    ? `${amount.toFixed(3)} ${booking.currency ?? ''}`
                    : '\u2014'
            );

            appendStatusCell(
                row,
                booking.status
            );

            appendCell(
                row,
                booking.date
            );

            tableBody.appendChild(row);

        });

    }

    /* ========================================
       CUSTOMER CELL
    ======================================== */

    function appendCustomerCell(row, customer) {

        const cell =
            document.createElement('td');

        const wrapper =
            document.createElement('div');

        wrapper.className = 'booking-customer';

        const avatar =
            document.createElement('span');

        avatar.className =
            'booking-customer-avatar';

        avatar.setAttribute('aria-hidden', 'true');

        avatar.textContent =
            getInitials(customer);

        const name =
            document.createElement('span');

        name.className =
            'booking-customer-name';

        name.textContent =
            customer || 'Unknown Customer';

        wrapper.append(avatar, name);

        cell.appendChild(wrapper);

        row.appendChild(cell);

    }

    /* ========================================
       STATUS CELL
    ======================================== */

    function appendStatusCell(row, status) {

        const cell =
            document.createElement('td');

        const badge =
            document.createElement('span');

        const config = statusConfig[status] ?? {
            label: formatStatus(status),
            badge: 'text-bg-secondary',
        };

        badge.className =
            `badge ${config.badge}`;

        badge.textContent =
            config.label;

        cell.appendChild(badge);

        row.appendChild(cell);

    }

    /* ========================================
       HELPER FUNCTIONS
    ======================================== */

    function appendCell(row, value) {

        const cell =
            document.createElement('td');

        cell.textContent =
            value ?? '\u2014';

        row.appendChild(cell);

    }

    function renderTableMessage(message) {

        const tableBody =
            document.getElementById('recentBookingsBody');

        const row =
            document.createElement('tr');

        const cell =
            document.createElement('td');

        cell.colSpan = 7;

        cell.className =
            'text-center text-muted py-4';

        cell.textContent = message;

        row.appendChild(cell);

        tableBody.replaceChildren(row);

    }

    function getInitials(name) {

        if (!name || !name.trim()) return '?';

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => Array.from(part)[0])
            .join('')
            .toUpperCase();

    }

    function formatStatus(status) {

        return String(status ?? 'unknown')
            .replaceAll('_', ' ')
            .replace(
                /\b\w/g,
                letter => letter.toUpperCase()
            );

    }

    loadDashboard();

});