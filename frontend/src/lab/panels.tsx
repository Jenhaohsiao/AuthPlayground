import type { ReactNode } from "react";
import type { TimelineEvent, UserProfile } from "./useAuthLab";

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

export function Callout({
  tone = "info",
  icon,
  children,
}: {
  tone?: "info" | "good" | "warn" | "bad";
  icon?: string;
  children: ReactNode;
}) {
  return (
    <div className={`wz-callout wz-callout-${tone}`}>
      {icon && <span className="wz-callout-icon">{icon}</span>}
      <div className="wz-callout-body">{children}</div>
    </div>
  );
}

export function CookieJar({
  present,
  cookieLabel,
  meta,
  color = "#c2792b",
}: {
  present: boolean;
  cookieLabel: string;
  meta: string[];
  color?: string;
}) {
  return (
    <div className="wz-panel">
      <div className="wz-panel-head">
        <span className="wz-panel-title">🍪 瀏覽器 Cookie 罐</span>
        <span className="wz-panel-sub">HttpOnly：瀏覽器保管，JS 讀不到</span>
      </div>

      <div className={`wz-jar ${present ? "wz-jar-on" : ""}`}>
        <div className="wz-jar-lid" />
        <div className="wz-jar-body">
          {present ? (
            <div
              className="wz-cookie-chip wz-pop"
              style={{ borderColor: color }}
            >
              <span className="wz-cookie-dot" style={{ background: color }} />
              <strong>{cookieLabel}</strong>
              <div className="wz-cookie-meta">
                {meta.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            </div>
          ) : (
            <span className="wz-jar-empty">目前空空如也</span>
          )}
        </div>
      </div>

      <div className="wz-js-view">
        <span className="wz-js-view-label">
          🦊 前端 JS <code>document.cookie</code> 讀到：
        </span>
        <div className="wz-js-view-box">
          {document.cookie ? (
            <code>{document.cookie}</code>
          ) : (
            <span className="wz-js-cant">
              🔒 (空字串 / 讀不到)
              {present && <em> — 標了 HttpOnly，JS 碰不到，XSS 也偷不走。</em>}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ServerSessionStore({
  present,
  user,
}: {
  present: boolean;
  user: UserProfile | null;
}) {
  return (
    <div className="wz-panel">
      <div className="wz-panel-head">
        <span className="wz-panel-title">🗄️ 後端 Session 對照表</span>
        <span className="wz-panel-sub">
          登入狀態的真正存放處，前端只拿到 id
        </span>
      </div>
      <div className="wz-store">
        <div className="wz-store-row wz-store-head">
          <span>session_id</span>
          <span>→</span>
          <span>使用者</span>
        </div>
        {present ? (
          <div className="wz-store-row wz-pop">
            <span className="wz-mono">sess_••••••</span>
            <span>→</span>
            <span>{user ? `${user.email} (${user.role})` : "user_001"}</span>
          </div>
        ) : (
          <div className="wz-store-row wz-store-empty">
            <span>（沒有任何 session 紀錄）</span>
          </div>
        )}
      </div>
    </div>
  );
}

const statusText = (status: number): string => {
  if (status === 200) return "OK";
  if (status === 401) return "Unauthorized（未登入 / 憑證過期）";
  if (status === 403) return "Forbidden（已登入但權限不足）";
  if (status >= 400) return "Error";
  return "";
};

export function MiniRequestResponse({ event }: { event: TimelineEvent }) {
  const isError = event.status >= 400;
  const setCookie = event.responseHeaders["set-cookie"];
  const hasRealSetCookie =
    Boolean(setCookie) && !setCookie.includes("not readable");
  const hasAuthHeader = Boolean(event.requestHeaders.Authorization);

  return (
    <div className="wz-panel">
      <div className="wz-panel-head">
        <span className="wz-panel-title">📡 這次的請求 / 回應</span>
        <span className="wz-panel-sub">{event.title}</span>
      </div>

      <div className="wz-rr">
        <div className="wz-rr-col">
          <span className="wz-rr-tag wz-rr-tag-req">⬆️ 請求</span>
          <code className="wz-rr-line">
            {event.method} {event.url.replace("/api", "")}
          </code>
          {hasAuthHeader ? (
            <span className="wz-badge wz-badge-key">
              🔑 帶了 Authorization 標頭
            </span>
          ) : (
            <span className="wz-badge wz-badge-mute">（沒加標頭）</span>
          )}
        </div>

        <div className="wz-rr-arrow">→</div>

        <div className="wz-rr-col">
          <span className="wz-rr-tag wz-rr-tag-res">⬇️ 回應</span>
          <span
            className={`wz-status ${isError ? "wz-status-bad" : "wz-status-ok"}`}
          >
            {event.status} {statusText(event.status)}
          </span>
          {hasRealSetCookie && (
            <span className="wz-badge wz-badge-cookie">🍪 回了 Set-Cookie</span>
          )}
        </div>
      </div>

      {event.responseBody != null && (
        <details className="wz-raw">
          <summary>看原始回應內容</summary>
          <pre>{pretty(event.responseBody)}</pre>
        </details>
      )}
    </div>
  );
}
