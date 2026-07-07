import { useCallback, useEffect, useMemo, useState } from "react";

export type UserProfile = {
  id: string;
  email: string;
  role: "user" | "admin";
};

export type AuthMode =
  | "session-cookie"
  | "bearer-localstorage"
  | "access-refresh"
  | "jwt-cookie";

export type AuthStatus =
  | "logged-out"
  | "logging-in"
  | "logged-in"
  | "refreshing"
  | "expired"
  | "error";

export type AuthState = {
  isAuthenticated: boolean;
  user: UserProfile | null;
  accessToken?: string;
  authMode: AuthMode;
  status: AuthStatus;
};

export type TimelineEvent = {
  id: string;
  title: string;
  method: "GET" | "POST";
  url: string;
  status: number;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
  requestBody?: unknown;
  responseBody?: unknown;
  explanation: string;
};

const snapshotHeaders = (headers: Headers): Record<string, string> => {
  const entries: Record<string, string> = {};
  headers.forEach((value, key) => {
    entries[key] = value;
  });
  return entries;
};

const tamperJwtToken = (token?: string): string | null => {
  if (!token) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return `${token}.tampered`;
  }
  return [parts[0], parts[1], "tampered-signature"].join(".");
};

export const getAuthMode = (scenarioId: string): AuthMode => {
  if (scenarioId === "session-cookie") {
    return "session-cookie";
  }
  if (scenarioId === "bearer-localstorage") {
    return "bearer-localstorage";
  }
  if (scenarioId === "jwt-cookie") {
    return "jwt-cookie";
  }
  return "access-refresh";
};

export type AuthLab = ReturnType<typeof useAuthLab>;

