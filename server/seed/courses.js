// Adds any missing courses to the catalogue.
// Safe to run as often as you like: it never overwrites a course you
// have already edited, and never removes one.
//
//   cd server && npm run seed:courses

const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../.env") });

const Course = require("../models/Course");

// EDIT THIS LIST to match your actual courses.
const starterCourses = [
    { code: "SE301", name: "Database Systems" },
    { code: "SE302", name: "Data Structures" },
    { code: "SE303", name: "Operating Systems" },
    { code: "SE304", name: "Software Engineering" },
    { code: "SE333", name: "Mathematics for Natural Science" }
];

async function seed() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        let added = 0;

        for (const course of starterCourses) {
            const existing = await Course.findOne({ code: course.code });

            if (!existing) {
                await Course.create(course);
                added += 1;
                console.log(`  + ${course.code} ${course.name}`);
            }
        }

        const total = await Course.countDocuments();

        console.log(`\nAdded ${added} new course(s).`);
        console.log(`Catalogue now holds ${total} course(s).`);

    } catch (error) {
        console.error("Seeding failed:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
}

seed();
