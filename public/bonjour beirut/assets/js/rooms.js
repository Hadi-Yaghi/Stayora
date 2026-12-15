
/* =========================================
   BONJOUR BEIRUT - PAGE 07
   ROOM MANAGEMENT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. GET ELEMENTS
    // =====================================

    const searchInput = document.getElementById("room-search");
    const typeFilter = document.getElementById("room-type-filter");
    const statusFilter = document.getElementById("room-status-filter");

    const tableBody = document.getElementById("rooms-table-body");
    const countText = document.getElementById("rooms-count");
    const noResults = document.getElementById("no-rooms-message");

    const previousButton = document.getElementById("previous-page");
    const nextButton = document.getElementById("next-page");

    const rows = Array.from(
        tableBody.querySelectorAll("tr[data-room-id]")
    );

    // =====================================
    // 2. SEARCH AND FILTER
    // =====================================

    function filterRooms() {

        const searchValue = searchInput.value
            .trim()
            .toLowerCase();

        const selectedType = typeFilter.value;
        const selectedStatus = statusFilter.value;

        let visibleCount = 0;

        rows.forEach((row) => {

            const roomNumber = row.dataset.roomId.toLowerCase();
            const roomType = row.dataset.type;
            const roomStatus = row.dataset.status;

            const matchesSearch =
                roomNumber.includes(searchValue) ||
                row.cells[1].textContent.toLowerCase().includes(searchValue);

            const matchesType =
                selectedType === "all" ||
                roomType === selectedType;

            const matchesStatus =
                selectedStatus === "all" ||
                roomStatus === selectedStatus;

            const shouldShow =
                matchesSearch &&
                matchesType &&
                matchesStatus;

            row.hidden = !shouldShow;

            if (shouldShow) {
                visibleCount++;
            }

        });

        noResults.hidden = visibleCount !== 0;

        countText.textContent =
            `Showing ${visibleCount} of ${visibleCount} matching displayed rooms`;

        updatePagination(visibleCount);
    }

    // =====================================
    // 3. PAGINATION DISPLAY
    // =====================================

    function updatePagination(visibleCount) {

        // Only five demo room records currently exist.
        // Additional pages will be enabled when the full
        // 24-room dataset is connected.

        const pageButtons = document.querySelectorAll(
            ".rooms-pagination [data-page]"
        );

        pageButtons.forEach((button) => {

            const isFirstPage = button.dataset.page === "1";

            button.disabled = !isFirstPage || visibleCount === 0;

            button.classList.toggle(
                "active",
                isFirstPage && visibleCount > 0
            );

        });

        previousButton.disabled = true;
        nextButton.disabled = true;

    }

    // =====================================
    // 4. SEARCH EVENTS
    // =====================================

    searchInput.addEventListener("input", filterRooms);

    typeFilter.addEventListener("change", filterRooms);

    statusFilter.addEventListener("change", filterRooms);

    // =====================================
    // 5. VIEW ROOM DETAILS
    // =====================================

    document.querySelectorAll(".view-room").forEach((button) => {

        button.addEventListener("click", () => {

            const roomId = button.dataset.roomId;

            const row = rows.find(
                item => item.dataset.roomId === roomId
            );

            if (!row) return;

            const roomDetails = {
                number: row.cells[0].textContent,
                type: row.cells[1].textContent,
                capacity: row.cells[2].textContent,
                price: row.cells[3].textContent,
                status: row.cells[4].textContent.trim()
            };

            alert(
                `ROOM DETAILS\n\n` +
                `Room Number: ${roomDetails.number}\n` +
                `Room Type: ${roomDetails.type}\n` +
                `Capacity: ${roomDetails.capacity}\n` +
                `Price: ${roomDetails.price}\n` +
                `Status: ${roomDetails.status}`
            );

        });

    });

    // =====================================
    // 6. EDIT ROOM
    // =====================================

    document.querySelectorAll(".edit-room").forEach((button) => {

        button.addEventListener("click", () => {

            const roomId = button.dataset.roomId;

            window.location.href =
                `room-form.html?room=${encodeURIComponent(roomId)}`;

        });

    });

    // =====================================
    // 7. INITIALIZE
    // =====================================

    filterRooms();

    console.log(
        "Bonjour Beirut Room Management initialized successfully."
    );

});
