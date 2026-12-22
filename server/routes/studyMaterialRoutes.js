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
        const { title, courseCode, materialType, description } = req.body;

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

            const material = await StudyMaterial.create({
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
            });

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
        const { courseCode, materialType } = req.query;

        const filter = {};

        if (courseCode) {
            filter.courseCode = courseCode.trim().toUpperCase();
        }

        if (materialType) {
            filter.materialType = materialType;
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