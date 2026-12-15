// 線條圖示（顏色跟著文字）
const base = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const IconList = () => (
  <svg {...base}><line x1="8" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="20" y2="12" /><line x1="8" y1="18" x2="20" y2="18" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></svg>
)
export const IconCalendar = () => (
  <svg {...base}><rect x="3" y="5" width="18" height="16" rx="2" /><line x1="3" y1="10" x2="21" y2="10" /><line x1="8" y1="3" x2="8" y2="7" /><line x1="16" y1="3" x2="16" y2="7" /></svg>
)
export const IconPie = () => (
  <svg {...base}><path d="M21 12a9 9 0 1 1-9-9v9z" /><path d="M15 3.5A9 9 0 0 1 20.5 9H15z" /></svg>
)
export const IconSearch = () => (
  <svg {...base} width={18} height={18}><circle cx="11" cy="11" r="7" /><line x1="16.5" y1="16.5" x2="21" y2="21" /></svg>
)
export const IconPlus = ({ size = 16 }: { size?: number }) => (
  <svg {...base} width={size} height={size} strokeWidth={3}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
)
export const IconClose = () => (
  <svg {...base} width={12} height={12} strokeWidth={3}><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></svg>
)
export const IconBack = () => (
  <svg {...base}><polyline points="15 5 8 12 15 19" /></svg>
)
export const IconPrev = () => (
  <svg {...base} width={20} height={20}><polyline points="15 5 8 12 15 19" /></svg>
)
export const IconNext = () => (
  <svg {...base} width={20} height={20}><polyline points="9 5 16 12 9 19" /></svg>
)
export const IconChevron = ({ up }: { up: boolean }) => (
  <svg {...base} width={18} height={18}><polyline points={up ? '6 15 12 9 18 15' : '6 9 12 15 18 9'} /></svg>
)
export const IconTrash = () => (
  <svg {...base} width={18} height={18}><polyline points="4 7 20 7" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></svg>
)
export const IconChevronRight = () => (
  <svg {...base} width={18} height={18}><polyline points="9 6 15 12 9 18" /></svg>
)
export const IconUpload = () => (
  <svg {...base} width={18} height={18}><path d="M12 15V3" /><polyline points="7 8 12 3 17 8" /><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>
)
export const IconDownload = () => (
  <svg {...base} width={18} height={18}><path d="M12 3v12" /><polyline points="7 10 12 15 17 10" /><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>
)
export const IconGear = () => (
  <svg {...base}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
)
