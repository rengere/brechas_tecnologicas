import { useContext } from 'react'
import { AdminContext } from './context'

export function useAdmin() {
	const ctx = useContext(AdminContext)
	if (!ctx) throw new Error('useAdmin debe usarse dentro de <AdminProvider>')
	return ctx
}
