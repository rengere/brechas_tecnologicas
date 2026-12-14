import { createContext } from 'react'
import type { Answers, BlockAnswer, Metadata, Session } from '../types'

export type SaveStatus = 'ok' | 'reiniciada' | 'error'

export type Aviso = 'reiniciada' | null

export type Status = 'loading' | 'ready' | 'error'

export type LoginResult = { ok: true; metadata: Metadata } | { ok: false; error: string }

export interface SurveyContextValue {
	status: Status
	session: Session | null
	answers: Answers
	metadata: Metadata
	progress: number
	reload: () => void
	login: (codigo: string, nombre: string) => Promise<LoginResult>
	aviso: Aviso
	logout: (motivo?: 'reiniciada') => void
	saveBlock: (blockId: string, answer: BlockAnswer) => Promise<SaveStatus>
}

export const SurveyContext = createContext<SurveyContextValue | null>(null)
