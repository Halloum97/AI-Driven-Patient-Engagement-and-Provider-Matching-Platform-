// Source of truth for user preference enums + validation + adapter to matcher's shape.

export const MODALITY = ["in-person", "telehealth", "either"];

export const PROVIDER_GENDER = ["male", "female", "nonbinary", "no preference"];

export const NEEDS = [
    "anxiety",
    "depression",
    "adhd",
    "trauma",
    "grief",
    "couples",
    "family",
    "teen",
    "child",
    "lgbtq+",
    "addiction",
    "medication management",
    "stress",
    "career",
    "other"
];

export const INSURANCE = [
    "aetna",
    "blue cross blue shield",
    "bcbs",
    "cigna",
    "kaiser",
    "medicaid",
    "medicare",
    "oscar",
    "oxford",
    "tricare",
    "united healthcare",
    "uhc",
    "self-pay",
    "out-of-network"
];

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const TIME_OF_DAY = ["morning", "afternoon", "evening"];

// ---------------- helpers ----------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const PHONE_RE = /^[0-9\s()+\-\.]{7,}$/;

const isArray = (x) => Array.isArray(x);
const isObject = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

const lc = (v) =>
    Array.isArray(v)
        ? v.map((s) => String(s ?? "").toLowerCase())
        : String(v ?? "").toLowerCase();

const INS_SYNONYMS = {
    bcbs: "blue cross blue shield",
    uhc: "united healthcare",
    "self pay": "self-pay",
    "out of network": "out-of-network"
};

const canonInsurance = (s) => INS_SYNONYMS[lc(s)] || lc(s);

// ---------------- validation ----------------
export function validatePrefs(input) {
    const data = input ?? {};
    const errors = {};

    if (data.needs !== undefined) {
        if (!isArray(data.needs)) addErr("needs", "Must be an array.");
        else {
            const invalid = data.needs.filter((v) => !NEEDS.includes(String(v)));
            if (invalid.length) addErr("needs", "Invalid value(s): " + invalid.join(", "));
            if (new Set(data.needs).size !== data.needs.length)
                addErr("needs", "Duplicate values are not allowed.");
        }
    }

    if (data.modality !== undefined) {
        if (!MODALITY.includes(String(data.modality)))
            addErr("modality", "Invalid value. Allowed: " + MODALITY.join(", "));
    }

    if (data.providerGender !== undefined) {
        if (!PROVIDER_GENDER.includes(String(data.providerGender)))
            addErr("providerGender", "Invalid value. Allowed: " + PROVIDER_GENDER.join(", "));
    }

    if (data.insurance !== undefined) {
        if (!isArray(data.insurance)) addErr("insurance", "Must be an array.");
        else {
            const normalized = data.insurance.map((v) => lc(v));
            const invalid = normalized.filter((v) => !INSURANCE.includes(v) && !INS_SYNONYMS[v]);
            if (invalid.length) addErr("insurance", "Invalid value(s): " + invalid.join(", "));
            if (new Set(normalized).size !== normalized.length)
                addErr("insurance", "Duplicate values are not allowed.");
        }
    }

    if (data.availability !== undefined) {
        if (!isObject(data.availability)) addErr("availability", "Must be an object.");
        else {
            const { days, timeOfDay } = data.availability;
            if (days !== undefined) {
                if (!isArray(days)) addErr("availability.days", "Must be an array.");
                else {
                    const invalid = days.filter((d) => !DAYS.includes(String(d)));
                    if (invalid.length) addErr("availability.days", "Invalid day(s): " + invalid.join(", "));
                }
            }
            if (timeOfDay !== undefined) {
                if (!isArray(timeOfDay)) addErr("availability.timeOfDay", "Must be an array.");
                else {
                    const invalid = timeOfDay.filter((t) => !TIME_OF_DAY.includes(String(t)));
                    if (invalid.length)
                        addErr("availability.timeOfDay", "Invalid value(s): " + invalid.join(", "));
                }
            }
        }
    }

    if (data.contact !== undefined) {
        if (!isObject(data.contact)) addErr("contact", "Must be an object.");
        else {
            const { email, phone } = data.contact;
            const emailProvided = typeof email === "string" && email.trim().length > 0;
            const phoneProvided = typeof phone === "string" && phone.trim().length > 0;

            if (!emailProvided && !phoneProvided)
                addErr("contact", "Provide at least an email or a phone number.");

            if (emailProvided && !EMAIL_RE.test(email.trim()))
                addErr("contact.email", "Invalid email format.");

            if (phoneProvided) {
                const digits = (phone.match(/\d/g) || []).length;
                if (digits < 10 || digits > 15 || !PHONE_RE.test(phone))
                    addErr("contact.phone", "Invalid phone number format.");
            }
        }
    }

    // Guard unknown top-level fields (location allowed, often provided by UI)
    Object.keys(data).forEach((k) => {
        if (
            ![
                "needs",
                "modality",
                "providerGender",
                "insurance",
                "availability",
                "contact",
                "location" // optional; not validated here
            ].includes(k)
        ) {
            addErr(k, "Unknown field.");
        }
    });

    return { ok: Object.keys(errors).length === 0, errors };

    function addErr(field, msg) {
        if (!errors[field]) errors[field] = [];
        errors[field].push(msg);
    }
}

// ---------------- adapter to matcher’s internal shape ----------------
/**
 * Accepts the UI schema (or close variants) and returns the shape
 * used by /match internally: { gender, location, therapy_type, needs[], insurance[] }
 * - Lowercases everything
 * - Normalizes known insurance synonyms to canonical values
 * - Treats modality "either" as no constraint
 */
export function adaptPrefs(v = {}) {
    const gender = v.providerGender ?? v.gender ?? "";
    let therapy = v.modality ?? v.therapy_type ?? "";
    if (lc(therapy) === "either") therapy = ""; // no constraint

    const insurance = isArray(v.insurance)
        ? v.insurance.map(canonInsurance)
        : v.insurance
            ? [canonInsurance(v.insurance)]
            : [];

    return {
        gender: lc(gender),
        location: lc(v.location ?? ""),
        therapy_type: lc(therapy),
        needs: isArray(v.needs) ? lc(v.needs) : [],
        insurance
    };
}
