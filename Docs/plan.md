# Auth Playground: Cookie / Token / Session Interactive Learning App

## 1. Project Name

**Auth Playground: Cookie & Token Lab**

Alternative name:

**Authentication Playground: Cookie / Token / Session Learning App**

---

## 2. Project Purpose

Auth Playground is an interactive educational app designed to help beginners understand how web authentication works.

It is not intended to be a production-ready authentication system.
Instead, it is a learning tool that allows users to interact with different authentication flows and visually observe where data is stored, how it moves between the frontend and backend, and how the browser participates in the process.

The app should help users understand:

* What cookies are
* What tokens are
* What sessions are
* How cookies and tokens are related
* Where data is stored
* What the frontend is responsible for
* What the backend is responsible for
* What the browser does automatically
* How API requests carry authentication data
* What happens when a token expires
* What should happen during logout
* Which authentication approach fits which use case

---

## 3. One-Sentence Description

> Auth Playground is an interactive learning app that uses visuals, animations, and real API examples to show how cookies, tokens, browser storage, request headers, and backend sessions work in different authentication flows.

---

## 4. Target Users

### 4.1 Frontend Beginners

Users who want to understand:

* Where login data is stored
* Why API requests need tokens
* Why cookies can be sent automatically
* Why JavaScript cannot read HttpOnly cookies
* The difference between `401 Unauthorized` and `403 Forbidden`

### 4.2 QA / Testers

Users who want to learn how to inspect authentication behavior using DevTools:

* Whether login succeeded
* Whether `Set-Cookie` was returned
* Whether the browser stored the cookie
* Whether a request included cookies
* Whether the Authorization header included a token
* Whether logout cleared the expected data
* Whether expired tokens are handled correctly

### 4.3 Backend Beginners

Users who want to understand:

* How sessions are created
* How tokens are issued
* How JWTs are verified
* How refresh token flows work
* Where permission checks should happen

### 4.4 Non-Technical Learners

Users who need visual explanations instead of reading long technical documents.

---

## 5. Core Learning Philosophy

The app should not rely only on text explanations.
It should make invisible browser and server behavior visible.

### 5.1 Make Invisible Concepts Visible

Cookies, tokens, headers, sessions, and browser storage are usually hidden inside the browser or server.
This app should visualize them.

Examples:

* A cookie is shown as an item inside a Cookie Jar
* A token is shown as a pass card or key card
* A backend session store is shown as a server-side table
* A request is shown as a packet moving from frontend to backend
* A response is shown as a packet returning from backend to frontend
* A header is shown as a label attached to a request
* A JWT is shown as three sections: Header, Payload, Signature

### 5.2 Users Should Interact, Not Just Read

Each scenario should allow users to perform actions such as:

* Login
* Call `/me`
* Call `/admin`
* Refresh token
* Expire token
* Tamper token
* Logout
* Clear storage
* Retry request

After each action, the UI should update in real time:

* Cookie changes
* localStorage changes
* sessionStorage changes
* frontend memory changes
* request / response changes
* backend session store changes
* user login status changes

### 5.3 Users Should Compare Different Approaches

The app should allow users to compare:

* Session Cookie authentication
* Bearer Token + localStorage
* Access Token in memory + Refresh Token in HttpOnly Cookie
* JWT in Cookie
* API Key / Service Token concept

---

## 6. MVP Scope

The MVP should focus on three core authentication scenarios.

### 6.1 Scenario A: Session Cookie

Description:

* Backend creates a session after login
* Backend sends `Set-Cookie` with a `session_id`
* Browser stores the cookie
* Browser automatically sends the cookie with later requests
* Backend uses `session_id` to look up the user in the session store

Learning goals:

* Cookie is a container
* `session_id` is the content
* The real login state is stored on the backend
* HttpOnly cookies cannot be read by frontend JavaScript
* Logout should clear both cookie and backend session

---

### 6.2 Scenario B: Bearer Token + localStorage

Description:

* Backend returns an access token after login
* Frontend stores the token in localStorage
* Frontend manually adds the token to the Authorization header
* Backend verifies the token on protected API requests

Learning goals:

