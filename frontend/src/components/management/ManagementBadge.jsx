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

export default function ManagementBadge({ value }) {
  return (
    <span className={`management-badge ${colors[value] ?? "neutral"}`}>
      {formatLabel(value)}
    </span>
  );
}
