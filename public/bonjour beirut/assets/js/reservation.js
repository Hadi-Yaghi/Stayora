import {
    apiRequest,
    listRooms,
    getAvailableRooms,
    getCurrentUser,
    logout
} from "./api.js";


// Guest information

const fullName = document.getElementById("full-name");
const email = document.getElementById("email");
const phone = document.getElementById("phone");


// Stay information

const checkIn = document.getElementById("reservation-checkin");
const checkOut = document.getElementById("reservation-checkout");
const guests = document.getElementById("reservation-guests");
const roomSelect = document.getElementById("reservation-room");

const nextButton = document.querySelector(".next-button");


// Summary elements

const summaryRoom = document.querySelector(".summary-room h3");
const summaryImage = document.querySelector(".summary-room img");

const summaryGuests = document.getElementById("summary-guests");
const summarySize = document.getElementById("summary-beds");

const summaryCheckin = document.getElementById("summary-checkin");
const summaryCheckout = document.getElementById("summary-checkout");
const summaryNights = document.getElementById("summary-nights");

const summaryRate =
    document.querySelector(".summary-row:last-of-type strong");

const rateElement = Array.from(
    document.querySelectorAll(".summary-row")
).find(row =>
    row.querySelector("span")?.textContent.trim() === "Rate"
)?.querySelector("strong");

const summaryTotal =
    document.querySelector(".summary-total strong:last-child");


// Page elements

const panel = document.querySelector(".reservation-form-panel");
const formActions = document.querySelector(".form-actions");
const steps = document.querySelectorAll(".reservation-steps .step");


// Application state

let currentUser = null;
let allRooms = [];
let availableRooms = [];
let currentBooking = null;

let roomRequestId = 0;
let loadingRooms = false;
let sessionReady = false;
let verificationTimer = null;

const params = new URLSearchParams(window.location.search);


// Remove unsupported special requests

document.getElementById("special-requests")
    ?.closest(".form-field")
    ?.remove();


// Correct room selection label

document.querySelector(
    "label[for='reservation-room']"
).textContent = "Room *";


// Create general message

const formMessage = document.createElement("p");

formMessage.setAttribute("role", "status");
formMessage.setAttribute("aria-live", "polite");
formMessage.style.marginTop = "15px";
formMessage.style.marginBottom = "15px";

panel.insertBefore(formMessage, formActions);


// Save original form elements

const originalElements = Array.from(panel.children);

const originalDisplays = originalElements.map(
    element => element.style.display
);


// Create dynamic review and verification panel

const stagePanel = document.createElement("div");

stagePanel.style.display = "none";

panel.appendChild(stagePanel);


// Date helpers

function formatDate(date) {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
        .padStart(2, "0");

    const day = String(date.getDate())
        .padStart(2, "0");

    return `${year}-${month}-${day}`;

}

function nextDate(value) {

    const date = new Date(`${value}T00:00:00`);

    date.setDate(date.getDate() + 1);

    return formatDate(date);

}

function displayDate(value) {

    if (!value) return "—";

    return new Date(
        `${value}T00:00:00`
    ).toLocaleDateString("en-US", {

        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"

    });

}

function calculateNights(
    arrival = checkIn.value,
    departure = checkOut.value
) {

    if (!arrival || !departure) return 0;

    const start = Date.parse(arrival);
    const end = Date.parse(departure);

    return Math.max(
        0,
        Math.round((end - start) / 86400000)
    );

}

function validDates() {

    return Boolean(

        checkIn.value &&
        checkOut.value &&
        checkIn.value >= formatDate(new Date()) &&
        checkOut.value > checkIn.value

    );

}


// Price formatting