* Token acts like an identity pass
* Header is a transport container
* localStorage is frontend-readable browser storage
* Bearer tokens are not sent automatically
* Storing sensitive tokens in localStorage has XSS risk

---

### 6.3 Scenario C: Access Token in Memory + Refresh Token in HttpOnly Cookie

Description:

* Access token is stored in frontend memory
* Refresh token is stored in an HttpOnly cookie
* Access token is short-lived
* Refresh token is longer-lived
* When the access token expires, the frontend calls `/refresh`
* Browser automatically sends the refresh token cookie
* Backend verifies the refresh token and returns a new access token

Learning goals:

* Difference between access token and refresh token
* Why refresh tokens are more sensitive
* Why HttpOnly cookies are not visible to JavaScript
* Why memory token disappears after page refresh
* How refresh flow restores login state

---

## 7. Out of Scope for MVP

The first version should not include:

* Google Login
* Microsoft Login
* GitHub Login
* Full OAuth / OpenID Connect implementation
* Email verification
* Password reset
* Multi-tenant architecture
* Real payment system
* Real production user management
* Production-grade auth framework
* Real security attack tools
* Complex admin dashboard

These can be added in later phases.

---

## 8. Main Pages

### 8.1 Home / Concept Map

The home page should introduce the basic authentication world.

It should show:

* Browser / Frontend area
* Network / Request area
* Backend / Server area
* Storage area
* Relationship between Cookie, Token, Session, Header, and Storage

Example concept map:

```txt
Browser
├── Cookie
├── localStorage
├── sessionStorage
├── Memory
└── Request Header

Backend
├── Auth Controller
├── JWT Sign / Verify
├── Session Store
├── Refresh Token Store
└── User Database
```

---

### 8.2 Scenario Selector

Users can choose which authentication flow to try.

Scenario cards:

1. Session Cookie
2. Bearer Token + localStorage
3. Access Token + Refresh Token
4. JWT in Cookie
5. API Key Concept

For MVP, only the first three need to be enabled.

Each scenario card should display:

* Difficulty level
* Common use case
* Where authentication data is stored
* Benefits
* Risks
* Whether it is recommended for production use

---

### 8.3 Scenario Detail Page

Each authentication flow should have a dedicated interactive page.

Suggested layout:

```txt
Left: Frontend / Browser
Center: Request / Response Timeline
Right: Backend / Server
Bottom: Storage Inspector
```

Available actions:

* Login
* Call `/me`
* Call `/admin`
* Expire Token
* Refresh Token
* Logout
* Reset Scenario

---

### 8.4 Live Storage Inspector

This is one of the most important teaching components.

It should show:

* Cookies
* localStorage
* sessionStorage
* Frontend memory state
* Authorization header
* Backend session store
* JWT payload
* Refresh token store

Important note:

Real HttpOnly cookies cannot be read by frontend JavaScript.
Therefore, the UI should clearly separate two views:

#### Browser JS View

Shows data that frontend JavaScript can access:

* localStorage
* sessionStorage
* non-HttpOnly cookies
* memory state

#### Server Debug View

Shows backend-side information that JavaScript cannot directly read:

* Whether an HttpOnly cookie exists
* Which user a session_id maps to
* Whether a refresh token is valid
* Server-side session store

This teaches users:

> Not seeing an HttpOnly cookie in JavaScript does not mean the cookie does not exist.

---

### 8.5 Request / Response Timeline

Every user action should generate a timeline event.

Example:

```txt
[1] POST /api/session/login

Request:
- Method: POST
- Body: email/password
- Credentials: include

Response:
- Status: 200
- Set-Cookie: session_id=abc123; HttpOnly; SameSite=Lax

Browser Result:
- Cookie stored
- User status changed to Logged In

Backend Result:
- Session created
- session_id abc123 -> user_001
```

Timeline should support:

* Expand / collapse
* Request headers
* Response headers
* Request body
* Response body
* Status code
* `Set-Cookie` highlight
* `Authorization` highlight
* `401` highlight
* `403` highlight

---

### 8.6 Compare Page

This page compares authentication methods.

