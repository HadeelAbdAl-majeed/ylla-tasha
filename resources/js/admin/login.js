document.addEventListener('DOMContentLoaded', () => {

    const form = document.getElementById('adminLoginForm');

    if (!form) return;

    const password = document.getElementById('password');

    const togglePassword =
        document.getElementById('togglePassword');

    const showPasswordIcon =
        document.getElementById('showPasswordIcon');

    const hidePasswordIcon =
        document.getElementById('hidePasswordIcon');

    const loginButton =
        document.getElementById('loginButton');

    const loginButtonText =
        document.getElementById('loginButtonText');

    const loginSpinner =
        document.getElementById('loginSpinner');

    const loginArrow =
        document.getElementById('loginArrow');


    // Show and Hide Password

    togglePassword.addEventListener('click', () => {

        const isHidden = password.type === 'password';

        password.type = isHidden
            ? 'text'
            : 'password';

        showPasswordIcon.classList.toggle(
            'd-none',
            isHidden
        );

        hidePasswordIcon.classList.toggle(
            'd-none',
            !isHidden
        );

        togglePassword.setAttribute(
            'aria-pressed',
            String(isHidden)
        );

        togglePassword.setAttribute(
            'aria-label',
            isHidden ? 'Hide password' : 'Show password'
        );

    });


    // Loading State

    form.addEventListener('submit',
         () => {

        loginButton.disabled = true;

        loginButtonText.textContent = 'Signing in...';

        loginSpinner.classList.remove('d-none');

        loginArrow.classList.add('d-none');

    });


    // Reset Login Button

    window.addEventListener('pageshow', () => {

        loginButton.disabled = false;

        loginButtonText.textContent = 'Login to Dashboard';

        loginSpinner.classList.add('d-none');

        loginArrow.classList.remove('d-none');

    });

});