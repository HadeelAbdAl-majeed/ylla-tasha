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
import { formatLabel, formatDate, getApiError } from "../../utils/management";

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
      try {
        const response = await adminUsersService.list(
          { ...filters, page },
          controller.signal
        );

        if (controller.signal.aborted) return;

        if (page > response.data.last_page) {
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
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, page, revision]);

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
        title: "Unable to Load User",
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
      title: editing ? "User Updated" : "User Created",
      text: message,
      confirmButtonColor: "#197653",
      timer: 2000,
      showConfirmButton: false,
    });
  }

  async function removeUser(user) {
    if (actionBusy || user.role === "admin") return;

    setActionBusy(true);

    try {
      const confirmation = await Swal.fire({
        title: "Delete User?",
        text: `Are you sure you want to delete ${user.first_name} ${user.last_name}?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, Delete",
        cancelButtonText: "Cancel",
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
        title: "User Deleted",
        text: response.message,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "Unable to Delete User",
        text: getApiError(error),
        confirmButtonColor: "#197653",
      });
    } finally {
      setActionBusy(false);
    }
  }

  const users = pagination?.data ?? [];

  return (
    <div id="usersManagement" className="management-page">

      <header className="management-header">
        <div>
          <h1>Users Management</h1>
          <p>Manage platform users and account statuses.</p>
        </div>

        <button
          type="button"
          className="management-btn-primary"
          disabled={actionBusy}
          onClick={() => setModal({ mode: "create" })}
        >
          <Plus size={18} />
          Add User
        </button>
      </header>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}

          <button
            type="button"
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={() => refresh()}
          >
            Try Again
          </button>
        </div>
      )}

      <div className="dashboard-statistics">

        <DashboardStatCard
          label="Total Users"
          value={statistics.total}
          icon={Users}
          color="green"
          description="Registered users"
        />

        <DashboardStatCard
          label="Active Users"
          value={statistics.active}
          icon={UserCheck}
          color="gold"
          description="Active user accounts"
        />

        <DashboardStatCard
          label="Approved Owners"
          value={statistics.owners}
          icon={Building2}
          color="green"
          description="Approved business owners"
        />

        <DashboardStatCard
          label="Restricted Users"
          value={statistics.restricted}
          icon={UserX}
          color="gold"
          description="Suspended and banned users"
        />

      </div>

      <section className="management-card">

        <div className="management-card-header">
          <div>
            <h2>All Users</h2>
            <p>Search and manage registered accounts.</p>
          </div>
        </div>

        <div className="management-filters">

          <div className="management-search">
            <Search
              size={16}
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 12,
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
              placeholder="Search name, email or phone..."
              aria-label="Search users"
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
              aria-label={filter.label}
              value={filters[filter.name]}
              onChange={changeFilter}
            >
              <option value="">{filter.label}</option>

              {filter.options.map((option) => (
                <option value={option} key={option}>
                  {formatLabel(option)}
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
            Reset
          </button>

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
                  <th key={heading} scope="col">{heading}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading || error || !users.length ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-5">
                    {loading
                      ? "Loading users..."
                      : error
                        ? "Unable to load users."
                        : "No users found."}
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
                    <td><ManagementBadge value={user.role} /></td>
                    <td><ManagementBadge value={user.owner_status} /></td>
                    <td><ManagementBadge value={user.status} /></td>
                    <td>{formatDate(user.created_at)}</td>

                    <td>
                      <div className="management-actions">

                        <button
                          type="button"
                          className="management-action"
                          title="View User"
                          aria-label="View User"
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
                              title="Edit User"
                              aria-label="Edit User"
                              disabled={actionBusy}
                              onClick={() => openUser(user.id, "edit")}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              className="management-action delete"
                              title="Delete User"
                              aria-label="Delete User"
                              disabled={actionBusy}
                              onClick={() => removeUser(user)}
                            >
                              <Trash2 size={16} />
                            </button>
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
        />

      </section>

      {modal?.mode === "view" && (
        <UserDetailsModal
          user={modal.user}
          onClose={() => setModal(null)}
        />
      )}

      {["create", "edit"].includes(modal?.mode) && (
        <UserFormModal
          user={modal.user}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}

    </div>
  );
}
