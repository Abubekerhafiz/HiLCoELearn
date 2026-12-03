const express = require("express");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const StudyMaterial = require("../models/StudyMaterial");


router.post("/", protect, upload.array("files", 10), async (req, res) => {
    try {
        const { title, course, courseCode, description } = req.body;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                message: "Please select at least one file"
            });
        }

        if (!title?.trim() || !course?.trim() || !courseCode?.trim()) {
            req.files.forEach((file) => {
                fs.unlinkSync(file.path);
            });

            return res.status(400).json({
                message: "Title, course, and course code are required"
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
                course: course.trim(),
                courseCode: courseCode.trim(),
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
        if (req.files) {
            req.files.forEach((file) => {
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            });
        }

        res.status(500).json({
            message: "Failed to upload study materials",
            error: error.message
        });
    }
});


router.get("/", protect, async (req, res) => {
    try {
        const materials = await StudyMaterial.find()
            .populate("uploader", "name")
            .sort({ createdAt: -1 });

        res.status(200).json(materials);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve study materials",
            error: error.message
        });
    }
});


router.get("/:id/download", protect, async (req, res) => {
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