import {
    apiRequest,
    getCurrentUser,
    logout
} from "./api.js";


// =====================================
// 1. PAGE ELEMENTS
// =====================================

const main = document.querySelector(".reservations-main");

const tabs = document.querySelectorAll(".reservation-tab");

const panels = {
    reservations: document.getElementById("reservationsPanel"),
    customers: document.getElementById("customersPanel"),
    payments: document.getElementById("paymentsPanel")
};

const adminName = document.getElementById("adminName");
const adminAvatar = document.querySelector(".admin-avatar");

const logoutLink = document.getElementById("adminLogout");

const confirmationDialog =
    document.getElementById("adminConfirmationDialog");

const confirmationTitle =
    document.getElementById("confirmationTitle");

const confirmationMessage =
    document.getElementById("confirmationMessage");

const confirmationCancel =
    document.getElementById("confirmationCancel");

const confirmationConfirm =
    document.getElementById("confirmationConfirm");

const dialogActions =
    document.getElementById("dialogActions");

const dialogFeedback =
    document.getElementById("dialogFeedback");


// =====================================
// 2. APPLICATION STATE
// =====================================

let activeTab = "reservations";

let authorized = false;
let actionInProgress = false;
let loggingOut = false;

let detailRequestId = 0;

const state = {

    reservations: {
        endpoint: "/admin/bookings",
        responseKey: "bookings",
        page: 1,
        perPage: 10,
        requestId: 0,
        timer: null
    },

    customers: {
        endpoint: "/admin/customers",
        responseKey: "customers",
        page: 1,
        perPage: 10,
        requestId: 0,
        timer: null
    },

    payments: {
        endpoint: "/admin/payments",
        responseKey: "payments",
        page: 1,
        perPage: 10,
        requestId: 0,
        timer: null
    }

};


// =====================================
// 3. STATUS CONFIGURATION
// =====================================

const bookingStatuses = {

    pending_verification: {
        label: "Awaiting Verification",
        background: "#ffedd5",
        color: "#9a3412"
    },

    pending: {
        label: "Pending",
        background: "#fef3c7",
        color: "#92400e"
    },

    confirmed: {
        label: "Confirmed",
        background: "#dcfce7",
        color: "#166534"
    },

    completed: {
        label: "Completed",
        background: "#dbeafe",
        color: "#1e40af"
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
    }

};


// =====================================
// 4. GENERAL HELPERS
// =====================================

