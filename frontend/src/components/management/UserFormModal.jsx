import { useState } from "react";
import Swal from "sweetalert2";

import ManagementModal from "./ManagementModal";
import { adminUsersService } from "../../services/adminUsersService";
import { getApiError } from "../../utils/management";

export default function UserFormModal({
  user,
  onClose,
  onSaved,
}) {
  const editing = Boolean(user?.id);

  const [form, setForm] = useState({
    first_name: user?.first_name ?? "",
    last_name: user?.last_name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    password: "",
    status: user?.status ?? "active",
    preferred_language: user?.preferred_language ?? "en",
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    try {
      if (editing) {
        const confirmation = await Swal.fire({
          title: "Save Changes?",
          text: `Are you sure you want to update ${form.first_name} ${form.last_name}?`,
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "Yes, Update",
          cancelButtonText: "Cancel",
          confirmButtonColor: "#197653",
          cancelButtonColor: "#718078",
          reverseButtons: true,
          focusCancel: true,
          target: document.querySelector(".modal.show") ?? document.body,
        });

        if (!confirmation.isConfirmed) return;
      }

      const payload = { ...form };

      if (!payload.password) {
        delete payload.password;
      }

      const response = editing
        ? await adminUsersService.update(user.id, payload)
        : await adminUsersService.create(payload);

      onSaved(response.message, editing);
    } catch (error) {
      setError(getApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const fields = [
    { name: "first_name", label: "First Name", max: 100 },
    { name: "last_name", label: "Last Name", max: 100 },
    { name: "email", label: "Email", type: "email", max: 255 },
    { name: "phone", label: "Phone", type: "tel", max: 20 },
  ];

  return (
    <ManagementModal
      title={editing ? "Edit User" : "Add User"}
      onClose={onClose}
      large
      busy={busy}
    >
      {(close) => (
        <>
          <div className="modal-body">
            <form id="reactUserForm" onSubmit={submit}>
              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <div className="row g-3">

                {fields.map((field) => (
                  <div className="col-md-6" key={field.name}>
                    <label
                      className="form-label"
                      htmlFor={field.name}
                    >
                      {field.label}
                    </label>

                    <input
                      id={field.name}
                      name={field.name}
                      type={field.type ?? "text"}
                      className="form-control"
                      maxLength={field.max}
                      value={form[field.name]}
                      onChange={change}
                      disabled={busy}
                      required
                    />
                  </div>
                ))}

                <div className="col-12">
                  <label htmlFor="userPassword" className="form-label">
                    Password
                  </label>

                  <input
                    id="userPassword"
                    name="password"
                    type="password"
                    className="form-control"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    value={form.password}
                    onChange={change}
                    disabled={busy}
                    required={!editing}
                  />

                  <small className="text-muted">
                    {editing
                      ? "Leave empty to keep the current password."
                      : "Minimum 8 characters."}
                  </small>
                </div>

                <div className="col-md-6">
                  <label htmlFor="userStatus" className="form-label">
                    Account Status
                  </label>

                  <select
                    id="userStatus"
                    name="status"
                    className="form-select"
                    value={form.status}
                    onChange={change}
                    disabled={busy}
                    required
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="banned">Banned</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label htmlFor="userLanguage" className="form-label">
                    Preferred Language
                  </label>

                  <select
                    id="userLanguage"
                    name="preferred_language"
                    className="form-select"
                    value={form.preferred_language}
                    onChange={change}
                    disabled={busy}
                    required
                  >
                    <option value="en">English</option>
                    <option value="ar">Arabic</option>
                  </select>
                </div>

              </div>
            </form>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="management-btn-secondary"
              disabled={busy}
              onClick={close}
            >
              Cancel
            </button>

            <button
              type="submit"
              form="reactUserForm"
              className="management-btn-primary"
              disabled={busy}
            >
              {busy
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Save User"}
            </button>
          </div>
        </>
      )}
    </ManagementModal>
  );
}
