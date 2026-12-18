import {
    apiRequest,
    getCurrentUser,
    logout
} from "./api.js";


// Profile elements

const profileForm = document.getElementById("profile-form");

const fullNameInput = document.getElementById("full-name");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");

const saveButton = document.getElementById("save-button");
const saveFeedback = document.getElementById("save-feedback");

const nameError = document.getElementById("name-error");
const emailError = document.getElementById("email-error");
const phoneError = document.getElementById("phone-error");


// Booking elements

const bookingList = document.getElementById("booking-list");

const bookingDialog = document.getElementById("booking-dialog");
const dialogTitle = document.getElementById("dialog-title");
const dialogContent = document.getElementById("dialog-content");

const closeDialogButton = document.getElementById("close-dialog");
const doneButton = document.getElementById("dialog-done");

const pageShell = document.querySelector(".page-shell");


// Application state

let currentUser = null;
let bookings = [];
let activeDialogRequest = 0;


// Protect page during initialization

pageShell.style.visibility = "hidden";

saveButton.disabled = true;

fullNameInput.value = "";
emailInput.value = "";
phoneInput.value = "";

emailInput.readOnly = true;

bookingList.replaceChildren();


// Booking status configuration

const bookingStatuses = {

    pending_verification: {
        label: "Awaiting Verification",
        background: "#ffedd5",
        color: "#9a3412"
    },

    pending: {
        label: "Awaiting Approval",
        background: "#fef3c7",
        color: "#92400e"
    },

    confirmed: {
        label: "Confirmed",
        background: "#dcfce7",
        color: "#166534"
    },

    rejected: {
        label: "Rejected",
        background: "#fee2e2",
        color: "#991b1b"
    },

    cancelled: {
        label: "Cancelled",
        background: "#fee2e2",
        color: "#991b1b"
    },

    completed: {
        label: "Completed",
        background: "#dbeafe",
        color: "#1e40af"
    }

};


// General helpers

function getErrorMessage(error) {

    const errors = Object.values(
        error.errors || {}
    ).flat();

    return errors.length > 0

        ? errors.join(" ")

        : error.message || "Something went wrong.";

}

function handleUnauthorized(error) {

    if (error.status === 401) {

        window.location.replace("login.html");

        return true;

    }

    return false;

}

function showFeedback(element, message, isError = false) {

    element.textContent = message;

    element.style.color =

        isError ? "#b91c1c" : "#166534";

}

function formatPrice(value) {

    return new Intl.NumberFormat("en-US", {

        style: "currency",
        currency: "USD"

    }).format(Number(value));

}

function formatDate(value) {

    if (!value) return "—";

    return new Date(
        `${value}T00:00:00`
    ).toLocaleDateString("en-US", {

        month: "short",
        day: "numeric",
        year: "numeric"

    });

}

function getToday() {

    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
        .padStart(2, "0");

    const day = String(date.getDate())
        .padStart(2, "0");

    return `${year}-${month}-${day}`;

}

function getStatus(status) {

    return bookingStatuses[status] || {

        label: status,
        background: "#f3f4f6",
        color: "#374151"

    };

}


// Room image handling

function getRoomImage(room) {

    const fallback = "assets/images/hero_arch.jpg";

    if (!room) return fallback;

    const seededImages = [

        "classic.jpg",
        "room0.jpg",
        "room1.jpg",
        "room2.jpg"

    ];

    const filename = (room.image_path || "")
        .replace(/^\/+/, "");

    if (seededImages.includes(filename)) {

        return `assets/images/${filename}`;

    }

    if (room.image_url) {

        try {

            const url = new URL(
                room.image_url,
                window.location.origin
            );

            if (url.origin === window.location.origin) {

                return url.href;

            }

        } catch {

            return fallback;

        }

    }

    return fallback;

}


// Load profile

function displayProfile(user) {

    fullNameInput.value = user.name || "";

    emailInput.value = user.email || "";

    phoneInput.value = user.phone || "";

    currentUser = user;

}

async function loadProfile() {

    const response = await apiRequest(
        "/customer/profile"
    );

    const user = response.user ||
        response.profile ||
        response.data;

    if (!user?.id) {

        throw new Error("Invalid profile response.");

    }

    displayProfile(user);

    saveButton.disabled = false;

}


