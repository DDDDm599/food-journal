import { NavLink } from 'react-router-dom'
import { IconCalendar, IconList, IconPie } from './Icons'

export function TabBar() {
  return (
    <nav className="tab-bar" aria-label="主要頁面">
      <NavLink to="/" end className="tab"><IconList />記錄</NavLink>
      <NavLink to="/calendar" className="tab"><IconCalendar />月曆</NavLink>
      <NavLink to="/analysis" className="tab"><IconPie />分析</NavLink>
    </nav>
  )
}
