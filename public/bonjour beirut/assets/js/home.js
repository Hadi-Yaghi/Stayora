import {
    listRooms,
    getRoom,
    getAvailableRooms,
    getCurrentUser,
    logout
} from "./api.js";


// Room elements

const roomGrid = document.getElementById("room-grid");
const resultCount = document.getElementById("result-count");
const noResults = document.getElementById("no-results");


// Filter elements

const roomType = document.getElementById("room-type");
const maxPrice = document.getElementById("max-price");
const priceValue = document.getElementById("price-value");
const capacity = document.getElementById("capacity");
const clearFilters = document.getElementById("clear-filters");


// Availability elements

const availabilityForm = document.getElementById("availability-form");
const checkIn = document.getElementById("check-in");
const checkOut = document.getElementById("check-out");
const searchGuests = document.getElementById("search-guests");
const availabilityError = document.getElementById("availability-error");

const availabilityButton =
    availabilityForm.querySelector("button[type='submit']");


// Room dialog elements

const roomDialog = document.getElementById("room-dialog");
const closeRoomDialog = document.getElementById("close-room-dialog");

const dialogRoomImage = document.getElementById("dialog-room-image");
const dialogRoomName = document.getElementById("dialog-room-name");
const dialogRoomDescription =
    document.getElementById("dialog-room-description");

const dialogRoomCapacity =
    document.getElementById("dialog-room-capacity");

const dialogRoomPrice =
    document.getElementById("dialog-room-price");


// Application state

let allRooms = [];
let availabilitySearch = null;
let latestRequest = 0;
let latestRoomRequest = 0;


// Add Book Now button to room dialog

const bookNowButton = document.createElement("a");

bookNowButton.className = "primary-btn";
bookNowButton.textContent = "Book Now";
bookNowButton.style.display = "block";
bookNowButton.style.marginTop = "20px";

roomDialog.querySelector(".dialog-content")
    .appendChild(bookNowButton);


// Date formatting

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


// Room image handling

