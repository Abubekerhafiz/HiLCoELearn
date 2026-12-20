
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Create the uploads folder if it doesn't exist
const uploadFolder = path.join(__dirname, "../uploads");

fs.mkdirSync(uploadFolder, { recursive: true });

// Configure where uploaded files will be stored
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadFolder);
    },

    filename: (req, file, cb) => {
        const uniqueName = `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
        cb(null, uniqueName);
    }
});

// Allowed file extensions
const allowedExtensions = [
    ".pdf",
    ".ppt",
    ".pptx",
    ".doc",
    ".docx",
    ".jpg",
    ".jpeg",
    ".png",
    ".webp"
];

// Check which files are allowed
const fileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (allowedExtensions.includes(extension)) {
        cb(null, true);
    } else {
        // Mark it as a client mistake (400), not a server fault (500)
        const error = new Error(
            "Unsupported file type. Please upload PDF, PPT, DOC, or image files."
        );
        error.statusCode = 400;
        cb(error);
    }
};

// Configure upload limits
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 10
    }
});

module.exports = upload;
