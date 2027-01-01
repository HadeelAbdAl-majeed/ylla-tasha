import useDashboardLanguage from "../../hooks/useDashboardLanguage";

export default function ManagementPagination({
  pagination,
  loading,
  onChange,
  entity = "records",
  language: requestedLanguage,
}) {
  const portalLanguage = useDashboardLanguage();
  const language = requestedLanguage ?? portalLanguage;
  if (!pagination) return null;

  const {
    current_page,
    last_page,
    from,
    to,
    total,
  } = pagination;

  return (
    <div className="management-pagination">
      <span>
        {language === "ar" ? `عرض ${from ?? 0} إلى ${to ?? 0} من ${total}` : `Showing ${from ?? 0} to ${to ?? 0} of ${total} ${entity}`}
      </span>

      <div className="pagination-buttons">
        <button
          type="button"
          className="management-btn-secondary"
          disabled={loading || current_page <= 1}
          onClick={() => onChange(current_page - 1)}
        >
          {language === "ar" ? "السابق" : "Previous"}
        </button>

        <span>{current_page}</span>

        <button
          type="button"
          className="management-btn-secondary"
          disabled={loading || current_page >= last_page}
          onClick={() => onChange(current_page + 1)}
        >
          {language === "ar" ? "التالي" : "Next"}
        </button>
      </div>
    </div>
  );
}