function getRoomImage(room) {

    const fallback = "assets/images/hero_arch.jpg";

    const seededImages = [
        "classic.jpg",
        "room0.jpg",
        "room1.jpg",
        "room2.jpg"
    ];

    const imagePath = room.image_path || "";

    const filename = imagePath.replace(/^\/+/, "");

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

function setRoomImage(element, room) {

    element.alt = room.name;

    element.onerror = () => {

        element.onerror = null;
        element.src = "assets/images/hero_arch.jpg";

    };

    element.src = getRoomImage(room);

}


// Format room price

function formatPrice(value) {

    return new Intl.NumberFormat("en-US", {

        style: "currency",
        currency: "USD"

    }).format(Number(value));

}


// Display room cards

function displayRooms(rooms) {

    roomGrid.replaceChildren();

    resultCount.textContent = availabilitySearch

        ? `${rooms.length} rooms available`

        : `${rooms.length} rooms found`;

    noResults.hidden = rooms.length !== 0;

    rooms.forEach(room => {

        const roomCard = document.createElement("article");

        roomCard.className = "room-card";

        roomCard.innerHTML = `

            <img class="room-image">

            <div class="room-details">

                <h3></h3>

                <div class="room-meta">
                    <span class="room-guests"></span>
                    <span class="room-size"></span>
                </div>

                <p class="room-description"></p>

                <div class="room-bottom">

                    <span class="price">
                        <span class="room-price"></span>
                        <small>/ night</small>
                    </span>

                    <button
                        class="secondary-btn view-room-btn"
                        type="button">

                        View room →

                    </button>

                </div>

            </div>

        `;

        setRoomImage(
            roomCard.querySelector(".room-image"),
            room
        );

        roomCard.querySelector("h3").textContent = room.name;

        roomCard.querySelector(".room-guests").textContent =
            `♙ ${room.max_guests} guests`;

        roomCard.querySelector(".room-size").textContent =
            `▦ ${room.size_m2} m²`;

        roomCard.querySelector(".room-description").textContent =
            room.description;

        roomCard.querySelector(".room-price").textContent =
            formatPrice(room.price_per_night);

        roomCard.querySelector(".view-room-btn").dataset.roomId =
            room.id;

        roomGrid.appendChild(roomCard);

    });

}


// Collect selected filters

function getFilters() {

    const filters = {

        max_price: Number(maxPrice.value),

        guests: Math.max(
            Number(capacity.value),
            availabilitySearch?.guests || 1
        )

    };

    if (roomType.value) {

        filters.room_type = roomType.value;

    }

    return filters;

}


// Retrieve filtered rooms from Laravel

async function loadRooms() {

    const requestId = ++latestRequest;

    resultCount.textContent = "Loading rooms...";

    noResults.hidden = true;

    roomGrid.replaceChildren();

    try {

        const filters = getFilters();

        let rooms;

        if (availabilitySearch) {

            rooms = await getAvailableRooms({

                check_in: availabilitySearch.check_in,
                check_out: availabilitySearch.check_out,

                ...filters

            });

        } else {

            rooms = await listRooms(filters);

        }

        // Ignore outdated API responses

        if (requestId !== latestRequest) return false;

        allRooms = rooms;

        displayRooms(allRooms);

        return true;

    } catch (error) {

        if (requestId !== latestRequest) return false;

        allRooms = [];

        resultCount.textContent =
            error.message || "Unable to load rooms.";

        return false;

    }

}


// Room type filter

roomType.addEventListener("change", loadRooms);


// Maximum price filter

maxPrice.addEventListener("input", () => {

    priceValue.textContent = maxPrice.value;

});

maxPrice.addEventListener("change", loadRooms);


// Guest capacity filter

capacity.addEventListener("change", loadRooms);


// Clear filters and availability search

clearFilters.addEventListener("click", () => {

    roomType.value = "";

    maxPrice.value = maxPrice.max;

    priceValue.textContent = maxPrice.value;

    capacity.value = "1";

    searchGuests.value = "2";

    checkIn.value = "";
    checkOut.value = "";

    checkOut.min = nextDate(formatDate(new Date()));

    availabilitySearch = null;

    availabilityError.textContent = "";

    loadRooms();

});


// Availability search

availabilityForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (availabilityButton.disabled) return;

    availabilityError.textContent = "";

    const arrival = checkIn.value;
    const departure = checkOut.value;
    const guests = Number(searchGuests.value);

    const today = formatDate(new Date());

    if (!arrival || !departure) {

        availabilityError.textContent =
            "Please select check-in and check-out dates.";

        return;

    }

    if (arrival < today) {

        availabilityError.textContent =
            "Check-in cannot be in the past.";

        return;

    }

    if (departure <= arrival) {

        availabilityError.textContent =
            "Check-out must be after check-in.";

        return;

    }

    if (!Number.isInteger(guests) || guests < 1) {

        availabilityError.textContent =
            "Please select a valid number of guests.";

        return;

    }

    availabilitySearch = {

        check_in: arrival,
        check_out: departure,
        guests: guests

    };

    capacity.value = searchGuests.value;

    availabilityButton.disabled = true;

    availabilityButton.textContent = "Searching...";

    try {

        const success = await loadRooms();

        if (success) {

            document.getElementById("rooms").scrollIntoView({

                behavior: "smooth"

            });

        } else {

            availabilityError.textContent =
                "Unable to complete the availability search. Check the room results.";

        }

    } finally {

        availabilityButton.disabled = false;

        availabilityButton.textContent = "Check availability";

    }

});


// Minimum permitted dates

const today = formatDate(new Date());

checkIn.min = today;

checkOut.min = nextDate(today);


checkIn.addEventListener("change", () => {

    checkOut.min = nextDate(checkIn.value || today);

    if (checkOut.value && checkOut.value < checkOut.min) {

        checkOut.value = "";

    }

});


// Room details

roomGrid.addEventListener("click", async event => {

    const button = event.target.closest(".view-room-btn");

    if (!button || button.disabled) return;

    const roomId = Number(button.dataset.roomId);

    const requestId = ++latestRoomRequest;

    button.disabled = true;
    button.textContent = "Loading...";

    try {

        const room = await getRoom(roomId);

        if (requestId !== latestRoomRequest) return;

        if (!room) {

            alert("This room is no longer available.");

            await loadRooms();

            return;

        }

        setRoomImage(dialogRoomImage, room);

        dialogRoomName.textContent = room.name;

        dialogRoomDescription.textContent =
            room.description;

        dialogRoomCapacity.textContent =
            `${room.max_guests} guests · ${room.size_m2} m²`;

        dialogRoomPrice.textContent =
            `${formatPrice(room.price_per_night)} / night`;

        const params = new URLSearchParams({

            room_id: room.id

        });

        if (availabilitySearch) {

            params.set(
                "check_in",
                availabilitySearch.check_in
            );

            params.set(
                "check_out",
                availabilitySearch.check_out
            );

            params.set(
                "guests",
                getFilters().guests
            );

        }

        bookNowButton.href =
            `reservation.html?${params.toString()}`;

        if (!roomDialog.open) {

            roomDialog.showModal();

        }

    } catch (error) {

        if (requestId === latestRoomRequest) {

            alert(error.message || "Unable to load room details.");

        }

    } finally {

        button.disabled = false;
        button.textContent = "View room →";

    }

});


