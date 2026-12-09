# FixNear – Local Service Booking Platform Documentation

## 1. System Overview
**FixNear** is a three-sided local service marketplace connecting **Customers**, **Service Providers**, and **Platform Administrators**. It supports location-aware provider discovery (Haversine distance + Leaflet/OpenStreetMap), real-time slot availability checks, end-to-end booking lifecycle management, demo/test-mode payment processing, verified customer reviews, in-app & SMTP notifications, and full administrative moderation.

## 2. Architecture
- **Frontend**: React 18, Vite 6, Tailwind CSS v4, React Router DOM v7, Axios, React Hook Form, Recharts, Leaflet + React-Leaflet.
- **Backend**: Python, FastAPI, SQLAlchemy 2.0 ORM, Pydantic v2, JWT (`python-jose`), `passlib` + `bcrypt`.
- **Database**: MySQL 8.0 (`database/schema.sql`) with SQLAlchemy dialect compatibility for local SQLite development.

```mermaid
flowchart LR
    C["Customer SPA (React + Leaflet)"] -->|HTTPS / REST + JWT| API["FastAPI Backend"]
    P["Provider Dashboard"] -->|HTTPS / REST + JWT| API
    A["Admin Control Center"] -->|HTTPS / REST + JWT| API
    API --> ORM["SQLAlchemy ORM"]
    ORM --> DB[("MySQL 8 / SQLite")]
    API --> FS["Local Uploads Storage"]
    API --> SMTP["SMTP Email (Optional)"]
    API --> RZP["Razorpay Test / Demo Simulator"]
```

## 3. Relational Database Design (12 Tables)
1. `users`: Authentication, roles (`customer`, `provider`, `admin`), active status, reset tokens.
2. `customer_profiles`: Address, coordinates, avatar URL.
3. `provider_profiles`: Business name, bio, experience, coordinates, `coverage_radius_km`, `verification_status`, aggregated `avg_rating`, `total_reviews`, `total_completed_jobs`.
4. `service_categories`: Admin-managed service categories.
5. `provider_services`: Provider-specific service listings, pricing (`fixed`, `hourly`, `visit`), duration.
6. `provider_availability`: Weekly working schedule (`day_of_week`, `start_time`, `end_time`, `slot_duration_minutes`).
7. `bookings`: Unique `booking_code`, schedule slot, service address, quoted amount, status, and JSON transition history.
8. `payments`: Transaction reference, payment method (`cash`, `demo_online`, `razorpay_test`), status, and `is_simulated` flag.
9. `reviews`: 1–5 star rating, comment, `is_visible` moderation flag, 1:1 with completed booking.
10. `notifications`: In-app alerts linked to users and bookings.
11. `provider_documents`: Uploaded ID/license/certificate files and verification review status.
12. `saved_providers`: Customer favorites join table with unique `(customer_id, provider_id)` constraint.

## 4. Booking State Machine
```mermaid
stateDiagram-v2
    [*] --> Pending: Customer creates booking
    Pending --> Accepted: Provider accepts
    Pending --> Rejected: Provider rejects with reason
    Pending --> Cancelled: Customer cancels
    Accepted --> InProgress: Provider starts job
    Accepted --> Cancelled: Customer or Provider cancels
    InProgress --> Completed: Provider marks completed
    Completed --> [*]: Customer submits payment & review
```

## 5. Geospatial Distance Matching
Distance between a customer's selected coordinates \((\phi_1, \lambda_1)\) and a provider's hub \((\phi_2, \lambda_2)\) is computed using the Haversine formula:
\[
d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)
\]
where \(R = 6371\text{ km}\). Customer coordinates are used strictly for search distance filtering and are never publicly exposed.

## 6. Security Controls
- Passwords hashed with `bcrypt` via `passlib`.
- Stateless JWT bearer tokens with expiration and role claims.
- Backend role dependencies (`require_role(...)`) on every protected endpoint.
- Ownership checks on bookings, payments, services, and reviews.
- File upload extension, MIME type, and size validation (`MAX_UPLOAD_SIZE_MB`).
- Only `approved` and `is_active` providers are exposed in public search results.
