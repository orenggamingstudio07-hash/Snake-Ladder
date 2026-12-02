# 🎲 Multiplayer Snake & Ladder Web Game

A modern, real-time multiplayer implementation of the classic Snake and Ladder board game built from the ground up using **Spring Boot 3**, **Java 21**, **MongoDB Atlas**, **Spring Data MongoDB**, **Spring WebSocket (STOMP)**, and **React 19** with **TypeScript**, **Vite**, **Tailwind CSS**, and **Zustand**.

---

## 🏗️ Project Architecture

```
snake-ladder/
├── backend/                  # Spring Boot 3 + Java 21 REST & WebSocket server
│   ├── .maven/               # Embedded self-contained Maven 3.9.9 distribution
│   ├── src/main/java/        # Application source code
│   │   └── com/snakeladder/
│   │       ├── config/       # Security, CORS & WebSocket STOMP configs
│   │       ├── controller/   # REST Controllers (Health check)
│   │       ├── dto/          # Data Transfer Objects
│   │       ├── exception/    # Global error handlers
│   │       └── SnakeLadderApplication.java
│   ├── src/main/resources/
│   │   ├── application.yml   # Spring Boot environment configuration
│   │   └── db/migration/     # Flyway database migration scripts
│   ├── src/test/             # Unit and integration tests
│   ├── mvnw / mvnw.cmd       # Maven Wrapper scripts
│   └── pom.xml               # Maven dependencies and build plugins
├── frontend/                 # React 19 + TypeScript + Vite Single Page App
│   ├── src/
│   │   ├── pages/            # View pages (HomePage, NotFoundPage)
│   │   ├── routes/           # React Router route definitions
│   │   ├── services/         # Axios API client & WebSocket client
│   │   ├── store/            # Zustand global reactive state
│   │   ├── types/            # TypeScript interfaces
│   │   ├── App.tsx           # Root router wrapper
│   │   └── main.tsx          # Application entry point
│   ├── package.json          # Node dependencies and scripts
│   ├── tailwind.config.js    # Tailwind CSS design system config
│   └── vite.config.ts        # Vite build tool and dev server config
├── docs/                     # Technical documentation & architecture specs
│   └── architecture.md
├── docker-compose.yml        # PostgreSQL container configuration
├── .env.example              # Environment variables template
├── .gitignore                # Global git ignore rules
└── README.md                 # Setup & running instructions
```

---

## 🛠️ Technology Stack

### Backend
- **Language**: Java 21 LTS
- **Framework**: Spring Boot 3.3.6
- **Security**: Spring Security 6 (Stateless, CORS enabled)
- **Database**: MongoDB Atlas (via Spring Data MongoDB)
- **Migrations/Seeding**: Spring Mongo Data Initializer (Automatic collections and index creation)
- **Real-time Engine**: Spring WebSocket with STOMP protocol over SockJS
- **Build Tool**: Maven 3.9.9 (Self-contained Maven Wrapper included)
- **Boilerplate**: Lombok & Jakarta Validation

### Frontend
- **Framework**: React 19 (TypeScript)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS & Lucide Icons
- **Routing**: React Router DOM (v7)
- **HTTP Client**: Axios with request/response interceptors
- **State Management**: Zustand
- **Real-time Client**: `@stomp/stompjs` & `sockjs-client`
- **Animations**: Motion

---

## 📋 Prerequisites

Before starting, ensure you have the following installed:
- **Java**: OpenJDK 21 or higher
- **Node.js**: v20.x or higher (and npm 9+)
- **Docker & Docker Compose**: (Required for running PostgreSQL locally)

---

## 🚀 Getting Started

### 1. Environment Configuration

Copy the example environment file:
```bash
# Windows PowerShell
Copy-Item .env.example .env

# Linux / macOS
cp .env.example .env
```

The default values match local development:
- **Backend API**: `http://localhost:8080/api/v1`
- **Frontend App**: `http://localhost:5173`
- **PostgreSQL Port**: `5432` (User: `postgres`, Password: `postgres`, Database: `snakeladder_db`)

---

### 2. Start PostgreSQL Database

Start the PostgreSQL service using Docker Compose:

```bash
docker compose up -d
```

Verify that the database is healthy:
```bash
docker compose ps
```

---

### 3. Run Backend (Spring Boot)

Navigate to the `backend` directory and run using the included Maven Wrapper:

**Windows (PowerShell or Command Prompt):**
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

**Linux / macOS:**
```bash
cd backend
./mvnw spring-boot:run
```

The backend starts at `http://localhost:8080`.

#### Test Health Endpoint:
Open your browser or run:
```bash
curl http://localhost:8080/api/v1/health
```

Expected JSON response:
```json
{
  "status": "UP",
  "message": "Snake & Ladder Backend is running smoothly",
  "timestamp": "2026-11-20T14:04:30.964Z",
  "version": "1.0.0",
  "environment": "development"
}
```

---

### 4. Run Frontend (React + Vite)

Open a new terminal window, navigate to the `frontend` directory, and start the development server:

```powershell
cd frontend
npm install
npm run dev
```

Open your browser at:
👉 **`http://localhost:5173`**

The home page will load, display **"Snake & Ladder Game"**, and automatically verify connectivity with the backend through the live `/api/v1/health` endpoint.

---

## 🧪 Build & Verification Commands

### Backend Build & Tests:
```powershell
cd backend
# Run test suite
.\mvnw.cmd test

# Package production JAR
.\mvnw.cmd clean package -DskipTests
```

### Frontend Build & Type Check:
```powershell
cd frontend
# Run TypeScript check and production build
npm run build
```

---

## 🔒 CORS & Security Configuration

The backend is configured in `SecurityConfig.java` and `CorsConfig.java` to allow requests from the frontend:
- **Allowed Origins**: `http://localhost:5173` (customizable via `CORS_ALLOWED_ORIGINS` environment variable)
- **Allowed HTTP Methods**: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`
- **Allowed Headers**: `*`
- **Credentials Support**: Enabled
- **WebSocket STOMP Endpoint**: `/ws` (supports SockJS fallback and direct WebSocket protocol)

