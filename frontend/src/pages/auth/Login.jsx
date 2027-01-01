import { canAccessPortal } from "../../utils/authRules";
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import {
    Utensils,
    Mountain,
    CalendarDays,
    BedDouble,
    ShieldCheck,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    LogIn
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import "../../styles/legacy/admin.css";

export default function Login({ portal = "admin" }) {

    const isOwner = portal === "owner";
    const portalTitle = isOwner ? "Owner" : "Admin";

    const { user, loading, login, sessionError } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
        remember: false
    });

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        const previousTitle = document.title;

        document.body.classList.add("admin-login-page");
        document.title = `${portalTitle} Login | Ylla-Tasha`;

        return () => {
            document.body.classList.remove("admin-login-page");
            document.title = previousTitle;
        };
    }, [portalTitle]);

    function handleChange(event) {

        const { name, value, type, checked } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    }

    async function handleSubmit(event) {

        event.preventDefault();

        if (submitting || loading) return;

        setError("");
        setSubmitting(true);

        try {

            await login(formData, portal);

        } catch (requestError) {

            const data = requestError.response?.data;

            setError(
                data?.errors?.email?.[0] ||
                data?.errors?.password?.[0] ||
                data?.message ||
                "Unable to login. Please try again."
            );

        } finally {

            setSubmitting(false);
        }
    }

    if (!loading && canAccessPortal(user, portal)) {
        return <Navigate to={`/${portal}/dashboard`} replace />;
    }

    return (
        <main className="login-layout">

            <section
                className="login-visual"
                style={{
                    backgroundImage:
                        "url('/images/auth/jordan-landscape.png')"
                }}
            >

                <div className="login-visual-overlay" />

                <div className="login-categories">

                    <div className="login-category">
                        <Utensils data-lucide="utensils" />
                        <span>
                            Restaurants
                            <br />
                            & Cafés
                        </span>
                    </div>

                    <div className="login-category">
                        <Mountain data-lucide="mountain" />
                        <span>
                            Activities
                            <br />
                            & Adventures
                        </span>
                    </div>

                    <div className="login-category">
                        <CalendarDays data-lucide="calendar-days" />
                        <span>
                            Events
                            <br />
                            & Experiences
                        </span>
                    </div>

                    <div className="login-category">
                        <BedDouble data-lucide="bed-double" />
                        <span>Stays</span>
                    </div>

                </div>

            </section>

            <section className="login-panel">

                <div className="login-panel-content">

                    <div className="login-brand">

                        <img
                            src={portal === "admin" ? "/images/brand/admin-login-logo-green.webp" : "/images/brand/login-reference-logo.png"}
                            alt="Ylla-Tasha"
                            className="login-reference-logo"
                        />

                    </div>

                    <div className="login-heading">

                        <div className="login-heading-icon">
                            <ShieldCheck data-lucide="shield-check" />
                        </div>

                        <div>
                            <h1>{portalTitle} Login</h1>

                            <p>
                                {isOwner
                                    ? "Access your owner dashboard and manage your businesses."
                                    : "Access the administrative dashboard and manage the platform."}
                            </p>
                        </div>

                    </div>

                    {(error || sessionError) && (
                        <div
                            className="alert alert-danger"
                            role="alert"
                        >
                            {error || sessionError}
                        </div>
                    )}

                    <form
                        id={`${portal}LoginForm`}
                        onSubmit={handleSubmit}
                        aria-busy={submitting || loading}
                    >

                        <div className="login-field">

                            <div className="login-input-wrapper">

                                <Mail
                                    data-lucide="mail"
                                    className="login-input-icon"
                                />

                                <input
                                    type="email"
                                    name="email"
                                    id="email"
                                    className="form-control"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="Email Address"
                                    aria-label="Email Address"
                                    autoComplete="username"
                                    maxLength={255}
                                    disabled={submitting || loading}
                                    required
                                />

                            </div>

                        </div>

                        <div className="login-field">

                            <div className="login-input-wrapper">

                                <LockKeyhole
                                    data-lucide="lock-keyhole"
                                    className="login-input-icon"
                                />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    id="password"
                                    className="form-control"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Password"
                                    aria-label="Password"
                                    autoComplete="current-password"
                                    maxLength={isOwner ? 72 : 255}
                                    disabled={submitting || loading}
                                    required
                                />

                                <button
                                    type="button"
                                    className="login-password-toggle"
                                    id="togglePassword"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    aria-pressed={showPassword}
                                    onClick={() =>
                                        setShowPassword(previous => !previous)
                                    }
                                >

                                    {showPassword ? (
                                        <EyeOff data-lucide="eye-off" />
                                    ) : (
                                        <Eye data-lucide="eye" />
                                    )}

                                </button>

                            </div>

                        </div>

                        <div className="login-options">

                            <div className="form-check">

                                <input
                                    type="checkbox"
                                    name="remember"
                                    id="remember"
                                    className="form-check-input"
                                    checked={formData.remember}
                                    onChange={handleChange}
                                    disabled={submitting || loading}
                                />

                                <label
                                    htmlFor="remember"
                                    className="form-check-label"
                                >
                                    Remember me
                                </label>

                            </div>

                        </div>

                        <button
                            type="submit"
                            className="login-submit"
                            id="loginButton"
                            disabled={submitting || loading}
                        >

                            {!submitting && !loading && (
                                <span id="loginArrow">
                                    <LogIn data-lucide="log-in" />
                                </span>
                            )}

                            <span id="loginButtonText">

                                {loading
                                    ? "Checking session..."
                                    : submitting
                                        ? "Signing in..."
                                        : "Login to Dashboard"}

                            </span>

                            {(submitting || loading) && (
                                <span
                                    className="spinner-border spinner-border-sm"
                                    aria-hidden="true"
                                />
                            )}

                        </button>

                    </form>

                </div>

                <div
                    className="login-decoration"
                    aria-hidden="true"
                >
                    <img
                        src="/images/auth/login-decoration.png"
                        alt=""
                    />
                </div>

            </section>

            <div className="login-waves" aria-hidden="true">

                <svg
                    viewBox="0 0 1440 120"
                    preserveAspectRatio="none"
                >

                    <path
                        d="M0 105 C350 110 550 -10 850 25
                           C1100 45 1280 110 1440 65
                           L1440 120 L0 120 Z"
                        fill="#FFFFFF"
                    />

                    <path
                        d="M0 112 C350 117 550 0 850 33
                           C1100 53 1280 117 1440 73
                           L1440 120 L0 120 Z"
                        fill="#D9A441"
                    />

                    <path
                        d="M0 120 C350 125 600 15 850 42
                           C1100 65 1280 125 1440 82
                           L1440 120 L0 120 Z"
                        fill="#0B392D"
                    />

                </svg>

            </div>

        </main>
    );
}
