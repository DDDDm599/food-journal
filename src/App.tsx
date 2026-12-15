import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import RecordsPage from './pages/RecordsPage'
import CalendarPage from './pages/CalendarPage'
import AnalysisPage from './pages/AnalysisPage'
import StorePage from './pages/StorePage'
import RecordForm from './pages/RecordForm'
import SettingsPage from './pages/SettingsPage'
import ThemePage from './pages/ThemePage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<RecordsPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/place/:id" element={<StorePage />} />
        <Route path="/record/new" element={<RecordForm />} />
        <Route path="/record/:visitId/edit" element={<RecordForm />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/theme" element={<ThemePage />} />
        {/* 舊版的網址（地圖、收藏清單等）一律回首頁 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
