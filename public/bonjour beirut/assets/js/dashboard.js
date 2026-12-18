import {
    apiRequest,
    getCurrentUser,
    logout
} from "./api.js";


// Dashboard elements

const dashboard = document.querySelector(".dashboard-main");
const chart = document.querySelector(".chart-bars");
const chartContainer = document.querySelector(".chart-container");
const tableBody = document.querySelector(".reservations-table tbody");

const navigationLinks = document.querySelectorAll(".sidebar-nav .nav-link");

const welcomeMessage = document.getElementById("welcome-message");
const dashboardDate = document.getElementById("dashboard-date");
const dashboardMessage = document.getElementById("dashboard-message");

const reservationsChartButton =
    document.getElementById("reservations-chart-button");

const revenueChartButton =
    document.getElementById("revenue-chart-button");

const logoutLink = document.querySelector(".logout-link");

let dashboardData = null;


// Status configuration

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


// Formatting helpers

function formatCurrency(value) {

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(Number(value));

}

function formatNumber(value) {

    return new Intl.NumberFormat("en-US")
        .format(Number(value));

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

function setText(id, value) {

    document.getElementById(id).textContent = value;

}

function getErrorMessage(error) {

    const errors = Object.values(
        error.errors || {}
    ).flat();

    return errors.length

        ? errors.join(" ")

        : error.message || "Something went wrong.";

}


// Sidebar navigation

function initializeNavigation() {

    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    navigationLinks.forEach(link => {

        const linkPage = link.getAttribute("href")
            .split("/")
            .pop()
            .toLowerCase();

        const isActive = linkPage === currentPage;

        link.classList.toggle("active", isActive);

        if (isActive) {

            link.setAttribute("aria-current", "page");

        } else {

            link.removeAttribute("aria-current");

        }

    });

}


// Authentication protection

async function checkAuthentication() {

    try {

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

    } catch (error) {

        if (error.status === 401) {

            window.location.replace("../login.html");

            return null;

        }

        throw error;

    }

}


// Display dashboard statistics

function displayStatistics(data) {

    const rooms = data.rooms;
    const bookings = data.bookings;
    const customers = data.customers;
    const revenue = data.revenue;

    if (!rooms || !bookings || !customers || !revenue) {

        throw new Error("Invalid dashboard statistics response.");

    }

    const activeReservations =

        Number(bookings.pending_bookings) +

        Number(bookings.confirmed_bookings);


    // Primary statistics

    setText(
        "total-rooms",
        formatNumber(rooms.total_rooms)
    );

    setText(
        "active-reservations",
        formatNumber(activeReservations)
    );

    setText(
        "total-customers",
        formatNumber(customers.total_customers)
    );

    setText(
        "total-revenue",
        formatCurrency(revenue.total_revenue)
    );


    // Additional statistics

    setText(
        "available-rooms",
        formatNumber(rooms.available_rooms)
    );

    setText(
        "occupied-rooms",
        formatNumber(rooms.occupied_rooms)
    );

    setText(
        "occupancy-rate",
        `${Number(rooms.occupancy_rate).toFixed(1)}%`
    );

    setText(
        "pending-reservations",
        formatNumber(bookings.pending_bookings)
    );

    setText(
        "monthly-revenue",
        formatCurrency(revenue.monthly_revenue)
    );

    setText(
        "outstanding-amount",
        formatCurrency(revenue.outstanding_amount)
    );

    setText(
        "total-reservations",
        formatNumber(bookings.total_bookings)
    );

    setText(
        "outstanding-payments",
        formatNumber(revenue.outstanding_payments_count)
    );

}


// Display chart

function displayChart(type = "bookings") {

    if (!dashboardData) return;

    const charts = dashboardData.charts;

    if (
        !Array.isArray(charts?.labels) ||
        !Array.isArray(charts?.[type]) ||
        charts.labels.length !== charts[type].length
    ) {

        throw new Error("Invalid chart data.");

    }

    const labels = charts.labels;

    const values = charts[type].map(Number);

    const maximumValue = Math.max(1, ...values);

    chart.replaceChildren();

    labels.forEach((label, index) => {

        const value = values[index];

        const percentage =
            (value / maximumValue) * 89;

        const column = document.createElement("div");

        column.className = "bar-column";

        const bar = document.createElement("div");

        bar.className = "bar";

        bar.style.setProperty(
            "--bar-height",
            `${percentage}%`
        );

        const formattedValue = type === "revenue"

            ? formatCurrency(value)

            : `${value} reservations`;

        bar.title = `${label}: ${formattedValue}`;

        const month = document.createElement("span");

        month.textContent = label;

        column.append(bar, month);

        chart.appendChild(column);

    });

    chartContainer.setAttribute(

        "aria-label",

        labels.map((label, index) => {

            const value = type === "revenue"

                ? formatCurrency(values[index])

                : `${values[index]} reservations`;

            return `${label}: ${value}`;

        }).join(", ")

    );

    setText(

        "chart-title",

        type === "revenue"

            ? "Revenue Overview"

            : "Reservations Overview"

    );

    reservationsChartButton.setAttribute(

        "aria-pressed",

        String(type === "bookings")

    );

    revenueChartButton.setAttribute(

        "aria-pressed",

        String(type === "revenue")

    );

}


// Chart controls

reservationsChartButton.addEventListener("click", () => {

    displayChart("bookings");

});

revenueChartButton.addEventListener("click", () => {

    displayChart("revenue");

});


// Create table cell

function createCell(value) {

    const cell = document.createElement("td");

    cell.textContent = value ?? "—";

    return cell;

}


// Recent reservations

function displayRecentReservations(bookings) {

    tableBody.replaceChildren();

    if (!Array.isArray(bookings)) {

        throw new Error("Invalid recent reservations response.");

    }

    if (bookings.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 5;

        cell.textContent = "No reservations found.";

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }

    bookings.forEach(booking => {

        const row = document.createElement("tr");

        row.appendChild(

            createCell(booking.booking_reference)

        );

        row.appendChild(

            createCell(
                booking.customer?.name ||
                booking.guest_name
            )

        );

        row.appendChild(

            createCell(
                booking.room?.name ||
                `Room ${booking.room_id}`
            )

        );

        row.appendChild(

            createCell(
                formatDate(booking.check_in)
            )

        );


        // Status badge

        const statusCell = document.createElement("td");

        const badge = document.createElement("span");

        const status = bookingStatuses[booking.status] || {

            label: booking.status,
            background: "#f3f4f6",
            color: "#374151"

        };

        badge.className = "status";

        badge.textContent = status.label;

        badge.style.backgroundColor = status.background;

        badge.style.color = status.color;

        statusCell.appendChild(badge);

        row.appendChild(statusCell);

        tableBody.appendChild(row);

    });

}


// Load dashboard data

async function loadDashboard() {

    dashboardMessage.textContent = "Loading dashboard...";

    dashboardMessage.style.color = "";

    reservationsChartButton.disabled = true;

    revenueChartButton.disabled = true;

    try {

        const response = await apiRequest(
            "/admin/dashboard"
        );

        dashboardData =

            response.dashboard ||

            response.data ||

            response;

        displayStatistics(dashboardData);

        displayChart("bookings");

        displayRecentReservations(
            dashboardData.recent_bookings
        );

        dashboardDate.textContent = formatDate(

            dashboardData.generated_at ||
            new Date().toISOString()

        );

        dashboardMessage.textContent = "";

        reservationsChartButton.disabled = false;

        revenueChartButton.disabled = false;

    } catch (error) {

        if (error.status === 401) {

            window.location.replace("../login.html");

            return;

        }

        if (error.status === 403) {

            window.location.replace("../index.html");

            return;

        }

        dashboardMessage.textContent =

            getErrorMessage(error);

        dashboardMessage.style.color = "#b91c1c";

        console.error("Dashboard error:", error);

    }

}


// Logout

let loggingOut = false;

logoutLink.addEventListener("click", async event => {

    event.preventDefault();

    if (loggingOut) return;

    loggingOut = true;

    logoutLink.textContent = "Logging out...";

    try {

        await logout();

        window.location.replace("../login.html");

    } catch (error) {

        if (error.status === 401) {

            window.location.replace("../login.html");

            return;

        }

        alert(getErrorMessage(error));

    } finally {

        loggingOut = false;

        logoutLink.textContent = "↪ Logout";

    }

});


// Initialize dashboard

async function initializeDashboard() {

    initializeNavigation();

    try {

        const user = await checkAuthentication();

        if (!user) return;

        welcomeMessage.textContent =

            `Welcome back, ${user.name}.`;

        dashboard.style.visibility = "visible";

        await loadDashboard();

    } catch (error) {

        dashboard.replaceChildren();

        const message = document.createElement("p");

        message.textContent = getErrorMessage(error);

        message.style.color = "#b91c1c";

        dashboard.appendChild(message);

        dashboard.style.visibility = "visible";

    }

}

initializeDashboard();
