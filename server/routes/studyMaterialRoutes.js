const express = require("express");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const StudyMaterial = require("../models/StudyMaterial");
const Course = require("../models/Course");

const MATERIAL_TYPES = ["Notes", "Slides", "Past exam", "Lab", "Other"];

router.post("/", protect, upload.array("files", 10), async (req, res) => {
    // Remove any files multer already wrote when we reject the request.
    const discardFiles = () => {
        if (req.files) {
            req.files.forEach((file) => {
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            });
        }
    };

    try {
        const { title, courseCode, materialType, description, year } = req.body;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                message: "Please select at least one file"
            });
        }

        if (!title?.trim() || !courseCode?.trim() || !materialType) {
            discardFiles();

            return res.status(400).json({
                message: "Title, course and material type are required"
            });
        }

        // The year is optional, but when it is given it has to be a
        // real year rather than whatever the field happens to contain.
        let materialYear = null;

        if (year !== undefined && year !== null && String(year).trim() !== "") {
            const parsedYear = Number(year);

            if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
                discardFiles();

                return res.status(400).json({
                    message: "Please enter a valid year, for example 2024"
                });
            }

            materialYear = parsedYear;
        }

        if (!MATERIAL_TYPES.includes(materialType)) {
            discardFiles();

            return res.status(400).json({
                message: "Please choose a valid material type"
            });
        }

        // The course name always comes from the catalogue, so the same
        // course can never be stored under two different spellings.
        const course = await Course.findOne({
            code: courseCode.trim().toUpperCase()
        });

        if (!course) {
            discardFiles();

            return res.status(400).json({
                message: "That course is not in the list yet"
            });
        }

        const materials = [];

        for (const file of req.files) {
            const extension = path.extname(file.originalname).toLowerCase();

            let category = "Document";

            if (extension === ".pdf") {
                category = "PDF";
            } else if ([".ppt", ".pptx"].includes(extension)) {
                category = "PPT";
            } else if ([".jpg", ".jpeg", ".png", ".webp"].includes(extension)) {
                category = "Image";
            }

            const materialData = {
                title: title.trim(),
                course: course.name,
                courseCode: course.code,
                materialType,
                description: description?.trim() || "",
                category,
                originalName: file.originalname,
                filename: file.filename,
                mimeType: file.mimetype,
                fileSize: file.size,
                uploader: req.user.id
            };

            // Only set the year when one was actually given, so an
            // omitted year stays absent rather than becoming null.
            if (materialYear !== null) {
                materialData.year = materialYear;
            }

            const material = await StudyMaterial.create(materialData);

            materials.push(material);
        }

        res.status(201).json({
            message: "Study materials uploaded successfully",
            materials
        });

    } catch (error) {
        discardFiles();
        console.error(error);

        res.status(500).json({
            message: "Failed to upload study materials"
        });
    }
});


// The library is the product, so reading it never requires an account.
// Uploads still do: `protect` stays on the POST route below.
router.get("/", async (req, res) => {
    try {
        const { courseCode, materialType, year } = req.query;

        const filter = {};

        if (courseCode) {
            filter.courseCode = courseCode.trim().toUpperCase();
        }

        if (materialType) {
            filter.materialType = materialType;
        }

        if (year !== undefined && year !== "") {
            const parsedYear = Number(year);

            if (!Number.isInteger(parsedYear)) {
                return res.status(400).json({
                    message: "Please enter a valid year, for example 2024"
                });
            }

            filter.year = parsedYear;
        }

        const materials = await StudyMaterial.find(filter)
            .populate("uploader", "name")
            .sort({ createdAt: -1 });

        res.status(200).json(materials);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to retrieve study materials"
        });
    }
});


// Extensions a browser can render by itself. Anything else (PPT, DOC)
// is forced to download rather than served inline, so an uploaded file
// can never be interpreted as a page on this origin.
const INLINE_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png", ".webp"]);

const uploadsDir = path.join(__dirname, "../uploads");

// Resolve a stored filename inside the uploads folder, or null if it
// tries to point anywhere else.
function resolveUpload(filename) {
    if (
        !filename ||
        filename.includes("..") ||
        filename.includes("/") ||
        filename.includes("\\")
    ) {
        return null;
    }

    return path.join(uploadsDir, filename);
}


// The file itself, served so the browser can render it in a preview.
// Public: the library is readable without an account.
router.get("/:id/file", async (req, res) => {
    try {
        const material = await StudyMaterial.findById(req.params.id);

        if (!material) {
            return res.status(404).json({
                message: "Study material not found"
            });
        }

        const filePath = resolveUpload(material.filename);

        if (!filePath || !fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "File not found on server"
            });
        }

        // Never let the browser guess the type of a stored file.
        res.setHeader("X-Content-Type-Options", "nosniff");

        if (INLINE_EXTENSIONS.has(path.extname(filePath).toLowerCase())) {
            return res.sendFile(filePath);
        }

        res.download(filePath, material.originalName);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to load study material"
        });
    }
});


router.get("/:id/download", async (req, res) => {
    try {
        // Find the material in MongoDB
        const material = await StudyMaterial.findById(req.params.id);

        if (!material) {
            return res.status(404).json({
                message: "Study material not found"
            });
        }

        // Build the path to the uploaded file
        const filePath = path.join(
            __dirname,
            "../uploads",
            material.filename
        );

        // Check if the file exists
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "File not found on server"
            });
        }

        // Send the file to the user
        res.download(filePath, material.originalName);

    } catch (error) {
        res.status(500).json({
            message: "Failed to download study material",
            error: error.message
        });
    }
});


module.exports = router;