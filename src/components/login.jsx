import { useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { Button, InputField, NoticeBox } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { loginHmis } from '../hmis/api.js'
import { HMIS_URL } from '../hmis/constants.js'
import styles from './app.module.css'
import { Logo } from './logo.jsx'

const USERNAME_KEY = 'hmis-report:username'

export const Login = ({ onLogin }) => {
    const engine = useDataEngine()
    const [username, setUsername] = useState(
        () => localStorage.getItem(USERNAME_KEY) ?? ''
    )
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const submit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError(null)
        try {
            const session = await loginHmis(engine, username.trim(), password)
            localStorage.setItem(USERNAME_KEY, username.trim())
            onLogin(session)
        } catch (err) {
            setError(err.message)
            setLoading(false)
        }
    }

    return (
        <form className={styles.login} onSubmit={submit}>
            <div className={styles.loginHead}>
                <Logo size={52} />
                <h2>{i18n.t('Sign in to HMIS')}</h2>
                <p className={styles.muted}>{HMIS_URL}</p>
            </div>
            {error && (
                <NoticeBox error title={i18n.t('Could not sign in')}>
                    {error}
                </NoticeBox>
            )}
            <InputField
                label={i18n.t('HMIS username')}
                value={username}
                onChange={({ value }) => setUsername(value)}
                autoComplete="username"
            />
            <InputField
                label={i18n.t('HMIS password')}
                type="password"
                value={password}
                onChange={({ value }) => setPassword(value)}
                autoComplete="current-password"
            />
            <Button
                primary
                type="submit"
                loading={loading}
                disabled={!username || !password || loading}
            >
                {i18n.t('Sign in')}
            </Button>
        </form>
    )
}

Login.propTypes = {
    onLogin: PropTypes.func.isRequired,
}