function formatPrice(value) {

    return new Intl.NumberFormat("en-US", {

        style: "currency",
        currency: "USD"

    }).format(Number(value));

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


// General message

function showMessage(message, isError = true) {

    formMessage.textContent = message;

    formMessage.style.color =
        isError ? "#b91c1c" : "#166534";

}


// Get selected room

function getSelectedRoom() {

    return availableRooms.find(

        room => Number(room.id) === Number(roomSelect.value)

    ) || null;

}


// Update stay summary

function renderSummary(
    room,
    arrival,
    departure,
    guestCount,
    nights,
    price,
    total
) {

    summaryRoom.textContent =
        room?.name || "Select a room";

    summaryImage.onerror = () => {

        summaryImage.onerror = null;

        summaryImage.src =
            "assets/images/hero_arch.jpg";

    };

    summaryImage.src = getRoomImage(room);

    summaryImage.alt =
        room?.name || "Hotel room";

    summaryGuests.textContent =
        `${guestCount} Guests`;

    summarySize.textContent = room

        ? `${room.size_m2} m²`

        : "—";

    summaryCheckin.textContent =
        displayDate(arrival);

    summaryCheckout.textContent =
        displayDate(departure);

    summaryNights.textContent =
        `${nights} Nights`;

    if (rateElement) {

        rateElement.textContent =
            `${formatPrice(price)} / night`;

    }

    summaryTotal.textContent =
        formatPrice(total);

}

function updateSummary() {

    const room = getSelectedRoom();

    const nights = calculateNights();

    const price = Number(
        room?.price_per_night || 0
    );

    renderSummary(

        room,
        checkIn.value,
        checkOut.value,
        Number(guests.value),
        nights,
        price,
        nights * price

    );

}


// Use authoritative reservation prices

function renderBookingSummary(booking) {

    renderSummary(

        booking.room,
        booking.check_in,
        booking.check_out,
        booking.guest_count,

        booking.nights ??
            calculateNights(
                booking.check_in,
                booking.check_out
            ),

        booking.price_per_night,
        booking.total_amount

    );

}


// Update buttons

function updateButtons() {

    nextButton.disabled =

        !sessionReady ||
        loadingRooms ||
        !getSelectedRoom();

}


// Populate room selection

function populateRooms(rooms, preferredId = "") {

    availableRooms = rooms;

    roomSelect.replaceChildren();

    roomSelect.add(

        new Option(
            "Select a room",
            ""
        )

    );

    rooms.forEach(room => {

        const label =

            `${room.name} — Room ${room.room_number} ` +
            `(${formatPrice(room.price_per_night)}/night)`;

        roomSelect.add(

            new Option(label, room.id)

        );

    });

    if (
        rooms.some(
            room => String(room.id) === String(preferredId)
        )
    ) {

        roomSelect.value = preferredId;

    }

    updateSummary();

    updateButtons();

}


// Load available rooms

async function loadAvailableRooms(
    preferredId = roomSelect.value
) {

    const requestId = ++roomRequestId;

    loadingRooms = true;

    roomSelect.disabled = true;

    updateButtons();

    showMessage("Loading rooms...", false);

    try {

        let rooms;

        if (validDates()) {

            rooms = await getAvailableRooms({

                check_in: checkIn.value,
                check_out: checkOut.value,
                guests: Number(guests.value)

            });

        } else {

            rooms = allRooms.filter(room =>

                Number(room.max_guests) >=
                Number(guests.value)

            );

        }

        if (requestId !== roomRequestId) return;

        populateRooms(rooms, preferredId);

        if (rooms.length === 0) {

            showMessage(
                "No rooms match your selected dates and guest count."
            );

        } else if (
            preferredId &&
            !rooms.some(
                room => String(room.id) === String(preferredId)
            )
        ) {

            showMessage(
                "Your previously selected room is unavailable. Please select another room."
            );

        } else {

            showMessage("");

        }

    } catch (error) {

        if (requestId !== roomRequestId) return;

        populateRooms([]);

        showMessage(
            error.message || "Unable to load available rooms."
        );

    } finally {

        if (requestId === roomRequestId) {

            loadingRooms = false;

            roomSelect.disabled = false;

            updateButtons();

        }

    }

}


// Minimum permitted dates

const today = formatDate(new Date());

checkIn.min = today;
checkOut.min = nextDate(today);


// Date change events

checkIn.addEventListener("change", () => {

    checkOut.min = nextDate(
        checkIn.value || today
    );

    if (
        checkOut.value &&
        checkOut.value < checkOut.min
    ) {

        checkOut.value = "";

    }

    loadAvailableRooms();

});

checkOut.addEventListener("change", () => {

    loadAvailableRooms();

});

guests.addEventListener("change", () => {

    loadAvailableRooms();

});

roomSelect.addEventListener("change", () => {

    updateSummary();

    updateButtons();

});


// Validate reservation information

function validateReservation() {

    showMessage("");

    if (
        fullName.value.trim().length < 2 ||
        fullName.value.trim().length > 100
    ) {

        showMessage("Please enter a valid full name.");

        return false;

    }

    if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            email.value.trim()
        ) ||
        email.value.trim().length > 255
    ) {

        showMessage("Please enter a valid email address.");

        return false;

    }

    const phoneValue = phone.value.trim();

    const phoneDigits = phoneValue.replace(/\D/g, "");

    if (
        !/^[+\d\s()-]+$/.test(phoneValue) ||
        phoneDigits.length < 7 ||
        phoneDigits.length > 15 ||
        phoneValue.length > 25
    ) {

        showMessage("Please enter a valid phone number.");

        return false;

    }

    if (!validDates()) {

        showMessage(
            "Please select valid check-in and check-out dates."
        );

        return false;

    }

    const room = getSelectedRoom();

    if (!room) {

        showMessage("Please select an available room.");

        return false;

    }

    if (
        Number(guests.value) >
        Number(room.max_guests)
    ) {

        showMessage(
            "The selected room cannot accommodate this number of guests."
        );

        return false;

    }

    return true;

}