// Profile validation

function validateProfile() {

    nameError.textContent = "";
    emailError.textContent = "";
    phoneError.textContent = "";

    let valid = true;

    const name = fullNameInput.value.trim();

    const phone = phoneInput.value.trim();

    const phoneDigits = phone.replace(/\D/g, "");

    if (name.length < 2 || name.length > 100) {

        nameError.textContent =
            "Please enter a valid full name.";

        valid = false;

    }

    if (

        !/^[+\d\s()-]+$/.test(phone) ||
        phoneDigits.length < 7 ||
        phoneDigits.length > 15 ||
        phone.length > 25

    ) {

        phoneError.textContent =
            "Please enter a valid phone number.";

        valid = false;

    }

    return valid;

}


// Update personal information

profileForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (saveButton.disabled || !currentUser) return;

    showFeedback(saveFeedback, "");

    if (!validateProfile()) {

        showFeedback(
            saveFeedback,
            "Please correct the highlighted fields.",
            true
        );

        return;

    }

    saveButton.disabled = true;

    saveButton.textContent = "Saving...";

    try {

        const response = await apiRequest(

            "/customer/profile",

            {

                method: "PATCH",

                body: {

                    name: fullNameInput.value.trim(),

                    phone: phoneInput.value.trim()

                }

            }

        );

        const user = response.user ||
            response.profile ||
            response.data;

        if (user?.id) {

            displayProfile(user);

        } else {

            await loadProfile();

        }

        showFeedback(

            saveFeedback,

            "Changes saved successfully!"

        );

    } catch (error) {

        if (handleUnauthorized(error)) return;

        nameError.textContent =
            error.errors?.name?.[0] || "";

        phoneError.textContent =
            error.errors?.phone?.[0] || "";

        showFeedback(

            saveFeedback,

            getErrorMessage(error),

            true

        );

    } finally {

        saveButton.disabled = false;

        saveButton.textContent = "Save Changes";

    }

});


// Clear errors while typing

fullNameInput.addEventListener("input", () => {

    nameError.textContent = "";
    saveFeedback.textContent = "";

});

phoneInput.addEventListener("input", () => {

    phoneError.textContent = "";
    saveFeedback.textContent = "";

});


// Sidebar navigation

const sectionLinks = document.querySelectorAll(
    "[data-section-link]"
);

function activateSection(link) {

    const target = document.getElementById(
        link.dataset.sectionLink
    );

    if (!target) return;

    document.querySelectorAll("[data-section-link]")
        .forEach(item => {

            item.classList.remove("selected");

        });

    link.classList.add("selected");

    target.scrollIntoView({

        behavior: "smooth",
        block: "start"

    });

}

sectionLinks.forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        activateSection(link);

    });

});


// Change password section

const passwordPanel = document.createElement("section");

passwordPanel.className = "panel";

passwordPanel.id = "change-password";

passwordPanel.innerHTML = `

    <h2>Change Password</h2>

    <form id="password-form" novalidate>

        <div class="form-field">

            <label for="current-password">
                Current Password
            </label>

            <input
                type="password"
                id="current-password"
                autocomplete="current-password"
                required
            >

        </div>

        <div class="form-field">

            <label for="new-password">
                New Password
            </label>

            <input
                type="password"
                id="new-password"
                autocomplete="new-password"
                minlength="8"
                maxlength="72"
                required
            >

        </div>

        <div class="form-field">

            <label for="confirm-new-password">
                Confirm New Password
            </label>

            <input
                type="password"
                id="confirm-new-password"
                autocomplete="new-password"
                required
            >

        </div>

        <div class="form-actions">

            <button
                class="button button-primary"
                type="submit"
                id="change-password-button">

                Change Password

            </button>

            <span
                id="password-feedback"
                class="form-feedback"
                role="status">
            </span>

        </div>

    </form>

`;

document.getElementById("personal-information")
    .after(passwordPanel);


// Add password section to sidebar

const passwordLink = document.createElement("a");

passwordLink.className = "side-link";

passwordLink.href = "#change-password";

passwordLink.dataset.sectionLink = "change-password";

passwordLink.textContent = "Change Password";

