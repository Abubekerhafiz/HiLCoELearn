
const mongoose = require("mongoose");

const studyMaterialSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        course: {
            type: String,
            required: true,
            trim: true
        },

        courseCode: {
            type: String,
            required: true,
            trim: true,
            uppercase: true
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        category: {
            type: String,
            enum: ["PDF", "PPT", "Document", "Image"],
            required: true
        },

        originalName: {
            type: String,
            required: true
        },

        filename: {
            type: String,
            required: true
        },

        mimeType: {
            type: String,
            required: true
        },

        fileSize: {
            type: Number,
            required: true
        },

        uploader: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

const StudyMaterial = mongoose.model(
    "StudyMaterial",
    studyMaterialSchema
);

module.exports = StudyMaterial;
