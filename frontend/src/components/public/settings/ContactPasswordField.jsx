import { useId, useState } from "react";

// Do not invite login-password autofill on a sensitive settings form.
// A password manager can still override browser hints; the parent submits only
// the explicitly controlled confirmation value, never a prefilled DOM value.
export default function ContactPasswordField({ name, ar, value, onChange, error }) {
    const id = useId();
    const [editable, setEditable] = useState(false);
    return <label htmlFor={id}>
        {ar ? "كلمة المرور الحالية" : "Current password"}
        <input id={id} name={name} type="password" autoComplete="off"
            value={value} readOnly={!editable} required maxLength={72}
            onFocus={() => setEditable(true)} onBlur={() => setEditable(false)}
            onChange={event => { if (editable) onChange(event.target.value); }}
            placeholder={ar ? "أدخل كلمة المرور الحالية" : "Enter your current password"}
            aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined}/>
        {error && <small id={id + "-error"} className="yt-settings-error" role="alert">{error}</small>}
    </label>;
}
