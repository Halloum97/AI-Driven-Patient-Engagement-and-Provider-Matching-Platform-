import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const FAQ_PATH = path.join(__dirname, '..', '..', 'data', 'faqs.json');
let FAQS = {};

function loadFaqs() {
    try {
        FAQS = JSON.parse(fs.readFileSync(FAQ_PATH, 'utf-8'));
    } catch (e) {
        console.warn('[triage] faqs.json missing/invalid:', e.message);
        FAQS = {};
    }
}
loadFaqs();

// map keywords → canonical FAQ keys
const KEY_SYNONYMS = {
    insurance:  ['insurance', 'aetna', 'bcbs', 'cigna', 'self pay', 'coverage', 'out-of-network'],
    services:   ['services', 'offer', 'therapy', 'counseling', 'what do you do'],
    modalities: ['modalities', 'modality', 'in person', 'telehealth', 'virtual', 'remote'],
    intake:     ['intake', 'new client', 'how start', 'onboarding', 'first appointment'],
};

const norm = (s='') => String(s).toLowerCase();

function findFaqKey(message='') {
    const m = norm(message);

    // 1) check synonyms
    for (const [key, words] of Object.entries(KEY_SYNONYMS)) {
        if (words.some(w => m.includes(w))) return key;
    }

    // 2) fallback: direct key mention
    for (const k of Object.keys(FAQS)) {
        if (m.includes(k)) return k;
    }

    return null;
}

export function getFaqAnswer(key) {
    return FAQS[key] ?? null;
}

export function triageMessage(message='') {
    const key = findFaqKey(message);
    if (key) return { intent: 'faq', key, confidence: 0.9 };

    if (/\b(match|provider|therapist|book|appointment)\b/i.test(message)) {
        return { intent: 'provider_match', confidence: 0.8 };
    }

    return { intent: 'unknown', confidence: 0.3 };
}
