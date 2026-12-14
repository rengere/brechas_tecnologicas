import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, authenticate, loadSurvey, saveSurvey } from '../api/client'
import { SESSION_KEY } from '../config'
import { deceptiveProgress } from '../lib/progress'
import { BLOCKS, TOTAL_BLOCKS } from '../survey'
import { firstIncompleteIndex } from '../survey/progreso'
import type { Answers, BlockAnswer, Metadata, Session, SurveyFile } from '../types'
import {
	SurveyContext,
	type Aviso,
	type LoginResult,
	type SaveStatus,
	type Status,
	type SurveyContextValue,
} from './context'

const emptyMetadata = (): Metadata => ({
	started: false,
	finished: false,
	completedBlocks: [],
	currentBlock: 0,
	lastBlock: null,
	startedAt: null,
	updatedAt: null,
	finishedAt: null,
})

const mergeMetadata = (partial: Partial<Metadata> | undefined): Metadata => {
	const merged = { ...emptyMetadata(), ...(partial ?? {}) }
	const known = new Set(BLOCKS.map((b) => b.id))
	const completedBlocks = merged.completedBlocks.filter((id) => known.has(id))
	const currentBlock = firstIncompleteIndex(completedBlocks)
	return { ...merged, completedBlocks, currentBlock, finished: currentBlock >= TOTAL_BLOCKS }
}

function readStoredIpress(): string | null {
	try {
		const raw = localStorage.getItem(SESSION_KEY)
		const parsed = raw ? (JSON.parse(raw) as { ipress?: unknown }) : null
		return typeof parsed?.ipress === 'string' ? parsed.ipress : null
	} catch {
		return null
	}
}

function storeSession(session: Session | null) {
	try {
		if (session) localStorage.setItem(SESSION_KEY, JSON.stringify({ ipress: session.ipress }))
		else localStorage.removeItem(SESSION_KEY)
	} catch {
		return
	}
}

export function SurveyProvider({ children }: { children: ReactNode }) {
	const [status, setStatus] = useState<Status>(() => (readStoredIpress() ? 'loading' : 'ready'))
	const [session, setSession] = useState<Session | null>(null)
	const [answers, setAnswers] = useState<Answers>({})
	const [metadata, setMetadata] = useState<Metadata>(emptyMetadata)
	const [attempt, setAttempt] = useState(0)
	const [aviso, setAviso] = useState<Aviso>(null)

	const applySurvey = useCallback((survey: SurveyFile) => {
		setSession({
			ipress: survey.ipress,
			encargado: survey.encargado,
			establecimiento: survey.establecimiento,
		})
		setAnswers(survey.answers ?? {})
		setMetadata(mergeMetadata(survey.metadata))
	}, [])

	useEffect(() => {
		let cancelled = false
		const stored = readStoredIpress()
		if (!stored) return
		loadSurvey(stored)
			.then((survey) => {
				if (cancelled) return
				applySurvey(survey)
				setStatus('ready')
			})
			.catch((err) => {
				if (cancelled) return
				if (err instanceof ApiError && err.status === 404) {
					storeSession(null)
					setStatus('ready')
				} else {
					setStatus('error')
				}
			})
		return () => {
			cancelled = true
		}
	}, [attempt, applySurvey])

	const reload = useCallback(() => {
		setStatus('loading')
		setAttempt((n) => n + 1)
	}, [])

	const login = useCallback(
		async (codigo: string, nombre: string): Promise<LoginResult> => {
			setAviso(null)
			try {
				const { survey } = await authenticate(codigo, nombre)
				applySurvey(survey)
				storeSession({ ipress: survey.ipress, encargado: survey.encargado })
				return { ok: true, metadata: mergeMetadata(survey.metadata) }
			} catch (err) {
				return { ok: false, error: err instanceof ApiError ? err.code : 'red' }
			}
		},
		[applySurvey],
	)

	const logout = useCallback((motivo?: 'reiniciada') => {
		storeSession(null)
		setSession(null)
		setAnswers({})
		setMetadata(emptyMetadata())
		setAviso(motivo ?? null)
	}, [])

	const saveBlock = useCallback(
		async (blockId: string, answer: BlockAnswer): Promise<SaveStatus> => {
			if (!session) return 'error'
			try {
				const result = await saveSurvey(session.ipress, { blockId, answer })
				setAnswers(result.answers)
				setMetadata(mergeMetadata(result.metadata))
				return 'ok'
			} catch (err) {
				return err instanceof ApiError && err.status === 404 ? 'reiniciada' : 'error'
			}
		},
		[session],
	)

	const value = useMemo<SurveyContextValue>(
		() => ({
			status,
			session,
			answers,
			metadata,
			progress: deceptiveProgress(metadata.completedBlocks.length, TOTAL_BLOCKS),
			reload,
			aviso,
			login,
			logout,
			saveBlock,
		}),
		[status, session, answers, metadata, reload, aviso, login, logout, saveBlock],
	)

	return <SurveyContext.Provider value={value}>{children}</SurveyContext.Provider>
}