// Progress steps

function setStep(stepNumber) {

    steps.forEach((step, index) => {

        step.classList.toggle(
            "active",
            index + 1 === stepNumber
        );

        step.classList.toggle(
            "completed",
            index + 1 < stepNumber
        );

    });

}


// Show original form

function showOriginalForm() {

    originalElements.forEach((element, index) => {

        element.style.display =
            originalDisplays[index];

    });

    stagePanel.style.display = "none";

    stagePanel.replaceChildren();

    setStep(1);

}


// Show dynamic panel

function showStage(stepNumber) {

    originalElements.forEach(element => {

        element.style.display = "none";

    });

    stagePanel.style.display = "block";

    stagePanel.replaceChildren();

    setStep(stepNumber);

}


// Create reusable button

function createButton(text) {

    const button = document.createElement("button");

    button.type = "button";

    button.className = "next-button";

    button.textContent = text;

    button.style.marginTop = "15px";

    return button;

}


// Create message element

function createStatus() {

    const message = document.createElement("p");

    message.setAttribute("role", "status");

    message.setAttribute("aria-live", "polite");

    message.style.marginTop = "15px";

    return message;

}


// Display backend errors

function getErrorMessage(error) {

    const errors = Object.values(
        error.errors || {}
    ).flat();

    return errors.length > 0

        ? errors.join(" ")

        : error.message || "Something went wrong.";

}


// Review reservation

function showReview(payload) {

    showStage(2);

    const title = document.createElement("h2");

    title.textContent = "Review Your Stay";

    const details = document.createElement("div");

    const room = getSelectedRoom();

    const information = [

        ["Guest", payload.guest_name],
        ["Email", payload.guest_email],
        ["Phone", payload.guest_phone],
        ["Room", room.name],
        ["Check-in", displayDate(payload.check_in)],
        ["Check-out", displayDate(payload.check_out)],
        ["Guests", payload.guest_count],
        ["Payment", "Pay at the hotel"]

    ];

    information.forEach(([label, value]) => {

        const paragraph = document.createElement("p");

        paragraph.style.marginTop = "12px";

        paragraph.textContent = `${label}: ${value}`;

        details.appendChild(paragraph);

    });

    const notice = document.createElement("p");

    notice.style.marginTop = "20px";

    notice.textContent =

        "After creating your reservation, you must verify " +
        "your email code and wait for hotel approval.";

    const status = createStatus();

    const backButton = createButton("Back");

    const confirmButton = createButton(
        "Create Reservation"
    );

    backButton.style.marginRight = "10px";

    backButton.addEventListener("click", () => {

        showOriginalForm();

        loadAvailableRooms();

    });

    confirmButton.addEventListener("click", async () => {

        if (confirmButton.disabled) return;

        confirmButton.disabled = true;
        backButton.disabled = true;

        confirmButton.textContent =
            "Creating Reservation...";

        status.textContent = "";

        try {

            const response = await apiRequest(

                "/customer/bookings",

                {

                    method: "POST",
                    body: payload

                }

            );

            if (!response.booking?.id) {

                throw new Error(
                    "The reservation response could not be confirmed."
                );

            }

            currentBooking = response.booking;

            // Preserve booking ID across page refreshes

            const url = new URL(window.location.href);

            url.searchParams.set(
                "booking_id",
                currentBooking.id
            );

            window.history.replaceState(
                {},
                "",
                url
            );

            showBookingVerification(
                currentBooking,
                response
            );

        } catch (error) {

            status.textContent =
                getErrorMessage(error);

            status.style.color = "#b91c1c";

            if (error.status === 401) {

                window.location.href = "login.html";

                return;

            }

            if (
                error.status === 403 &&
                error.data?.verification_required
            ) {

                window.location.href =
                    "register.html?mode=verify";

                return;

            }

            // Avoid accidental duplicate reservations
            // when the result of the request is uncertain.

            if (!error.status || error.status >= 500) {

                status.textContent +=

                    " Check My Account before attempting another reservation.";

                confirmButton.disabled = true;

            } else {

                confirmButton.disabled = false;

            }

            confirmButton.textContent =
                "Create Reservation";

            backButton.disabled = false;

        }

    });

    stagePanel.append(

        title,
        details,
        notice,
        status,
        backButton,
        confirmButton

    );

}


