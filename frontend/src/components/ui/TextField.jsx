import { useId } from "react";

export default function TextField({ label, id, error, help, className = "", inputClassName = "", "aria-describedby": describedBy, ...inputProps }) {
    const generatedId = useId();
    const fieldId = id || generatedId;
    const errorId = `${fieldId}-error`;
    const helpId = `${fieldId}-help`;
    const descriptions = [describedBy, help ? helpId : null, error ? errorId : null].filter(Boolean).join(" ");
    return (
        <div className={`yt-ds-field ${className}`.trim()}>
            <label htmlFor={fieldId} className="yt-ds-label">{label}</label>
            <input {...inputProps} id={fieldId} className={`yt-ds-input ${inputClassName}`.trim()} aria-invalid={error ? true : inputProps["aria-invalid"]} aria-describedby={descriptions || undefined} />
            {help && <p id={helpId} className="yt-ds-help">{help}</p>}
            {error && <p id={errorId} className="yt-ds-error" role="alert">{error}</p>}
        </div>
    );
}
