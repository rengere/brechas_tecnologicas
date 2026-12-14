import { createContext } from 'react'

export type AdminStatus = 'checking' | 'ready'

export type AdminLoginResult = { ok: true } | { ok: false; error: string }

export interface AdminContextValue {
	status: AdminStatus
	usuario: string | null
	token: string | null
	login: (usuario: string, password: string) => Promise<AdminLoginResult>
	startSession: (token: string, usuario: string) => void
	logout: () => void
	call: <T>(fn: (token: string) => Promise<T>) => Promise<T>
}

export const AdminContext = createContext<AdminContextValue | null>(null)
