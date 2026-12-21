const Course = require("../models/Course");
const StudyMaterial = require("../models/StudyMaterial");

// List every course with how many materials it has, so a student can
// see at a glance which courses are covered and which are still empty.
const getCourses = async (req, res) => {
    try {
        const courses = await Course.find().sort({ code: 1 });

        const counts = await StudyMaterial.aggregate([
            { $group: { _id: "$courseCode", count: { $sum: 1 } } }
        ]);

        const countByCode = Object.fromEntries(
            counts.map((entry) => [entry._id, entry.count])
        );

        res.status(200).json({
            courses: courses.map((course) => ({
                _id: course._id,
                name: course.name,
                code: course.code,
                materialCount: countByCode[course.code] || 0
            }))
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to retrieve courses"
        });
    }
};

// Let a student add a course that is not in the list yet.
const createCourse = async (req, res) => {
    try {
        const { name, code } = req.body;

        if (!name?.trim() || !code?.trim()) {
            return res.status(400).json({
                message: "Course name and code are required"
            });
        }

        const normalisedCode = code.trim().toUpperCase();

        const existing = await Course.findOne({ code: normalisedCode });

        if (existing) {
            return res.status(400).json({
                message: "That course code is already in the list"
            });
        }

        const course = await Course.create({
            name: name.trim(),
            code: normalisedCode
        });

        res.status(201).json({
            message: "Course added successfully",
            course
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to add the course"
        });
    }
};

module.exports = {
    getCourses,
    createCourse
};
