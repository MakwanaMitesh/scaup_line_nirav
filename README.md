# SCAUP LINE — Designing, Printing, Packaging & Courier Platform
*(Project Folder: Nirav | Brand Name: SCAUP LINE)*
### Enterprise Operations Management & Client Portal

A unified, production-grade business management platform designed specifically for the Designing, Commercial Printing, Custom Packaging, and Courier Logistics industry.

---

## 🏗️ Architecture & Technology Stack

The platform is designed as a modular monorepo powered by a unified Express.js REST API with Prisma ORM and PostgreSQL:

| Layer | Technology | Responsibilities |
|:---|:---|:---|
| **Database** | **PostgreSQL 14+ / 18+** | Relational data persistence, indexed enquiries, customer records, atomic transactions, foreign keys |
| **ORM** | **Prisma ORM 5.22+** | Type-safe migrations, parameterized queries, schema relations, seeds |
| **Backend API** | **Node.js 18+ / Express 4.21+** | RESTful services, JWT auth, RBAC, Multer file handling, Helmet, Rate Limiting, PDFKit |
| **Admin Operations** | **React 18 + Vite + Tailwind CSS** | **Salespro** executive operations panel (Kanban board, Quotation builder, Design approvals, Printing scheduler, QC, Packaging, Courier tracking, Business reports) |
| **Customer Portal** | **React 18 + Vite + Tailwind CSS** | Luxury Atelier customer experience, dynamic forms, live cart, WhatsApp Click-to-Chat integration |
| **Media Storage** | **Cloudinary / Local Disk** | Multi-file uploads, PDF proofs, reference documents, auto image optimization |

---

## 📋 System Prerequisites

Ensure the following tools are installed in your production or staging host:
- **Node.js**: `v18.0.0` or higher (`v20+` or `v25+` LTS recommended)
- **npm**: `v9.0.0` or higher
- **PostgreSQL**: `v14+` / `v16+` / `v18+` (running and listening on default port `5432`)
- **Git**

---

## 🚀 Step-by-Step Installation

### 1. Clone & Directory Layout
```bash
git clone https://github.com/your-org/nirav-platform.git
cd nirav-platform
```

### 2. PostgreSQL Database Setup
Connect to PostgreSQL and create the production database:
```bash
# Using psql command line
psql -U postgres -c "CREATE DATABASE nirav_print_db;"
```

### 3. Backend Setup & Configuration
```bash
cd backend
npm install --production=false

# Copy environment template and configure secrets
cp .env.example .env
```
Edit `backend/.env` with your production settings:
```ini
NODE_ENV="production"
PORT=5001
DATABASE_URL="postgresql://postgres:YOUR_STRONG_PASSWORD@localhost:5432/nirav_print_db?schema=public"
JWT_SECRET="GENERATE_A_64_CHAR_RANDOM_SECRET_KEY"
JWT_EXPIRES_IN="7d"
ALLOWED_ORIGINS="https://niravprint.com,https://admin.niravprint.com"
WHATSAPP_PHONE="919825012345"

# Optional Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
```

#### Run Prisma Migrations & Seed Default Data:
```bash
# Apply versioned database migrations
npx prisma migrate deploy

# Generate the Prisma client
npx prisma generate

# Seed initial business settings, categories, and master admin account
node prisma/seed.js
```

### 4. Admin Portal ("Salespro") Setup & Build
```bash
cd ../frontend-admin
npm install

# Copy environment template
cp .env.example .env

# Build optimized production bundle
npm run build
```
*The compiled assets will be created in `frontend-admin/dist/`.*

### 5. Customer Website Setup & Build
```bash
cd ../frontend-customer
npm install

# Copy environment template
cp .env.example .env

# Build optimized production bundle
npm run build
```
*The compiled assets will be created in `frontend-customer/dist/`.*

---

## 🔐 Master Admin Default Credentials

Upon running `node prisma/seed.js`, the default administrative credentials are created:
- **Admin Panel URL**: `https://admin.yourdomain.com` (or `http://localhost:3001` in local dev)
- **Email**: `admin@niravprint.com`
- **Default Password**: `Admin@Nirav2026`
- **Security Recommendation**: *Immediately log in to the Admin Panel, visit Settings, and update the administrator credentials.*

---

## ⚙️ Environment Variables Documentation