| Method                      | Data Location                  |                                               Frontend Readable |                Auto-Sent | Common Use Case                     | Benefit                   | Weakness                  | Main Risk              |
| --------------------------- | ------------------------------ | --------------------------------------------------------------: | -----------------------: | ----------------------------------- | ------------------------- | ------------------------- | ---------------------- |
| Session Cookie              | Cookie + Backend Session Store |                                             Depends on HttpOnly |                      Yes | Traditional websites / admin panels | Stable and common         | Needs CSRF handling       | CSRF                   |
| Bearer Token + localStorage | localStorage                   |                                                             Yes |                       No | SPA demos / simple APIs             | Easy to understand        | XSS risk                  | XSS                    |
| Access + Refresh            | Memory + HttpOnly Cookie       | Access token controlled by frontend, refresh token not readable | Refresh cookie auto-sent | Modern web apps                     | More secure and practical | More complex              | XSS / CSRF             |
| JWT in Cookie               | Cookie                         |                                             Depends on HttpOnly |                      Yes | Web apps                            | Combines cookie and token | Harder token invalidation | CSRF / token lifecycle |

---

### 8.7 Decision Guide

A simple question-based guide helps users choose an authentication approach.

Example questions:

1. Are you building a traditional website or a mobile app?
2. Are frontend and backend on the same domain?
3. Do you need third-party API access?
4. Do you need long-lived login?
5. Do you want sensitive tokens hidden from frontend JavaScript?
6. Is this only for a learning demo?
7. Do you need SSO?

Example output:

```txt
Recommended approach: Session Cookie

Reason:
- You are building a browser-based website
- Backend can manage sessions
- Cookies can be sent automatically
- Frontend implementation is simpler

Things to watch:
- Use HttpOnly
- Use Secure
- Use SameSite
- Add CSRF protection where needed
```

---

## 9. Visual and Animation Requirements

This app must include an appropriate amount of visuals and animations because the target users include beginners.

### 9.1 Visual Design Principle

Visuals should not be decorative only.
They should help users understand:

* Where data is stored
* Who creates the data
* Who stores the data
* Who sends the data
* Who verifies the data
* When the data expires
* When the data is cleared

---

### 9.2 Consistent Visual Language

#### Frontend / Browser

Suggested visuals:

* Browser window icon
* Blue color family
* React UI, memory state, localStorage, Cookie Jar

#### Network

Suggested visuals:

* Packet icon
* Arrows
* Request / response lines
* Header, body, status code

#### Backend

Suggested visuals:

* Server icon
* Purple or dark color family
* Auth Controller, Session Store, JWT Verify

#### Token

Suggested visuals:

* Key card / pass card icon
* Access Token, Refresh Token, JWT

#### Cookie

Suggested visuals:

* Cookie Jar icon
* Cookie name, value, HttpOnly, Secure, SameSite

---

### 9.3 Required Animations

#### 1. Request Flow Animation

After clicking Login:

```txt
Frontend → Request → Backend → Response → Browser Storage
```

The request should move from frontend to backend, and the response should move back.

---

#### 2. Cookie Storage Animation

When backend sends `Set-Cookie`:

```txt
Response Header → Cookie Jar
```

A cookie card should move into the Cookie Jar.

---

#### 3. Authorization Header Animation

In Bearer Token mode:

```txt
localStorage / memory → Authorization Header → Request
```

A token card should move into the request header area.

---

#### 4. Refresh Flow Animation

When an access token expires:

```txt
API call → 401 → /refresh → new access token → retry API
```

This should be shown using a timeline or step animation.

---

#### 5. HttpOnly Visibility Animation

The app should show three views:

```txt
JS View: Cannot read HttpOnly Cookie
Network View: Request still sends Cookie
Server View: Backend can read Cookie
```

This is one of the most important beginner concepts.

---

### 9.4 Animation Balance

Recommended balance:

```txt
60% clear static information
30% teaching-focused animation
10% UI micro-interactions
```

Animations should support learning, not distract users.

---

## 10. User Flow

### 10.1 First-Time User Flow

