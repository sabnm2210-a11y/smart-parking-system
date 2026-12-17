# ParkSmart — Smart Parking Slot Allocation System

**ParkSmart** is a full-stack Smart Parking Slot Allocation and Management System built with **React + Vite**, **Java Spring Boot**, and **MySQL**. It implements the **First-Fit Slot Allocation Algorithm**, real-time bay monitoring, vehicle entry/exit operations, persistent parking history, and **Role-Based Authentication & Authorization (RBAC)** with separate **User** and **Admin** portals.

---

## Technologies Used

- **Frontend:** React 18, Vite 5, Lucide React Icons, Custom CSS
- **Backend:** Java 24, Spring Boot 3.5.0, Spring Web, Spring Data JPA, Spring Security (BCrypt + Stateless HMAC-SHA256 JWT), Bean Validation
- **Database:** MySQL 8.0 (`smart_parking_db`)
- **Build & Tooling:** Maven Wrapper (`mvnw.cmd`), npm (`npm.cmd`), VS Code Tasks

---

## Folder Structure

```text
minorproject/
├── .vscode/                        # VS Code run/stop/test tasks & non-debug launch config
│   ├── launch.json
│   ├── tasks.json
│   ├── settings.json
│   ├── run-backend.cmd
│   ├── run-frontend.cmd
│   └── stop-servers.cmd
├── backend/
│   ├── database/
│   │   └── init_smart_parking_db.sql
│   ├── src/
│   │   ├── main/java/com/parksmart/
│   │   │   ├── config/             # CorsConfig, DataInitializer, GlobalExceptionHandler
│   │   │   ├── controller/         # AuthController, ParkingController, ParkingSlotController,
│   │   │   │                       # UserBookingController, AdminUserController
│   │   │   ├── dto/                # Request/Response DTOs
│   │   │   ├── entity/             # Admin, User, ParkingSlot, Vehicle, ParkingRecord
│   │   │   ├── repository/         # Spring Data JPA repositories
│   │   │   ├── security/           # SecurityConfig, JwtService, JwtAuthenticationFilter,
│   │   │   │                       # AdminUserDetailsService
│   │   │   └── service/            # ParkingService (First-Fit), ParkingSlotService
│   │   ├── main/resources/
│   │   │   ├── application.properties
│   │   │   └── application-local.properties.example
│   │   └── test/java/com/parksmart/
│   ├── Dockerfile
│   ├── mvnw.cmd
│   └── pom.xml
├── src/
│   ├── api/parkingApi.js           # Frontend API client + JWT bearer handling
│   ├── components/
│   │   ├── AccessDeniedPage.jsx    # 403 view when User accesses Admin routes
│   │   ├── AddSlotForm.jsx
│   │   ├── AdminLoginPage.jsx      # Separate Admin portal (/admin/login)
│   │   ├── AdminUsersPanel.jsx     # Registered users management
│   │   ├── ForgotPasswordPage.jsx  # User password reset flow (/forgot-password)
│   │   ├── LoginPage.jsx           # Public User login (/login)
│   │   ├── ParkingDashboard.jsx    # Admin dashboard (/dashboard)
│   │   ├── ParkingHistory.jsx
│   │   ├── ParkingMap.jsx          # Interactive map + Admin slot edit/delete
│   │   ├── ProtectedRoute.jsx
│   │   ├── RegisterPage.jsx        # Public User sign-up (/register)
│   │   ├── Sidebar.jsx
│   │   ├── StatsGrid.jsx
│   │   ├── ToastContainer.jsx
│   │   ├── TopBar.jsx
│   │   ├── UserDashboard.jsx       # User dashboard (/user/dashboard)
│   │   ├── VehicleEntryForm.jsx
│   │   └── VehicleExitPanel.jsx
│   ├── utils/parkingAlgorithm.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── README.md
├── vercel.json
└── vite.config.js
```

---

## Requirements

- **Java JDK:** 24 (`java -version`)
- **Node.js & npm:** Node 18+ (`node -v`, `npm.cmd -v`)
- **MySQL:** MySQL Server 8.0 running as Windows service **`MySQL80`** on port **`3306`**

---

## MySQL Database Setup

1. Ensure the Windows service **`MySQL80`** is running (Startup Type: `Automatic`):
   ```powershell
   Get-Service -Name MySQL80
   ```
   If stopped, start it from `services.msc` or an Administrator PowerShell:
   ```powershell
   Start-Service -Name MySQL80
   ```
