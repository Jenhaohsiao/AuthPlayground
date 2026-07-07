import { Link } from "react-router-dom";

const scenarios = [
  {
    id: "session-cookie",
    title: "Session Cookie",
    enabled: true,
    difficulty: "Beginner",
    useCase: "Traditional websites and internal admin panels",
    storage: "Cookie + Backend Session Store",
    benefit: "Simple browser flow and stable model",
    risk: "Need CSRF strategy",
    production:
      "Recommended when backend-managed sessions fit the app architecture",
  },
  {
    id: "bearer-localstorage",
    title: "Bearer Token + localStorage",
    enabled: true,
    difficulty: "Beginner to Intermediate",
    useCase: "SPA demos and simple browser-to-API experiments",
    storage: "localStorage + Authorization header",
    benefit: "Clear control in frontend code",
    risk: "XSS risk on token exposure",
    production:
      "Usually avoid for sensitive production auth because tokens are JS-readable",
  },
  {
    id: "access-refresh",
    title: "Access in Memory + Refresh in HttpOnly Cookie",
    enabled: true,
    difficulty: "Intermediate",
    useCase: "Modern web apps that need longer login sessions",
    storage: "memory + HttpOnly refresh cookie",
    benefit: "Better token exposure profile",
    risk: "Flow complexity",
    production: "Recommended when the team can support refresh flow complexity",
  },
  {
    id: "jwt-cookie",
    title: "JWT in Cookie",
    enabled: true,
    difficulty: "Intermediate",
    useCase: "Web apps that want cookie transport with token semantics",
    storage: "Cookie",
    benefit: "Auto-sent by browser",
    risk: "Token lifecycle complexity",
    production: "Possible, but token invalidation and CSRF handling need care",
  },
  {
    id: "api-key-concept",
    title: "API Key Concept",
    enabled: false,
    difficulty: "Beginner",
    useCase: "Server-to-server access and simple service authentication demos",
    storage: "Environment variable or request header",
    benefit: "Easy to explain static credential transport",
    risk: "Keys are long-lived and easy to leak if handled poorly",
    production:
      "Acceptable for controlled service scenarios, but not for user login flows",
  },
];

export function ScenarioSelectorPage() {
  return (
    <section>
      <h2 className="page-title">Scenario Selector</h2>
      <p>Pick one learning flow and open the interactive detail page.</p>
      <div style={{ height: "1rem" }} />
      <div className="grid-2">
        {scenarios.map((scenario) => (
          <Link
            key={scenario.id}
            to={scenario.enabled ? `/scenarios/${scenario.id}` : "#"}
            className="scenario-card"
            aria-disabled={!scenario.enabled}
            onClick={(event) => {
              if (!scenario.enabled) {
                event.preventDefault();
              }
            }}
          >
            <h3>{scenario.title}</h3>
            <div style={{ height: "0.4rem" }} />
            <span className="badge">{scenario.difficulty}</span>
            <div style={{ height: "0.7rem" }} />
            <p>Use case: {scenario.useCase}</p>
            <p>Storage: {scenario.storage}</p>
            <p>Benefit: {scenario.benefit}</p>
            <p>Risk: {scenario.risk}</p>
            <p>Production: {scenario.production}</p>
            {!scenario.enabled && (
              <p className="status-bad" style={{ marginTop: "0.45rem" }}>
                Planned for later phase
              </p>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
