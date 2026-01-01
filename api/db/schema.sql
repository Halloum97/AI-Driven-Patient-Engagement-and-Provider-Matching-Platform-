-- ============================================
-- SER401 Group Project - PostgreSQL Schema
-- Database Setup for AI Patient Engagement Platform
-- ============================================

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: providers
-- Stores mental health provider information
-- ============================================
CREATE TABLE providers (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    gender VARCHAR(20),
    bio TEXT,
    accepting_new_clients BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: provider_locations
-- Stores provider office locations (many-to-many)
-- ============================================
CREATE TABLE provider_locations (
    id SERIAL PRIMARY KEY,
    provider_id VARCHAR(50) REFERENCES providers(id) ON DELETE CASCADE,
    location VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: provider_insurance
-- Stores accepted insurance types per provider
-- ============================================
CREATE TABLE provider_insurance (
    id SERIAL PRIMARY KEY,
    provider_id VARCHAR(50) REFERENCES providers(id) ON DELETE CASCADE,
    insurance_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: provider_modalities
-- Stores therapy modalities offered by provider
-- ============================================
CREATE TABLE provider_modalities (
    id SERIAL PRIMARY KEY,
    provider_id VARCHAR(50) REFERENCES providers(id) ON DELETE CASCADE,
    modality VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: provider_tags
-- Stores specialty tags for provider matching
-- ============================================
CREATE TABLE provider_tags (
    id SERIAL PRIMARY KEY,
    provider_id VARCHAR(50) REFERENCES providers(id) ON DELETE CASCADE,
    tag VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: faqs
-- Stores frequently asked questions and answers
-- ============================================
CREATE TABLE faqs (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: appointment_slots
-- Stores available appointment time slots
-- ============================================
CREATE TABLE appointment_slots (
    slot_id VARCHAR(50) PRIMARY KEY,
    provider_id VARCHAR(50) REFERENCES providers(id) ON DELETE CASCADE,
    slot_date DATE NOT NULL,
    slot_time TIME NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    is_booked BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: bookings
-- Stores patient appointment bookings
-- ============================================
CREATE TABLE bookings (
    booking_id VARCHAR(50) PRIMARY KEY,
    slot_id VARCHAR(50) REFERENCES appointment_slots(slot_id) ON DELETE SET NULL,
    provider_id VARCHAR(50) REFERENCES providers(id) ON DELETE SET NULL,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    contact_name VARCHAR(255),
    status VARCHAR(50) DEFAULT 'received',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: conversations
-- Stores chat conversation sessions
-- ============================================
CREATE TABLE conversations (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    user_ip VARCHAR(50),
    user_agent TEXT,
    total_messages INTEGER DEFAULT 0
);

-- ============================================
-- TABLE: messages
-- Stores individual chat messages within conversations
-- ============================================
CREATE TABLE messages (
    message_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES conversations(session_id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    intent VARCHAR(50),
    confidence DECIMAL(3,2)
);

-- ============================================
-- TABLE: triage_logs
-- Stores triage intent detection logs for analytics
-- ============================================
CREATE TABLE triage_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES conversations(session_id) ON DELETE CASCADE,
    message_id UUID REFERENCES messages(message_id) ON DELETE CASCADE,
    user_input TEXT NOT NULL,
    detected_intent VARCHAR(50),
    faq_key VARCHAR(100),
    confidence DECIMAL(3,2),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: match_logs
-- Stores provider matching requests and results
-- ============================================
CREATE TABLE match_logs (
    match_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES conversations(session_id) ON DELETE CASCADE,
    preferences JSONB,
    matched_providers JSONB,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: feedback_corrections
-- Stores admin corrections for incorrect chatbot responses
-- ============================================
CREATE TABLE feedback_corrections (
    correction_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID REFERENCES messages(message_id) ON DELETE CASCADE,
    original_response TEXT NOT NULL,
    corrected_response TEXT NOT NULL,
    corrected_by VARCHAR(255),
    correction_reason TEXT,
    is_applied BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: user_settings
-- Stores user/admin configuration settings
-- ============================================
CREATE TABLE user_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INDEXES for performance optimization
-- ============================================

-- Providers
CREATE INDEX idx_providers_accepting ON providers(accepting_new_clients);
CREATE INDEX idx_providers_gender ON providers(gender);

-- Provider relationships
CREATE INDEX idx_provider_locations_provider ON provider_locations(provider_id);
CREATE INDEX idx_provider_insurance_provider ON provider_insurance(provider_id);
CREATE INDEX idx_provider_modalities_provider ON provider_modalities(provider_id);
CREATE INDEX idx_provider_tags_provider ON provider_tags(provider_id);

-- Appointment slots
CREATE INDEX idx_slots_provider ON appointment_slots(provider_id);
CREATE INDEX idx_slots_date ON appointment_slots(slot_date);
CREATE INDEX idx_slots_booked ON appointment_slots(is_booked);
CREATE INDEX idx_slots_provider_date ON appointment_slots(provider_id, slot_date);

-- Bookings
CREATE INDEX idx_bookings_provider ON bookings(provider_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_created ON bookings(created_at);

-- Conversations and messages
CREATE INDEX idx_messages_session ON messages(session_id);
CREATE INDEX idx_messages_timestamp ON messages(timestamp);
CREATE INDEX idx_conversations_started ON conversations(started_at);

-- Logs
CREATE INDEX idx_triage_session ON triage_logs(session_id);
CREATE INDEX idx_triage_timestamp ON triage_logs(timestamp);
CREATE INDEX idx_match_session ON match_logs(session_id);
CREATE INDEX idx_match_timestamp ON match_logs(timestamp);

-- Feedback
CREATE INDEX idx_corrections_message ON feedback_corrections(message_id);
CREATE INDEX idx_corrections_applied ON feedback_corrections(is_applied);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Function to update 'updated_at' timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at columns
CREATE TRIGGER update_providers_updated_at BEFORE UPDATE ON providers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_faqs_updated_at BEFORE UPDATE ON faqs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_slots_updated_at BEFORE UPDATE ON appointment_slots
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- COMMENTS for documentation
-- ============================================

COMMENT ON TABLE providers IS 'Mental health care providers offering therapy services';
COMMENT ON TABLE faqs IS 'Frequently asked questions with categorized answers';
COMMENT ON TABLE appointment_slots IS 'Available appointment time slots for booking';
COMMENT ON TABLE bookings IS 'Patient appointment booking records';
COMMENT ON TABLE conversations IS 'Chat conversation sessions with metadata';
COMMENT ON TABLE messages IS 'Individual messages exchanged in chat conversations';
COMMENT ON TABLE triage_logs IS 'Intent detection logs for analytics and improvement';
COMMENT ON TABLE match_logs IS 'Provider matching request logs with preferences and results';
COMMENT ON TABLE feedback_corrections IS 'Admin corrections for chatbot response improvement';

-- ============================================
-- END OF SCHEMA
-- ============================================