document.querySelector(".sidebar")
    .insertBefore(

        passwordLink,

        document.querySelector(".account-photo")

    );

passwordLink.addEventListener("click", event => {

    event.preventDefault();

    activateSection(passwordLink);

});


// Password elements

const passwordForm = document.getElementById(
    "password-form"
);

const currentPasswordInput = document.getElementById(
    "current-password"
);

const newPasswordInput = document.getElementById(
    "new-password"
);

const confirmPasswordInput = document.getElementById(
    "confirm-new-password"
);

const changePasswordButton = document.getElementById(
    "change-password-button"
);

const passwordFeedback = document.getElementById(
    "password-feedback"
);

changePasswordButton.disabled = true;


// Change password

passwordForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (changePasswordButton.disabled || !currentUser) return;

    showFeedback(passwordFeedback, "");

    const currentPassword =
        currentPasswordInput.value;

    const newPassword =
        newPasswordInput.value;

    const confirmPassword =
        confirmPasswordInput.value;

    if (!currentPassword) {

        showFeedback(

            passwordFeedback,

            "Enter your current password.",

            true

        );

        return;

    }

    if (

        newPassword.length < 8 ||

        new TextEncoder()
            .encode(newPassword).length > 72

    ) {

        showFeedback(

            passwordFeedback,

            "Password must contain at least 8 characters and at most 72 bytes.",

            true

        );

        return;

    }

    if (currentPassword === newPassword) {

        showFeedback(

            passwordFeedback,

            "The new password must be different from the current password.",

            true

        );

        return;

    }

    if (newPassword !== confirmPassword) {

        showFeedback(

            passwordFeedback,

            "Passwords do not match.",

            true

        );

        return;

    }

    changePasswordButton.disabled = true;

    changePasswordButton.textContent = "Updating...";

    try {

        await apiRequest(

            "/customer/profile/password",

            {

                method: "PATCH",

                body: {

                    current_password: currentPassword,

                    password: newPassword,

                    password_confirmation: confirmPassword

                }

            }

        );

        passwordForm.reset();

        alert(
            "Password changed successfully. Please log in again."
        );

        window.location.replace("login.html");

    } catch (error) {

        if (handleUnauthorized(error)) return;

        showFeedback(

            passwordFeedback,

            getErrorMessage(error),

            true

        );

    } finally {

        changePasswordButton.disabled = false;

        changePasswordButton.textContent =
            "Change Password";

    }

});


// Display booking history

function displayBookings(items) {

    bookingList.replaceChildren();

    if (items.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "You have not made any reservations yet.";

        const link = document.createElement("a");

        link.href = "reservation.html";

        link.className = "button button-primary";

        link.textContent = "Make a Reservation";

        link.style.display = "inline-block";

        link.style.marginTop = "15px";

        bookingList.append(message, link);

        return;

    }

    items.forEach(booking => {

        const article = document.createElement("article");

        article.className = "booking-row";

        article.innerHTML = `

            <img class="room-photo">

            <div class="booking-info">

                <h3></h3>

                <p class="booking-dates"></p>

                <p class="booking-duration"></p>

                <p class="booking-reference"></p>

            </div>

            <span class="status"></span>

            <button
                class="button button-outline details-button"
                type="button">

                View Details

            </button>

        `;

        const image = article.querySelector(".room-photo");

        image.alt = booking.room?.name || "Hotel room";

        image.onerror = () => {

            image.onerror = null;

            image.src = "assets/images/hero_arch.jpg";

        };

        image.src = getRoomImage(booking.room);

        article.querySelector("h3").textContent =

            booking.room?.name || `Room ${booking.room_id}`;

        article.querySelector(".booking-dates").textContent =

            `${formatDate(booking.check_in)} – ${formatDate(booking.check_out)}`;

        article.querySelector(".booking-duration").textContent =

            `${booking.nights} Nights · ${booking.guest_count} Guests`;

        article.querySelector(".booking-reference").textContent =

            booking.booking_reference;

        const status = getStatus(booking.status);

        const badge = article.querySelector(".status");

        badge.textContent = status.label;

        badge.style.backgroundColor = status.background;

        badge.style.color = status.color;

        const button = article.querySelector(".details-button");

        button.dataset.booking = booking.id;

        bookingList.appendChild(article);

    });

}