export function useAuthLab(scenarioId: string) {
  const [useAdmin, setUseAdmin] = useState(false);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [serverDebug, setServerDebug] = useState<Record<string, unknown> | null>(
    null,
  );
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    authMode: getAuthMode(scenarioId),
    status: "logged-out",
  });

  useEffect(() => {
    const mode = getAuthMode(scenarioId);
    const storedToken =
      mode === "bearer-localstorage"
        ? (localStorage.getItem("demo_access_token") ?? undefined)
        : undefined;

    setAuthState({
      isAuthenticated: false,
      user: null,
      authMode: mode,
      status: "logged-out",
      accessToken: storedToken,
    });
    setTimeline([]);
    setServerDebug(null);
  }, [scenarioId]);

  const pushTimeline = useCallback((event: Omit<TimelineEvent, "id">) => {
    setTimeline((prev) => [
      { ...event, id: `${Date.now()}_${Math.random()}` },
      ...prev,
    ]);
  }, []);

  const callApi = useCallback(
    async (
      title: string,
      method: "GET" | "POST",
      url: string,
      options: {
        requestBody?: unknown;
        withCredentials?: boolean;
        authToken?: string;
        explanation: string;
      },
    ) => {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (options.authToken) {
        headers.Authorization = `Bearer ${options.authToken}`;
      }

      const response = await fetch(url, {
        method,
        headers,
        credentials: options.withCredentials ? "include" : "same-origin",
        body:
          method === "POST"
            ? JSON.stringify(options.requestBody ?? {})
            : undefined,
      });

      const responseHeaders = snapshotHeaders(response.headers);
      if (
        (url.includes("/login") ||
          url.includes("/logout") ||
          url.includes("/refresh/refresh")) &&
        !responseHeaders["set-cookie"]
      ) {
        responseHeaders["set-cookie"] =
          "(not readable from browser JS; inspect browser storage and server debug view instead)";
      }

      let responseBody: unknown = null;
      try {
        responseBody = await response.json();
      } catch {
        responseBody = { message: "No JSON response body" };
      }

      pushTimeline({
        title,
        method,
        url,
        status: response.status,
        requestHeaders: headers,
        responseHeaders,
        requestBody: options.requestBody,
        responseBody,
        explanation: options.explanation,
      });

      return { ok: response.ok, status: response.status, body: responseBody };
    },
    [pushTimeline],
  );

  const refreshServerDebug = useCallback(async () => {
    if (scenarioId === "session-cookie") {
      const result = await callApi(
        "Inspect Session Debug",
        "GET",
        "/api/session/debug",
        {
          withCredentials: true,
          explanation:
            "Server debug view shows session store and HttpOnly cookie presence.",
        },
      );
      setServerDebug(result.body as Record<string, unknown>);
      return;
    }

    if (scenarioId === "jwt-cookie") {
      const result = await callApi(
        "Inspect JWT Cookie Debug",
        "GET",
        "/api/jwt-cookie/debug",
        {
          withCredentials: true,
          explanation:
            "Server debug view reads the HttpOnly cookie containing the signed stateless JWT.",
        },
      );
      setServerDebug(result.body as Record<string, unknown>);
      return;
    }

    if (scenarioId === "access-refresh") {
      const result = await callApi(
        "Inspect Refresh Debug",
        "GET",
        "/api/refresh/debug",
        {
          withCredentials: true,
          explanation:
            "Server debug view confirms refresh token state that JS cannot access directly.",
        },
      );
      setServerDebug(result.body as Record<string, unknown>);
      return;
    }

    setServerDebug({
      note: "Bearer mode has no cookie-backed server debug endpoint.",
    });
  }, [callApi, scenarioId]);

  const login = useCallback(async () => {
    const credentials = useAdmin
      ? { email: "admin@example.com", password: "password123" }
      : { email: "user@example.com", password: "password123" };

    setAuthState((prev) => ({ ...prev, status: "logging-in" }));

    if (scenarioId === "session-cookie") {
      const result = await callApi(
        "Login (Session Cookie)",
        "POST",
        "/api/session/login",
        {
          requestBody: credentials,
          withCredentials: true,
          explanation:
            "Backend returns Set-Cookie session_id; browser sends it automatically on later requests.",
        },
      );
      if (result.ok) {
        const body = result.body as { user?: UserProfile };
        setAuthState((prev) => ({
          ...prev,
          isAuthenticated: true,
          user: body.user ?? null,
          status: "logged-in",
        }));
      } else {
        setAuthState((prev) => ({ ...prev, status: "error" }));
      }
      await refreshServerDebug();
      return;
    }

    if (scenarioId === "jwt-cookie") {
      const result = await callApi(
        "Login (JWT in Cookie)",
        "POST",
        "/api/jwt-cookie/login",
        {
          requestBody: credentials,
          withCredentials: true,
          explanation:
            "Backend returns a Set-Cookie jwt_token which contains the signed stateless JWT.",
        },
      );
      if (result.ok) {
        const body = result.body as { user?: UserProfile };
        setAuthState((prev) => ({
          ...prev,
          isAuthenticated: true,
          user: body.user ?? null,
          status: "logged-in",
        }));
      } else {
        setAuthState((prev) => ({ ...prev, status: "error" }));
      }
      await refreshServerDebug();
      return;
    }

    if (scenarioId === "bearer-localstorage") {
      const result = await callApi(
        "Login (Bearer)",
        "POST",
        "/api/token/login",
        {
          requestBody: credentials,
          explanation:
            "Backend returns access token; frontend stores it in localStorage.",
        },
      );

      if (result.ok) {
        const body = result.body as {
          user?: UserProfile;
          accessToken?: string;
        };
        if (body.accessToken) {
          localStorage.setItem("demo_access_token", body.accessToken);
        }
        setAuthState((prev) => ({
          ...prev,
          isAuthenticated: true,
          user: body.user ?? null,
          accessToken: body.accessToken,
          status: "logged-in",
        }));
      } else {
        setAuthState((prev) => ({ ...prev, status: "error" }));
      }
      await refreshServerDebug();
      return;
    }

    const result = await callApi(
      "Login (Access + Refresh)",
      "POST",
      "/api/refresh/login",
      {
        requestBody: credentials,
        withCredentials: true,
        explanation:
          "Access token is returned in body; refresh token is stored as HttpOnly cookie.",
      },
    );

    if (result.ok) {
      const body = result.body as { user?: UserProfile; accessToken?: string };
      setAuthState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: body.user ?? null,
        accessToken: body.accessToken,
        status: "logged-in",
      }));
    } else {
      setAuthState((prev) => ({ ...prev, status: "error" }));
    }
    await refreshServerDebug();
  }, [callApi, refreshServerDebug, scenarioId, useAdmin]);

  const callMe = useCallback(async () => {
    if (scenarioId === "session-cookie") {
      const result = await callApi(
        "Call /me (Session)",
        "GET",
        "/api/session/me",
        {
          withCredentials: true,
          explanation:
            "Cookie is auto-sent when credentials are included in request.",
        },
      );
      if (result.ok) {
        const body = result.body as { user?: UserProfile };
        setAuthState((prev) => ({
          ...prev,
          user: body.user ?? prev.user,
          isAuthenticated: true,
          status: "logged-in",
        }));
      }
      return;
    }

    if (scenarioId === "jwt-cookie") {
      const result = await callApi(
        "Call /me (JWT Cookie)",
        "GET",
        "/api/jwt-cookie/me",
        {
          withCredentials: true,
          explanation:
            "The browser auto-sends the jwt_token cookie inside the request; the server verifies the JWT signature statelessly.",
        },
      );
      if (result.ok) {
        const body = result.body as { user?: UserProfile };
        setAuthState((prev) => ({
          ...prev,
          user: body.user ?? prev.user,
          isAuthenticated: true,
          status: "logged-in",
        }));
      } else {
        setAuthState((prev) => ({
          ...prev,
          status: "error",
          isAuthenticated: false,
        }));
      }
      return;
    }

    if (scenarioId === "bearer-localstorage") {
      const token =
        authState.accessToken ??
        localStorage.getItem("demo_access_token") ??
        undefined;
      const result = await callApi("Call /me (Bearer)", "GET", "/api/token/me", {
        authToken: token,
        explanation:
          "Frontend manually attaches Authorization header with bearer token.",
      });

      if (result.status === 401) {
        setAuthState((prev) => ({
          ...prev,
          status: "error",
          isAuthenticated: false,
        }));
      }
      return;
    }

    const result = await callApi(
      "Call /me (Access + Refresh)",
      "GET",
      "/api/refresh/me",
      {
        authToken: authState.accessToken,
        explanation: "Access token in memory is used for protected API calls.",
      },
    );

    if (result.status === 401) {
      setAuthState((prev) => ({
        ...prev,
        status: "expired",
        isAuthenticated: false,
      }));
    }
  }, [authState.accessToken, callApi, scenarioId]);

  const callAdmin = useCallback(async () => {
    if (scenarioId === "session-cookie") {
      await callApi("Call /admin (Session)", "GET", "/api/session/admin", {
        withCredentials: true,
        explanation:
          "403 means authenticated but not authorized for admin endpoint.",
      });
      return;
    }

    if (scenarioId === "jwt-cookie") {
      await callApi("Call /admin (JWT Cookie)", "GET", "/api/jwt-cookie/admin", {
        withCredentials: true,
        explanation:
          "Server decodes the jwt_token cookie and inspects the payload claims like role: admin.",
      });
      return;
    }

    if (scenarioId === "bearer-localstorage") {
      await callApi("Call /admin (Bearer)", "GET", "/api/token/admin", {
        authToken: authState.accessToken,
        explanation: "Role is checked on backend after token verification.",
      });
      return;
    }

    await callApi("Call /admin (Access + Refresh)", "GET", "/api/refresh/admin", {
      authToken: authState.accessToken,
      explanation:
        "Admin check demonstrates 401/403 distinction under token-based auth.",
    });
  }, [authState.accessToken, callApi, scenarioId]);

  const refreshToken = useCallback(async () => {
    if (scenarioId !== "access-refresh") {
      return;
    }
    setAuthState((prev) => ({ ...prev, status: "refreshing" }));
    const result = await callApi(
      "Refresh access token",
      "POST",
      "/api/refresh/refresh",
      {
        withCredentials: true,
        explanation:
          "Browser sends refresh cookie automatically; server issues a new short-lived access token.",
      },
    );

    if (result.ok) {
      const body = result.body as { accessToken?: string };
      setAuthState((prev) => ({
        ...prev,
        accessToken: body.accessToken,
        status: "logged-in",
        isAuthenticated: true,
      }));
    } else {
      setAuthState((prev) => ({
        ...prev,
        status: "error",
        isAuthenticated: false,
      }));
    }
    await refreshServerDebug();
  }, [callApi, refreshServerDebug, scenarioId]);

  const retryMeAfterRefresh = useCallback(async () => {
    if (scenarioId !== "access-refresh") {
      return;
    }
    setAuthState((prev) => ({ ...prev, status: "refreshing" }));
    const refreshResult = await callApi(
      "Refresh then retry /me",
      "POST",
      "/api/refresh/refresh",
      {
        withCredentials: true,
        explanation:
          "When access token expires, frontend can use the HttpOnly refresh cookie to get a new access token before retrying the protected request.",
      },
    );

    if (!refreshResult.ok) {
      setAuthState((prev) => ({
        ...prev,
        status: "error",
        isAuthenticated: false,
      }));
      await refreshServerDebug();
      return;
    }

    const refreshBody = refreshResult.body as { accessToken?: string };
    const nextAccessToken = refreshBody.accessToken;

    setAuthState((prev) => ({
      ...prev,
      accessToken: nextAccessToken,
      status: "logged-in",
      isAuthenticated: true,
    }));

    await refreshServerDebug();

    const meResult = await callApi(
      "Retry /me with refreshed access token",
      "GET",
      "/api/refresh/me",
      {
        authToken: nextAccessToken,
        explanation:
          "The retried request now uses the newly issued access token and should succeed if refresh worked.",
      },
    );

    if (meResult.ok) {
      const meBody = meResult.body as { user?: UserProfile };
      setAuthState((prev) => ({
        ...prev,
        user: meBody.user ?? prev.user,
        isAuthenticated: true,
        status: "logged-in",
      }));
      return;
    }

    setAuthState((prev) => ({
      ...prev,
      status: "error",
      isAuthenticated: false,
    }));
  }, [callApi, refreshServerDebug, scenarioId]);

  const expireAccessToken = useCallback(async () => {
    if (scenarioId !== "access-refresh") {
      return;
    }
    const result = await callApi(
      "Expire access token",
      "POST",
      "/api/refresh/expire-access-token",
      {
        authToken: authState.accessToken,
        explanation:
          "Demo endpoint marks current access token as expired to force a 401.",
      },
    );

    if (result.ok) {
      setAuthState((prev) => ({
        ...prev,
        status: "expired",
        isAuthenticated: false,
      }));
    }
  }, [authState.accessToken, callApi, scenarioId]);

  const tamperTokenDemo = useCallback(async () => {
    if (scenarioId !== "bearer-localstorage") {
      return;
    }
    const currentToken =
      authState.accessToken ??
      localStorage.getItem("demo_access_token") ??
      undefined;
    const tamperedToken = tamperJwtToken(currentToken);

    if (!tamperedToken) {
      pushTimeline({
        title: "Tamper token demo",
        method: "POST",
        url: "browser://tamper-token",
        status: 400,
        requestHeaders: {},
        responseHeaders: {},
        responseBody: { error: "No access token available to tamper with" },
        explanation:
          "Tamper requires an existing token. Login first so the browser has a bearer token to modify.",
      });
      return;
    }

    const originalTokenPreview = `${currentToken?.slice(0, 18) ?? ""}...`;
    const tamperedTokenPreview = `${tamperedToken.slice(0, 18)}...`;

    localStorage.setItem("demo_access_token", tamperedToken);
    setAuthState((prev) => ({
      ...prev,
      accessToken: tamperedToken,
      status: "error",
      isAuthenticated: false,
    }));

    pushTimeline({
      title: "Tamper token demo",
      method: "POST",
      url: "browser://tamper-token",
      status: 200,
      requestHeaders: {},
      responseHeaders: {},
      requestBody: { originalTokenPreview },
      responseBody: {
        tamperedTokenPreview,
        nextStep:
          "Call /me or /admin to observe server-side signature verification fail with 401.",
      },
      explanation:
        "Frontend intentionally modified the bearer token. The next protected request should fail because the JWT signature no longer matches.",
    });
  }, [authState.accessToken, pushTimeline, scenarioId]);

  const logout = useCallback(async () => {
    if (scenarioId === "session-cookie") {
      await callApi("Logout (Session)", "POST", "/api/session/logout", {
        withCredentials: true,
        explanation:
          "Logout clears cookie and removes server-side session record.",
      });
      setAuthState((prev) => ({
        ...prev,
        isAuthenticated: false,
        user: null,
        status: "logged-out",
      }));
      await refreshServerDebug();
      return;
    }

    if (scenarioId === "jwt-cookie") {
      await callApi("Logout (JWT Cookie)", "POST", "/api/jwt-cookie/logout", {
        withCredentials: true,
        explanation:
          "Logout issues a response that instructs the browser to delete the jwt_token HttpOnly cookie.",
      });
      setAuthState((prev) => ({
        ...prev,
        isAuthenticated: false,
        user: null,
        status: "logged-out",
      }));
      await refreshServerDebug();
      return;
    }

    if (scenarioId === "bearer-localstorage") {
      await callApi("Logout (Bearer)", "POST", "/api/token/logout", {
        explanation: "Client clears localStorage token during bearer logout.",
      });
      localStorage.removeItem("demo_access_token");
      setAuthState((prev) => ({
        ...prev,
        isAuthenticated: false,
        user: null,
        status: "logged-out",
        accessToken: undefined,
      }));
      await refreshServerDebug();
      return;
    }

    await callApi("Logout (Access + Refresh)", "POST", "/api/refresh/logout", {
      withCredentials: true,
      explanation:
        "Refresh token cookie is cleared and invalidated server-side.",
    });
    setAuthState((prev) => ({
      ...prev,
      isAuthenticated: false,
      user: null,
      status: "logged-out",
      accessToken: undefined,
    }));
    await refreshServerDebug();
  }, [callApi, refreshServerDebug, scenarioId]);

  const resetScenario = useCallback(async () => {
    await callApi("Reset lab state", "POST", "/api/lab/reset", {
      withCredentials: true,
      explanation:
        "Reset clears all demo auth artifacts so each scenario restarts from a clean lab state.",
    });

    localStorage.removeItem("demo_access_token");

    setTimeline([]);
    setServerDebug(null);
    setAuthState((prev) => ({
      ...prev,
      isAuthenticated: false,
      user: null,
      status: "logged-out",
      accessToken: undefined,
    }));
  }, [callApi]);

  const derived = useMemo(() => {
    const debug = serverDebug ?? {};
    return {
      hasSessionCookie: Boolean(debug.hasSessionCookie),
      hasRefreshCookie: Boolean(debug.hasRefreshCookie),
      hasJwtCookie: Boolean(debug.hasJwtCookie),
      jwtTokenPreview:
        typeof debug.jwtTokenPreview === "string"
          ? (debug.jwtTokenPreview as string)
          : undefined,
    };
  }, [serverDebug]);

  return {
    scenarioId,
    useAdmin,
    setUseAdmin,
    authState,
    timeline,
    serverDebug,
    ...derived,
    actions: {
      login,
      callMe,
      callAdmin,
      refreshToken,
      retryMeAfterRefresh,
      expireAccessToken,
      tamperTokenDemo,
      logout,
      resetScenario,
      refreshServerDebug,
    },
  };
}
