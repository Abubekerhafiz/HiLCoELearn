// Brings existing study materials in line with the course catalogue.
//
//   - course name is taken from the catalogue, so "Database syste," and
//     "maths" become the real course names
//   - materialType is filled in for documents uploaded before the field
//     existed (inferred from the title, defaulting to "Notes")
//
// Safe to re-run: it only touches fields that are wrong or missing.
//
//   cd server && node seed/migrate-materials.js

const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../.env") });

const Course = require("../models/Course");
const StudyMaterial = require("../models/StudyMaterial");

// Guess the material type from the title for older uploads.
function inferType(title) {
    const lower = title.toLowerCase();

    if (lower.includes("exam") || lower.includes("quiz")) return "Past exam";
    if (lower.includes("slide") || lower.includes("lecture")) return "Slides";
    if (lower.includes("lab")) return "Lab";

    return "Notes";
}

async function migrate() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const courses = await Course.find();
        const byCode = Object.fromEntries(
            courses.map((course) => [course.code, course])
        );

        const materials = await StudyMaterial.find();
        let fixed = 0;

        for (const material of materials) {
            const course = byCode[material.courseCode];
            const changes = {};

            // The catalogue is the source of truth for the course name.
            if (course && material.course !== course.name) {
                changes.course = course.name;
            }

            if (!material.materialType) {
                changes.materialType = inferType(material.title);
            }

            if (Object.keys(changes).length > 0) {
                Object.assign(material, changes);
                await material.save();
                fixed += 1;

                console.log(`  ~ "${material.title}"`);
                if (changes.course) {
                    console.log(`      course -> ${changes.course}`);
                }
                if (changes.materialType) {
                    console.log(`      type   -> ${changes.materialType}`);
                }
            }
        }

        const unmatched = materials.filter(
            (material) => !byCode[material.courseCode]
        );

        if (unmatched.length > 0) {
            console.log(
                `\n${unmatched.length} material(s) have a course code that is not in the catalogue:`
            );
            unmatched.forEach((material) => {
                console.log(
                    `  ! "${material.title}" -> ${material.courseCode}`
                );
            });
            console.log("Add those courses to seed/courses.js and re-run.");
        }

        console.log(`\nUpdated ${fixed} of ${materials.length} material(s).`);

    } catch (error) {
        console.error("Migration failed:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
}

migrate();