// Next button

nextButton.addEventListener("click", () => {

    if (!currentUser) {

        window.location.href = "login.html";

        return;

    }

    if (currentUser.role !== "customer") {

        showMessage(
            "Only customer accounts can create reservations."
        );

        return;

    }

    if (!currentUser.email_verified_at) {

        window.location.href =
            "register.html?mode=verify";

        return;

    }

    if (!validateReservation()) return;

    const payload = {

        room_id: Number(roomSelect.value),

        guest_name: fullName.value.trim(),

        guest_email: email.value.trim(),

        guest_phone: phone.value.trim(),

        check_in: checkIn.value,

        check_out: checkOut.value,

        guest_count: Number(guests.value)

    };

    showReview(payload);

});


// Reservation verification

function showBookingVerification(
    booking,
    response = null
) {

    currentBooking = booking;

    clearInterval(verificationTimer);

    showStage(3);

    renderBookingSummary(booking);

    const title = document.createElement("h2");

    title.textContent = "Verify Your Reservation";

    const reference = document.createElement("p");

    reference.textContent =
        `Booking reference: ${booking.booking_reference}`;

    const instructions = document.createElement("p");

    instructions.style.marginTop = "15px";

    instructions.textContent =

        `Enter the six-digit verification code for ${booking.guest_email}.`;

    const field = document.createElement("div");

    field.className = "form-field";

    field.style.marginTop = "20px";

    const label = document.createElement("label");

    label.htmlFor = "booking-verification-code";

    label.textContent = "Verification Code";

    const codeInput = document.createElement("input");

    codeInput.id = "booking-verification-code";

    codeInput.type = "text";

    codeInput.maxLength = 6;

    codeInput.inputMode = "numeric";

    codeInput.autocomplete = "one-time-code";

    codeInput.placeholder = "Enter six-digit code";

    codeInput.addEventListener("input", () => {

        codeInput.value = codeInput.value

            .replace(/\D/g, "")
            .slice(0, 6);

    });

    field.append(label, codeInput);

    const countdown = document.createElement("p");

    countdown.style.marginTop = "10px";

    const status = createStatus();

    const verifyButton = createButton(
        "Verify Reservation"
    );

    const resendButton = createButton(
        "Resend Code"
    );

    resendButton.style.marginLeft = "10px";

    let busy = false;
    let expiryTime = null;
    let resendTime = 0;


    function updateTimers() {

        const now = Date.now();

        const resendRemaining = Math.max(

            0,

            Math.ceil(
                (resendTime - now) / 1000
            )

        );

        resendButton.disabled =
            busy || resendRemaining > 0;

        resendButton.textContent =
            resendRemaining > 0

                ? `Resend Code (${resendRemaining}s)`

                : "Resend Code";

        verifyButton.disabled =

            busy ||

            (
                expiryTime !== null &&
                now >= expiryTime
            );

        if (expiryTime !== null) {

            const remaining = Math.max(

                0,

                Math.ceil(
                    (expiryTime - now) / 1000
                )

            );

            const minutes = Math.floor(remaining / 60);

            const seconds = String(remaining % 60)
                .padStart(2, "0");

            countdown.textContent = remaining > 0

                ? `Code expires in ${minutes}:${seconds}`

                : "Your code has expired.";

        }

    }


    function startTimers(
        expiresIn = 600,
        resendAfter = 60
    ) {

        expiryTime =
            Date.now() + expiresIn * 1000;

        resendTime =
            Date.now() + resendAfter * 1000;

        updateTimers();

    }


    if (response?.verification_email_sent === true) {

        status.textContent =
            "Verification code sent.";

        startTimers(

            response.expires_in ?? 600,

            response.resend_after ?? 60

        );

    } else if (
        response?.verification_email_sent === false
    ) {

        status.textContent =

            "Your reservation was created, but the verification email could not be sent. Request a new code.";

    } else {

        status.textContent =

            "Enter your existing code or request a new one.";

    }


    // Verify booking

    verifyButton.addEventListener("click", async () => {

        if (busy || verifyButton.disabled) return;

        const code = codeInput.value.trim();

        if (!/^\d{6}$/.test(code)) {

            status.textContent =
                "Please enter a valid six-digit code.";

            return;

        }

        busy = true;

        verifyButton.textContent = "Verifying...";

        updateTimers();

        try {

            const result = await apiRequest(

                `/customer/bookings/${booking.id}/verify`,

                {

                    method: "POST",

                    body: { code }

                }

            );

            if (
                !result.booking ||
                result.booking.status === "pending_verification"
            ) {

                throw new Error(
                    "Reservation verification was not confirmed."
                );

            }

            clearInterval(verificationTimer);

            showBookingResult(result.booking);

        } catch (error) {

            status.textContent =
                getErrorMessage(error);

            if (error.status === 401) {

                window.location.href = "login.html";

            }

        } finally {

            busy = false;

            verifyButton.textContent =
                "Verify Reservation";

            updateTimers();

        }

    });


    // Resend booking verification code

    resendButton.addEventListener("click", async () => {

        if (busy || resendButton.disabled) return;

        busy = true;

        updateTimers();

        try {

            const result = await apiRequest(

                `/customer/bookings/${booking.id}/resend-code`,

                {

                    method: "POST"

                }

            );

            codeInput.value = "";

            status.textContent =

                result.message ||
                "New verification code sent.";

            startTimers(

                result.expires_in ?? 600,

                result.resend_after ?? 60

            );

        } catch (error) {

            status.textContent =
                getErrorMessage(error);

            if (error.status === 401) {

                window.location.href = "login.html";

            }

        } finally {

            busy = false;

            updateTimers();

        }

    });


    stagePanel.append(

        title,
        reference,
        instructions,
        field,
        countdown,
        status,
        verifyButton,
        resendButton

    );

    updateTimers();

    verificationTimer = setInterval(
        updateTimers,
        1000
    );

    codeInput.focus();

}


