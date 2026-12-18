import {
    register,
    verifyEmail,
    resendVerificationCode,
    getCurrentUser,
    ApiError
} from "./api.js";

document.addEventListener("DOMContentLoaded", async () => {

    // =========================================
    // 1. REGISTRATION ELEMENTS
    // =========================================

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


    // =========================================
    // 2. VERIFICATION ELEMENTS
    // =========================================

    const verificationForm =
        document.getElementById("verification-form");

    const verificationEmail =
        document.getElementById("verification-email");

    const codeInputs = Array.from(
        document.querySelectorAll(
            ".verification-code-boxes .code-digit"
        )
    );

    const codeError = document.getElementById("code-error");

    const verifyButton = document.getElementById("verify-submit");
    const resendButton = document.getElementById("resend-code");

    const verificationMessage =
        document.getElementById("verification-message");

    const countdown =
        document.getElementById("verification-countdown");

    const heading =
        document.querySelector(".register-heading h1");

    const subtitle =
        document.querySelector(".register-heading p");

    const loginPrompt =
        document.querySelector(".login-prompt");

    let expiryTime = null;
    let resendTime = 0;
    let timer = null;
    let verificationBusy = false;


    // =========================================
    // 3. PASSWORD REGULAR EXPRESSION
    // =========================================

    const passwordRegex =
        /^(?=[^\n]*[0-9])(?=[^\n]*[\p{P}\p{S}])[^\n]{8,}(?![\s\S])/u;


    // =========================================
    // 4. PASSWORD VISIBILITY ICONS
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

    const passwordToggles = Array.from(
        document.querySelectorAll(".password-toggle")
    );

    function setPasswordVisibility(button, visible) {

        const input = document.getElementById(
            button.dataset.passwordTarget
        );

        input.type = visible ? "text" : "password";

        button.innerHTML = visible ? eyeOffIcon : eyeIcon;

        const label = visible
            ? "Hide password"
            : "Show password";

        button.setAttribute("aria-label", label);

        button.setAttribute(
            "aria-pressed",
            String(visible)
        );

        button.title = label;

    }

    passwordToggles.forEach(button => {

        setPasswordVisibility(button, false);

        button.addEventListener("click", () => {

            const input = document.getElementById(
                button.dataset.passwordTarget
            );

            setPasswordVisibility(
                button,
                input.type === "password"
            );

        });

    });


    // =========================================
    // 5. PASSWORD VALIDATION
    // =========================================

    function passwordValidationMessage(value) {

        if (!value) {

            return "Please enter a password.";

        }

        if (Array.from(value).length < 8) {

            return "Password must contain at least 8 characters.";

        }

        if (new TextEncoder().encode(value).length > 72) {

            return "Password must not exceed 72 bytes.";

        }

        if (value.includes("\0")) {

            return "Password contains an invalid character.";

        }

        if (!/[0-9]/.test(value)) {

            return "Password must contain at least one number.";

        }

        if (!/[\p{P}\p{S}]/u.test(value)) {

            return "Password must contain at least one special character.";

        }

        if (!passwordRegex.test(value)) {

            return "Password does not meet the required format.";

        }

        return "";

    }


    // Display password errors

    function setPasswordError(input, element, text) {

        element.textContent = text;

        input.setAttribute(
            "aria-invalid",
            String(Boolean(text))
        );

    }


    // =========================================
    // 6. LIVE PASSWORD REQUIREMENTS
    // =========================================

    function updatePasswordRequirements() {

        const value = password.value;

        const rules = {

            length: Array.from(value).length >= 8,

            number: /[0-9]/.test(value),

            symbol: /[\p{P}\p{S}]/u.test(value)

        };

        document.querySelectorAll(
            "#password-requirements [data-rule]"
        ).forEach(item => {

            const valid = rules[item.dataset.rule];

            item.classList.toggle("valid", valid);

            item.classList.toggle(
                "invalid",
                value.length > 0 && !valid
            );

            item.querySelector("span").textContent =

                valid
                    ? "✓"
                    : value.length
                        ? "✕"
                        : "○";

        });

    }


    // =========================================
    // 7. PASSWORD CONFIRMATION
    // =========================================

    function confirmationValidationMessage() {

        if (!confirmPassword.value) {

            return "Please confirm your password.";

        }

        return password.value === confirmPassword.value

            ? ""

            : "Passwords do not match.";

    }


    // =========================================
    // 8. VERIFICATION CODE ERROR HANDLING
    // =========================================

    function setCodeError(text) {

        codeError.textContent = text;

        codeInputs.forEach(input => {

            input.setAttribute(
                "aria-invalid",
                String(Boolean(text))
            );

        });

    }


    // Clear all verification boxes

    function clearCode() {

        codeInputs.forEach(input => {

            input.value = "";

        });

        setCodeError("");

    }


    // Focus selected verification box

    function focusCode(index = 0) {

        const input = codeInputs[index];

        if (input && !input.disabled) {

            input.focus();

            input.select();

        }

    }


    // Collect the six-digit verification code

    function getVerificationCode() {

        if (!codeInputs.every(
            input => /^[0-9]$/.test(input.value)
        )) {

            return "";

        }

        return codeInputs
            .map(input => input.value)
            .join("");

    }


    // =========================================
    // 9. DISTRIBUTE VERIFICATION DIGITS
    // =========================================

    function distributeDigits(text, index) {

        const digits = String(text)
            .replace(/[^0-9]/g, "");

        if (!digits) return;

        // A complete pasted code replaces all six boxes.

        const start = digits.length >= 6 ? 0 : index;

        const values = digits.slice(
            0,
            codeInputs.length - start
        );

        Array.from(values).forEach((digit, offset) => {

            codeInputs[start + offset].value = digit;

        });

        focusCode(
            Math.min(
                start + values.length,
                codeInputs.length - 1
            )
        );

        setCodeError("");

    }


    // =========================================
    // 10. VERIFICATION BOX EVENTS
    // =========================================

    codeInputs.forEach((input, index) => {

        input.addEventListener("focus", () => {

            input.select();

        });


        // Accept numbers only

        input.addEventListener("input", event => {

            const value = input.value
                .replace(/[^0-9]/g, "");

            if (!value) {

                input.value = "";

                setCodeError("");

                return;

            }

            // Replace the previous digit when typing

            if (
                event.inputType === "insertText" &&
                /^[0-9]$/.test(event.data || "")
            ) {

                distributeDigits(event.data, index);

            } else {

                distributeDigits(value, index);

            }

        });


        // Paste support

        input.addEventListener("paste", event => {

            event.preventDefault();

            distributeDigits(
                event.clipboardData?.getData("text") || "",
                index
            );

        });


        // Keyboard navigation

        input.addEventListener("keydown", event => {

            if (
                event.key === "Backspace" &&
                !input.value &&
                index > 0
            ) {

                event.preventDefault();

                codeInputs[index - 1].value = "";

                focusCode(index - 1);

                setCodeError("");

            } else if (
                event.key === "ArrowLeft" &&
                index > 0
            ) {

                event.preventDefault();

                focusCode(index - 1);

            } else if (
                event.key === "ArrowRight" &&
                index < codeInputs.length - 1
            ) {

                event.preventDefault();

                focusCode(index + 1);

            }

        });

    });


    // =========================================
    // 11. REGISTRATION VALIDATION
    // =========================================

    function isValidEmail(value) {

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            .test(value);

    }

    function isValidPhone(value) {

        const digits = value.replace(/\D/g, "");

        return /^[+\d\s()-]+$/.test(value)
            && digits.length >= 7
            && digits.length <= 15
            && value.length <= 25;

    }


    // Clear registration errors

    function clearErrors() {

        nameError.textContent = "";

        emailError.textContent = "";

        phoneError.textContent = "";

        setPasswordError(
            password,
            passwordError,
            ""
        );

        setPasswordError(
            confirmPassword,
            confirmError,
            ""
        );

        termsError.textContent = "";

        message.textContent = "";

    }


    // Validate complete registration form

    function validateForm() {

        clearErrors();

        let valid = true;

        const nameValue = fullName.value.trim();

        const emailValue = email.value.trim();

        const phoneValue = phone.value.trim();

        const passwordValue = password.value;


        // Full name

        if (
            nameValue.length < 2 ||
            nameValue.length > 100
        ) {

            nameError.textContent =

                "Name must contain between 2 and 100 characters.";

            valid = false;

        }


        // Email address

        if (
            !isValidEmail(emailValue) ||
            emailValue.length > 255
        ) {

            emailError.textContent =

                "Please enter a valid email address.";

            valid = false;

        }


        // Phone number

        if (!isValidPhone(phoneValue)) {

            phoneError.textContent =

                "Please enter a valid phone number.";

            valid = false;

        }


        // Password and confirmation

        const passwordProblem =
            passwordValidationMessage(passwordValue);

        const confirmationProblem =
            confirmationValidationMessage();

        setPasswordError(

            password,

            passwordError,

            passwordProblem

        );

        setPasswordError(

            confirmPassword,

            confirmError,

            confirmationProblem

        );

        updatePasswordRequirements();

        if (passwordProblem || confirmationProblem) {

            valid = false;

        }


        // Terms and conditions

        if (!terms.checked) {

            termsError.textContent =

                "You must agree to continue.";

            valid = false;

        }

        return valid;

    }


    // =========================================
    // 12. BACKEND REGISTRATION ERRORS
    // =========================================

    function displayRegistrationErrors(error) {

        if (error instanceof ApiError) {

            const errors = error.errors;

            nameError.textContent =
                errors.name?.[0] || "";

            emailError.textContent =
                errors.email?.[0] || "";

            phoneError.textContent =
                errors.phone?.[0] || "";

            setPasswordError(

                password,

                passwordError,

                errors.password?.[0] || ""

            );

            setPasswordError(

                confirmPassword,

                confirmError,

                errors.password_confirmation?.[0] || ""

            );

            message.textContent = error.message;

        } else {

            message.textContent =

                "Unable to connect to the server.";

        }

    }


    // =========================================
    // 13. VERIFICATION COUNTDOWN
    // =========================================

    function updateTimers() {

        const now = Date.now();

        const resendRemaining = Math.max(

            0,

            Math.ceil((resendTime - now) / 1000)

        );

        if (expiryTime !== null) {

            const remaining = Math.max(

                0,

                Math.ceil((expiryTime - now) / 1000)

            );

            const minutes = Math.floor(remaining / 60);

            const seconds = String(remaining % 60)
                .padStart(2, "0");

            countdown.textContent =

                remaining > 0

                    ? `Code expires in ${minutes}:${seconds}`

                    : "Your verification code has expired.";

        } else {

            countdown.textContent = "";

        }

        resendButton.disabled =

            verificationBusy || resendRemaining > 0;

        resendButton.textContent =

            resendRemaining > 0

                ? `Resend Code (${resendRemaining}s)`

                : "Resend Code";

        verifyButton.disabled =

            verificationBusy ||

            (expiryTime !== null && expiryTime <= now);

        codeInputs.forEach(input => {

            input.disabled = verificationBusy;

        });

    }


    // Start expiration and resend timers

    function startTimers(
        expiresIn = 600,
        resendAfter = 60
    ) {

        expiryTime = Date.now() + expiresIn * 1000;

        resendTime = Date.now() + resendAfter * 1000;

        clearInterval(timer);

        updateTimers();

        timer = setInterval(updateTimers, 1000);

    }


    // =========================================
    // 14. DISPLAY VERIFICATION INTERFACE
    // =========================================

    function showVerification(user, response = null) {

        form.style.display = "none";

        verificationForm.style.display = "block";

        loginPrompt.style.display = "none";

        heading.textContent = "Verify Your Email";

        subtitle.textContent =

            "Enter the six-digit verification code for your account.";

        verificationEmail.textContent = user.email;

        clearCode();

        password.value = "";

        confirmPassword.value = "";

        passwordToggles.forEach(button => {

            setPasswordVisibility(button, false);

        });

        updatePasswordRequirements();


        if (response?.verification_email_sent === true) {

            verificationMessage.textContent =

                "A verification code has been sent to your email.";

            startTimers(

                response.expires_in ?? 600,

                response.resend_after ?? 60

            );

        } else if (
            response?.verification_email_sent === false
        ) {

            verificationMessage.textContent =

                "Your account exists, but the email could not be sent. Request a new code.";

        } else {

            verificationMessage.textContent =

                "Enter your existing verification code or request a new one.";

        }

        updateTimers();

        focusCode();

    }


    // =========================================
    // 15. REGISTER CUSTOMER
    // =========================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (
            registerButton.disabled ||
            !validateForm()
        ) {

            return;

        }

        registerButton.disabled = true;

        registerButton.textContent = "Creating Account...";

        try {

            const response = await register({

                name: fullName.value.trim(),

                email: email.value.trim(),

                phone: phone.value.trim(),

                password: password.value,

                password_confirmation: confirmPassword.value

            });

            if (!response.user) {

                throw new Error(
                    "Invalid registration response."
                );

            }

            if (response.user.email_verified_at) {

                window.location.replace("index.html");

                return;

            }

            showVerification(response.user, response);

        } catch (error) {

            displayRegistrationErrors(error);

        } finally {

            registerButton.disabled = false;

            registerButton.textContent = "Register";

        }

    });


    // =========================================
    // 16. VERIFY EMAIL
    // =========================================

    verificationForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            if (
                verificationBusy ||
                verifyButton.disabled
            ) {

                return;

            }

            setCodeError("");

            verificationMessage.textContent = "";

            const code = getVerificationCode();

            if (!/^[0-9]{6}$/.test(code)) {

                setCodeError(
                    "Please enter all six digits."
                );

                const emptyIndex = codeInputs.findIndex(
                    input => !input.value
                );

                focusCode(Math.max(0, emptyIndex));

                return;

            }

            verificationBusy = true;

            verifyButton.textContent = "Verifying...";

            updateTimers();

            try {

                const response = await verifyEmail(code);

                if (!response.user?.email_verified_at) {

                    throw new Error(
                        "Email verification was not confirmed."
                    );

                }

                clearInterval(timer);

                verificationMessage.textContent =

                    "Email verified successfully.";

                window.location.replace("index.html");

            } catch (error) {

                if (error instanceof ApiError) {

                    if (error.status === 401) {

                        window.location.replace("login.html");

                        return;

                    }

                    setCodeError(

                        error.errors.code?.[0] ||

                        error.message

                    );

                } else {

                    verificationMessage.textContent =

                        "Unable to verify your email. Please try again.";

                }

            } finally {

                verificationBusy = false;

                verifyButton.textContent = "Verify Email";

                updateTimers();

            }

        }
    );


    // =========================================
    // 17. RESEND VERIFICATION CODE
    // =========================================

    resendButton.addEventListener("click", async () => {

        if (
            resendButton.disabled ||
            verificationBusy
        ) {

            return;

        }

        verificationBusy = true;

        verificationMessage.textContent = "";

        setCodeError("");

        updateTimers();

        let sent = false;

        try {

            const response =
                await resendVerificationCode();

            clearCode();

            sent = true;

            verificationMessage.textContent =

                response.message ||

                "New verification code sent.";

            startTimers(

                response.expires_in ?? 600,

                response.resend_after ?? 60

            );

        } catch (error) {

            if (error instanceof ApiError) {

                if (error.status === 401) {

                    window.location.replace("login.html");

                    return;

                }

                verificationMessage.textContent =

                    error.errors.code?.[0] ||

                    error.message;

            } else {

                verificationMessage.textContent =

                    "Unable to resend verification code.";

            }

        } finally {

            verificationBusy = false;

            updateTimers();

            if (sent) {

                focusCode();

            }

        }

    });


    // =========================================
    // 18. CLEAR FIELD ERRORS WHILE TYPING
    // =========================================

    [

        [fullName, nameError],

        [email, emailError],

        [phone, phoneError]

    ].forEach(([field, error]) => {

        field.addEventListener("input", () => {

            error.textContent = "";

            message.textContent = "";

        });

    });


    // Live password validation

    password.addEventListener("input", () => {

        updatePasswordRequirements();

        setPasswordError(

            password,

            passwordError,

            passwordValidationMessage(password.value)

        );

        if (
            confirmPassword.value ||
            confirmError.textContent
        ) {

            setPasswordError(

                confirmPassword,

                confirmError,

                confirmationValidationMessage()

            );

        }

        message.textContent = "";

    });


    // Live confirmation validation

    confirmPassword.addEventListener("input", () => {

        setPasswordError(

            confirmPassword,

            confirmError,

            confirmationValidationMessage()

        );

        message.textContent = "";

    });


    // Terms checkbox

    terms.addEventListener("change", () => {

        termsError.textContent = "";

    });

    updatePasswordRequirements();


    // =========================================
    // 19. TERMS AND PRIVACY LINKS
    // =========================================

    document.getElementById("terms-link")
        .addEventListener("click", event => {

            event.preventDefault();

            message.textContent =

                "Terms of Service page is not available yet.";

        });

    document.getElementById("privacy-link")
        .addEventListener("click", event => {

            event.preventDefault();

            message.textContent =

                "Privacy Policy page is not available yet.";

        });


    // =========================================
    // 20. RESTORE AUTHENTICATED SESSION
    // =========================================

    registerButton.disabled = true;

    const mode = new URLSearchParams(

        window.location.search

    ).get("mode");

    try {

        const response = await getCurrentUser();

        const user = response.user;

        if (!user) {

            throw new Error(
                "Invalid session response."
            );

        }


        // Redirect administrators

        if (user.role === "admin") {

            window.location.replace(
                "admin/dashboard.html"
            );

            return;

        }


        // Redirect verified customers

        if (user.email_verified_at) {

            window.location.replace("index.html");

            return;

        }


        // Restore pending account verification

        showVerification(user);

    } catch (error) {

        if (
            error instanceof ApiError &&
            error.status === 401
        ) {

            if (mode === "verify") {

                window.location.replace("login.html");

                return;

            }

            registerButton.disabled = false;

        } else {

            message.textContent =

                "Unable to check your session. Please refresh the page.";

        }

    }

});
