// widget/src/components/PreferencesForm.jsx
import React, { useState, useRef, useEffect } from "react";
import "./PreferencesForm.css";

const wpOpts = (typeof window !== "undefined" && window.SVT_CHAT_OPTIONS) || {};

const MODALITY_OPTIONS =
    Array.isArray(wpOpts.modalities) && wpOpts.modalities.length
        ? wpOpts.modalities
        : ["In-person", "Video/Telehealth", "Either"];

const GENDER_OPTIONS =
    Array.isArray(wpOpts.providerGenders) && wpOpts.providerGenders.length
        ? wpOpts.providerGenders
        : ["No preference", "Female", "Male", "Non-binary"];

const INSURANCE_OPTIONS =
    Array.isArray(wpOpts.insurance) && wpOpts.insurance.length
        ? wpOpts.insurance
        : ["No insurance / self-pay", "Aetna", "BCBS", "United", "Other"];

const AVAILABILITY_OPTIONS =
    Array.isArray(wpOpts.availability) && wpOpts.availability.length
        ? wpOpts.availability
        : ["Mornings", "Afternoons", "Evenings", "Weekends"];

const STEPS = [
    { id: "needs",        label: "Needs / Goals" },
    { id: "modality",     label: "Modality" },
    { id: "gender",       label: "Provider gender" },
    { id: "insurance",    label: "Insurance" },
    { id: "availability", label: "Availability" },
    { id: "contact",      label: "Contact (optional)", optional: true },
];

