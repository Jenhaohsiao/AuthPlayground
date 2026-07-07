import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { scenarioWizards } from "./scenarios";
import { useAuthLab } from "./useAuthLab";

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

export function WizardScenario({ scenarioId }: { scenarioId: string }) {
  const lab = useAuthLab(scenarioId);
  const wizard = scenarioWizards[scenarioId];
  const [stepIndex, setStepIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  const totalSteps = wizard?.steps.length ?? 0;
  const isComplete = stepIndex >= totalSteps;
  const step = !isComplete ? wizard?.steps[stepIndex] : undefined;

  const doneFlags = useMemo(
    () => wizard?.steps.map((s) => s.isDone(lab)) ?? [],
    [wizard, lab],
  );
  const currentDone = step ? step.isDone(lab) : true;
  const completedCount = doneFlags.filter(Boolean).length;

  if (!wizard) {
    return (
      <section className="panel">
        <h2 className="page-title">Scenario not found</h2>
        <Link to="/scenarios">Back to selector</Link>
      </section>
    );
  }

  const runAction = async () => {
    if (!step || busy) {
      return;
    }
    setBusy(true);
    try {
      await step.run(lab);
    } finally {
      setBusy(false);
    }
  };

  const goNext = () => setStepIndex((i) => Math.min(totalSteps, i + 1));
  const goPrev = () => setStepIndex((i) => Math.max(0, i - 1));
  const restart = async () => {
    await lab.actions.resetScenario();
    setStepIndex(0);
  };

  return (
    <section className="wz">
      {/* Header */}
      <header className="wz-header">
        <Link to="/scenarios" className="wz-back">
          ← 返回情境選擇
        </Link>
        <div className="wz-title-row">
          <h2 className="wz-title">{wizard.title} 實驗室</h2>
          <span className="wz-chip-lab">一步一步學</span>
        </div>
        <p className="wz-tagline">{wizard.tagline}</p>

        <details className="wz-facts">
          <summary>這個情境適合誰？優缺點？</summary>
          <div className="wz-facts-grid">
            <div>
              <strong>🎯 最適合</strong>
              <span>{wizard.bestFor}</span>
            </div>
            <div>
              <strong>🍀 優點</strong>
              <span>{wizard.strength}</span>
            </div>
            <div>
              <strong>🚩 風險</strong>
              <span className="wz-risk">{wizard.risk}</span>
            </div>
          </div>
        </details>
      </header>

      {/* Progress rail */}
      <div className="wz-progress">
        {wizard.steps.map((s, i) => {
          const state = doneFlags[i]
            ? "done"
            : i === stepIndex
              ? "current"
              : "todo";
          return (
            <button
              key={s.id}
              type="button"
              className={`wz-progress-node wz-node-${state}`}
              onClick={() => {
                if (doneFlags[i] || i <= completedCount) {
                  setStepIndex(i);
                }
              }}
              disabled={!doneFlags[i] && i > completedCount}
              aria-label={`${s.badge} ${s.title}`}
            >
              <span className="wz-node-dot">{doneFlags[i] ? "✓" : i + 1}</span>
              <span className="wz-node-label">{s.badge}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`wz-progress-node ${isComplete ? "wz-node-current" : "wz-node-todo"}`}
          onClick={() => {
            if (completedCount === totalSteps) {
              setStepIndex(totalSteps);
            }
          }}
          disabled={completedCount !== totalSteps}
        >
          <span className="wz-node-dot">🏁</span>
          <span className="wz-node-label">完成</span>
        </button>
      </div>

      {/* Completion screen */}
      {isComplete ? (
        <article className="wz-stage wz-complete">
          <div className="wz-complete-badge">🎉</div>
          <h3>恭喜，你完成了這個情境！</h3>
          <p className="wz-outro">{wizard.outro}</p>
          <div className="wz-nav">
            <button type="button" className="wz-btn-ghost" onClick={goPrev}>
              ← 回上一步
            </button>
            <button type="button" className="wz-btn-primary" onClick={restart}>
              ↻ 從頭再玩一次
            </button>
            <Link to="/scenarios" className="wz-btn-ghost">
              換個情境 →
            </Link>
          </div>
        </article>
      ) : (
        step && (
          <div className="wz-body">
            {/* Left: the single active step */}
            <article className="wz-stage">
              <div className="wz-zone-head wz-zone-action">
                <span className="wz-zone-kicker">🎮 你的操作</span>
                <span className="wz-zone-step">{step.badge}</span>
              </div>
              <h3 className="wz-stage-title">{step.title}</h3>
              <p className="wz-stage-goal">{step.goal}</p>

              {step.showAccountSelector && (
                <div className="wz-account">
                  <span className="wz-account-label">選一個身分：</span>
                  <div className="wz-account-toggle">
                    <button
                      type="button"
                      className={!lab.useAdmin ? "active" : ""}
                      onClick={() => lab.setUseAdmin(false)}
                    >
                      👤 一般用戶
                    </button>
                    <button
                      type="button"
                      className={lab.useAdmin ? "active" : ""}
                      onClick={() => lab.setUseAdmin(true)}
                    >
                      👑 管理者
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                className={`wz-action ${busy ? "is-busy" : ""}`}
                onClick={() => void runAction()}
                disabled={busy}
              >
                {busy ? "處理中…" : step.actionLabel}
              </button>

              {currentDone && (
                <div className="wz-success wz-pop">
                  <span className="wz-success-icon">✓</span>
                  <p>{step.successNote(lab)}</p>
                </div>
              )}

              <div className="wz-nav">
                <button
                  type="button"
                  className="wz-btn-ghost"
                  onClick={goPrev}
                  disabled={stepIndex === 0}
                >
                  ← 上一步
                </button>
                <button
                  type="button"
                  className="wz-btn-primary"
                  onClick={goNext}
                  disabled={!currentDone}
                  title={currentDone ? "" : "先完成這一步的動作才能繼續"}
                >
                  {currentDone ? "下一步 →" : "完成上面的動作後解鎖"}
                </button>
              </div>
            </article>

            {/* Right: persistent state + this step's event */}
            <div className="wz-observe">
              <div className="wz-zone-head wz-zone-watch">
                <span className="wz-zone-kicker">🖥️ 觀察畫面</span>
                <span className="wz-zone-step">狀態保留，逐步更新</span>
              </div>

              {wizard.stateView && (
                <div className="wz-observe-section">
                  <div className="wz-observe-section-label">
                    🗂️ 目前的儲存狀態
                    <small>（每一步都保留，跟著變化）</small>
                  </div>
                  <div className="wz-observe-stack">
                    {wizard.stateView(lab)}
                  </div>
                </div>
              )}

              <div className="wz-observe-section">
                <div className="wz-observe-section-label">
                  📨 這一步發生的事
                </div>
                {step.observe(lab)}
              </div>
            </div>
          </div>
        )
      )}

      {/* Advanced (opt-in) */}
      <details className="wz-advanced">
        <summary>🔬 進階檢視（完整 API 日誌與後端資料）</summary>

        <div className="wz-advanced-tools">
          <button
            type="button"
            className="wz-btn-ghost"
            onClick={() => void lab.actions.refreshServerDebug()}
          >
            後端資料複驗
          </button>
          <button
            type="button"
            className="wz-btn-ghost"
            onClick={() => void restart()}
          >
            重置沙盒
          </button>
        </div>

        {lab.timeline.length > 0 ? (
          <div className="wz-log">
            {lab.timeline.map((event, index) => {
              const isError = event.status >= 400;
              return (
                <div
                  key={event.id}
                  className={`wz-log-row ${isError ? "err" : "ok"}`}
                >
                  <span className="wz-log-round">
                    #{lab.timeline.length - index}
                  </span>
                  <code className="wz-log-url">
                    {event.method} {event.url.replace("/api", "")}
                  </code>
                  <span className={`wz-log-status ${isError ? "bad" : "good"}`}>
                    {event.status}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="wz-log-empty">還沒有任何 API 通訊紀錄。</p>
        )}

        {lab.serverDebug && (
          <details className="wz-raw">
            <summary>後端 Debug 原始資料</summary>
            <pre>{pretty(lab.serverDebug)}</pre>
          </details>
        )}
      </details>
    </section>
  );
}
