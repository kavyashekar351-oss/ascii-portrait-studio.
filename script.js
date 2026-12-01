
// ======================================
// INTERACTIVE ASCII PORTRAIT STUDIO
// ======================================

const canvas = document.getElementById("portraitCanvas");
const ctx = canvas.getContext("2d");

const upload = document.getElementById("imageUpload");
const colorMode = document.getElementById("colorMode");
const density = document.getElementById("density");
const interaction = document.getElementById("interaction");
const resetBtn = document.getElementById("resetBtn");
const downloadBtn = document.getElementById("downloadBtn");

// ASCII characters from dark to bright
const characters = "@%#*+=-:. ";

// Canvas settings
const cellWidth = 6;
const cellHeight = 10;

let photo = new Image();
let imageLoaded = false;
let particles = [];

let mouse = {
    x: -1000,
    y: -1000
};

let animationFrame = null;

// Available themes
const themes = {
    white: "#ffffff",
    purple: "#d7a5ff",
    gold: "#ffd166",
    green: "#39ff88"
};

// ======================================
// INITIAL CANVAS
// ======================================

function showWelcome() {
    canvas.width = 900;
    canvas.height = 600;

    ctx.fillStyle = "#08070d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#bd83ff";
    ctx.font = "24px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "Upload your photograph to begin",
        canvas.width / 2,
        canvas.height / 2
    );
}

showWelcome();

// ======================================
// IMAGE UPLOAD
// ======================================

upload.addEventListener("change", function(event) {

    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please upload a valid image.");
        return;
    }

    const objectURL = URL.createObjectURL(file);

    const newImage = new Image();

    newImage.onload = function() {

        photo = newImage;
        imageLoaded = true;

        URL.revokeObjectURL(objectURL);

        createPortrait();
    };

    newImage.onerror = function() {

        URL.revokeObjectURL(objectURL);

        alert("Unable to load this image. Please try another photo.");
    };

    newImage.src = objectURL;
});

// ======================================
// CREATE HIGH-RESOLUTION ASCII DATA
// ======================================

function createPortrait() {

    if (!imageLoaded) return;

    const columns = 90 + Number(density.value) * 20;

    const imageRatio = photo.width / photo.height;

    const rows = Math.ceil(
        columns * cellWidth / (cellHeight * imageRatio)
    );

    canvas.width = columns * cellWidth;
    canvas.height = rows * cellHeight;

    const offscreen = document.createElement("canvas");

    offscreen.width = canvas.width;
    offscreen.height = canvas.height;

    const offCtx = offscreen.getContext("2d", {
        willReadFrequently: true
    });

    // Dark background
    offCtx.fillStyle = "#08070d";
    offCtx.fillRect(0, 0, offscreen.width, offscreen.height);

    // Preserve image aspect ratio
    const scale = Math.min(
        canvas.width / photo.width,
        canvas.height / photo.height
    );

    const imageWidth = photo.width * scale;
    const imageHeight = photo.height * scale;

    const imageX = (canvas.width - imageWidth) / 2;
    const imageY = (canvas.height - imageHeight) / 2;

    offCtx.imageSmoothingEnabled = true;
    offCtx.imageSmoothingQuality = "high";

    offCtx.drawImage(
        photo,
        imageX,
        imageY,
        imageWidth,
        imageHeight
    );

    const pixels = offCtx.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
    ).data;

    particles = [];

    // Convert image pixels into characters
    for (let y = 0; y < rows; y++) {

        for (let x = 0; x < columns; x++) {

            const px = x * cellWidth + Math.floor(cellWidth / 2);
            const py = y * cellHeight + Math.floor(cellHeight / 2);

            const index = (py * canvas.width + px) * 4;

            const r = pixels[index];
            const g = pixels[index + 1];
            const b = pixels[index + 2];

            const brightness =
                (0.299 * r + 0.587 * g + 0.114 * b) / 255;

            const charIndex = Math.min(
                characters.length - 1,
                Math.floor((1 - brightness) * (characters.length - 1))
            );

            particles.push({

                x: x * cellWidth,
                y: y * cellHeight,

                character: characters[charIndex],

                r: r,
                g: g,
                b: b,

                offsetX: 0,
                offsetY: 0

            });
        }
    }

    mouse.x = -1000;
    mouse.y = -1000;

    startAnimation();
}

// ======================================
// ANIMATION
// ======================================

function startAnimation() {

    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
    }

    animate();
}

