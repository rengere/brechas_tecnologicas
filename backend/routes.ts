import { Router } from 'express'
import { BLOCKS } from '../src/survey'
import { describeProgress, firstIncompleteIndex } from '../src/survey/progreso'
import type { BlockAnswer, SurveyFile } from '../src/types'
import { buildResumenPdf } from './pdf.js'
import { buildFila } from './seguimiento.js'
import {
	enqueue,
	findEstablecimiento,
	normalizeCodigo,
	readSurvey,
	setEstado,
	writeSurvey,
	type Establecimiento,
} from './storage.js'

export const router = Router()

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v)

const withEstablecimiento = (survey: SurveyFile, est: Establecimiento): SurveyFile => ({
	...survey,
	establecimiento: est,
})

router.post('/auth', async (req, res) => {
	const body = (req.body ?? {}) as Record<string, unknown>
	const codigo = normalizeCodigo(body.codigo)
	const nombre = typeof body.nombre === 'string' ? body.nombre.trim().replace(/\s+/g, ' ') : ''

	if (!codigo) return void res.status(400).json({ error: 'codigo_invalido' })
	if (nombre.length < 3 || nombre.length > 120) {
		return void res.status(400).json({ error: 'nombre_invalido' })
	}

	try {
		const result = await enqueue(async () => {
			const est = await findEstablecimiento(codigo)
			if (!est) return null

			const now = new Date().toISOString()
			let survey = await readSurvey(codigo)
			const nuevo = !survey

			if (!survey) {
				survey = {
					ipress: codigo,
					encargado: nombre,
					creadoEn: now,
					actualizadoEn: now,
					metadata: { started: true, startedAt: now },
					answers: {},
				}
				await writeSurvey(codigo, survey)
				await setEstado(codigo, 'en_curso')
			} else if (survey.encargado !== nombre) {
				survey.encargado = nombre
				survey.actualizadoEn = now
				await writeSurvey(codigo, survey)
			}
			return { survey: withEstablecimiento(survey, est), nuevo }
		})

		if (!result) return void res.status(404).json({ error: 'codigo_no_registrado' })
		res.json(result)
	} catch (err) {
		console.error(err)
		res.status(500).json({ error: 'error_servidor' })
	}
})

router.get('/encuesta/:codigo', async (req, res) => {
	const codigo = normalizeCodigo(req.params.codigo)
	if (!codigo) return void res.status(400).json({ error: 'codigo_invalido' })
	try {
		const [survey, est] = await Promise.all([readSurvey(codigo), findEstablecimiento(codigo)])
		if (!survey || !est) return void res.status(404).json({ error: 'encuesta_no_encontrada' })
		res.json(withEstablecimiento(survey, est))
	} catch (err) {
		console.error(err)
		res.status(500).json({ error: 'error_servidor' })
	}
})

const isBlockAnswer = (v: unknown): v is BlockAnswer =>
	isObject(v) &&
	isObject(v.values) &&
	(v.items === undefined || (Array.isArray(v.items) && v.items.every(isObject)))

router.put('/encuesta/:codigo', async (req, res) => {
	const codigo = normalizeCodigo(req.params.codigo)
	if (!codigo) return void res.status(400).json({ error: 'codigo_invalido' })

	const { blockId, answer } = (req.body ?? {}) as Record<string, unknown>
	const block = BLOCKS.find((b) => b.id === blockId)
	if (!block || !isBlockAnswer(answer)) return void res.status(400).json({ error: 'cuerpo_invalido' })

	try {
		const updated = await enqueue(async () => {
			const survey = await readSurvey(codigo)
			if (!survey) return null

			const now = new Date().toISOString()
			const completedBlocks = Array.from(new Set([...(survey.metadata.completedBlocks ?? []), block.id]))
			const currentBlock = firstIncompleteIndex(completedBlocks)
			const finished = currentBlock >= BLOCKS.length

			const next: SurveyFile = {
				...survey,
				answers: { ...survey.answers, [block.id]: answer },
				metadata: {
					...survey.metadata,
					started: true,
					completedBlocks,
					currentBlock,
					finished,
					finishedAt: finished ? (survey.metadata.finishedAt ?? now) : null,
					lastBlock: block.id,
					updatedAt: now,
				},
				actualizadoEn: now,
			}
			await writeSurvey(codigo, next)
			await setEstado(codigo, describeProgress(next.metadata, true).estado)
			return next
		})
		if (!updated) return void res.status(404).json({ error: 'encuesta_no_encontrada' })
		res.json({ ok: true, answers: updated.answers, metadata: updated.metadata })
	} catch (err) {
		console.error(err)
		res.status(500).json({ error: 'error_servidor' })
	}
})

router.get('/encuesta/:codigo/pdf', async (req, res) => {
	const codigo = normalizeCodigo(req.params.codigo)
	if (!codigo) return void res.status(400).json({ error: 'codigo_invalido' })
	try {
		const [survey, est] = await Promise.all([readSurvey(codigo), findEstablecimiento(codigo)])
		if (!survey || !est) return void res.status(404).json({ error: 'encuesta_no_encontrada' })
		res.setHeader('Content-Type', 'application/pdf')
		res.setHeader('Content-Disposition', `attachment; filename="encuesta-${codigo}.pdf"`)
		buildResumenPdf(buildFila(est, survey), res)
	} catch (err) {
		console.error(err)
		if (res.headersSent) res.destroy()
		else res.status(500).json({ error: 'error_servidor' })
	}
})
