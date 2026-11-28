<!DOCTYPE html>
<html lang="en" dir="ltr">

<head>

    <meta charset="UTF-8">

    <meta name="viewport"
          content="width=device-width, initial-scale=1.0">

    <meta name="csrf-token"
          content="{{ csrf_token() }}">

    <title>Admin Login | Ylla-Tasha</title>

    <link rel="icon"
          type="image/png"
          href="{{ asset('images/brand/favicon.png') }}">

    @vite([
        'resources/css/app.css',
        'resources/js/app.js'
    ])

</head>

<body class="admin-login-page">

    <main class="login-layout">

        {{-- Left Background --}}

        <section
            class="login-visual"
            style="background-image: url('{{ asset('images/auth/jordan-landscape.png') }}');"
        >

            <div class="login-visual-overlay"></div>

            <div class="login-categories">

                <div class="login-category">

                    <i data-lucide="utensils"></i>

                    <span>
                        Restaurants
                        <br>
                        & Cafés
                    </span>

                </div>

                <div class="login-category">

                    <i data-lucide="mountain"></i>

                    <span>
                        Activities
                        <br>
                        & Adventures
                    </span>

                </div>

                <div class="login-category">

                    <i data-lucide="calendar-days"></i>

                    <span>
                        Events
                        <br>
                        & Experiences
                    </span>

                </div>

                <div class="login-category">

                    <i data-lucide="bed-double"></i>

                    <span>Stays</span>

                </div>

            </div>

        </section>


        {{-- Right Login Panel --}}

        <section class="login-panel">

            <div class="login-panel-content">

                {{-- Original Logo --}}

                <div class="login-brand">

                    <img
                        src="{{ asset('images/brand/login-reference-logo.png') }}"
                        alt="Ylla-Tasha"
                        class="login-reference-logo"
                    >

                </div>


                {{-- Heading --}}

                <div class="login-heading">

                    <div class="login-heading-icon">

                        <i data-lucide="shield-check"></i>

                    </div>

                    <div>

                        <h1>Admin Login</h1>

                        <p>
                            Access the administrative dashboard
                            and manage the platform.
                        </p>

                    </div>

                </div>


                {{-- Validation Errors --}}

                @if ($errors->any())

                    <div class="alert alert-danger"
                         role="alert">

                        @foreach ($errors->all() as $error)

                            <div>{{ $error }}</div>

                        @endforeach

                    </div>

                @endif


                {{-- Login Form --}}

                <form
                    action="{{ route('admin.login.store') }}"
                    method="POST"
                    id="adminLoginForm"
                >

                    @csrf


                    {{-- Email --}}

                    <div class="login-field">

                        <div class="login-input-wrapper">

                            <i
                                data-lucide="mail"
                                class="login-input-icon"
                            ></i>

                            <input
                                type="email"
                                name="email"
                                id="email"
                                class="form-control @error('email') is-invalid @enderror"
                                value="{{ old('email') }}"
                                placeholder="Email Address"
                                aria-label="Email Address"
                                autocomplete="username"
                                required
                            >

                        </div>

                    </div>


                    {{-- Password --}}

                    <div class="login-field">

                        <div class="login-input-wrapper">

                            <i
                                data-lucide="lock-keyhole"
                                class="login-input-icon"
                            ></i>

                            <input
                                type="password"
                                name="password"
                                id="password"
                                class="form-control @error('password') is-invalid @enderror"
                                placeholder="Password"
                                aria-label="Password"
                                autocomplete="current-password"
                                required
                            >

                            <button
                                type="button"
                                class="login-password-toggle"
                                id="togglePassword"
                                aria-label="Show password"
                                aria-pressed="false"
                            >

                                <span id="showPasswordIcon">

                                    <i data-lucide="eye"></i>

                                </span>

                                <span
                                    id="hidePasswordIcon"
                                    class="d-none"
                                >

                                    <i data-lucide="eye-off"></i>

                                </span>

                            </button>

                        </div>

                    </div>


                    {{-- Remember Me --}}

                    <div class="login-options">

                        <div class="form-check">

                            <input
                                type="checkbox"
                                name="remember"
                                id="remember"
                                value="1"
                                class="form-check-input"
                                @checked(old('remember'))
                            >

                            <label
                                for="remember"
                                class="form-check-label"
                            >
                                Remember me
                            </label>

                        </div>

                        @if (Route::has('password.request'))

                            <a href="{{ route('password.request') }}">

                                Forgot Password?

                            </a>

                        @endif

                    </div>


                    {{-- Login Button --}}

                    <button
                        type="submit"
                        class="login-submit"
                        id="loginButton"
                    >

                        <span id="loginArrow">

                            <i data-lucide="log-in"></i>

                        </span>

                        <span id="loginButtonText">

                            Login to Dashboard

                        </span>

                        <span
                            id="loginSpinner"
                            class="spinner-border spinner-border-sm d-none"
                            aria-hidden="true"
                        ></span>

                    </button>

                </form>

            </div>


            {{-- Original Bottom Decoration --}}

            <div class="login-decoration"
                 aria-hidden="true">

                <img
                    src="{{ asset('images/auth/login-decoration.png') }}"
                    alt=""
                >

            </div>

        </section>


        {{-- Bottom Green and Gold Waves --}}

        <div class="login-waves"
             aria-hidden="true">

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

</body>

</html>