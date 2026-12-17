const StudySession = require("../models/StudySession");

// Create a study session
const createStudySession = async (req, res) => {
    try {
        const { subject, topic, duration, date } = req.body;

        if (!subject || !topic || !duration || !date) {
            return res.status(400).json({
                message: "Please provide subject, topic, duration and date"
            });
        }

        const studySession = await StudySession.create({
            subject,
            topic,
            duration,
            date,
            user: req.user.id
        });

        res.status(201).json({
            message: "Study session created successfully",
            studySession
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// Get all study sessions belonging to logged-in user
const getStudySessions = async (req, res) => {
    try {
        const studySessions = await StudySession.find({
            user: req.user.id
        }).sort({ date: -1 });

        res.status(200).json({
            studySessions
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// Update a study session
const updateStudySession = async (req, res) => {
    try {
        const { subject, topic, duration, date } = req.body;

        if (!subject || !topic || !duration || !date) {
            return res.status(400).json({
                message: "Please provide subject, topic, duration and date"
            });
        }

        const studySession = await StudySession.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            {
                subject,
                topic,
                duration,
                date
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!studySession) {
            return res.status(404).json({
                message: "Study session not found"
            });
        }

        res.status(200).json({
            message: "Study session updated successfully",
            studySession
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};
// Delete a study session
const deleteStudySession = async (req, res) => {
    try {
        const studySession = await StudySession.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!studySession) {
            return res.status(404).json({
                message: "Study session not found"
            });
        }

        res.status(200).json({
            message: "Study session deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


module.exports = {
    createStudySession,
    getStudySessions,
    updateStudySession,
    deleteStudySession
};
