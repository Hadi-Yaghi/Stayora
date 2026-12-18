import {
    apiRequest,
    getCurrentUser,
    logout
} from "./api.js";


// Page elements

const main = document.querySelector(".rooms-main");

const searchInput = document.getElementById("room-search");
const typeFilter = document.getElementById("room-type-filter");
const statusFilter = document.getElementById("room-status-filter");
const priceFilter = document.getElementById("room-price-filter");

const tableBody = document.getElementById("rooms-table-body");
const countText = document.getElementById("rooms-count");
const roomsMessage = document.getElementById("rooms-message");

const pagination = document.querySelector(".rooms-pagination");

const previousButton = document.getElementById("previous-page");
const nextButton = document.getElementById("next-page");

const logoutLink = document.querySelector(".logout-link");


// Dialog elements

const roomDialog = document.getElementById("room-dialog");

const dialogTitle = document.getElementById("dialog-title");
const dialogContent = document.getElementById("dialog-content");

const closeDialogButton = document.getElementById("close-room-dialog");


// Application state

let rooms = [];
let currentPage = 1;

const roomsPerPage = 5;

let latestRequest = 0;
let latestDetailRequest = 0;

let searchTimer = null;
let updatingRoom = false;
let loggingOut = false;
let authorized = false;


// Room type labels

const roomTypes = {

    classic: "Classic",
    deluxe: "Deluxe",
    family: "Family",
    suite: "Suite"

};


// Formatting helpers

function formatPrice(value) {

    return new Intl.NumberFormat("en-US", {

        style: "currency",
        currency: "USD"

    }).format(Number(value));

}

function getErrorMessage(error) {

    const errors = Object.values(
        error.errors || {}
    ).flat();

    return errors.length

        ? errors.join(" ")

        : error.message || "Something went wrong.";

}

