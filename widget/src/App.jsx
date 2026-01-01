import { useRef, useState } from 'react';
import PreferencesForm from './components/PreferencesForm.jsx';
import ProviderCard from './components/ProviderCard.jsx';
import Panel from './components/Panel.jsx';
import { matchProviders, selectProviderApi, API_BASE as API } from './lib/api.js';
import './App.css';

// Consent runtime flags
const CONSENT_TEXT =
    (typeof window !== 'undefined' && window.SVT_CHAT_CONSENT_TEXT) ||
    'By using this chat, you agree we may store brief conversation snippets for quality.';
const PRIVACY_URL =
    (typeof window !== 'undefined' && window.SVT_CHAT_PRIVACY_URL) ||
    '/privacy-policy';
const REQUIRE_CONSENT =
    typeof window !== 'undefined' &&
    String(window.SVT_CHAT_REQUIRE_CONSENT).toLowerCase() === 'true';

export default function App() {
    const [msgs, setMsgs] = useState([{ role: 'assistant', text: 'How can I help?' }]);
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    const [consented, setConsented] = useState(!REQUIRE_CONSENT);

    const [showPrefs, setShowPrefs] = useState(false);
    const [matches, setMatches] = useState([]);
    const [meta, setMeta] = useState({});
    const [status, setStatus] = useState('');
    const [chosenProvider, setChosenProvider] = useState('');
    const conversationIdRef = useRef('');

    async function send() {
        const user = text.trim();
        if (!user || busy) return;

        setText('');
        setMsgs(m => [...m, { role: 'user', text: user }]);
        setBusy(true);

        try {
            if (!API) throw new Error('Missing API base URL');

            const tRes = await fetch(`${API}/triage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: user })
            });
            const triage = await tRes.json();

            if (triage.intent === 'faq' && triage.key) {
                const fRes = await fetch(`${API}/faq`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ key: triage.key })
                });
                const faq = await fRes.json();
                setMsgs(m => [...m, { role: 'assistant', text: faq?.answer ?? 'Sorry, no answer yet.' }]);
                return;
            }

            if (triage.intent === 'provider_match') {
                setMsgs(m => [
                    ...m,
                    { role: 'assistant', text: 'I can help you find a provider. Let’s collect a few preferences.' }
                ]);
                setShowPrefs(true);
                return;
            }

            setMsgs(m => [
                ...m,
                { role: 'assistant', text: 'I didn’t catch that. Try asking about insurance, services, modalities, or intake.' }
            ]);
        } catch (err) {
            console.error(err);
            setMsgs(m => [...m, { role: 'assistant', text: 'Network error. Check API URL and CORS settings.' }]);
        } finally {
            setBusy(false);
        }
    }

    async function handlePrefsSubmit(values) {
        setStatus('Searching…');
        setChosenProvider('');
        try {
            const data = await matchProviders(values);
            setMatches(data.providers || []);
            setMeta(data.meta || {});
            setStatus('');
            setShowPrefs(false);
            setMsgs(m => [...m, { role: 'assistant', text: 'Here are your top matches.' }]);
        } catch (e) {
            setMatches([]);
            setMeta({ no_match: true });
            setStatus(e?.details?.error || 'Match failed');
        }
    }

    async function onSelect(providerId) {
        setChosenProvider(providerId);
        const resp = await selectProviderApi(providerId, conversationIdRef.current);
        if (resp && resp.conversation_id && !conversationIdRef.current) {
            conversationIdRef.current = resp.conversation_id;
        }
    }

    if (showPrefs) {
        return (
            <Panel>
                <div className="svt-header">
                    <strong>Preferences</strong>
                    <button onClick={() => setShowPrefs(false)} aria-label="Back to chat">Back</button>
                </div>
                <div className="svt-scroll--tall">
                    <PreferencesForm onComplete={handlePrefsSubmit} />
                </div>
            </Panel>
        );
    }

    return (
        <Panel>
            <div className="svt-log">
                {msgs.map((m, i) => (
                    <div key={i} className={`svt-msg ${m.role === 'user' ? 'is-user' : 'is-assistant'}`}>
                        {m.text}
                    </div>
                ))}
            </div>

            <div className="svt-row">
                <input
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && consented && send()}
                    placeholder="Type a message…"
                    className="svt-input"
                    aria-label="Chat message"
                />
                <button onClick={send} disabled={busy || !consented}>
                    {busy ? 'Sending…' : 'Send'}
                </button>
            </div>

            <div className="svt-consent">
                {REQUIRE_CONSENT ? (
                    <label className="svt-consent__label">
                        <input
                            type="checkbox"
                            checked={!!consented}
                            onChange={e => setConsented(e.target.checked)}
                            aria-label="Consent to message storage"
                        />
                        <span>
              {CONSENT_TEXT}{' '}
                            <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">Privacy Policy</a>
            </span>
                    </label>
                ) : (
                    <span>
            {CONSENT_TEXT}{' '}
                        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">Privacy Policy</a>
          </span>
                )}
            </div>

            {!API && <div className="svt-warning">API base URL is not set.</div>}

            {status ? <div role="status" aria-live="polite">{status}</div> : null}

            {meta?.no_match ? (
                <div role="status" aria-live="polite">No matches found. Try adjusting preferences or contact us.</div>
            ) : (
                matches.slice(0, 3).map(p => (
                    <ProviderCard key={p.id} provider={p} onSelect={onSelect} />
                ))
            )}

            {chosenProvider ? (
                <div role="status" aria-live="polite">Selected provider: {chosenProvider}</div>
            ) : null}
        </Panel>
    );
}

