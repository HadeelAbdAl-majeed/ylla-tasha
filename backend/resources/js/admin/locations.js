import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';

document.addEventListener('DOMContentLoaded', () => {

    if (!document.getElementById('locationsManagement')) return;

    const $ = id => document.getElementById(id);

    const api = '/api/admin/locations';

    const modal = Modal.getOrCreateInstance(
        $('locationModal')
    );

    const detailsModal = Modal.getOrCreateInstance(
        $('locationDetailsModal')
    );

    const tbody = $('locationsBody');

    let currentPage = 1;
    let lastPage = 1;
    let parents = [];
    let searchTimer;
    let requestNumber = 0;

    const allowedParents = {
        country: [],
        governorate: ['country'],
        city: ['governorate'],
        district: ['governorate', 'city'],
        area: ['governorate', 'city', 'district'],
    };

    /* Load Locations */

    async function loadLocations(page = 1) {

        const requestId = ++requestNumber;

        $('locationPrevious').disabled = true;
        $('locationNext').disabled = true;

        tableMessage('Loading locations...');

        try {

            const response = await window.axios.get(api, {
                params: {
                    page,
                    search: $('locationSearch').value,
                    type: $('locationType').value,
                },
            });

            if (requestId !== requestNumber) return;

            const result = response.data;
            const pagination = result.data;

            parents = result.parents;

            if (!pagination.data.length && page > 1) {
                return loadLocations(
                    Math.max(1, pagination.last_page)
                );
            }

            renderLocations(pagination.data);

            $('locationTotal').textContent =
                result.statistics.total;

            $('locationGovernorates').textContent =
                result.statistics.governorates;

            $('locationCities').textContent =
                result.statistics.cities;

            $('locationAreas').textContent =
                result.statistics.areas;

            currentPage = pagination.current_page;
            lastPage = pagination.last_page;

            $('locationPage').textContent = currentPage;

            $('locationPaginationInfo').textContent =
                `Showing ${pagination.from ?? 0} to ${pagination.to ?? 0} of ${pagination.total} locations`;

            $('locationPrevious').disabled =
                currentPage <= 1;

            $('locationNext').disabled =
                currentPage >= lastPage;

        } catch (error) {

            if (requestId !== requestNumber) return;

            tableMessage('Unable to load locations.');

            showError(error);

        }
    }

    /* Render Table */

    function renderLocations(locations) {

        tbody.replaceChildren();

        if (!locations.length) {
            tableMessage('No locations found.');
            return;
        }

        locations.forEach(location => {

            const row = document.createElement('tr');

            appendCell(row, `#${location.id}`);

            const nameCell = document.createElement('td');

            const wrapper = document.createElement('div');
            wrapper.className = 'management-user';

            const avatar = document.createElement('span');
            avatar.className = 'management-avatar';

            const icon = document.createElement('i');
            icon.className = 'icon icon-map-pin';
            icon.setAttribute('aria-hidden', 'true');

            avatar.append(icon);

            const name = document.createElement('strong');
            name.textContent = location.name_en;

            wrapper.append(avatar, name);
            nameCell.append(wrapper);
            row.append(nameCell);

            appendCell(row, location.name_ar);

            const typeCell = document.createElement('td');

            const badge = document.createElement('span');

            const colors = {
                country: 'success',
                governorate: 'warning',
                city: 'success',
                district: 'neutral',
                area: 'neutral',
            };

            badge.className =
                `management-badge ${colors[location.type] ?? 'neutral'}`;

            badge.textContent = formatLabel(location.type);

            typeCell.append(badge);
            row.append(typeCell);

            appendCell(
                row,
                location.parent?.name_en ?? 'None'
            );

            const coordinates =
                location.latitude !== null &&
                location.longitude !== null

                    ? `${Number(location.latitude).toFixed(4)}, ${Number(location.longitude).toFixed(4)}`

                    : 'Not Set';

            appendCell(row, coordinates);

            const actionsCell = document.createElement('td');

            const actions = document.createElement('div');

            actions.className = 'management-actions';

            actions.append(

                actionButton(
                    'eye',
                    'View Location',
                    () => viewLocation(location.id)
                ),

                actionButton(
                    'pencil',
                    'Edit Location',
                    () => editLocation(location.id)
                ),

                actionButton(
                    'trash-2',
                    'Delete Location',
                    () => deleteLocation(location),
                    true
                )

            );

            actionsCell.append(actions);
            row.append(actionsCell);

            tbody.append(row);

        });

    }

    /* Parent Locations */

    function populateParents(selectedId = '') {

        const type = $('locationFormType').value;

        const currentId = Number($('locationId').value);

        const select = $('locationParent');

        select.replaceChildren(
            new Option(
                type === 'country'
                    ? 'None - Country'
                    : 'Select Parent Location',
                ''
            )
        );

        parents
            .filter(parent =>
                parent.id !== currentId &&
                allowedParents[type]?.includes(parent.type)
            )
            .forEach(parent => {

                select.add(
                    new Option(
                        `${parent.name_en} (${formatLabel(parent.type)})`,
                        parent.id
                    )
                );

            });

        select.disabled = type === 'country';

        select.required = type !== 'country';

        select.value = selectedId ?? '';

    }

    $('locationFormType').addEventListener('change', () => {

        populateParents();

    });

    /* Create Location */

    $('addLocation').addEventListener('click', () => {

        $('locationForm').reset();

        $('locationId').value = '';

        $('locationFormType').value = 'city';

        $('locationModalTitle').textContent =
            'Add Location';

        $('saveLocation').textContent =
            'Save Location';

        populateParents();

        clearError();

        modal.show();

    });

    /* Edit Location */

    async function editLocation(id) {

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            const location = response.data.data;

            $('locationForm').reset();

            $('locationId').value = location.id;

            $('locationNameEn').value =
                location.name_en;

            $('locationNameAr').value =
                location.name_ar ?? '';

            $('locationFormType').value =
                location.type;

            $('locationLatitude').value =
                location.latitude ?? '';

            $('locationLongitude').value =
                location.longitude ?? '';

            populateParents(location.parent_id);

            $('locationModalTitle').textContent =
                'Edit Location';

            $('saveLocation').textContent =
                'Save Changes';

            clearError();

            modal.show();

        } catch (error) {

            showError(error);

        }
    }

    /* Save Location */

    $('locationForm').addEventListener('submit', async event => {

        event.preventDefault();

        const id = $('locationId').value;

        const button = $('saveLocation');

        if (button.disabled) return;

        const payload = Object.fromEntries(
            new FormData(event.target).entries()
        );

        payload.parent_id =
            payload.parent_id
                ? Number(payload.parent_id)
                : null;

        payload.latitude =
            payload.latitude === ''
                ? null
                : Number(payload.latitude);

        payload.longitude =
            payload.longitude === ''
                ? null
                : Number(payload.longitude);

        clearError();

        button.disabled = true;

        try {

            /* Confirmation Before Update */

            if (id) {

                const result = await Swal.fire({

                    title: 'Save Changes?',

                    text: `Are you sure you want to update ${payload.name_en}?`,

                    icon: 'warning',

                    showCancelButton: true,

                    confirmButtonText: 'Yes, Update',

                    cancelButtonText: 'Cancel',

                    confirmButtonColor: '#197653',

                    cancelButtonColor: '#718078',

                    reverseButtons: true,

                    focusCancel: true,

                    returnFocus: false,

                    target: $('locationModal'),

                });

                if (!result.isConfirmed) return;

            }

            button.textContent = 'Saving...';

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

            await loadLocations(id ? currentPage : 1);

            showSuccess(
                id ? 'Location Updated' : 'Location Created',
                response.data.message
            );

        } catch (error) {

            $('locationError').textContent =
                getError(error);

            $('locationError').classList.remove('d-none');

            $('locationError').scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
            });

        } finally {

            button.disabled = false;

            button.textContent = id
                ? 'Save Changes'
                : 'Save Location';

        }

    });

    /* View Location */

    async function viewLocation(id) {

        try {

            const response = await window.axios.get(
                `${api}/${id}`
            );

            const location = response.data.data;

            const body = $('locationDetailsBody');

            body.replaceChildren();

            const details = {

                'ID': location.id,

                'English Name': location.name_en,

                'Arabic Name': location.name_ar,

                'Type': formatLabel(location.type),

                'Parent Location':
                    location.parent?.name_en ?? 'None',

                'Child Locations':
                    location.children_count,

                'Latitude': location.latitude,

                'Longitude': location.longitude,

            };

            Object.entries(details).forEach(([label, value]) => {

                const row = document.createElement('div');

                row.className = 'management-detail-row';

                const key = document.createElement('span');

                key.textContent = label;

                const content = document.createElement('strong');

                content.textContent = value ?? 'Not Set';

                row.append(key, content);

                body.append(row);

            });

            detailsModal.show();

        } catch (error) {

            showError(error);

        }
    }

    /* Delete Location */

    async function deleteLocation(location) {

        const result = await Swal.fire({

            title: 'Delete Location?',

            text: `Are you sure you want to delete ${location.name_en}?`,

            icon: 'warning',

            showCancelButton: true,

            confirmButtonText: 'Yes, Delete',

            cancelButtonText: 'Cancel',

            confirmButtonColor: '#B33A3A',

            cancelButtonColor: '#718078',

            reverseButtons: true,

            focusCancel: true,

        });

        if (!result.isConfirmed) return;

        try {

            const response = await window.axios.delete(
                `${api}/${location.id}`
            );

            await loadLocations(currentPage);

            showSuccess(
                'Location Deleted',
                response.data.message
            );

        } catch (error) {

            showError(error);

        }
    }

    /* Search & Filter */

    $('locationSearch').addEventListener('input', () => {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(
            () => loadLocations(1),
            350
        );

    });

    $('locationType').addEventListener('change', () => {

        loadLocations(1);

    });

    $('locationReset').addEventListener('click', () => {

        clearTimeout(searchTimer);

        $('locationSearch').value = '';

        $('locationType').value = '';

        loadLocations(1);

    });

    /* Pagination */

    $('locationPrevious').addEventListener('click', () => {

        if (currentPage > 1) {
            loadLocations(currentPage - 1);
        }

    });

    $('locationNext').addEventListener('click', () => {

        if (currentPage < lastPage) {
            loadLocations(currentPage + 1);
        }

    });

    /* Helper Functions */

    function appendCell(row, value) {

        const cell = document.createElement('td');

        cell.textContent = value ?? '-';

        row.append(cell);

    }

    function actionButton(icon, label, handler, danger = false) {

        const button = document.createElement('button');

        button.type = 'button';

        button.className =
            `management-action ${danger ? 'delete' : ''}`;

        button.title = label;

        button.setAttribute('aria-label', label);

        const element = document.createElement('i');

        element.className = `icon icon-${icon}`;

        element.setAttribute('aria-hidden', 'true');

        button.append(element);

        button.addEventListener('click', handler);

        return button;

    }

    function tableMessage(message) {

        const row = document.createElement('tr');

        const cell = document.createElement('td');

        cell.colSpan = 7;

        cell.className = 'text-center text-muted py-5';

        cell.textContent = message;

        row.append(cell);

        tbody.replaceChildren(row);

    }

    function formatLabel(value) {

        return String(value ?? '-')
            .replaceAll('_', ' ')
            .replace(/\b\w/g, char => char.toUpperCase());

    }

    function clearError() {

        $('locationError').textContent = '';

        $('locationError').classList.add('d-none');

    }

    function getError(error) {

        const response = error.response?.data;

        if (response?.errors) {

            return Object.values(response.errors)
                .flat()
                .join(' ');

        }

        return response?.message ??
            'Something went wrong. Please try again.';

    }

    function showSuccess(title, message) {

        Swal.fire({

            icon: 'success',

            title,

            text: message,

            confirmButtonColor: '#197653',

            timer: 2000,

            showConfirmButton: false,

        });

    }

    function showError(error) {

        Swal.fire({

            icon: 'error',

            title: 'Operation Failed',

            text: getError(error),

            confirmButtonColor: '#197653',

        });

    }

    loadLocations();

});