```txt
1. User lands on Home page
2. User sees Cookie / Token / Session concept map
3. User chooses a scenario
4. User clicks Start Demo
5. User clicks Login
6. User observes request / response / storage changes
7. User clicks Call /me
8. User observes how identity is verified
9. User clicks Logout
10. User observes how data is cleared
```

---

### 10.2 Session Cookie Scenario Flow

1. Login
2. Observe `Set-Cookie`
3. Call `/me`
4. Observe cookie auto-send
5. Call `/admin`
6. Observe `403` or `200`
7. Logout
8. Observe cookie cleared and session removed

---

### 10.3 Bearer Token Scenario Flow

1. Login
2. Observe token returned in response body
3. Store token in localStorage
4. Call `/me`
5. Observe Authorization header
6. Tamper token
7. Observe backend rejection
8. Logout
9. Observe localStorage cleared

---

### 10.4 Access + Refresh Scenario Flow

1. Login
2. Observe access token in memory
3. Observe refresh token in HttpOnly Cookie
4. Call `/me`
5. Expire access token
6. Call `/me` again
7. Observe `401`
8. Call `/refresh`
9. Observe new access token
10. Retry `/me`
11. Logout
12. Observe refresh token cleared

---

## 11. API Draft

### 11.1 Session Cookie APIs

```txt
POST /api/session/login
GET  /api/session/me
GET  /api/session/admin
POST /api/session/logout
GET  /api/session/debug
```

#### POST `/api/session/login`

Purpose:

Login and create backend session.

Response body:

```json
{
  "message": "Login success",
  "user": {
    "id": "user_001",
    "email": "user@example.com",
    "role": "user"
  }
}
```

Response header:

```txt
Set-Cookie: session_id=abc123; HttpOnly; SameSite=Lax; Path=/
```

---

#### GET `/api/session/me`

Purpose:

Use `session_id` cookie to get current user.

Success response:

```json
{
  "authenticated": true,
  "user": {
    "id": "user_001",
    "email": "user@example.com",
    "role": "user"
  }
}
```

Failure response:

```json
{
  "authenticated": false,
  "error": "Unauthorized"
}
```

Status:

```txt
200 or 401
```

---

### 11.2 Bearer Token APIs

```txt
POST /api/token/login
GET  /api/token/me
GET  /api/token/admin
POST /api/token/logout
POST /api/token/tamper-demo
```

#### POST `/api/token/login`

Response:

```json
{
  "accessToken": "jwt.access.token",
  "user": {
    "id": "user_001",
    "email": "user@example.com",
    "role": "user"
  }
}
```

---

#### GET `/api/token/me`

Request header:

```txt
Authorization: Bearer jwt.access.token
```

Response:

```json
{
  "authenticated": true,
  "user": {
    "id": "user_001",
    "email": "user@example.com",
    "role": "user"
  }
}
```

---

### 11.3 Access + Refresh APIs

```txt
POST /api/refresh/login
GET  /api/refresh/me
POST /api/refresh/refresh
POST /api/refresh/logout
POST /api/refresh/expire-access-token
GET  /api/refresh/debug
```

#### POST `/api/refresh/login`

Response body:

```json
{
  "accessToken": "short.lived.jwt",
  "expiresIn": 30,
  "user": {
    "id": "user_001",
    "email": "user@example.com",
    "role": "user"
  }
}
```

Response header:

```txt
Set-Cookie: refresh_token=refresh123; HttpOnly; SameSite=Lax; Path=/
```

---

#### POST `/api/refresh/refresh`

Request:

Browser automatically sends `refresh_token` cookie.

Response:

```json
{
  "accessToken": "new.short.lived.jwt",
  "expiresIn": 30
}
```

---

## 12. Frontend State Design

### 12.1 Auth State

```ts
type AuthState = {
  isAuthenticated: boolean;
  user: null | {
    id: string;
    email: string;
    role: "user" | "admin";
  };
  accessToken?: string;
  authMode: "session-cookie" | "bearer-localstorage" | "access-refresh";
  status: "logged-out" | "logging-in" | "logged-in" | "refreshing" | "expired" | "error";
};
```

---

### 12.2 Timeline Event

