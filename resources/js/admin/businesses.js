
import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';

document.addEventListener('DOMContentLoaded', () => {

    // ==================================================
    // INITIALIZATION
    // ==================================================

    const root = document.getElementById('businessesManagement');

    if (!root) return;

    const api = '/api/admin/businesses';

    const $ = (id) => document.getElementById(id);

    const modal = new Modal($('businessModal'));

    const detailsModal = new Modal($('businessDetailsModal'));

    const form = $('businessForm');

    const tbody = $('businessesBody');

    let currentPage = 1;
    let lastPage = 1;
    let searchTimer;
    let requestNumber = 0;

    let owners = [];
    let categories = [];
    let locations = [];


    // ==================================================
    // INDEX - LOAD BUSINESSES
    // ==================================================

    async function loadBusinesses(page = 1) {

        const requestId = ++requestNumber;

        $('businessPrevious').disabled = true;
        $('businessNext').disabled = true;

        tableMessage('Loading businesses...');

        try {

            const response = await window.axios.get(api, {

                params: {
                    page: page,
                    search: $('businessSearch').value.trim(),
                    type: $('businessType').value,
                    status: $('businessStatus').value,
                    verification_status: $('businessVerification').value,
                    category_id: $('businessCategoryFilter').value,
                    location_id: $('businessLocationFilter').value,
                }

            });

            if (requestId !== requestNumber) return;

            const result = response.data;

            const pagination = result.data;

            owners = result.owners ?? [];
            categories = result.categories ?? [];
            locations = result.locations ?? [];

            currentPage = pagination.current_page;
            lastPage = pagination.last_page;

            if (
                pagination.data.length === 0
                && currentPage > lastPage
            ) {
                return loadBusinesses(lastPage);
            }

            populateFilters();

            renderBusinesses(pagination.data);

            renderStatistics(result.statistics);

            renderPagination(pagination);

        } catch (error) {

            if (requestId !== requestNumber) return;

            tableMessage('Unable to load businesses.');

            showError(getError(error));

        }

    }


    // ==================================================
    // RENDER BUSINESSES TABLE
    // ==================================================

    function renderBusinesses(businesses) {

        tbody.replaceChildren();

        if (businesses.length === 0) {

            tableMessage('No businesses found.');

            return;

        }

        businesses.forEach(business => {

            const row = document.createElement('tr');

            appendCell(row, business.id);

            // Business name and slug

            const businessCell = document.createElement('td');

            const wrapper = document.createElement('div');

            wrapper.className = 'management-user';

            const avatar = document.createElement('div');

            avatar.className = 'management-avatar';

            const icon = document.createElement('i');

            icon.className = 'icon icon-building-2';

            avatar.appendChild(icon);

            const information = document.createElement('div');

            const name = document.createElement('strong');

            name.textContent = business.name_en;

            const slug = document.createElement('small');

            slug.textContent = business.slug;

            information.append(name, slug);

            wrapper.append(avatar, information);

            businessCell.appendChild(wrapper);

            row.appendChild(businessCell);

            // Owner

            const ownerName = business.owner
                ? `${business.owner.first_name} ${business.owner.last_name}`
                : '—';

            appendCell(row, ownerName);

            // Category

            appendCell(
                row,
                business.category?.name_en ?? '—'
            );

            // Location

            appendCell(
                row,
                business.location?.name_en ?? '—'
            );

            // Type

            appendCell(
                row,
                formatLabel(business.type)
            );

            // Services

            appendCell(
                row,
                business.services_count ?? 0
            );

            // Verification

            appendBadge(
                row,
                business.verification_status
            );

            // Status

            appendBadge(
                row,
                business.status
            );

            // Actions

            const actions = document.createElement('td');

            const actionsWrapper = document.createElement('div');

            actionsWrapper.className = 'd-flex gap-2';

            actionsWrapper.append(

                actionButton(
                    'eye',
                    'View Business',
                    () => viewBusiness(business.id)
                ),

                actionButton(
                    'pencil',
                    'Edit Business',
                    () => editBusiness(business.id)
                ),

                actionButton(
                    'trash-2',
                    'Delete Business',
                    () => deleteBusiness(business.id),
                    true
                )

            );

            actions.appendChild(actionsWrapper);

            row.appendChild(actions);

            tbody.appendChild(row);

        });

    }


    // ==================================================
    // STATISTICS
    // ==================================================

    function renderStatistics(statistics) {

        $('businessTotal').textContent =
            statistics.total ?? 0;

        $('businessActive').textContent =
            statistics.active ?? 0;

        $('businessVerified').textContent =
            statistics.verified ?? 0;

        $('businessPending').textContent =
            statistics.pending ?? 0;

    }


    // ==================================================
    // PAGINATION
    // ==================================================

    function renderPagination(pagination) {

        $('businessPaginationInfo').textContent =
            `Showing ${pagination.from ?? 0}–${pagination.to ?? 0} of ${pagination.total} businesses`;

        $('businessPage').textContent =
            pagination.current_page;

        $('businessPrevious').disabled =
            pagination.current_page <= 1;

        $('businessNext').disabled =
            pagination.current_page >= pagination.last_page;

    }


    // ==================================================
    // DROPDOWN OPTIONS
    // ==================================================

    function fillSelect(
        select,
        items,
        placeholder,
        labelCallback
    ) {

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
            $('businessCategoryFilter'),
            categories,
            'All Categories',
            category => category.name_en
        );

        fillSelect(
            $('businessLocationFilter'),
            locations,
            'All Locations',
            location => location.name_en
        );

    }


    function populateFormOptions() {

        fillSelect(
            $('businessOwner'),
            owners,
            'Select Owner',
            owner =>
                `${owner.first_name} ${owner.last_name} (${owner.email})`
        );

        fillSelect(
            $('businessCategory'),
            categories,
            'Select Category',
            category => category.name_en
        );

        fillSelect(
            $('businessLocation'),
            locations,
            'Select Location',
            location =>
                `${location.name_en} — ${formatLabel(location.type)}`
        );

    }


    // ==================================================
    // CREATE - OPEN ADD MODAL
    // ==================================================

    $('addBusiness').addEventListener('click', () => {

        form.reset();

        $('businessId').value = '';

        populateFormOptions();

        $('businessOwner').disabled = false;

        $('businessFormType').disabled = false;

        $('businessModalTitle').textContent =
            'Add Business';

        $('saveBusiness').textContent =
            'Save Business';

        $('businessStatusGroup').classList.add('d-none');

        $('businessFormStatus').disabled = true;

        updateOwnerRequirement();

        clearError();

        modal.show();

    });


    // ==================================================
    // OWNER REQUIREMENT
    // ==================================================

    function updateOwnerRequirement() {

        $('businessOwner').required =
            $('businessFormType').value === 'commercial';

    }

    $('businessFormType').addEventListener(
        'change',
        updateOwnerRequirement
    );


    // ==================================================
    // EDIT - LOAD BUSINESS DATA
    // ==================================================

    async function editBusiness(id) {

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            const business = response.data.data;

            form.reset();

            populateFormOptions();

            $('businessOwner').disabled = false;

            $('businessFormType').disabled = false;

            // Preserve the current owner if no longer eligible

            if (
                business.owner_id !== null
                && !owners.some(
                    owner => Number(owner.id) === Number(business.owner_id)
                )
            ) {

                const option = document.createElement('option');

                option.value = business.owner_id;

                option.textContent = business.owner
                    ? `${business.owner.first_name} ${business.owner.last_name} (Current owner)`
                    : `Owner #${business.owner_id}`;

                $('businessOwner').appendChild(option);

            }

            // Populate form fields

            $('businessId').value = business.id;

            $('businessNameEn').value =
                business.name_en ?? '';

            $('businessNameAr').value =
                business.name_ar ?? '';

            $('businessSlug').value =
                business.slug ?? '';

            $('businessFormType').value =
                business.type;

            $('businessOwner').value =
                business.owner_id ?? '';

            $('businessCategory').value =
                business.category_id ?? '';

            $('businessLocation').value =
                business.location_id ?? '';

            $('businessFormStatus').value =
                business.status;

            $('businessDescriptionEn').value =
                business.description_en ?? '';

            $('businessDescriptionAr').value =
                business.description_ar ?? '';

            $('businessPhone').value =
                business.phone ?? '';

            $('businessEmail').value =
                business.email ?? '';

            $('businessAddressEn').value =
                business.address_en ?? '';

            $('businessAddressAr').value =
                business.address_ar ?? '';

            $('businessLatitude').value =
                business.latitude ?? '';

            $('businessLongitude').value =
                business.longitude ?? '';

            // Protect ownership and business type in UI

            const ownershipLocked =
                business.verification_status !== 'not_applied'
                || Number(business.services_count) > 0
                || Number(business.reviews_count) > 0
                || Number(business.offers_count) > 0
                || Number(business.trips_count) > 0;

            $('businessOwner').disabled = ownershipLocked;

            $('businessFormType').disabled = ownershipLocked;

            $('businessStatusGroup').classList.remove('d-none');

            $('businessFormStatus').disabled = false;

            $('businessModalTitle').textContent =
                'Edit Business';

            $('saveBusiness').textContent =
                'Save Changes';

            updateOwnerRequirement();

            clearError();

            modal.show();

        } catch (error) {

            showError(getError(error));

        }

    }


    // ==================================================
    // STORE & UPDATE
    // ==================================================

    form.addEventListener('submit', async event => {

        event.preventDefault();

        const id = $('businessId').value;

        const saveButton = $('saveBusiness');

        if (saveButton.disabled) return;

        clearError();

        const formData = new FormData(form);

        const payload = Object.fromEntries(
            formData.entries()
        );

        // Disabled fields are excluded from FormData.
        // Preserve their values during update.

        payload.type = $('businessFormType').value;

        payload.owner_id = $('businessOwner').value
            ? Number($('businessOwner').value)
            : null;

        payload.category_id =
            Number($('businessCategory').value);

        payload.location_id =
            Number($('businessLocation').value);

        // Convert empty strings to null

        [
            'name_ar',
            'slug',
            'description_en',
            'description_ar',
            'phone',
            'email',
            'address_en',
            'address_ar',
            'latitude',
            'longitude',
        ].forEach(field => {

            if (payload[field] === '') {
                payload[field] = null;
            }

        });

        // Convert coordinates to numbers

        if (payload.latitude !== null) {
            payload.latitude = Number(payload.latitude);
        }

        if (payload.longitude !== null) {
            payload.longitude = Number(payload.longitude);
        }

        if (!id) {
            delete payload.status;
        }

        saveButton.disabled = true;

        try {

            if (id) {

                const confirmation = await Swal.fire({

                    target: $('businessModal'),

                    title: 'Save changes?',

                    text: 'Are you sure you want to update this business?',

                    icon: 'question',

                    showCancelButton: true,

                    confirmButtonText: 'Yes, Save Changes',

                    cancelButtonText: 'Cancel',

                    confirmButtonColor: '#197653',

                    cancelButtonColor: '#6c757d',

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

            await loadBusinesses(
                id ? currentPage : 1
            );

            await showSuccess(
                response.data.message
            );

        } catch (error) {

            const errorBox = $('businessError');

            errorBox.textContent = getError(error);

            errorBox.classList.remove('d-none');

            errorBox.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
            });

        } finally {

            saveButton.disabled = false;

            saveButton.textContent = id
                ? 'Save Changes'
                : 'Save Business';

        }

    });


    // ==================================================
    // SHOW - VIEW BUSINESS DETAILS
    // ==================================================

    async function viewBusiness(id) {

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            const business = response.data.data;

            const body = $('businessDetailsBody');

            body.replaceChildren();

            const ownerName = business.owner
                ? `${business.owner.first_name} ${business.owner.last_name}`
                : '—';

            const details = [

                ['ID', business.id],

                ['English Name', business.name_en],

                ['Arabic Name', business.name_ar],

                ['Slug', business.slug],

                ['Type', formatLabel(business.type)],

                ['Owner', ownerName],

                ['Owner Email', business.owner?.email],

                ['Owner Phone', business.owner?.phone],

                ['Category', business.category?.name_en],

                ['Location', business.location?.name_en],

                ['Status', formatLabel(business.status)],

                [
                    'Verification',
                    formatLabel(business.verification_status)
                ],

                ['Services', business.services_count],

                ['Reviews', business.reviews_count],

                ['Offers', business.offers_count],

                ['Trips', business.trips_count],

                ['Phone', business.phone],

                ['Email', business.email],

                ['English Address', business.address_en],

                ['Arabic Address', business.address_ar],

                ['Latitude', business.latitude],

                ['Longitude', business.longitude],

                ['English Description', business.description_en],

                ['Arabic Description', business.description_ar],

                ['Created At', formatDate(business.created_at)],

                ['Updated At', formatDate(business.updated_at)],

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


    // ==================================================
    // DESTROY - DELETE BUSINESS
    // ==================================================

    async function deleteBusiness(id) {

        const confirmation = await Swal.fire({

            title: 'Delete Business?',

            text: 'Are you sure you want to delete this business?',

            icon: 'warning',

            showCancelButton: true,

            confirmButtonText: 'Yes, Delete',

            cancelButtonText: 'Cancel',

            confirmButtonColor: '#dc3545',

            cancelButtonColor: '#6c757d',

            reverseButtons: true,

            focusCancel: true,

        });

        if (!confirmation.isConfirmed) return;

        try {

            const response = await window.axios.delete(
                `${api}/${id}`
            );

            await loadBusinesses(currentPage);

            await showSuccess(
                response.data.message
            );

        } catch (error) {

            showError(getError(error));

        }

    }


    // ==================================================
    // SEARCH & FILTERS
    // ==================================================

    $('businessSearch').addEventListener('input', () => {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {

            loadBusinesses(1);

        }, 350);

    });


    [
        'businessType',
        'businessStatus',
        'businessVerification',
        'businessCategoryFilter',
        'businessLocationFilter',
    ].forEach(id => {

        $(id).addEventListener('change', () => {

            clearTimeout(searchTimer);

            loadBusinesses(1);

        });

    });


    $('businessReset').addEventListener('click', () => {

        clearTimeout(searchTimer);

        [
            'businessSearch',
            'businessType',
            'businessStatus',
            'businessVerification',
            'businessCategoryFilter',
            'businessLocationFilter',
        ].forEach(id => {

            $(id).value = '';

        });

        loadBusinesses(1);

    });


    // ==================================================
    // PAGINATION EVENTS
    // ==================================================

    $('businessPrevious').addEventListener('click', () => {

        if (currentPage > 1) {

            loadBusinesses(currentPage - 1);

        }

    });


    $('businessNext').addEventListener('click', () => {

        if (currentPage < lastPage) {

            loadBusinesses(currentPage + 1);

        }

    });


    // ==================================================
    // HELPER - TABLE CELL
    // ==================================================

    function appendCell(row, value) {

        const cell = document.createElement('td');

        cell.textContent = value ?? '—';

        row.appendChild(cell);

    }


    // ==================================================
    // HELPER - STATUS BADGE
    // ==================================================

    function appendBadge(row, value) {

        const cell = document.createElement('td');

        const badge = document.createElement('span');

        let color = 'neutral';

        if (['active', 'approved'].includes(value)) {

            color = 'success';

        } else if (
            ['pending', 'suspended', 'draft'].includes(value)
        ) {

            color = 'warning';

        } else if (value === 'rejected') {

            color = 'danger';

        }

        badge.className = `management-badge ${color}`;

        badge.textContent = formatLabel(value);

        cell.appendChild(badge);

        row.appendChild(cell);

    }


    // ==================================================
    // HELPER - ACTION BUTTON
    // ==================================================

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


    // ==================================================
    // HELPER - TABLE MESSAGE
    // ==================================================

    function tableMessage(message) {

        tbody.replaceChildren();

        const row = document.createElement('tr');

        const cell = document.createElement('td');

        cell.colSpan = 10;

        cell.className = 'text-center py-4 text-muted';

        cell.textContent = message;

        row.appendChild(cell);

        tbody.appendChild(row);

    }


    // ==================================================
    // HELPER - FORMAT LABEL
    // ==================================================

    function formatLabel(value) {

        if (!value) return '—';

        return String(value)

            .replaceAll('_', ' ')

            .replace(/\b\w/g, character =>
                character.toUpperCase()
            );

    }


    // ==================================================
    // HELPER - FORMAT DATE
    // ==================================================

    function formatDate(value) {

        if (!value) return '—';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '—';
        }

        return date.toLocaleString('en-GB', {
            timeZone: 'Asia/Amman',
        });

    }


    // ==================================================
    // HELPER - VALIDATION ERRORS
    // ==================================================

    function clearError() {

        $('businessError').textContent = '';

        $('businessError').classList.add('d-none');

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


    // ==================================================
    // HELPER - SUCCESS MESSAGE
    // ==================================================

    function showSuccess(message) {

        return Swal.fire({

            icon: 'success',

            title: 'Success',

            text: message,

            confirmButtonColor: '#197653',

        });

    }


    // ==================================================
    // HELPER - ERROR MESSAGE
    // ==================================================

    function showError(message) {

        return Swal.fire({

            icon: 'error',

            title: 'Error',

            text: message,

            confirmButtonColor: '#197653',

        });

    }


    // ==================================================
    // INITIAL PAGE LOAD
    // ==================================================

    loadBusinesses();

});
