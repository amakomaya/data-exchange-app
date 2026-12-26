import i18n from '@dhis2/d2-i18n'
import {
    DATASET_ATTRIBUTE,
    DATASTORE_PATH,
    HMIS_URL,
    OPD_DATASET,
    OPD_SQL_VIEW,
} from './constants.js'
import { countOpdVisits, mapIndicatorValues } from './mapping.js'
import { todayIso } from './nepali.js'

/* ---------- HMIS (remote, basic auth) ---------- */

const hmis = async (auth, path, { method = 'GET', body } = {}) => {
    let response
    try {
        response = await fetch(`${HMIS_URL}/api/${path}`, {
            method,
            headers: {
                Authorization: `Basic ${auth}`,
                Accept: 'application/json',
                ...(body && { 'Content-Type': 'application/json' }),
            },
            body: body && JSON.stringify(body),
        })
    } catch {
        throw new Error(
            i18n.t(
                'Could not reach HMIS (hmis.gov.np). Check the internet connection or try again later.'
            )
        )
    }
    if (response.status === 401) {
        throw new Error(i18n.t('Invalid HMIS username or password.'))
    }
    const json = await response.json().catch(() => null)
    // dataValueSets answers 409 with an import summary when there are conflicts
    if (!response.ok && !json?.response) {
        throw new Error(
            json?.message ??
                i18n.t('HMIS error {{status}}', { status: response.status })
        )
    }
    return json
}

export const loginHmis = async (engine, username, password) => {
    const auth = btoa(unescape(encodeURIComponent(`${username}:${password}`)))
    const [me, { enabled }] = await Promise.all([
        hmis(auth, 'me.json?fields=displayName'),
        engine.query({ enabled: { resource: DATASTORE_PATH } }),
    ])
    const ids = enabled?.enabled_dataset ?? []
    if (ids.length === 0) {
        throw new Error(i18n.t('No data sets are enabled for HMIS reporting.'))
    }
    const { dataSets } = await hmis(
        auth,
        `dataSets.json?fields=id,displayName&paging=false&filter=id:in:[${ids.join(
            ','
        )}]`
    )
    dataSets.sort((a, b) => a.displayName.localeCompare(b.displayName))
    return { auth, displayName: me.displayName, dataSets }
}

/** HMIS org unit for a facility code, and the data sets already complete for the period. */
export const fetchHmisStatus = async (auth, { code, period, dataSets }) => {
    const { organisationUnits } = await hmis(
        auth,
        `organisationUnits.json?fields=id&filter=code:eq:${encodeURIComponent(
            code
        )}`
    )
    const orgUnit = organisationUnits?.[0]?.id
    if (!orgUnit) {
        throw new Error(
            i18n.t('Facility code {{code}} was not found in HMIS.', { code })
        )
    }
    const dsParams = dataSets.map((ds) => `dataSet=${ds.id}`).join('&')
    const res = await hmis(
        auth,
        `completeDataSetRegistrations.json?${dsParams}&period=${period}&orgUnit=${orgUnit}`
    )
    const completed = {}
    for (const r of res?.completeDataSetRegistrations ?? []) {
        if (r.completed !== false) {
            completed[r.dataSet] = r.date
        }
    }
    return { orgUnit, completed }
}

export const fetchHmisForm = async (auth, dataSet) => {
    const ds = await hmis(
        auth,
        `dataSets/${dataSet}.json?fields=dataEntryForm[htmlCode]`
    )
    return ds?.dataEntryForm?.htmlCode ?? ''
}

export const sendToHmis = async (auth, payload) => {
    const json = await hmis(auth, 'dataValueSets.json', {
        method: 'POST',
        body: { ...payload, completeDate: todayIso() },
    })
    return json.response ?? json
}

/* ---------- Local DHIS2 (data engine) ---------- */

const chunk = (arr, size) =>
    Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
        arr.slice(i * size, i * size + size)
    )

const indicatorQuery = (resource, dataSet) => ({
    resource,
    params: {
        filter: `${DATASET_ATTRIBUTE}:eq:${dataSet}`,
        fields: 'id,aggregateExportCategoryOptionCombo,attributeValues[attribute[id],value]',
        paging: false,
    },
})

/** Local values for one HMIS data set: { 'de-coc': value } */
export const fetchLocalValues = async (
    engine,
    { dataSet, orgUnit, period }
) => {
    const { pi, ind } = await engine.query({
        pi: indicatorQuery('programIndicators', dataSet),
        ind: indicatorQuery('indicators', dataSet),
    })
    const indicators = [...pi.programIndicators, ...ind.indicators]

    const rows = []
    for (const ids of chunk(
        indicators.map((i) => i.id),
        50
    )) {
        const { analytics } = await engine.query({
            analytics: {
                resource: 'analytics',
                params: {
                    dimension: [`dx:${ids.join(';')}`, `ou:${orgUnit}`],
                    startDate: period.startDate,
                    endDate: period.endDate,
                    skipMeta: true,
                },
            },
        })
        rows.push(...(analytics.rows ?? []))
    }
    const values = mapIndicatorValues(rows, indicators)

    if (dataSet !== OPD_DATASET) {
        return values
    }
    const { opd } = await engine.query({
        opd: {
            resource: `sqlViews/${OPD_SQL_VIEW}/data`,
            params: {
                criteria: `organisationunituid:${orgUnit}`,
                paging: false,
            },
        },
    })
    // indicator values win over counted values for the same cell
    return { ...countOpdVisits(opd.listGrid, period), ...values }
}

/** Facilities (org units with an HMIS code) under the user's org units. */
export const fetchFacilities = async (engine, roots) => {
    const result = await engine.query(
        Object.fromEntries(
            roots.map(({ id }) => [
                id,
                {
                    resource: 'organisationUnits',
                    params: {
                        filter: ['code:!null', `path:like:${id}`],
                        fields: 'id,displayName,code',
                        paging: false,
                    },
                },
            ])
        )
    )
    const byId = {}
    Object.values(result).forEach(({ organisationUnits }) =>
        organisationUnits.forEach((ou) => (byId[ou.id] = ou))
    )
    return Object.values(byId).sort((a, b) =>
        a.displayName.localeCompare(b.displayName)
    )
}

/** Values HMIS already holds for the data set: { 'de-coc': value } */
export const fetchHmisValues = async (auth, { dataSet, period, orgUnit }) => {
    const json = await hmis(
        auth,
        `dataValueSets.json?dataSet=${dataSet}&period=${period}&orgUnit=${orgUnit}`
    )
    const values = {}
    for (const dv of json?.dataValues ?? []) {
        values[`${dv.dataElement}-${dv.categoryOptionCombo}`] = dv.value
    }
    return values
}
