
import { listRooms } from "./api.js";

const roomGrid = document.getElementById("room-grid");
const resultCount = document.getElementById("result-count");
const noResults = document.getElementById("no-results");

const roomType = document.getElementById("room-type");
const maxPrice = document.getElementById("max-price");
const priceValue = document.getElementById("price-value");
const capacity = document.getElementById("capacity");
const clearFilters = document.getElementById("clear-filters");

const availabilityForm = document.getElementById("availability-form");
const checkIn = document.getElementById("check-in");
const checkOut = document.getElementById("check-out");
const searchGuests = document.getElementById("search-guests");
const availabilityError = document.getElementById("availability-error");

let allRooms = [];

// Display rooms on the page
function displayRooms(rooms) {
  roomGrid.innerHTML = "";

  resultCount.textContent = `${rooms.length} rooms available`;

  noResults.hidden = rooms.length !== 0;

  rooms.forEach(room => {
    const roomCard = document.createElement("article");
    roomCard.className = "room-card";

    roomCard.innerHTML = `
      <img
        src="assets/images/${room.image}"
        alt="${room.name}"
        class="room-image"
      >

     
<div class="room-details">
  <h3>${room.name}</h3>

  <div class="room-meta">
    <span>♙ ${room.capacity} guests</span>
    <span>▦ ${room.size} m²</span>
  </div>

  <p>${room.description}</p>

  <div class="room-bottom">
    <span class="price">
      $${room.price} <small>/ night</small>
    </span>

    <button
      class="secondary-btn view-room-btn"
      type="button"
      data-room-id="${room.id}">
      View room →
    </button>
  </div>
</div>

    `;

    roomGrid.appendChild(roomCard);
  });
}

// Filter rooms
function filterRooms() {
  const selectedType = roomType.value;
  const selectedPrice = Number(maxPrice.value);
  const selectedCapacity = Number(capacity.value);

  const filteredRooms = allRooms.filter(room => {
    const matchesType =
      selectedType === "" || room.type === selectedType;

    const matchesPrice =
      room.price <= selectedPrice;

    const matchesCapacity =
      room.capacity >= selectedCapacity;

    return (
      room.active &&
      matchesType &&
      matchesPrice &&
      matchesCapacity
    );
  });

  displayRooms(filteredRooms);
}

// Room type filter
roomType.addEventListener("change", filterRooms);

// Maximum price filter
maxPrice.addEventListener("input", () => {
  priceValue.textContent = maxPrice.value;
  filterRooms();
});

// Guest capacity filter
capacity.addEventListener("change", filterRooms);

// Clear all filters
clearFilters.addEventListener("click", () => {
  roomType.value = "";
  maxPrice.value = 300;
  priceValue.textContent = "300";
  capacity.value = "2";

  filterRooms();
});

// Availability form
availabilityForm.addEventListener("submit", event => {
  event.preventDefault();

  availabilityError.textContent = "";

  const arrival = checkIn.value;
  const departure = checkOut.value;

  if (!arrival || !departure) {
    availabilityError.textContent =
      "Please select your check-in and check-out dates.";
    return;
  }

  if (new Date(departure) <= new Date(arrival)) {
    availabilityError.textContent =
      "Check-out must be after check-in.";
    return;
  }

  capacity.value = searchGuests.value;
  filterRooms();

  document.getElementById("rooms").scrollIntoView({
    behavior: "smooth"
  });
});

// Set today's date as the earliest check-in date
const today = new Date().toISOString().split("T")[0];

checkIn.min = today;
checkOut.min = today;

checkIn.addEventListener("change", () => {
  checkOut.min = checkIn.value;

  if (checkOut.value && checkOut.value <= checkIn.value) {
    checkOut.value = "";
  }
});

// Load rooms
async function initializeHomePage() {
  try {
    allRooms = await listRooms();
    displayRooms(allRooms);
  } catch (error) {
    console.error("Could not load rooms:", error);
    resultCount.textContent = "Unable to load rooms.";
  }
}

initializeHomePage();


// ROOM DETAILS POPUP

const roomDialog = document.getElementById("room-dialog");
const closeRoomDialog = document.getElementById("close-room-dialog");

const dialogRoomImage = document.getElementById("dialog-room-image");
const dialogRoomName = document.getElementById("dialog-room-name");
const dialogRoomDescription = document.getElementById("dialog-room-description");
const dialogRoomCapacity = document.getElementById("dialog-room-capacity");
const dialogRoomPrice = document.getElementById("dialog-room-price");

// Open the correct room details
roomGrid.addEventListener("click", event => {
  const button = event.target.closest(".view-room-btn");

  if (!button) return;

  const roomId = button.dataset.roomId;
  const room = allRooms.find(item => item.id === Number(roomId));

  if (!room) return;

  dialogRoomImage.src = `assets/images/${room.image}`;
  dialogRoomName.textContent = room.name;
  dialogRoomDescription.textContent = room.description;
  dialogRoomCapacity.textContent =
    `${room.capacity} guests · ${room.size} m²`;
  dialogRoomPrice.textContent = `$${room.price} / night`;

  roomDialog.showModal();
});

// Close popup
closeRoomDialog.addEventListener("click", () => {
  roomDialog.close();
});

// Close when clicking outside the popup
roomDialog.addEventListener("click", event => {
  if (event.target === roomDialog) {
    roomDialog.close();
  }
});

