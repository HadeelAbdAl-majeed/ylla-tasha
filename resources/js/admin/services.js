import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';

document.addEventListener('DOMContentLoaded', () => {

    const root = document.getElementById('servicesManagement');

    if (!root) return;

    const api = '/api/admin/services';

    const $ = id => document.getElementById(id);

    const modal = new Modal($('serviceModal'));

    const detailsModal = new Modal($('serviceDetailsModal'));

    const form = $('serviceForm');

    const tbody = $('servicesBody');

    let currentPage = 1;
    let lastPage = 1;
    let searchTimer;
    let requestNumber = 0;

    let businesses = [];
    let categories = [];

    const filters = {
        search: 'serviceSearch',
        business_id: 'serviceBusinessFilter',
        category_id: 'serviceCategoryFilter',
        type: 'serviceTypeFilter',
        status: 'serviceStatusFilter',
        payment_type: 'servicePaymentFilter',
        is_bookable: 'serviceBookableFilter',
        min_price: 'serviceMinPrice',
        max_price: 'serviceMaxPrice',
    };


    // INDEX

    async function loadServices(page = 1) {

        const requestId = ++requestNumber;

        $('servicePrevious').disabled = true;
        $('serviceNext').disabled = true;
        $('addService').disabled = true;

        tableMessage('Loading services...');

        try {

            const params = { page };

            Object.entries(filters).forEach(([key, id]) => {

                const value = $(id).value.trim();

                if (value !== '') {
                    params[key] = value;
                }

            });

            const response = await window.axios.get(api, {
                params
            });

            if (requestId !== requestNumber) return;

            const result = response.data;

            const pagination = result.data;

            businesses = result.businesses ?? [];

            categories = result.categories ?? [];

            currentPage = pagination.current_page;

            lastPage = pagination.last_page;

            if (
                pagination.data.length === 0
                && currentPage > lastPage
            ) {
                return loadServices(lastPage);
            }

            populateFilters();

            renderServices(pagination.data);

            renderStatistics(result.statistics);

            renderPagination(pagination);

            $('addService').disabled = false;

        } catch (error) {

            if (requestId !== requestNumber) return;

            tableMessage('Unable to load services.');

            showError(getError(error));

        }

    }


    // RENDER TABLE

    function renderServices(services) {

        tbody.replaceChildren();

        if (!services.length) {

            tableMessage('No services found.');

            return;

        }

        services.forEach(service => {

            const row = document.createElement('tr');

            appendCell(row, service.id);

            const serviceCell = document.createElement('td');

            const wrapper = document.createElement('div');

            wrapper.className = 'management-user';

            const avatar = document.createElement('div');

            avatar.className = 'management-avatar';

            const icon = document.createElement('i');

            icon.className = 'icon icon-layers';

            avatar.appendChild(icon);

            const information = document.createElement('div');

            const name = document.createElement('strong');

            name.textContent = service.name_en;

            const category = document.createElement('small');

            category.textContent =
                service.category?.name_en ?? 'No category';

            information.append(name, category);

            wrapper.append(avatar, information);

            serviceCell.appendChild(wrapper);

            row.appendChild(serviceCell);

            appendCell(
                row,
                service.business?.name_en ?? '—'
            );

            appendCell(row, formatLabel(service.type));

            appendCell(
                row,
                `${formatMoney(service.price)} / ${formatLabel(service.pricing_unit)}`
            );

            appendCell(
                row,
                formatLabel(service.payment_type)
            );

            appendBadge(
                row,
                service.is_bookable ? 'Yes' : 'No',
                service.is_bookable ? 'success' : 'neutral'
            );

            appendBadge(
                row,
                formatLabel(service.status),
                service.status === 'active'
                    ? 'success'
                    : 'neutral'
            );

            const actions = document.createElement('td');

            const buttons = document.createElement('div');

            buttons.className = 'd-flex gap-2';

            buttons.append(

                actionButton(
                    'eye',
                    'View Service',
                    () => viewService(service.id)
                ),

                actionButton(
                    'pencil',
                    'Edit Service',
                    () => editService(service.id)
                ),

                actionButton(
                    'trash-2',
                    'Delete Service',
                    () => deleteService(service.id),
                    true
                )

            );

            actions.appendChild(buttons);

            row.appendChild(actions);

            tbody.appendChild(row);

        });

    }


    // STATISTICS

    function renderStatistics(statistics) {

        $('serviceTotal').textContent =
            statistics.total ?? 0;

        $('serviceActive').textContent =
            statistics.active ?? 0;

        $('serviceBookable').textContent =
            statistics.bookable ?? 0;

        $('serviceInactive').textContent =
            statistics.inactive ?? 0;

    }


    // PAGINATION

    function renderPagination(pagination) {

        $('servicePaginationInfo').textContent =
            `Showing ${pagination.from ?? 0}–${pagination.to ?? 0} of ${pagination.total} services`;

        $('servicePage').textContent =
            pagination.current_page;

        $('servicePrevious').disabled =
            pagination.current_page <= 1;

        $('serviceNext').disabled =
            pagination.current_page >= pagination.last_page;

    }


    // SELECT OPTIONS

    function fillSelect(select, items, placeholder, labelCallback) {

        const selectedValue = select.value;

        select.replaceChildren();

        const emptyOption = document.createElement('option');

        emptyOption.value = '';

        emptyOption.textContent = placeholder;

        select.appendChild(emptyOption);

        items.forEach(item => {

            const option = document.createElement('option');

            option.value = item.id;

            option.textContent = labelCallback(item);

            select.appendChild(option);

        });

        select.value = selectedValue;

        if (select.selectedIndex === -1) {
            select.value = '';
        }

    }


    function populateFilters() {

        fillSelect(
            $('serviceBusinessFilter'),
            businesses,
            'All Businesses',
            item => item.name_en
        );

        fillSelect(
            $('serviceCategoryFilter'),
            categories,
            'All Categories',
            item => item.name_en
        );

    }


    function populateFormOptions(currentCategoryId = null) {

        fillSelect(
            $('serviceBusiness'),
            businesses,
            'Select Business',
            item => `${item.name_en} (${formatLabel(item.status)})`
        );

        const availableCategories = categories.filter(category =>
            category.is_active
            || Number(category.id) === Number(currentCategoryId)
        );

        fillSelect(
            $('serviceCategory'),
            availableCategories,
            'No Category',
            item => item.name_en
        );

    }


    // PAYMENT SETTINGS

    function updatePaymentFields() {

        const paymentType = $('servicePaymentType').value;

        const isDeposit = paymentType === 'deposit';

        const isFree = paymentType === 'free_reservation';

        const price = $('servicePrice');

        const deposit = $('serviceDeposit');

        $('serviceDepositGroup').classList.toggle(
            'd-none',
            !isDeposit
        );

        deposit.required = isDeposit;

        deposit.disabled = !isDeposit;

        if (!isDeposit) {
            deposit.value = '';
        }

        price.readOnly = isFree;

        price.min = isFree ? '0' : '0.001';

        if (isFree) {
            price.value = '0';
        }

    }

    $('servicePaymentType').addEventListener(
        'change',
        updatePaymentFields
    );


    // CREATE

    $('addService').addEventListener('click', () => {

        form.reset();

        $('serviceId').value = '';

        populateFormOptions();

        $('serviceBusiness').disabled = false;

        $('serviceBusiness').value = '';

        $('serviceCategory').value = '';

        $('serviceModalTitle').textContent = 'Add Service';

        $('saveService').textContent = 'Save Service';

        updatePaymentFields();

        clearError();

        modal.show();

    });


    // EDIT

    async function editService(id) {

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            const service = response.data.data;

            form.reset();

            populateFormOptions(service.category_id);

            $('serviceBusiness').disabled = false;

            $('serviceId').value = service.id;

            $('serviceNameEn').value =
                service.name_en ?? '';

            $('serviceNameAr').value =
                service.name_ar ?? '';

            $('serviceBusiness').value =
                service.business_id;

            $('serviceCategory').value =
                service.category_id ?? '';

            $('serviceType').value =
                service.type;

            $('serviceStatus').value =
                service.status;

            $('serviceDescriptionEn').value =
                service.description_en ?? '';

            $('serviceDescriptionAr').value =
                service.description_ar ?? '';

            $('servicePrice').value =
                service.price;

            $('servicePricingUnit').value =
                service.pricing_unit;

            $('servicePaymentType').value =
                service.payment_type;

            $('serviceDeposit').value =
                service.deposit_amount ?? '';

            $('serviceDuration').value =
                service.duration_minutes ?? '';

            $('serviceCapacity').value =
                service.capacity ?? '';

            $('serviceNotice').value =
                service.minimum_notice_minutes ?? 0;

            $('serviceEnvironment').value =
                service.environment;

            $('serviceBookable').value =
                service.is_bookable ? '1' : '0';

            $('serviceBusiness').disabled =
                Boolean(response.data.ownership_locked);

            $('serviceModalTitle').textContent =
                'Edit Service';

            $('saveService').textContent =
                'Save Changes';

            updatePaymentFields();

            clearError();

            modal.show();

        } catch (error) {

            showError(getError(error));

        }

    }


    // STORE & UPDATE

    form.addEventListener('submit', async event => {

        event.preventDefault();

        const id = $('serviceId').value;

        const saveButton = $('saveService');

        if (saveButton.disabled) return;

        clearError();

        const payload = Object.fromEntries(
            new FormData(form).entries()
        );

        // Preserve disabled business field

        payload.business_id =
            Number($('serviceBusiness').value);

        payload.category_id =
            payload.category_id
                ? Number(payload.category_id)
                : null;

        payload.is_bookable =
            payload.is_bookable === '1';

        payload.minimum_notice_minutes =
            Number(payload.minimum_notice_minutes);

        [
            'name_ar',
            'description_en',
            'description_ar',
        ].forEach(field => {

            if (payload[field] === '') {
                payload[field] = null;
            }

        });

        [
            'duration_minutes',
            'capacity',
        ].forEach(field => {

            payload[field] =
                payload[field] === ''
                    ? null
                    : Number(payload[field]);

        });

        payload.deposit_amount =
            payload.payment_type === 'deposit'
                ? payload.deposit_amount
                : null;

        saveButton.disabled = true;

        try {

            if (id) {

                const confirmation = await Swal.fire({

                    target: $('serviceModal'),

                    title: 'Save changes?',

                    text: 'Are you sure you want to update this service?',

                    icon: 'question',

                    showCancelButton: true,

                    confirmButtonText: 'Yes, Save Changes',

                    cancelButtonText: 'Cancel',

                    confirmButtonColor: '#197653',

                    reverseButtons: true,

                });

                if (!confirmation.isConfirmed) return;

            }

            saveButton.textContent = 'Saving...';

            const response = id

                ? await window.axios.put(
                    `${api}/${id}`,
                    payload
                )

                : await window.axios.post(
                    api,
                    payload
                );

            modal.hide();

            await loadServices(id ? currentPage : 1);

            await showSuccess(response.data.message);

        } catch (error) {

            const errorBox = $('serviceError');

            errorBox.textContent = getError(error);

            errorBox.classList.remove('d-none');

            errorBox.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
            });

        } finally {

            saveButton.disabled = false;

            saveButton.textContent =
                id ? 'Save Changes' : 'Save Service';

        }

    });


    // SHOW DETAILS

    async function viewService(id) {

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            const service = response.data.data;

            const body = $('serviceDetailsBody');

            body.replaceChildren();

            const details = [

                ['ID', service.id],

                ['English Name', service.name_en],

                ['Arabic Name', service.name_ar],

                ['Business', service.business?.name_en],

                ['Category', service.category?.name_en],

                ['Type', formatLabel(service.type)],

                ['Price', formatMoney(service.price)],

                ['Pricing Unit', formatLabel(service.pricing_unit)],

                ['Payment Type', formatLabel(service.payment_type)],

                ['Deposit', formatMoney(service.deposit_amount)],

                ['Duration (Minutes)', service.duration_minutes],

                ['Capacity', service.capacity],

                ['Minimum Notice (Minutes)', service.minimum_notice_minutes],

                ['Environment', formatLabel(service.environment)],

                ['Bookable', service.is_bookable ? 'Yes' : 'No'],

                ['Status', formatLabel(service.status)],

                ['English Description', service.description_en],

                ['Arabic Description', service.description_ar],

                ['Created At', formatDate(service.created_at)],

                ['Updated At', formatDate(service.updated_at)],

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

                content.style.overflowWrap = 'anywhere';

                content.style.whiteSpace = 'pre-wrap';

                row.append(title, content);

                body.appendChild(row);

            });

            detailsModal.show();

        } catch (error) {

            showError(getError(error));

        }

    }


    // DESTROY

    async function deleteService(id) {

        const confirmation = await Swal.fire({

            title: 'Delete Service?',

            text: 'Are you sure you want to delete this service?',

            icon: 'warning',

            showCancelButton: true,

            confirmButtonText: 'Yes, Delete',

            cancelButtonText: 'Cancel',

            confirmButtonColor: '#dc3545',

            reverseButtons: true,

            focusCancel: true,

        });

        if (!confirmation.isConfirmed) return;

        try {

            const response = await window.axios.delete(
                `${api}/${id}`
            );

            await loadServices(currentPage);

            await showSuccess(response.data.message);

        } catch (error) {

            showError(getError(error));

        }

    }


    // SEARCH & FILTERS

    Object.entries(filters).forEach(([key, id]) => {

        const element = $(id);

        const delayed = [
            'search',
            'min_price',
            'max_price',
        ].includes(key);

        element.addEventListener(
            delayed ? 'input' : 'change',
            () => {

                clearTimeout(searchTimer);

                if (delayed) {

                    searchTimer = setTimeout(() => {

                        loadServices(1);

                    }, 350);

                } else {

                    loadServices(1);

                }

            }
        );

    });


    $('serviceReset').addEventListener('click', () => {

        clearTimeout(searchTimer);

        Object.values(filters).forEach(id => {

            $(id).value = '';

        });

        loadServices(1);

    });


    // PAGINATION EVENTS

    $('servicePrevious').addEventListener('click', () => {

        if (currentPage > 1) {

            loadServices(currentPage - 1);

        }

    });

    $('serviceNext').addEventListener('click', () => {

        if (currentPage < lastPage) {

            loadServices(currentPage + 1);

        }

    });


    // HELPERS

    function appendCell(row, value) {

        const cell = document.createElement('td');

        cell.textContent = value ?? '—';

        row.appendChild(cell);

    }


    function appendBadge(row, value, color) {

        const cell = document.createElement('td');

        const badge = document.createElement('span');

        badge.className = `management-badge ${color}`;

        badge.textContent = value;

        cell.appendChild(badge);

        row.appendChild(cell);

    }


    function actionButton(
        iconName,
        title,
        callback,
        danger = false
    ) {

        const button = document.createElement('button');

        button.type = 'button';

        button.className =
            `management-action-btn ${danger ? 'danger' : ''}`;

        button.title = title;

        button.setAttribute('aria-label', title);

        const icon = document.createElement('i');

        icon.className = `icon icon-${iconName}`;

        button.appendChild(icon);

        button.addEventListener('click', callback);

        return button;

    }


    function tableMessage(message) {

        tbody.replaceChildren();

        const row = document.createElement('tr');

        const cell = document.createElement('td');

        cell.colSpan = 9;

        cell.className = 'text-center py-4 text-muted';

        cell.textContent = message;

        row.appendChild(cell);

        tbody.appendChild(row);

    }


    function formatLabel(value) {

        if (!value) return '—';

        return String(value)
            .replaceAll('_', ' ')
            .replace(/\b\w/g, char => char.toUpperCase());

    }


    function formatMoney(value) {

        if (
            value === null
            || value === undefined
            || value === ''
        ) {
            return '—';
        }

        return `${Number(value).toFixed(3)} JOD`;

    }


    function formatDate(value) {

        if (!value) return '—';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return '—';

        return date.toLocaleString('en-GB', {
            timeZone: 'Asia/Amman',
        });

    }


    function clearError() {

        $('serviceError').textContent = '';

        $('serviceError').classList.add('d-none');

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


    function showError(message) {

        return Swal.fire({

            icon: 'error',

            title: 'Error',

            text: message,

            confirmButtonColor: '#197653',

        });

    }


    // INITIAL LOAD

    loadServices();

});
