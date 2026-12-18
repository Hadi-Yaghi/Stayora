import {
    apiRequest,
    getCurrentUser,
    logout
} from "./api.js";

// Form elements

const roomForm = document.getElementById("roomForm");
const main = document.querySelector(".room-form-main");

const roomNumber = document.getElementById("roomNumber");
const roomName = document.getElementById("roomName");
const roomType = document.getElementById("roomType");
const capacity = document.getElementById("capacity");
const roomSize = document.getElementById("roomSize");
const price = document.getElementById("price");
const description = document.getElementById("description");
const isActive = document.getElementById("isActive");

// Image elements

const imageInput = document.getElementById("roomImages");
const mainPreview = document.getElementById("mainRoomPreview");
const thumbnails = document.getElementById("roomImageThumbnails");

// Page elements

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
const formMessage = document.getElementById("form-message");

const saveButton = document.querySelector(".save-room-btn");
const logoutLink = document.querySelector(".admin-logout");

// Application state

const params = new URLSearchParams(window.location.search);
const roomId = params.get("room");

const editMode = roomId !== null;

let imageObjectUrl = null;
let authorized = false;
let formReady = false;
let saving = false;
let loggingOut = false;

let existingImage = "../assets/images/hero_arch.jpg";

const allowedImageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];


// Display feedback

function showMessage(message, isError = false) {

    formMessage.textContent = message;

    formMessage.style.color =
        isError ? "#b91c1c" : "#166534";

}

function getErrorMessage(error) {

    const errors = Object.values(
        error.errors || {}
    ).flat();

    return errors.length

        ? errors.join(" ")

        : error.message || "Something went wrong.";

}


// Authentication error handling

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


// Authentication protection

async function checkAuthentication() {

    const response = await getCurrentUser();

    const user = response.user;

    if (!user) {

        window.location.replace("../login.html");

        return false;

    }

    if (user.role !== "admin") {

        window.location.replace("../index.html");

        return false;

    }

    return true;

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

function releaseImagePreview() {

    if (imageObjectUrl) {

        URL.revokeObjectURL(imageObjectUrl);

        imageObjectUrl = null;

    }

}

function displayImage(src) {

    mainPreview.onerror = () => {

        mainPreview.onerror = null;

        mainPreview.src =
            "../assets/images/hero_arch.jpg";

    };

    mainPreview.src = src;

    thumbnails.replaceChildren();

    const thumbnail = document.createElement("img");

    thumbnail.src = src;

    thumbnail.alt = "Room image preview";

    thumbnail.onerror = () => {

        thumbnail.onerror = null;

        thumbnail.src =
            "../assets/images/hero_arch.jpg";

    };

    thumbnails.appendChild(thumbnail);

}


// Validate selected image

function validateImage(file) {

    if (!file) return true;

    if (!allowedImageTypes.includes(file.type)) {

        showMessage(
            "Please upload a JPG, PNG or WebP image.",
            true
        );

        return false;

    }

    if (file.size > 5 * 1024 * 1024) {

        showMessage(
            "The room image must not exceed 5 MB.",
            true
        );

        return false;

    }

    return true;

}


// Image preview

imageInput.addEventListener("change", () => {

    releaseImagePreview();

    showMessage("");

    const file = imageInput.files[0];

    if (!file) {

        displayImage(existingImage);

        return;

    }

    if (!validateImage(file)) {

        imageInput.value = "";

        displayImage(existingImage);

        return;

    }

    imageObjectUrl = URL.createObjectURL(file);

    displayImage(imageObjectUrl);

});

window.addEventListener("pagehide", releaseImagePreview);


// Populate room information in edit mode

function populateRoom(room) {

    roomNumber.value = room.room_number;

    roomName.value = room.name;

    roomType.value = room.room_type;

    capacity.value = room.max_guests;

    roomSize.value = room.size_m2;

    price.value = room.price_per_night;

    description.value = room.description;

    isActive.checked = room.is_active;

    existingImage = getRoomImage(room);

    displayImage(existingImage);

}


// Retrieve existing room

async function loadRoom() {

    const response = await apiRequest(
        `/admin/rooms/${roomId}`
    );

    if (!response.room?.id) {

        throw new Error("Room not found.");

    }

    populateRoom(response.room);

}


// Validate room information

function validateRoom() {

    showMessage("");

    const number = roomNumber.value.trim();
    const name = roomName.value.trim();
    const type = roomType.value;

    const guestCount = Number(capacity.value);
    const size = Number(roomSize.value);
    const nightlyPrice = Number(price.value);

    const roomDescription = description.value.trim();

    if (!number || number.length > 10) {

        showMessage(
            "Enter a room number of at most 10 characters.",
            true
        );

        roomNumber.focus();

        return false;

    }

    if (!name || name.length > 100) {

        showMessage(
            "Enter a room name of at most 100 characters.",
            true
        );

        roomName.focus();

        return false;

    }

    if (!["classic", "deluxe", "family", "suite"].includes(type)) {

        showMessage("Please select a valid room type.", true);

        return false;

    }

    if (
        !Number.isInteger(guestCount) ||
        guestCount < 1 ||
        guestCount > 100
    ) {

        showMessage(
            "Guest capacity must be between 1 and 100.",
            true
        );

        return false;

    }

    if (
        !Number.isFinite(size) ||
        size < 1 ||
        size > 9999.99 ||
        roomSize.validity.stepMismatch
    ) {

        showMessage(
            "Room size must be between 1 and 9999.99 m², with at most two decimal places.",
            true
        );

        return false;

    }

    if (
        !Number.isFinite(nightlyPrice) ||
        nightlyPrice < 0.01 ||
        nightlyPrice > 99999999.99 ||
        price.validity.stepMismatch
    ) {

        showMessage(
            "Please enter a valid price with at most two decimal places.",
            true
        );

        return false;

    }

    if (
        !roomDescription ||
        roomDescription.length > 5000
    ) {

        showMessage(
            "Description is required and must not exceed 5000 characters.",
            true
        );

        return false;

    }

    if (!validateImage(imageInput.files[0])) {

        return false;

    }

    return true;

}


// Collect room data

function getRoomData() {

    return {

        room_number: roomNumber.value.trim(),

        name: roomName.value.trim(),

        room_type: roomType.value,

        max_guests: Number(capacity.value),

        size_m2: Number(roomSize.value),

        price_per_night: Number(price.value),

        description: description.value.trim(),

        is_active: isActive.checked

    };

}


// Create multipart form data

function createFormData(data, image) {

    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {

        if (typeof value === "boolean") {

            formData.append(key, value ? "1" : "0");

        } else {

            formData.append(key, String(value));

        }

    });

    formData.append("image", image);

    return formData;

}


