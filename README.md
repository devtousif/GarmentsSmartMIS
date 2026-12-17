# GarmentsSmartMIS

### Garments Smart Management Information System

<p align="center">
  <strong>A Real-Time Production, Device &amp; Network Management Platform for RMG Factories</strong>
</p>

<p align="center">
  <a href="http://garmentssmartmis.runasp.net/">Live Demo</a> ·
  <a href="https://github.com/devtousif/GarmentsSmartMIS">GitHub Repository</a>
</p>

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="GarmentsSmartMIS Management Dashboard" width="100%">
</p>

---

## Overview

**GarmentsSmartMIS** is a web-based Management Information System designed for Ready-Made Garment (RMG) factories.

The platform provides centralized visibility into production activities, work centers, factory floor devices, network infrastructure, and team coordination.

It helps management and operational teams monitor production performance, identify operational bottlenecks, manage device assignments, and maintain visibility across multiple factory floors.

The system combines production monitoring, device management, network monitoring, and team coordination into one centralized application.

## Live Application

| Item | Details |
|---|---|
| Application | GarmentsSmartMIS |
| Live Website | [http://garmentssmartmis.runasp.net/](http://garmentssmartmis.runasp.net/) |
| Frontend | Angular 22 |
| Backend | ASP.NET Core .NET 10 Web API |
| Database | Microsoft SQL Server |
| API Documentation | Swagger / OpenAPI |

> **Demo environment:** The live application uses simulated operational data. It is intended for demonstration and evaluation purposes.

## Application Screenshots

The following screenshots show the main application modules. Images are stored in the repository under `docs/screenshots/` and are embedded directly in this README.

### 1. Management Dashboard

The dashboard provides an operational overview of production, work centers, devices, and network status.

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="GarmentsSmartMIS Management Dashboard" width="100%">
</p>

### 2. Device Management

The device management module provides visibility into factory devices, assignments, reservations, and availability.

<p align="center">
  <img src="docs/screenshots/devices.png" alt="GarmentsSmartMIS Device Management" width="100%">
</p>

### 3. Network Monitoring

The network monitoring module provides an overview of router infrastructure, bandwidth, network load, and rebalancing records.

<p align="center">
  <img src="docs/screenshots/network.png" alt="GarmentsSmartMIS Network Monitoring" width="100%">
</p>

### 4. Team Board

The team board supports team-level coordination, agendas, priorities, and blockers.

<p align="center">
  <img src="docs/screenshots/team.png" alt="GarmentsSmartMIS Team Board" width="100%">
</p>

## Key Features

### 1. Management Dashboard

- Real-time operational overview.
- Nine work-center cards.
- Production output monitoring.
- Device and router status summaries.
- Operational performance indicators.

### 2. Production Management

- Production output entry.
- Work-center-based production monitoring.
- Daily production tracking.
- Production efficiency calculation.
- Target versus actual production analysis.
- Production workflow visibility.

### 3. Device Management

- Centralized factory device inventory.
- Device assignment and reservation.
- Employee and work-center mapping.
- Active and reserved device status.
- Device search and filtering.
- Device availability monitoring.

### 4. Network Monitoring

- Router bandwidth monitoring.
- Network stability and load visibility.
- High-load alert identification.
- Router rebalancing records.
- Network infrastructure overview.

### 5. Team Coordination

- Team-based operational visibility.
- Team agendas and task management.
- Priority and blocker tracking.
- Team-wise coordination.

### 6. Security & Access Management

- JWT authentication.
- Role-based authorization.
- Hashed password storage.
- User and role management.
- Login rate limiting.

### 7. Reporting & Administration

- Production output logs.
- Work-center activity tracking.
- Device allocation history.
- User and permission management.
- Operational reporting.

## Production Workflow

The system represents the following garment production workflow:

```text
Input
  |
  v
Cutting
  |
  v
Printing
  |
  v
Embroidery
  |
  v
Sewing
  |
  v
Finishing
  |
  v
Quality Control
  |
  v
Packing
```

Each production stage can be monitored through its respective work-center records.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular 22 |
| Backend | ASP.NET Core Web API (.NET 10) |
| Language | C#, TypeScript |
| Database | Microsoft SQL Server |
| ORM | Entity Framework Core 10 |
| Authentication | JWT |
| API Documentation | Swagger / OpenAPI |
| UI | Angular Standalone Components, Signals |
| Styling | Tailwind CSS |
| Architecture | RESTful API, Layered Application Architecture |

## System Architecture

GarmentsSmartMIS is organized into four main layers: **Users**, **Hosting**, **Application & Data**, and the **Developer Workflow**.

### Architecture Overview

The diagram below illustrates the user roles, hosted Angular single-page application, ASP.NET Core API, SignalR real-time updates, Microsoft SQL Server database, and the separate Visual Studio/GitHub deployment workflow.

<p align="center">
  <img src="docs/architecture/garmentssmartmis-system-architecture.png" alt="GarmentsSmartMIS four-layer system architecture" width="100%">
</p>

### 1. Users

- **Admin:** Full control.
- **ME-KSI / SM Team:** Department users.
- **Network team:** Manages devices and routers.

Users access the application over HTTPS.

### 2. Hosting & Presentation

The application is hosted on the MonsterASP.NET free plan using IIS with one deployment. The Angular 22 SPA is served from the API application's `wwwroot` directory.

The presentation layer includes:

- Login with role-based routing.
- Dashboard with KPIs and live updates.
- Employee management.
- Device and router management.
- Administrative tools for credentials and access.

The Angular application communicates with the backend through REST APIs using JWT authentication. Live updates are delivered through SignalR.

### 3. Application & Data

**Application layer — ASP.NET Core 10 Web API**

- JWT authentication and role policies using ASP.NET Identity and password hashing.
- REST controllers for authentication, employees, devices, routers, and dashboard functions.
- SignalR hub for real-time push updates.
- Entity Framework Core 10 for entities and queries.

**Data layer — Microsoft SQL Server (MonsterASP)**

The diagram identifies these principal data groups:

- Employees (500)
- Devices (526)
- Routers (13)
- Users and roles

The application accesses the database through Entity Framework Core and SQL.

### 4. Developer Workflow

The developer workflow is separate from the runtime application layers:

- **Visual Studio:** Uses a Web Deploy publish profile to publish the application to the host.
- **GitHub repository:** Stores source code; secrets are excluded through `.gitignore`.
- Code is pushed to GitHub separately from publishing the deployed application.

> **Hosting note:** The architecture diagram describes the deployment and data arrangement represented for this project. Hosting limits and service behavior may depend on the current MonsterASP.NET plan and configuration.

## Project Structure

```text
GarmentsSmartMIS/
│
├── backend/
│   └── GarmentsSmartMIS.Api/
│       ├── Controllers/
│       ├── Data/
│       ├── Models/
│       ├── Services/
│       ├── appsettings.json
│       └── Program.cs
│
├── frontend/
│   └── GarmentsSmartMIS.SPA/
│       ├── src/
│       │   ├── app/
│       │   ├── assets/
│       │   └── environments/
│       ├── angular.json
│       └── package.json
│
├── docs/
│   ├── architecture/
│   │   └── garmentssmartmis-system-architecture.png
│   └── screenshots/
│       ├── dashboard.png
│       ├── devices.png
│       ├── network.png
│       └── team.png
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following development tools:

- .NET 10 SDK
- Node.js 22 (use the version required by the project)
- npm
- Angular CLI 22
- Microsoft SQL Server
- SQL Server Management Studio (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/devtousif/GarmentsSmartMIS.git
cd GarmentsSmartMIS
```

### 2. Configure the Database

Open:

```text
backend/GarmentsSmartMIS.Api/appsettings.json
```

Configure the SQL Server connection string for your local environment.

Use your own database credentials. Never commit production passwords, connection strings containing secrets, API keys, or other sensitive configuration.

### 3. Run the Backend

```bash
cd backend/GarmentsSmartMIS.Api

dotnet restore
dotnet build
dotnet run
```

### 4. Run the Frontend

Open a separate terminal:

```bash
cd frontend/GarmentsSmartMIS.SPA

npm install
npm start
```

Alternatively, if Angular CLI is installed:

```bash
ng serve
```

Open the local frontend URL displayed by Angular CLI.

## API Overview

The application exposes RESTful API endpoints for its major operational modules.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | User authentication |
| GET | `/api/mis/dashboard` | Dashboard metrics |
| GET | `/api/mis/dashboard/metrics` | Dashboard statistics |
| GET | `/api/mis/workcenters/log` | Production output logs |
| GET | `/api/mis/devices` | Retrieve devices |
| POST | `/api/mis/devices` | Create device records |
| GET | `/api/mis/routers` | Retrieve routers |
| POST | `/api/mis/routers` | Create router records |
| DELETE | `/api/mis/routers/{id}` | Delete router records |
| GET | `/api/mis/team-agendas` | Retrieve team agendas |

For complete request and response specifications, use the Swagger/OpenAPI documentation exposed by the backend when enabled.

## Business Rules

The system implements several operational rules:

1. Production efficiency is calculated using produced quantity against the target quantity.
2. A device moved to reservation becomes unavailable for ordinary assignment.
3. Router rebalancing records load changes between routers in the same block.
4. Deactivated users and users without the required role cannot access protected modules.
5. Production records are maintained against their associated work centers.

## Demo Environment & Limitations

- The live demonstration uses simulated operational data.
- Router bandwidth and load figures are demonstration values.
- Router rebalancing updates records but does not configure physical network hardware.
- Device management is application-level management, not direct hardware control.
- The application demonstrates production monitoring and operational coordination workflows.

## Future Improvements

Potential areas for further development include:

- Physical network infrastructure integration.
- Automated router health monitoring.
- Advanced production analytics.
- Excel and PDF report exports.
- Real-time notifications.
- Expanded operational dashboards.
- Advanced audit logs and activity tracking.

## License

This repository is currently published as a public GitHub repository.

Unless a specific license is added, all rights are reserved by the copyright holder. Public visibility does not automatically grant permission to reuse or redistribute the source code.

## Author

**Tousif Rahman**

Software Engineer | Application Development | Full-Stack Development

- GitHub: [devtousif](https://github.com/devtousif)
- LinkedIn: [Tousif Rahman](https://www.linkedin.com/in/md-tousif-rahman-79881720a/)
- Email: [tousifrahmanofficial21@gmail.com](mailto:tousifrahmanofficial21@gmail.com)

---

<p align="center">
  <strong>GarmentsSmartMIS</strong><br>
  Smart Production. Connected Operations. Better Visibility.
</p>