```ts
type TimelineEvent = {
  id: string;
  step: number;
  title: string;
  method: "GET" | "POST";
  url: string;
  requestHeaders: Record<string, string>;
  requestBody?: unknown;
  responseStatus: number;
  responseHeaders: Record<string, string>;
  responseBody?: unknown;
  explanation: string;
  storageChanges: StorageChange[];
};
```

---

### 12.3 Storage Snapshot

```ts
type StorageSnapshot = {
  cookies: CookieItem[];
  localStorage: Record<string, string>;
  sessionStorage: Record<string, string>;
  memory: Record<string, unknown>;
  backendSessionStore?: Record<string, unknown>;
  refreshTokenStore?: Record<string, unknown>;
};
```

---

## 13. Backend Data Design

### 13.1 Demo Users

MVP can use fixed demo users.

```ts
const demoUsers = [
  {
    id: "user_001",
    email: "user@example.com",
    password: "password123",
    role: "user"
  },
  {
    id: "admin_001",
    email: "admin@example.com",
    password: "password123",
    role: "admin"
  }
];
```

---

### 13.2 Session Store

MVP can use in-memory object.

```ts
const sessionStore = {
  "session_abc123": {
    userId: "user_001",
    createdAt: "2026-06-14T00:00:00Z",
    expiresAt: "2026-06-14T01:00:00Z"
  }
};
```

Later, this can be replaced with Redis or database storage.

---

## 14. Current Implementation Status

Last updated: 2026-06-24

### 14.1 Completed So Far

Backend:

* Implemented demo auth APIs for the four MVP scenarios:
  * Session Cookie (Session ID maps to server-side store with HttpOnly Cookie)
  * Bearer Token + localStorage (Stateless JSON Web Tokens with client-side header inclusion)
  * Access Token in Memory + Refresh Token in HttpOnly Cookie (Short-lived memory token combined with long-lived session cookie rotation)
  * JWT in Cookie (Stateless signed JWT token delivered securely via HttpOnly Cookie)
* Added demo users: `user@example.com` and `admin@example.com` (password: `password123`)
* Added debug endpoints for session-cookie, refresh-token, and jwt-cookie flows allowing the sandbox to peek into backend stores and HttpOnly states safely
* Added `POST /api/lab/reset` to clear all cookies, map stores, refresh records, and tamper markers cleanly on command

Frontend:

* Implemented beautiful modern layout with a cohesive color system (Felt, Brand, Soft, and Warning accents)
* **首頁「互動探索大圖」 (`HomePage`)**：
  * 將複雜的驗證術語整合為「Browser ➡️ Network ➡️ Backend」的互動式元件拓撲地圖
  * 點選任何元件會即時在小黑板展示行為原理與關鍵 Pro Tips (XSS 洩漏警告、HttpOnly 阻擋 XSS 秘密、現代 CPU 內存解法)
* **實體儲存區透視板 (`VisualStorageBoard`)** - *「極簡聚焦重構」*：
  * 依照當前選取的登入流，**強悍分流、只呈現當前使用到的儲存媒介**。未選取到的（如 Session Cookie 模式下的 localStorage）一律完美隱形，排除不必要的視覺干擾。
  * **玻璃 Cookie 罐**：登入時動態生成與掉入 session_id、refresh_token 或 jwt_token。點擊可顯示 HttpOnly 狀態與 SameSite lax/strict 作用
  * **localStorage 保險箱**：包含寶箱鎖扣動畫及 XSS 威脅標示，實證 JS document.cookie 的可讀與不可讀邊界
  * **React 運存私有晶片**：展示暫存、網頁重新整理即銷毀的安全 Memory 宇宙
* **操作與步驟之「自我漸進式揭露 (Progressive Reveal)」**：
  * 在開始進行任何登入操作前（通訊日誌為空時），**其餘不相干的所有教學看板皆預設隱藏**（如 JWT 彩色解碼器、兩者宇宙對照黑盤、回放 Timeline 與動畫傳輸軌道均不予顯示）。
  * 登入後才層層解鎖對應看板，給人極佳的心流節奏，確保學習體驗 100% 精神集中。
