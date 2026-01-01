# Database Setup Guide

## Overview
PostgreSQL database for the AI-Driven Patient Engagement Platform. Stores providers, appointments, conversations, and analytics data.

## Schema Design

### Core Tables
- **providers** - Mental health care providers
- **provider_locations** - Office locations (normalized)
- **provider_insurance** - Accepted insurance types
- **provider_modalities** - Therapy modalities offered
- **provider_tags** - Specialty tags for matching

### Operational Tables
- **faqs** - Frequently asked questions
- **appointment_slots** - Available booking slots
- **bookings** - Patient appointment records

### Analytics & Logging Tables
- **conversations** - Chat session metadata
- **messages** - Individual chat messages
- **triage_logs** - Intent detection logs
- **match_logs** - Provider matching logs
- **feedback_corrections** - Admin response corrections

### Configuration
- **user_settings** - System configuration

## Setup Instructions

### 1. Install PostgreSQL
```bash
# Windows (with Chocolatey)
choco install postgresql

# macOS
brew install postgresql

# Ubuntu/Debian
sudo apt-get install postgresql postgresql-contrib
```

### 2. Create Database
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE patient_engagement_db;

# Create user (optional)
CREATE USER api_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE patient_engagement_db TO api_user;

# Exit
\q
```

### 3. Run Schema Migration
```bash
# From api/db directory
psql -U postgres -d patient_engagement_db -f schema.sql
```

### 4. Verify Tables
```bash
psql -U postgres -d patient_engagement_db

# List all tables
\dt

# Describe a table
\d providers
```

## Environment Configuration

### Quick Setup
1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Update database credentials in `.env`:
```env
# Database Configuration
DATABASE_URL=postgresql://api_user:your_secure_password@localhost:5432/patient_engagement_db
```

### Detailed Configuration
See `api/src/db/CONFIG_GUIDE.md` for:
- Connection pool settings
- SSL configuration
- Security best practices
- Environment-specific configs
- Troubleshooting guide

## Connection Pooling
Uses `pg` (node-postgres) with connection pooling for optimal performance.

## Indexes
Optimized indexes on:
- Provider matching fields (gender, accepting_new_clients)
- Appointment slot lookups (date, provider_id, is_booked)
- Conversation analytics (session_id, timestamps)

## Migrations
For future schema changes:
1. Create timestamped migration file: `YYYYMMDD_description.sql`
2. Run migration: `psql -U postgres -d patient_engagement_db -f migrations/YYYYMMDD_description.sql`

## Backup & Restore
```bash
# Backup
pg_dump -U postgres patient_engagement_db > backup.sql

# Restore
psql -U postgres -d patient_engagement_db < backup.sql
```

## Notes
- All timestamps in UTC
- UUIDs for conversation/message IDs (better for distributed systems)
- JSONB for flexible preference/result storage
- Triggers auto-update `updated_at` fields
