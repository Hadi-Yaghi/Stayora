
const checkIn = document.getElementById("reservation-checkin");
const checkOut = document.getElementById("reservation-checkout");
const guests = document.getElementById("reservation-guests");
const roomSelect = document.getElementById("reservation-room");

const nextButton = document.querySelector(".next-button");

const roomPrices = {
  classic: 85,
  deluxe: 120,
  family: 180,
  suite: 250
};

// Set today's date as the earliest check-in
const today = new Date().toISOString().split("T")[0];

checkIn.min = today;
checkOut.min = today;

// Update checkout minimum date
checkIn.addEventListener("change", () => {
  checkOut.min = checkIn.value;

  if (checkOut.value && checkOut.value <= checkIn.value) {
    checkOut.value = "";
  }
});

// Calculate number of nights
function calculateNights() {
  if (!checkIn.value || !checkOut.value) return 0;

  const start = new Date(checkIn.value);
  const end = new Date(checkOut.value);

  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

// Update stay summary
function updateSummary() {
  const nights = calculateNights();
  const roomType = roomSelect.value;
  const price = roomPrices[roomType] || 0;
  const total = nights * price;

  const nightsElement = document.querySelector(
    ".summary-row:nth-of-type(4) strong"
  );

  const rateElement = document.querySelector(
    ".summary-row:nth-of-type(5) strong"
  );

  const totalElement = document.querySelector(
    ".summary-total strong:last-child"
  );

  if (nightsElement) {
    nightsElement.textContent = `${nights} Nights`;
  }

  if (rateElement) {
    rateElement.textContent = `$${price} / night`;
  }

  if (totalElement) {
    totalElement.textContent = `$${total}`;
  }
  // Update selected dates
const checkinSummary = document.getElementById("summary-checkin");
const checkoutSummary = document.getElementById("summary-checkout");
const guestsSummary = document.getElementById("summary-guests");

if (checkinSummary && checkIn.value) {
  checkinSummary.textContent = new Date(checkIn.value + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

if (checkoutSummary && checkOut.value) {
  checkoutSummary.textContent = new Date(checkOut.value + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

if (guestsSummary) {
  guestsSummary.textContent = `${guests.value} Guests`;
}
if (bedsSummary) {
  bedsSummary.textContent = `${guests.value} Beds`;
}
}

checkIn.addEventListener("change", updateSummary);
checkOut.addEventListener("change", updateSummary);
roomSelect.addEventListener("change", updateSummary);
guests.addEventListener("change", updateSummary);
const bedsSummary = document.getElementById("summary-beds");

// Validate reservation form
nextButton.addEventListener("click", () => {
  const name = document.getElementById("full-name").value.trim();
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();

  if (!name || !email || !phone) {
    alert("Please complete your name, email and phone number.");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    alert("Please enter a valid email address.");
    return;
  }

  if (!checkIn.value || !checkOut.value) {
    alert("Please select your check-in and check-out dates.");
    return;
  }

  if (calculateNights() <= 0) {
    alert("Check-out must be after check-in.");
    return;
  }

  alert("Your reservation details are ready for review!");
});

updateSummary();
