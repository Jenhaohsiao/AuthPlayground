import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Request, type Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { randomUUID } from "node:crypto";

type Role = "user" | "admin";

type DemoUser = {
  id: string;
  email: string;
  password: string;
  role: Role;
};

type PublicUser = Omit<DemoUser, "password">;

type SessionRecord = {
  userId: string;
  createdAt: string;
  expiresAt: string;
};

type RefreshTokenRecord = {
  userId: string;
  valid: boolean;
  createdAt: string;
  expiresAt: string;
};

type AccessTokenPayload = JwtPayload & {
  sub: string;
  email: string;
  role: Role;
  jti: string;
  flow: "token" | "refresh";
};

const ACCESS_TOKEN_SECRET = "dev_access_secret_for_auth_playground";
const REFRESH_TOKEN_SECRET = "dev_refresh_secret_for_auth_playground";

const demoUsers: DemoUser[] = [
  {
    id: "user_001",
    email: "user@example.com",
    password: "password123",
    role: "user",
  },
  {
    id: "admin_001",
    email: "admin@example.com",
    password: "password123",
    role: "admin",
  },
];

const sessionStore = new Map<string, SessionRecord>();
const refreshTokenStore = new Map<string, RefreshTokenRecord>();
const expiredAccessJti = new Set<string>();

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

const sanitizeUser = (user: DemoUser): PublicUser => ({
  id: user.id,
  email: user.email,
  role: user.role,
});

const findUserByEmailPassword = (email: string, password: string): DemoUser | null => {
  const user = demoUsers.find((u) => u.email === email && u.password === password);
  return user ?? null;
};

const findUserById = (id: string): DemoUser | null => {
  const user = demoUsers.find((u) => u.id === id);
  return user ?? null;
};

const issueAccessToken = (user: DemoUser, flow: "token" | "refresh"): string => {
  const payload: AccessTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    jti: randomUUID(),
    flow,
  };

  return jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: "30s" });
};

const verifyAccessToken = (token: string): AccessTokenPayload | null => {
  try {
    const payload = jwt.verify(token, ACCESS_TOKEN_SECRET) as AccessTokenPayload;
    if (!payload.jti || expiredAccessJti.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

const getBearerToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return null;
  }
  return header.slice("Bearer ".length).trim();
};

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    app: "auth-playground-backend",
    time: new Date().toISOString(),
  });
});

app.post("/api/lab/reset", (_req: Request, res: Response) => {
  sessionStore.clear();
  refreshTokenStore.clear();
  expiredAccessJti.clear();

  res.clearCookie("session_id", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  res.clearCookie("refresh_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  res.clearCookie("jwt_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ message: "All lab auth state cleared" });
});

app.post("/api/session/login", (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  const user = findUserByEmailPassword(email, password);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const sessionId = `session_${randomUUID()}`;
  const now = Date.now();
  sessionStore.set(sessionId, {
    userId: user.id,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 60 * 60 * 1000).toISOString(),
  });

  res.cookie("session_id", sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ message: "Login success", user: sanitizeUser(user) });
});

app.get("/api/session/me", (req: Request, res: Response) => {
  const sessionId = req.cookies.session_id as string | undefined;
  if (!sessionId) {
    return res.status(401).json({ authenticated: false, error: "Unauthorized" });
  }

  const session = sessionStore.get(sessionId);
  if (!session) {
    return res.status(401).json({ authenticated: false, error: "Unauthorized" });
  }

  if (new Date(session.expiresAt).getTime() < Date.now()) {
    sessionStore.delete(sessionId);
    return res.status(401).json({ authenticated: false, error: "Session expired" });
  }

  const user = findUserById(session.userId);
  if (!user) {
    return res.status(401).json({ authenticated: false, error: "Unauthorized" });
  }

  return res.json({ authenticated: true, user: sanitizeUser(user) });
});

app.get("/api/session/admin", (req: Request, res: Response) => {
  const sessionId = req.cookies.session_id as string | undefined;
  if (!sessionId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const session = sessionStore.get(sessionId);
  if (!session) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const user = findUserById(session.userId);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  return res.json({ ok: true, message: "Admin resource granted", user: sanitizeUser(user) });
});

app.post("/api/session/logout", (req: Request, res: Response) => {
  const sessionId = req.cookies.session_id as string | undefined;
  if (sessionId) {
    sessionStore.delete(sessionId);
  }

  res.clearCookie("session_id", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ message: "Logged out" });
});

app.get("/api/session/debug", (req: Request, res: Response) => {
  return res.json({
    hasSessionCookie: Boolean(req.cookies.session_id),
    sessions: Object.fromEntries(sessionStore.entries()),
  });
});

app.post("/api/token/login", (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  const user = findUserByEmailPassword(email, password);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  return res.json({ accessToken: issueAccessToken(user, "token"), user: sanitizeUser(user) });
});

app.get("/api/token/me", (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Missing Authorization header" });
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  return res.json({ authenticated: true, user: { id: payload.sub, email: payload.email, role: payload.role } });
});

