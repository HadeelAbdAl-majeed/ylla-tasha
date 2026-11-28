<!DOCTYPE html>
<html lang="en" dir="ltr">

<head>

    <meta charset="UTF-8">

    <meta name="viewport"
          content="width=device-width, initial-scale=1.0">

    <meta name="csrf-token"
          content="{{ csrf_token() }}">

    <title>@yield('title', 'Dashboard') | Ylla-Tasha</title>

    <link rel="icon"
          type="image/png"
          href="{{ asset('images/brand/favicon.png') }}">

    @vite([
        'resources/css/app.css',
        'resources/js/app.js'
    ])

    @stack('styles')

</head>

<body class="admin-body">

    <div class="admin-wrapper">

        @include('admin.partials.sidebar')

        <div class="admin-overlay"
             id="adminOverlay">
        </div>

        <div class="admin-main">

            @include('admin.partials.navbar')

            <main class="admin-content">

                @yield('content')

            </main>

            <footer class="admin-footer">

                <span>
                    © {{ date('Y') }} Ylla-Tasha.
                    All rights reserved.
                </span>

                <span>
                    Administration Portal
                </span>

            </footer>

        </div>

    </div>

    @stack('scripts')

</body>

</html>