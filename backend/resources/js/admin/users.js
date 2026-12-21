import { Modal } from "bootstrap";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

document.addEventListener("DOMContentLoaded", () => {
    const root = document.getElementById("usersManagement");

    if (!root) return;

    const api = "/api/admin/users";

    const $ = (id) => document.getElementById(id);

    const userModal = Modal.getOrCreateInstance($("userModal"));

    const detailsModal = Modal.getOrCreateInstance($("userDetailsModal"));

    let currentPage = 1;
    let lastPage = 1;
    let searchTimer;
    let requestNumber = 0;

    const tableBody = $("usersTableBody");

    /* =========================
       Read Users
    ========================= */

    async function loadUsers(page = 1) {
        const requestId = ++requestNumber;

        currentPage = page;

        $("usersPrevious").disabled = true;
        $("usersNext").disabled = true;

        tableMessage("Loading users...");

        try {
            const response = await window.axios.get(api, {
                params: {
                    page,
                    search: $("usersSearch").value,
                    role: $("roleFilter").value,
                    status: $("statusFilter").value,
                    owner_status: $("ownerFilter").value,
                },
            });

            if (requestId !== requestNumber) return;

            const result = response.data;

            const pagination = result.data;

            if (pagination.data.length === 0 && page > 1) {
                return loadUsers(Math.max(1, pagination.last_page));
            }

            renderUsers(pagination.data);

            renderStatistics(result.statistics);

            renderPagination(pagination);
        } catch (error) {
            if (requestId !== requestNumber) return;

            showMessage(getError(error), "danger");

            tableMessage("Unable to load users.");
        }
    }

    /* =========================
       Statistics
    ========================= */

    function renderStatistics(stats) {
        $("usersTotal").textContent = stats.total;

        $("usersActive").textContent = stats.active;

        $("usersOwners").textContent = stats.owners;

        $("usersRestricted").textContent = stats.restricted;
    }

    /* =========================
       Render Table
    ========================= */

    function renderUsers(users) {
        tableBody.replaceChildren();

        if (!users.length) {
            tableMessage("No users found.");

            return;
        }

        users.forEach((user) => {
            const row = document.createElement("tr");

            appendCell(row, `#${user.id}`);

            const userCell = document.createElement("td");

            const wrapper = document.createElement("div");

            wrapper.className = "management-user";

            const avatar = document.createElement("span");

            avatar.className = "management-avatar";

            avatar.textContent =
                `${user.first_name?.[0] ?? ""}${user.last_name?.[0] ?? ""}`.toUpperCase();

            const info = document.createElement("div");

            info.className = "management-user-info";

            const name = document.createElement("strong");

            name.textContent = `${user.first_name} ${user.last_name}`;

            const email = document.createElement("small");

            email.textContent = user.email;

            info.append(name, email);

            wrapper.append(avatar, info);

            userCell.append(wrapper);

            row.append(userCell);

            appendCell(row, user.phone);

            appendBadge(row, user.role);

            appendBadge(row, user.owner_status);

            appendBadge(row, user.status);

            appendCell(row, formatDate(user.created_at));

            const actionsCell = document.createElement("td");

            const actions = document.createElement("div");

            actions.className = "management-actions";

            actions.append(
                actionButton("eye", "View User", () => viewUser(user.id)),
            );

            if (user.role !== "admin") {
                actions.append(
                    actionButton("pencil", "Edit User", () =>
                        editUser(user.id),
                    ),

                    actionButton(
                        "trash-2",
                        "Delete User",
                        () => deleteUser(user),
                        true,
                    ),
                );
            }

            actionsCell.append(actions);

            row.append(actionsCell);

            tableBody.append(row);
        });
    }

    /* =========================
       Create User
    ========================= */

    $("addUserBtn").addEventListener("click", () => {
        $("userForm").reset();

        $("userId").value = "";

        $("userModalTitle").textContent = "Add User";

        $('saveUserBtn').textContent = 'Save User';

        $("userPassword").required = true;

        $("passwordHelp").textContent = "Minimum 8 characters.";

        clearFormError();

        userModal.show();
    });

    /* =========================
       Edit User
    ========================= */

    async function editUser(id) {
        try {
            const response = await window.axios.get(`${api}/${id}`);

            const user = response.data.data;

            $("userForm").reset();

            $("userId").value = user.id;

            $("firstName").value = user.first_name;

            $("lastName").value = user.last_name;

            $("userEmail").value = user.email;

            $("userPhone").value = user.phone ?? "";

            $("userStatus").value = user.status;

            $("userLanguage").value = user.preferred_language ?? "en";

            $("userPassword").required = false;

            $("passwordHelp").textContent =
                "Leave empty to keep the current password.";

            $("userModalTitle").textContent = "Edit User";

            $('saveUserBtn').textContent = 'Save Changes';

            clearFormError();

            userModal.show();
        } catch (error) {
            showMessage(getError(error), "danger");
        }
    }
    /* =========================
       Save User
      ========================= */

    $("userForm").addEventListener("submit", async (event) => {
        event.preventDefault();

        const id = $("userId").value;

        const button = $("saveUserBtn");

        if (button.disabled) return;

        const payload = Object.fromEntries(
            new FormData(event.target).entries(),
        );

        if (!payload.password) {
            delete payload.password;
        }

        clearFormError();

        button.disabled = true;

        try {
            /* Confirmation Before Update */

            if (id) {
                const result = await Swal.fire({
                    title: "Save Changes?",

                    text: `Are you sure you want to update ${payload.first_name} ${payload.last_name}?`,

                    icon: "warning",

                    showCancelButton: true,

                    confirmButtonText: "Yes, Update",

                    cancelButtonText: "Cancel",

                    confirmButtonColor: "#197653",

                    cancelButtonColor: "#718078",

                    reverseButtons: true,

                    focusCancel: true,

                    returnFocus: false,

                    target: $("userModal"),
                });

                if (!result.isConfirmed) return;
            }

            button.textContent = "Saving...";

            const response = id
                ? await window.axios.put(`${api}/${id}`, payload)
                : await window.axios.post(api, payload);

            userModal.hide();

            await loadUsers(id ? currentPage : 1);

            Swal.fire({
                icon: "success",

                title: id ? "User Updated" : "User Created",

                text: response.data.message,

                confirmButtonColor: "#197653",

                timer: 2000,

                showConfirmButton: false,
            });
        } catch (error) {
            $("userFormError").textContent = getError(error);

            $("userFormError").classList.remove("d-none");

            $("userFormError").scrollIntoView({
                behavior: "smooth",

                block: "nearest",
            });
        } finally {
            button.disabled = false;

            button.textContent = id ? "Save Changes" : "Save User";
        }
    });
    /* =========================
       View User Details
    ========================= */

    async function viewUser(id) {
        try {
            const response = await window.axios.get(`${api}/${id}`);

            const user = response.data.data;

            const body = $("userDetailsBody");

            body.replaceChildren();

            const details = {
                "User ID": user.id,

                "Full Name": `${user.first_name} ${user.last_name}`,

                Email: user.email,

                Phone: user.phone,

                Role: formatLabel(user.role),

                "Account Status": formatLabel(user.status),

                "Owner Status": formatLabel(user.owner_status),

                Language:
                    user.preferred_language === "ar" ? "Arabic" : "English",

                "Email Verified": user.email_verified_at ? "Yes" : "No",

                Joined: formatDate(user.created_at),
            };

            Object.entries(details).forEach(([label, value]) => {
                const row = document.createElement("div");

                row.className = "management-detail-row";

                const labelElement = document.createElement("span");

                labelElement.textContent = label;

                const valueElement = document.createElement("strong");

                valueElement.textContent = value ?? "-";

                row.append(labelElement, valueElement);

                body.append(row);
            });

            detailsModal.show();
        } catch (error) {
            showMessage(getError(error), "danger");
        }
    }

    /* =========================
       Delete User
    ========================= */
    async function deleteUser(user) {
        const result = await Swal.fire({
            title: "Delete User?",

            text: `Are you sure you want to delete ${user.first_name} ${user.last_name}?`,

            icon: "warning",

            showCancelButton: true,

            confirmButtonText: "Yes, Delete",

            cancelButtonText: "Cancel",

            confirmButtonColor: "#B33A3A",

            cancelButtonColor: "#718078",

            background: "#FFFFFF",

            color: "#0B392D",

            reverseButtons: true,

            focusCancel: true,
        });

        if (!result.isConfirmed) return;

        try {
            const response = await window.axios.delete(`${api}/${user.id}`);

            await loadUsers(currentPage);

            Swal.fire({
                icon: "success",

                title: "User Deleted",

                text: response.data.message,

                confirmButtonColor: "#197653",

                timer: 2000,

                showConfirmButton: false,
            });
        } catch (error) {
            Swal.fire({
                icon: "error",

                title: "Unable to Delete User",

                text: getError(error),

                confirmButtonColor: "#197653",
            });
        }
    }

    /* =========================
       Search & Filters
    ========================= */

    $("usersSearch").addEventListener("input", () => {
        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => loadUsers(1), 350);
    });

    ["roleFilter", "statusFilter", "ownerFilter"].forEach((id) => {
        $(id).addEventListener("change", () => loadUsers(1));
    });

    $("resetFilters").addEventListener("click", () => {
        clearTimeout(searchTimer);

        $("usersSearch").value = "";

        $("roleFilter").value = "";

        $("statusFilter").value = "";

        $("ownerFilter").value = "";

        loadUsers(1);
    });

    /* =========================
       Pagination
    ========================= */

    function renderPagination(data) {
        currentPage = data.current_page;

        lastPage = data.last_page;

        $("usersPaginationInfo").textContent =
            `Showing ${data.from ?? 0} to ${data.to ?? 0} of ${data.total} users`;

        $("usersCurrentPage").textContent = currentPage;

        $("usersPrevious").disabled = currentPage <= 1;

        $("usersNext").disabled = currentPage >= lastPage;
    }

    $("usersPrevious").addEventListener("click", () => {
        if (currentPage > 1) {
            loadUsers(currentPage - 1);
        }
    });

    $("usersNext").addEventListener("click", () => {
        if (currentPage < lastPage) {
            loadUsers(currentPage + 1);
        }
    });

    /* =========================
       Helper Functions
    ========================= */

    function appendCell(row, value) {
        const cell = document.createElement("td");

        cell.textContent = value ?? "-";

        row.append(cell);
    }

    function appendBadge(row, value) {
        const cell = document.createElement("td");

        const badge = document.createElement("span");

        const colors = {
            active: "success",
            approved: "success",
            pending: "warning",
            suspended: "warning",
            banned: "danger",
            rejected: "danger",
            admin: "success",
        };

        badge.className = `management-badge ${colors[value] ?? "neutral"}`;

        badge.textContent = formatLabel(value);

        cell.append(badge);

        row.append(cell);
    }

    function actionButton(icon, label, handler, danger = false) {
        const button = document.createElement("button");

        button.type = "button";

        button.className = `management-action ${danger ? "delete" : ""}`;

        button.title = label;

        button.setAttribute("aria-label", label);

        const iconElement = document.createElement("i");

        iconElement.className = `icon icon-${icon}`;

        iconElement.setAttribute("aria-hidden", "true");

        button.append(iconElement);

        button.addEventListener("click", handler);

        return button;
    }

    function tableMessage(message) {
        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 8;

        cell.className = "text-center text-muted py-5";

        cell.textContent = message;

        row.append(cell);

        tableBody.replaceChildren(row);
    }

    function formatLabel(value) {
        return String(value ?? "-")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    }

    function formatDate(value) {
        if (!value) return "-";

        return new Date(value).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    }

    function showMessage(message, type) {
        const element = $("usersMessage");

        element.className = `alert alert-${type}`;

        element.textContent = message;
    }

    function clearFormError() {
        $("userFormError").textContent = "";

        $("userFormError").classList.add("d-none");
    }

    function getError(error) {
        const response = error.response?.data;

        if (response?.errors) {
            return Object.values(response.errors).flat().join(" ");
        }

        return response?.message ?? "Something went wrong. Please try again.";
    }

    loadUsers();
});
