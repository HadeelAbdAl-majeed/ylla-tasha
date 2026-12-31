import { formatLabel } from "../../utils/management";

const colors = {
  active: "success",
  approved: "success",
  pending: "warning",
  suspended: "warning",
  banned: "danger",
  rejected: "danger",
  admin: "success",
};

export default function ManagementBadge({ value, label }) {
  return (
    <span className={`management-badge ${colors[value] ?? "neutral"}`}>
      {label ?? formatLabel(value)}
    </span>
  );
}
