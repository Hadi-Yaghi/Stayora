
/* =========================================
   BONJOUR BEIRUT - PAGE 05 REGISTRATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. GET FORM ELEMENTS
    // =====================================

    const form = document.getElementById("register-form");

    const fullName = document.getElementById("full-name");
    const email = document.getElementById("register-email");
    const phone = document.getElementById("phone-number");
    const password = document.getElementById("register-password");
    const confirmPassword = document.getElementById("confirm-password");
    const terms = document.getElementById("terms-checkbox");

    const nameError = document.getElementById("name-error");
    const emailError = document.getElementById("email-error");
    const phoneError = document.getElementById("phone-error");
    const passwordError = document.getElementById("password-error");
    const confirmError = document.getElementById("confirm-error");
    const termsError = document.getElementById("terms-error");

    const registerButton = document.getElementById("register-submit");
    const message = document.getElementById("register-message");

    // =====================================
    // 2. VALIDATE EMAIL
    // =====================================

    function isValidEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }

    // =====================================
    // 3. VALIDATE PHONE
    // =====================================

    function isValidPhone(value) {
        const digits = value.replace(/\D/g, "");
        return digits.length >= 7 && digits.length <= 15;
    }

    // =====================================
    // 4. CLEAR ERRORS
    // =====================================

    function clearErrors() {

        nameError.textContent = "";
        emailError.textContent = "";
        phoneError.textContent = "";
        passwordError.textContent = "";
        confirmError.textContent = "";
        termsError.textContent = "";
        message.textContent = "";

    }

    // =====================================
    // 5. FORM VALIDATION
    // =====================================

    function validateForm() {

        clearErrors();

        let valid = true;

        const nameValue = fullName.value.trim();
        const emailValue = email.value.trim();
        const phoneValue = phone.value.trim();
        const passwordValue = password.value;
        const confirmValue = confirmPassword.value;

        // FULL NAME
        if (nameValue.length < 2) {

            nameError.textContent =
                "Please enter your full name.";

            valid = false;

        }

        // EMAIL
        if (!emailValue) {

            emailError.textContent =
                "Email address is required.";

            valid = false;

        } else if (!isValidEmail(emailValue)) {

            emailError.textContent =
                "Please enter a valid email address.";

            valid = false;

        }

        // PHONE
        if (!phoneValue) {

            phoneError.textContent =
                "Phone number is required.";

            valid = false;

        } else if (!isValidPhone(phoneValue)) {

            phoneError.textContent =
                "Please enter a valid phone number.";

            valid = false;

        }

        // PASSWORD
        if (passwordValue.length < 8) {

            passwordError.textContent =
                "Password must contain at least 8 characters.";

            valid = false;

        }

        // CONFIRM PASSWORD
        if (!confirmValue) {

            confirmError.textContent =
                "Please confirm your password.";

            valid = false;

        } else if (passwordValue !== confirmValue) {

            confirmError.textContent =
                "Passwords do not match.";

            valid = false;

        }

        // TERMS
        if (!terms.checked) {

            termsError.textContent =
                "You must agree to continue.";

            valid = false;

        }

        return valid;

    }

    // =====================================
    // 6. REGISTER FORM SUBMISSION
    // =====================================

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (registerButton.disabled) return;

        if (!validateForm()) {
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "Creating Account...";

        try {

            /*
             * Backend registration is not connected yet.
             *
             * Do not store passwords in localStorage.
             * Do not pretend an account was created.
             * Connect the approved register API adapter here.
             */

            message.textContent =
                "Registration service is not connected yet. Please try again later.";

        } catch (error) {

            console.error("Registration error:", error);

            message.textContent =
                "Something went wrong. Please try again.";

        } finally {

            registerButton.disabled = false;
            registerButton.textContent = "Register";

        }

    });

    // =====================================
    // 7. CLEAR FIELD ERRORS WHILE TYPING
    // =====================================

    const fields = [
        fullName,
        email,
        phone,
        password,
        confirmPassword
    ];

    fields.forEach((field) => {

        field.addEventListener("input", () => {
            clearErrors();
        });

    });

    terms.addEventListener("change", () => {
        termsError.textContent = "";
    });

    // =====================================
    // 8. TERMS AND PRIVACY LINKS
    // =====================================

    document.getElementById("terms-link")
        .addEventListener("click", (event) => {

            event.preventDefault();

            message.textContent =
                "Terms of Service page is not available yet.";

        });

    document.getElementById("privacy-link")
        .addEventListener("click", (event) => {

            event.preventDefault();

            message.textContent =
                "Privacy Policy page is not available yet.";

        });

    console.log(
        "Bonjour Beirut Registration initialized successfully."
    );

});
