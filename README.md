# PulseOps — The 10-Minute Morning Operations Brief

PulseOps is an operations intelligence dashboard built around one question: **what should the operations lead investigate first?**

It uses the supplied 30-day service usage dataset and pairs a Java 21 / Spring Boot API with a React + TypeScript interface.

## Product differentiators
- **Morning brief:** puts the highest-impact trend before the charts.
- **Explainable trend detection:** compares the first and last 10 days for Search and shows the evidence behind the regression.
- **Investigation queue:** turns dataset observations into concrete follow-up actions.
- **Data trust panel:** surfaces exact duplicates, missing p95 measurements, negative cost and service-label casing.
- **Service/date/search filters:** lets the operator narrow the evidence without leaving the dashboard.

## Workspaces

PulseOps provides six focused workspaces:

1. **Overview** — A morning operations briefing with key
   metrics, performance signals and investigation priorities.

2. **Service Health** — Service-level reliability,
   error rates and latency comparisons across all services.

3. **Incident Radar** — Highlights performance regressions
   with supporting evidence and investigation guidance.

4. **Data Quality** — Explains anomalies in the source dataset,
   including duplicates, missing latency and negative costs.

5. **Trend Explorer** — Explores service performance trends
   across selectable metrics and reporting periods.

6. **Service Catalogue** — Provides a consolidated view
   of the eight monitored services.
   
## Stack
- Java 21, Spring Boot 3.4, Jackson
- React, TypeScript, Vite, Recharts, Lucide
- JUnit 5
- Docker Compose

## Run locally
Requirements: Java 21+, Maven 3.9+, Node 20+ and npm.

Terminal 1:
```bash
cd backend
mvn spring-boot:run
```

Terminal 2:
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The API runs at http://localhost:8080.

## Run with Docker
```bash
docker compose up --build
```

Open http://localhost:4173.

## API
- `GET /api/health`
- `GET /api/dashboard?serviceName=search&from=2026-10-01&to=2026-10-30&search=ap-southeast`
- `GET /api/services`
- `GET /api/records`
- `GET /api/insights`
- `GET /api/quality`

## Data handling decisions
- Exact duplicate rows are removed from analytical calculations (first occurrence retained).
- Service names are compared case-insensitively for filtering and grouping. Distinct records with casing differences are preserved.
- Missing `p95_ms` values are excluded from latency averages only; request and error counts remain included.
- Negative cost values remain visible in source data and are excluded from cost totals pending review.
- Error rate is calculated as total errors / total requests (weighted), not as the unweighted average of daily percentages.
- The displayed mean p95 is the arithmetic mean of daily p95 measurements. It is **not** presented as a true traffic-weighted aggregate p95.

## Tests
The backend test suite checks exact-duplicate handling, data-quality counts and the Search regression signal:
```bash
cd backend
mvn test
```

## Design notes
The dashboard is intentionally decision-first: it leads with the detected regression, explains its evidence, and links the operator into a focused service view. Risk indicators use deterministic rules and transparent calculations; no black-box AI claims are made.

## Dashboard Preview

### 1. Operations Overview
<img width="1917" height="1078" alt="Overview-Topcontent" src="https://github.com/user-attachments/assets/c2088f4b-2138-479a-b174-0512d5a9a95e" />

<img width="1917" height="1077" alt="Overview-Bottom" src="https://github.com/user-attachments/assets/189fa2f3-eda3-4f76-866d-9eabf015cf18" />

### 2. Service Health

<img width="1917" height="1078" alt="Service-health" src="https://github.com/user-attachments/assets/593159e2-484b-4eaf-8da0-8505731d9cd0" />

### 3. Incident Radar

<img width="1917" height="1076" alt="Incident-radar" src="https://github.com/user-attachments/assets/80bd7674-fa81-4355-9ab2-c8a3ec3ff286" />

### 4. Data Quality
<img width="1916" height="1077" alt="Data-quality" src="https://github.com/user-attachments/assets/6a7fa331-2792-42c0-86d3-81595da95f14" />


### 5. Trend Explorer
<img width="1917" height="1078" alt="Trend-explorer" src="https://github.com/user-attachments/assets/a62b6f70-cff3-4e95-afae-67124f137acb" />

### 6. Service Catalague
<img width="1916" height="1065" alt="Service-catalogue" src="https://github.com/user-attachments/assets/46d0235d-c04b-436d-ae15-8f39d6af30a4" />