// Load booking history

async function loadBookings() {

    bookingList.textContent = "Loading reservations...";

    try {

        const response = await apiRequest(
            "/customer/bookings"
        );

        if (!Array.isArray(response.bookings)) {

            throw new Error("Invalid bookings response.");

        }

        bookings = response.bookings;

        displayBookings(bookings);

    } catch (error) {

        if (handleUnauthorized(error)) return;

        bookingList.replaceChildren();

        const message = document.createElement("p");

        message.textContent = getErrorMessage(error);

        const retry = document.createElement("button");

        retry.className = "button button-outline";

        retry.textContent = "Retry";

        retry.addEventListener("click", loadBookings);

        bookingList.append(message, retry);

    }

}


// Check cancellation eligibility

function canCancelBooking(booking) {

    const cancellableStatuses = [

        "pending_verification",
        "pending",
        "confirmed"

    ];

    return (

        cancellableStatuses.includes(booking.status) &&

        booking.check_in > getToday() &&

        booking.payment?.status !== "paid"

    );

}


// Create detail row

function appendDetail(label, value) {

    const paragraph = document.createElement("p");

    const strong = document.createElement("strong");

    strong.textContent = `${label}: `;

    paragraph.append(

        strong,

        document.createTextNode(value ?? "—")

    );

    dialogContent.appendChild(paragraph);

}


// Display reservation details

function displayBookingDetails(booking) {

    dialogTitle.textContent =

        booking.room?.name || "Booking Details";

    dialogContent.replaceChildren();

    const details = [

        ["Booking Reference", booking.booking_reference],

        ["Room", booking.room?.name || booking.room_id],

        ["Room Number", booking.room?.room_number],

        ["Guest Name", booking.guest_name],

        ["Guest Email", booking.guest_email],

        ["Guest Phone", booking.guest_phone],

        ["Check-in", formatDate(booking.check_in)],

        ["Check-out", formatDate(booking.check_out)],

        ["Duration", `${booking.nights} Nights`],

        ["Guests", booking.guest_count],

        ["Status", getStatus(booking.status).label],

        ["Rate", `${formatPrice(booking.price_per_night)} / night`],

        ["Total", formatPrice(booking.total_amount)],

        ["Payment Method", "Pay at the hotel"]

    ];

    if (booking.payment) {

        details.push([

            "Payment Status",

            booking.payment.status === "paid"

                ? "Paid"

                : "Pending"

        ]);

    }

    details.forEach(([label, value]) => {

        appendDetail(label, value);

    });

    const feedback = document.createElement("p");

    feedback.setAttribute("role", "status");

    feedback.style.marginTop = "15px";

    dialogContent.appendChild(feedback);


    // Resume booking verification

    if (booking.status === "pending_verification") {

        const verifyButton = document.createElement("a");

        verifyButton.className = "button button-primary";

        verifyButton.textContent = "Verify Reservation";

        verifyButton.href =

            `reservation.html?booking_id=${encodeURIComponent(booking.id)}`;

        verifyButton.style.display = "inline-block";

        verifyButton.style.marginTop = "15px";

        verifyButton.style.marginRight = "10px";

        dialogContent.appendChild(verifyButton);

    }


    // Cancel reservation

    if (canCancelBooking(booking)) {

        const cancelButton = document.createElement("button");

        cancelButton.className = "button button-outline";

        cancelButton.type = "button";

        cancelButton.textContent = "Cancel Reservation";

        cancelButton.style.color = "#b91c1c";

        cancelButton.style.marginTop = "15px";

        cancelButton.addEventListener("click", async () => {

            if (cancelButton.disabled) return;

            const confirmed = window.confirm(

                "Are you sure you want to cancel this reservation?"

            );

            if (!confirmed) return;

            cancelButton.disabled = true;

            cancelButton.textContent = "Cancelling...";

            const requestId = activeDialogRequest;

            try {

                await apiRequest(

                    `/customer/bookings/${booking.id}/cancel`,

                    {

                        method: "PATCH"

                    }

                );

                if (requestId === activeDialogRequest) {

                    closeDialog();

                }

                await loadBookings();

                alert("Reservation cancelled successfully.");

            } catch (error) {

                if (handleUnauthorized(error)) return;

                showFeedback(

                    feedback,

                    getErrorMessage(error),

                    true

                );

            } finally {

                cancelButton.disabled = false;

                cancelButton.textContent =
                    "Cancel Reservation";

            }

        });

        dialogContent.appendChild(cancelButton);

    }

}


