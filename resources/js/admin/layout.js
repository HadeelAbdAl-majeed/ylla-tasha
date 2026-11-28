document.addEventListener('DOMContentLoaded', () => {

    const sidebar =
        document.getElementById('adminSidebar');

    const toggle =
        document.getElementById('sidebarToggle');

    const overlay =
        document.getElementById('adminOverlay');

    if (!sidebar || !toggle || !overlay) return;


    function setSidebar(isOpen) {

        sidebar.classList.toggle(
            'is-open',
            isOpen
        );

        overlay.classList.toggle(
            'is-visible',
            isOpen
        );

        document.body.classList.toggle(
            'sidebar-open',
            isOpen
        );

        toggle.setAttribute(
            'aria-expanded',
            String(isOpen)
        );

    }


    toggle.addEventListener('click', () => {

        const isOpen =
            sidebar.classList.contains('is-open');

        setSidebar(!isOpen);

    });


    overlay.addEventListener('click', () => {

        setSidebar(false);

    });


    document.addEventListener('keydown', event => {

        if (
            event.key === 'Escape' &&
            sidebar.classList.contains('is-open')
        ) {

            setSidebar(false);

            toggle.focus();

        }

    });


    window.matchMedia('(min-width: 992px)')
        .addEventListener('change', event => {

            if (event.matches) {

                setSidebar(false);

            }

        });

});