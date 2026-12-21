export default function DashboardStatCard({
  label,
  value,
  icon: Icon,
  color,
  description,
}) {
  return (
    <article className={`dashboard-stat-card stat-card-${color}`}>
      <div className="stat-card-icon">
        <Icon size={30} aria-hidden="true" />
      </div>

      <div className="stat-card-content">
        <span className="stat-card-label">{label}</span>
        <h2>{value == null ? "—" : Number(value).toLocaleString("en-US")}</h2>
        <p>{description}</p>
      </div>
    </article>
  );
}
