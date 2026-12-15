
/* =========================================
   BONJOUR BEIRUT
   PAGE 06 - ADMIN DASHBOARD
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. CHECK DASHBOARD ELEMENTS
    // =====================================

    const dashboard = document.querySelector(".dashboard-main");
    const chart = document.querySelector(".chart-bars");
    const bars = document.querySelectorAll(".chart-bars .bar");
    const navigationLinks = document.querySelectorAll(".sidebar-nav .nav-link");

    if (!dashboard) {
        console.error("Dashboard main section not found.");
        return;
    }

    // =====================================
    // 2. SIDEBAR ACTIVE NAVIGATION
    // =====================================

    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    navigationLinks.forEach((link) => {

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

    // =====================================
    // 3. RESERVATIONS CHART
    // =====================================

    const monthlyReservations = [
        { month: "January", count: 12 },
        { month: "February", count: 18 },
        { month: "March", count: 14 },
        { month: "April", count: 27 },
        { month: "May", count: 13 },
        { month: "June", count: 20 }
    ];

    if (chart && bars.length === monthlyReservations.length) {

        const maxReservations = Math.max(
            ...monthlyReservations.map(item => item.count)
        );

        bars.forEach((bar, index) => {

            const reservation = monthlyReservations[index];

            const percentage =
                (reservation.count / maxReservations) * 89;

            bar.style.setProperty(
                "--bar-height",
                `${percentage}%`
            );

            bar.setAttribute("title",
                `${reservation.month}: ${reservation.count} reservations`
            );

        });

        chart.setAttribute(
            "aria-label",
            monthlyReservations.map(item =>
                `${item.month}: ${item.count} reservations`
            ).join(", ")
        );

    } else if (chart) {

        console.error("Chart bars do not match the monthly data.");

    }

    // =====================================
    // 4. RECENT RESERVATIONS TABLE
    // =====================================

    const reservationRows = document.querySelectorAll(
        ".reservations-table tbody tr"
    );

    reservationRows.forEach((row) => {

        const status = row.querySelector(".status");

        if (!status) return;

        status.setAttribute("role", "status");

        if (status.classList.contains("confirmed")) {
            status.textContent = "Confirmed";
        } else if (status.classList.contains("pending")) {
            status.textContent = "Pending";
        }

    });

    // =====================================
    // 5. DASHBOARD INITIALIZATION
    // =====================================

    console.info(
        "Bonjour Beirut Admin Dashboard initialized."
    );

    console.info(
        "Dashboard currently displays reference demo data."
    );

});
