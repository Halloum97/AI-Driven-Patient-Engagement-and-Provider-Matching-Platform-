import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
const DATA_DIR   = path.join(__dirname, '..', '..', 'data');

function safeReadJSON(rel, fallback = []) {
    const full = path.join(DATA_DIR, rel);
    try {
        return JSON.parse(fs.readFileSync(full, 'utf-8'));
    } catch (e) {
        console.warn(`[providers] Could not read ${rel}: ${e?.message || e}`);
        return fallback;
    }
}

function readSlotsAnyName() {
    // Prefer plural; fall back to older singular filename
    let slots = safeReadJSON('appointmentSlots.json', null);
    if (!slots) slots = safeReadJSON('appointmentSlot.json', []);
    return slots;
}

function normalizeProvider(p) {
    if (!p || !p.id || !p.name) return null;
    return Object.freeze({
        ...p,
        locations: Array.isArray(p.locations) ? p.locations : [],
        insurance: Array.isArray(p.insurance) ? p.insurance : [],
        therapy_modalities: Array.isArray(p.therapy_modalities) ? p.therapy_modalities : [],
        tags: Array.isArray(p.tags) ? p.tags : [],
        accepting_new_clients: Boolean(p.accepting_new_clients),
    });
}

function normalizeSlot(s) {
    if (!s || !s.slot_id || !s.provider_id || !s.date || !s.start_time) return null;
    const ts = Date.parse(`${s.date}T${s.start_time}`);
    return Object.freeze({
        ...s,
        is_booked: Boolean(s.is_booked),
        _ts: Number.isFinite(ts) ? ts : null, // internal sortable timestamp
    });
}

// Internal state
let _providers = [];
let _slots = [];
let _providerIdSet = new Set();

export function loadProvidersData() {
    const rawProviders = safeReadJSON('providers.json', []);
    const rawSlots     = readSlotsAnyName();

    _providers = rawProviders
        .map(normalizeProvider)
        .filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name)); // deterministic

    _providerIdSet = new Set(_providers.map(p => p.id));

    _slots = rawSlots
        .map(normalizeSlot)
        .filter(Boolean)
        .filter(s => _providerIdSet.has(s.provider_id))
        .sort((a, b) => {
            if (a._ts != null && b._ts != null) return a._ts - b._ts;
            // fallback lexical if timestamps are missing
            return (a.date + a.start_time).localeCompare(b.date + b.start_time);
        });

    console.log(`[providers] loaded providers=${_providers.length} slots=${_slots.length}`);
}

// Helpers to strip private fields before exposing
const stripPrivate = (obj) => {
    const { _ts, ...pub } = obj;
    return pub;
};

// Read-only getters (return shallow copies; no private fields leaked)
export const getProviders = () => _providers.slice();
export const getSlots     = () => _slots.map(stripPrivate);

// Small preview list for UI (default: 3 upcoming, not booked)
export function nextSlotsFor(providerId, limit = 3) {
    const out = [];
    for (const s of _slots) {
        if (s.provider_id === providerId && !s.is_booked) {
            out.push(stripPrivate(s));
            if (out.length >= limit) break;
        }
    }
    return out;
}
