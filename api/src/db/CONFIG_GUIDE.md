# Database Configuration Guide

This guide explains how to connect the API to your PostgreSQL database.

## Quick Start

### 1. Copy the environment file
```bash
cp .env.example .env
```

### 2. Update database credentials in `.env`

Choose **one** of these options:

**Option A: Connection String (Recommended)**
```bash
DATABASE_URL=postgresql://api_user:your_password@localhost:5432/patient_engagement_db
```

**Option B: Individual Parameters**
```bash
DB_HOST=localhost
DB_PORT=5432
DB_NAME=patient_engagement_db
DB_USER=api_user
DB_PASSWORD=your_password
```

### 3. Done!
The API will automatically use these settings when it starts.

---

## Configuration Details

### Connection Pool
Controls how many database connections are kept active:

```bash
DB_POOL_MIN=2              # Minimum connections (start small)
DB_POOL_MAX=10             # Maximum connections (increase if needed)
```

**When to adjust:**
- Development: Default settings (2-10) are fine
- Production: Increase MAX to 20+ for heavy traffic

### Security

```bash
DB_SSL=false               # Use 'true' for production databases
NODE_ENV=development       # Change to 'production' for deployment
```


**Important for production:**
- ✅ Use strong passwords (16+ characters, mixed case, numbers, symbols)
- ✅ Enable SSL (`DB_SSL=true`)
- ❌ Never commit your `.env` file to Git

---

## Testing Your Connection

### Using Node.js
```bash
npm run test-db
```

You should see output like:
```
[DB] Connection pool initialized successfully
[test-db] providers count: 0
[test-db] Completed successfully
```

### Using psql (command line)
```bash
psql -U api_user -d patient_engagement_db
```

---

## Troubleshooting

### "Connection refused"
**Problem:** Can't reach PostgreSQL
**Fix:** Make sure PostgreSQL is running
```bash
# Windows
net start postgresql-x64-18

# macOS
brew services start postgresql
```

### "Authentication failed"
**Problem:** Wrong username or password
**Fix:** 
1. Double-check credentials in `.env`
2. Verify the user exists in PostgreSQL
3. Ensure the password matches

### "Pool exhausted" or timeouts
**Problem:** Too many queries at once
**Fix:** Increase `DB_POOL_MAX` in `.env`

---

## Production Checklist

Before deploying to production:

- [ ] Set `NODE_ENV=production`
- [ ] Set `DB_SSL=true`
- [ ] Use a strong password
- [ ] Store `.env` securely (never commit it!)
- [ ] Test connection with `npm run test-db`
- [ ] Adjust pool size based on expected traffic

---

## Resources

- [node-postgres Documentation](https://node-postgres.com/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
