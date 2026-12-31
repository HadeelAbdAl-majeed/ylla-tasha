export default function Card({ children, className = "", ...props }) {
    return <div {...props} className={`yt-ds-card ${className}`.trim()}>{children}</div>;
}