// Reservation result

function showBookingResult(booking) {

    currentBooking = booking;

    clearInterval(verificationTimer);

    showStage(3);

    renderBookingSummary(booking);

    const title = document.createElement("h2");

    title.textContent =

        booking.status === "pending"

            ? "Reservation Submitted Successfully"

            : "Reservation Status";

    const messages = {

        pending:

            "Your reservation is verified and awaiting administrator approval.",

        confirmed:

            "Your reservation has been confirmed.",

        cancelled:

            "Your reservation has been cancelled.",

        rejected:

            "Your reservation has been rejected.",

        completed:

            "Your reservation has been completed."

    };

    const description = document.createElement("p");

    description.style.marginTop = "15px";

    description.textContent =

        messages[booking.status] ||
        `Reservation status: ${booking.status}`;

    const reference = document.createElement("p");

    reference.style.marginTop = "15px";

    reference.textContent =

        `Booking Reference: ${booking.booking_reference}`;

    const total = document.createElement("p");

    total.style.marginTop = "15px";

    total.textContent =

        `Total Amount: ${formatPrice(booking.total_amount)}`;

    const payment = document.createElement("p");

    payment.style.marginTop = "15px";

    payment.textContent =
        "Payment Method: Pay at the hotel";

    const accountButton = createButton(
        "View My Reservations"
    );

    accountButton.addEventListener("click", () => {

        window.location.href = "account.html";

    });

    const homeButton = createButton(
        "Return Home"
    );

    homeButton.style.marginLeft = "10px";

    homeButton.addEventListener("click", () => {

        window.location.href = "index.html";

    });

    stagePanel.append(

        title,
        description,
        reference,
        total,
        payment,
        accountButton,
        homeButton

    );

}


