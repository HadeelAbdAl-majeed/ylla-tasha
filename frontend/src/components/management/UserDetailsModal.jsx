import ManagementModal from "./ManagementModal";
import { adminUserLabel } from "../../utils/adminUserRules.mjs";
import { formatDate } from "../../utils/management";

export default function UserDetailsModal({ user, onClose, language = "en" }) {
  const t = (en, arabic) => language === "ar" ? arabic : en;
  const details = {
    "User ID": user.id,
    "Full Name": `${user.first_name} ${user.last_name}`,
    Email: user.email,
    Phone: user.phone,
    Role: adminUserLabel(user.role, language),
    "Account Status": adminUserLabel(user.status, language),
    "Owner Status": adminUserLabel(user.owner_status, language),
    Language: adminUserLabel(user.preferred_language, language),
    "Email Verified": user.email_verified_at ? t("Yes", "نعم") : t("No", "لا"),
    Joined: formatDate(user.created_at),
  };

  return (
    <ManagementModal title={t("User Details", "تفاصيل المستخدم")} onClose={onClose} language={language}>
      {(close) => (
        <>
          <div className="modal-body">
            {Object.entries(details).map(([label, value]) => (
              <div className="management-detail-row" key={label}>
                <span>{language === "ar" ? ({"User ID":"رقم المستخدم","Full Name":"الاسم الكامل",Email:"البريد الإلكتروني",Phone:"الهاتف",Role:"الدور","Account Status":"حالة الحساب","Owner Status":"حالة المالك",Language:"اللغة","Email Verified":"البريد مؤكد",Joined:"تاريخ الانضمام"})[label] : label}</span>
                <strong>{value ?? "-"}</strong>
              </div>
            ))}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="management-btn-secondary"
              onClick={close}
            >
              {t("Close", "إغلاق")}
            </button>
          </div>
        </>
      )}
    </ManagementModal>
  );
}