2. Create the database/tables if setting up a fresh machine (existing data is preserved safely):
   ```sql
   SOURCE backend/database/init_smart_parking_db.sql;
   ```
   *(Spring Boot with `spring.jpa.hibernate.ddl-auto=update` also creates missing tables automatically without deleting existing records.)*
3. Configure local MySQL credentials securely (never commit this file):
   - Copy `backend/src/main/resources/application-local.properties.example` to `backend/src/main/resources/application-local.properties`
   - Set your local MySQL `spring.datasource.username` and `spring.datasource.password`.
4. Copy `.env.example` to `.env` in the project root (`VITE_API_URL=/api`).

---

## Running the Project in VS Code

### Option 1: One-Shortcut Full Project Startup (Recommended)
1. Open the **`minorproject`** folder in VS Code.
2. Press **`Ctrl + Shift + B`** (runs the default build task **`ParkSmart: Run Full Project`**).
   - Starts **Spring Boot Backend** on `http://localhost:8080` in a dedicated terminal.
   - Starts **React + Vite Frontend** on `http://localhost:5173` in a second dedicated terminal.
   - Automatically clears any stale process on ports `8080`/`5173` so port conflicts do not occur.
3. Open **http://localhost:5173** in your browser (or run **Terminal → Run Task... → `ParkSmart: Open in Browser`**).

### Option 2: Start Backend and Frontend Separately
- **Via VS Code Tasks:** Open **Terminal → Run Task...** and run:
  - `ParkSmart: Start Backend (Spring Boot)`
  - `ParkSmart: Start Frontend (React Vite)`
- **Via Terminal Commands** (from `minorproject/`):
  - **Backend (`http://localhost:8080`):**
    ```cmd
    cd backend
    mvnw.cmd spring-boot:run
    ```
  - **Frontend (`http://localhost:5173`):**
    ```cmd
    npm.cmd run dev
    ```
    *(On Windows PowerShell, use `npm.cmd` instead of `npm` if script execution policy blocks `.ps1` scripts.)*

---

## Localhost URLs & Port Reference

| Service | URL / Port | Purpose |
| :--- | :--- | :--- |
| **Frontend (User Login)** | http://localhost:5173/login | Registered user login |
| **Frontend (User Sign Up)** | http://localhost:5173/register | Public normal-user registration |
| **Frontend (Separate Admin Login)** | http://localhost:5173/admin/login | Authorized Admin portal |
| **Backend REST API** | http://localhost:8080 | Spring Boot API server |
| **MySQL Database** | `localhost:3306` | Database `smart_parking_db` (`MySQL80`) |

---

## How to Stop Both Servers

- **In VS Code (Recommended):** Open **Terminal → Run Task... → `ParkSmart: Stop All Servers`** (stops processes on ports `8080` and `5173`).
- **Or manually:** Click each dedicated server terminal in VS Code and press **`Ctrl + C`** (then `Y` if prompted), or click the terminal trash-can icon.

---

## Reopening & Running After Restarting Your Laptop

1. Turn on your laptop (Windows starts `MySQL80` automatically; verify via `services.msc` if needed).
2. Open **VS Code** → **File → Open Folder...** → select `minorproject`.
3. Press **`Ctrl + Shift + B`** (`ParkSmart: Run Full Project`).
4. Wait until the Backend terminal prints `Started ParkSmartApplication` and the Frontend terminal prints `Local: http://localhost:5173/`.
5. Open **http://localhost:5173** in your browser.

---

## Testing Commands

- **Backend Unit & Security Tests:**
  ```cmd
  cd backend
  mvnw.cmd test
  ```
- **Frontend Production Build:**
  ```cmd
  npm.cmd run build
  ```

---

## Environment Variables (Render / Production Deployment)

| Variable | Description |
| :--- | :--- |
| `DB_URL` | JDBC MySQL connection string |
| `DB_USERNAME` | Database username |
| `DB_PASSWORD` | Database password |
| `CORS_ALLOWED_ORIGINS` | Comma-separated frontend URLs (e.g. Vercel URL) |
| `JWT_SECRET` | Strong random secret key for persistent JWT signing |
| `JWT_EXPIRATION_MS` | Token lifetime in milliseconds (default `86400000`) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial Admin account seeded when `admins` table is empty |
| `VITE_API_URL` | Frontend API base URL (`/api` locally; Render `/api` URL in production) |
