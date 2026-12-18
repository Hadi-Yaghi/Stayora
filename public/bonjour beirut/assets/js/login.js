import { login, ApiError } from "./api.js";

document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // LOGIN ELEMENTS
    // =========================================

    const loginForm = document.getElementById("login-form");

    const emailInput = document.getElementById("login-email");
    const passwordInput = document.getElementById("login-password");

    const passwordToggle = document.getElementById("password-toggle");

    const emailError = document.getElementById("email-error");
    const passwordError = document.getElementById("password-error");

    const loginMessage = document.getElementById("login-message");
    const loginButton = document.getElementById("login-submit");

    const rememberMe = document.getElementById("remember-me");
    const forgotPassword = document.getElementById("forgot-password");

    let loginBusy = false;


    // =========================================
    // PASSWORD VISIBILITY ICONS
    // =========================================

    const eyeIcon = `

        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>

            <circle cx="12" cy="12" r="3"/>

        </svg>

    `;

    const eyeOffIcon = `

        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            <path d="M3 3l18 18"/>

            <path d="M10.6 10.6a2 2 0 002.8 2.8"/>

            <path d="M9.9 5.2A11 11 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3 4"/>

            <path d="M6.2 6.2C3.5 8.5 2 12 2 12s3.5 7 10 7a11 11 0 005.8-1.8"/>

        </svg>

    `;


    // =========================================
    // PASSWORD VISIBILITY
    // =========================================

    function setPasswordVisibility(visible) {

        passwordInput.type = visible
            ? "text"
            : "password";

        passwordToggle.innerHTML = visible
            ? eyeOffIcon
            : eyeIcon;

        const label = visible
            ? "Hide password"
            : "Show password";

        passwordToggle.setAttribute("aria-label", label);

        passwordToggle.title = label;

    }

    passwordToggle.addEventListener("click", () => {

        setPasswordVisibility(
            passwordInput.type === "password"
        );

    });

    setPasswordVisibility(false);


    // =========================================
    // EMAIL VALIDATION
    // =========================================

    function validateEmail(email) {

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
            && email.length <= 255;

    }


    // =========================================
    // ERROR HANDLING
    // =========================================

    function setFieldError(input, errorElement, message) {

        errorElement.textContent = message;

        input.setAttribute(
            "aria-invalid",
            String(Boolean(message))
        );

        input.closest(".input-wrapper")
            ?.classList.toggle(
                "invalid",
                Boolean(message)
            );

    }

    function clearErrors() {

        setFieldError(emailInput, emailError, "");

        setFieldError(passwordInput, passwordError, "");

        loginMessage.textContent = "";

        loginMessage.classList.remove("success");

    }


    // =========================================
    // FORM VALIDATION
    // =========================================

    function validateForm() {

        clearErrors();

        let isValid = true;

        const email = emailInput.value.trim();

        const password = passwordInput.value;


        // Email validation

        if (!email) {

            setFieldError(
                emailInput,
                emailError,
                "Email address is required."
            );

            isValid = false;

        } else if (!validateEmail(email)) {

            setFieldError(
                emailInput,
                emailError,
                "Please enter a valid email address."
            );

            isValid = false;

        }


        // Password validation
        // Existing passwords remain valid for login.

        if (!password) {

            setFieldError(
                passwordInput,
                passwordError,
                "Password is required."
            );

            isValid = false;

        }

        return isValid;

    }


    // =========================================
    // LOGIN FORM SUBMISSION
    // =========================================

    loginForm.addEventListener("submit", async event => {

        event.preventDefault();

        if (loginBusy || !validateForm()) {

            return;

        }

        loginBusy = true;

        loginButton.disabled = true;

        loginButton.textContent = "Signing In...";

        setPasswordVisibility(false);

        try {

            const response = await login({

                email: emailInput.value.trim(),

                password: passwordInput.value

            });

            const user = response.user;

            if (!user) {

                throw new Error(
                    "Invalid authentication response."
                );

            }

            loginMessage.textContent = "Login successful.";

            loginMessage.classList.add("success");


            // Administrator

            if (user.role === "admin") {

                window.location.replace(
                    "admin/dashboard.html"
                );

                return;

            }


            // Customer

            if (user.role === "customer") {

                if (!user.email_verified_at) {

                    window.location.replace(
                        "register.html?mode=verify"
                    );

                    return;

                }

                window.location.replace("index.html");

                return;

            }

            loginMessage.classList.remove("success");

            loginMessage.textContent =
                "Unsupported account role.";

        } catch (error) {

            loginMessage.classList.remove("success");

            if (error instanceof ApiError) {

                if (error.errors?.email) {

                    setFieldError(
                        emailInput,
                        emailError,
                        error.errors.email[0]
                    );

                }

                if (error.errors?.password) {

                    setFieldError(
                        passwordInput,
                        passwordError,
                        error.errors.password[0]
                    );

                }

                switch (error.status) {

                    case 401:

                        loginMessage.textContent =
                            "Incorrect email or password.";

                        break;

                    case 422:

                        loginMessage.textContent =
                            error.message;

                        break;

                    case 419:

                        loginMessage.textContent =
                            "Session expired. Please try again.";

                        break;

                    case 429:

                        loginMessage.textContent =
                            "Too many login attempts. Please try again later.";

                        break;

                    default:

                        loginMessage.textContent =
                            "Unable to log in. Please try again.";

                }

            } else {

                loginMessage.textContent =
                    "Unable to connect to the server.";

            }

        } finally {

            loginBusy = false;

            loginButton.disabled = false;

            loginButton.textContent = "Log In";

        }

    });


    // =========================================
    // REMEMBER ME
    // =========================================

    rememberMe.checked = false;

    rememberMe.disabled = true;

    rememberMe.title =
        "Remember me is currently unavailable.";


    // =========================================
    // FORGOT PASSWORD
    // =========================================

    forgotPassword.addEventListener("click", event => {

        event.preventDefault();

        loginMessage.classList.remove("success");

        loginMessage.textContent =
            "Password recovery is not available yet.";

    });


    // =========================================
    // CLEAR ERRORS WHILE TYPING
    // =========================================

    emailInput.addEventListener("input", () => {

        setFieldError(
            emailInput,
            emailError,
            ""
        );

        loginMessage.textContent = "";

        loginMessage.classList.remove("success");

    });

    passwordInput.addEventListener("input", () => {

        setFieldError(
            passwordInput,
            passwordError,
            ""
        );

        loginMessage.textContent = "";

        loginMessage.classList.remove("success");

    });


    // =========================================
    // RESET PASSWORD VISIBILITY
    // =========================================

    loginForm.addEventListener("reset", () => {

        setPasswordVisibility(false);

        clearErrors();

    });

    window.addEventListener("pagehide", () => {

        setPasswordVisibility(false);

    });

});