// Close room details dialog

closeRoomDialog.addEventListener("click", () => {

    roomDialog.close();

});

roomDialog.addEventListener("click", event => {

    if (event.target === roomDialog) {

        roomDialog.close();

    }

});


// Dynamic authentication navigation

async function initializeNavigation() {

    const loginButton =
        document.querySelector(".nav-buttons .login-btn");

    const registerButton =
        document.querySelector(".nav-buttons .register-btn");

    const accountLink =
        document.querySelector(".nav-links a[href='account.html']");

    try {

        const response = await getCurrentUser();

        const user = response.user;

        if (!user) return;

        loginButton.style.display = "none";

        registerButton.textContent = "Logout";
        registerButton.href = "#";

        if (user.role === "admin") {

            accountLink.textContent = "Dashboard";
            accountLink.href = "admin/dashboard.html";

        } else if (!user.email_verified_at) {

            accountLink.textContent = "Verify Email";
            accountLink.href = "register.html?mode=verify";

        }

        registerButton.addEventListener("click", async event => {

            event.preventDefault();

            if (registerButton.dataset.busy === "true") return;

            registerButton.dataset.busy = "true";
            registerButton.textContent = "Logging out...";

            try {

                await logout();

                window.location.replace("index.html");

            } catch (error) {

                if (error.status === 401) {

                    window.location.replace("index.html");

                    return;

                }

                alert(error.message || "Unable to log out.");

            } finally {

                registerButton.dataset.busy = "false";
                registerButton.textContent = "Logout";

            }

        });

    } catch (error) {

        if (error.status !== 401) {

            console.error("Unable to check session:", error);

        }

    }

}


// Initialize homepage

async function initializeHomePage() {

    try {

        const rooms = await listRooms();

        if (rooms.length > 0) {

            const prices = rooms.map(
                room => Number(room.price_per_night)
            );

            const lowestPrice = Math.floor(
                Math.min(...prices)
            );

            const highestPrice = Math.max(
                300,
                Math.ceil(Math.max(...prices))
            );

            maxPrice.min = Math.min(80, lowestPrice);
            maxPrice.max = highestPrice;
            maxPrice.value = highestPrice;

            priceValue.textContent = maxPrice.value;

            const priceLabels =
                document.querySelectorAll(".price-range span");

            if (priceLabels.length === 2) {

                priceLabels[0].textContent = `$${maxPrice.min}`;
                priceLabels[1].textContent = `$${maxPrice.max}`;

            }

            const highestCapacity = Math.min(

                100,

                Math.max(
                    4,
                    ...rooms.map(room => Number(room.max_guests))
                )

            );

            for (const select of [capacity, searchGuests]) {

                for (let guests = 5; guests <= highestCapacity; guests++) {

                    if (!select.querySelector(`option[value="${guests}"]`)) {

                        select.add(
                            new Option(`${guests} guests`, guests)
                        );

                    }

                }

            }

        }

        capacity.value = "1";

        await loadRooms();

    } catch (error) {

        resultCount.textContent =
            error.message || "Unable to load rooms.";

    }

}
/* =========================================
   BONJOUR BEIRUT - BACKGROUND MUSIC
========================================= */

const hotelMusic = document.getElementById("background-music");
const musicToggle = document.getElementById("music-toggle");
const musicIcon = document.getElementById("music-icon");
const musicPlayer = document.querySelector(".hotel-music-player");
const musicFeedback = document.getElementById("music-feedback");

if (hotelMusic && musicToggle && musicIcon && musicPlayer) {

    // Set default volume to 20%

    hotelMusic.volume = 0.20;

    // Play or pause music

    musicToggle.addEventListener("click", async () => {

        musicFeedback.textContent = "";

        if (hotelMusic.paused) {

            try {

                await hotelMusic.play();

            } catch (error) {

                console.error("Music playback failed:", error);

                musicFeedback.textContent =
                    "Music is currently unavailable.";

            }

        } else {

            hotelMusic.pause();

        }

    });

    // Update interface when playing

    hotelMusic.addEventListener("play", () => {

        musicIcon.textContent = "Ⅱ";

        musicToggle.setAttribute("aria-label", "Pause music");
        musicToggle.title = "Pause music";

        musicPlayer.classList.add("playing");

    });

    // Update interface when paused

    hotelMusic.addEventListener("pause", () => {

        musicIcon.textContent = "▶";

        musicToggle.setAttribute("aria-label", "Play music");
        musicToggle.title = "Play music";

        musicPlayer.classList.remove("playing");

    });

}

initializeHomePage();

initializeNavigation();