export default function PreferencesForm({ onComplete }) {
    const [currentStep, setCurrentStep] = useState(0);
    const [values, setValues] = useState({
        needs: "",
        modality: "",
        gender: "",
        insurance: "",
        availability: "",
        contactEmail: "",
        contactPhone: "",
        skipped: {},
    });
    const [errors, setErrors] = useState({});
    const stepHeadingRef = useRef(null);

    useEffect(() => {
        if (stepHeadingRef.current) stepHeadingRef.current.focus();
    }, [currentStep]);

    const totalSteps = STEPS.length;
    const step = STEPS[currentStep];

    const setField = (k, val) => {
        setValues((p) => ({ ...p, [k]: val }));
        setErrors((prev) => {
            if (!prev[k]) return prev;
            const next = { ...prev };
            delete next[k];
            return next;
        });
    };

    const invalidValue = (val, list) => list.every((opt) => opt !== val);

    // Contact is optional; never block on it.
    const validateStep = (id, v) => {
        if (v.skipped && v.skipped[id]) return {};
        const e = {};

        if (id === "needs" && !v.needs?.trim())
            e.needs = "Please describe what you’re looking for.";

        if (id === "modality") {
            if (!v.modality) e.modality = "Please choose a modality.";
            else if (invalidValue(v.modality, MODALITY_OPTIONS)) e.modality = "Invalid selection.";
        }

        if (id === "gender") {
            if (!v.gender) e.gender = "Please select a provider gender preference.";
            else if (invalidValue(v.gender, GENDER_OPTIONS)) e.gender = "Invalid selection.";
        }

        if (id === "insurance") {
            if (!v.insurance) e.insurance = "Please select an insurance option.";
            else if (invalidValue(v.insurance, INSURANCE_OPTIONS)) e.insurance = "Invalid selection.";
        }

        if (id === "availability") {
            if (!v.availability) e.availability = "Please choose when you’re available.";
            else if (invalidValue(v.availability, AVAILABILITY_OPTIONS)) e.availability = "Invalid selection.";
        }

        if (id === "contact") {
            // optional step, allow anything here
            return {};
        }

        return e;
    };

    // Sanitize optional contact fields before emitting payload
    const cleanedValues = (v) => {
        const out = { ...v };
        const email = out.contactEmail?.trim();
        const phone = out.contactPhone?.trim();
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) out.contactEmail = "";
        if (phone && !/^[0-9+\-\s]+$/.test(phone)) out.contactPhone = "";
        delete out.skipped; // internal only
        return out;
    };

    const goNext = () => {
        const e = validateStep(step.id, values);
        if (Object.keys(e).length) {
            setErrors(e);
            return;
        }
        setErrors({});
        if (currentStep < totalSteps - 1) {
            setCurrentStep((s) => s + 1);
        } else if (typeof onComplete === "function") {
            onComplete(cleanedValues(values));
        }
    };

    const goBack = () => {
        if (currentStep > 0) {
            setErrors({});
            setCurrentStep((s) => s - 1);
        }
    };

    const skip = () => {
        setValues((p) => ({ ...p, skipped: { ...p.skipped, [step.id]: true } }));
        setErrors({});
        if (currentStep < totalSteps - 1) {
            setCurrentStep((s) => s + 1);
        } else if (typeof onComplete === "function") {
            onComplete(cleanedValues(values));
        }
    };

    const row = (children) => <div className="pf-row">{children}</div>;
    const help = (t) => <p className="pf-help">{t}</p>;
    const err = (id, t) => (t ? <p id={id} className="pf-error">{t}</p> : null);

    const radioGroup = (name, label, helper, options, errorKey) => (
        <div>
            <p className="pf-label-strong">{label}</p>
            {helper && help(helper)}
            <div className="pf-radio-col">
                {options.map((opt) => (
                    <label key={opt} className="pf-radio-line">
                        <input
                            type="radio"
                            name={name}
                            value={opt}
                            checked={values[name] === opt}
                            onChange={(e) => setField(name, e.target.value)}
                            aria-describedby={errors[errorKey] ? `${name}-error` : undefined}
                        />
                        <span>{opt}</span>
                    </label>
                ))}
            </div>
            {err(`${name}-error`, errors[errorKey])}
        </div>
    );

    let stepBody = null;

    if (step.id === "needs") {
        stepBody = row(
            <>
                <label htmlFor="needs" className="pf-label-strong">
                    What do you want help with right now?
                </label>
                {help("Example: anxiety, school stress, relationship issues, coping skills.")}
                <textarea
                    id="needs"
                    name="needs"
                    rows={4}
                    value={values.needs}
                    onChange={(e) => setField("needs", e.target.value)}
                    aria-describedby={errors.needs ? "needs-error" : undefined}
                    className="pf-input pf-input--textarea"
                />
                {err("needs-error", errors.needs)}
            </>
        );
    } else if (step.id === "modality") {
        stepBody = radioGroup(
            "modality",
            "How do you want to meet?",
            "Pick the option that fits you best.",
            MODALITY_OPTIONS,
            "modality"
        );
    } else if (step.id === "gender") {
        stepBody = radioGroup(
            "gender",
            "Provider gender preference",
            "If you have no preference, pick 'No preference'.",
            GENDER_OPTIONS,
            "gender"
        );
    } else if (step.id === "insurance") {
        stepBody = radioGroup(
            "insurance",
            "Insurance / payment",
            "We use this to narrow the matches.",
            INSURANCE_OPTIONS,
            "insurance"
        );
    } else if (step.id === "availability") {
        stepBody = radioGroup(
            "availability",
            "When are you available?",
            "Pick the one that is most true most of the time.",
            AVAILABILITY_OPTIONS,
            "availability"
        );
    } else if (step.id === "contact") {
        stepBody = (
            <div>
                <p className="pf-label-strong">How can we reach you? (optional)</p>
                {help("You can leave one or both blank.")}
                {row(
                    <>
                        <label className="pf-block">
                            <span className="pf-label-strong pf-label-sm">Email</span>
                            <input
                                type="email"
                                value={values.contactEmail}
                                onChange={(e) => setField("contactEmail", e.target.value)}
                                aria-describedby={errors.contactEmail ? "contactEmail-error" : undefined}
                                autoComplete="email"
                                className="pf-input"
                            />
                            {err("contactEmail-error", errors.contactEmail)}
                        </label>
                        <label className="pf-block">
                            <span className="pf-label-strong pf-label-sm">Phone</span>
                            <input
                                type="tel"
                                value={values.contactPhone}
                                onChange={(e) => setField("contactPhone", e.target.value)}
                                aria-describedby={errors.contactPhone ? "contactPhone-error" : undefined}
                                autoComplete="tel"
                                className="pf-input"
                            />
                            {err("contactPhone-error", errors.contactPhone)}
                        </label>
                    </>
                )}
            </div>
        );
    }

    const pct = ((currentStep + 1) / totalSteps) * 100;

    return (
        <div className="pf-container" aria-live="polite">
            <div className="pf-meta">
                <span>Step {currentStep + 1} of {totalSteps}</span>
                <span>{step.label}</span>
            </div>

            <div className="pf-progress" aria-hidden="true">
                <div className="pf-progress__bar" style={{ width: `${pct}%` }} />
            </div>

            <h2 ref={stepHeadingRef} tabIndex="-1" className="pf-title">
                {step.label}
            </h2>

            {stepBody}

            <div className="pf-controls">
                <div className="pf-controls__left">
                    <button
                        type="button"
                        onClick={goBack}
                        disabled={currentStep === 0}
                        className="pf-btn pf-btn--back"
                    >
                        Back
                    </button>
                    <button
                        type="button"
                        onClick={skip}
                        className="pf-btn pf-btn--ghost"
                    >
                        Skip
                    </button>
                </div>
                <button
                    type="button"
                    onClick={goNext}
                    className="pf-btn pf-btn--primary"
                >
                    {currentStep === totalSteps - 1 ? "Finish" : "Next"}
                </button>
            </div>
        </div>
    );
}