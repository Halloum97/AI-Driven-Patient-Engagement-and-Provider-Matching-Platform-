export const API_BASE =
    (typeof window !== "undefined" && (window.SVT_CHAT?.API_BASE || window.SVT_CHAT_API_BASE)) ||
    import.meta.env.VITE_PUBLIC_API_BASE ||
    "";

// Allowed enums from the API schema (kept local for now; you can also GET /preferences)
const ALLOWED = {
    MODALITY: ["in-person", "telehealth", "either"],
    PROVIDER_GENDER: ["male", "female", "nonbinary", "no preference"],
    NEEDS: [
        "anxiety","depression","adhd","trauma","grief","couples","family","teen","child",
        "lgbtq+","addiction","medication management","stress","career","other"
    ],
    INSURANCE: [
        "aetna","blue cross blue shield","bcbs","cigna","kaiser","medicaid","medicare",
        "oscar","oxford","tricare","united healthcare","uhc","self-pay","out-of-network"
    ],
};

// light helpers
const lc = (s) => String(s || "").toLowerCase().trim();
const inList = (v, list) => list.includes(v);
const onlyAllowed = (arr, list) => (arr || []).map(lc).filter((v) => inList(v, list));

// map human labels to API enums
function mapModality(label) {
    const s = lc(label);
    if (s.includes("telehealth") || s.includes("video")) return "telehealth";
    if (s.includes("in-person") || s.includes("in person")) return "in-person";
    if (s.includes("either")) return "either";
    return "";
}

function mapGender(label) {
    const s = lc(label);
    if (s === "no preference") return "no preference";
    if (s === "non-binary" || s === "nonbinary") return "nonbinary";
    if (s === "female" || s === "male") return s;
    return "";
}

function mapInsurance(label) {
    const s = lc(label);
    if (s.startsWith("no insurance") || s === "self pay" || s === "self-pay") return "self-pay";
    if (s === "united") return "united healthcare";
    return s; // aetna, bcbs, uhc, oxford, oscar, etc.
}

// Turn free-text needs into allowed tags
function mapNeeds(val) {
    if (Array.isArray(val)) return onlyAllowed(val, ALLOWED.NEEDS);
    const tokens = lc(val)
        .split(/[,/]|(?:\s{2,})|\n/g) // commas, slashes, big spaces, newlines
        .map((t) => t.trim())
        .filter(Boolean);
    return onlyAllowed(tokens, ALLOWED.NEEDS);
}

/**
 * Convert PreferencesForm values → API schema expected by validatePrefs
 */
export function normalizePreferences(form) {
    const modality = mapModality(form.modality);
    const providerGender = mapGender(form.gender);

    // UI currently chooses exactly one insurance option; send it as array
    const ins = mapInsurance(form.insurance);
    const insurance = ins ? onlyAllowed([ins], ALLOWED.INSURANCE) : [];

    const needs = mapNeeds(form.needs);

    const out = {};
    if (modality && inList(modality, ALLOWED.MODALITY)) out.modality = modality;
    if (providerGender && inList(providerGender, ALLOWED.PROVIDER_GENDER)) out.providerGender = providerGender;
    if (insurance.length) out.insurance = insurance;
    if (needs.length) out.needs = needs;

    // We intentionally OMIT unknown keys so validator won’t complain.
    return out;
}

export async function matchProviders(formValues) {
    if (!API_BASE) throw new Error("Missing API base URL");
    const preferences = normalizePreferences(formValues);

    const res = await fetch(`${API_BASE}/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences }),
    });

    if (!res.ok) {
        let text = await res.text().catch(() => "");
        let details;
        try { details = JSON.parse(text); } catch { details = { error: text || res.statusText }; }
        const err = new Error(`Match failed (${res.status})`);
        err.details = details;
        throw err;
    }
    return res.json();
}

export async function selectProviderApi(providerId, conversationId = "") {
    try {
        const res = await fetch(`${API_BASE}/select`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ provider_id: providerId, conversation_id: conversationId }),
        });
        if (!res.ok) return null;
        return res.json();
    } catch { return null; }
}

