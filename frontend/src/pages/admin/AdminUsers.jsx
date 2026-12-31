import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  Building2,
  Plus,
  Search,
  RotateCcw,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementBadge from "../../components/management/ManagementBadge";
import ManagementPagination from "../../components/management/ManagementPagination";
import UserFormModal from "../../components/management/UserFormModal";
import UserDetailsModal from "../../components/management/UserDetailsModal";

import { adminUsersService } from "../../services/adminUsersService";
import { formatDate, getApiError } from "../../utils/management";

import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { adminUserPageSizes, normalizeAdminUserPageSize, adminUserDeleteReason, adminUserLabel } from "../../utils/adminUserRules.mjs";
import "../../styles/legacy/admin/admin-users.css";

const initialFilters = {
  search: "",
  role: "",
  status: "",
  owner_status: "",
};

const filterOptions = [
  {
    name: "role",
    label: "All Roles",
    options: ["customer", "admin"],
  },
  {
    name: "status",
    label: "All Statuses",
    options: ["active", "suspended", "banned"],
  },
  {
    name: "owner_status",
    label: "All Owner Statuses",
    options: [
      "not_applied",
      "pending",
      "approved",
      "rejected",
      "suspended",
    ],
  },
];

export default function AdminUsers() {
  const { language, toggleLanguage } = useAdminCatalogLanguage();
  const ar = language === "ar";
  const t = (en, arabic) => ar ? arabic : en;
  const [perPage, setPerPage] = useState(10);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [statistics, setStatistics] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const [modal, setModal] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      let correctingPage = false;
      try {
        const response = await adminUsersService.list(
          { ...filters, page, per_page: perPage },
          controller.signal
        );

        if (controller.signal.aborted) return;

        if (page > response.data.last_page) {
          correctingPage = true;
          setPage(Math.max(1, response.data.last_page));
          return;
        }

        setPagination(response.data);
        setStatistics(response.statistics);
        setError("");
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(getApiError(error));
        }
      } finally {
        if (!controller.signal.aborted && !correctingPage) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, page, revision, perPage]);

  function refresh(nextPage = page) {
    setLoading(true);
    setError("");
    setPage(nextPage);
    setRevision((value) => value + 1);
  }

  function changeFilter(event) {
    const { name, value } = event.target;

    setLoading(true);
    setPage(1);

    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function resetFilters() {
    setLoading(true);
    setFilters({ ...initialFilters });
    setPerPage(10);
    setPage(1);
  }

  function changePage(nextPage) {
    setLoading(true);
    setPage(nextPage);
  }

  async function openUser(id, mode) {
    if (actionBusy) return;

    setActionBusy(true);

    try {
      const user = await adminUsersService.show(id);

      setModal({ mode, user });
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: t("Unable to Load User", "تعذر تحميل المستخدم"),
        text: getApiError(error),
        confirmButtonColor: "#197653",
      });
    } finally {
      setActionBusy(false);
    }
  }

  function saved(message, editing) {
    setModal(null);
    refresh(editing ? page : 1);

    Swal.fire({
      icon: "success",
      title: editing ? t("User Updated", "تم تعديل المستخدم") : t("User Created", "تم إنشاء المستخدم"),
      text: message,
      confirmButtonColor: "#197653",
      timer: 2000,
      showConfirmButton: false,
    });
  }

  async function removeUser(user) {
    if (actionBusy || adminUserDeleteReason(user)) return;

    setActionBusy(true);

    try {
      const confirmation = await Swal.fire({
        title: t("Delete User?", "حذف المستخدم؟"),
        text: t(`Delete ${user.first_name} ${user.last_name}? This removes account access.`, `حذف ${user.first_name} ${user.last_name}؟ سيؤدي ذلك إلى فقدان الوصول للحساب.`),
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: t("Yes, Delete", "نعم، احذف"),
        cancelButtonText: t("Cancel", "إلغاء"),
        confirmButtonColor: "#B33A3A",
        cancelButtonColor: "#718078",
        reverseButtons: true,
        focusCancel: true,
      });

      if (!confirmation.isConfirmed) return;

      const response = await adminUsersService.remove(user.id);

      refresh();

      await Swal.fire({
        icon: "success",
        title: t("User Deleted", "تم حذف المستخدم"),
        text: response.message,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: t("Unable to Delete User", "تعذر حذف المستخدم"),
        text: getApiError(error),
        confirmButtonColor: "#197653",
      });
    } finally {
      setActionBusy(false);
    }
  }

  const users = pagination?.data ?? [];

  return (
    <div id="usersManagement" className="management-page yt-admin-users" dir={ar ? "rtl" : "ltr"} lang={language}>

      <header className="management-header">
        <div>
          <h1>{t("Users Management", "إدارة المستخدمين")}</h1>
          <p>{t("Manage platform users and account statuses.", "إدارة حسابات المنصة وحالاتها.")}</p>
        </div>

        <div className="yt-admin-users-actions">
          <button type="button" className="management-btn-secondary" disabled={actionBusy} onClick={toggleLanguage}>{ar ? "English" : "العربية"}</button>
        <button
          type="button"
          className="management-btn-primary"
          disabled={actionBusy}
          onClick={() => setModal({ mode: "create" })}
        >
          <Plus size={18} />
          {t("Add User", "إضافة مستخدم")}
        </button>
        </div>
      </header>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}

          <button
            type="button"
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={() => refresh()}
          >
            {t("Try Again", "إعادة المحاولة")}
          </button>
        </div>
      )}

      <div className="dashboard-statistics">

        <DashboardStatCard
          label={t("Total Users", "إجمالي المستخدمين")}
          value={statistics.total}
          icon={Users}
          color="green"
          description={t("Registered users", "المستخدمون المسجلون")}
        />

        <DashboardStatCard
          label={t("Active Users", "المستخدمون النشطون")}
          value={statistics.active}
          icon={UserCheck}
          color="gold"
          description={t("Active user accounts", "الحسابات النشطة")}
        />

        <DashboardStatCard
          label={t("Approved Owners", "المالكون المعتمدون")}
          value={statistics.owners}
          icon={Building2}
          color="green"
          description={t("Approved business owners", "مالكو المنشآت المعتمدون")}
        />

        <DashboardStatCard
          label={t("Restricted Users", "الحسابات المقيدة")}
          value={statistics.restricted}
          icon={UserX}
          color="gold"
          description={t("Suspended and banned users", "الحسابات الموقوفة والمحظورة")}
        />

      </div>

      <section className="management-card">

        <div className="management-card-header">
          <div>
            <h2>{t("All Users", "جميع المستخدمين")}</h2>
            <p>{t("Search and manage registered accounts.", "ابحث عن الحسابات المسجلة وأدرها.")}</p>
          </div>
        </div>

        <div className="management-filters">

          <div className="management-search">
            <Search
              size={16}
              aria-hidden="true"
              style={{
                position: "absolute",
                insetInlineStart: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#718078",
                pointerEvents: "none",
              }}
            />

            <input
              type="search"
              name="search"
              className="form-control"
              placeholder={t("Search name, email or phone...", "البحث بالاسم أو البريد أو الهاتف...")}
              aria-label={t("Search users", "البحث عن المستخدمين")}
              maxLength={100}
              value={filters.search}
              onChange={changeFilter}
            />
          </div>

          {filterOptions.map((filter) => (
            <select
              key={filter.name}
              name={filter.name}
              className="form-select"
              aria-label={ar ? ({role:"جميع الأدوار",status:"جميع الحالات",owner_status:"جميع حالات المالك"})[filter.name] : filter.label}
              value={filters[filter.name]}
              onChange={changeFilter}
            >
              <option value="">{ar ? ({role:"جميع الأدوار",status:"جميع الحالات",owner_status:"جميع حالات المالك"})[filter.name] : filter.label}</option>

              {filter.options.map((option) => (
                <option value={option} key={option}>
                  {adminUserLabel(option, language)}
                </option>
              ))}
            </select>
          ))}

          <button
            type="button"
            className="management-btn-secondary"
            onClick={resetFilters}
          >
            <RotateCcw size={16} />
            {t("Reset", "إعادة ضبط")}
          </button>

        </div>

        <div className="yt-admin-users-page-size">
          <label htmlFor="admin-user-page-size">{t("Users per page", "المستخدمون في الصفحة")}</label>
          <select id="admin-user-page-size" className="form-select" value={perPage}
            onChange={event => { setLoading(true); setPage(1); setPerPage(normalizeAdminUserPageSize(event.target.value)); }}>
            {adminUserPageSizes.map(size => <option key={size} value={size}>{size}</option>)}
          </select>
        </div>

        <div className="table-responsive">
          <table className="table management-table align-middle">

            <thead>
              <tr>
                {[
                  "ID",
                  "User",
                  "Phone",
                  "Role",
                  "Owner Status",
                  "Status",
                  "Joined",
                  "Actions",
                ].map((heading) => (
                  <th key={heading} scope="col">{ar ? ({ID:"الرقم",User:"المستخدم",Phone:"الهاتف",Role:"الدور","Owner Status":"حالة المالك",Status:"الحالة",Joined:"تاريخ الانضمام",Actions:"الإجراءات"})[heading] : heading}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading || error || !users.length ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-5">
                    {loading
                      ? t("Loading users...", "جارٍ تحميل المستخدمين...")
                      : error
                        ? t("Unable to load users.", "تعذر تحميل المستخدمين.")
                        : t("No users found.", "لا يوجد مستخدمون.")}
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}>
                    <td>#{user.id}</td>

                    <td>
                      <div className="management-user">
                        <span className="management-avatar" aria-hidden="true">
                          {`${user.first_name?.[0] ?? ""}${user.last_name?.[0] ?? ""}`.toUpperCase()}
                        </span>

                        <div className="management-user-info">
                          <strong>
                            {user.first_name} {user.last_name}
                          </strong>

                          <small>{user.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>{user.phone ?? "-"}</td>
                    <td><ManagementBadge value={user.role} label={adminUserLabel(user.role, language)} /></td>
                    <td><ManagementBadge value={user.owner_status} label={adminUserLabel(user.owner_status, language)} /></td>
                    <td><ManagementBadge value={user.status} label={adminUserLabel(user.status, language)} /></td>
                    <td>{formatDate(user.created_at)}</td>

                    <td>
                      <div className="management-actions">

                        <button
                          type="button"
                          className="management-action"
                          title={t("View User", "عرض المستخدم")}
                          aria-label={t("View User", "عرض المستخدم")}
                          disabled={actionBusy}
                          onClick={() => openUser(user.id, "view")}
                        >
                          <Eye size={16} />
                        </button>

                        {user.role !== "admin" && (
                          <>
                            <button
                              type="button"
                              className="management-action"
                              title={t("Edit User", "تعديل المستخدم")}
                              aria-label={t("Edit User", "تعديل المستخدم")}
                              disabled={actionBusy}
                              onClick={() => openUser(user.id, "edit")}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              className="management-action delete"
                              title={t("Delete User", "حذف المستخدم")}
                              aria-label={t("Delete User", "حذف المستخدم")}
                              disabled={actionBusy || Boolean(adminUserDeleteReason(user))}
                              onClick={() => removeUser(user)}
                            >
                              <Trash2 size={16} />
                            </button>
                            {adminUserDeleteReason(user) && <small className="yt-admin-user-delete-note">{adminUserDeleteReason(user) === "business" ? t("Business records exist", "يوجد سجلات منشآت") : t("Deletion unavailable", "الحذف غير متاح")}</small>}
                          </>
                        )}

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>

        <ManagementPagination
          pagination={pagination}
          loading={loading || Boolean(error)}
          onChange={changePage}
          entity="users"
          language={language}
        />

      </section>

      {modal?.mode === "view" && (
        <UserDetailsModal
          user={modal.user}
          language={language}
          onClose={() => setModal(null)}
        />
      )}

      {["create", "edit"].includes(modal?.mode) && (
        <UserFormModal
          user={modal.user}
          language={language}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}

    </div>
  );
}
