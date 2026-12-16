const bcrypt = require("bcrypt");

const patientService = require("../services/patientService");//Imports the database service
const jwt = require("jsonwebtoken");

// Get all patients
const getAllPatients = async (req, res) => {
    try {
        const patients = await patientService.getAllPatients();

        res.status(200).json({
            success: true,
            count: patients.length,
            data: patients
        });

    } catch (error) {
        console.error("Error fetching patients:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve patients."
        });
    }
};

// Get a patient by ID
const getPatientById = async (req, res) => {
    try {
        const patientId = req.params.id;

        const patient = await patientService.getPatientById(patientId);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        if (!["admin", "patient"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access patient profiles."
            });
        }

        if (req.user.role === "patient" &&
            Number(req.user.user_id) !== Number(patient.user_id)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this patient profile."
            });
        }

        if (req.user.role === "admin") {
            // Admins may see only the minimum account-directory fields.
            const { patient_id, user_id, full_name, email, phone, created_at } = patient;
            return res.status(200).json({
                success: true,
                data: { patient_id, user_id, full_name, email, phone, created_at }
            });
        }

        return res.status(200).json({
            success: true,
            data: patient
        });

    } catch (error) {
        console.error("Error fetching patient:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve patient."
        });
    }
};



// ---------------------------------------------------------------
// Shared validation for registration and profile update.
// Only name, email (and password when registering) are required;
// everything else may be left blank and is then saved as NULL.
// ---------------------------------------------------------------
const GENDERS = ["male", "female", "other", "prefer_not_to_say"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const cleanProfileFields = (body, { requirePassword }) => {
    const str = (v) => (typeof v === "string" ? v.trim() : "");

    const full_name = str(body.full_name);
    const email = str(body.email).toLowerCase();
    const phone = str(body.phone);
    const date_of_birth = str(body.date_of_birth);
    const gender = str(body.gender);
    const blood_group = str(body.blood_group);
    const address = str(body.address);

    if (full_name.length < 2 || full_name.length > 100) {
        return { error: "Full name is required (2-100 characters)." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100) {
        return { error: "Please enter a valid email address." };
    }
    if (requirePassword) {
        if (typeof body.password !== "string" || body.password.length < 8 || body.password.length > 72) {
            return { error: "Password must be between 8 and 72 characters." };
        }
    }
    if (phone && !/^[0-9+()\-\s]{6,20}$/.test(phone)) {
        return { error: "Please enter a valid phone number (digits, +, - and spaces only)." };
    }
    if (date_of_birth) {
        if (!patientService.isValidDateString(date_of_birth)) return { error: "Date of birth is not valid." };
        if (date_of_birth > patientService.todayInKathmandu()) return { error: "Date of birth cannot be in the future." };
        if (date_of_birth < "1900-01-01") return { error: "Date of birth is not valid." };
    }
    if (gender && !GENDERS.includes(gender)) return { error: "Please choose a valid gender option." };
    if (blood_group && !BLOOD_GROUPS.includes(blood_group)) return { error: "Please choose a valid blood group." };
    if (address.length > 255) return { error: "Address cannot exceed 255 characters." };

    return {
        value: {
            full_name,
            email,
            phone: phone || null,
            date_of_birth: date_of_birth || null,
            gender: gender || null,
            blood_group: blood_group || null,
            address: address || null
        }
    };
};

// Register a new patient
const createPatient = async (req, res) => {
    try {
        const {
            full_name,
            email,
            phone,
            password,
            date_of_birth,
            gender,
            blood_group,
            address,
            conditions
        } = req.body;

        // Validate and clean the basic information
        const fields = cleanProfileFields(req.body, { requirePassword: true });
        if (fields.error) {
            return res.status(400).json({ success: false, message: fields.error });
        }

        // Patients must say which condition(s) they have
        const conditionError = patientService.validateConditions(conditions);
        if (conditionError) {
            return res.status(400).json({ success: false, message: conditionError });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Prepare patient information
        const patientData = {
            ...fields.value,
            password_hash: hashedPassword,
            conditions: patientService.normalizeConditions(conditions)
        };

        // Create patient in database
        const result = await patientService.createPatient(patientData);

        res.status(201).json({
            success: true,
            message: "Patient registered successfully.",
            data: result
        });

    } catch (error) {
        console.error("Error registering patient:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email or another unique field already exists."
            });
        }

        if (error.code === "ER_BAD_FIELD_ERROR" || error.code === "ER_NO_SUCH_TABLE") {
            return res.status(500).json({
                success: false,
                message: "Database is not up to date. Run database/10_conditions_and_medication_update.sql and database/11_health_profile.sql, then try again."
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to register patient."
        });
    }
};


// Update patient information
const updatePatient = async (req, res) => {
    try {
        const patientId = req.params.id;
        const existingPatient = await patientService.getPatientById(patientId);

        if (!existingPatient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        if (
            req.user.role !== "patient" ||
            Number(req.user.user_id) !== Number(existingPatient.user_id)
        ) {
            return res.status(403).json({
                success: false,
                message: "Only the patient may update their own profile."
            });
        }

        const {
            full_name,
            email,
            phone,
            date_of_birth,
            gender,
            blood_group,
            address,
            conditions
        } = req.body;

        // Conditions are optional on update, but must be valid when supplied
        if (conditions !== undefined) {
            const conditionError = patientService.validateConditions(conditions);
            if (conditionError) {
                return res.status(400).json({ success: false, message: conditionError });
            }
        }

        // Validate and clean the basic information (optional fields may be blank)
        const fields = cleanProfileFields(req.body, { requirePassword: false });
        if (fields.error) {
            return res.status(400).json({ success: false, message: fields.error });
        }

        const patientData = {
            ...fields.value,
            conditions: conditions === undefined ? undefined : patientService.normalizeConditions(conditions)
        };

        const result = await patientService.updatePatient(
            patientId,
            patientData
        );

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Patient information updated successfully.",
            data: result
        });

    } catch (error) {
        console.error("Error updating patient:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email or another unique field already exists."
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to update patient information."
        });
    }
};


// Delete patient
const deletePatient = async (req, res) => {
    try {
        const patientId = req.params.id;

        // Validate patient ID
        if (!Number.isInteger(Number(patientId)) || Number(patientId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient ID."
            });
        }

        // Deactivate patient account
        const result = await patientService.deletePatient(patientId);

        // Check whether patient exists
        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Patient account deactivated successfully.",
            data: result
        });

    } catch (error) {
        console.error("Error deactivating patient:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to deactivate patient account."
        });
    }
};

// Patient login
const loginPatient = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        // Find active user
        const user = await patientService.getUserByEmail(email);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                user_id: user.user_id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
};



const getMyProfile = async (req, res) => {
    try {
        // Only patient accounts have patient profiles.
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "This endpoint is for patient accounts only."
            });
        }

        const patient = await patientService.getPatientByUserId(
            req.user.user_id
        );

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient profile not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: patient
        });

    } catch (error) {
        console.error("Error fetching own patient profile:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve patient profile."
        });
    }
};

module.exports = {
    getAllPatients,
    getPatientById,
    createPatient,
    updatePatient,
    deletePatient,
    loginPatient,
    getMyProfile
};
