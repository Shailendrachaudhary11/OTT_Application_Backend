// uploadMiddleware.js
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const rootDir = path.join(__dirname, "..");

// Allowed mime types
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/mkv", "video/webm", "video/avi"];

// Storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        let folder = "uploads/others";

        if (file.fieldname === "poster") folder = "uploads/posters/movies";
        else if (file.fieldname === "video") folder = "uploads/videos/movies";
        else if (file.fieldname === "posterSeries") folder = "uploads/posters/series";
        else if (file.fieldname === "videoTrailer") folder = "uploads/videos/series/trailers";
        else if (file.fieldname === "videoEpisode") folder = "uploads/videos/series/episodes";
        else if (file.fieldname === "avatar") folder = "uploads/avatar";
        else if (file.fieldname === "videoAds") folder = "uploads/videos/ads";
        else if (file.fieldname === "profileImage") folder = "uploads/profileImage";

        const fullPath = path.join(rootDir, folder);
        if (!fs.existsSync(fullPath)) fs.mkdirSync(fullPath, { recursive: true });

        cb(null, fullPath);
    },

    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        cb(null, uniqueName);
    }
});

//  FILE FILTER (IMPORTANT PART)
const fileFilter = (req, file, cb) => {

    /* -------- IMAGE FIELDS -------- */
    const imageFields = [
        "poster",
        "posterSeries",
        "avatar",
        "profileImage"
    ];

    /* -------- VIDEO FIELDS -------- */
    const videoFields = [
        "video",
        "videoTrailer",
        "videoEpisode",
        "videoAds"
    ];

    if (imageFields.includes(file.fieldname)) {
        if (!IMAGE_TYPES.includes(file.mimetype)) {
            return cb(new Error("Only image files allowed"), false);
        }
    }

    if (videoFields.includes(file.fieldname)) {
        if (!VIDEO_TYPES.includes(file.mimetype)) {
            return cb(new Error("Only video files allowed"), false);
        }
    }

    cb(null, true);
};

// Upload instance
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 200 * 1024 * 1024 // 200MB max (videos ke liye)
    }
});

module.exports = upload;
