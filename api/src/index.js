import 'dotenv/config';
import express from 'express';
import cors from 'cors';

// triage + FAQ helpers
import { triageMessage, getFaqAnswer } from './triage.js';

// providers/slots loader
import {
    loadProvidersData,
    getProviders,
    getSlots,
    nextSlotsFor,
} from './providers.js';

// preferences
import {
    validatePrefs,
    adaptPrefs,
    MODALITY,
    PROVIDER_GENDER,
    NEEDS,
    INSURANCE,
    DAYS,
    TIME_OF_DAY,
} from './preferences.js';

const app = express();
app.use(express.json());

// CORS
const corsOrigins = (process.env.CORS_ORIGIN || '*')
    .split(',')
    .map(s => s.trim());
app.use(cors({ origin: corsOrigins }));

const USE_MOCKS = process.env.USE_MOCKS === 'true';

// Load providers + slots once on boot
loadProvidersData();

// ---------- helpers ----------
const lc = v =>
    Array.isArray(v)
        ? v.map(s => String(s ?? '').toLowerCase())
        : String(v ?? '').toLowerCase();

const hasCI = (arr, val) => Array.isArray(arr) && lc(arr).includes(lc(val));
const anyOverlapCI = (arrA, arrB) => {
    if (!Array.isArray(arrA) || !Array.isArray(arrB)) return false;
    const setA = new Set(lc(arrA));
    for (const b of lc(arrB)) if (setA.has(b)) return true;
    return false;
};

// ---------- health ----------
app.get('/health', (_req, res) => {
    res.json({
        ok: true,
        mocks: USE_MOCKS,
        providers: getProviders().length,
        slots: getSlots().length,
    });
});

// ---------- preferences (enum lists for client, optional) ----------
app.get('/preferences', (_req, res) => {
    res.json({
        modality: MODALITY,
        provider_gender: PROVIDER_GENDER,
        needs: NEEDS,
        insurance: INSURANCE,
        days: DAYS,
        time_of_day: TIME_OF_DAY,
    });
});

// ---------- chat (very simple canned reply; real flow is triage + faq) ----------
app.post('/chat', (req, res) => {
    const msg = String(req.body?.message || '').toLowerCase();
    let reply = "I'm here to help with services, insurance, and matching.";
    if (msg.includes('insurance')) reply = getFaqAnswer('insurance') || reply;
    else if (msg.includes('service')) reply = getFaqAnswer('services') || reply;
    else if (msg.includes('modali')) reply = getFaqAnswer('modalities') || reply;
    else if (msg.includes('intake')) reply = getFaqAnswer('intake') || reply;
    return res.json({ reply });
});

// ---------- triage -> { intent, key?, confidence } ----------
app.post('/triage', (req, res) => {
    const text = String(req.body?.message || '');
    const result = triageMessage(text);
    return res.json(result);
});

// ---------- faq -> { answer } ----------
app.post('/faq', (req, res) => {
    const key = String(req.body?.key || '').trim();
    if (!key) return res.status(400).json({ error: 'Missing key' });
    const answer = getFaqAnswer(key);
    return res.json({ answer: answer || "Sorry, I don't have that answer yet." });
});

// ---------- match -> rank providers with simple, case-insensitive filters ----------
const MIN_MATCH_SCORE = Number(process.env.MIN_MATCH_SCORE ?? 1);

app.post('/match', (req, res) => {
    const t0 = Date.now();
    const raw = req.body?.preferences || {};

    // 1) validate against API source-of-truth
    const { ok, errors } = validatePrefs(raw);
    if (!ok) return res.status(400).json({ error: 'Invalid preferences', details: errors });

    // 2) adapt to internal matcher shape
    const pref = adaptPrefs(raw);

    const ranked = getProviders()
        .map(p => {
            let score = 0;
            if (pref.gender && lc(p.gender) === pref.gender) score++;
            if (pref.location && hasCI(p.locations, pref.location)) score++;
            // insurance: now supports arrays + synonyms
            if (pref.insurance.length && anyOverlapCI(p.insurance, pref.insurance)) score++;
            if (pref.therapy_type && hasCI(p.therapy_modalities, pref.therapy_type)) score++;
            if (pref.needs.length && anyOverlapCI(p.tags || [], pref.needs)) score++;
            return { ...p, score, next_slots: nextSlotsFor(p.id, 3) };
        })
        .filter(p => p.accepting_new_clients)
        .sort((a, b) =>
            (b.score - a.score) ||
            a.name.localeCompare(b.name) ||
            a.id.localeCompare(b.id)
        );

    const candidates = ranked.filter(p => p.score >= MIN_MATCH_SCORE);
    const top = candidates.slice(0, 3);

    const meta = {
        total: ranked.length,
        candidates: candidates.length,
        no_match: top.length === 0,
        elapsed_ms: Date.now() - t0,
    };

    if (meta.elapsed_ms > 1500) console.warn('SLOW_MATCH', { ms: meta.elapsed_ms });
    console.log('MATCH', { top_ids: top.map(p => p.id), criteria: Object.keys(raw), ms: meta.elapsed_ms });

    return res.json({ providers: top, meta });
});

// ---------- handoff -> mark a slot reserved (in-memory) ----------
const BOOKED = new Set();

app.post('/handoff', (req, res) => {
    const { provider_id, slot_id, contact } = req.body || {};
    if (!provider_id || !slot_id) {
        return res.status(400).json({ error: 'Missing provider_id or slot_id' });
    }

    const key = `${provider_id}:${slot_id}`;
    if (BOOKED.has(key)) {
        return res.status(409).json({ error: 'Slot unavailable (already booked)' });
    }

    const slots = getSlots();
    const slot = slots.find(s => s.slot_id === slot_id && s.provider_id === provider_id);
    if (!slot || slot.is_booked) {
        return res.status(409).json({ error: 'Slot unavailable' });
    }

    slot.is_booked = true;
    BOOKED.add(key);

    const booking_id = `bk_${Math.random().toString(36).slice(2, 8)}`;
    console.log('BOOKING_RECEIVED', { booking_id, provider_id, slot_id });

    return res.json({ status: 'received', booking_id });
});

// ---------- start ----------
const port = Number(process.env.PORT) || 8080;
app.listen(port, () => console.log(`API listening on :${port} (mocks=${USE_MOCKS})`));
