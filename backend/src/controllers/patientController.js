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

        // Validate required fields
        if (!full_name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Full name, email and password are required."
            });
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
            full_name,
            email,
            phone,
            password_hash: hashedPassword,
            date_of_birth,
            gender,
            blood_group,
            address,
            conditions: {
                has_diabetes: Boolean(conditions.has_diabetes),
                diabetes_type: conditions.has_diabetes ? conditions.diabetes_type : null,
                has_hypertension: Boolean(conditions.has_hypertension)
            }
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

        // Validate required fields
        if (
            !full_name ||
            !email ||
            !date_of_birth ||
            !gender ||
            !blood_group ||
            !address
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required patient information."
            });
        }

        const patientData = {
            full_name,
            email,
            phone,
            date_of_birth,
            gender,
            blood_group,
            address,
            conditions: conditions === undefined ? undefined : {
                has_diabetes: Boolean(conditions.has_diabetes),
                diabetes_type: conditions.has_diabetes ? conditions.diabetes_type : null,
                has_hypertension: Boolean(conditions.has_hypertension)
            }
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