function formatPrice(value) {

    if (value === null || value === undefined) {

        return "—";

    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(Number(value));

}

function formatDate(value) {

    if (!value) return "—";

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)

        ? new Date(`${value}T00:00:00`)

        : new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-US", {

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

function getErrorMessage(error) {

    const errors = Object.values(
        error.errors || {}
    ).flat();

    return errors.length

        ? errors.join(" ")

        : error.message || "Something went wrong.";

}

function handleAuthenticationError(error) {

    if (error.status === 401) {

        window.location.replace("../login.html");

        return true;

    }

    if (error.status === 403) {

        window.location.replace("../index.html");

        return true;

    }

    return false;

}

function showMessage(tabName, message, isError = false) {

    const element =
        document.getElementById(`${tabName}Message`);

    element.textContent = message;

    element.style.color =

        isError ? "#b91c1c" : "#166534";

}

function createCell(value) {

    const cell = document.createElement("td");

    cell.textContent = value ?? "—";

    return cell;

}

function createButton(text, handler) {

    const button = document.createElement("button");

    button.type = "button";

    button.className = "table-action";

    button.textContent = text;

    button.addEventListener("click", handler);

    return button;

}

function createBadge(label, background, color) {

    const badge = document.createElement("span");

    badge.className = "status-badge";

    badge.textContent = label;

    badge.style.backgroundColor = background;

    badge.style.color = color;

    return badge;

}

function getBookingStatus(status) {

    return bookingStatuses[status] || {

        label: status || "Unknown",
        background: "#f3f4f6",
        color: "#374151"

    };

}

function createBookingBadge(status) {

    const configuration = getBookingStatus(status);

    return createBadge(

        configuration.label,

        configuration.background,

        configuration.color

    );

}

function createPaymentBadge(status) {

    if (status === "paid") {

        return createBadge(

            "Paid",

            "#dcfce7",

            "#166534"

        );

    }

    if (status === "pending") {

        return createBadge(

            "Unpaid",

            "#fef3c7",

            "#92400e"

        );

    }

    return createBadge(

        status || "Unknown",

        "#f3f4f6",

        "#374151"

    );

}


// =====================================
// 5. ADMIN AUTHENTICATION
// =====================================

async function checkAuthentication() {

    const response = await getCurrentUser();

    const user = response.user;

    if (!user) {

        window.location.replace("../login.html");

        return null;

    }

    if (user.role !== "admin") {

        window.location.replace("../index.html");

        return null;

    }

    return user;

}


// =====================================
// 6. TAB SWITCHING
// =====================================

function activateTab(tabName, updateURL = true) {

    if (!Object.hasOwn(panels, tabName)) {

        tabName = "reservations";

    }

    activeTab = tabName;

    tabs.forEach(tab => {

        const isActive =
            tab.dataset.tab === tabName;

        tab.classList.toggle("active", isActive);

        tab.setAttribute(
            "aria-selected",
            String(isActive)
        );

    });

    Object.entries(panels).forEach(([name, panel]) => {

        const isActive = name === tabName;

        panel.hidden = !isActive;

        panel.classList.toggle("active", isActive);

    });

    if (updateURL) {

        const url = new URL(window.location.href);

        if (tabName === "reservations") {

            url.searchParams.delete("tab");

        } else {

            url.searchParams.set("tab", tabName);

        }

        window.history.replaceState({}, "", url);

    }

    if (authorized) {

        loadTable(tabName);

    }

}

tabs.forEach(tab => {

    tab.addEventListener("click", () => {

        activateTab(tab.dataset.tab);

    });

});


// =====================================
// 7. COLLECT FILTERS
// =====================================

function getFilters(tabName) {

    const config = state[tabName];

    const params = new URLSearchParams();

    params.set("page", config.page);

    params.set("per_page", config.perPage);

    function addFilter(key, elementId) {

        const element = document.getElementById(elementId);

        const value = element.value.trim();

        if (value !== "") {

            params.set(key, value);

        }

    }

    if (tabName === "reservations") {

        addFilter("search", "bookingSearch");

        addFilter("room_type", "roomFilter");

        addFilter("status", "bookingStatusFilter");

        addFilter("payment_status", "bookingPaymentFilter");

        addFilter("check_in_from", "checkInFrom");

        addFilter("check_in_to", "checkInTo");

    }

    if (tabName === "customers") {

        addFilter("search", "customerSearch");

        addFilter(
            "verification_status",
            "customerVerificationFilter"
        );

    }

    if (tabName === "payments") {

        addFilter("search", "paymentSearch");

        addFilter("status", "paymentStatusFilter");

        addFilter("booking_status", "paymentBookingFilter");

    }

    return params;

}


// =====================================
// 8. LOAD TABLE DATA
// =====================================

async function loadTable(tabName) {

    if (!authorized) return;

    const config = state[tabName];

    const requestId = ++config.requestId;

    const tableBody =

        document.getElementById(`${tabName}TableBody`);

    const countText =

        document.getElementById(`${tabName}Count`);

    const pagination =

        document.getElementById(`${tabName}Pagination`);

    tableBody.replaceChildren();

    pagination.replaceChildren();

    countText.textContent = "";

    showMessage(tabName, "Loading...");

    try {

        const filters = getFilters(tabName);

        const response = await apiRequest(

            `${config.endpoint}?${filters.toString()}`

        );

        if (requestId !== config.requestId) return;

        const items = response[config.responseKey];

        if (!Array.isArray(items) || !response.pagination) {

            throw new Error("Invalid server response.");

        }

        const page = response.pagination;

        if (
            items.length === 0 &&
            page.current_page > page.last_page
        ) {

            config.page = Math.max(1, page.last_page);

            await loadTable(tabName);

            return;

        }

        config.page = page.current_page;

        if (tabName === "reservations") {

            renderReservations(items);

        } else if (tabName === "customers") {

            renderCustomers(items);

        } else {

            renderPayments(items);

        }

        renderPagination(tabName, page);

        countText.textContent =

            page.total === 0

                ? `Showing 0 ${tabName}`

                : `Showing ${page.from}–${page.to} of ${page.total} ${tabName}`;

        showMessage(tabName, "");

    } catch (error) {

        if (requestId !== config.requestId) return;

        if (handleAuthenticationError(error)) return;

        showMessage(

            tabName,

            getErrorMessage(error),

            true

        );

        const retry = createButton(

            "Retry",

            () => loadTable(tabName)

        );

        pagination.appendChild(retry);

    }

}


// =====================================
// 9. EMPTY TABLE STATE
// =====================================

function displayEmptyTable(tableBody, columns, message) {

    const row = document.createElement("tr");

    const cell = document.createElement("td");

    cell.colSpan = columns;

    cell.textContent = message;

    row.appendChild(cell);

    tableBody.appendChild(row);

}


// =====================================
// 10. DISPLAY RESERVATIONS
// =====================================

function renderReservations(bookings) {

    const tableBody =

        document.getElementById("reservationsTableBody");

    tableBody.replaceChildren();

    if (bookings.length === 0) {

        displayEmptyTable(

            tableBody,

            8,

            "No reservations found."

        );

        return;

    }

    bookings.forEach(booking => {

        const row = document.createElement("tr");

        row.appendChild(
            createCell(booking.booking_reference)
        );


        // Customer information

        const customerCell = document.createElement("td");

        const name = document.createElement("strong");

        name.textContent =

            booking.customer?.name ||

            booking.guest_name;

        const email = document.createElement("small");

        email.textContent =

            booking.customer?.email ||

            booking.guest_email ||

            "";

        customerCell.append(name, email);

        row.appendChild(customerCell);


        // Room and dates

        row.appendChild(

            createCell(

                booking.room?.name ||

                `Room ${booking.room_id}`

            )

        );

        row.appendChild(

            createCell(formatDate(booking.check_in))

        );

        row.appendChild(

            createCell(formatDate(booking.check_out))

        );

        row.appendChild(

            createCell(formatPrice(booking.total_amount))

        );


        // Booking status

        const statusCell = document.createElement("td");

        statusCell.appendChild(

            createBookingBadge(booking.status)

        );

        row.appendChild(statusCell);


        // Booking action

        const actions = document.createElement("td");

        actions.appendChild(

            createButton(

                "View",

                () => viewReservation(booking.id)

            )

        );

        row.appendChild(actions);

        tableBody.appendChild(row);

    });

}


// =====================================
// 11. DISPLAY CUSTOMERS
// =====================================

function renderCustomers(customers) {

    const tableBody =

        document.getElementById("customersTableBody");

    tableBody.replaceChildren();

    if (customers.length === 0) {

        displayEmptyTable(

            tableBody,

            6,

            "No customers found."

        );

        return;

    }

    customers.forEach(customer => {

        const row = document.createElement("tr");

        row.appendChild(createCell(customer.name));

        row.appendChild(createCell(customer.email));

        row.appendChild(createCell(customer.phone));

        row.appendChild(

            createCell(customer.bookings_count ?? 0)

        );


        // Email verification

        const verificationCell =

            document.createElement("td");

        const verified = Boolean(

            customer.is_verified ??

            customer.email_verified_at

        );

        verificationCell.appendChild(

            verified

                ? createBadge(

                    "Verified",

                    "#dcfce7",

                    "#166534"

                )

                : createBadge(

                    "Unverified",

                    "#fef3c7",

                    "#92400e"

                )

        );

        row.appendChild(verificationCell);


        // Customer details

        const actions = document.createElement("td");

        actions.appendChild(

            createButton(

                "View Bookings",

                () => viewCustomer(customer.id)

            )

        );

        row.appendChild(actions);

        tableBody.appendChild(row);

    });

}


// =====================================
// 12. DISPLAY PAYMENTS
// =====================================

function renderPayments(payments) {

    const tableBody =

        document.getElementById("paymentsTableBody");

    tableBody.replaceChildren();

    if (payments.length === 0) {

        displayEmptyTable(

            tableBody,

            7,

            "No payments found."

        );

        return;

    }

    payments.forEach(payment => {

        const row = document.createElement("tr");

        row.appendChild(

            createCell(`#PAY-${payment.id}`)

        );

        row.appendChild(

            createCell(

                payment.booking?.booking_reference ||

                `#${payment.booking_id}`

            )

        );

        row.appendChild(

            createCell(

                payment.booking?.customer?.name ||

                payment.booking?.guest_name

            )

        );

        row.appendChild(

            createCell(formatPrice(payment.amount))

        );

        row.appendChild(

            createCell(formatDate(payment.paid_at))

        );


        // Payment status

        const statusCell = document.createElement("td");

        statusCell.appendChild(

            createPaymentBadge(payment.status)

        );

        row.appendChild(statusCell);


        // Payment actions

        const actions = document.createElement("td");

        actions.appendChild(

            createButton(

                "View",

                () => viewPayment(payment.id)

            )

        );

        row.appendChild(actions);

        tableBody.appendChild(row);

    });

}


// =====================================
// 13. SERVER-SIDE PAGINATION
// =====================================

function renderPagination(tabName, page) {

    const container =

        document.getElementById(`${tabName}Pagination`);

    container.replaceChildren();

    function addPageButton(label, target, disabled, active = false) {

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = label;

        button.disabled = disabled;

        if (active) {

            button.classList.add("current-page");

            button.setAttribute("aria-current", "page");

        }

        button.addEventListener("click", () => {

            state[tabName].page = target;

            loadTable(tabName);

        });

        container.appendChild(button);

    }

    addPageButton(

        "Previous",

        page.current_page - 1,

        page.current_page <= 1

    );

    const firstPage = Math.max(

        1,

        Math.min(

            page.current_page - 2,

            page.last_page - 4

        )

    );

    const lastPage = Math.min(

        page.last_page,

        firstPage + 4

    );

    for (let number = firstPage; number <= lastPage; number++) {

        addPageButton(

            number,

            number,

            number === page.current_page,

            number === page.current_page

        );

    }

    addPageButton(

        "Next",

        page.current_page + 1,

        !page.has_more_pages

    );

}


// =====================================
// 14. FILTER EVENTS
// =====================================

function connectFilter(elementId, tabName, debounce = false) {

    const element = document.getElementById(elementId);

    element.addEventListener(

        debounce ? "input" : "change",

        () => {

            const config = state[tabName];

            clearTimeout(config.timer);

            config.requestId++;

            config.page = 1;

            if (debounce) {

                config.timer = setTimeout(

                    () => loadTable(tabName),

                    350

                );

            } else {

                loadTable(tabName);

            }

        }

    );

}

connectFilter("bookingSearch", "reservations", true);

connectFilter("roomFilter", "reservations");

connectFilter("bookingStatusFilter", "reservations");

connectFilter("bookingPaymentFilter", "reservations");

connectFilter("checkInFrom", "reservations");

connectFilter("checkInTo", "reservations");

connectFilter("customerSearch", "customers", true);

connectFilter("customerVerificationFilter", "customers");

connectFilter("paymentSearch", "payments", true);

connectFilter("paymentStatusFilter", "payments");

connectFilter("paymentBookingFilter", "payments");


// =====================================
// 15. DETAILS DIALOG
// =====================================

function openDialog(title) {

    confirmationTitle.textContent = title;

    confirmationMessage.replaceChildren();

    dialogActions.replaceChildren();

    dialogFeedback.textContent = "";

    confirmationCancel.textContent = "Close";

    confirmationConfirm.hidden = true;

    if (!confirmationDialog.open) {

        confirmationDialog.showModal();

    }

}

function appendDetail(label, value) {

    const paragraph = document.createElement("p");

    const strong = document.createElement("strong");

    strong.textContent = `${label}: `;

    paragraph.append(

        strong,

        document.createTextNode(value ?? "—")

    );

    confirmationMessage.appendChild(paragraph);

}

confirmationCancel.addEventListener("click", () => {

    if (!actionInProgress) {

        confirmationDialog.close();

    }

});

confirmationDialog.addEventListener("cancel", event => {

    if (actionInProgress) {

        event.preventDefault();

    }

});

confirmationDialog.addEventListener("close", () => {

    detailRequestId++;

});


// =====================================
// 16. RESERVATION DETAILS
// =====================================

async function viewReservation(bookingId) {

    const requestId = ++detailRequestId;

    openDialog("Reservation Details");

    confirmationMessage.textContent =

        "Loading reservation...";

    try {

        const response = await apiRequest(

            `/admin/bookings/${bookingId}`

        );

        if (requestId !== detailRequestId) return;

        const booking = response.booking;

        if (!booking) {

            throw new Error("Reservation not found.");

        }

        confirmationMessage.replaceChildren();

        confirmationTitle.textContent =

            booking.booking_reference;

        const details = [

            ["Booking Reference", booking.booking_reference],

            ["Customer", booking.customer?.name],

            ["Guest Name", booking.guest_name],

            ["Guest Email", booking.guest_email],

            ["Guest Phone", booking.guest_phone],

            ["Room", booking.room?.name],

            ["Room Number", booking.room?.room_number],

            ["Check-in", formatDate(booking.check_in)],

            ["Check-out", formatDate(booking.check_out)],

            ["Nights", booking.nights],

            ["Guests", booking.guest_count],

            [
                "Price per Night",
                formatPrice(booking.price_per_night)
            ],

            [
                "Total Amount",
                formatPrice(booking.total_amount)
            ],

            [
                "Status",
                getBookingStatus(booking.status).label
            ],

            [
                "Verified",
                booking.verified_at ? "Yes" : "No"
            ],

            [
                "Payment Status",

                booking.payment

                    ? booking.payment.status === "paid"
                        ? "Paid"
                        : "Unpaid"

                    : "Not created"
            ],

            [
                "Created",
                formatDate(booking.created_at)
            ]

        ];

        details.forEach(([label, value]) => {

            appendDetail(label, value);

        });

        displayReservationActions(booking);

    } catch (error) {

        if (requestId !== detailRequestId) return;

        if (handleAuthenticationError(error)) return;

        confirmationMessage.textContent =

            getErrorMessage(error);

    }

}


// =====================================
// 17. RESERVATION ACTIONS
// =====================================

function displayReservationActions(booking) {

    dialogActions.replaceChildren();

    const actions = [];

    const paid = booking.payment?.status === "paid";

    if (booking.status === "pending_verification") {

        actions.push(["Cancel Reservation", "cancelled"]);

    }

    if (booking.status === "pending") {

        if (
            booking.verified_at &&
            booking.check_in >= getToday()
        ) {

            actions.push(["Confirm Reservation", "confirmed"]);

        }

        actions.push(["Reject Reservation", "rejected"]);

        actions.push(["Cancel Reservation", "cancelled"]);

    }

    if (booking.status === "confirmed") {

        if (
            paid &&
            booking.check_out <= getToday()
        ) {

            actions.push(["Complete Reservation", "completed"]);

        }

        if (!paid) {

            actions.push(["Cancel Reservation", "cancelled"]);

        }

        if (booking.payment?.status === "pending") {

            dialogActions.appendChild(

                createButton(

                    "View Payment",

                    () => viewPayment(booking.payment.id)

                )

            );

        }

    }

    actions.forEach(([label, status]) => {

        const button = createButton(

            label,

            () => updateReservationStatus(booking.id, status)

        );

        if (
            status === "rejected" ||
            status === "cancelled"
        ) {

            button.style.color = "#b91c1c";

        }

        dialogActions.appendChild(button);

    });

}


// =====================================
// 18. EXECUTE ADMIN ACTION
// =====================================

async function executeAction(message, operation) {

    if (actionInProgress) return;

    if (!window.confirm(message)) return;

    actionInProgress = true;

    confirmationCancel.disabled = true;

    const buttons = dialogActions.querySelectorAll("button");

    buttons.forEach(button => {

        button.disabled = true;

    });

    dialogFeedback.textContent = "Processing...";

    dialogFeedback.style.color = "";

    try {

        const response = await operation();

        confirmationDialog.close();

        await loadTable(activeTab);

        alert(response.message || "Action completed successfully.");

    } catch (error) {

        if (handleAuthenticationError(error)) return;

        dialogFeedback.textContent =

            getErrorMessage(error);

        dialogFeedback.style.color = "#b91c1c";

        if (!error.status || error.status >= 500) {

            dialogFeedback.textContent +=

                " Close and reopen the details before trying again.";

            dialogActions.replaceChildren();

        }

    } finally {

        actionInProgress = false;

        confirmationCancel.disabled = false;

        buttons.forEach(button => {

            button.disabled = false;

        });

    }

}


// =====================================
// 19. UPDATE RESERVATION STATUS
// =====================================

async function updateReservationStatus(bookingId, status) {

    const messages = {

        confirmed:

            "Confirm this reservation? A pending payment record will be created.",

        rejected:

            "Reject this reservation? This action cannot be reversed.",

        cancelled:

            "Cancel this reservation? This action cannot be reversed.",

        completed:

            "Mark this reservation as completed?"

    };

    await executeAction(

        messages[status],

        () => apiRequest(

            `/admin/bookings/${bookingId}/status`,

            {

                method: "PATCH",

                body: { status }

            }

        )

    );

}


// =====================================
// 20. CUSTOMER DETAILS
// =====================================

async function viewCustomer(customerId) {

    const requestId = ++detailRequestId;

    openDialog("Customer Details");

    confirmationMessage.textContent =

        "Loading customer...";

    try {

        const response = await apiRequest(

            `/admin/customers/${customerId}`

        );

        if (requestId !== detailRequestId) return;

        const customer = response.customer;

        if (!customer) {

            throw new Error("Customer not found.");

        }

        confirmationMessage.replaceChildren();

        confirmationTitle.textContent = customer.name;

        const details = [

            ["Customer ID", customer.id],

            ["Name", customer.name],

            ["Email", customer.email],

            ["Phone", customer.phone],

            [
                "Email Verified",

                (customer.is_verified ??
                 customer.email_verified_at)

                    ? "Yes"

                    : "No"
            ],

            ["Total Bookings", customer.bookings_count],

            ["Total Spent", formatPrice(customer.total_spent)],

            ["Registered", formatDate(customer.created_at)],

            [
                "Last Reservation",
                formatDate(customer.last_booking_at)
            ]

        ];

        details.forEach(([label, value]) => {

            appendDetail(label, value);

        });


        // Customer reservation history

        const heading = document.createElement("h3");

        heading.textContent = "Reservation History";

        heading.style.marginTop = "20px";

        confirmationMessage.appendChild(heading);

        const bookings = customer.bookings;

        if (!Array.isArray(bookings)) {

            const message = document.createElement("p");

            message.textContent =

                "Reservation history was not included in the server response.";

            confirmationMessage.appendChild(message);

            return;

        }

        if (bookings.length === 0) {

            const message = document.createElement("p");

            message.textContent = "No reservations yet.";

            confirmationMessage.appendChild(message);

            return;

        }

        bookings.forEach(booking => {

            const card = document.createElement("div");

            card.style.borderTop = "1px solid #ddd";

            card.style.padding = "12px 0";

            const reference = document.createElement("strong");

            reference.textContent = booking.booking_reference;

            const room = document.createElement("p");

            room.textContent =

                booking.room?.name ||

                `Room ${booking.room_id}`;

            const dates = document.createElement("p");

            dates.textContent =

                `${formatDate(booking.check_in)} – ${formatDate(booking.check_out)}`;

            const total = document.createElement("p");

            total.textContent =

                formatPrice(booking.total_amount);

            const status = createBookingBadge(booking.status);

            const viewButton = createButton(

                "View Reservation",

                () => viewReservation(booking.id)

            );

            viewButton.style.marginLeft = "10px";

            card.append(

                reference,

                room,

                dates,

                total,

                status,

                viewButton

            );

            confirmationMessage.appendChild(card);

        });

    } catch (error) {

        if (requestId !== detailRequestId) return;

        if (handleAuthenticationError(error)) return;

        confirmationMessage.textContent =

            getErrorMessage(error);

    }

}


// =====================================
// 21. PAYMENT DETAILS
// =====================================

async function viewPayment(paymentId) {

    const requestId = ++detailRequestId;

    openDialog("Payment Details");

    confirmationMessage.textContent =

        "Loading payment...";

    try {

        const response = await apiRequest(

            `/admin/payments/${paymentId}`

        );

        if (requestId !== detailRequestId) return;

        const payment = response.payment;

        if (!payment) {

            throw new Error("Payment not found.");

        }

        confirmationMessage.replaceChildren();

        confirmationTitle.textContent =

            `Payment #PAY-${payment.id}`;

        const details = [

            ["Payment ID", payment.id],

            [
                "Reservation",

                payment.booking?.booking_reference ||

                payment.booking_id
            ],

            [
                "Customer",

                payment.booking?.customer?.name ||

                payment.booking?.guest_name
            ],

            ["Room", payment.booking?.room?.name],

            ["Amount", formatPrice(payment.amount)],

            ["Payment Method", "Pay at the Hotel"],

            [
                "Payment Status",

                payment.status === "paid"

                    ? "Paid"

                    : "Unpaid"
            ],

            [
                "Reservation Status",

                getBookingStatus(payment.booking?.status).label
            ],

            ["Paid At", formatDate(payment.paid_at)],

            [
                "Recorded By",

                payment.recorded_by_admin?.name
            ],

            ["Created At", formatDate(payment.created_at)]

        ];

        details.forEach(([label, value]) => {

            appendDetail(label, value);

        });


        // Payment action

        if (

            payment.status === "pending" &&

            payment.booking?.status === "confirmed"

        ) {

            const button = createButton(

                "Mark as Paid",

                () => markPaymentAsPaid(payment.id)

            );

            button.style.color = "#166534";

            dialogActions.appendChild(button);

        }

        if (payment.booking_id) {

            dialogActions.appendChild(

                createButton(

                    "View Reservation",

                    () => viewReservation(payment.booking_id)

                )

            );

        }

    } catch (error) {

        if (requestId !== detailRequestId) return;

        if (handleAuthenticationError(error)) return;

        confirmationMessage.textContent =

            getErrorMessage(error);

    }

}


// =====================================
// 22. RECORD PAYMENT
// =====================================

async function markPaymentAsPaid(paymentId) {

    await executeAction(

        "Confirm that the full payment has actually been received. This action cannot be reversed.",

        () => apiRequest(

            `/admin/payments/${paymentId}/mark-paid`,

            {

                method: "PATCH"

            }

        )

    );

}


// =====================================
// 23. LOGOUT
// =====================================

logoutLink.addEventListener("click", async event => {

    event.preventDefault();

    if (loggingOut) return;

    loggingOut = true;

    logoutLink.textContent = "Logging out...";

    try {

        await logout();

        window.location.replace("../login.html");

    } catch (error) {

        if (handleAuthenticationError(error)) return;

        alert(getErrorMessage(error));

    } finally {

        loggingOut = false;

        logoutLink.textContent = "↪ Logout";

    }

});


// =====================================
// 24. INITIALIZE PAGE
// =====================================

async function initializePage() {

    try {

        const user = await checkAuthentication();

        if (!user) return;

        authorized = true;

        adminName.textContent = user.name;

        adminAvatar.textContent =

            user.name?.charAt(0).toUpperCase() || "A";

        main.style.visibility = "visible";

        const params = new URLSearchParams(

            window.location.search

        );

        activateTab(

            params.get("tab") || "reservations",

            false

        );

    } catch (error) {

        if (handleAuthenticationError(error)) return;

        main.replaceChildren();

        const message = document.createElement("p");

        message.textContent = getErrorMessage(error);

        message.style.color = "#b91c1c";

        main.appendChild(message);

        main.style.visibility = "visible";

    }

}

initializePage();
