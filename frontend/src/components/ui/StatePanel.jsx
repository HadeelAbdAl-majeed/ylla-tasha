export default function StatePanel({ title, description, action, tone = "neutral", className = "" }) {
    return (
        <div className={`yt-ds-state ${className}`.trim()} data-tone={tone}>
            <div role={tone === "error" ? "alert" : "status"}>
                <strong>{title}</strong>
                {description && <p>{description}</p>}
            </div>
            {action}
        </div>
    );
}
