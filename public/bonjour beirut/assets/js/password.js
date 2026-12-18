// =========================================
// BONJOUR BEIRUT - PASSWORD COMPONENT
// =========================================

const passwordRegex =
    /^(?=.*[0-9])(?=.*[\p{P}\p{S}]).{8,}$/u;


// Password visibility icons

const eyeIcon = `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="20" height="20"
         viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="1.7"
         stroke-linecap="round"
         stroke-linejoin="round"
         aria-hidden="true">

        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7"/>

        <circle cx="12" cy="12" r="3"/>

    </svg>
`;

const eyeOffIcon = `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="20" height="20"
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
// 1. PASSWORD VISIBILITY
// =========================================

export function initializePasswordToggle(input) {

    if (!input || input.dataset.passwordToggle === "true") {
        return;
    }

    input.dataset.passwordToggle = "true";

    const wrapper = document.createElement("div");

    wrapper.className = "bb-password-wrapper";

    input.before(wrapper);

    wrapper.appendChild(input);

    const button = document.createElement("button");

    button.type = "button";

    button.className = "bb-password-toggle";

    function updateVisibility(visible) {

        input.type = visible ? "text" : "password";

        button.innerHTML = visible ? eyeOffIcon : eyeIcon;

        button.setAttribute(
            "aria-label",
            visible ? "Hide password" : "Show password"
        );

        button.setAttribute(
            "aria-pressed",
            String(visible)
        );

        button.title = visible
            ? "Hide password"
            : "Show password";

    }

    updateVisibility(false);

    button.addEventListener("click", () => {

        updateVisibility(input.type === "password");

    });

    input.form?.addEventListener("reset", () => {

        updateVisibility(false);

    });

    wrapper.appendChild(button);

}


// =========================================
// 2. INITIALIZE ALL PASSWORD FIELDS
// =========================================

export function initializePasswordToggles(root = document) {

    root.querySelectorAll('input[type="password"]')
        .forEach(initializePasswordToggle);

}


// =========================================
// 3. PASSWORD VALIDATION
// =========================================

export function validatePassword(password) {

    if (!password) {

        return "Please enter a password.";

    }

    if (Array.from(password).length < 8) {

        return "Password must contain at least 8 characters.";

    }

    if (new TextEncoder().encode(password).length > 72) {

        return "Password must not exceed 72 bytes.";

    }

    if (password.includes("\0")) {

        return "Password contains an invalid character.";

    }

    if (!/[0-9]/.test(password)) {

        return "Password must contain at least one number.";

    }

    if (!/[\p{P}\p{S}]/u.test(password)) {

        return "Password must contain at least one special character.";

    }

    if (!passwordRegex.test(password)) {

        return "Password does not meet the required format.";

    }

    return "";

}


// =========================================
// 4. PASSWORD CONFIRMATION
// =========================================

export function validatePasswordConfirmation(
    password,
    confirmation
) {

    if (!confirmation) {

        return "Please confirm your password.";

    }

    if (password !== confirmation) {

        return "Passwords do not match.";

    }

    return "";

}


// =========================================
// 5. LIVE PASSWORD REQUIREMENTS
// =========================================

export function initializePasswordRequirements(input) {

    if (!input || input.dataset.passwordRequirements === "true") {
        return;
    }

    input.dataset.passwordRequirements = "true";

    const container = document.createElement("div");

    container.className = "bb-password-requirements";

    const title = document.createElement("p");

    title.className = "bb-password-requirements-title";

    title.textContent = "Password requirements";

    container.appendChild(title);

    const requirements = [

        {
            label: "At least 8 characters",
            validate: value => Array.from(value).length >= 8
        },

        {
            label: "At least one number",
            validate: value => /[0-9]/.test(value)
        },

        {
            label: "At least one special character",
            validate: value => /[\p{P}\p{S}]/u.test(value)
        }

    ];

    const items = requirements.map(requirement => {

        const row = document.createElement("div");

        row.className = "bb-password-requirement";

        const icon = document.createElement("span");

        icon.className = "bb-requirement-icon";

        icon.setAttribute("aria-hidden", "true");

        const label = document.createElement("span");

        label.textContent = requirement.label;

        row.append(icon, label);

        container.appendChild(row);

        return {
            row,
            icon,
            validate: requirement.validate
        };

    });

    const wrapper = input.closest(".bb-password-wrapper");

    (wrapper || input).after(container);

    function updateRequirements() {

        const value = input.value;

        items.forEach(item => {

            const valid = item.validate(value);

            item.row.classList.toggle("valid", valid);

            item.row.classList.toggle(
                "invalid",
                value.length > 0 && !valid
            );

            item.icon.textContent = valid

                ? "✓"

                : value.length > 0

                    ? "✕"

                    : "○";

            item.row.setAttribute(
                "aria-label",
                `${item.row.lastElementChild.textContent}: ${valid ? "Met" : "Not met"}`
            );

        });

    }

    input.addEventListener("input", updateRequirements);

    input.form?.addEventListener("reset", () => {

        requestAnimationFrame(updateRequirements);

    });

    updateRequirements();

}
