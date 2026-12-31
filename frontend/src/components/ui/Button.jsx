export default function Button({ children, variant = "primary", type = "button", className = "", ...props }) {
    return (
        <button {...props} type={type} data-variant={variant} className={`yt-ds-button ${className}`.trim()}>
            {children}
        </button>
    );
}
