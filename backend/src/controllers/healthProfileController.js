const patientService = require("../services/patientService");
const healthProfileService = require("../services/healthProfileService");
const { normalizeCurrentMedication, normalizePreviousMedication } = require("../utils/medicationInput");

// Find the logged-in patient (health profile always belongs to the person who is signed in)
const requirePatient = async (req, res) => {
    if (!req.user || req.user.role !== "patient") {
        res.status(403).json({ success: false, message: "Only patients have a health profile." });
        return null;
    }
    const patient = await patientService.getPatientByUserId(req.user.user_id);
    if (!patient) {
        res.status(404).json({ success: false, message: "Patient profile not found." });
        return null;
    }
    return patient.patient_id;
};

const getMyHealthProfile = async (req, res) => {
    try {
        const patientId = await requirePatient(req, res);
        if (!patientId) return;

        const data = await healthProfileService.getHealthProfile(patientId);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("Get health profile error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to load your health profile." });
    }
};

const saveMyHealthProfile = async (req, res) => {
    try {
        const patientId = await requirePatient(req, res);
        if (!patientId) return;

        const body = req.body || {};
        const parsed = healthProfileService.validatePayload(body);
        if (parsed.error) {
            return res.status(400).json({ success: false, message: parsed.error });
        }

        // Medicines (all optional)
        const meds = body.medications || {};
        const current = [];
        const previous = [];

        if (meds.taking_any) {
            const list = Array.isArray(meds.current) ? meds.current : [];
            if (list.length > 15) return res.status(400).json({ success: false, message: "Please add at most 15 current medicines." });
            for (const item of list) {
                const n = normalizeCurrentMedication(item);
                if (n.error) return res.status(400).json({ success: false, message: `Current medicine: ${n.error}` });
                current.push(n.value);
            }
        }
        if (meds.changed_any) {
            const list = Array.isArray(meds.previous) ? meds.previous : [];
            if (list.length > 15) return res.status(400).json({ success: false, message: "Please add at most 15 previous medicines." });
            for (const item of list) {
                const n = normalizePreviousMedication(item);
                if (n.error) return res.status(400).json({ success: false, message: `Previous medicine: ${n.error}` });
                previous.push(n.value);
            }
        }

        const summary = await healthProfileService.saveHealthProfile(patientId, parsed.value, { current, previous });

        return res.status(200).json({
            success: true,
            message: "Your health profile has been saved.",
            data: summary
        });
    } catch (error) {
        console.error("Save health profile error:", error.message);
        if (error.code === "ER_NO_SUCH_TABLE" || error.code === "ER_BAD_FIELD_ERROR") {
            return res.status(500).json({
                success: false,
                message: "Database is not up to date. Run database/11_health_profile.sql, then try again."
            });
        }
        return res.status(500).json({ success: false, message: "Failed to save your health profile." });
    }
};

module.exports = { getMyHealthProfile, saveMyHealthProfile };
