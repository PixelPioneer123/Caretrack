// Shared validation for medication input (used by the Medications page and the health-profile questionnaire).

const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

const todayInKathmandu = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date());

const text = (v) => (typeof v === "string" ? v.trim() : "");

// Medicine can be chosen from the catalogue (medicine_id) or typed (medicine_name).
const readMedicine = (body) => {
    const medicineId = body.medicine_id ? Number(body.medicine_id) : null;
    const medicineName = text(body.medicine_name);

    if (medicineId !== null && (!Number.isInteger(medicineId) || medicineId <= 0)) {
        return { error: "Invalid medicine selected." };
    }
    if (!medicineId && (medicineName.length < 2 || medicineName.length > 150)) {
        return { error: "Please choose a medicine or type its name (2-150 characters)." };
    }
    return { medicineId, medicineName };
};

// A medicine the patient takes now (needs dose times so reminders can be created).
const normalizeCurrentMedication = (body = {}) => {
    const medicine = readMedicine(body);
    if (medicine.error) return { error: medicine.error };

    const dosage = text(body.dosage);
    const frequency = text(body.frequency);
    const route = text(body.route);
    const prescribedBy = text(body.prescribed_by);
    const instructions = text(body.instructions);

    if (!dosage || dosage.length > 100) return { error: "Dosage is required (for example, 500 mg)." };
    if (!frequency || frequency.length > 100) return { error: "Frequency is required." };
    if (route.length > 50) return { error: "Route cannot exceed 50 characters." };
    if (prescribedBy.length > 150) return { error: "'Prescribed by' cannot exceed 150 characters." };
    if (instructions.length > 5000) return { error: "Instructions cannot exceed 5000 characters." };

    const startDate = body.start_date || todayInKathmandu();
    if (!isValidDate(startDate)) return { error: "A valid start date is required." };
    if (body.end_date && !isValidDate(body.end_date)) return { error: "End date is not valid." };
    if (body.end_date && body.end_date < startDate) return { error: "End date cannot be before the start date." };

    const times = [...new Set(Array.isArray(body.times) ? body.times : [])];
    if (times.length > 8 || !times.every((t) => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) {
        return { error: "Dose times must be valid times (HH:MM), up to 8 per medicine." };
    }
    if (times.length === 0 && frequency.toLowerCase() !== "as needed") {
        return { error: "Please add at least one dose time." };
    }

    return {
        value: {
            medicine_id: medicine.medicineId,
            medicine_name: medicine.medicineName,
            dosage,
            frequency,
            route,
            start_date: startDate,
            end_date: body.end_date || null,
            prescribed_by: prescribedBy,
            instructions,
            times: times.sort(),
            medication_status: "active"
        }
    };
};

// A medicine the patient used before and has stopped or changed (history only: no reminders).
const normalizePreviousMedication = (body = {}) => {
    const medicine = readMedicine(body);
    if (medicine.error) return { error: medicine.error };

    const dosage = text(body.dosage) || "Not recorded";
    const reason = text(body.reason);
    if (dosage.length > 100) return { error: "Dosage cannot exceed 100 characters." };
    if (reason.length > 1000) return { error: "The reason cannot exceed 1000 characters." };

    const today = todayInKathmandu();
    if (body.start_date && !isValidDate(body.start_date)) return { error: "The start date of a previous medicine is not valid." };
    if (body.end_date && !isValidDate(body.end_date)) return { error: "The stop date of a previous medicine is not valid." };

    const endDate = body.end_date || today;
    if (endDate > today) return { error: "The stop date of a previous medicine cannot be in the future." };
    const startDate = body.start_date && body.start_date <= endDate ? body.start_date : endDate;

    return {
        value: {
            medicine_id: medicine.medicineId,
            medicine_name: medicine.medicineName,
            dosage,
            frequency: "Not recorded",
            route: "",
            start_date: startDate,
            end_date: endDate,
            prescribed_by: "",
            instructions: reason ? `Stopped/changed earlier. Reason: ${reason}` : "Stopped/changed earlier (reported in health profile).",
            times: [],
            medication_status: "discontinued"
        }
    };
};

module.exports = { isValidDate, todayInKathmandu, normalizeCurrentMedication, normalizePreviousMedication };