app.get("/api/token/admin", (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Missing Authorization header" });
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  if (payload.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  return res.json({ ok: true, message: "Admin resource granted", user: { id: payload.sub, email: payload.email, role: payload.role } });
});

app.post("/api/token/logout", (_req: Request, res: Response) => {
  return res.json({ message: "Client should remove token from storage" });
});

app.post("/api/token/tamper-demo", (_req: Request, res: Response) => {
  return res.status(401).json({
    message: "Tampered token fails signature verification",
    reason: "JWT payload can be decoded but cannot be safely modified",
  });
});

app.post("/api/refresh/login", (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  const user = findUserByEmailPassword(email, password);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const refreshToken = jwt.sign({ sub: user.id, kind: "refresh" }, REFRESH_TOKEN_SECRET, { expiresIn: "7d" });
  const now = Date.now();

  refreshTokenStore.set(refreshToken, {
    userId: user.id,
    valid: true,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
  });

  res.cookie("refresh_token", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ accessToken: issueAccessToken(user, "refresh"), expiresIn: 30, user: sanitizeUser(user) });
});

app.get("/api/refresh/me", (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Missing Authorization header" });
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired access token" });
  }

  return res.json({ authenticated: true, user: { id: payload.sub, email: payload.email, role: payload.role } });
});

app.get("/api/refresh/admin", (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Missing Authorization header" });
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired access token" });
  }

  if (payload.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  return res.json({ ok: true, message: "Admin resource granted", user: { id: payload.sub, email: payload.email, role: payload.role } });
});

app.post("/api/refresh/refresh", (req: Request, res: Response) => {
  const refreshToken = req.cookies.refresh_token as string | undefined;
  if (!refreshToken) {
    return res.status(401).json({ error: "Missing refresh token" });
  }

  const record = refreshTokenStore.get(refreshToken);
  if (!record || !record.valid || new Date(record.expiresAt).getTime() < Date.now()) {
    return res.status(401).json({ error: "Refresh token invalid" });
  }

  try {
    jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);
  } catch {
    return res.status(401).json({ error: "Refresh token signature invalid" });
  }

  const user = findUserById(record.userId);
  if (!user) {
    return res.status(401).json({ error: "User no longer exists" });
  }

  return res.json({ accessToken: issueAccessToken(user, "refresh"), expiresIn: 30 });
});

app.post("/api/refresh/expire-access-token", (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(400).json({ error: "Authorization Bearer token is required" });
  }

  const decoded = jwt.decode(token) as AccessTokenPayload | null;
  if (!decoded?.jti) {
    return res.status(400).json({ error: "Token cannot be decoded" });
  }

  expiredAccessJti.add(decoded.jti);
  return res.json({ message: "Access token marked as expired for demo" });
});

app.post("/api/refresh/logout", (req: Request, res: Response) => {
  const refreshToken = req.cookies.refresh_token as string | undefined;
  if (refreshToken) {
    const record = refreshTokenStore.get(refreshToken);
    if (record) {
      refreshTokenStore.set(refreshToken, { ...record, valid: false });
    }
  }

  res.clearCookie("refresh_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ message: "Logged out and refresh token invalidated" });
});

app.get("/api/refresh/debug", (req: Request, res: Response) => {
  return res.json({
    hasRefreshCookie: Boolean(req.cookies.refresh_token),
    refreshTokenCount: refreshTokenStore.size,
    refreshStore: Object.fromEntries(refreshTokenStore.entries()),
  });
});

/* ==========================================
   Scenario D: JWT in Cookie APIs
   ========================================== */
app.post("/api/jwt-cookie/login", (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  const user = findUserByEmailPassword(email, password);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  // Set the token inside HttpOnly cookie
  const jwtToken = issueAccessToken(user, "token");

  res.cookie("jwt_token", jwtToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ message: "Login success", user: sanitizeUser(user) });
});

app.get("/api/jwt-cookie/me", (req: Request, res: Response) => {
  const token = req.cookies.jwt_token as string | undefined;
  if (!token) {
    return res.status(401).json({ authenticated: false, error: "Missing jwt_token cookie" });
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ authenticated: false, error: "Invalid or expired token" });
  }

  return res.json({ authenticated: true, user: { id: payload.sub, email: payload.email, role: payload.role } });
});

app.get("/api/jwt-cookie/admin", (req: Request, res: Response) => {
  const token = req.cookies.jwt_token as string | undefined;
  if (!token) {
    return res.status(401).json({ error: "Missing jwt_token cookie" });
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  if (payload.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  return res.json({ ok: true, message: "Admin resource granted", user: { id: payload.sub, email: payload.email, role: payload.role } });
});

app.post("/api/jwt-cookie/logout", (_req: Request, res: Response) => {
  res.clearCookie("jwt_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ message: "Logged out" });
});

app.get("/api/jwt-cookie/debug", (req: Request, res: Response) => {
  const token = req.cookies.jwt_token as string | undefined;
  let decodedPayload = null;
  if (token) {
    try {
      const parts = token.split('.');
      if (parts[1]) {
        decodedPayload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      }
    } catch {
      // ignore
    }
  }

  return res.json({
    hasJwtCookie: Boolean(token),
    jwtTokenPreview: token ? `${token.slice(0, 32)}...` : null,
    decodedPayload,
  });
});

// Add reset clean for jwt-cookie as well
app.post("/api/lab/reset", (_req: Request, res: Response) => {
  sessionStore.clear();
  refreshTokenStore.clear();
  expiredAccessJti.clear();

  res.clearCookie("session_id", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  res.clearCookie("refresh_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  res.clearCookie("jwt_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return res.json({ message: "All lab auth state cleared" });
});

const port = 3000;
app.listen(port, () => {
  console.log(`Auth Playground backend listening on http://localhost:${port}`);
});