function animate() {

    animationFrame = requestAnimationFrame(animate);

    if (!imageLoaded) return;

    ctx.fillStyle = "#08070d";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.font = "10px monospace";
    ctx.textBaseline = "top";

    const selectedTheme = colorMode.value;
    const radius = Number(interaction.value);

    for (const p of particles) {

        const centerX = p.x + cellWidth / 2;
        const centerY = p.y + cellHeight / 2;

        const dx = mouse.x - centerX;
        const dy = mouse.y - centerY;

        const distance = Math.sqrt(dx * dx + dy * dy);

        let targetX = 0;
        let targetY = 0;

        // Mouse repulsion effect
        if (distance < radius && distance > 0) {

            const force = (radius - distance) / radius;

            targetX = -(dx / distance) * force * 24;
            targetY = -(dy / distance) * force * 24;
        }

        // Smooth particle movement
        p.offsetX += (targetX - p.offsetX) * 0.20;
        p.offsetY += (targetY - p.offsetY) * 0.20;

        // Select character colour
        if (selectedTheme === "original") {

            ctx.fillStyle = `rgb(${p.r},${p.g},${p.b})`;

        } else {

            ctx.fillStyle = themes[selectedTheme] || "#ffffff";
        }

        // Draw character
        if (p.character !== " ") {

            ctx.fillText(
                p.character,
                p.x + p.offsetX,
                p.y + p.offsetY
            );
        }
    }
}

// ======================================
// MOUSE AND TOUCH INTERACTION
// ======================================

function updatePointer(event) {

    const rect = canvas.getBoundingClientRect();

    let clientX;
    let clientY;

    if (event.touches && event.touches.length > 0) {

        clientX = event.touches[0].clientX;
        clientY = event.touches[0].clientY;

    } else {

        clientX = event.clientX;
        clientY = event.clientY;
    }

    mouse.x =
        (clientX - rect.left) * (canvas.width / rect.width);

    mouse.y =
        (clientY - rect.top) * (canvas.height / rect.height);
}

canvas.addEventListener("mousemove", updatePointer);

canvas.addEventListener("touchstart", function(event) {

    updatePointer(event);

}, { passive: true });

canvas.addEventListener("touchmove", function(event) {

    event.preventDefault();
    updatePointer(event);

}, { passive: false });

function resetPointer() {

    mouse.x = -1000;
    mouse.y = -1000;
}

canvas.addEventListener("mouseleave", resetPointer);
canvas.addEventListener("touchend", resetPointer);
canvas.addEventListener("touchcancel", resetPointer);

// ======================================
// DENSITY CONTROL
// ======================================

density.addEventListener("input", function() {

    if (imageLoaded) {
        createPortrait();
    }
});

// ======================================
// COLOUR CONTROL
// ======================================

colorMode.addEventListener("change", function() {

    // Animation automatically applies the selected theme.
});

// ======================================
// INTERACTION STRENGTH
// ======================================

interaction.addEventListener("input", function() {

    // Animation automatically reads the latest value.
});

// ======================================
// RESET BUTTON
// ======================================

resetBtn.addEventListener("click", function() {

    resetPointer();

    particles.forEach(p => {

        p.offsetX = 0;
        p.offsetY = 0;

    });
});

// ======================================
// DOWNLOAD IMAGE
// ======================================

downloadBtn.addEventListener("click", function() {

    if (!imageLoaded) {

        alert("Please upload a photograph first.");
        return;
    }

    // Export a clean, undistorted ASCII portrait
    const exportCanvas = document.createElement("canvas");

    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;

    const exportCtx = exportCanvas.getContext("2d");

    exportCtx.fillStyle = "#08070d";

    exportCtx.fillRect(
        0,
        0,
        exportCanvas.width,
        exportCanvas.height
    );

    exportCtx.font = "10px monospace";
    exportCtx.textBaseline = "top";

    for (const p of particles) {

        if (p.character === " ") continue;

        if (colorMode.value === "original") {

            exportCtx.fillStyle =
                `rgb(${p.r},${p.g},${p.b})`;

        } else {

            exportCtx.fillStyle =
                themes[colorMode.value] || "#ffffff";
        }

        exportCtx.fillText(
            p.character,
            p.x,
            p.y
        );
    }

    const link = document.createElement("a");

    link.download = "my-interactive-ascii-portrait.png";

    link.href = exportCanvas.toDataURL("image/png");

    link.click();
});
