export default function ProviderCard({ provider, onSelect }) {
    const specialty =
        (provider.therapy_modalities && provider.therapy_modalities[0]) ||
        (provider.tags && provider.tags[0]) || "";

    const bio = String(provider.bio || "");
    const blurb = bio.length > 140 ? bio.slice(0, 140) + "…" : bio;

    const slots = Array.isArray(provider.next_slots) ? provider.next_slots.slice(0, 3) : [];

    return (
        <article className="pc-card" aria-label={`Provider ${provider.name}`}>
            <header className="pc-header">
                <h3 className="pc-name">{provider.name}</h3>
                {specialty && <div className="pc-specialty">{specialty}</div>}
            </header>

            {blurb && <p className="pc-blurb">{blurb}</p>}

            <div className="pc-slots" aria-label="Next available slots">
                {slots.length ? (
                    slots.map(s => (
                        <span key={s.slot_id} className="pc-slot">
              {s.date} {s.start_time}
            </span>
                    ))
                ) : (
                    <span className="pc-no-slots">No upcoming slots listed.</span>
                )}
            </div>

            <div className="pc-actions">
                <button
                    type="button"
                    className="pc-select"
                    onClick={() => onSelect(provider.id)}
                    aria-label={`Select ${provider.name}`}
                >
                    Select
                </button>
            </div>
            <hr className="pc-divider" />
        </article>
    );
}