### Backend (`backend/.env`)
| Variable | Description | Required | Example |
|:---|:---|:---:|:---|
| `NODE_ENV` | Application environment (`development` or `production`) | **Yes** | `production` |
| `PORT` | HTTP port for the Express backend server | **Yes** | `5001` |
| `DATABASE_URL` | PostgreSQL connection string | **Yes** | `postgresql://user:pass@host:5432/db?schema=public` |
| `JWT_SECRET` | Secret key for signing and validating JWT tokens | **Yes** | `09f26e402586e2faa8...` |
| `JWT_EXPIRES_IN` | Token expiration duration | No | `7d` |
| `ALLOWED_ORIGINS` | Comma-delimited CORS allowed origin list | **Yes** | `https://niravprint.com,https://admin.niravprint.com` |
| `WHATSAPP_PHONE` | Default business WhatsApp number with country code | **Yes** | `919825012345` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account name for cloud media storage | No | `nirav-print` |
| `CLOUDINARY_API_KEY` | Cloudinary API Key | No | `123456789012345` |
| `CLOUDINARY_API_SECRET` | Cloudinary API Secret | No | `abcde_secret_key` |

### Frontends (`frontend-admin/.env` & `frontend-customer/.env`)
| Variable | Description | Default | Example |
|:---|:---|:---|:---|
| `VITE_API_BASE_URL` | Base URL for backend API calls. Leave empty `""` when using reverse proxy | `""` | `https://api.niravprint.com` |
| `VITE_WHATSAPP_PHONE` | Fallback WhatsApp number | `919825012345` | `919825012345` |

---

## 🌐 Production Deployment Options

### Option A: PM2 Process Management (Recommended for VPS / Dedicated Server)

Install PM2 globally:
```bash
npm install -g pm2
```

Start the backend service:
```bash
cd backend
pm2 start src/app.js --name "nirav-api" -i max --env production
pm2 save
pm2 startup
```

### Option B: Nginx Reverse Proxy Configuration

Below is a production Nginx configuration serving both frontends and proxying the backend API with SSL termination:

```nginx
# 1. API & Backend Reverse Proxy (api.niravprint.com)
server {
    listen 80;
    server_name api.niravprint.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.niravprint.com;

    ssl_certificate /etc/letsencrypt/live/api.niravprint.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.niravprint.com/privkey.pem;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        alias /var/www/nirav-platform/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}

# 2. Customer Website (niravprint.com)
server {
    listen 80;
    server_name niravprint.com www.niravprint.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name niravprint.com www.niravprint.com;

    ssl_certificate /etc/letsencrypt/live/niravprint.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/niravprint.com/privkey.pem;

    root /var/www/nirav-platform/frontend-customer/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:5001/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# 3. Admin Panel (admin.niravprint.com)
server {
    listen 80;
    server_name admin.niravprint.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name admin.niravprint.com;

    ssl_certificate /etc/letsencrypt/live/admin.niravprint.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/admin.niravprint.com/privkey.pem;

    root /var/www/nirav-platform/frontend-admin/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:5001/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## 💾 Database Automated Backup & Disaster Recovery

A fully automated, zero-downtime backup script is included in `scripts/`:

### 1. Manual Backup
```bash
./scripts/backup-db.sh
```
*Creates a timestamped, gzip-compressed SQL archive in `./backups/postgres/nirav_print_db_YYYYMMDD_HHMMSS.sql.gz` and automatically prunes backups older than 30 days.*

### 2. Automated Daily Cron Job
To run daily backups automatically at 2:00 AM:
```bash
crontab -e
# Add the following line:
0 2 * * * /bin/bash /var/www/nirav-platform/scripts/backup-db.sh >> /var/log/nirav_db_backup.log 2>&1
```

### 3. Database Disaster Recovery / Restore
```bash
./scripts/restore-db.sh ./backups/postgres/nirav_print_db_20261130_171806.sql.gz
```

---

## 🔍 Production Verification Checklist

Run this checklist prior to public go-live:

- [x] **PostgreSQL**: Version 14+ running, schema migrated via `npx prisma migrate deploy`.
- [x] **Indexes**: All core search columns (`enquiryNumber`, `phone`, `email`, `quotationNumber`, `status`) indexed.
- [x] **Security**: Rate limiters active, CORS whitelist configured, Helmet HTTP security headers enabled.
- [x] **Authentication**: JWT signature verified, bcrypt hash verification confirmed.
- [x] **File Storage**: Upload directory writable with 50MB bounds and format whitelisting.
- [x] **Frontends**: Production Vite build completed with route-level lazy loading and code splitting.
- [x] **WhatsApp Click-to-Chat**: Dynamic URL formatting with normalized phone numbers.
- [x] **Quotation Engine**: Server-side calculations with GST, discount, and PDF generation.
- [x] **Production Pipeline**: Design Approval -> Print Press -> 4-point QC -> Packaging -> Courier AWB tracking.
- [x] **Backup Strategy**: Automated `pg_dump` backup and restore scripts verified.
