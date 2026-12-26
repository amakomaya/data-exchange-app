import { useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { Button } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { loginHmis } from '../hmis/api.js'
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
        <div className={styles.loginPage}>
            <form className={styles.login} onSubmit={submit}>
                <Logo size={44} />
                <h2>{i18n.t('Sign in to HMIS')}</h2>
                <input
                    className={styles.loginInput}
                    placeholder={i18n.t('Username')}
                    aria-label={i18n.t('Username')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    autoFocus={!username}
                />
                <input
                    className={styles.loginInput}
                    type="password"
                    placeholder={i18n.t('Password')}
                    aria-label={i18n.t('Password')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    autoFocus={!!username}
                />
                {error && <p className={styles.loginError}>{error}</p>}
                <Button
                    primary
                    large
                    type="submit"
                    loading={loading}
                    disabled={!username || !password || loading}
                    className={styles.loginButton}
                >
                    {i18n.t('Sign in')}
                </Button>
            </form>
        </div>
    )
}

Login.propTypes = {
    onLogin: PropTypes.func.isRequired,
}