// Navigation

function initializeNavigation() {

    if (!currentUser) return;

    const loginLink = document.querySelector(".login-link");

    const registerLink = document.querySelector(".register-link");

    loginLink.style.display = "none";

    registerLink.textContent = "Logout";

    registerLink.href = "#";

    let loggingOut = false;

    registerLink.addEventListener("click", async event => {

        event.preventDefault();

        if (loggingOut) return;

        loggingOut = true;

        registerLink.textContent = "Logging out...";

        try {

            await logout();

            window.location.replace("index.html");

        } catch (error) {

            if (error.status === 401) {

                window.location.replace("index.html");

                return;

            }

            alert(getErrorMessage(error));

        } finally {

            loggingOut = false;

            registerLink.textContent = "Logout";

        }

    });

}


// Restore existing reservation after refresh

async function restoreBooking(bookingId) {

    try {

        const response = await apiRequest(

            `/customer/bookings/${bookingId}`

        );

        const booking = response.booking;

        if (!booking) {

            throw new Error("Reservation not found.");

        }

        if (booking.status === "pending_verification") {

            showBookingVerification(booking);

        } else {

            showBookingResult(booking);

        }

        return true;

    } catch (error) {

        showMessage(getErrorMessage(error));

        return false;

    }

}


// Initialize reservation page

async function initializePage() {

    nextButton.disabled = true;

    roomSelect.disabled = true;

    roomSelect.replaceChildren(

        new Option("Loading rooms...", "")

    );

    try {

        // Retrieve authenticated customer

        try {

            const response = await getCurrentUser();

            currentUser = response.user;

        } catch (error) {

            if (error.status !== 401) {

                throw error;

            }

        }

        if (currentUser?.role === "admin") {

            window.location.replace(
                "admin/dashboard.html"
            );

            return;

        }

        initializeNavigation();

        if (currentUser) {

            fullName.value = currentUser.name || "";

            email.value = currentUser.email || "";

            phone.value = currentUser.phone || "";

        }

        sessionReady = true;


        // Restore booking verification if required

        const bookingId = params.get("booking_id");

        if (bookingId && currentUser) {

            const restored = await restoreBooking(
                bookingId
            );

            if (restored) return;

            return;

        }


        // Load active rooms

        allRooms = await listRooms();

        const maximumGuests = Math.min(

            100,

            Math.max(

                4,

                ...allRooms.map(
                    room => Number(room.max_guests)
                )

            )

        );

        for (
            let count = 5;
            count <= maximumGuests;
            count++
        ) {

            guests.add(

                new Option(
                    `${count} Guests`,
                    count
                )

            );

        }


        // Read homepage parameters

        const arrival = params.get("check_in");

        const departure = params.get("check_out");

        const guestCount = params.get("guests");

        const selectedRoomId = params.get("room_id");


        guests.value = "2";

        if (
            guestCount &&
            Number.isInteger(Number(guestCount)) &&
            Number(guestCount) >= 1 &&
            Number(guestCount) <= maximumGuests
        ) {

            guests.value = guestCount;

        }

        if (
            arrival &&
            /^\d{4}-\d{2}-\d{2}$/.test(arrival) &&
            arrival >= today
        ) {

            checkIn.value = arrival;

        }

        checkOut.min = nextDate(
            checkIn.value || today
        );

        if (
            departure &&
            /^\d{4}-\d{2}-\d{2}$/.test(departure) &&
            departure >= checkOut.min
        ) {

            checkOut.value = departure;

        }

        await loadAvailableRooms(

            selectedRoomId || ""

        );

        if (!currentUser) {

            showMessage(
                "Please log in before creating a reservation.",
                false
            );

        } else if (!currentUser.email_verified_at) {

            showMessage(
                "You must verify your account email before creating a reservation."
            );

        }

    } catch (error) {

        showMessage(getErrorMessage(error));

    } finally {

        updateButtons();

    }

}

initializePage();
