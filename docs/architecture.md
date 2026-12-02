# Snake & Ladder - Architecture & Technical Specification

## 1. System Overview
Multiplayer Snake and Ladder is a full-stack, real-time web application.
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Axios, Motion, and STOMP WebSocket client.
- **Backend**: Java 21, Spring Boot 3.3.x, Spring Security, Spring Data JPA, PostgreSQL, Flyway, and Spring WebSocket (STOMP over SockJS).

## 2. Architecture Layers

```
+-------------------------------------------------------+
|               React Single Page Application           |
|  (Zustand State, Axios REST Client, STOMP WS Client)  |
+---------------------------+---------------------------+
                            |
           REST (/api/v1)   |   WebSocket (/ws)
                            v
+-------------------------------------------------------+
|                 Spring Boot 3 Backend                 |
|  +-------------------------------------------------+  |
|  | Security Filter Chain (CORS & Public Endpoints) |  |
|  +-------------------------------------------------+  |
|  | Controllers (REST Endpoints & WS Controllers)   |  |
|  +-------------------------------------------------+  |
|  | Services & Game Engine Core Domain Logic        |  |
|  +-------------------------------------------------+  |
|  | Spring Data JPA Repositories                    |  |
|  +-------------------------------------------------+  |
+---------------------------+---------------------------+
                            |
                     JDBC / Flyway
                            v
+-------------------------------------------------------+
|                PostgreSQL 16 Database                 |
|  (User accounts, active game sessions, audit logs)    |
+-------------------------------------------------------+
```

## 3. Communication Protocols
- **HTTP / REST**: Used for health monitoring (`/api/v1/health`), player registration/authentication, room discovery, and configuration.
- **WebSocket (STOMP)**: Used for low-latency multiplayer game actions (dice roll, turn notifications, player movements, chat).
  - WS Endpoint: `/ws`
  - Client Subscriptions: `/topic/rooms/{roomId}`, `/queue/player/{playerId}`
  - Application Inbound: `/app/game/{action}`

## 4. Database & Migrations
- Managed via **Flyway** under `src/main/resources/db/migration/`.
- Migrations follow standard numbering: `V1__init_schema.sql`, `V2__...`.

