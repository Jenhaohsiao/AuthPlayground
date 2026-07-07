import type { ReactNode } from "react";
import {
  Callout,
  CookieJar,
  MiniRequestResponse,
  ServerSessionStore,
} from "./panels";
import type { AuthLab, TimelineEvent } from "./useAuthLab";

export type LabStep = {
  id: string;
  badge: string;
  title: string;
  goal: ReactNode;
  actionLabel: string;
  showAccountSelector?: boolean;
  run: (lab: AuthLab) => Promise<void> | void;
  isDone: (lab: AuthLab) => boolean;
  observe: (lab: AuthLab) => ReactNode;
  successNote: (lab: AuthLab) => ReactNode;
};

export type ScenarioWizard = {
  id: string;
  title: string;
  tagline: string;
  bestFor: string;
  strength: string;
  risk: string;
  /** Persistent state view shown in every step so learners can watch it evolve. */
  stateView?: (lab: AuthLab) => ReactNode;
  steps: LabStep[];
  outro: ReactNode;
};

const latest = (
  lab: AuthLab,
  pred: (e: TimelineEvent) => boolean,
): TimelineEvent | undefined => lab.timeline.find(pred);

const sessionCookie: ScenarioWizard = {
  id: "session-cookie",
  title: "Session Cookie",
  tagline: "後端建立 session，瀏覽器之後會自動帶上 session_id cookie。",
  bestFor: "傳統多頁式網站、同網域的管理後台",
  strength: "瀏覽器自動處理 cookie，前端幾乎不用碰憑證",
  risk: "Cookie 容易受到跨站請求偽造（CSRF）",
  stateView: (lab) => (
    <>
      <CookieJar
        present={lab.hasSessionCookie}
        cookieLabel="session_id (HttpOnly)"
        meta={["HttpOnly：JS 讀不到", "SameSite：Lax"]}
      />
      <ServerSessionStore
        present={lab.hasSessionCookie}
        user={lab.authState.user}
      />
    </>
  ),
  steps: [
    {
      id: "login",
      badge: "第 1 步",
      title: "登入，讓後端建立 session",
      goal: (
        <>
          選一個身分後按登入。後端會建立一筆 session，並用{" "}
          <code>Set-Cookie</code> 把一組 <code>session_id</code>{" "}
          交給瀏覽器保管。
        </>
      ),
      actionLabel: "🔑 登入",
      showAccountSelector: true,
      run: (lab) => lab.actions.login(),
      isDone: (lab) =>
        lab.timeline.some((e) => e.title.includes("Login") && e.status === 200),
      observe: (lab) => {
        const loginEvent = latest(lab, (e) => e.title.includes("Login"));
        if (!loginEvent) {
          return (
            <Callout tone="info" icon="👆">
              按左邊的「登入」，右上角的 cookie 罐與後端對照表就會即時填入資料。
            </Callout>
          );
        }
        return <MiniRequestResponse event={loginEvent} />;
      },
      successNote: (lab) => (
        <>
          成功！<strong>session_id</strong> 進了 cookie 罐，但真正的身分（
          {lab.authState.user?.email ?? "使用者"}）是存在右邊的
          <strong>後端對照表</strong> —— 前端只拿到一組看不懂的 id。
        </>
      ),
    },
    {
      id: "me",
      badge: "第 2 步",
      title: "呼叫 /me，看 cookie 自動附帶",
      goal: (
        <>
          按下呼叫 <code>/me</code>
          。前端不加任何憑證，瀏覽器卻會自動帶上剛剛那顆
          cookie，後端就認得你是誰。
        </>
      ),
      actionLabel: "📋 呼叫 /me",
      run: (lab) => lab.actions.callMe(),
      isDone: (lab) => lab.timeline.some((e) => e.url.includes("/session/me")),
      observe: (lab) => {
        const meEvent = latest(lab, (e) => e.url.includes("/session/me"));
        if (!meEvent) {
          return (
            <Callout tone="info" icon="👆">
              cookie 罐裡的 session_id 還在。按「呼叫
              /me」，看它如何被自動送出。
            </Callout>
          );
        }
        return (
          <div className="wz-observe-stack">
            <MiniRequestResponse event={meEvent} />
            <Callout tone="good" icon="🔎">
              請求沒加任何標頭卻拿到 <strong>200</strong> ——
              瀏覽器自動幫你帶上了上面那顆 cookie。
            </Callout>
          </div>
        );
      },
      successNote: () => (
        <>沒手動附任何憑證就成功了 —— 這正是 session cookie 最省事的地方。</>
      ),
    },
    {
      id: "admin",
      badge: "第 3 步",
      title: "呼叫 /admin，看「已登入」不等於「有權限」",
      goal: (
        <>
          同一顆 cookie 去敲後台 <code>/admin</code>。一般用戶會被擋下（403），
          管理者才放行（200）。
        </>
      ),
      actionLabel: "🛡️ 呼叫 /admin",
      run: (lab) => lab.actions.callAdmin(),
      isDone: (lab) =>
        lab.timeline.some((e) => e.url.includes("/session/admin")),
      observe: (lab) => {
        const adminEvent = latest(lab, (e) => e.url.includes("/session/admin"));
        if (!adminEvent) {
          return (
            <Callout tone="info" icon="👆">
              同一顆 cookie 還在罐子裡。按「呼叫 /admin」，看後端如何檢查角色。
            </Callout>
          );
        }
        const is403 = adminEvent.status === 403;
        return (
          <div className="wz-observe-stack">
            <MiniRequestResponse event={adminEvent} />
            <Callout tone={is403 ? "warn" : "good"} icon={is403 ? "🚫" : "✅"}>
              {is403 ? (
                <>
                  <strong>403</strong>
                  ：你登入了，但角色是一般用戶，後端不讓你進後台。
                  （跟「沒登入」的 401 不一樣。）
                </>
              ) : (
                <>
                  <strong>200</strong>
                  ：你是管理者，通過角色檢查。換一般用戶再試就會看到 403。
                </>
              )}
            </Callout>
          </div>
        );
      },
      successNote: () => (
        <>
          記住這條線：<strong>401 = 我不知道你是誰</strong>；
          <strong>403 = 我知道你是誰，但你不能做這件事</strong>。
        </>
      ),
    },
    {
      id: "logout",
      badge: "第 4 步",
      title: "登出，看 cookie 與 session 一起消失",
      goal: (
        <>
          按登出。後端刪掉 session，瀏覽器清掉 cookie —— 看看兩邊是不是都空了。
        </>
      ),
      actionLabel: "🚪 登出",
      run: (lab) => lab.actions.logout(),
      isDone: (lab) => lab.timeline.some((e) => e.title.includes("Logout")),
      observe: (lab) => {
        const logoutEvent = latest(lab, (e) => e.title.includes("Logout"));
        if (!logoutEvent) {
          return (
            <Callout tone="info" icon="👆">
              cookie 與後端 session 目前都還在。按「登出」，看它們同時被清掉。
            </Callout>
          );
        }
        return (
          <div className="wz-observe-stack">
            <MiniRequestResponse event={logoutEvent} />
            <Callout tone="info" icon="🧹">
              上面兩格都空了。乾淨登出的重點：不只清前端 cookie，後端那筆
              session 也要一起失效。
            </Callout>
          </div>
        );
      },
      successNote: () => (
        <>登出完成！cookie 和後端 session 都被清掉，回到最初的訪客狀態。</>
      ),
    },
  ],
  outro: (
    <>
      你已經跑完 Session Cookie 的完整生命週期：
      <strong>建立 → 自動附帶 → 權限檢查 → 清除</strong>。 核心觀念是：
      <em>真正的登入狀態存在後端，瀏覽器只幫你保管並自動遞送一組 id。</em>
    </>
  ),
};

export const scenarioWizards: Record<string, ScenarioWizard> = {
  "session-cookie": sessionCookie,
};

export const hasWizard = (scenarioId: string): boolean =>
  scenarioId in scenarioWizards;
