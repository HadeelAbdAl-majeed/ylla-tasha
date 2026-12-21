<header class="admin-navbar">

    <div class="navbar-left">

        <button
            type="button"
            class="btn-icon sidebar-toggle"
            id="sidebarToggle"
            aria-label="Toggle sidebar"
            aria-controls="adminSidebar"
            aria-expanded="false"
        >

            <i data-lucide="menu"></i>

        </button>

        {{-- Breadcrumb --}}

        <nav class="admin-breadcrumb"
             aria-label="Breadcrumb">

            <a
                href="{{ route('admin.dashboard') }}"
                aria-label="Dashboard home"
            >

                <i data-lucide="house"></i>

            </a>

            <i data-lucide="chevron-right"></i>

            <span>Admin</span>

            <i data-lucide="chevron-right"></i>

            <strong aria-current="page">
                @yield('breadcrumb', 'Dashboard')
            </strong>

        </nav>

    </div>

    <div class="navbar-right">

        {{-- Notifications --}}

        <button
            type="button"
            class="navbar-notification"
            aria-label="Notifications - coming soon"
            disabled
        >

            <i data-lucide="bell"></i>

        </button>

        <div class="navbar-separator"></div>

        {{-- Admin Profile --}}

        <div class="dropdown">

            <button
                class="admin-profile"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
                aria-label="Administrator account menu"
            >

                <div class="admin-avatar">

                    {{
                        mb_strtoupper(
                            mb_substr(
                                auth()->user()->first_name,
                                0,
                                1
                            )
                            .
                            mb_substr(
                                auth()->user()->last_name,
                                0,
                                1
                            )
                        )
                    }}

                </div>

                <div class="admin-profile-info">

                    <strong>
                        {{ auth()->user()->first_name }}
                        {{ auth()->user()->last_name }}
                    </strong>

                    <span>Administrator</span>

                </div>

                <i data-lucide="chevron-down"></i>

            </button>

            <ul class="dropdown-menu dropdown-menu-end">

                <li class="dropdown-header">

                    {{ auth()->user()->email }}

                </li>

                <li>

                    <hr class="dropdown-divider">

                </li>

                <li>

                    <form
                        action="{{ route('admin.logout') }}"
                        method="POST"
                    >

                        @csrf

                        <button
                            type="submit"
                            class="dropdown-item text-danger"
                        >

                            <i data-lucide="log-out"></i>

                            Logout

                        </button>

                    </form>

                </li>

            </ul>

        </div>

    </div>

</header>