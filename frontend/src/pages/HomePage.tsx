import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type Health = {
  ok: boolean;
  app: string;
  time: string;
};

type ConceptNode = {
  id: string;
  title: string;
  category: "frontend" | "network" | "backend" | "concept";
  desc: string;
  detail: string;
};

const CONCEPT_NODES: ConceptNode[] = [
  {
    id: "cookie-jar",
    title: "🍪 Cookie Jar (Cookie 罐)",
    category: "frontend",
    desc: "瀏覽器中專門存 Cookie 的地方。",
    detail:
      "它的特色在於：當瀏覽器向特定的伺服器發送 Request 時，瀏覽器會「自動」在 Request Header 裡附上對應的 Cookie。前端 JavaScript 的讀取權限取決於 HttpOnly 旗標。",
  },
  {
    id: "localstorage",
    title: "💾 localStorage",
    category: "frontend",
    desc: "瀏覽器提供的永久本機儲存空間。",
    detail:
      "除非手動清除，否則資料會一直留著。前端 JavaScript 可以自由讀取與寫入，因此常用來存臨時 Bearer Token，但也代表容易受到跨站腳本攻擊 (XSS) 竊取記號。",
  },
  {
    id: "memory-state",
    title: "🧠 記憶體變數 (JS Memory)",
    category: "frontend",
    desc: "網頁執行期間存在 JavaScript 變數裡的暫存。",
    detail:
      "安全性最高（JS 隔離下難以被惡意腳本直接爬取），但缺點是網頁重新整理 (F5) 或是關閉分頁後記憶體變數就會消失。在 Access + Refresh Flow 中，常用來暫存 Access Token。",
  },
  {
    id: "set-cookie",
    title: "✉️ Set-Cookie Header",
    category: "network",
    desc: "伺服器用來指示瀏覽器儲存 Cookie 的響應標頭。",
    detail:
      '當 Response Header 包含 "Set-Cookie" 且包含 HttpOnly，瀏覽器便會悄悄將資料鎖入 Cookie 罐中。前端 JavaScript (如 document.cookie) 將無法讀到該 Cookie，以此阻斷 XSS 攻擊。',
  },
  {
    id: "auth-header",
    title: "🔑 Authorization Bearer header",
    category: "network",
    desc: "前端在 Header 手動加入萬用通行證。",
    detail:
      '當我們儲存 Token 在 localStorage 或 Memory 時，必須由前端程式（例如 fetch、axios）手動加入 header: { Authorization: "Bearer <token>" }。瀏覽器「不會」為你自動發送。',
  },
  {
    id: "session-store",
    title: "🗄️ Session Store (伺服器 Session 表)",
    category: "backend",
    desc: "後端用來記錄「誰已登入」的對照表。",
    detail:
      '後端記憶體或資料庫會存一桌對照表，記錄 "session_abc123" 是屬於 User "user_001"。用戶端只拿到隨機 UUID 記號，這就是 Session Auth 核心「狀態留在後端」的概念。',
  },
  {
    id: "jwt-payload",
    title: "🎫 JWT (JSON Web Token)",
    category: "concept",
    desc: "一種「無狀態」自包含的權杖格式。",
    detail:
      "JWT 分為 Header (署名算法), Payload (使用者資訊如 id、role) 以及 Signature (不可竄改的電子簽名)。後端一收到 JWT 只要透過 Secret Key 驗算雜湊簽名，就能判定這個 Token 是否有效，而「不需」查閱資料庫或 Session。",
  },
  {
    id: "refresh-token",
    title: "🔄 Refresh Token (刷新權權杖)",
    category: "concept",
    desc: "專門用來「續命」長效憑證。",
    detail:
      "用來補救 Access Token 短壽命的設計。當 Access Token 過期 (401 錯誤) 時，前端會秘密調用 /refresh，並自動發送寫在 HttpOnly Cookie 的 Refresh Token 來領取下一張新的 Access Token。這樣既有 Token 隔離的安全，又能免去用戶頻繁重新登入的痛苦！",
  },
];

