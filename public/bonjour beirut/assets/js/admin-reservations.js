
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. TAB SWITCHING
    // =====================================

    const tabs = document.querySelectorAll(".reservation-tab");

    const panels = {
        reservations: document.getElementById("reservationsPanel"),
        customers: document.getElementById("customersPanel"),
        payments: document.getElementById("paymentsPanel")
    };

    function activateTab(tabName, updateURL = true) {

        if (!panels[tabName]) {
            tabName = "reservations";
        }

        tabs.forEach(tab => {
            const isActive = tab.dataset.tab === tabName;

            tab.classList.toggle("active", isActive);
            tab.setAttribute("aria-selected", String(isActive));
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
    }

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            activateTab(tab.dataset.tab);
        });
    });

    const initialTab =
        new URLSearchParams(window.location.search).get("tab");

    activateTab(initialTab || "reservations", false);


    // =====================================
    // 2. RESERVATION SEARCH AND FILTERS
    // =====================================

    const bookingSearch = document.getElementById("bookingSearch");
    const roomFilter = document.getElementById("roomFilter");
    const bookingStatusFilter =
        document.getElementById("bookingStatusFilter");

    const reservationRows = document.querySelectorAll(
        "#reservationsTableBody tr"
    );

    const reservationsCount =
        document.getElementById("reservationsCount");

    function filterReservations() {

        const searchValue = bookingSearch.value
            .toLowerCase()
            .trim();

        const selectedRoom = roomFilter.value;
        const selectedStatus = bookingStatusFilter.value;

        let visibleCount = 0;

        reservationRows.forEach(row => {

            const rowText = row.textContent.toLowerCase();

            const room = row.cells[2].textContent.trim();

            const status = row.cells[6]
                .textContent.trim();

            const matchesSearch =
                rowText.includes(searchValue);

            const matchesRoom =
                !selectedRoom || room === selectedRoom;

            const matchesStatus =
                !selectedStatus || status === selectedStatus;

            const isVisible =
                matchesSearch && matchesRoom && matchesStatus;

            row.style.display = isVisible ? "" : "none";

            if (isVisible) {
                visibleCount++;
            }
        });

        if (reservationsCount) {
            reservationsCount.textContent =
                `Showing ${visibleCount} of ${reservationRows.length} sample reservations`;
        }
    }

    bookingSearch.addEventListener("input", filterReservations);
    roomFilter.addEventListener("change", filterReservations);
    bookingStatusFilter.addEventListener("change", filterReservations);


    // =====================================
    // 3. CUSTOMER SEARCH
    // =====================================

    const customerSearch =
        document.getElementById("customerSearch");

    const customerRows = document.querySelectorAll(
        "#customersTableBody tr"
    );

    customerSearch.addEventListener("input", () => {

        const searchValue = customerSearch.value
            .toLowerCase()
            .trim();

        customerRows.forEach(row => {

            const rowText = row.textContent.toLowerCase();

            row.style.display =
                rowText.includes(searchValue) ? "" : "none";
        });
    });


    // =====================================
    // 4. PAYMENT SEARCH AND FILTER
    // =====================================

    const paymentSearch =
        document.getElementById("paymentSearch");

    const paymentStatusFilter =
        document.getElementById("paymentStatusFilter");

    const paymentRows = document.querySelectorAll(
        "#paymentsTableBody tr"
    );

    function filterPayments() {

        const searchValue = paymentSearch.value
            .toLowerCase()
            .trim();

        const selectedStatus = paymentStatusFilter.value;

        paymentRows.forEach(row => {

            const rowText = row.textContent.toLowerCase();

            const status = row.cells[5]
                .textContent.trim();

            const matchesSearch =
                rowText.includes(searchValue);

            const matchesStatus =
                !selectedStatus || status === selectedStatus;

            row.style.display =
                matchesSearch && matchesStatus ? "" : "none";
        });
    }

    paymentSearch.addEventListener("input", filterPayments);
    paymentStatusFilter.addEventListener("change", filterPayments);


    // =====================================
    // 5. CONFIRMATION DIALOG
    // =====================================

    const confirmationDialog =
        document.getElementById("adminConfirmationDialog");

    const confirmationCancel =
        document.getElementById("confirmationCancel");

    const confirmationConfirm =
        document.getElementById("confirmationConfirm");

    confirmationCancel.addEventListener("click", () => {
        confirmationDialog.close();
    });

    confirmationConfirm.addEventListener("click", () => {
        confirmationDialog.close();
    });


    // =====================================
    // 6. VIEW BUTTONS
    // =====================================

    document.querySelectorAll('[data-action="view"]').forEach(button => {

        button.addEventListener("click", () => {

            const row = button.closest("tr");
            const reservationNumber = row.cells[0].textContent.trim();

            document.getElementById("confirmationTitle").textContent =
                "Reservation Details";

            document.getElementById("confirmationMessage").textContent =
                `You selected reservation ${reservationNumber}. Detailed booking information will be connected to the data layer later.`;

            confirmationConfirm.style.display = "none";

            confirmationDialog.showModal();
        });
    });

});
