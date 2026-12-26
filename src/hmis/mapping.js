import {
    DATA_ELEMENT_ATTRIBUTE,
    OPD_AGE_GENDER_COC,
    OPD_NEW_DE,
    OPD_REFERRED_DE,
    OPD_TOTAL_DE,
} from './constants.js'

const key = (dataElement, coc) => `${dataElement}-${coc}`

/**
 * Analytics rows [dx, ou, value] -> { 'de-coc': value }, using each indicator's
 * HMIS data element attribute and aggregateExportCategoryOptionCombo.
 */
export const mapIndicatorValues = (rows, indicators) => {
    const byId = Object.fromEntries(indicators.map((i) => [i.id, i]))
    const values = {}
    for (const [dx, , value] of rows) {
        const indicator = byId[dx]
        const de = indicator?.attributeValues?.find(
            (av) => av.attribute.id === DATA_ELEMENT_ATTRIBUTE
        )?.value
        const coc = indicator?.aggregateExportCategoryOptionCombo
        if (de && coc) {
            values[key(de, coc)] = Number(value)
        }
    }
    return values
}

/**
 * OPD SQL view grid -> visit counts per age/gender, limited to the period
 * (the view ignores date criteria, so dates are filtered here).
 */
export const countOpdVisits = (grid, { startDate, endDate }) => {
    const col = Object.fromEntries(
        (grid?.headers ?? []).map((h, i) => [h.name, i])
    )
    const counts = {}
    const add = (de, coc) => {
        counts[key(de, coc)] = (counts[key(de, coc)] ?? 0) + 1
    }
    for (const row of grid?.rows ?? []) {
        const date = (row[col.occurreddate] ?? '').slice(0, 10)
        if (!date || date < startDate || date > endDate) {
            continue
        }
        const gender = row[col.gender]?.trim() || 'female'
        const coc = OPD_AGE_GENDER_COC[`${row[col.age_group]}-${gender}`]
        if (!coc) {
            continue
        }
        add(OPD_TOTAL_DE, coc)
        if (row[col.old_new_value] === '1') {
            add(OPD_NEW_DE, coc)
        }
        if (row[col.referred_value]?.trim()) {
            add(OPD_REFERRED_DE, coc)
        }
    }
    return counts
}

export const toDataValues = (values) =>
    Object.entries(values).map(([k, value]) => {
        const [dataElement, categoryOptionCombo] = k.split('-')
        return { dataElement, categoryOptionCombo, value }
    })

const sameValue = (a, b) => Number(a) === Number(b) || String(a) === String(b)

/** Strips layout that pushes the form out of its box, and border attributes. */
const tidyLayout = (doc) => {
    doc.querySelectorAll('script, style, link, meta').forEach((el) =>
        el.remove()
    )
    doc.querySelectorAll('*').forEach((el) => {
        ;['width', 'height', 'border', 'cellspacing', 'cellpadding'].forEach(
            (a) => el.removeAttribute(a)
        )
        const style = el.style
        if (style) {
            ;[
                'width',
                'min-width',
                'max-width',
                'height',
                'min-height',
                'position',
                'left',
                'right',
                'top',
                'float',
                'border',
                'border-width',
                'border-style',
                'border-color',
                'white-space',
            ].forEach((prop) => style.removeProperty(prop))
        }
    })
    // tables that only hold other tables are layout: no lines of their own
    doc.querySelectorAll('table').forEach((table) => {
        if (table.querySelector('table')) {
            table.setAttribute('data-layout', '')
        }
    })
}

/**
 * Fill the HMIS custom form HTML (input ids are `de-coc-val`) with the local
 * (eHMIS) values and make it read-only. When HMIS already has values for the
 * data set, cells whose HMIS value differs show both: eHMIS in the input and
 * HMIS below it. Returns { html, diff } where diff is the number of such cells.
 */
export const fillForm = (html, values, hmisValues = {}) => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    tidyLayout(doc)
    const compare = Object.keys(hmisValues).length > 0
    let diff = 0
    doc.querySelectorAll('input, select, textarea').forEach((el) => {
        el.setAttribute('disabled', '')
        el.removeAttribute('value')
        const match = el.id?.match(/^(\w+)-(\w+)-val$/)
        if (!match) {
            return
        }
        const k = key(match[1], match[2])
        const local = values[k]
        const remote = hmisValues[k]
        if (local !== undefined) {
            el.setAttribute('value', local)
        }
        const differs =
            local === undefined || remote === undefined
                ? local !== remote
                : !sameValue(local, remote)
        if (!compare || !differs) {
            return
        }
        diff++
        el.setAttribute('data-diff', '')
        const hmis = doc.createElement('span')
        hmis.setAttribute('data-hmis', '')
        hmis.textContent = remote ?? '–'
        el.after(hmis)
    })
    return { html: doc.body.innerHTML, diff }
}
