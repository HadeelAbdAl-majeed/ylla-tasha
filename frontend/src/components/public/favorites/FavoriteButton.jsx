import { Heart } from "lucide-react";
import "../../../styles/public/pages/customer-favorites.css";

export default function FavoriteButton({ favorite, id, language, name, withLabel = false }) {
    const ar = language === "ar";
    if (!favorite || favorite.status === "restricted") return null;
    const selected = favorite.saved.includes(Number(id));
    const loading = favorite.status === "loading", error = favorite.status === "error";
    const label = loading ? ar ? "جاري التحقق من المفضلة" : "Checking saved status"
        : error ? ar ? "إعادة التحقق من المفضلة" : "Retry saved status"
        : selected ? ar ? "إزالة من المفضلة" : "Remove from saved items"
        : ar ? "حفظ في المفضلة" : "Save to favorites";
    return <div className="yt-favorite-control">
        <button type="button" className={`yt-favorite-button${selected ? " is-saved" : ""}${withLabel ? " with-label" : ""}`}
            title={label} aria-label={name ? `${label}: ${name}` : label}
            aria-pressed={favorite.status === "ready" ? selected : undefined}
            disabled={loading || favorite.busy} onClick={() => favorite.toggle(id)}>
            <Heart size={19} fill={selected ? "currentColor" : "none"} aria-hidden="true" />
            {withLabel && <span>{error ? ar ? "حاول مجدداً" : "Retry" : selected ? ar ? "محفوظة" : "Saved" : ar ? "حفظ" : "Save"}</span>}
        </button>
        {(error || favorite.errorId === Number(id)) && <small role="status" className="yt-favorite-error">{ar ? "تعذر تأكيد التحديث. حاول مجدداً." : "Unable to confirm update. Try again."}</small>}
    </div>;
}
