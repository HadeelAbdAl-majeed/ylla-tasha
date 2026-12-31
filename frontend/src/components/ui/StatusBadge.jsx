export default function StatusBadge({ children, tone = "neutral", className = "", ...props }) {
    return <span {...props} data-tone={tone} className={`yt-ds-badge ${className}`.trim()}>{children}</span>;
}
