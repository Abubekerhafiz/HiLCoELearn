const mongoose = require("mongoose");

// A fixed catalogue of courses. Uploading picks from this list instead of
// typing a course name, so "Database Systems", "database systems" and
// "DB Systems" can never become three different courses.
const courseSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        code: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            unique: true
        }
    },
    {
        timestamps: true
    }
);

const Course = mongoose.model("Course", courseSchema);

module.exports = Course;
