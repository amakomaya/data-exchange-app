import { adToBs, bsToAd } from '@sbmdkl/nepali-date-converter'

const MONTHS = [
    'Baisakh',
    'Jestha',
    'Ashadh',
    'Shrawan',
    'Bhadra',
    'Ashoj',
    'Kartik',
    'Mangsir',
    'Poush',
    'Magh',
    'Falgun',
    'Chaitra',
]

const pad2 = (n) => String(n).padStart(2, '0')

export const todayIso = () => {
    const d = new Date()
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

const dayBefore = (iso) => {
    const d = new Date(`${iso}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() - 1)
    return d.toISOString().slice(0, 10)
}

const bsMonthStart = (monthIndex) =>
    `${Math.floor(monthIndex / 12)}-${pad2((monthIndex % 12) + 1)}-01`

/**
 * Completed Nepali months, most recent first.
 * id is the HMIS monthly period (e.g. 208108); dates are AD, for local analytics.
 */
export const recentPeriods = (count = 24, today = todayIso()) => {
    const [y, m] = adToBs(today).split('-').map(Number)
    const current = y * 12 + (m - 1)
    return Array.from({ length: count }, (_, i) => {
        const idx = current - 1 - i
        const year = Math.floor(idx / 12)
        const month = (idx % 12) + 1
        return {
            id: `${year}${pad2(month)}`,
            name: `${MONTHS[month - 1]} ${year}`,
            startDate: bsToAd(bsMonthStart(idx)),
            endDate: dayBefore(bsToAd(bsMonthStart(idx + 1))),
        }
    })
}

export const toBs = (isoDate) => {
    try {
        return adToBs(isoDate.slice(0, 10))
    } catch {
        return isoDate
    }
}
