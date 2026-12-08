export type NominatimAddress = Record<string, string | undefined>

// Nominatim 回傳的 address 物件 → 台灣習慣的地址寫法
export function formatAddress(a: NominatimAddress | undefined, fallback = ''): string {
  if (!a) return fallback
  const houseNumber: string = a.house_number ?? ''
  const parts = [
    a.city ?? a.county,
    a.suburb ?? a.town ?? a.city_district,
    a.road,
    houseNumber && !houseNumber.endsWith('號') ? `${houseNumber}號` : houseNumber,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join('') : fallback
}

// 用 Nominatim 把經緯度轉成地址（只在新增店家時呼叫一次，符合每秒 1 次的使用規範）
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const url = new URL('https://nominatim.openstreetmap.org/reverse')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('lat', String(lat))
  url.searchParams.set('lon', String(lng))
  url.searchParams.set('zoom', '18')
  url.searchParams.set('accept-language', 'zh-TW')

  try {
    const res = await fetch(url)
    if (!res.ok) return ''
    const data = await res.json()
    return formatAddress(data.address, data.display_name ?? '')
  } catch {
    return '' // 沒網路時就留空，讓使用者自己填
  }
}
