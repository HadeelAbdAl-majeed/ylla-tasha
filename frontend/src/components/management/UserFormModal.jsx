import { useState } from "react";
import Swal from "sweetalert2";

import ManagementModal from "./ManagementModal";
import { adminUsersService } from "../../services/adminUsersService";
import { adminUserPayload, validateAdminUserPassword } from "../../utils/adminUserRules.mjs";
import { getApiError } from "../../utils/management";

export default function UserFormModal({
  user,
  onClose,
  onSaved,
  language = "en",
}) {
  const editing = Boolean(user?.id);
  const t = (en, arabic) => language === "ar" ? arabic : en;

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
    if (!validateAdminUserPassword(form.password, editing)) {
      setError(t("Password must contain at least 8 characters and at most 72 UTF-8 bytes.", "يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل وألا تتجاوز 72 بايت."));
      return;
    }

    setBusy(true);
    setError("");

    try {
      if (editing) {
        const confirmation = await Swal.fire({
          title: t("Save Changes?", "حفظ التعديلات؟"),
          text: t(`Update ${form.first_name} ${form.last_name}? Changing the password or restricting account access signs the user out.`, `تعديل ${form.first_name} ${form.last_name}؟ تغيير كلمة المرور أو تقييد الحساب ينهي جلسات المستخدم.`),
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: t("Yes, Update", "نعم، عدّل"),
          cancelButtonText: t("Cancel", "إلغاء"),
          confirmButtonColor: "#197653",
          cancelButtonColor: "#718078",
          reverseButtons: true,
          focusCancel: true,
          target: document.querySelector(".modal.show") ?? document.body,
        });

        if (!confirmation.isConfirmed) return;
      }

      const payload = adminUserPayload(form, editing);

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
      title={editing ? t("Edit User", "تعديل المستخدم") : t("Add User", "إضافة مستخدم")}
      onClose={onClose}
      large
      language={language}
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
                      {t(field.label, ({first_name:"الاسم الأول",last_name:"اسم العائلة",email:"البريد الإلكتروني",phone:"الهاتف"})[field.name])}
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
                    {t("Password", "كلمة المرور")}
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
                      ? t("Leave empty to keep the current password.", "اتركها فارغة للاحتفاظ بكلمة المرور الحالية.")
                      : t("Minimum 8 characters.", "8 أحرف على الأقل، 72 بايت كحد أقصى.")}
                  </small>
                </div>

                <div className="col-md-6">
                  <label htmlFor="userStatus" className="form-label">
                    {t("Account Status", "حالة الحساب")}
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
                    <option value="active">{t("Active", "نشط")}</option>
                    <option value="suspended">{t("Suspended", "موقوف")}</option>
                    <option value="banned">{t("Banned", "محظور")}</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label htmlFor="userLanguage" className="form-label">
                    {t("Preferred Language", "اللغة المفضلة")}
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
                    <option value="en">{t("English", "الإنجليزية")}</option>
                    <option value="ar">{t("Arabic", "العربية")}</option>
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
              {t("Cancel", "إلغاء")}
            </button>

            <button
              type="submit"
              form="reactUserForm"
              className="management-btn-primary"
              disabled={busy}
            >
              {busy
                ? t("Saving...", "جارٍ الحفظ...")
                : editing
                  ? t("Save Changes", "حفظ التعديلات")
                  : t("Save User", "حفظ المستخدم")}
            </button>
          </div>
        </>
      )}
    </ManagementModal>
  );
}
