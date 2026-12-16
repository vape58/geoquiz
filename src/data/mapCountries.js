// ISO-коды стран, которые есть на карте Natural Earth 110m.
// Часть маленьких государств на карте отсутствует — такие страны
// не выпадают в режиме «Карта».
export const MAP_COUNTRY_IDS = new Set([
  'ae', 'af', 'al', 'am', 'ao', 'ar', 'at', 'au', 'az', 'ba',
  'bd', 'be', 'bf', 'bg', 'bi', 'bj', 'bn', 'bo', 'br', 'bs',
  'bt', 'bw', 'by', 'bz', 'ca', 'cd', 'cf', 'cg', 'ch', 'ci',
  'cl', 'cm', 'cn', 'co', 'cr', 'cu', 'cy', 'cz', 'de', 'dj',
  'dk', 'do', 'dz', 'ec', 'ee', 'eg', 'eh', 'er', 'es', 'et',
  'fi', 'fj', 'fk', 'fr', 'ga', 'gb', 'ge', 'gh', 'gl', 'gm',
  'gn', 'gq', 'gr', 'gt', 'gw', 'gy', 'hn', 'hr', 'ht', 'hu',
  'id', 'ie', 'il', 'in', 'iq', 'ir', 'is', 'it', 'jm', 'jo',
  'jp', 'ke', 'kg', 'kh', 'kp', 'kr', 'kw', 'kz', 'la', 'lb',
  'lk', 'lr', 'ls', 'lt', 'lu', 'lv', 'ly', 'ma', 'md', 'me',
  'mg', 'mk', 'ml', 'mm', 'mn', 'mr', 'mw', 'mx', 'my', 'mz',
  'na', 'nc', 'ne', 'ng', 'ni', 'nl', 'no', 'np', 'nz', 'om',
  'pa', 'pe', 'pg', 'ph', 'pk', 'pl', 'pr', 'ps', 'pt', 'py',
  'qa', 'ro', 'rs', 'ru', 'rw', 'sa', 'sb', 'sd', 'se', 'si',
  'sk', 'sl', 'sn', 'so', 'sr', 'ss', 'sv', 'sy', 'sz', 'td',
  'tf', 'tg', 'th', 'tj', 'tl', 'tm', 'tn', 'tr', 'tt', 'tw',
  'tz', 'ua', 'ug', 'us', 'uy', 'uz', 've', 'vn', 'vu', 'xk',
  'ye', 'za', 'zm', 'zw',
])

// Зависимые территории, которые есть на карте, но не являются странами.
export const MAP_TERRITORY_IDS = new Set(['gl', 'pr', 'nc', 'fk', 'tf'])

// У некоторых стран Natural Earth не проставил ISO_A2 — чиним по имени.
export const MAP_ISO_BY_NAME = {
  France: 'fr',
  Norway: 'no',
  Kosovo: 'xk',
}

// Тайвань в датасете помечен как CN-TW.
export const MAP_ISO_ALIASES = {
  'CN-TW': 'tw',
}

// Достаточно крупные на карте страны — по ним удобно кликать.
// Микрогосударства в пару пикселей в режим «Карта» не попадают.
export const MAP_TARGET_IDS = new Set([
  'ae', 'af', 'al', 'am', 'ao', 'ar', 'at', 'au', 'az', 'ba',
  'bd', 'be', 'bf', 'bg', 'bi', 'bj', 'bo', 'br', 'bt', 'bw',
  'by', 'ca', 'cd', 'cf', 'cg', 'ch', 'ci', 'cl', 'cm', 'cn',
  'co', 'cr', 'cu', 'cz', 'de', 'dk', 'do', 'dz', 'ec', 'ee',
  'eg', 'eh', 'er', 'es', 'et', 'fi', 'fr', 'ga', 'gb', 'ge',
  'gh', 'gn', 'gq', 'gr', 'gt', 'gw', 'gy', 'hn', 'hr', 'ht',
  'hu', 'id', 'ie', 'il', 'in', 'iq', 'ir', 'is', 'it', 'jo',
  'jp', 'ke', 'kg', 'kh', 'kp', 'kr', 'kz', 'la', 'lk', 'lr',
  'ls', 'lt', 'lv', 'ly', 'ma', 'md', 'mg', 'mk', 'ml', 'mm',
  'mn', 'mr', 'mw', 'mx', 'my', 'mz', 'na', 'ne', 'ng', 'ni',
  'nl', 'no', 'np', 'nz', 'om', 'pa', 'pe', 'pg', 'ph', 'pk',
  'pl', 'pt', 'py', 'ro', 'rs', 'ru', 'sa', 'sd', 'se', 'si',
  'sk', 'sl', 'sn', 'so', 'sr', 'ss', 'sy', 'td', 'tg', 'th',
  'tj', 'tm', 'tn', 'tr', 'tw', 'tz', 'ua', 'ug', 'us', 'uy',
  'uz', 've', 'vn', 'ye', 'za', 'zm', 'zw',
])
