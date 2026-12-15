
/* =========================================
   BONJOUR BEIRUT
   PAGE 03 - MY ACCOUNT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. PROFILE ELEMENTS
    // =====================================

    const profileForm = document.getElementById("profile-form");

    const fullNameInput = document.getElementById("full-name");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("phone");

    const saveButton = document.getElementById("save-button");
    const saveFeedback = document.getElementById("save-feedback");

    const nameError = document.getElementById("name-error");
    const emailError = document.getElementById("email-error");
    const phoneError = document.getElementById("phone-error");

    const STORAGE_KEY = "bonjourBeirutProfile";

    // =====================================
    // 2. LOAD SAVED PROFILE
    // =====================================

    function loadProfile() {

        try {
            const savedProfile = localStorage.getItem(STORAGE_KEY);

            if (!savedProfile) return;

            const profile = JSON.parse(savedProfile);

            if (profile.fullName) {
                fullNameInput.value = profile.fullName;
            }

            if (profile.email) {
                emailInput.value = profile.email;
            }

            if (profile.phone) {
                phoneInput.value = profile.phone;
            }

        } catch (error) {
            console.error("Could not load profile:", error);
        }
    }

    loadProfile();

    // =====================================
    // 3. PROFILE VALIDATION
    // =====================================

    function validateProfile() {

        let isValid = true;

        nameError.textContent = "";
        emailError.textContent = "";
        phoneError.textContent = "";

        const fullName = fullNameInput.value.trim();
        const email = emailInput.value.trim();
        const phone = phoneInput.value.trim();

        if (fullName.length < 2) {
            nameError.textContent = "Please enter your full name.";
            isValid = false;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            emailError.textContent = "Please enter a valid email address.";
            isValid = false;
        }

        const phoneDigits = phone.replace(/\D/g, "");

        if (phoneDigits.length < 7 || phoneDigits.length > 15) {
            phoneError.textContent = "Please enter a valid phone number.";
            isValid = false;
        }

        return isValid;
    }

    // =====================================
    // 4. SAVE PROFILE
    // =====================================

    profileForm.addEventListener("submit", (event) => {

        event.preventDefault();

        saveFeedback.textContent = "";

        if (!validateProfile()) {
            saveFeedback.textContent = "Please correct the highlighted fields.";
            return;
        }

        const profile = {
            fullName: fullNameInput.value.trim(),
            email: emailInput.value.trim(),
            phone: phoneInput.value.trim()
        };

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(profile)
            );

            saveFeedback.textContent = "Changes saved successfully!";

        } catch (error) {

            console.error("Could not save profile:", error);

            saveFeedback.textContent =
                "Unable to save changes. Please try again.";

        }

    });

    // =====================================
    // 5. SIDEBAR NAVIGATION
    // =====================================

    const sectionLinks = document.querySelectorAll("[data-section-link]");

    sectionLinks.forEach((link) => {

        link.addEventListener("click", (event) => {

            event.preventDefault();

            const targetId = link.dataset.sectionLink;
            const target = document.getElementById(targetId);

            if (!target) return;

            sectionLinks.forEach((item) => {
                item.classList.remove("selected");
            });

            link.classList.add("selected");

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });

    });

    // =====================================
    // 6. BOOKING DATA
    // =====================================

    const bookings = {

        deluxe: {
            name: "Deluxe Room",
            reference: "BB-2025-001",
            dates: "April 14 – 17, 2025",
            nights: "3 Nights",
            guests: "2 Guests",
            status: "Confirmed",
            total: "$360"
        },

        family: {
            name: "Family Suite",
            reference: "BB-2025-002",
            dates: "May 02 – 05, 2025",
            nights: "3 Nights",
            guests: "4 Guests",
            status: "Completed",
            total: "$540"
        }

    };

    // =====================================
    // 7. BOOKING DETAILS
    // =====================================

    const bookingDialog = document.getElementById("booking-dialog");
    const dialogTitle = document.getElementById("dialog-title");
    const dialogContent = document.getElementById("dialog-content");

    const closeDialogButton = document.getElementById("close-dialog");
    const doneButton = document.getElementById("dialog-done");

    const detailButtons = document.querySelectorAll(".details-button");

    detailButtons.forEach((button) => {

        button.addEventListener("click", () => {

            const bookingId = button.dataset.booking;
            const booking = bookings[bookingId];

            if (!booking) {
                console.error("Booking not found:", bookingId);
                return;
            }

            dialogTitle.textContent = booking.name;

            dialogContent.replaceChildren();

            const details = [
                ["Booking Reference", booking.reference],
                ["Room", booking.name],
                ["Dates", booking.dates],
                ["Duration", booking.nights],
                ["Guests", booking.guests],
                ["Status", booking.status],
                ["Total", booking.total]
            ];

            details.forEach(([label, value]) => {

                const paragraph = document.createElement("p");
                const strong = document.createElement("strong");

                strong.textContent = label + ": ";
                paragraph.appendChild(strong);
                paragraph.appendChild(document.createTextNode(value));

                dialogContent.appendChild(paragraph);

            });

            if (typeof bookingDialog.showModal === "function") {
                bookingDialog.showModal();
            } else {
                alert("Booking details are unavailable in this browser.");
            }

        });

    });

    // =====================================
    // 8. CLOSE BOOKING DIALOG
    // =====================================

    function closeDialog() {

        if (bookingDialog.open) {
            bookingDialog.close();
        }

    }

    closeDialogButton.addEventListener("click", closeDialog);
    doneButton.addEventListener("click", closeDialog);

    // =====================================
    // 9. INITIALIZE PAGE
    // =====================================

    const params = new URLSearchParams(window.location.search);

    if (params.get("tab") === "bookings") {

        const bookingsLink = document.querySelector(
            '[data-section-link="my-bookings"]'
        );

        if (bookingsLink) {
            bookingsLink.click();
        }

    }

    console.log("Bonjour Beirut - My Account initialized successfully.");

});
