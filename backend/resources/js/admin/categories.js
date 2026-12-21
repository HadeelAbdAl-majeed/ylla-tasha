import { Modal } from "bootstrap";
import Swal from "sweetalert2";

document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("categoriesManagement")) return;

    const $ = (id) => document.getElementById(id);

    const api = "/api/admin/categories";

    const modal = Modal.getOrCreateInstance($("categoryModal"));

    const detailsModal = Modal.getOrCreateInstance($("categoryDetailsModal"));

    let currentPage = 1;
    let lastPage = 1;
    let parents = [];
    let searchTimer;
    let requestNumber = 0;

    const tbody = $("categoriesBody");

    /* Load Categories */

    async function loadCategories(page = 1) {
        const requestId = ++requestNumber;

        $("categoryPrevious").disabled = true;
        $("categoryNext").disabled = true;

        tableMessage("Loading categories...");

        try {
            const response = await window.axios.get(api, {
                params: {
                    page,
                    search: $("categorySearch").value,
                    type: $("categoryType").value,
                    status: $("categoryStatus").value,
                },
            });

            if (requestId !== requestNumber) return;

            const result = response.data;
            const pagination = result.data;

            parents = result.parents;

            if (!pagination.data.length && page > 1) {
                return loadCategories(Math.max(1, pagination.last_page));
            }

            renderCategories(pagination.data);

            $("categoryTotal").textContent = result.statistics.total;

            $("categoryMain").textContent = result.statistics.main;

            $("categorySub").textContent = result.statistics.sub;

            $("categoryActive").textContent = result.statistics.active;

            currentPage = pagination.current_page;
            lastPage = pagination.last_page;

            $("categoryPage").textContent = currentPage;

            $("categoryPaginationInfo").textContent =
                `Showing ${pagination.from ?? 0} to ${pagination.to ?? 0} of ${pagination.total} categories`;

            $("categoryPrevious").disabled = currentPage <= 1;

            $("categoryNext").disabled = currentPage >= lastPage;
        } catch (error) {
            if (requestId !== requestNumber) return;

            tableMessage("Unable to load categories.");

            showError(error);
        }
    }

    /* Render Categories */

    function renderCategories(categories) {
        tbody.replaceChildren();

        if (!categories.length) {
            tableMessage("No categories found.");
            return;
        }

        categories.forEach((category) => {
            const row = document.createElement("tr");

            appendCell(row, `#${category.id}`);

            const categoryCell = document.createElement("td");

            const wrapper = document.createElement("div");
            wrapper.className = "management-user";

            const avatar = document.createElement("span");
            avatar.className = "management-avatar";

            const icon = document.createElement("i");
            icon.className = "icon icon-layers";
            icon.setAttribute("aria-hidden", "true");

            avatar.append(icon);

            const info = document.createElement("div");
            info.className = "management-user-info";

            const name = document.createElement("strong");
            name.textContent = category.name_en;

            const slug = document.createElement("small");
            slug.textContent = category.slug;

            info.append(name, slug);
            wrapper.append(avatar, info);
            categoryCell.append(wrapper);
            row.append(categoryCell);

            appendCell(row, category.name_ar);

            appendCell(row, category.parent?.name_en ?? "Main Category");

            appendCell(row, category.children_count);

            const statusCell = document.createElement("td");

            const badge = document.createElement("span");

            badge.className = `management-badge ${
                category.is_active ? "success" : "neutral"
            }`;

            badge.textContent = category.is_active ? "Active" : "Inactive";

            statusCell.append(badge);
            row.append(statusCell);

            const actionsCell = document.createElement("td");

            const actions = document.createElement("div");
            actions.className = "management-actions";

            actions.append(
                actionButton("eye", "View Category", () =>
                    viewCategory(category.id),
                ),

                actionButton("pencil", "Edit Category", () =>
                    editCategory(category.id),
                ),

                actionButton(
                    "trash-2",
                    "Delete Category",
                    () => deleteCategory(category),
                    true,
                ),
            );

            actionsCell.append(actions);
            row.append(actionsCell);

            tbody.append(row);
        });
    }

    /* Parent Categories */

    function populateParents(excludeId = null) {
        const select = $("categoryParent");

        select.replaceChildren(new Option("None - Main Category", ""));

        parents
            .filter((parent) => parent.id !== Number(excludeId))
            .forEach((parent) => {
                select.add(new Option(parent.name_en, parent.id));
            });
    }

    /* Create Category */

    $("addCategory").addEventListener("click", () => {
        $("categoryForm").reset();

        $("categoryId").value = "";

        $("categoryModalTitle").textContent = "Add Category";

        $('saveCategory').textContent = 'Save Category';

        $("categoryParent").disabled = false;

        populateParents();

        clearError();

        modal.show();
    });

    /* Edit Category */

    async function editCategory(id) {
        try {
            const response = await window.axios.get(`${api}/${id}`);

            const category = response.data.data;

            $("categoryForm").reset();

            $("categoryId").value = category.id;

            $("categoryNameEn").value = category.name_en;

            $("categoryNameAr").value = category.name_ar ?? "";

            $("categorySlug").value = category.slug;

            $("categoryIcon").value = category.icon ?? "";

            $("categoryDescriptionEn").value = category.description_en ?? "";

            $("categoryDescriptionAr").value = category.description_ar ?? "";

            $("categoryIsActive").value = category.is_active ? "1" : "0";

            populateParents(category.id);

            $("categoryParent").value = category.parent_id ?? "";

            $("categoryParent").disabled = category.children_count > 0;

            $("categoryModalTitle").textContent = "Edit Category";
            $('saveCategory').textContent = 'Save Changes';

            clearError();

            modal.show();
        } catch (error) {
            showError(error);
        }
    }

    /* Save Category */

    $("categoryForm").addEventListener("submit", async (event) => {
        event.preventDefault();

        const id = $("categoryId").value;

        const button = $("saveCategory");

        if (button.disabled) return;

        const payload = Object.fromEntries(
            new FormData(event.target).entries(),
        );

        payload.parent_id = payload.parent_id
            ? Number(payload.parent_id)
            : null;

        payload.is_active = payload.is_active === "1";

        clearError();

        button.disabled = true;

        try {
            /* Confirmation Before Update */

            if (id) {
                const result = await Swal.fire({
                    title: "Save Changes?",

                    text: "Are you sure you want to update this category?",

                    icon: "warning",

                    showCancelButton: true,

                    confirmButtonText: "Yes, Update",

                    cancelButtonText: "Cancel",

                    confirmButtonColor: "#197653",

                    cancelButtonColor: "#718078",

                    reverseButtons: true,

                    focusCancel: true,

                    returnFocus: false,
                });

                if (!result.isConfirmed) return;
            }

            button.textContent = "Saving...";

            const response = id
                ? await window.axios.put(`${api}/${id}`, payload)
                : await window.axios.post(api, payload);

            modal.hide();

            await loadCategories(id ? currentPage : 1);

            Swal.fire({
                icon: "success",

                title: id ? "Category Updated" : "Category Created",

                text: response.data.message,

                confirmButtonColor: "#197653",

                timer: 2000,

                showConfirmButton: false,
            });
        } catch (error) {
            $("categoryError").textContent = getError(error);

            $("categoryError").classList.remove("d-none");

            $("categoryError").scrollIntoView({
                behavior: "smooth",
                block: "nearest",
            });
        } finally {
            button.disabled = false;

            button.textContent = id ? "Save Changes" : "Save Category";
        }
    });

    /* View Category */

    async function viewCategory(id) {
        try {
            const response = await window.axios.get(`${api}/${id}`);

            const category = response.data.data;

            const body = $("categoryDetailsBody");

            body.replaceChildren();

            const details = {
                ID: category.id,
                "English Name": category.name_en,
                "Arabic Name": category.name_ar,
                Slug: category.slug,
                Parent: category.parent?.name_en ?? "Main Category",
                Subcategories: category.children_count,
                Icon: category.icon,
                Status: category.is_active ? "Active" : "Inactive",
                "English Description": category.description_en,
                "Arabic Description": category.description_ar,
            };

            Object.entries(details).forEach(([label, value]) => {
                const row = document.createElement("div");

                row.className = "management-detail-row";

                const key = document.createElement("span");

                key.textContent = label;

                const content = document.createElement("strong");

                content.textContent = value ?? "-";

                row.append(key, content);

                body.append(row);
            });

            detailsModal.show();
        } catch (error) {
            showError(error);
        }
    }

    /* Delete Category */

    async function deleteCategory(category) {
        const result = await Swal.fire({
            title: "Delete Category?",

            text: `Are you sure you want to delete ${category.name_en}?`,

            icon: "warning",

            showCancelButton: true,

            confirmButtonText: "Yes, Delete",

            cancelButtonText: "Cancel",

            confirmButtonColor: "#B33A3A",

            cancelButtonColor: "#718078",

            reverseButtons: true,

            focusCancel: true,
        });

        if (!result.isConfirmed) return;

        try {
            const response = await window.axios.delete(`${api}/${category.id}`);

            await loadCategories(currentPage);

            showSuccess(response.data.message);
        } catch (error) {
            showError(error);
        }
    }

    /* Search & Filters */

    $("categorySearch").addEventListener("input", () => {
        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => loadCategories(1), 350);
    });

    ["categoryType", "categoryStatus"].forEach((id) => {
        $(id).addEventListener("change", () => loadCategories(1));
    });

    $("categoryReset").addEventListener("click", () => {
        clearTimeout(searchTimer);

        $("categorySearch").value = "";

        $("categoryType").value = "";

        $("categoryStatus").value = "";

        loadCategories(1);
    });

    /* Pagination */

    $("categoryPrevious").addEventListener("click", () => {
        if (currentPage > 1) {
            loadCategories(currentPage - 1);
        }
    });

    $("categoryNext").addEventListener("click", () => {
        if (currentPage < lastPage) {
            loadCategories(currentPage + 1);
        }
    });

    /* Helper Functions */

    function appendCell(row, value) {
        const cell = document.createElement("td");

        cell.textContent = value ?? "-";

        row.append(cell);
    }

    function actionButton(icon, label, handler, danger = false) {
        const button = document.createElement("button");

        button.type = "button";

        button.className = `management-action ${danger ? "delete" : ""}`;

        button.title = label;

        button.setAttribute("aria-label", label);

        const element = document.createElement("i");

        element.className = `icon icon-${icon}`;

        element.setAttribute("aria-hidden", "true");

        button.append(element);

        button.addEventListener("click", handler);

        return button;
    }

    function tableMessage(message) {
        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 7;

        cell.className = "text-center text-muted py-5";

        cell.textContent = message;

        row.append(cell);

        tbody.replaceChildren(row);
    }

    function clearError() {
        $("categoryError").textContent = "";

        $("categoryError").classList.add("d-none");
    }

    function getError(error) {
        const response = error.response?.data;

        if (response?.errors) {
            return Object.values(response.errors).flat().join(" ");
        }

        return response?.message ?? "Something went wrong.";
    }

    function showSuccess(message) {
        Swal.fire({
            icon: "success",
            title: "Success",
            text: message,
            confirmButtonColor: "#197653",
            timer: 2000,
            showConfirmButton: false,
        });
    }

    function showError(error) {
        Swal.fire({
            icon: "error",
            title: "Operation Failed",
            text: getError(error),
            confirmButtonColor: "#197653",
        });
    }

    loadCategories();
});
