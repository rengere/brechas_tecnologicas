import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { adminLogin, adminSession, readToken, storeToken } from './api'
import { AdminContext, type AdminContextValue, type AdminLoginResult, type AdminStatus } from './context'

export function AdminProvider({ children }: { children: ReactNode }) {
	const [status, setStatus] = useState<AdminStatus>(() => (readToken() ? 'checking' : 'ready'))
	const [usuario, setUsuario] = useState<string | null>(null)
	const [token, setToken] = useState<string | null>(null)

	useEffect(() => {
		const stored = readToken()
		if (!stored) return
		adminSession(stored)
			.then((s) => {
				setToken(stored)
				setUsuario(s.usuario)
			})
			.catch(() => storeToken(null))
			.finally(() => setStatus('ready'))
	}, [])

	const startSession = useCallback((newToken: string, name: string) => {
		storeToken(newToken)
		setToken(newToken)
		setUsuario(name)
	}, [])

	const logout = useCallback(() => {
		storeToken(null)
		setToken(null)
		setUsuario(null)
	}, [])

	const login = useCallback(
		async (user: string, password: string): Promise<AdminLoginResult> => {
			try {
				const res = await adminLogin(user, password)
				startSession(res.token, res.usuario)
				return { ok: true }
			} catch (err) {
				return { ok: false, error: err instanceof ApiError ? err.code : 'servidor_no_disponible' }
			}
		},
		[startSession],
	)

	const call = useCallback(
		async <T,>(fn: (t: string) => Promise<T>): Promise<T> => {
			if (!token) throw new ApiError(401, 'no_autorizado')
			try {
				return await fn(token)
			} catch (err) {
				if (err instanceof ApiError && err.status === 401) logout()
				throw err
			}
		},
		[token, logout],
	)

	const value = useMemo<AdminContextValue>(
		() => ({ status, usuario, token, login, startSession, logout, call }),
		[status, usuario, token, login, startSession, logout, call],
	)
	return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}
