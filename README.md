# FixNear – Smart Repair Diagnosis & Local Service Booking Platform

A full-stack web application that connects customers with verified local service providers. FixNear helps users diagnose repair issues using a local rule-based engine, view approximate repair cost ranges, receive explainable provider recommendations, book services, and manage bookings through a role-based platform.

Built using React, Vite, Tailwind CSS, Python FastAPI, SQLAlchemy, and SQLite/MySQL.

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Problem Statement](#-problem-statement)
- [Objectives](#-objectives)
- [Key Features](#-key-features)
- [Smart Repair Diagnosis & Intelligent Matching](#-smart-repair-diagnosis--intelligent-matching)
- [User Roles](#-user-roles)
- [Technology Stack](#-technology-stack)
- [Project Architecture](#-project-architecture)
- [Project Structure](#-project-structure)
- [Database](#-database)
- [Installation and Setup](#-installation-and-setup)
- [Running the Application](#-running-the-application)
- [API Documentation](#-api-documentation)
- [Testing](#-testing)
- [Payment and Notifications](#-payment-and-notifications)
- [Security](#-security)
- [Future Enhancements](#-future-enhancements)

---

## 🚀 Project Overview

FixNear is a Smart Repair Diagnosis and Local Service Booking Platform designed to simplify identifying household or vehicle repair needs and booking nearby verified service professionals.

Customers can describe a repair problem to receive rule-based preliminary diagnosis guidance, safety warnings, possible causes, approximate repair cost estimates, and explainable provider recommendations—or browse services directly, book time slots, track booking status, save diagnosis history, and submit reviews.

Service providers can manage their profiles, services, availability, bookings, and earnings.

Administrators can manage users, service categories, provider verification, bookings, payments, reviews, and reports.

The platform provides a centralized environment for customers, service providers, and administrators.

---

## ❗ Problem Statement

Finding reliable local service professionals can be difficult because service information is often scattered across different platforms and offline sources.

Customers may face challenges such as:

- Difficulty finding suitable local service providers.
- Lack of centralized service information.
- Limited visibility into provider availability.
- Difficulty managing service bookings.
- Lack of a convenient way to review service experiences.

FixNear addresses these challenges through a centralized online service booking platform.

---

## 🎯 Objectives

- Provide a centralized platform for local service discovery.
- Simplify service provider search and selection.
- Enable customers to book services online.
- Allow providers to manage their services and availability.
- Provide booking and payment management.
- Support customer reviews and ratings.
- Provide administrators with centralized platform management.

---

## ✨ Key Features

### Customer Features

- Customer registration and login.
- Browse service categories.
- Search and explore service providers.
- View provider details and services.
- Location-based provider discovery.
- Interactive provider map.
- Book available services (including pre-filled booking handoff from Smart Diagnosis).
- Run Smart Repair Diagnosis on problem descriptions (local rule-based engine, not ML).
- View approximate repair cost ranges, safety warnings, and possible causes.
- Receive explainable provider recommendations ranked by skill, distance, availability, rating, and price fit.
- Save, inspect, link to bookings, and delete personal Diagnosis History records (for logged-in customers).
- View booking history and booking details.
- Save favorite providers.
- Manage customer profile.
- Receive notifications.
- Submit service reviews.

### Service Provider Features

- Provider registration and login.
- Manage provider profile.
- Submit verification documents.
- Manage offered services.
- Manage availability.
- View and manage customer bookings.
- Track earnings.
- View customer reviews.
- Receive notifications.

### Administrator Features

- Admin dashboard.
- Customer management.
- Service provider management.
- Provider verification and approval.
- Service category management.
- Booking management.
- Payment management.
- Review management.
- Reports and platform monitoring.

### Additional Features

- JWT-based authentication.
- Role-based access control.
- Password hashing.
- Location-based provider matching.
- Image and document upload validation.
- In-app notifications.
- Optional SMTP email notifications.
- Cash payment and clearly labelled demo online payment simulation.

---

## 🧠 Smart Repair Diagnosis & Intelligent Matching

FixNear includes an integrated, zero-paid-API **Smart Repair Diagnosis** workflow powered by local Python rule-based and scoring logic (**not** a trained machine-learning model):

- **Rule-Based Problem Diagnosis (`/diagnosis`, `POST /api/diagnosis/analyze`):** Analyzes customer problem descriptions using curated symptom phrases and keywords across all 8 service categories, returning the likely issue, category, severity (`Low`, `Medium`, `High`), rule-match confidence, possible causes, and follow-up prompts when details are insufficient. On `/diagnosis`, the category dropdown acts as an optional prompt hint and mismatch indicator only (`category_id` is not submitted to the diagnosis API).
- **Hazard & Safety Warnings:** Surfaces targeted precautions for potentially hazardous issues (e.g., electrical sparks/MCB tripping, LPG/gas leaks, brake/fuel faults, water-near-electricity risks, and swollen batteries). Always presented as preliminary guidance rather than a guaranteed professional inspection.
- **Approximate Cost Estimation:** Combines issue complexity tiers with active local `provider_services` prices to suggest a non-binding minimum–maximum repair cost range (or reports insufficient information rather than inventing figures).
- **Intelligent & Explainable Provider Matching:** Scores approved, active, and available providers who offer an active service in the diagnosed category across five transparent criteria—skill/service relevance, Haversine distance (when coordinates exist), customer ratings, live slot availability (defaulting to tomorrow when `preferred_date` is omitted), and price fit—showing per-factor score breakdowns and human-readable reasons why each provider is recommended.
- **Diagnosis History & Booking Integration (`/customer/diagnoses`):** Authenticated customers automatically save diagnosis reports in `repair_diagnoses`, can inspect full past reports, delete entries, and link diagnoses to bookings (either automatically during pre-filled booking or manually via `PATCH /api/diagnosis/history/{diagnosis_id}/link-booking`). Guests may run diagnosis without persistent personal history.

---

## 👥 User Roles

| Role | Responsibilities |
|---|---|
| Customer | Search, book, track services and submit reviews |
| Service Provider | Manage services, availability and bookings |
| Administrator | Manage users, providers, categories and platform activities |

---

## 🛠️ Technology Stack

### Frontend

- React.js
- Vite
- Tailwind CSS
- JavaScript
- Axios
- React Router
- Leaflet / OpenStreetMap

### Backend

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- JWT Authentication
- bcrypt
- Pytest

### Database

- SQLite – Local development and quickstart.
- MySQL 8 – Optional database configuration.

### Development Tools

- Visual Studio Code
- Git
- GitHub
- Postman / Swagger UI

---

## 🏗️ Project Architecture

FixNear follows a frontend-backend architecture.

```text
                 CUSTOMER / PROVIDER / ADMIN
                              |
                              |
                       React Frontend
                        (Vite + UI)
                              |
                              |
                         Axios API
                              |
                              |
                       FastAPI Backend
                              |
               +--------------+--------------+
               |              |              |
          Authentication   API Routers    Services
               |              |              |
               +--------------+--------------+
                              |
                         SQLAlchemy
                              |
                       Database Layer
                              |
                      SQLite / MySQL 8
```

---

## 📂 Project Structure

```text
FixNear/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── public/
│   │   │   ├── customer/
│   │   │   ├── provider/
│   │   │   ├── admin/
│   │   │   └── shared/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── utils/
│   ├── tests/
│   ├── uploads/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── database/
│   ├── schema.sql
│   └── seed.py
│
├── docs/
│   └── project_documentation.md
│
└── README.md
```

---

## 🗄️ Database

FixNear uses SQLAlchemy ORM for database operations.

The project supports:

- SQLite for local development.
- MySQL 8 for optional database deployment.

The database includes 13 relational tables for:

- Users (`users`)
- Customer profiles (`customer_profiles`)
- Provider profiles (`provider_profiles`)
- Service categories (`service_categories`)
- Provider services (`provider_services`)
- Provider availability (`provider_availability`)
- Provider documents (`provider_documents`)
- Bookings (`bookings`)
- Payments (`payments`)
- Reviews (`reviews`)
- Notifications (`notifications`)
- Saved providers (`saved_providers`)
- Repair diagnoses (`repair_diagnoses`)

The MySQL database schema is available in:

`database/schema.sql`

Sample development data can be initialized using:

`database/seed.py`

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following software:

- Python 3.10 or later (3.11+ recommended)
- Node.js and npm
- Git
- MySQL 8 (only if using MySQL instead of SQLite)

### 1. Clone the Repository

```bash
git clone https://github.com/VISWANATHAN2006/FixNear.git
cd FixNear
```

### 2. Backend Setup

Open a terminal in the project root:

```powershell
cd backend
```

Create a Python virtual environment:

```powershell
python -m venv .venv
```

Activate the environment:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

Create the local environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required settings in `backend/.env`.

Note that `backend/.env.example` defaults `DATABASE_URL` to MySQL 8. For SQLite quick-start (when MySQL is not installed or running), replace `DATABASE_URL` in `backend/.env` with:

```env
DATABASE_URL=sqlite:///./fixnear.db
```

Set a secure local `SECRET_KEY` and configure the administrator settings according to the project's environment configuration.

### 3. Database Initialization

For MySQL 8:

Create the database schema using:

```bash
mysql -u root -p < database/schema.sql
```

Configure the database connection in `backend/.env`:

```env
DATABASE_URL=mysql+pymysql://root:yourpassword@localhost:3306/fixnear
```

For local SQLite development, ensure `DATABASE_URL=sqlite:///./fixnear.db` is set in `backend/.env`.

Initialize sample development data when required by running the seed command **from the `backend` directory** so the SQLite relative database path (`./fixnear.db`) resolves correctly:

```powershell
# Windows (PowerShell / CMD, from backend/)
python ..\database\seed.py
```

```bash
# macOS / Linux (from backend/)
python ../database/seed.py
```

### 4. Frontend Setup

Open another terminal:

```powershell
cd frontend
```

Install frontend dependencies:

```powershell
npm install
```

---

## ▶️ Running the Application

### Start Backend

From the `backend` directory, activate the virtual environment and run:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

http://127.0.0.1:8000

### Start Frontend

From the `frontend` directory, run:

```powershell
npm run dev
```

Frontend URL:

http://localhost:5173

Keep both backend and frontend terminals running while using the application.

---

## 📖 API Documentation

FastAPI provides interactive API documentation.

**Swagger UI**

http://127.0.0.1:8000/docs

**ReDoc**

http://127.0.0.1:8000/redoc

**API Endpoints Overview:**

- Authentication & Users: `/api/auth`, `/api/users`
- Discovery & Booking: `/api/categories`, `/api/services`, `/api/providers`, `/api/bookings`
- Smart Diagnosis & History:
  - `POST /api/diagnosis/analyze`
  - `GET /api/diagnosis/history`
  - `GET /api/diagnosis/history/{diagnosis_id}`
  - `DELETE /api/diagnosis/history/{diagnosis_id}`
  - `PATCH /api/diagnosis/history/{diagnosis_id}/link-booking`
- Customer, Payments, Reviews & Notifications: `/api/customers`, `/api/payments`, `/api/reviews`, `/api/notifications`, `/api/dashboard`
- Administration: `/api/admin`

Use Swagger UI or ReDoc to explore and test all backend API endpoints.

---

## 🧪 Testing

### Backend Tests

Open a terminal in the `backend` directory:

```powershell
pytest -v
```

This runs the backend test suites in `backend/tests/` (`test_fixnear.py` and `test_diagnosis.py`).

### Frontend Production Build

Open a terminal in the `frontend` directory:

```powershell
npm run build
```

These commands help verify backend functionality and frontend production compilation.

---

## 💳 Payment and Notifications

### Payment

Online payments in the current demo are **simulated** — no real funds are charged or settled. **Demo Online** and **Cash on Visit** are the currently available customer payment options in the UI. Specifically, the platform supports:

- Cash on Visit payment recording.
- Clearly labelled **Demo Online Payment Simulation** (with simulated success and failure paths for testing).
- Optional Razorpay Test Mode **backend order creation only** when `RAZORPAY_ENABLED=true` and valid test credentials are configured in `backend/.env`. Razorpay Checkout frontend UI and payment signature verification are not implemented.

Live production payment processing is not enabled in this demo and would require full gateway checkout integration, signature/webhook verification, and merchant onboarding.

### Notifications

The platform supports in-app notifications.

Optional SMTP email notifications can be enabled by configuring the SMTP settings in the local environment file.

Do not publish API keys, SMTP passwords, database passwords, or other secrets.

---

## 🔐 Security

FixNear includes security-related mechanisms such as:

- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control.
- Protected API endpoints.
- Environment-based configuration.
- File upload validation.

Never commit `.env` files, real passwords, private keys, or personal verification documents to a public repository.

---

## 🔮 Future Enhancements

Potential future improvements not yet implemented include:

- Trained machine-learning / NLP models trained on real historical repair tickets to complement the current rule-based diagnosis engine.
- Live production payment gateway checkout, webhook signature verification, and automated payouts.
- Real-time technician GPS tracking, in-app chat, and push notifications.
- Multi-language support (including regional languages such as Tamil) for diagnosis input and UI.
- Native mobile application (Android / iOS) integration.
- Automated customer support chatbot and ticket escalation.

These are planned enhancements and should not be considered implemented features unless added and tested in the application.

---

## 📌 Project Status

FixNear is a core-feature complete academic full-stack platform ready for local demonstration.

The current implementation includes complete Customer, Service Provider, and Administrator workflows, Haversine geo-matching with Leaflet/OpenStreetMap, slot-checked booking management, simulated payment workflows, verified reviews, in-app notifications, and the integrated **Smart Repair Diagnosis**, **approximate cost estimation**, **explainable provider matching**, and **customer diagnosis history** modules.

Optional external integrations (SMTP email delivery and Razorpay Test Mode) require user-supplied credentials in `backend/.env`; otherwise, the application operates with safe local defaults.

---

## 👨‍💻 Contributors

Developed as a college academic project.

---

## 📄 License

No open-source license has been specified yet. All rights remain with the project owner unless a license is added.

---

**FixNear – Connecting People with Local Service Professionals.** 🛠️