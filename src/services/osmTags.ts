import type { Category, PlaceInfo } from '../db/schema'
import { parseOpeningHours } from '../utils/openingHours'

// OSM 標籤 → App 的店家類型；不在清單裡的（道路、學校…）不算餐飲
export const FOOD_TYPES: Record<string, Record<string, Category>> = {
  amenity: {
    restaurant: 'restaurant',
    fast_food: 'fast_food',
    food_court: 'fast_food',
    cafe: 'cafe',
    ice_cream: 'drinks',
    bar: 'restaurant',
    pub: 'restaurant',
  },
  shop: {
    beverages: 'drinks',
    tea: 'drinks',
    coffee: 'cafe',
    bakery: 'cafe',
    pastry: 'cafe',
    confectionery: 'cafe',
    deli: 'fast_food',
  },
}

export function categoryFromTags(tags: Record<string, string>): Category | undefined {
  for (const key of ['amenity', 'shop']) {
    const c = tags[key] && FOOD_TYPES[key][tags[key]]
    if (c) return c
  }
  return undefined
}

// OSM 的料理代碼 → 中文（沒有對應的就保留原文）
const CUISINE: Record<string, string> = {
  noodle: '麵食',
  ramen: '拉麵',
  taiwanese: '台菜',
  chinese: '中式',
  japanese: '日式',
  korean: '韓式',
  thai: '泰式',
  vietnamese: '越式',
  italian: '義式',
  american: '美式',
  burger: '漢堡',
  pizza: '披薩',
  sushi: '壽司',
  coffee_shop: '咖啡',
  bubble_tea: '手搖飲',
  tea: '茶',
  breakfast: '早餐',
  dumpling: '水餃',
  hot_pot: '火鍋',
  barbecue: '燒烤',
  curry: '咖哩',
  dessert: '甜點',
  vegetarian: '素食',
  seafood: '海鮮',
  chicken: '雞肉',
  beef_noodle: '牛肉麵',
}

export function addressFromTags(t: Record<string, string>): string {
  if (t['addr:full']) return t['addr:full']
  const hn = t['addr:housenumber'] ?? ''
  return [t['addr:city'], t['addr:district'], t['addr:street'], hn && !hn.endsWith('號') ? `${hn}號` : hn]
    .filter(Boolean)
    .join('')
}

export function infoFromTags(t: Record<string, string>): PlaceInfo {
  const raw = t['opening_hours']
  return {
    hours: raw ? (parseOpeningHours(raw) ?? undefined) : undefined,
    hours_raw: raw || undefined,
    phone: t['phone'] ?? t['contact:phone'] ?? undefined,
    website: t['website'] ?? t['contact:website'] ?? t['contact:facebook'] ?? undefined,
    cuisine: t['cuisine']
      ? t['cuisine']
          .split(';')
          .map((c) => CUISINE[c.trim()] ?? c.trim())
          .join('、')
      : undefined,
    source: 'osm',
    fetched_at: new Date().toISOString(),
  }
}
