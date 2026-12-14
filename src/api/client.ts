import { API_BASE } from '../config'
import type { SaveBlockPayload, SaveBlockResult, SurveyFile } from '../types'

export class ApiError extends Error {
	readonly status: number
	readonly code: string

	constructor(status: number, code: string) {
		super(code)
		this.status = status
		this.code = code
	}
}

async function send(path: string, init?: RequestInit): Promise<Response> {
	const res = await fetch(`${API_BASE}${path}`, init)
	if (!res.ok) {
		let code = 'servidor_no_disponible'
		try {
			const body = (await res.json()) as { error?: string }
			if (body.error) code = body.error
		} catch {
		}
		throw new ApiError(res.status, code)
	}
	return res
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
	return (await (await send(path, init)).json()) as T
}

export async function requestBlob(path: string, init?: RequestInit): Promise<Blob> {
	return (await send(path, init)).blob()
}

export const jsonInit = (
	method: string,
	body: unknown,
	headers?: Record<string, string>,
): RequestInit => ({
	method,
	headers: { 'Content-Type': 'application/json', ...headers },
	body: JSON.stringify(body),
})

export const authenticate = (codigo: string, nombre: string) =>
	request<{ survey: SurveyFile; nuevo: boolean }>('/auth', jsonInit('POST', { codigo, nombre }))

export const loadSurvey = (codigo: string) =>
	request<SurveyFile>(`/encuesta/${encodeURIComponent(codigo)}`)

export const saveSurvey = (codigo: string, payload: SaveBlockPayload) =>
	request<SaveBlockResult>(`/encuesta/${encodeURIComponent(codigo)}`, jsonInit('PUT', payload))
