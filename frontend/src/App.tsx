import { NavLink, Route, Routes } from 'react-router-dom'
import './App.css'
import { ComparePage } from './pages/ComparePage'
import { HomePage } from './pages/HomePage'
import { ScenarioDetailPage } from './pages/ScenarioDetailPage'
import { ScenarioSelectorPage } from './pages/ScenarioSelectorPage'

function App() {
  return (
    <div className="layout">
      <header className="topbar">
        <h1>Auth Playground</h1>
        <nav>
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/scenarios">Scenarios</NavLink>
          <NavLink to="/compare">Compare</NavLink>
          <NavLink to="/scenarios/session-cookie">Try Demo</NavLink>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/scenarios" element={<ScenarioSelectorPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/scenarios/:scenarioId" element={<ScenarioDetailPage />} />
          <Route path="*" element={<ScenarioSelectorPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
