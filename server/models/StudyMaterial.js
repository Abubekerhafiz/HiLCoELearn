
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

        // What kind of material this is: notes, slides, a past exam...
        materialType: {
            type: String,
            enum: ["Notes", "Slides", "Past exam", "Lab", "Other"],
            required: true
        },

        // The year the material belongs to (the year of the exam or the
        // lecture), not the year it was uploaded. Optional, because a
        // student often does not know it and should not be blocked.
        year: {
            type: Number,
            min: 1900,
            max: 2100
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
