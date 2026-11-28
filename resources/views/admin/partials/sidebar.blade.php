@php
    $menuItems = [
        [
            'label' => 'Dashboard',
            'icon' => 'layout-dashboard',
            'route' => 'admin.dashboard',
            'pattern' => 'admin.dashboard',
        ],
        [
            'label' => 'Users',
            'icon' => 'users',
            'route' => 'admin.users.index',
            'pattern' => 'admin.users.*',
        ],
        [
            'label' => 'Categories',
            'icon' => 'layers',
            'route' => 'admin.categories.index',
            'pattern' => 'admin.categories.*',
        ],
        [
            'label' => 'Locations',
            'icon' => 'map-pin',
            'route' => 'admin.locations.index',
            'pattern' => 'admin.locations.*',
        ],
        [
            'label' => 'Businesses',
            'icon' => 'building-2',
            'route' => 'admin.businesses.index',
            'pattern' => 'admin.businesses.*',
        ],
        [
            'label' => 'Services',
            'icon' => 'briefcase-business',
            'route' => 'admin.services.index',
            'pattern' => 'admin.services.*',
        ],
        [
            'label' => 'Verifications',
            'icon' => 'shield-check',
            'route' => 'admin.verifications.index',
            'pattern' => 'admin.verifications.*',
        ],
        [
            'label' => 'Bookings',
            'icon' => 'calendar-days',
            'route' => 'admin.bookings.index',
            'pattern' => 'admin.bookings.*',
        ],
    ];
@endphp

<aside class="admin-sidebar" id="adminSidebar">

    {{-- Brand --}}

    <div class="sidebar-brand">

        <a href="{{ route('admin.dashboard') }}"
           class="sidebar-brand-link">

            <img
                src="{{ asset('images/admin/dashboard/logo-sidebar.png') }}"
                alt="Ylla-Tasha"
                class="sidebar-transparent-logo"
            >

        </a>

        <span class="sidebar-portal">
            ADMIN PORTAL
        </span>

    </div>

    {{-- Main Navigation --}}

    <div class="sidebar-navigation">

        <div class="sidebar-section-title">
            MANAGEMENT
        </div>

        <nav class="sidebar-menu"
             aria-label="Admin navigation">

            @foreach ($menuItems as $item)

                @if (Route::has($item['route']))

                    <a
                        href="{{ route($item['route']) }}"
                        class="sidebar-link {{ request()->routeIs($item['pattern']) ? 'active' : '' }}"
                        @if (request()->routeIs($item['pattern']))
                            aria-current="page"
                        @endif
                    >

                        <i data-lucide="{{ $item['icon'] }}"></i>

                        <span>{{ $item['label'] }}</span>

                    </a>

                @else

                    <span
                        class="sidebar-link sidebar-link-disabled"
                        aria-disabled="true"
                    >

                        <i data-lucide="{{ $item['icon'] }}"></i>

                        <span>{{ $item['label'] }}</span>

                    </span>

                @endif

            @endforeach

        </nav>

    </div>

    {{-- Settings and Logout --}}

    <div class="sidebar-bottom">

        <div class="sidebar-bottom-menu">

            @if (Route::has('admin.settings.index'))

                <a
                    href="{{ route('admin.settings.index') }}"
                    class="sidebar-link {{ request()->routeIs('admin.settings.*') ? 'active' : '' }}"
                    @if (request()->routeIs('admin.settings.*'))
                        aria-current="page"
                    @endif
                >

                    <i data-lucide="settings"></i>

                    <span>Settings</span>

                </a>

            @else

                <span
                    class="sidebar-link sidebar-link-disabled"
                    aria-disabled="true"
                >

                    <i data-lucide="settings"></i>

                    <span>Settings</span>

                </span>

            @endif

            <form
                action="{{ route('admin.logout') }}"
                method="POST"
            >

                @csrf

                <button
                    type="submit"
                    class="sidebar-link sidebar-logout"
                >

                    <i data-lucide="log-out"></i>

                    <span>Logout</span>

                </button>

            </form>

        </div>

        {{-- Decorative Jordanian Landscape --}}

        <div class="sidebar-decoration"
             aria-hidden="true">

            <svg
                viewBox="0 0 274 120"
                xmlns="http://www.w3.org/2000/svg"
            >

                <g fill="#D9A441" opacity=".09">

                    <path d="M0 85 L45 30 L95 80 L145 18
                             L205 80 L274 35 V120 H0 Z"/>

                </g>

                <g
                    stroke="#D9A441"
                    stroke-width="1.2"
                    stroke-linejoin="round"
                    fill="none"
                    opacity=".55"
                >

                    <path d="M0 85 L45 30 L95 80 L145 18
                             L205 80 L274 35"/>

                    <path d="M0 105 Q60 85 125 105
                             T274 95"/>

                    <path d="M0 115 Q80 100 150 115
                             T274 105"/>

                    <path d="M20 96 V65 H35 V96"/>

                    <path d="M38 96 V55 H53 V96"/>

                    <path d="M56 96 V70 H71 V96"/>

                    <path d="M90 53 L137 28 L184 53 Z"/>

                    <path d="M95 58 H179 V63 H95 Z"/>

                    <path d="M101 63 V98 H111 V63"/>

                    <path d="M122 63 V98 H132 V63"/>

                    <path d="M142 63 V98 H152 V63"/>

                    <path d="M163 63 V98 H173 V63"/>

                    <path d="M94 98 H180 V103 H94 Z"/>

                    <path d="M87 103 H187 V108 H87 Z"/>

                    <path d="M133 98 V81 Q137 73 141 81 V98"/>

                    <path d="M210 96 V58 H224 V96"/>

                    <path d="M229 96 V69 H243 V96"/>

                    <path d="M207 58 H227"/>

                    <path d="M226 69 H246"/>

                </g>

            </svg>

        </div>

    </div>

</aside>