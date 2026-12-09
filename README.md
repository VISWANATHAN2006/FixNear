# FixNear – Local Service Booking Platform

A full-stack **Local Service Booking Platform** built with **React + Vite + Tailwind CSS**, **FastAPI + SQLAlchemy**, and **MySQL 8** (with optional SQLite quickstart support).

---

## 1. Project Folder Structure

```text
FixNear/
├── frontend/
│   ├── src/
│   │   ├── components/         # Navbar, Footer, ProviderCard, ProviderMap, StatusBadge, CommonUI
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── layouts/            # PublicLayout, DashboardLayout
│   │   ├── pages/
│   │   │   ├── public/         # Home, About, Services, ProviderSearch, ProviderDetails, Contact, Login, Register
│   │   │   ├── customer/       # Dashboard, Bookings, BookingDetails, Profile, SavedProviders
│   │   │   ├── provider/       # Dashboard, Bookings, Services, Availability, Earnings, Reviews, ProfileVerification
│   │   │   ├── admin/          # Dashboard, Verification, Providers, Customers, Categories, Bookings, Payments, Reviews, Reports
│   │   │   └── shared/         # NotificationsPage
│   │   ├── services/           # Axios API client with JWT interceptor
│   │   ├── utils/              # Currency, dates, presets, status badges
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── api/                # FastAPI routers (auth, customers, providers, categories, services, bookings, payments, reviews, notifications, admin, dashboard)
│   │   ├── core/               # Settings (.env) and JWT/bcrypt security
│   │   ├── database/           # SQLAlchemy session and init_db
│   │   ├── models/             # 12 relational SQLAlchemy models
│   │   ├── schemas/            # Pydantic v2 request/response models
│   │   ├── services/           # Notification service
│   │   └── utils/              # Haversine geo matching, file upload validation, SMTP email helper
│   ├── tests/                  # Pytest integration suite
│   ├── uploads/                # Local image & verification document uploads
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
├── database/
│   ├── schema.sql              # MySQL 8 DDL for all 12 tables
│   └── seed.py                 # Seeds admin, 10 customers, 10 providers, 8 categories, 20 services, bookings, reviews
├── docs/
│   └── project_documentation.md
└── README.md
```

---

## 2. Database Setup Instructions (MySQL 8)

1. Start MySQL 8 Server and create the schema:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
2. Update `backend/.env` with your MySQL 8 connection string:
   ```env
   DATABASE_URL=mysql+pymysql://root:yourpassword@localhost:3306/fixnear
   ```
   *(For zero-config local evaluation without MySQL Server running, `DATABASE_URL=sqlite:///./fixnear.db` is also supported out of the box.)*

---

## 3. Backend Installation & Setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` to set `SECRET_KEY`, `DATABASE_URL`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Seed sample development data:
```bash
python ../database/seed.py
```

Run the FastAPI server:
```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

---

## 4. Frontend Installation & Run

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:5173** (proxying `/api` and `/uploads` to `http://127.0.0.1:8000`).

---

## 5. Development Login Credentials

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Administrator** | `admin@fixnear.com` | `Admin@1234` | Set via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` during seed |
| **Customer (1–10)** | `customer1@fixnear.com` .. `customer10@fixnear.com` | `Customer@1234` | Pre-seeded Bengaluru addresses & bookings |
| **Provider (Approved 1–8)** | `provider1@fixnear.com` .. `provider8@fixnear.com` | `Provider@1234` | Verified & live in public search |
| **Provider (Pending 9–10)** | `provider9@fixnear.com`, `provider10@fixnear.com` | `Provider@1234` | Pending Admin approval queue |

---

## 6. API Documentation URL

- **Swagger UI**: http://127.0.0.1:8000/docs
- **ReDoc**: http://127.0.0.1:8000/redoc

---

## 7. Testing Instructions

Run the backend Pytest suite from `backend/`:
```bash
pytest -v
```

Run frontend production build verification from `frontend/`:
```bash
npm run build
```

---

## 8. Payment & Email Notes

- **Payments**: Supports **Cash** and a clearly labelled **Demo Online Payment Simulation**. If `RAZORPAY_ENABLED=true` with valid `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env`, Razorpay Test Mode order creation is enabled automatically.
- **SMTP Email**: Set `SMTP_ENABLED=true` and SMTP credentials in `backend/.env` to send email notifications alongside in-app notifications.
