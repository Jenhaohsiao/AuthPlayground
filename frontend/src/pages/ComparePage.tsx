import { useMemo, useState } from 'react'

type Recommendation = {
  method: 'Session Cookie' | 'Bearer + localStorage' | 'Access + Refresh'
  reasons: string[]
  watchouts: string[]
}

export function ComparePage() {
  const [appType, setAppType] = useState<'website' | 'spa-mobile'>('website')
  const [sameDomain, setSameDomain] = useState<'yes' | 'no'>('yes')
  const [needLongLogin, setNeedLongLogin] = useState<'yes' | 'no'>('yes')
  const [hideSensitiveFromJs, setHideSensitiveFromJs] = useState<'yes' | 'no'>('yes')

  const recommendation = useMemo<Recommendation>(() => {
    if (hideSensitiveFromJs === 'yes' && needLongLogin === 'yes') {
      return {
        method: 'Access + Refresh',
        reasons: [
          'Refresh token can be hidden in HttpOnly cookie.',
          'Short-lived access token limits exposure window.',
          'Fits modern web app behavior with silent refresh.',
        ],
        watchouts: ['Implement refresh retry logic.', 'Handle CSRF for cookie-backed requests.'],
      }
    }

    if (appType === 'website' && sameDomain === 'yes') {
      return {
        method: 'Session Cookie',
        reasons: [
          'Browser automatically sends cookie in same-site requests.',
          'Backend keeps source of truth in session store.',
          'Good beginner path for classic web apps.',
        ],
        watchouts: ['Use HttpOnly + SameSite + Secure in production.', 'Add CSRF protection.'],
      }
    }

    return {
      method: 'Bearer + localStorage',
      reasons: [
        'Simple to understand and quick for API demos.',
        'Authorization header is explicit in each request.',
        'Works for distributed API clients beyond browser cookies.',
      ],
      watchouts: ['localStorage token is exposed to XSS.', 'Need robust token expiration strategy.'],
    }
  }, [appType, hideSensitiveFromJs, needLongLogin, sameDomain])

  return (
    <section className="compare-layout">
      <article className="panel">
        <h2 className="page-title">Authentication Compare Table</h2>
        <div className="table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Method</th>
                <th>Data Location</th>
                <th>Frontend Readable</th>
                <th>Auto Sent</th>
                <th>Common Use Case</th>
                <th>Benefit</th>
                <th>Weakness</th>
                <th>Main Risk</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Session Cookie</td>
                <td>Cookie + backend session</td>
                <td>Depends on HttpOnly</td>
                <td>Yes</td>
                <td>Traditional websites and admin panels</td>
                <td>Backend keeps the source of truth</td>
                <td>Needs CSRF handling and session storage</td>
                <td>CSRF</td>
              </tr>
              <tr>
                <td>Bearer + localStorage</td>
                <td>localStorage + Authorization</td>
                <td>Yes</td>
                <td>No</td>
                <td>Learning demos and simple API clients</td>
                <td>Explicit request control in frontend code</td>
                <td>Token is exposed to any successful XSS</td>
                <td>XSS</td>
              </tr>
              <tr>
                <td>Access + Refresh</td>
                <td>Memory + HttpOnly refresh cookie</td>
                <td>Access yes, refresh no</td>
                <td>Refresh cookie yes</td>
                <td>Modern web apps with silent re-login</td>
                <td>Reduces long-lived token exposure in JS</td>
                <td>Refresh flow and retry logic are more complex</td>
                <td>XSS / CSRF</td>
              </tr>
              <tr>
                <td>JWT in Cookie</td>
                <td>Cookie</td>
                <td>Depends on HttpOnly</td>
                <td>Yes</td>
                <td>Web apps that want cookie transport with token semantics</td>
                <td>Combines token payload with browser auto-send behavior</td>
                <td>Harder invalidation and lifecycle control</td>
                <td>CSRF / token lifecycle</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>

      <article className="panel">
        <h3 className="page-title">Decision Guide</h3>
        <p>Answer these quick questions to get a recommendation.</p>
        <div className="form-grid">
          <label>
            App type
            <select value={appType} onChange={(e) => setAppType(e.target.value as 'website' | 'spa-mobile')}>
              <option value="website">Traditional website</option>
              <option value="spa-mobile">SPA / mobile-like API client</option>
            </select>
          </label>
          <label>
            Frontend and backend same domain?
            <select value={sameDomain} onChange={(e) => setSameDomain(e.target.value as 'yes' | 'no')}>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
          <label>
            Need long-lived login?
            <select value={needLongLogin} onChange={(e) => setNeedLongLogin(e.target.value as 'yes' | 'no')}>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
          <label>
            Hide sensitive token from JS?
            <select value={hideSensitiveFromJs} onChange={(e) => setHideSensitiveFromJs(e.target.value as 'yes' | 'no')}>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
        </div>

        <div className="recommend-box">
          <h4>Recommended: {recommendation.method}</h4>
          <p>Reason:</p>
          <ul className="steps">
            {recommendation.reasons.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>Watch out:</p>
          <ul className="steps">
            {recommendation.watchouts.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </article>
    </section>
  )
}
