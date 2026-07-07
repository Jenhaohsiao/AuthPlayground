import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { WizardScenario } from "../lab/WizardScenario";
import { hasWizard } from "../lab/scenarios";

export function ScenarioDetailPage() {
  const { scenarioId } = useParams();
  if (scenarioId && hasWizard(scenarioId)) {
    return <WizardScenario scenarioId={scenarioId} />;
  }
  return <LegacyScenarioDetail />;
}

type ScenarioView = {
  title: string;
  summary: string;
  endpoints: string[];
  actions: string[];
};

const scenarioViews: Record<string, ScenarioView> = {
  "session-cookie": {
    title: "Session Cookie",
    summary:
      "Backend creates a session and browser auto-sends session_id cookie on future requests.",
    endpoints: [
      "POST /api/session/login",
      "GET /api/session/me",
      "GET /api/session/admin",
      "POST /api/session/logout",
      "GET /api/session/debug",
    ],
    actions: ["Login", "Call /me", "Call /admin", "Logout", "Reset Scenario"],
  },
  "bearer-localstorage": {
    title: "Bearer + localStorage",
    summary:
      "Frontend stores access token in localStorage and manually attaches Authorization header.",
    endpoints: [
      "POST /api/token/login",
      "GET /api/token/me",
      "GET /api/token/admin",
      "POST /api/token/logout",
      "POST /api/token/tamper-demo",
    ],
    actions: ["Login", "Call /me", "Call /admin", "Tamper Token", "Logout"],
  },
  "access-refresh": {
    title: "Access + Refresh",
    summary:
      "Access token stays in memory while refresh token is HttpOnly cookie for rotation flow.",
    endpoints: [
      "POST /api/refresh/login",
      "GET /api/refresh/me",
      "POST /api/refresh/refresh",
      "POST /api/refresh/expire-access-token",
      "POST /api/refresh/logout",
      "GET /api/refresh/debug",
    ],
    actions: [
      "Login",
      "Call /me",
      "Expire Access Token",
      "Refresh Token",
      "Retry /me",
      "Logout",
    ],
  },
  "jwt-cookie": {
    title: "JWT in Cookie",
    summary:
      "Backend signs a stateless JWT and delivers it in an HttpOnly cookie. The browser auto-transveys the token on matching requests.",
    endpoints: [
      "POST /api/jwt-cookie/login",
      "GET /api/jwt-cookie/me",
      "GET /api/jwt-cookie/admin",
      "POST /api/jwt-cookie/logout",
      "GET /api/jwt-cookie/debug",
    ],
    actions: ["Login", "Call /me", "Call /admin", "Logout", "Reset Scenario"],
  },
};