* **JWT 彩繪金鑰解碼器 (`JwtVisualizer`)**：
  * 把一長串編碼憑證自動切分為 **🔴 Header 標頭、🟡 Payload 載荷明文、🟢 Signature 雜湊簽名防線**
  * 滑鼠懸停可看 claims 說明 (sub, role, exp 等)
  * 實作**「竄改 Token (Tamper Demo)」**後，簽名板會發出紅色高亮警告，解讀金鑰防篡改奧義
* **封包傳輸軌道 (`Live API Packet Flow`)**：
  * 配備動態 Request 與 Response 電子流，有 status 200 (綠) 與 401/403 (紅) 之傳遞效果
* **雙欄 API 日誌 Timeline (`Educational Packet Timeline`)**：
  * 運用左右分割面板，一鍵 Play/Pause API 回放；點擊回合日誌，右側即時展示 Raw Request / Response Headers、Set-Cookie 與 Authorization 標頭重點標記
* **續期過期攔截流**：
  * 面板整合模擬過期、手動刷新、以及一鍵自動續簽重試 `/me` (自動連續發送 Refresh ➡️ 拿到新 Access ➡️ 重試原 /me 的整套流程)
* **無狀態 JWT Cookie 情境全面解封**：
  * 開啟並整合 Scenario Selector 中的 `JWT in Cookie` 改為啟用狀態，具備完整的詳情、封包與實體存取教學體驗

### 14.2 Working Behaviors Verified During Development

* Frontend build passes completely with `npm --prefix frontend run build` (No compiler warnings, full TS compliance)
* Backend build compiles without errors with `npm --prefix backend run build`
* Dev Servers run concurrently and support full real-time proxying (`/api` is proxied to `http://localhost:3000` via Vite)

### 14.3 Known Gaps

* API Key Concept (Scenario E) is listed but not yet enabled or integrated, planned for the next sub-phase
* Local database integration (SQLite/Redis) is currently not implemented (in-memory Map stores are sufficient for local sandbox session control)

### 14.4 Current Development Direction

The current focus is wrapping up MVP deliverables and expanding details based on user feedback.

Immediate next steps:
* Complete Scenario E (API Key Concept) if requested
* Create production-ready landing configs if deployment is requested

### 14.5 Notes For Future Work

When continuing implementation, prefer this order:
1. Polish responsive styles for very small screens
2. Add support for visual cookie expiration clocks

---

### 13.3 Refresh Token Store

```ts
const refreshTokenStore = {
  "refresh_abc123": {
    userId: "user_001",
    valid: true,
    createdAt: "2026-06-14T00:00:00Z",
    expiresAt: "2026-06-21T00:00:00Z"
  }
};
```

---

## 14. Recommended Tech Stack

### 14.1 Frontend

Recommended stack:

```txt
React
Vite
TypeScript
React Router
Framer Motion
CSS Modules or Tailwind CSS
```

Reasons:

* React + Vite is suitable for fast vibe coding
* TypeScript helps define auth state and timeline event types
* Framer Motion is useful for teaching animations
* React Router is useful for protected route demos

---

### 14.2 Backend

Recommended stack:

```txt
Node.js
Express
TypeScript
cookie-parser
jsonwebtoken or jose
bcrypt
cors
```

Reasons:

* Express makes request / response / cookie behavior easy to understand
* Good for learning frontend/backend separation
* Does not hide too much behavior behind framework abstraction

---

### 14.3 Database

MVP:

```txt
Memory store
```

Second phase:

```txt
SQLite
```

Third phase:

```txt
PostgreSQL
Redis
```

---

### 14.4 Development Environment

```txt
Frontend: http://localhost:5173
Backend: http://localhost:3000
```

CORS setup example:

```ts
cors({
  origin: "http://localhost:5173",
  credentials: true
});
```

Frontend request example for Cookie mode:

```ts
fetch("http://localhost:3000/api/session/me", {
  credentials: "include"
});
```

---

## 15. Teaching Content Structure

Each scenario page should include a short explanation panel.

Each scenario should answer:

```txt
What is this?
Where is the data stored?
Who creates the data?
Who stores the data?
Who sends the data?
Who verifies the data?
Can the frontend read it?
What are the benefits?
What are the weaknesses?
What are common mistakes?
When should this approach be used?
```

---

## 16. Error Simulation Features

MVP can include some of these first and expand later.

### 16.1 Missing credentials

Scenario:

Cookie auth is used, but frontend request does not include:

```ts
credentials: "include"
```

Result:

```txt
Cookie exists, but request does not include it.
API returns 401.
```

---

### 16.2 Expired Token

Scenario:

Access token expires.

Result:

```txt
/me returns 401.
Frontend needs to refresh the token.
If refresh succeeds, retry the request.
```

---

### 16.3 Tampered JWT Payload

Scenario:

User changes JWT payload from:

```json
{
  "role": "user"
}
```

to:

```json
{
  "role": "admin"
}
```

Result:

```txt
Backend signature verification fails.
API returns 401.
```

Learning point:

```txt
JWT can be decoded, but it cannot be modified freely.
```

---

### 16.4 User Calls Admin API

Scenario:

Normal user calls `/admin`.

Result:

```txt
Login is valid, but permission is not enough.
API returns 403.
```

Learning point:

```txt
401 = not logged in or invalid identity.
403 = logged in but not allowed.
```

---

## 17. Safety and Teaching Boundaries

The app should clearly state:

```txt
This app is for learning only.
It is not a production-ready authentication system.
Do not enter real passwords.
Do not store real personal data.
Do not reuse demo JWT secrets in production.
Do not put API secrets in frontend code.
```

### 17.1 Demo Accounts

Use fixed demo accounts:

```txt
user@example.com / password123
admin@example.com / password123
```

All data should be fake.

---

## 18. Usability Requirements

### 18.1 Beginner-Friendly Language

Avoid too much jargon at the beginning.

Each term should have a simple explanation when first introduced:

```txt
Cookie: data stored by the browser and possibly sent automatically with requests.
Token: a digital pass used to prove identity.
Session: login state stored on the backend.
Header: extra information attached to an HTTP request.
```

---

### 18.2 Explain Every Step

After every action, the UI should explain:

```txt
What just happened?
Where was the data stored?
How will the next request use it?
What would happen if this data was missing?
```

---

### 18.3 Show Failure Cases

The app should not only show successful flows.

Important failure cases:

* 401
* 403
* Token expired
* Missing cookie
* Missing Authorization header
* Invalid token
* Refresh failed

---

## 19. Development Phases

### Phase 1: Project Setup

Goals:

* Create React + Vite + TypeScript frontend
* Create Express + TypeScript backend
* Configure CORS
* Create base layout
* Create Home / Scenario Selector / Scenario Detail pages

Acceptance criteria:

* Frontend runs
* Backend runs
* Frontend can call backend health check API

---

### Phase 2: Session Cookie Scenario

Goals:

* Implement `/api/session/login`
* Implement `/api/session/me`
* Implement `/api/session/logout`
* Implement Session Store debug view
* Implement Cookie Jar UI
* Implement Login → Set-Cookie → `/me` → Logout flow animation

Acceptance criteria:

* User can log in
* Browser receives cookie
* `/me` returns user based on cookie
* After logout, `/me` returns 401
* Timeline shows request / response / storage changes

---

### Phase 3: Bearer Token + localStorage Scenario

Goals:

* Implement `/api/token/login`
* Implement `/api/token/me`
* Implement `/api/token/admin`
* Store access token in localStorage
* Add Authorization header to API requests
* Implement token viewer

Acceptance criteria:

* Token appears in localStorage after login
* `/me` request shows Authorization header
* Removing token causes `/me` to return 401
* Normal user gets 403 from `/admin`
* Admin user gets 200 from `/admin`

---

### Phase 4: Access + Refresh Scenario

Goals:

* Implement `/api/refresh/login`
* Implement `/api/refresh/me`
* Implement `/api/refresh/refresh`
* Implement `/api/refresh/logout`
* Store access token in memory
* Store refresh token in HttpOnly Cookie
* Implement token expiration and refresh animation

Acceptance criteria:

* Expired access token causes `/me` to return 401
* `/refresh` returns a new access token
* Frontend can retry original request
* Logout invalidates refresh token

---

### Phase 5: Visualization and Animation Improvements

Goals:

* Request flow animation
* Token card animation
* Cookie Jar animation
* Storage Inspector highlight
* Timeline step playback
* HttpOnly visibility demo

Acceptance criteria:

* User can play the flow step by step
* Each step highlights the relevant area
* User can clearly see where data moves

---

### Phase 6: Compare Page and Decision Guide

Goals:

* Complete comparison table
* Complete scenario recommendation guide
* Add teaching copy

Acceptance criteria:

* User can get a recommended approach based on their situation
* Each approach includes benefits, weaknesses, and risks

---

## 20. MVP Acceptance Criteria

When the MVP is complete, users should be able to:

1. Understand the basic difference between Cookie, Token, and Session
2. Try the Session Cookie login flow
3. Try the Bearer Token login flow
4. Try the Access + Refresh Token flow
5. See where data is stored
6. Understand request / response behavior through the timeline
7. Understand why HttpOnly Cookie is not visible to frontend JavaScript
8. Understand the difference between automatic Cookie sending and manual Authorization header sending
9. Understand the difference between 401 and 403
10. Understand which authentication approach fits which use case

---

## 21. Future Enhancements

### 21.1 OAuth / OIDC Teaching Module

Add:

* Authorization Code Flow
* PKCE
* Redirect URI
* ID Token
* Access Token
* Refresh Token
* Login with Google demo

---

### 21.2 CSRF Demo

Add:

* SameSite=Lax / Strict / None comparison
* CSRF Token
* Origin / Referer check
* Cookie-based auth risk explanation

---

### 21.3 XSS Demo

Add:

* localStorage token risk simulation
* HttpOnly Cookie protection explanation
* Content Security Policy concept

---

### 21.4 DevTools Guide

Add pages for:

* How to inspect Network tab
* How to inspect Application tab
* How to inspect Cookies
* How to inspect localStorage
* How to inspect Request Headers
* How to inspect Response Headers
* How to find `Set-Cookie`

---

### 21.5 Deployment Mode

Demonstrate:

* Same domain setup
* Subdomain setup
* Cross-origin frontend/backend setup
* HTTPS Cookie
* Secure Cookie
* SameSite=None + Secure

---

## 22. Success Criteria

The app is successful if users can understand the following within 10–15 minutes:

```txt
Cookie is a container.
Token is content.
Session is backend login state.
Header is a place to send request metadata.
localStorage is frontend-readable persistent browser storage.
HttpOnly Cookie cannot be read by frontend JavaScript, but the browser can still send it.
Access Token is used to call APIs.
Refresh Token is used to get a new Access Token.
Frontend can control UI, but real permission checks must happen on the backend.
```

If users can explain these concepts in their own words after using the three MVP scenarios, the first version has achieved its goal.

---

## 23. MVP Feature Checklist

### Must Have

* Home concept map
* Scenario selector
* Session Cookie scenario
* Bearer Token + localStorage scenario
* Access + Refresh Token scenario
* Storage Inspector
* Request / Response Timeline
* Cookie Jar UI
* Token Viewer
* Backend Session Store Debug View
* Login / Logout / `/me` / `/admin`
* 401 / 403 demo
* Basic animations and highlights

### Can Be Delayed

* OAuth
* Google Login
* Real database
* Redis
* Email verification
* Password reset
* Full security course
* User registration
* Production deployment

---

## 24. Conclusion

Auth Playground is not meant to be a production authentication framework.
It is a hands-on, visual, beginner-friendly learning lab for web authentication.

Its main job is to turn abstract concepts such as Cookie, Token, Session, Header, and Storage into:

* Visible containers
* Visible data cards
* Visible request / response flow
* Visible frontend/backend responsibility split
* Visible authentication state changes

The first version should focus on three authentication modes:

1. Session Cookie
2. Bearer Token + localStorage
3. Access Token + Refresh Token Cookie

These three scenarios are enough to teach the core concepts of web authentication in a clear and practical way.