export function HomePage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string>("");
  const [activeNodeId, setActiveNodeId] = useState<string>("cookie-jar");

  useEffect(() => {
    const loadHealth = async () => {
      try {
        const response = await fetch("/api/health");
        if (!response.ok) {
          throw new Error(`health check failed with ${response.status}`);
        }

        const payload = (await response.json()) as Health;
        setHealth(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : "unknown error");
      }
    };

    void loadHealth();
  }, []);

  const selectedNode =
    CONCEPT_NODES.find((node) => node.id === activeNodeId) || CONCEPT_NODES[0];

  return (
    <section className="home-container">
      {/* 頂部引導 */}
      <header className="home-hero">
        <h2 className="hero-badge">
          🎓 Authentication & Authorization Sandbox
        </h2>
        <h1 className="hero-title">Auth 觀念實驗室</h1>
        <p className="hero-subtitle">
          網頁登入是怎麼一回事？Cookie 是怎麼傳遞的？Token 又該存在哪裡？
          這裡不講複雜的理論，用程式與瀏覽器最真實的視覺化對抗，帶你秒懂三大主流登入架構！
        </p>
        <div style={{ height: "1.5rem" }} />
        <div className="home-cta-row">
          <Link to="/scenarios" className="btn btn-primary">
            🚀 選擇情境開始進行模擬實驗
          </Link>
          <Link to="/compare" className="btn btn-secondary">
            📊 三大架構功能優缺點對照表
          </Link>
        </div>
      </header>

      {/* 視覺化互動架構圖 */}
      <article className="panel concept-lab-panel">
        <div className="concept-lab-header">
          <h3>🔍 探索驗證世界中的角色 (Interactive Concept Map)</h3>
          <p>
            點擊下方架構圖中的任意元件，立即解讀它在驗證流程的角色、行為與安全考量！
          </p>
        </div>

        <div className="discovery-interactive-arena">
          {/* 架構圖本體 */}
          <div className="map-canvas">
            {/* 瀏覽器區 */}
            <div className="map-zone zone-frontend">
              <span className="zone-label">🌐 Browser (前端瀏覽器)</span>
              <div className="node-group-horizontal">
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "cookie-jar" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("cookie-jar")}
                >
                  🍪 Cookie 罐
                </button>
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "localstorage" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("localstorage")}
                >
                  💾 Storage
                </button>
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "memory-state" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("memory-state")}
                >
                  🧠 Memory 變數
                </button>
              </div>
            </div>

            {/* 網路傳輸橋樑 */}
            <div className="map-zone zone-network">
              <span className="zone-label">📡 HTTP Network (網路傳輸橋樑)</span>
              <div className="node-group-vertical">
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "set-cookie" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("set-cookie")}
                >
                  ✉️ Set-Cookie Header
                </button>
                <div className="map-network-arrows">
                  ⬇️ Request / ⬆️ Response
                </div>
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "auth-header" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("auth-header")}
                >
                  🔑 Authorization Header
                </button>
              </div>
            </div>

            {/* 伺服器具區 */}
            <div className="map-zone zone-backend">
              <span className="zone-label">🖥️ Backend Server (後端伺服器)</span>
              <div className="node-group-horizontal">
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "session-store" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("session-store")}
                >
                  🗄️ Session 表
                </button>
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "jwt-payload" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("jwt-payload")}
                >
                  🎫 JWT 驗證器
                </button>
                <button
                  type="button"
                  className={`node-bubble ${activeNodeId === "refresh-token" ? "node-active" : ""}`}
                  onClick={() => setActiveNodeId("refresh-token")}
                >
                  🔄 Refresh Store
                </button>
              </div>
            </div>
          </div>

          {/* 教學說明板 */}
          <div className="teaching-chalkboard">
            <span className={`node-badge badge-${selectedNode.category}`}>
              {selectedNode.category.toUpperCase()} ELEMENT
            </span>
            <h4 className="chalkboard-title">{selectedNode.title}</h4>
            <p className="chalkboard-desc">{selectedNode.desc}</p>
            <div className="chalkboard-line" />
            <p className="chalkboard-detail">{selectedNode.detail}</p>
            {selectedNode.id === "cookie-jar" && (
              <div className="chalkboard-pro-tip">
                💡 <strong>為什麼 session_id 常存在這？</strong>{" "}
                因為瀏覽器幫用戶自動發送 Cookie 的功能無須寫 code
                控制，極度適合網頁端，但要注意 CSRF 跨站攻擊。
              </div>
            )}
            {selectedNode.id === "localstorage" && (
              <div className="chalkboard-pro-tip">
                💡 <strong>XSS 警報：</strong> 如果網站遭遇惡意廣告、留言注入
                XSS 腳本，攻擊者只要寫 `localStorage.getItem(&apos;token&apos;)`
                就能一鍵偷取，因此放敏感 token 非常危險。
              </div>
            )}
            {selectedNode.id === "memory-state" && (
              <div className="chalkboard-pro-tip">
                💡 <strong>現代解方：</strong> 把 Access Token 只存在 React
                記憶體，這樣 XSS 沒辦法簡單拿到， 再配上寫有 HttpOnly Cookie
                罐底層的 Refresh
                Token，重新整理時偷偷換新存入記憶體，安全性大增！
              </div>
            )}
            {selectedNode.id === "set-cookie" && (
              <div className="chalkboard-pro-tip">
                💡 <strong>HttpOnly 超級重要：</strong> 後端回傳 `Set-Cookie:
                session_id=xxx; HttpOnly`， 其中「HttpOnly」代表禁止 JS 存取此
                Cookie，直接廢了前端 XSS 的武功！
              </div>
            )}
          </div>
        </div>
      </article>

      {/* 準備就緒檢測 */}
      <article className="panel api-health-status-bar">
        <div className="health-left">
          <h4>🧪 Lab 背景環境就緒狀態</h4>
          <p>
            Lab Sandbox 需要一個正在執行的後端伺服器 (PORT: 3000)
            來接收並真實處理登入與密碼比對。
          </p>
        </div>
        <div className="health-right">
          {health ? (
            <div className="health-verdict verdict-ok">
              <span className="dot dot-green" />
              <span>
                伺服器正常上線中 (Healthy): <code>{health.app}</code>
              </span>
            </div>
          ) : error ? (
            <div className="health-verdict verdict-bad">
              <span className="dot dot-red" />
              <span>伺服器斷線中 ({error})，請確認 npm run dev。</span>
            </div>
          ) : (
            <p className="health-checking">正在檢測背景服務器狀態...</p>
          )}
        </div>
      </article>
    </section>
  );
}