// Save room

roomForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!authorized || !formReady || saving) return;

    if (!validateRoom()) return;

    saving = true;

    saveButton.disabled = true;

    saveButton.textContent = "Saving Room...";

    let uncertainResult = false;

    try {

        const data = getRoomData();

        const image = imageInput.files[0];

        let response;

        if (image) {

            const formData = createFormData(data, image);

            if (editMode) {

                // PHP multipart PATCH requests are handled
                // using Laravel method overriding.

                formData.append("_method", "PATCH");

                response = await apiRequest(

                    `/admin/rooms/${roomId}`,

                    {
                        method: "POST",
                        body: formData
                    }

                );

            } else {

                response = await apiRequest(

                    "/admin/rooms",

                    {
                        method: "POST",
                        body: formData
                    }

                );

            }

        } else {

            // JSON request when no new image is selected

            response = await apiRequest(

                editMode

                    ? `/admin/rooms/${roomId}`

                    : "/admin/rooms",

                {

                    method: editMode ? "PATCH" : "POST",

                    body: data

                }

            );

        }

        if (!response.room?.id) {

            throw new Error(
                "Unable to confirm that the room was saved."
            );

        }

        alert(

            editMode

                ? "Room updated successfully."

                : "Room created successfully."

        );

        window.location.replace("rooms.html");

    } catch (error) {

        if (handleAuthenticationError(error)) return;

        uncertainResult =
            !error.status || error.status >= 500;

        let message = getErrorMessage(error);

        if (uncertainResult) {

            message +=
                " Check Room Management before submitting again.";

        }

        showMessage(message, true);

    } finally {

        saving = false;

        saveButton.disabled =
            !formReady || uncertainResult;

        saveButton.textContent =

            editMode

                ? "Update Room"

                : "Create Room";

    }

});


// Clear feedback while editing

roomForm.addEventListener("input", event => {

    if (event.target !== imageInput) {

        showMessage("");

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

async function initializePage() {

    saveButton.disabled = true;

    try {

        authorized = await checkAuthentication();

        if (!authorized) return;

        main.style.visibility = "visible";

        if (editMode) {

            if (!/^[1-9]\d*$/.test(roomId)) {

                throw new Error("Invalid room ID.");

            }

            pageTitle.textContent = "Edit Room";

            pageSubtitle.textContent =
                "Update the selected room's information.";

            saveButton.textContent = "Update Room";

            showMessage("Loading room information...");

            await loadRoom();

        } else {

            pageTitle.textContent = "Add Room";

            pageSubtitle.textContent =
                "Create a new room for Bonjour Beirut.";

            saveButton.textContent = "Create Room";

            isActive.checked = true;

            displayImage(existingImage);

        }

        formReady = true;

        saveButton.disabled = false;

        showMessage("");

    } catch (error) {

        if (handleAuthenticationError(error)) return;

        main.style.visibility = "visible";

        formReady = false;

        saveButton.disabled = true;

        showMessage(getErrorMessage(error), true);

    }

}

initializePage();
