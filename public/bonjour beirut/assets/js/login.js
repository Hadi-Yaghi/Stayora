
/* =========================================
   BONJOUR BEIRUT - PAGE 04 LOGIN
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // ELEMENTS
    const loginForm = document.getElementById("login-form");
    const emailInput = document.getElementById("login-email");
    const passwordInput = document.getElementById("login-password");

    const emailError = document.getElementById("email-error");
    const passwordError = document.getElementById("password-error");

    const loginMessage = document.getElementById("login-message");
    const loginButton = document.getElementById("login-submit");

    const rememberMe = document.getElementById("remember-me");
    const forgotPassword = document.getElementById("forgot-password");

    // =====================================
    // 1. VALIDATE EMAIL
    // =====================================

    function validateEmail(email) {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailPattern.test(email);
    }

    // =====================================
    // 2. VALIDATE FORM
    // =====================================

    function validateForm() {

        let isValid = true;

        emailError.textContent = "";
        passwordError.textContent = "";
        loginMessage.textContent = "";

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (!email) {
            emailError.textContent = "Email address is required.";
            isValid = false;
        } else if (!validateEmail(email)) {
            emailError.textContent = "Please enter a valid email address.";
            isValid = false;
        }

        if (!password) {
            passwordError.textContent = "Password is required.";
            isValid = false;
        }

        return isValid;
    }

    // =====================================
    // 3. LOGIN FORM SUBMISSION
    // =====================================

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        loginButton.disabled = true;
        loginButton.textContent = "Signing In...";

        try {

            /*
              Authentication is not connected yet.

              Once the backend API contract is approved,
              this section will call the login adapter.
            */

            await new Promise(resolve => setTimeout(resolve, 500));

            loginMessage.textContent =
                "Login service is not connected yet. Please try again later.";

        } catch (error) {

            console.error("Login error:", error);

            loginMessage.textContent =
                "Something went wrong. Please try again.";

        } finally {

            loginButton.disabled = false;
            loginButton.textContent = "Log In";

        }

    });

    // =====================================
    // 4. REMEMBER ME
    // =====================================

    rememberMe.addEventListener("change", () => {

        console.log(
            "Remember me:",
            rememberMe.checked
        );

        // Never store passwords in browser storage.

    });

    // =====================================
    // 5. FORGOT PASSWORD
    // =====================================

    forgotPassword.addEventListener("click", (event) => {

        event.preventDefault();

        loginMessage.textContent =
            "Password recovery is not available yet.";

    });

    // =====================================
    // 6. CLEAR ERRORS WHILE TYPING
    // =====================================

    emailInput.addEventListener("input", () => {
        emailError.textContent = "";
        loginMessage.textContent = "";
    });

    passwordInput.addEventListener("input", () => {
        passwordError.textContent = "";
        loginMessage.textContent = "";
    });

    console.log("Bonjour Beirut Login initialized successfully.");

});
