import type { ReactNode } from 'react'
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import MapHome from './pages/MapHome'
import PlaceNew from './pages/PlaceNew'
import PlaceDetail from './pages/PlaceDetail'
import VisitForm from './pages/VisitForm'
import Search from './pages/Search'

// 其他畫面疊在地圖上方顯示，地圖本身一直保留，回到地圖時不用重新載入
function Overlay({ children }: { children: ReactNode }) {
  return <div className="overlay-page">{children}</div>
}

function AppRoutes() {
  const location = useLocation()
  const onMap = location.pathname === '/'
  return (
    <>
      <MapHome active={onMap} />
      <Routes>
        <Route path="/" element={null} />
        <Route path="/search" element={<Overlay><Search /></Overlay>} />
        <Route path="/place/new" element={<Overlay><PlaceNew /></Overlay>} />
        <Route path="/place/:id" element={<Overlay><PlaceDetail /></Overlay>} />
        <Route path="/place/:placeId/visit/new" element={<Overlay><VisitForm /></Overlay>} />
        <Route path="/visit/:visitId/edit" element={<Overlay><VisitForm /></Overlay>} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  )
}