// Open reservation details

async function openBookingDetails(bookingId) {

    const requestId = ++activeDialogRequest;

    dialogTitle.textContent = "Booking Details";

    dialogContent.textContent = "Loading reservation...";

    if (!bookingDialog.open) {

        bookingDialog.showModal();

    }

    try {

        const response = await apiRequest(

            `/customer/bookings/${bookingId}`

        );

        if (requestId !== activeDialogRequest) return;

        if (!response.booking) {

            throw new Error("Reservation not found.");

        }

        displayBookingDetails(response.booking);

    } catch (error) {

        if (handleUnauthorized(error)) return;

        if (requestId !== activeDialogRequest) return;

        dialogContent.textContent = getErrorMessage(error);

    }

}


// Booking button events

bookingList.addEventListener("click", event => {

    const button = event.target.closest(".details-button");

    if (!button) return;

    openBookingDetails(button.dataset.booking);

});


// Close booking dialog

function closeDialog() {

    if (bookingDialog.open) {

        bookingDialog.close();

    }

}

bookingDialog.addEventListener("close", () => {

    activeDialogRequest++;

});

closeDialogButton.addEventListener("click", closeDialog);

doneButton.addEventListener("click", closeDialog);

bookingDialog.addEventListener("click", event => {

    if (event.target === bookingDialog) {

        closeDialog();

    }

});


// Logout button

const logoutButton = document.querySelector(".nav-dot");

logoutButton.className = "button button-outline";

logoutButton.textContent = "Logout";

logoutButton.addEventListener("click", async () => {

    if (logoutButton.disabled) return;

    logoutButton.disabled = true;

    logoutButton.textContent = "Logging out...";

    try {

        await logout();

        window.location.replace("index.html");

    } catch (error) {

        if (handleUnauthorized(error)) return;

        alert(getErrorMessage(error));

    } finally {

        logoutButton.disabled = false;

        logoutButton.textContent = "Logout";

    }

});


// Account email verification notice

function displayVerificationNotice() {

    if (currentUser.email_verified_at) return;

    const notice = document.createElement("p");

    notice.style.color = "#92400e";

    notice.style.marginBottom = "20px";

    notice.textContent =

        "Your email address has not been verified. ";

    const link = document.createElement("a");

    link.href = "register.html?mode=verify";

    link.textContent = "Verify Email";

    notice.appendChild(link);

    profileForm.before(notice);

}


// Initialize account page

async function initializeAccountPage() {

    try {

        const response = await getCurrentUser();

        currentUser = response.user;

        if (!currentUser) {

            window.location.replace("login.html");

            return;

        }

        if (currentUser.role === "admin") {

            window.location.replace("admin/dashboard.html");

            return;

        }

        if (currentUser.role !== "customer") {

            window.location.replace("index.html");

            return;

        }

        displayProfile(currentUser);

        displayVerificationNotice();

        pageShell.style.visibility = "visible";

        changePasswordButton.disabled = false;

        await Promise.all([

            loadProfile().catch(error => {

                if (handleUnauthorized(error)) return;

                showFeedback(

                    saveFeedback,

                    getErrorMessage(error),

                    true

                );

            }),

            loadBookings()

        ]);

        const params = new URLSearchParams(

            window.location.search

        );

        if (params.get("tab") === "bookings") {

            const link = document.querySelector(

                '[data-section-link="my-bookings"]'

            );

            if (link) activateSection(link);

        }

    } catch (error) {

        if (handleUnauthorized(error)) return;

        alert(getErrorMessage(error));

        pageShell.replaceChildren();

        const message = document.createElement("p");

        message.textContent =

            "Unable to load your account. Please refresh the page.";

        pageShell.appendChild(message);

        pageShell.style.visibility = "visible";

    }

}

initializeAccountPage();