function showMessage(message, isError = false) {

    roomsMessage.textContent = message;

    roomsMessage.style.color =

        isError ? "#b91c1c" : "#166534";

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


// Room image handling

function getRoomImage(room) {

    const fallback = "../assets/images/hero_arch.jpg";

    const seededImages = [

        "classic.jpg",
        "room0.jpg",
        "room1.jpg",
        "room2.jpg"

    ];

    const filename = (room.image_path || "")
        .replace(/^\/+/, "");

    if (seededImages.includes(filename)) {

        return `../assets/images/${filename}`;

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


// Administrator authentication

async function checkAuthentication() {

    try {

        const response = await getCurrentUser();

        if (!response.user) {

            window.location.replace("../login.html");

            return false;

        }

        if (response.user.role !== "admin") {

            window.location.replace("../index.html");

            return false;

        }

        return true;

    } catch (error) {

        if (handleAuthenticationError(error)) {

            return false;

        }

        throw error;

    }

}


// Collect filters

function getFilters() {

    const filters = new URLSearchParams();

    const search = searchInput.value.trim();

    if (search) {

        filters.set("search", search);

    }

    if (typeFilter.value !== "all") {

        filters.set(
            "room_type",
            typeFilter.value
        );

    }

    if (statusFilter.value !== "all") {

        filters.set(
            "is_active",
            statusFilter.value
        );

    }

    if (priceFilter.value !== "") {

        filters.set(
            "max_price",
            priceFilter.value
        );

    }

    return filters;

}


// Load rooms from Laravel

async function loadRooms() {

    if (!authorized) return;

    const requestId = ++latestRequest;

    showMessage("Loading rooms...");

    tableBody.replaceChildren();

    previousButton.disabled = true;
    nextButton.disabled = true;

    pagination.querySelectorAll("[data-page]")
        .forEach(button => button.remove());

    try {

        const filters = getFilters();

        const query = filters.toString();

        const response = await apiRequest(

            `/admin/rooms${query ? `?${query}` : ""}`

        );

        if (requestId !== latestRequest) return;

        if (!Array.isArray(response.rooms)) {

            throw new Error("Invalid rooms response.");

        }

        rooms = response.rooms;

        currentPage = 1;

        displayRooms();

        showMessage("");

    } catch (error) {

        if (requestId !== latestRequest) return;

        if (handleAuthenticationError(error)) return;

        rooms = [];

        countText.textContent = "Unable to load rooms.";

        showMessage(
            getErrorMessage(error),
            true
        );

    }

}


// Create table cell

function createCell(value) {

    const cell = document.createElement("td");

    cell.textContent = value ?? "—";

    return cell;

}


// Create action button

function createActionButton(
    className,
    text,
    label,
    roomId,
    action
) {

    const button = document.createElement("button");

    button.type = "button";

    button.className = `room-action ${className}`;

    button.textContent = text;

    button.title = label;

    button.setAttribute("aria-label", label);

    button.dataset.roomId = roomId;

    button.dataset.action = action;

    return button;

}


// Display room table

function displayRooms() {

    tableBody.replaceChildren();

    const totalPages = Math.max(

        1,

        Math.ceil(rooms.length / roomsPerPage)

    );

    currentPage = Math.min(
        currentPage,
        totalPages
    );

    const start = (currentPage - 1) * roomsPerPage;

    const end = Math.min(

        start + roomsPerPage,

        rooms.length

    );

    const visibleRooms = rooms.slice(start, end);


    // Empty state

    if (rooms.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.textContent =
            "No rooms match your selected filters.";

        row.appendChild(cell);

        tableBody.appendChild(row);

        countText.textContent = "Showing 0 rooms";

        updatePagination();

        return;

    }


    // Room rows

    visibleRooms.forEach(room => {

        const row = document.createElement("tr");

        row.dataset.roomId = room.id;

        row.dataset.type = room.room_type;

        row.dataset.status = room.is_active

            ? "active"

            : "inactive";


        row.appendChild(

            createCell(room.room_number)

        );

        row.appendChild(

            createCell(room.name)

        );

        row.appendChild(

            createCell(`${room.max_guests} Guests`)

        );

        row.appendChild(

            createCell(
                formatPrice(room.price_per_night)
            )

        );


        // Room status

        const statusCell = document.createElement("td");

        const badge = document.createElement("span");

        badge.className = room.is_active

            ? "room-status available"

            : "room-status maintenance";

        badge.textContent = room.is_active

            ? "Active"

            : "Inactive";

        statusCell.appendChild(badge);

        row.appendChild(statusCell);


        // Room actions

        const actions = document.createElement("td");

        actions.className = "room-actions";

        const viewButton = createActionButton(

            "view-room",

            "⌕",

            `View room ${room.room_number}`,

            room.id,

            "view"

        );

        const editButton = createActionButton(

            "edit-room",

            "✎",

            `Edit room ${room.room_number}`,

            room.id,

            "edit"

        );

        const statusButton = createActionButton(

            "toggle-room",

            room.is_active ? "⏻" : "✓",

            room.is_active

                ? `Deactivate room ${room.room_number}`

                : `Activate room ${room.room_number}`,

            room.id,

            "toggle"

        );

        statusButton.style.color = room.is_active

            ? "#b91c1c"

            : "#166534";

        actions.append(

            viewButton,

            editButton,

            statusButton

        );

        row.appendChild(actions);

        tableBody.appendChild(row);

    });

    countText.textContent =

        `Showing ${start + 1}–${end} of ${rooms.length} rooms`;

    updatePagination();

}


// Pagination

function updatePagination() {

    pagination.querySelectorAll("[data-page]")
        .forEach(button => button.remove());

    const totalPages = Math.ceil(

        rooms.length / roomsPerPage

    );

    previousButton.disabled = currentPage <= 1;

    nextButton.disabled = currentPage >= totalPages;

    const firstPage = Math.max(

        1,

        Math.min(
            currentPage - 2,
            totalPages - 4
        )

    );

    const lastPage = Math.min(

        totalPages,

        firstPage + 4

    );

    for (

        let page = firstPage;

        page <= lastPage;

        page++

    ) {

        const button = document.createElement("button");

        button.type = "button";

        button.className = "page-btn";

        button.dataset.page = page;

        button.textContent = page;

        button.classList.toggle(

            "active",

            page === currentPage

        );

        if (page === currentPage) {

            button.setAttribute(
                "aria-current",
                "page"
            );

        }

        button.addEventListener("click", () => {

            currentPage = page;

            displayRooms();

        });

        pagination.insertBefore(

            button,

            nextButton

        );

    }

}


// Pagination events

previousButton.addEventListener("click", () => {

    if (currentPage <= 1) return;

    currentPage--;

    displayRooms();

});

nextButton.addEventListener("click", () => {

    if (

        currentPage >=
        Math.ceil(rooms.length / roomsPerPage)

    ) return;

    currentPage++;

    displayRooms();

});


// Search with debounce

function scheduleSearch() {

    clearTimeout(searchTimer);

    latestRequest++;

    searchTimer = setTimeout(

        loadRooms,

        350

    );

}

searchInput.addEventListener(

    "input",

    scheduleSearch

);

priceFilter.addEventListener(

    "input",

    scheduleSearch

);

typeFilter.addEventListener("change", () => {

    clearTimeout(searchTimer);

    loadRooms();

});

statusFilter.addEventListener("change", () => {

    clearTimeout(searchTimer);

    loadRooms();

});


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


// Display room details

async function viewRoom(roomId) {

    const requestId = ++latestDetailRequest;

    dialogTitle.textContent = "Room Details";

    dialogContent.textContent = "Loading room...";

    if (!roomDialog.open) {

        roomDialog.showModal();

    }

    try {

        const response = await apiRequest(

            `/admin/rooms/${roomId}`

        );

        if (

            requestId !== latestDetailRequest

        ) return;

        const room = response.room;

        if (!room) {

            throw new Error("Room not found.");

        }

        dialogTitle.textContent = room.name;

        dialogContent.replaceChildren();


        // Room image

        const image = document.createElement("img");

        image.src = getRoomImage(room);

        image.alt = room.name;

        image.style.width = "100%";

        image.style.maxHeight = "220px";

        image.style.objectFit = "cover";

        image.style.borderRadius = "10px";

        image.style.marginBottom = "15px";

        image.onerror = () => {

            image.onerror = null;

            image.src =
                "../assets/images/hero_arch.jpg";

        };

        dialogContent.appendChild(image);


        // Room information

        const details = [

            ["Room Number", room.room_number],

            ["Room Name", room.name],

            [
                "Room Type",

                roomTypes[room.room_type] ||
                room.room_type
            ],

            ["Capacity", `${room.max_guests} Guests`],

            ["Room Size", `${room.size_m2} m²`],

            [
                "Price per Night",

                formatPrice(room.price_per_night)
            ],

            [
                "Status",

                room.is_active ? "Active" : "Inactive"
            ],

            ["Description", room.description]

        ];

        details.forEach(([label, value]) => {

            appendDetail(label, value);

        });

    } catch (error) {

        if (handleAuthenticationError(error)) return;

        if (

            requestId !== latestDetailRequest

        ) return;

        dialogContent.textContent =

            getErrorMessage(error);

    }

}


// Close room dialog

closeDialogButton.addEventListener("click", () => {

    roomDialog.close();

});

roomDialog.addEventListener("close", () => {

    latestDetailRequest++;

});

roomDialog.addEventListener("click", event => {

    if (event.target === roomDialog) {

        roomDialog.close();

    }

});


// Activate or deactivate room

async function toggleRoom(roomId, button) {

    if (updatingRoom) return;

    const room = rooms.find(

        item => Number(item.id) === Number(roomId)

    );

    if (!room) return;

    const newStatus = !room.is_active;

    const action = newStatus

        ? "activate"

        : "deactivate";

    const confirmed = window.confirm(

        `Are you sure you want to ${action} room ${room.room_number}?` +

        (

            newStatus

                ? ""

                : "\n\nThis prevents new reservations. Existing reservations are not automatically cancelled."

        )

    );

    if (!confirmed) return;

    updatingRoom = true;

    button.disabled = true;

    try {

        await apiRequest(

            `/admin/rooms/${roomId}`,

            {

                method: "PATCH",

                body: {

                    is_active: newStatus

                }

            }

        );

        await loadRooms();

    } catch (error) {

        if (handleAuthenticationError(error)) return;

        showMessage(

            getErrorMessage(error),

            true

        );

    } finally {

        updatingRoom = false;

        button.disabled = false;

    }

}


// Room action events

tableBody.addEventListener("click", event => {

    const button = event.target.closest(

        "button[data-action]"

    );

    if (!button || button.disabled) return;

    const roomId = button.dataset.roomId;

    switch (button.dataset.action) {

        case "view":

            viewRoom(roomId);

            break;

        case "edit":

            window.location.href =

                `room-form.html?room=${encodeURIComponent(roomId)}`;

            break;

        case "toggle":

            toggleRoom(roomId, button);

            break;

    }

});


// Logout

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


// Initialize page

async function initializeRoomsPage() {

    try {

        authorized = await checkAuthentication();

        if (!authorized) return;

        main.style.visibility = "visible";

        await loadRooms();

    } catch (error) {

        main.style.visibility = "visible";

        showMessage(

            getErrorMessage(error),

            true

        );

    }

}

initializeRoomsPage();