type TimelineEvent = {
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

type UserProfile = {
  id: string;
  email: string;
  role: "user" | "admin";
};

type AuthMode =
  | "session-cookie"
  | "bearer-localstorage"
  | "access-refresh"
  | "jwt-cookie";

type AuthState = {
  isAuthenticated: boolean;
  user: UserProfile | null;
  accessToken?: string;
  authMode: AuthMode;
  status:
    | "logged-out"
    | "logging-in"
    | "logged-in"
    | "refreshing"
    | "expired"
    | "error";
};

type SceneActorProps = {
  title: string;
  subtitle: string;
  step: number;
  tone: "browser" | "network" | "backend" | "storage";
  children: React.ReactNode;
};

function BrowserSvg() {
  return (
    <svg viewBox="0 0 120 80" className="scene-icon" aria-hidden="true">
      <rect
        x="10"
        y="10"
        width="100"
        height="60"
        rx="12"
        fill="#e2f1f8"
        stroke="#2d7f93"
        strokeWidth="3"
      />
      <rect x="18" y="18" width="84" height="8" rx="4" fill="#8ec1cf" />
      <circle cx="26" cy="22" r="2.5" fill="#fef7df" />
      <circle cx="34" cy="22" r="2.5" fill="#f3c977" />
      <circle cx="42" cy="22" r="2.5" fill="#ed8f6a" />
      <rect
        x="22"
        y="34"
        width="30"
        height="20"
        rx="6"
        fill="#ffffff"
        stroke="#8ec1cf"
        strokeWidth="2"
      />
      <rect x="58" y="34" width="36" height="8" rx="4" fill="#8ec1cf" />
      <rect x="58" y="46" width="26" height="8" rx="4" fill="#c1e0e9" />
    </svg>
  );
}

function NetworkSvg() {
  return (
    <svg viewBox="0 0 120 80" className="scene-icon" aria-hidden="true">
      <path
        d="M18 40h56"
        stroke="#a56f15"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M64 28l18 12-18 12"
        fill="none"
        stroke="#a56f15"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="26"
        y="24"
        width="26"
        height="32"
        rx="8"
        fill="#fff2d2"
        stroke="#d2a23e"
        strokeWidth="3"
      />
      <line
        x1="32"
        y1="34"
        x2="46"
        y2="34"
        stroke="#d2a23e"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <line
        x1="32"
        y1="42"
        x2="44"
        y2="42"
        stroke="#d2a23e"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle
        cx="96"
        cy="40"
        r="10"
        fill="#ffe5b3"
        stroke="#d2a23e"
        strokeWidth="3"
      />
    </svg>
  );
}

function BackendSvg() {
  return (
    <svg viewBox="0 0 120 80" className="scene-icon" aria-hidden="true">
      <rect
        x="26"
        y="14"
        width="68"
        height="16"
        rx="8"
        fill="#efe8ff"
        stroke="#6a56a0"
        strokeWidth="3"
      />
      <rect
        x="26"
        y="32"
        width="68"
        height="16"
        rx="8"
        fill="#f7f2ff"
        stroke="#6a56a0"
        strokeWidth="3"
      />
      <rect
        x="26"
        y="50"
        width="68"
        height="16"
        rx="8"
        fill="#efe8ff"
        stroke="#6a56a0"
        strokeWidth="3"
      />
      <circle cx="38" cy="22" r="3" fill="#6a56a0" />
      <circle cx="38" cy="40" r="3" fill="#6a56a0" />
      <circle cx="38" cy="58" r="3" fill="#6a56a0" />
    </svg>
  );
}

function StorageSvg() {
  return (
    <svg viewBox="0 0 120 80" className="scene-icon" aria-hidden="true">
      <rect
        x="18"
        y="18"
        width="34"
        height="44"
        rx="8"
        fill="#e5f6ea"
        stroke="#2f8b59"
        strokeWidth="3"
      />
      <rect x="24" y="26" width="22" height="8" rx="3" fill="#9ad2ae" />
      <rect x="24" y="38" width="22" height="8" rx="3" fill="#9ad2ae" />
      <rect x="24" y="50" width="22" height="8" rx="3" fill="#9ad2ae" />
      <path
        d="M68 58V30c0-6 4-10 10-10h14"
        fill="none"
        stroke="#2f8b59"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M84 14h14v14"
        fill="none"
        stroke="#2f8b59"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SceneActor({
  title,
  subtitle,
  step,
  tone,
  children,
}: SceneActorProps) {
  return (
    <section className={`scene-actor scene-${tone}`}>
      <div className="scene-actor-head">
        <span className="scene-step">{step}</span>
        <div>
          <h4>{title}</h4>
          <p>{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

const snapshotStorage = (storage: Storage): Record<string, string> => {
  const entries: Record<string, string> = {};

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key) {
      continue;
    }
    entries[key] = storage.getItem(key) ?? "";
  }

  return entries;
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

const getAuthMode = (scenarioId: string): AuthMode => {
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

function JwtVisualizer({
  token,
  isCookieJwt,
  jwtCookiePreview,
}: {
  token?: string;
  isCookieJwt?: boolean;
  jwtCookiePreview?: string;
}) {
  if (isCookieJwt) {
    if (!jwtCookiePreview) {
      return (
        <div className="jwt-empty-note">
          🔑 <strong>JWT 視覺解碼器：</strong> 目前 Cookie 罐中尚未持有 HttpOnly
          的 <code>jwt_token</code>。 請點擊上面的「Login」登入以簽發並觀察！
        </div>
      );
    }

    const parts = jwtCookiePreview.split(".");
    let headerJson = {};
    let payloadJson = {};
    let signaturePart = "";

    try {
      if (parts[0]) {
        headerJson = JSON.parse(
          atob(parts[0].replace(/-/g, "+").replace(/_/g, "/")),
        );
      }
      if (parts[1]) {
        payloadJson = JSON.parse(
          atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
        );
      }
      signaturePart = parts[2] || "";
    } catch {
      // ignore
    }

    return (
      <div className="jwt-decoder-box">
        <h4 className="decoder-title">
          🎫 JWT 明文明細與金鑰驗證解碼器 (HttpOnly Cookie 專用版)
        </h4>
        <p className="decoder-subtitle" style={{ color: "#0369a1" }}>
          💡 <strong>重磅教學特徵：</strong> 雖然 <code>jwt_token</code>{" "}
          被標記為 <strong>HttpOnly Cookie</strong>，前端 JavaScript{" "}
          <code>document.cookie</code> 什麼也讀不到。 但藉由後端的 Debug
          通路反饋，我們依然能在這個安全沙盒中
          <strong>揭開 JWT 的底層明文</strong>！這證明了「JWT 的 Payload
          是任何人都能解碼看到的（它是 Base64 編碼，而非加密）」，切忌在 JWT
          放置解密密碼或敏感信用卡號！
        </p>

        <div className="jwt-raw-string" style={{ background: "#0c4a6e" }}>
          <span className="jwt-p-header">{parts[0]}</span>.
          <span className="jwt-p-payload">{parts[1]}</span>.
          <span className="jwt-p-signature">
            {signaturePart.slice(0, 20)}...
          </span>
        </div>

        <div className="jwt-exploded-columns">
          <div
            className="jwt-exploded-card jwt-card-header"
            style={{ borderColor: "#fbcfe8" }}
          >
            <h5 style={{ color: "#be185d" }}>🔴 Header (標頭)</h5>
            <span className="part-desc">定義授權格式與雜湊類型</span>
            <pre style={{ margin: "0.4rem 0 0" }}>
              {JSON.stringify(headerJson, null, 2)}
            </pre>
          </div>

          <div
            className="jwt-exploded-card jwt-card-payload"
            style={{ borderColor: "#fef3c7" }}
          >
            <h5 style={{ color: "#b45309" }}>🟡 Payload (載荷資訊)</h5>
            <span className="part-desc">解出角色與身份明文</span>
            <pre style={{ margin: "0.4rem 0 0" }}>
              {JSON.stringify(payloadJson, null, 2)}
            </pre>
          </div>

          <div
            className="jwt-exploded-card jwt-card-signature"
            style={{ borderColor: "#d9f99d" }}
          >
            <h5 style={{ color: "#4d7c0f" }}>🟢 Signature (簽章保線)</h5>
            <div
              className="sig-status sig-valid"
              style={{
                background: "#f7fee7",
                borderColor: "#d9f99d",
                color: "#3f6212",
              }}
            >
              <h4>✅ 簽章比對驗算通過</h4>
              <p>
                後端只須用其私有 Secret
                算一次雜湊便知有無遭受竄改，此為經典的「無狀態
                (Stateless)」分散式鑑權！
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="jwt-empty-note">
        🔑 <strong>JWT 視覺解碼器：</strong> 目前前端記憶體或 localStorage
        中尚未持有 JWT。 請點擊上面的「Login」登入以簽發權杖並進行欄位剖析！
      </div>
    );
  }

  const parts = token.split(".");

  let headerJson = {};
  let payloadJson = {};
  let signaturePart = "";
  let isTampered = false;

  try {
    if (parts[0]) {
      headerJson = JSON.parse(
        atob(parts[0].replace(/-/g, "+").replace(/_/g, "/")),
      );
    }
    if (parts[1]) {
      payloadJson = JSON.parse(
        atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
      );
    }
    signaturePart = parts[2] || "";
    if (signaturePart.includes("tampered-signature")) {
      isTampered = true;
    }
  } catch (e) {
    // ignore decoding errors
  }

  return (
    <div className="jwt-decoder-box">
      <h4 className="decoder-title">🎫 JWT 明文明細與金鑰驗證解碼器</h4>
      <p className="decoder-subtitle">
        在 Bearer 或 Access+Refresh 架構中，系統派發的過期 access token
        本尊是一排長字串。其核心包含三個以點 <code>.</code> 分開的區塊：
      </p>

      {/* 壓縮的 JWT 原形 */}
      <div className="jwt-raw-string">
        <span className="jwt-p-header">{parts[0]}</span>.
        <span className="jwt-p-payload">{parts[1]}</span>.
        <span className="jwt-p-signature">{signaturePart.slice(0, 20)}...</span>
        {isTampered && (
          <span className="jwt-tampered-badge">
            ⚠️ 雜湊簽名失效 (Invalid Signature)
          </span>
        )}
      </div>

      {/* 爆破分解 */}
      <div className="jwt-exploded-columns">
        <div className="jwt-exploded-card jwt-card-header">
          <h5>🔴 Header (標頭)</h5>
          <span className="part-desc">明文：定義授權類型與加密演算法</span>
          <pre style={{ margin: "0.4rem 0 0" }}>
            {JSON.stringify(headerJson, null, 2)}
          </pre>
        </div>

        <div className="jwt-exploded-card jwt-card-payload">
          <h5>🟡 Payload (載荷資訊)</h5>
          <span className="part-desc">
            明文：使用者真實資料。請勿塞敏感資訊 (如密碼、信用卡)！
          </span>
          <pre style={{ margin: "0.4rem 0 0" }}>
            {JSON.stringify(payloadJson, null, 2)}
          </pre>
          <div className="payload-field-tags">
            <strong>核心 Claim 解說：</strong>
            <ul>
              <li>
                <code>sub</code> (Subject): 登入者唯一代號
              </li>
              <li>
                <code>role</code>: 決定權限 (User 還是 Admin)
              </li>
              <li>
                <code>exp</code>: 該 Token 會在 30 秒內過期
              </li>
            </ul>
          </div>
        </div>

        <div className="jwt-exploded-card jwt-card-signature">
          <h5>🟢 Signature (不可竄改防線)</h5>
          <span className="part-desc">
            雜湊密碼學：由 Header + Payload 後端 Secret Key 編碼產出。
          </span>
          {isTampered ? (
            <div className="sig-status sig-invalid">
              <h4>❌ 簽章比對驗證失敗！</h4>
              <p>
                前端 JavaScript 已經竄改了
                LocalStorage。雖然明文明細能解出，但後端
                <strong>未持有正確金鑰</strong>無法生成對應雜湊，驗證將回傳
                401！
              </p>
            </div>
          ) : (
            <div className="sig-status sig-valid">
              <h4>✅ 簽署特徵比對通過</h4>
              <p>
                經後端 Secret
                金鑰驗證，此憑證是由本系統發行，且內容未被竄改，為可信的通關票卡！
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function VisualStorageBoard({
  scenarioId,
  localStorageToken,
  memoryAccessToken,
  memoryUser,
  hasSessionCookie,
  hasRefreshCookie,
  hasJwtCookie,
}: {
  scenarioId: string;
  localStorageToken?: string | null;
  memoryAccessToken?: string | null;
  memoryUser: UserProfile | null;
  hasSessionCookie: boolean;
  hasRefreshCookie: boolean;
  hasJwtCookie: boolean;
}) {
  const isCookieGlow = hasSessionCookie || hasRefreshCookie || hasJwtCookie;

  const showCookie =
    scenarioId === "session-cookie" ||
    scenarioId === "jwt-cookie" ||
    scenarioId === "access-refresh";
  const showLocalStorage = scenarioId === "bearer-localstorage";
  const showMemory = scenarioId === "access-refresh";

  return (
    <div className="visual-storage-grid">
      {/* Cookie 罐 */}
      {showCookie && (
        <div
          className={`visual-storage-card storage-cookie ${isCookieGlow ? "glow-cookie" : ""}`}
        >
          <div className="card-header-with-icon">
            <h4>🍪 Browser Cookie Jar (Cookie 罐子)</h4>
            <span className="storage-tech-desc">
              由瀏覽器底層安全代發與上鎖
            </span>
          </div>

          <div className="cookie-jar-visual-container">
            <div className={`glass-jar ${isCookieGlow ? "cookie-jar-on" : ""}`}>
              <div className="jar-lid" />
              <div className="jar-cookies">
                {/* Session Cookie Flow */}
                {scenarioId === "session-cookie" &&
                  (hasSessionCookie ? (
                    <div className="cookie-cookie item-session">
                      <span className="cookie-dot" />
                      <strong>session_id (HttpOnly)</strong>
                      <div className="cookie-meta">
                        <span>HttpOnly: ✅ JS不可讀</span>
                        <span>SameSite: Lax 減緩CSRF</span>
                        <span>Secure: ❌ (Dev環境下關閉)</span>
                      </div>
                    </div>
                  ) : (
                    <span className="jar-empty">Cookie 罐目前空空如也</span>
                  ))}

                {/* Access + Refresh Flow */}
                {scenarioId === "access-refresh" &&
                  (hasRefreshCookie ? (
                    <div className="cookie-cookie item-refresh">
                      <span className="cookie-dot" />
                      <strong>refresh_token (HttpOnly)</strong>
                      <div className="cookie-meta">
                        <span>HttpOnly: ✅ 無法代偷</span>
                        <span>SameSite: Lax 跨站防護</span>
                        <span>作用: 用於靜默更替 Access</span>
                      </div>
                    </div>
                  ) : (
                    <span className="jar-empty">Cookie 罐目前空空如也</span>
                  ))}

                {/* JWT in Cookie Flow */}
                {scenarioId === "jwt-cookie" &&
                  (hasJwtCookie ? (
                    <div
                      className="cookie-cookie item-refresh"
                      style={{
                        background: "#e0f2fe",
                        borderColor: "#bae6fd",
                        color: "#0369a1",
                      }}
                    >
                      <span
                        className="cookie-dot"
                        style={{ background: "#0284c7" }}
                      />
                      <strong>jwt_token (HttpOnly)</strong>
                      <div className="cookie-meta">
                        <span>HttpOnly: ✅ 擋下 XSS</span>
                        <span>格式: Stateless JWT</span>
                        <span>機制: 瀏覽器自動發送</span>
                      </div>
                    </div>
                  ) : (
                    <span className="jar-empty">Cookie 罐目前空空如也</span>
                  ))}
              </div>
              <div className="jar-base" />
            </div>
          </div>

          <div className="storage-js-readability">
            <h5>🦊 前端主體 JS (document.cookie) 能拿到的東西：</h5>
            <div className="js-readable-box">
              {document.cookie ? (
                <code>{document.cookie}</code>
              ) : (
                <span className="js-cant-read">
                  🔒 <strong>(空字串 / 無法觸及)</strong>
                  <p style={{ margin: "0.2rem 0 0", fontSize: "0.8rem" }}>
                    雖然 Server Debug 指出 Cookie
                    確實安全地躺在瀏覽器內，但因為標記為 HttpOnly，JS
                    對其是一無所知的。XSS 完美被隔絕在外！
                  </p>
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* localStorage 安全箱 */}
      {showLocalStorage && (
        <div
          className={`visual-storage-card storage-localstorage ${localStorageToken ? "glow-localstorage" : ""}`}
        >
          <div className="card-header-with-icon">
            <h4>💾 localStorage 暫存保險箱</h4>
            <span className="storage-tech-desc">
              前端 JS 可自由存取、網頁重整、關分頁皆不會丟失
            </span>
          </div>

          <div className="safebox-container">
            {localStorageToken ? (
              <div className="safebox-treasure">
                <span className="treasure-icon">🔓</span>
                <div className="treasure-info">
                  <strong>demo_access_token (明文)</strong>
                  <code className="token-slice">
                    {localStorageToken.slice(0, 32)}...
                  </code>
                </div>
                <div className="safebox-warn-badge">⚠️ 易受 XSS 直接偷走</div>
              </div>
            ) : (
              <div className="safebox-empty">
                <span>🔒 本地保管箱目前為空</span>
              </div>
            )}
          </div>

          <div className="storage-js-readability">
            <h5>
              🦊 前端主體 JS 呼叫 <code>localStorage.getItem(...)</code>：
            </h5>
            <div className="js-readable-box">
              {localStorageToken ? (
                <code style={{ color: "#0a7f2e" }}>
                  讀取成功！傳回值: &quot;{localStorageToken.slice(0, 20)}
                  ...&quot;
                  <p
                    style={{
                      margin: "0.2rem 0 0",
                      fontSize: "0.8rem",
                      color: "#7a1818",
                    }}
                  >
                    🚩 <strong>隱憂：</strong> 網頁如果有任何留言、廣告 XSS
                    執行，他也可以一行程式直接讀走這串 Token！
                  </p>
                </code>
              ) : (
                <span className="js-cant-read">此時無可讀取之 token 明文</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Front-End Private Memory */}
      {showMemory && (
        <div
          className={`visual-storage-card storage-memory ${memoryAccessToken ? "glow-memory" : ""}`}
        >
          <div className="card-header-with-icon">
            <h4>🧠 React 記憶體私有變數 (Private Memory)</h4>
            <span className="storage-tech-desc">
              純網頁 JS 變數，安全等級極高且絕無 XSS 實體抓取漏洞，但網頁 F5
              即銷毀
            </span>
          </div>

          <div className="memory-chip-container">
            <div
              className={`cpu-chip ${memoryAccessToken ? "chip-glowing" : ""}`}
            >
              <div className="chip-label">CPU Memory Block</div>
              {memoryAccessToken ? (
                <div className="chip-data">
                  <strong>Access Token (在記憶體中)</strong>
                  <span className="role-sub">
                    身份: {memoryUser?.email} ({memoryUser?.role})
                  </span>
                </div>
              ) : (
                <div className="chip-data-empty">暫無 Token 資料</div>
              )}
            </div>
          </div>

          <div className="storage-js-readability">
            <h5>🦊 前端主體 JS (變數 scope) 可取值程度：</h5>
            <div className="js-readable-box">
              {memoryAccessToken ? (
                <code>
                  <span style={{ color: "#005f73" }}>✓ 變數作用域可取。</span>
                  可在打 API 前提時直接手動掛載{" "}
                  <code>Authorization Bearer</code> 標頭。
                  <p
                    style={{
                      margin: "0.2rem 0 0",
                      fontSize: "0.8rem",
                      color: "#58513f",
                    }}
                  >
                    💡 <strong>特點：</strong> 就算攻擊者能操控 XSS
                    漏洞，他也難以爬取底層 closure 內部未導出的 runtime 變數。
                  </p>
                </code>
              ) : (
                <span className="js-cant-read">
                  React State 目前沒有儲存 access token 資訊。
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LegacyScenarioDetail() {
  const { scenarioId } = useParams();
  const [useAdmin, setUseAdmin] = useState(false);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [playbackCursor, setPlaybackCursor] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [serverDebug, setServerDebug] = useState<unknown>(null);
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    authMode: "session-cookie",
    status: "logged-out",
  });

  const scenario = useMemo(() => {
    if (!scenarioId) {
      return null;
    }
    return scenarioViews[scenarioId] ?? null;
  }, [scenarioId]);

  useEffect(() => {
    if (!scenarioId) {
      return;
    }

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
    setSelectedEventId(null);
    setPlaybackCursor(0);
    setIsPlaying(false);
    setServerDebug(null);
  }, [scenarioId]);

  const playbackSteps = useMemo(() => [...timeline].reverse(), [timeline]);

  useEffect(() => {
    if (timeline.length === 0) {
      setSelectedEventId(null);
      setPlaybackCursor(0);
      setIsPlaying(false);
      return;
    }

    if (
      !selectedEventId ||
      !timeline.some((event) => event.id === selectedEventId)
    ) {
      setSelectedEventId(timeline[0].id);
    }

    const currentId = playbackSteps[playbackCursor]?.id;
    if (!currentId && playbackSteps.length > 0) {
      setPlaybackCursor(playbackSteps.length - 1);
    }
  }, [timeline, selectedEventId, playbackCursor, playbackSteps]);

  useEffect(() => {
    if (!isPlaying || playbackSteps.length === 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setPlaybackCursor((current) => {
        if (current >= playbackSteps.length - 1) {
          setIsPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 1200);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, playbackSteps]);

  useEffect(() => {
    const current = playbackSteps[playbackCursor];
    if (current) {
      setSelectedEventId(current.id);
    }
  }, [playbackCursor, playbackSteps]);

  const pushTimeline = (event: TimelineEvent) => {
    setTimeline((prev) => [
      { ...event, id: `${Date.now()}_${Math.random()}` },
      ...prev,
    ]);
  };

  const callApi = async (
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
      id: "",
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
  };

  const refreshServerDebug = async () => {
    if (!scenarioId) {
      return;
    }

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
      setServerDebug(result.body);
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
      setServerDebug(result.body);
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
      setServerDebug(result.body);
      return;
    }

    setServerDebug({
      note: "Bearer mode has no cookie-backed server debug endpoint.",
    });
  };

  const login = async () => {
    if (!scenarioId) {
      return;
    }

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
  };

  const callMe = async () => {
    if (!scenarioId) {
      return;
    }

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
      const result = await callApi(
        "Call /me (Bearer)",
        "GET",
        "/api/token/me",
        {
          authToken: token,
          explanation:
            "Frontend manually attaches Authorization header with bearer token.",
        },
      );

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
  };

  const callAdmin = async () => {
    if (!scenarioId) {
      return;
    }

    if (scenarioId === "session-cookie") {
      await callApi("Call /admin (Session)", "GET", "/api/session/admin", {
        withCredentials: true,
        explanation:
          "403 means authenticated but not authorized for admin endpoint.",
      });
      return;
    }

    if (scenarioId === "jwt-cookie") {
      await callApi(
        "Call /admin (JWT Cookie)",
        "GET",
        "/api/jwt-cookie/admin",
        {
          withCredentials: true,
          explanation:
            "Server decodes the jwt_token cookie and inspects the payload claims like role: admin.",
        },
      );
      return;
    }

    if (scenarioId === "bearer-localstorage") {
      await callApi("Call /admin (Bearer)", "GET", "/api/token/admin", {
        authToken: authState.accessToken,
        explanation: "Role is checked on backend after token verification.",
      });
      return;
    }

    await callApi(
      "Call /admin (Access + Refresh)",
      "GET",
      "/api/refresh/admin",
      {
        authToken: authState.accessToken,
        explanation:
          "Admin check demonstrates 401/403 distinction under token-based auth.",
      },
    );
  };

  const refreshToken = async () => {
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
  };

  const retryMeAfterRefresh = async () => {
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
  };

  const expireAccessToken = async () => {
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
  };

  const tamperTokenDemo = async () => {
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
        id: "",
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
      id: "",
      title: "Tamper token demo",
      method: "POST",
      url: "browser://tamper-token",
      status: 200,
      requestHeaders: {},
      responseHeaders: {},
      requestBody: {
        originalTokenPreview,
      },
      responseBody: {
        tamperedTokenPreview,
        nextStep:
          "Call /me or /admin to observe server-side signature verification fail with 401.",
      },
      explanation:
        "Frontend intentionally modified the bearer token. The next protected request should fail because the JWT signature no longer matches.",
    });
  };

  const logout = async () => {
    if (!scenarioId) {
      return;
    }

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
  };

  const resetScenario = async () => {
    await callApi("Reset lab state", "POST", "/api/lab/reset", {
      withCredentials: true,
      explanation:
        "Reset clears all demo auth artifacts so each scenario restarts from a clean lab state.",
    });

    localStorage.removeItem("demo_access_token");

    setTimeline([]);
    setSelectedEventId(null);
    setPlaybackCursor(0);
    setIsPlaying(false);
    setServerDebug(null);
    setAuthState((prev) => ({
      ...prev,
      isAuthenticated: false,
      user: null,
      status: "logged-out",
      accessToken: undefined,
    }));
  };

  const startPlayback = () => {
    if (playbackSteps.length === 0) {
      return;
    }
    setPlaybackCursor(0);
    setSelectedEventId(playbackSteps[0].id);
    setIsPlaying(true);
  };

  const pausePlayback = () => {
    setIsPlaying(false);
  };

  const stepPlayback = (delta: -1 | 1) => {
    if (playbackSteps.length === 0) {
      return;
    }
    setIsPlaying(false);
    setPlaybackCursor((current) => {
      const next = Math.min(
        playbackSteps.length - 1,
        Math.max(0, current + delta),
      );
      setSelectedEventId(playbackSteps[next].id);
      return next;
    });
  };

  const followLatest = () => {
    if (timeline.length === 0) {
      return;
    }
    setIsPlaying(false);
    setSelectedEventId(timeline[0].id);
    setPlaybackCursor(playbackSteps.length - 1);
  };

  const debug = (serverDebug ?? {}) as Record<string, unknown>;
  const hasSessionCookie = Boolean(debug.hasSessionCookie);
  const hasRefreshCookie = Boolean(debug.hasRefreshCookie);
  const latestEvent = timeline[0];
  const activeEvent =
    timeline.find((event) => event.id === selectedEventId) ?? latestEvent;
  const playbackLabel = playbackSteps[playbackCursor]
    ? `${playbackCursor + 1}/${playbackSteps.length}`
    : "0/0";
  const carriesAuthorization = Boolean(
    activeEvent?.requestHeaders.Authorization,
  );
  const flowHighlight =
    activeEvent?.status && activeEvent.status >= 400
      ? "flow-error"
      : activeEvent
        ? "flow-success"
        : "flow-idle";

  const autoCookieExpected =
    scenarioId === "session-cookie" || scenarioId === "access-refresh";

  const networkView = {
    activeRequest: activeEvent
      ? `${activeEvent.method} ${activeEvent.url}`
      : null,
    credentialsBehavior: autoCookieExpected
      ? "Browser may auto-send matching cookies for this flow."
      : "No automatic cookie auth transport expected in this flow.",
    authorizationHeaderAttached: carriesAuthorization,
    httpOnlyCookieLikelySent:
      scenarioId === "session-cookie"
        ? hasSessionCookie
        : scenarioId === "access-refresh"
          ? hasRefreshCookie
          : false,
    teachingPoint:
      "JS cannot read HttpOnly cookies directly, but network requests can still carry them.",
  };

  const serverView = {
    hasSessionCookie,
    hasRefreshCookie,
    debug: serverDebug,
    teachingPoint:
      "Server can read incoming cookies and map them to session/refresh records, even when JS cannot see the cookie value.",
  };

  if (!scenario) {
    return (
      <section className="panel">
        <h2 className="page-title">Scenario not found</h2>
        <p>The requested scenario is not available in this phase.</p>
        <div style={{ height: "1rem" }} />
        <Link to="/scenarios">Back to selector</Link>
      </section>
    );
  }

  const storageSummary =
    scenarioId === "session-cookie"
      ? "Cookie jar stores session_id, while the real login state lives on the server."
      : scenarioId === "bearer-localstorage"
        ? "Browser localStorage holds the token, so frontend code can read and send it."
        : "Access token stays in memory; refresh token lives in an HttpOnly cookie that JS cannot read.";

  const networkSummary = carriesAuthorization
    ? "This request carries an Authorization header added by frontend code."
    : autoCookieExpected
      ? "This flow mainly relies on browser-managed cookie transport."
      : "No auth header or cookie is attached yet.";

  const currentTokenForDecoder =
    scenarioId !== "session-cookie"
      ? authState.accessToken ||
        localStorage.getItem("demo_access_token") ||
        undefined
      : undefined;

  const hasActiveJwtCookie =
    scenarioId === "jwt-cookie" &&
    Boolean((serverDebug as Record<string, unknown> | null)?.hasJwtCookie);
  const hasActiveJwt =
    scenarioId !== "session-cookie" &&
    Boolean(currentTokenForDecoder || hasActiveJwtCookie);

  const teachingHint = (() => {
    if (!timeline.length) {
      if (scenarioId === "session-cookie") {
        return "先點擊 Login，建立伺服器端 session，然後觀察瀏覽器如何自動帶上 cookie。";
      }
      if (scenarioId === "bearer-localstorage") {
        return "先點擊 Login，取得 bearer token，再看它如何被寫入 localStorage 與手動掛到 Authorization header。";
      }
      return "先點擊 Login，觀察 access token 與 refresh cookie 的分工。";
    }

    const latest = timeline[0];
    if (latest.status >= 400) {
      if (latest.url.includes("/admin")) {
        return "這次請求已通過身份驗證，但角色不足，因此伺服器回傳 403。這是「已登入但無權限」的典型例子。";
      }
      if (latest.url.includes("/me")) {
        return "這次 /me 請求沒有成功，請檢查憑證是否缺失、過期，或遭到竄改。";
      }
      if (latest.url.includes("/refresh")) {
        return "刷新流程失敗，通常代表 refresh token 不可用或尚未建立。";
      }
      return "最新請求失敗，請查看回應內容與標頭，理解這次是在哪一層被拒絕。";
    }

    if (latest.title.includes("Login")) {
      if (scenarioId === "session-cookie") {
        return "登入成功後，伺服器建立了 session，並透過 Set-Cookie 把 session_id 交給瀏覽器。";
      }
      if (scenarioId === "bearer-localstorage") {
        return "登入成功後，前端拿到了 access token，接著可以把它放進 localStorage 與 Authorization header。";
      }
      return "登入成功後，前端收到 access token，而 refresh token 會被放進 HttpOnly cookie。";
    }

    if (latest.url.includes("/me")) {
      if (scenarioId === "session-cookie") {
        return "/me 之所以成功，是因為瀏覽器自動把 session_id cookie 附在這次請求上。";
      }
      if (scenarioId === "bearer-localstorage") {
        return "/me 依賴前端手動附上的 Authorization header，這就是 bearer token 的運作方式。";
      }
      return "/me 需要正確的 access token；若 token 過期，伺服器就會回 401。";
    }

    if (latest.title.includes("Logout")) {
      return "登出會把前端可見的憑證清掉，並且讓伺服器端的狀態失效。";
    }

    return "這次操作成功，請對照 request 與 response 的差異，理解這種認證方式的行為。";
  })();

  const milestoneItems = useMemo(() => {
    const titles = timeline.map((event) => event.title.toLowerCase());

    if (scenarioId === "session-cookie") {
      return [
        {
          label: "完成 Login，建立後端 session",
          done: titles.some(
            (title) => title.includes("login") && title.includes("session"),
          ),
        },
        {
          label: "呼叫 /me，驗證 cookie 自動附帶",
          done: titles.some(
            (title) => title.includes("/me") || title.includes("call /me"),
          ),
        },
        {
          label: "嘗試 /admin，觀察 403 的差異",
          done: titles.some((title) => title.includes("/admin")),
        },
        {
          label: "執行 Logout，清掉 session 與 cookie",
          done: titles.some((title) => title.includes("logout")),
        },
      ];
    }

    if (scenarioId === "bearer-localstorage") {
      return [
        {
          label: "完成 Login，拿到 bearer token",
          done: titles.some(
            (title) => title.includes("login") && title.includes("bearer"),
          ),
        },
        {
          label: "呼叫 /me，手動送出 Authorization header",
          done: titles.some(
            (title) => title.includes("/me") || title.includes("call /me"),
          ),
        },
        {
          label: "嘗試 /admin，看到權限分流",
          done: titles.some((title) => title.includes("/admin")),
        },
        {
          label: "模擬 XSS 竄改，觀察 token 失效",
          done: titles.some((title) => title.includes("tamper")),
        },
      ];
    }

    return [
      {
        label: "完成 Login，建立 access 與 refresh token",
        done: titles.some((title) => title.includes("login")),
      },
      {
        label: "呼叫 /me，確認 access token 可用",
        done: titles.some(
          (title) => title.includes("/me") || title.includes("call /me"),
        ),
      },
      {
        label: "模擬 token 過期，確認 401 反應",
        done: titles.some(
          (title) =>
            title.includes("expire") ||
            title.includes("refresh") ||
            title.includes("retry"),
        ),
      },
      {
        label: "透過 refresh flow 延長登入狀態",
        done: titles.some((title) => title.includes("refresh")),
      },
    ];
  }, [scenarioId, timeline]);

  const completedMilestones = milestoneItems.filter((item) => item.done).length;

  const walkthroughSteps = (() => {
    const titles = timeline.map((event) => event.title.toLowerCase());

    if (scenarioId === "bearer-localstorage") {
      return [
        {
          title: "1. 先登入",
          detail: "後端回傳 access token，前端把它寫入 localStorage。",
          done: titles.some(
            (title) => title.includes("login") && title.includes("bearer"),
          ),
        },
        {
          title: "2. 呼叫 /me",
          detail:
            "這一步會把 token 綁到 Authorization header，讓後端驗證身份。",
          done: titles.some(
            (title) => title.includes("/me") || title.includes("call /me"),
          ),
        },
        {
          title: "3. 嘗試 /admin",
          detail: "同樣的 token 會讓你看到 403，理解「已登入但無權限」的差別。",
          done: titles.some((title) => title.includes("/admin")),
        },
        {
          title: "4. 模擬 XSS 改 token",
          detail: "這一步會展示為何把 token 放在 localStorage 會更容易暴露。",
          done: titles.some((title) => title.includes("tamper")),
        },
      ];
    }

    return [
      {
        title: "1. 開始操作",
        detail: "用 Login 觸發這個場景的第一個驗證流程。",
        done: titles.some((title) => title.includes("login")),
      },
      {
        title: "2. 觀察結果",
        detail: "查看 storage、header 與 timeline 的變化。",
        done: timeline.length > 0,
      },
      {
        title: "3. 進一步探索",
        detail: "嘗試其他按鈕，理解這種認證方式的邊界。",
        done: timeline.length > 1,
      },
    ];
  })();

  return (
    <section className="lab-container">
      {/* 頂部導航與實驗簡介 */}
      <article className="panel scenario-intro-card">
        <div className="scenario-intro-header">
          <Link to="/scenarios" className="back-link">
            ⇦ 返回情境選擇
          </Link>
          <div style={{ height: "0.4rem" }} />
          <div className="title-row">
            <h2 className="scenario-title-glowing">{scenario.title} 實驗室</h2>
            <span className="badge badge-difficulty">MVP Core Lab</span>
          </div>
          <p className="scenario-tagline">{scenario.summary}</p>
        </div>

        {/* 新增特色：情境快速觀念卡 */}
        <div className="flow-quick-insight">
          <div className="insight-col">
            <strong>🎯 最佳應用場景：</strong>
            <span>
              {scenarioId === "session-cookie"
                ? "傳統多頁式網頁、同一網域的管理後台、注重開發速度與穩定度的專案。"
                : scenarioId === "bearer-localstorage"
                  ? "簡單前後端分離 Demo、無須極高安全性防禦的測試性客戶端專案。"
                  : "現代安全性要求較高的 Single Page Application (SPA) 機制。"}
            </span>
          </div>
          <div className="insight-col">
            <strong>🍀 主要優勢：</strong>
            <span>
              {scenarioId === "session-cookie"
                ? "瀏覽器處理 Cookie，前端程式碼近乎不需處理憑證。"
                : scenarioId === "bearer-localstorage"
                  ? "無 Session 狀態！API 底層可水平擴展，前端對 Header 控制度極高。"
                  : "結合 Memory 與 HttpOnly 優點，既不怕 XSS 偷、又大幅縮短憑證曝露效期。"}
            </span>
          </div>
          <div className="insight-col">
            <strong>🚩 潛在風險：</strong>
            <span style={{ color: "#9e1f1f", fontWeight: "bold" }}>
              {scenarioId === "session-cookie"
                ? "Cookie 可能會容易受跨站請求偽造 (CSRF) 威脅。"
                : scenarioId === "bearer-localstorage"
                  ? "任何 XSS 漏洞都能藉由 JS 直接取走權杖明文！"
                  : "前端必須實作續期過期攔截與自動 Retry 機制，開發成本較高。"}
            </span>
          </div>
        </div>

        <div className="teaching-hint-card">
          <strong>🧠 這次實驗要注意：</strong>
          <span>{teachingHint}</span>
        </div>

        <div className="learning-progress-card">
          <div className="learning-progress-head">
            <strong>📘 你的學習進度</strong>
            <span>
              {completedMilestones}/{milestoneItems.length} 完成
            </span>
          </div>
          <div className="learning-progress-bar" aria-hidden="true">
            <div
              className="learning-progress-fill"
              style={{
                width: `${(completedMilestones / milestoneItems.length) * 100}%`,
              }}
            />
          </div>
          <ul className="milestone-list">
            {milestoneItems.map((item) => (
              <li
                key={item.label}
                className={`milestone-item ${item.done ? "done" : "pending"}`}
              >
                <span className="milestone-icon">{item.done ? "✓" : "○"}</span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="scenario-walkthrough-card">
          <strong>🧭 建議操作順序</strong>
          <ol className="walkthrough-list">
            {walkthroughSteps.map((step) => (
              <li
                key={step.title}
                className={`walkthrough-step ${step.done ? "done" : "pending"}`}
              >
                <span className="walkthrough-step-title">{step.title}</span>
                <span className="walkthrough-step-detail">{step.detail}</span>
              </li>
            ))}
          </ol>
        </div>
      </article>

      {/* 互動操作控台 - 設計精美的按鈕介面 */}
      <article className="panel control-panel-card">
        <h3 className="section-subtitle">
          🎮 實驗操作沙盒主控台 (Action Controller)
        </h3>
        <p className="section-p">
          請依序點擊下方操作，並觀察下方儲存與通訊的流動變化：
        </p>

        <div className="control-groups-layout">
          <div className="control-group">
            <span className="control-group-label">1. 選擇模擬登入帳號：</span>
            <div className="account-selector-row">
              <button
                type="button"
                className={`btn-toggle-account ${!useAdmin ? "active" : ""}`}
                onClick={() => setUseAdmin(false)}
              >
                👤 一般用戶 (User)
              </button>
              <button
                type="button"
                className={`btn-toggle-account ${useAdmin ? "active" : ""}`}
                onClick={() => setUseAdmin(true)}
              >
                👑 系統管理者 (Admin)
              </button>
            </div>
          </div>

          <div className="control-group flex-1">
            <span className="control-group-label">2. 執行驗證動作：</span>
            <div className="action-button-grid">
              <button
                type="button"
                className="btn btn-action btn-login"
                onClick={() => void login()}
              >
                🔑 進行 Login 登入
              </button>
              <button
                type="button"
                className="btn btn-action btn-me"
                onClick={() => void callMe()}
              >
                📋 呼叫保護 API (/me)
              </button>
              <button
                type="button"
                className="btn btn-action btn-admin"
                onClick={() => void callAdmin()}
              >
                🛡️ 呼叫後台管理 (/admin)
              </button>

              {scenarioId === "bearer-localstorage" && (
                <button
                  type="button"
                  className="btn btn-action btn-tamper"
                  onClick={() => void tamperTokenDemo()}
                >
                  ⚡ 竄改 Token (模擬 XSS 篡改)
                </button>
              )}

              {scenarioId === "access-refresh" && (
                <>
                  <button
                    type="button"
                    className="btn btn-action btn-expire"
                    onClick={() => void expireAccessToken()}
                  >
                    ⏳ 模擬過期 (Expire)
                  </button>
                  <button
                    type="button"
                    className="btn btn-action btn-refresh"
                    onClick={() => void refreshToken()}
                  >
                    🔄 手動刷新 (Refresh)
                  </button>
                  <button
                    type="button"
                    className="btn btn-action btn-retry"
                    onClick={() => void retryMeAfterRefresh()}
                  >
                    🔄 自動續簽並重試 /me
                  </button>
                </>
              )}

              <button
                type="button"
                className="btn btn-action btn-debug"
                onClick={() => void refreshServerDebug()}
              >
                🔬 後端資料複驗 (Debug)
              </button>
              <button
                type="button"
                className="btn btn-action btn-logout"
                onClick={() => void logout()}
              >
                🚪 登出 (Logout)
              </button>
              <button
                type="button"
                className="btn btn-action btn-reset"
                onClick={() => void resetScenario()}
              >
                ↩️ 重置沙盒
              </button>
            </div>
          </div>
        </div>

        <div className="live-status-strip">
          <div className="status-item">
            <span className="dot-pulse" />
            <span className="status-label">當前帳號:</span>
            <strong className="status-value">
              {useAdmin ? "admin@example.com" : "user@example.com"}
            </strong>
          </div>
          <div className="status-item">
            <span className="status-label">登入狀態:</span>
            <span className={`status-pill badge-${authState.status}`}>
              {authState.status.toUpperCase()}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">認證結果:</span>
            <span
              className={`status-pill ${authState.isAuthenticated ? "status-ok" : "status-bad"}`}
            >
              {authState.isAuthenticated
                ? "✓ 已通過授權"
                : "✗ 未登入或授權過期"}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">主權限 (Role):</span>
            <strong
              className="status-value"
              style={{ textTransform: "uppercase" }}
            >
              {authState.user?.role ?? "Guest 訪客"}
            </strong>
          </div>
        </div>
      </article>

      {/* 視覺儲存區檢測板 - 2026重大視覺升級 */}
      <article className="panel visual-storage-panel">
        <div className="section-head-deck">
          <h3>📦 瀏覽器實體儲存區透視 (Interactive Storage Board)</h3>
          <p>
            本情境所採用的儲存媒介透視。請注意「前端 JS
            視角」與後端資料的落差，親身體會 HttpOnly 的保護秘密：
          </p>
        </div>

        <VisualStorageBoard
          scenarioId={scenarioId || ""}
          localStorageToken={
            scenarioId === "bearer-localstorage"
              ? authState.accessToken ||
                localStorage.getItem("demo_access_token")
              : null
          }
          memoryAccessToken={authState.accessToken}
          memoryUser={authState.user}
          hasSessionCookie={hasSessionCookie}
          hasRefreshCookie={hasRefreshCookie}
          hasJwtCookie={Boolean(
            (serverDebug as Record<string, unknown> | null)?.hasJwtCookie,
          )}
        />
      </article>

      {/* JWT 互動解碼視窗 */}
      {hasActiveJwt && (
        <article className="panel jwt-visualizer-panel">
          <JwtVisualizer
            token={currentTokenForDecoder}
            isCookieJwt={scenarioId === "jwt-cookie"}
            jwtCookiePreview={
              (serverDebug as { jwtTokenPreview?: string } | null)
                ?.jwtTokenPreview
            }
          />
        </article>
      )}

      {/* 封包傳遞與 Scene Map 動畫模擬區 */}
      {timeline.length > 0 && (
        <article
          className={`panel lab-card visual-row ${flowHighlight} scene-map-outer`}
        >
          <div className="section-head-deck">
            <h3>📡 網路通訊與封包動態流程 (Live API Packet Flow)</h3>
            <p>
              當你操作時，可以在此看見實體封包 (Request)
              發送時所攜帶的驗證特徵與流向：
            </p>
          </div>

          <div className="scene-map">
            <SceneActor
              title="1. 瀏覽器與 JS 狀態"
              subtitle="操作發起點與憑證生命週期"
              step={1}
              tone="browser"
            >
              <BrowserSvg />
              <div className="scene-note-list">
                <span className="badge-chip">
                  JS 角色: {authState.user?.role ?? "訪客 (Guest)"}
                </span>
                <span className="badge-chip">
                  {scenarioId === "session-cookie"
                    ? "準備依靠自動 cookie 通訊"
                    : "準備載入權杖發送標頭"}
                </span>
              </div>
            </SceneActor>

            <div className="scene-arrow" aria-hidden="true">
              <span>封包發送</span>
            </div>

            <SceneActor
              title="2. 網路傳遞 (Request)"
              subtitle="Headers / Credentials 承載"
              step={2}
              tone="network"
            >
              <NetworkSvg />
              <div className="scene-note-list">
                <span
                  className={`badge-chip ${carriesAuthorization ? "badge-chip-glowing" : ""}`}
                >
                  Authorization:{" "}
                  {carriesAuthorization ? "🔑 Bearer 掛載中" : "❌ 未掛載"}
                </span>
                <span className="badge-chip-desc">{networkSummary}</span>
              </div>
            </SceneActor>

            <div className="scene-arrow" aria-hidden="true">
              <span>簽章驗算</span>
            </div>

            <SceneActor
              title="3. 後端閘道口"
              subtitle="比對金鑰 signature 或對照 Session"
              step={3}
              tone="backend"
            >
              <BackendSvg />
              <div className="scene-note-list">
                <span className="badge-chip">
                  前次對接狀態: {activeEvent?.status ?? "無 API 呼叫"}
                </span>
                <span className="badge-chip">
                  {scenarioId === "session-cookie"
                    ? "正在比對伺服端對照表"
                    : "使用金鑰驗算 JWT 雜湊"}
                </span>
              </div>
            </SceneActor>

            <div className="scene-arrow" aria-hidden="true">
              <span>通關回應</span>
            </div>

            <SceneActor
              title="4. 終端儲存異動"
              subtitle="依指導或 JS 指令上鎖本機"
              step={4}
              tone="storage"
            >
              <StorageSvg />
              <div className="scene-note-list">
                <span
                  className="badge-chip-desc"
                  style={{ fontSize: "0.8rem", lineHeight: "1.25" }}
                >
                  {storageSummary}
                </span>
              </div>
            </SceneActor>
          </div>

          {/* 實體移動微動畫 (Vite Packet Lane) */}
          <div className="glowing-flow-lane">
            <div className="lane-header">封包動態傳輸軌道：</div>
            <div className="flow-lane-body">
              <div className={`packet-animation-container ${flowHighlight}`}>
                <div className="api-packet">
                  📦{" "}
                  {activeEvent
                    ? `${activeEvent.method} ${activeEvent.url}`
                    : "等待發送 Request 中..."}
                </div>
              </div>
            </div>
          </div>
        </article>
      )}

      {/* 互動式 API 日誌與故事回放機 */}
      {timeline.length > 0 && (
        <article className="panel timeline-panel-card">
          <div className="timeline-panel-head">
            <div>
              <h3>
                📜 互動式 API 封包日誌與故事回放 (Educational Packet Timeline)
              </h3>
              <p>
                每次點擊都會觸發真實與後端的通訊。點擊任一回合 (Round)
                封包，可在右方解構 Headers 的玄機：
              </p>
            </div>

            <div className="timeline-controls-deck">
              <span className="playback-label">🎬 過程回放：</span>
              <div className="playback-btn-group">
                <button
                  type="button"
                  className="btn-playback"
                  onClick={startPlayback}
                >
                  ▶ 播放
                </button>
                <button
                  type="button"
                  className="btn-playback"
                  onClick={pausePlayback}
                >
                  ⏸ 暫停
                </button>
                <button
                  type="button"
                  className="btn-playback"
                  onClick={() => stepPlayback(-1)}
                >
                  上一步
                </button>
                <button
                  type="button"
                  className="btn-playback"
                  onClick={() => stepPlayback(1)}
                >
                  下一步
                </button>
                <button
                  type="button"
                  className="btn-playback highlight-latest"
                  onClick={followLatest}
                >
                  追蹤最新
                </button>
              </div>
              <div className="playback-status-badges">
                <span className="badge-play-step">進度: {playbackLabel}</span>
                <span className="badge-play-state">
                  {isPlaying ? "播放中 (Playing)" : "手動選取 (Paused)"}
                </span>
              </div>
            </div>
          </div>

          <div style={{ height: "1rem" }} />

          {timeline.length === 0 ? (
            <div className="timeline-empty-box">
              <p>
                目前尚無通訊日誌。請試著點選操作區的 「Login
                (登入)」開始你的第一次通訊實驗！
              </p>
            </div>
          ) : (
            <div className="timeline-split-details-layout">
              {/* 左側：時間軸清單 */}
              <div className="timeline-rounds-list">
                {timeline.map((event, index) => {
                  const isActive = event.id === selectedEventId;
                  const isError = event.status >= 400;
                  const isSetCookie =
                    event.responseHeaders["set-cookie"] &&
                    !event.responseHeaders["set-cookie"].includes(
                      "not readable",
                    );

                  return (
                    <div
                      key={event.id}
                      className={`timeline-round-pill ${isActive ? "active" : ""} ${isError ? "has-error" : "has-ok"}`}
                      onClick={() => {
                        setSelectedEventId(event.id);
                        setIsPlaying(false);
                      }}
                    >
                      <div className="round-main-meta">
                        <span className="round-badge">
                          回合 {timeline.length - index}
                        </span>
                        <strong className="round-title">{event.title}</strong>
                      </div>
                      <div className="round-sub-meta">
                        <code>
                          {event.method} {event.url.replace("/api", "")}
                        </code>
                        <span
                          className={`status-bubble ${isError ? "status-bubble-bad" : "status-bubble-ok"}`}
                        >
                          {event.status}
                        </span>
                      </div>
                      {isSetCookie && (
                        <span className="timeline-pill-cookie-alert">
                          🍪 Set-Cookie Issued
                        </span>
                      )}
                      {event.requestHeaders.Authorization && (
                        <span className="timeline-pill-header-alert">
                          🔑 Bearer Auth Header
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 右側：被點取封包的深層結構分析 */}
              {activeEvent && (
                <div className="timeline-depth-analyzer-card">
                  <div className="analyzer-info-header">
                    <h4>🔍 封包解碼與標頭直擊：{activeEvent.title}</h4>
                    <p className="analyzer-explanation-bubble">
                      💡 <strong>核心教學精奧：</strong>{" "}
                      {activeEvent.explanation}
                    </p>
                  </div>

                  <div className="payload-comparative-view">
                    <div className="column-req">
                      <h5>⬆️ Client Request (請求封包)</h5>
                      <div className="raw-header-box">
                        <strong>Request URL & Method:</strong>
                        <code>
                          {activeEvent.method} {activeEvent.url}
                        </code>
                      </div>

                      <div className="raw-header-box">
                        <strong>Request Headers (附隨標頭):</strong>
                        <pre className="code-pre">
                          {pretty(activeEvent.requestHeaders)}
                        </pre>
                        {carriesAuthorization && (
                          <div className="header-pro-tip pro-tip-bearer">
                            🛡️ 前端 JS 手動在標頭中掛載了 JWT 通行證！
                          </div>
                        )}
                      </div>

                      <div className="raw-header-box">
                        <strong>Request Body (傳輸內文):</strong>
                        <pre className="code-pre">
                          {activeEvent.requestBody
                            ? pretty(activeEvent.requestBody)
                            : "(無內文 Empty)"}
                        </pre>
                      </div>
                    </div>

                    <div className="column-res">
                      <h5>⬇️ Server Response (響應封包)</h5>
                      <div className="raw-header-box">
                        <strong>Status Code (狀態碼):</strong>
                        <span
                          className={`status-block-large ${activeEvent.status >= 400 ? "res-bad" : "res-ok"}`}
                        >
                          {activeEvent.status}{" "}
                          {activeEvent.status === 200
                            ? "OK"
                            : activeEvent.status === 401
                              ? "Unauthorized (憑證過期/缺失)"
                              : activeEvent.status === 403
                                ? "Forbidden (角色權限不足)"
                                : ""}
                        </span>
                      </div>

                      <div className="raw-header-box">
                        <strong>Response Headers (伺服器回應標頭):</strong>
                        <pre className="code-pre">
                          {pretty(activeEvent.responseHeaders)}
                        </pre>
                        {activeEvent.responseHeaders["set-cookie"] && (
                          <div className="header-pro-tip pro-tip-cookie">
                            🍪 伺服器正在下達 <strong>Set-Cookie</strong> 指令！
                            瀏覽器會自動將其鎖入實體 Cookie 罐。
                          </div>
                        )}
                      </div>

                      <div className="raw-header-box">
                        <strong>Response Body (回應內文):</strong>
                        <pre className="code-pre">
                          {pretty(activeEvent.responseBody)}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </article>
      )}

      {/* 隱性 Cookie 架構教學大補帖 */}
      {timeline.length > 0 && (
        <article className="panel cookies-server-direct-panel">
          <h3 className="section-subtitle">
            🔬 終極教學常識：看不見 HttpOnly，不代表被登出！
          </h3>
          <p className="section-p">
            請仔細比對以下兩個不同宇宙（瀏覽器前端與後端安全記憶體）的面貌分歧：
          </p>

          <div className="cosmos-dual-view">
            <div className="cosmos-col universe-client">
              <h4>🌌 前端 JS 宇宙 (Client Universe)</h4>
              <p className="text-small">
                前端 JavaScript
                程式碼僅能看見、控制以下的資料。這也是一般駭客藉由惡意腳本能染指的最大邊界：
              </p>
              <pre style={{ margin: "0.5rem 0" }}>
                {pretty({
                  documentCookie:
                    document.cookie || "(空白 - JS無從接觸 HttpOnly)",
                  localStorage: snapshotStorage(localStorage),
                  sessionStorage: snapshotStorage(sessionStorage),
                  reactMemoryAccessToken:
                    authState.accessToken || "(空 - 除非剛登入)",
                })}
              </pre>
            </div>

            <div className="cosmos-col universe-server">
              <h4>🌌 後端及網路守護神宇宙 (Server & Network Realm)</h4>
              <p className="text-small">
                雖然 JS
                喊看不了，但在此宇宙中（HTTP通訊底層與後端記憶體伺服），我們能確認資訊
                is 安穩存在的：
              </p>
              <pre style={{ margin: "0.5rem 0" }}>
                {pretty({
                  browserInjectedCookieHeadersOnTransmission: networkView,
                  backendDatabaseRecordsAndActiveSessionMapping: serverView,
                })}
              </pre>
            </div>
          </div>
        </article>
      )}

      {/* 情境對端 Endpoint 特徵清單 */}
      {timeline.length > 0 && (
        <article className="panel scenario-endpoints-panel">
          <h3 className="section-subtitle">
            🌐 本實驗流程對接的真後端 API 清單
          </h3>
          <p className="section-p">
            本情境下所有動態操作實體，後端均有對應路由在運行：
          </p>
          <ul className="endpoints-bullets">
            {scenario.endpoints.map((endpoint) => (
              <li key={endpoint}>
                <code>{endpoint}</code>
              </li>
            ))}
          </ul>
        </article>
      )}
    </section>
  );
}
