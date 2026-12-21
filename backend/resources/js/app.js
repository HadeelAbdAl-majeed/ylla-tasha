// Axios

import './bootstrap';

// Bootstrap

import 'bootstrap';

// English Fonts

import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';

// Arabic Fonts

import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';

// Icons

import 'lucide-static/font/lucide.css';

// Admin Modules

import './admin/login';
import './admin/layout';
import './admin/dashboard';
import './admin/users';
import './admin/categories';
import './admin/locations';
import './admin/businesses';
import './admin/services';
import './admin/verifications';
import './admin/bookings';

// Initialize Icons

document.addEventListener('DOMContentLoaded', () => {

    document.querySelectorAll('[data-lucide]')
        .forEach(element => {

            const name = element.dataset.lucide;

            element.classList.add(
                'icon',
                `icon-${name}`
            );

            element.setAttribute(
                'aria-hidden',
                'true'
            );

        });

});