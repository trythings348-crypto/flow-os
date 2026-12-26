export const WORK_CATEGORY = 'עבודה'

/** The 4 main expense categories. Sub-tags here are the defaults; edited ones are kept in settings. */
export const CATEGORIES = [
  { name: 'רכב', accent: '#5AA9E6', subTags: ['דלק', 'חניה', 'שטיפה / טיפוח', 'טיפולים / ביטוח', 'שונות'] },
  {
    name: 'פנאי',
    accent: '#A48BEB',
    subTags: ['בילויים', 'מסעדות / אוכל בחוץ', 'קפה', 'אירועים / תחביבים', 'שונות'],
  },
  {
    name: 'אישי',
    accent: '#E5A14B',
    subTags: ['סופר / אוכל', 'קניות / בגדים', 'טיפוח / תספורת', 'אימונים / בריאות', 'שונות'],
  },
  { name: WORK_CATEGORY, accent: '#3DB9A6', subTags: ['ציוד / חומרים', 'נסיעות עבודה', 'אוכל במשמרת', 'שונות'] },
]

export const CASH_IN_SOURCES = ['כספומט', 'הכנסה', 'אחר']
export const GAP_CATEGORY = 'פער / לא מתועד'
export const BONUS_CATEGORY = 'בונוס / טיפ'

export const SUB_TAGS_SETTING = 'sub_tags'

/** The sub-tags of every category, by category name. */
export function subTagsOf(settings) {
  const saved = settings.find((item) => item.id === SUB_TAGS_SETTING)?.value
  return Object.fromEntries(CATEGORIES.map(({ name, subTags }) => [name, saved?.[name] ?? subTags]))
}

// The same mapping as supabase/migrations/v1.1.sql
const V1_CATEGORIES = {
  'דלק': ['רכב', 'דלק'],
  'חניה / רכב': ['רכב', 'חניה'],
  'בילויים': ['פנאי', 'בילויים'],
  'אוכל': ['אישי', 'סופר / אוכל'],
  'קניות': ['אישי', 'קניות / בגדים'],
  'שונות': ['אישי', 'שונות'],
}

/** Gives an expense saved by v1.0 its main category and sub-tag. Anything else is returned as is. */
export function fromV1(tx) {
  const match = tx.direction === 'out' && V1_CATEGORIES[tx.category]
  return match ? { ...tx, category: match[0], sub_category: match[1] } : tx
}
