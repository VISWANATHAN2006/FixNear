# FixNear – Local Service Booking Platform

A full-stack web application that connects customers with local service providers. FixNear helps users discover services, compare providers, book services, and manage their bookings through a role-based platform.

Built using React, Vite, Tailwind CSS, Python FastAPI, SQLAlchemy, and SQLite/MySQL.

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Problem Statement](#-problem-statement)
- [Objectives](#-objectives)
- [Key Features](#-key-features)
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

FixNear is a Local Service Booking Platform designed to simplify the process of finding and booking nearby service professionals.

Customers can explore available services, search for providers, view provider information, book appointments, track booking status, and submit reviews.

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
- Book available services.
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
- Cash payment and demo online payment simulation.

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

The database includes tables for:

- Users
- Customer profiles
- Provider profiles
- Service categories
- Provider services
- Provider availability
- Provider documents
- Bookings
- Payments
- Reviews
- Notifications
- Saved providers

The MySQL database schema is available in:

`database/schema.sql`

Sample development data can be initialized using:

`database/seed.py`

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following software:

- Python 3.11 or later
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

Use SQLite for the quickstart configuration if MySQL is not installed or running.

Example:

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

For local SQLite development, use the SQLite connection string instead.

Initialize sample development data when required:

```powershell
python ..\database\seed.py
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

Use these pages to explore and test available backend API endpoints.

---

## 🧪 Testing

### Backend Tests

Open a terminal in the `backend` directory:

```powershell
pytest -v
```

### Frontend Production Build

Open a terminal in the `frontend` directory:

```powershell
npm run build
```

These commands help verify backend functionality and frontend production compilation.

---

## 💳 Payment and Notifications

### Payment

The platform supports:

- Cash payment.
- Clearly labelled demo online payment simulation.
- Optional Razorpay Test Mode integration when configured with valid test credentials.

Real payment processing should only be enabled after proper payment gateway configuration and testing.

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

Potential future improvements include:

- Smart repair problem diagnosis.
- Intelligent service provider recommendations.
- Estimated repair cost suggestions.
- Advanced location-based matching.
- Enhanced analytics dashboards.
- Mobile application integration.
- Improved customer support automation.

These are planned enhancements and should not be considered implemented features unless added and tested in the application.

---

## 📌 Project Status

FixNear is an academic full-stack project under development.

The current implementation includes customer, provider, and administrator workflows, service discovery, booking management, and supporting backend APIs.

Some integrations and future enhancements may require additional configuration or implementation.

---

## 👨‍💻 Contributors

Developed as a college academic project.

---

## 📄 License

No open-source license has been specified yet. All rights remain with the project owner unless a license is added.

---

**FixNear – Connecting People with Local Service Professionals.** 🛠️