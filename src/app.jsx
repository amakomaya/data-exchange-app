import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CenteredContent,
    CircularLoader,
    CssVariables,
    NoticeBox,
} from '@dhis2/ui'
import React, { useState } from 'react'
import styles from './components/app.module.css'
import { Login } from './components/login.jsx'
import { Logo } from './components/logo.jsx'
import { Report } from './components/report.jsx'

const SESSION_KEY = 'hmis-report:session'

const meQuery = {
    me: { resource: 'me', params: { fields: 'organisationUnits[id]' } },
}

const readSession = () => {
    try {
        return JSON.parse(sessionStorage.getItem(SESSION_KEY))
    } catch {
        return null
    }
}

const App = () => {
    const { data, loading, error } = useDataQuery(meQuery)
    // kept for this browser tab only; cleared when the tab is closed
    const [session, setSession] = useState(readSession)

    const login = (s) => {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(s))
        setSession(s)
    }
    const logout = () => {
        sessionStorage.removeItem(SESSION_KEY)
        setSession(null)
    }

    return (
        <div className={styles.page}>
            <CssVariables colors spacers elevations />
            <div className={styles.topbar}>
                <div className={styles.brand}>
                    <Logo size={28} />
                    <h1>{i18n.t('HMIS Report')}</h1>
                </div>
                {session && (
                    <div className={styles.user}>
                        <span>
                            {i18n.t('HMIS: {{name}}', {
                                name: session.displayName,
                                nsSeparator: '-:-',
                            })}
                        </span>
                        <Button small secondary onClick={logout}>
                            {i18n.t('Sign out')}
                        </Button>
                    </div>
                )}
            </div>
            {loading ? (
                <CenteredContent>
                    <CircularLoader />
                </CenteredContent>
            ) : error ? (
                <NoticeBox error title={i18n.t('Could not load user')}>
                    {error.message}
                </NoticeBox>
            ) : session ? (
                <Report session={session} roots={data.me.organisationUnits} />
            ) : (
                <Login onLogin={login} />
            )}
        </div>
    )
}

export const AppWrapper = App
