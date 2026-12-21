import ManagementModal from "./ManagementModal";
import { formatLabel, formatDate } from "../../utils/management";

export default function UserDetailsModal({ user, onClose }) {
  const details = {
    "User ID": user.id,
    "Full Name": `${user.first_name} ${user.last_name}`,
    Email: user.email,
    Phone: user.phone,
    Role: formatLabel(user.role),
    "Account Status": formatLabel(user.status),
    "Owner Status": formatLabel(user.owner_status),
    Language: user.preferred_language === "ar" ? "Arabic" : "English",
    "Email Verified": user.email_verified_at ? "Yes" : "No",
    Joined: formatDate(user.created_at),
  };

  return (
    <ManagementModal title="User Details" onClose={onClose}>
      {(close) => (
        <>
          <div className="modal-body">
            {Object.entries(details).map(([label, value]) => (
              <div className="management-detail-row" key={label}>
                <span>{label}</span>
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
              Close
            </button>
          </div>
        </>
      )}
    </ManagementModal>
  );
}
