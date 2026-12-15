
document.addEventListener("DOMContentLoaded", function () {

    const roomForm = document.getElementById("roomForm");
    const imageInput = document.getElementById("roomImages");
    const mainPreview = document.getElementById("mainRoomPreview");
    const thumbnails = document.getElementById("roomImageThumbnails");

    let imageObjectUrls = [];

    // IMAGE UPLOAD AND PREVIEW
    imageInput.addEventListener("change", function () {

        const files = Array.from(imageInput.files);

        // Clear previous previews
        imageObjectUrls.forEach(url => URL.revokeObjectURL(url));
        imageObjectUrls = [];

        thumbnails.innerHTML = "";

        if (files.length === 0) {
            return;
        }

        for (const file of files) {

            if (!["image/jpeg", "image/png"].includes(file.type)) {
                alert("Please upload JPG or PNG images only.");
                imageInput.value = "";
                thumbnails.innerHTML = "";
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                alert("Each image must be smaller than 5 MB.");
                imageInput.value = "";
                thumbnails.innerHTML = "";
                return;
            }
        }

        files.forEach((file, index) => {

            const imageUrl = URL.createObjectURL(file);
            imageObjectUrls.push(imageUrl);

            // First image becomes the main preview
            if (index === 0) {
                mainPreview.src = imageUrl;
            }

            // Create thumbnail
            const thumbnail = document.createElement("img");
            thumbnail.src = imageUrl;
            thumbnail.alt = `Room image ${index + 1}`;

            thumbnail.addEventListener("click", function () {
                mainPreview.src = imageUrl;
            });

            thumbnails.appendChild(thumbnail);
        });

    });


    // SAVE ROOM FORM
    roomForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const roomNumber = document.getElementById("roomNumber").value.trim();
        const roomType = document.getElementById("roomType").value;
        const capacity = Number(document.getElementById("capacity").value);
        const price = Number(document.getElementById("price").value);
        const description = document.getElementById("description").value.trim();

        // Validate room number
        if (!roomNumber) {
            alert("Please enter a room number.");
            return;
        }

        // Validate capacity
        if (capacity < 1) {
            alert("Capacity must be at least 1 guest.");
            return;
        }

        // Validate price
        if (!Number.isFinite(price) || price <= 0) {
            alert("Please enter a valid price.");
            return;
        }

        // Collect selected amenities
        const amenities = Array.from(
            document.querySelectorAll('input[name="amenities"]:checked')
        ).map(item => item.value);

        // Collect room information
        const roomData = {
            roomNumber,
            roomType,
            capacity,
            price,
            description,
            amenities,
            images: Array.from(imageInput.files).map(file => file.name)
        };

        console.log("Room information:", roomData);

        alert("Room information validated successfully!");

        // Backend saving will be connected through api.js.
        // This demo does not permanently save the room yet.

    });

});
