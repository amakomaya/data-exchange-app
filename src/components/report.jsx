import { useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    NoticeBox,
    SingleSelectField,
    SingleSelectOption,
    Tag,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useEffect, useMemo, useState } from 'react'
import {
    fetchFacilities,
    fetchHmisForm,
    fetchHmisStatus,
    fetchHmisValues,
    fetchLocalValues,
    sendToHmis,
} from '../hmis/api.js'
import { fillForm, toDataValues } from '../hmis/mapping.js'
import { recentPeriods, toBs } from '../hmis/nepali.js'
import styles from './app.module.css'

const FACILITY_KEY = 'hmis-report:facility'

/** Runs `load` whenever deps change and ignores results of stale runs. */
const useAsync = (load, deps) => {
    const [state, setState] = useState({ loading: false })
    useEffect(() => {
        const promise = load()
        if (!promise) {
            setState({ loading: false })
            return undefined
        }
        let active = true
        setState({ loading: true })
        promise.then(
            (data) => active && setState({ data }),
            (error) => active && setState({ error })
        )
        return () => {
            active = false
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)
    return [state, setState]
}

const Loading = ({ text }) => (
    <div className={styles.loading}>
        <CircularLoader small />
        <span>{text}</span>
    </div>
)

Loading.propTypes = { text: PropTypes.string }

const DatasetGroup = ({ title, items, completed, selected, onSelect }) =>
    items.length === 0 ? null : (
        <div className={styles.group}>
            <div className={styles.groupTitle}>
                {title} <span className={styles.count}>{items.length}</span>
            </div>
            <ul className={styles.list}>
                {items.map((ds) => (
                    <li key={ds.id}>
                        <button
                            type="button"
                            className={
                                ds.id === selected
                                    ? styles.itemActive
                                    : styles.item
                            }
                            onClick={() => onSelect(ds.id)}
                        >
                            <span
                                className={
                                    completed?.[ds.id]
                                        ? styles.dotSent
                                        : styles.dot
                                }
                            />
                            <span className={styles.itemName}>
                                {ds.displayName}
                            </span>
                            {completed?.[ds.id] && (
                                <span className={styles.itemDate}>
                                    {toBs(completed[ds.id])}
                                </span>
                            )}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    )

DatasetGroup.propTypes = {
    items: PropTypes.array.isRequired,
    title: PropTypes.string.isRequired,
    onSelect: PropTypes.func.isRequired,
    completed: PropTypes.object,
    selected: PropTypes.string,
}

const ImportResult = ({ result, next, onNext }) => {
    const count = result.importCount ?? {}
    const conflicts = result.conflicts ?? []
    const ok = result.status === 'SUCCESS' && conflicts.length === 0
    return (
        <NoticeBox
            error={result.status === 'ERROR'}
            warning={!ok && result.status !== 'ERROR'}
            title={
                ok
                    ? i18n.t('Sent to HMIS')
                    : i18n.t('HMIS import: {{status}}', {
                          status: result.status,
                      })
            }
        >
            <div className={styles.result}>
                <span>
                    {i18n.t(
                        'Imported {{imported}} · Updated {{updated}} · Ignored {{ignored}}',
                        {
                            imported: count.imported ?? 0,
                            updated: count.updated ?? 0,
                            ignored: count.ignored ?? 0,
                        }
                    )}
                </span>
                {next && result.status !== 'ERROR' && (
                    <Button small primary onClick={onNext}>
                        {i18n.t('Next: {{name}}', {
                            name: next.displayName,
                            nsSeparator: '-:-',
                        })}
                    </Button>
                )}
            </div>
            {conflicts.length > 0 && (
                <ul className={styles.conflicts}>
                    {conflicts.slice(0, 10).map((c, i) => (
                        <li key={i}>{c.value}</li>
                    ))}
                </ul>
            )}
        </NoticeBox>
    )
}

ImportResult.propTypes = {
    result: PropTypes.object.isRequired,
    next: PropTypes.object,
    onNext: PropTypes.func,
}

export const Report = ({ session, roots }) => {
    const engine = useDataEngine()
    const { auth, dataSets } = session
    const periods = useMemo(() => recentPeriods(), [])

    const [facilityId, setFacilityId] = useState(
        () => localStorage.getItem(FACILITY_KEY) ?? ''
    )
    const [periodId, setPeriodId] = useState(periods[0].id)
    const [dataSetId, setDataSetId] = useState(null)
    const [sending, setSending] = useState(false)
    const [sendResult, setSendResult] = useState(null)
    const [sendError, setSendError] = useState(null)
    const [reload, setReload] = useState(0)

    const [facilities] = useAsync(() => fetchFacilities(engine, roots), [])
    const facility = facilities.data?.find((f) => f.id === facilityId)
    const period = periods.find((p) => p.id === periodId)

    // default facility: last used, otherwise the first
    useEffect(() => {
        if (facilities.data?.length && !facility) {
            setFacilityId(facilities.data[0].id)
        }
    }, [facilities.data, facility])

    const [status, setStatus] = useAsync(
        () =>
            facility &&
            fetchHmisStatus(auth, {
                code: facility.code,
                period: periodId,
                dataSets,
            }),
        [facility?.id, periodId]
    )
    const completed = status.data?.completed
    const notSent = dataSets.filter((ds) => !completed?.[ds.id])
    const sent = dataSets.filter((ds) => completed?.[ds.id])

    // start with the first data set not yet sent
    useEffect(() => {
        if (completed && !dataSetId) {
            setDataSetId((notSent[0] ?? dataSets[0]).id)
        }
    }, [completed, dataSetId, notSent, dataSets])

    const hmisOrgUnit = status.data?.orgUnit
    const [preview] = useAsync(
        () =>
            facility &&
            dataSetId &&
            hmisOrgUnit &&
            Promise.all([
                fetchLocalValues(engine, {
                    dataSet: dataSetId,
                    orgUnit: facility.id,
                    period,
                }),
                fetchHmisForm(auth, dataSetId),
                fetchHmisValues(auth, {
                    dataSet: dataSetId,
                    period: periodId,
                    orgUnit: hmisOrgUnit,
                }),
            ]).then(([values, html, hmisValues]) => ({
                values,
                ...(html ? fillForm(html, values, hmisValues) : { diff: 0 }),
            })),
        [facility?.id, periodId, dataSetId, hmisOrgUnit, reload]
    )

    useEffect(() => {
        setSendResult(null)
        setSendError(null)
    }, [facility?.id, periodId, dataSetId])

    const values = preview.data?.values ?? {}
    const valueCount = Object.keys(values).length
    const diff = preview.data?.diff ?? 0
    const sentDate = completed?.[dataSetId]
    const dataSet = dataSets.find((ds) => ds.id === dataSetId)
    const nextUnsent = notSent.find((ds) => ds.id !== dataSetId)
    const progress = dataSets.length ? (sent.length / dataSets.length) * 100 : 0

    const confirmAndSend = async () => {
        setSending(true)
        setSendResult(null)
        setSendError(null)
        try {
            const result = await sendToHmis(auth, {
                dataSet: dataSetId,
                period: periodId,
                orgUnit: status.data.orgUnit,
                dataValues: toDataValues(values),
            })
            setSendResult(result)
            if (result.status !== 'ERROR') {
                setReload((n) => n + 1)
                setStatus({
                    data: {
                        ...status.data,
                        completed: {
                            ...completed,
                            [dataSetId]: new Date().toISOString(),
                        },
                    },
                })
            }
        } catch (err) {
            setSendError(err.message)
        } finally {
            setSending(false)
        }
    }

    return (
        <div className={styles.report}>
            <div className={styles.toolbar}>
                <SingleSelectField
                    dense
                    label={i18n.t('Facility')}
                    selected={facility ? facilityId : ''}
                    loading={facilities.loading}
                    filterable={(facilities.data?.length ?? 0) > 8}
                    noMatchText={i18n.t('No match')}
                    onChange={({ selected }) => {
                        setFacilityId(selected)
                        setDataSetId(null)
                        localStorage.setItem(FACILITY_KEY, selected)
                    }}
                    className={styles.select}
                >
                    {(facilities.data ?? []).map((f) => (
                        <SingleSelectOption
                            key={f.id}
                            value={f.id}
                            label={f.displayName}
                        />
                    ))}
                </SingleSelectField>
                <SingleSelectField
                    dense
                    label={i18n.t('Month')}
                    selected={periodId}
                    onChange={({ selected }) => {
                        setPeriodId(selected)
                        setDataSetId(null)
                    }}
                    className={styles.selectSmall}
                >
                    {periods.map((p) => (
                        <SingleSelectOption
                            key={p.id}
                            value={p.id}
                            label={p.name}
                        />
                    ))}
                </SingleSelectField>
                <div className={styles.progress}>
                    <div className={styles.progressLabel}>
                        {completed ? (
                            <>
                                <strong>
                                    {sent.length} / {dataSets.length}
                                </strong>{' '}
                                {i18n.t('data sets sent for {{month}}', {
                                    month: period.name,
                                })}
                            </>
                        ) : (
                            i18n.t('Checking HMIS…')
                        )}
                    </div>
                    <div className={styles.bar}>
                        <div
                            className={styles.barFill}
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            </div>

            {facilities.error && (
                <NoticeBox error title={i18n.t('Could not load facilities')}>
                    {facilities.error.message}
                </NoticeBox>
            )}
            {facilities.data?.length === 0 && (
                <NoticeBox warning title={i18n.t('No facility')}>
                    {i18n.t(
                        'None of your organisation units has an HMIS code.'
                    )}
                </NoticeBox>
            )}
            {status.error && (
                <NoticeBox error title={i18n.t('HMIS')}>
                    {status.error.message}
                </NoticeBox>
            )}

            <div className={styles.body}>
                <aside className={styles.sidebar}>
                    {status.loading || facilities.loading ? (
                        <Loading text={i18n.t('Checking what is sent…')} />
                    ) : (
                        <>
                            <DatasetGroup
                                title={i18n.t('Not sent')}
                                items={notSent}
                                completed={completed}
                                selected={dataSetId}
                                onSelect={setDataSetId}
                            />
                            <DatasetGroup
                                title={i18n.t('Sent')}
                                items={sent}
                                completed={completed}
                                selected={dataSetId}
                                onSelect={setDataSetId}
                            />
                        </>
                    )}
                </aside>

                <main className={styles.card}>
                    {dataSet && facility ? (
                        <>
                            <header className={styles.cardHeader}>
                                <div className={styles.cardTitle}>
                                    <h2>{dataSet.displayName}</h2>
                                    <div className={styles.meta}>
                                        <span>{facility.displayName}</span>
                                        <span>{period.name}</span>
                                        {preview.data && (
                                            <span>
                                                {i18n.t('{{count}} values', {
                                                    count: valueCount,
                                                })}
                                            </span>
                                        )}
                                        {sentDate ? (
                                            <Tag positive>
                                                {i18n.t('Sent {{date}}', {
                                                    date: toBs(sentDate),
                                                })}
                                            </Tag>
                                        ) : (
                                            completed && (
                                                <Tag neutral>
                                                    {i18n.t('Not sent')}
                                                </Tag>
                                            )
                                        )}
                                    </div>
                                </div>
                                <Button
                                    primary
                                    onClick={confirmAndSend}
                                    loading={sending}
                                    disabled={
                                        sending ||
                                        preview.loading ||
                                        !status.data ||
                                        valueCount === 0
                                    }
                                >
                                    {sentDate
                                        ? i18n.t('Send again')
                                        : i18n.t('Confirm and Send')}
                                </Button>
                            </header>

                            <p className={styles.hint}>
                                {sentDate
                                    ? `यो महिनाको डाटा मिति ${toBs(
                                          sentDate
                                      )} मा पठाईसकेको छ । फेरि पठाउन "Send again" मा क्लिक गर्नुहोस् ।`
                                    : 'यो महिनाको डाटा हाल सम्म पठाइएको छैन । डाटा जाँच गरी "Confirm and Send" मा क्लिक गर्नुहोस् ।'}
                            </p>

                            {diff > 0 && (
                                <div className={styles.legend}>
                                    <span className={styles.legendLocal}>
                                        eHMIS
                                    </span>
                                    <span className={styles.legendHmis}>
                                        HMIS
                                    </span>
                                    <span className={styles.legendCount}>
                                        {i18n.t('{{count}} differ', {
                                            count: diff,
                                        })}
                                    </span>
                                </div>
                            )}

                            {sendResult && (
                                <ImportResult
                                    result={sendResult}
                                    next={nextUnsent}
                                    onNext={() => setDataSetId(nextUnsent.id)}
                                />
                            )}
                            {sendError && (
                                <NoticeBox error title={i18n.t('Not sent')}>
                                    {sendError}
                                </NoticeBox>
                            )}

                            <div className={styles.dataBox}>
                                {preview.loading ? (
                                    <Loading
                                        text={i18n.t(
                                            'Loading data from DHIS2 and the HMIS form…'
                                        )}
                                    />
                                ) : preview.error ? (
                                    <NoticeBox
                                        error
                                        title={i18n.t('Could not load data')}
                                    >
                                        {preview.error.message}
                                    </NoticeBox>
                                ) : valueCount === 0 ? (
                                    <div className={styles.empty}>
                                        {i18n.t(
                                            'No data found for {{month}}.',
                                            { month: period.name }
                                        )}
                                    </div>
                                ) : preview.data?.html ? (
                                    <div
                                        className={styles.form}
                                        dangerouslySetInnerHTML={{
                                            __html: preview.data.html,
                                        }}
                                    />
                                ) : (
                                    <div className={styles.empty}>
                                        {i18n.t(
                                            'This data set has no HMIS form to preview. {{count}} values are ready to send.',
                                            { count: valueCount }
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : status.error ||
                      facilities.error ||
                      facilities.data?.length === 0 ? (
                        <div className={styles.empty}>
                            {i18n.t('Fix the problem above to continue.')}
                        </div>
                    ) : (
                        <Loading text={i18n.t('Preparing…')} />
                    )}
                </main>
            </div>
        </div>
    )
}

Report.propTypes = {
    roots: PropTypes.array.isRequired,
    session: PropTypes.shape({
        auth: PropTypes.string,
        dataSets: PropTypes.array,
    }).isRequired,
}
