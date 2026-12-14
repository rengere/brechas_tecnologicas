import { existsSync } from 'node:fs'
import path from 'node:path'
import type { Writable } from 'node:stream'
import PDFDocument from 'pdfkit'
import { ESTADO_TEXTO } from '../src/admin/types'
import { ORG_NAME, SURVEY_TITLE } from '../src/config'
import { formatValue } from '../src/lib/format'
import { isVisible } from '../src/lib/validation'
import { BLOCKS, PHASES, PHASE_ORDER } from '../src/survey'
import { buildComparison } from '../src/survey/comparacion'
import { TOTALES_POR_FASE } from '../src/survey/totales'
import type { Field, Item } from '../src/types'
import type { Fila } from './seguimiento.js'

const NAVY = '#182333'
const GREEN = '#27ae7a'
const ORANGE = '#fda12b'
const GREY = '#5d6676'
const LINE = '#d6dce5'
const SOFT = '#e9edf3'
const PHASE_COLOR = { actual: GREEN, faltante: ORANGE }

const MARGIN = 40
const LOGO = path.resolve(process.cwd(), 'public/images/logoGeresa.jpg')

const safe = (value: string) =>
	value
		.replace(/[\u202f\u00a0]/g, ' ')
		.replace(/[^\x20-\x7e\xa1-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\n]/g, '?')

function formatDate(iso: string | null | undefined): string {
	if (!iso) return '—'
	const parts = new Intl.DateTimeFormat('es-PE', {
		timeZone: 'America/Lima',
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).formatToParts(new Date(iso))
	const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
	return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`
}

const labelOf = (f: Field) => (f.section ? `${f.section}: ${f.label}` : f.label)

export function buildResumenPdf(fila: Fila, out: Writable) {
	const { est, survey, progreso } = fila
	const answers = survey?.answers ?? {}

	const doc = new PDFDocument({
		size: 'A4',
		margin: MARGIN,
		bufferPages: true,
		info: { Title: `Encuesta ${est.codigo}`, Author: ORG_NAME },
	})
	doc.pipe(out)

	const width = doc.page.width - MARGIN * 2
	const limit = () => doc.page.height - 60

	const ensure = (height: number) => {
		if (doc.y + height > limit()) doc.addPage()
	}

	const banner = (title: string, color: string, textColor = NAVY) => {
		ensure(46)
		const y = doc.y
		doc.rect(MARGIN, y, width, 24).fill(color)
		doc
			.fillColor(textColor)
			.font('Helvetica-Bold')
			.fontSize(11)
			.text(safe(title.toUpperCase()), MARGIN + 10, y + 7, { width: width - 20, lineBreak: false })
		doc.y = y + 34
		doc.x = MARGIN
	}

	const subheading = (title: string) => {
		ensure(70)
		const y = doc.y + 8
		doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(11.5).text(safe(title), MARGIN, y, { width })
		const lineY = doc.y + 3
		doc.moveTo(MARGIN, lineY).lineTo(MARGIN + width, lineY).lineWidth(1.2).strokeColor(NAVY).stroke()
		doc.y = lineY + 4
		doc.x = MARGIN
	}

	const row = (label: string, value: string) => {
		const labelWidth = 250
		const valueWidth = width - labelWidth - 10
		doc.font('Helvetica').fontSize(9.5)
		const labelHeight = doc.heightOfString(safe(label), { width: labelWidth })
		doc.font('Helvetica-Bold').fontSize(10)
		const valueHeight = doc.heightOfString(safe(value), { width: valueWidth })
		const height = Math.max(labelHeight, valueHeight) + 8
		ensure(height)
		const y = doc.y
		doc.font('Helvetica').fontSize(9.5).fillColor(GREY).text(safe(label), MARGIN, y + 4, { width: labelWidth })
		doc
			.font('Helvetica-Bold')
			.fontSize(10)
			.fillColor(NAVY)
			.text(safe(value), MARGIN + labelWidth + 10, y + 4, { width: valueWidth })
		doc.moveTo(MARGIN, y + height).lineTo(MARGIN + width, y + height).lineWidth(0.5).strokeColor(LINE).stroke()
		doc.y = y + height
		doc.x = MARGIN
	}

	const answerRows = (fields: Field[], values: Item) => {
		for (const f of fields) {
			if (isVisible(f, values)) row(labelOf(f), formatValue(f, values[f.id]))
		}
	}

	const tableRow = (cells: [string, string, string], options: { bold?: boolean; fill?: string } = {}) => {
		const numberWidth = 105
		const textWidth = width - numberWidth * 2
		ensure(22)
		const y = doc.y
		if (options.fill) doc.rect(MARGIN, y, width, 20).fill(options.fill)
		doc.fillColor(NAVY).font(options.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9.5)
		doc.text(safe(cells[0]), MARGIN + 8, y + 5, { width: textWidth - 8, lineBreak: false })
		doc.text(safe(cells[1]), MARGIN + textWidth, y + 5, { width: numberWidth - 10, align: 'right', lineBreak: false })
		doc.text(safe(cells[2]), MARGIN + textWidth + numberWidth, y + 5, {
			width: numberWidth - 10,
			align: 'right',
			lineBreak: false,
		})
		doc.moveTo(MARGIN, y + 20).lineTo(MARGIN + width, y + 20).lineWidth(0.5).strokeColor(LINE).stroke()
		doc.y = y + 20
		doc.x = MARGIN
	}

	let textX = MARGIN
	if (existsSync(LOGO)) {
		try {
			doc.image(LOGO, MARGIN, MARGIN, { fit: [90, 56] })
			textX = MARGIN + 104
		} catch {
			textX = MARGIN
		}
	}
	doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(15).text(ORG_NAME, textX, MARGIN + 2, { width: width - (textX - MARGIN) })
	doc.fillColor(GREY).font('Helvetica').fontSize(10.5).text(safe(SURVEY_TITLE), textX, doc.y + 1, { width: width - (textX - MARGIN) })
	doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(12).text('Resumen de la encuesta', textX, doc.y + 6, { width: width - (textX - MARGIN) })
	doc.y = Math.max(doc.y, MARGIN + 62) + 12
	doc.x = MARGIN

	banner('Establecimiento', SOFT)
	row('Código IPRESS', est.codigo)
	row('Establecimiento', est.nombre || '—')
	row('Categoría', est.categoria || '—')
	row('Provincia', est.provincia || '—')
	row('Distrito', est.distrito || '—')
	row('Red', est.red || '—')
	row('Microred', est.microred || '—')
	row('Jefe del establecimiento', survey?.encargado ?? '—')
	row('Estado', ESTADO_TEXTO[progreso.estado])
	row('Avance', `${progreso.completados} de ${progreso.total} bloques`)
	row('Fecha de inicio', formatDate(survey?.creadoEn))
	row('Última actividad', formatDate(survey?.actualizadoEn))
	if (progreso.finished) row('Fecha de finalización', formatDate(survey?.metadata.finishedAt))
	doc.moveDown(1)

	if (survey) {
		banner('Comparación por área', SOFT)
		tableRow(['Concepto', 'Actual', 'Faltante'], { bold: true })
		for (const group of buildComparison(answers)) {
			ensure(70)
			tableRow([group.title, '', ''], { bold: true, fill: '#f4f6f9' })
			for (const r of group.rows) {
				tableRow([r.label, formatValue(r.actualField, r.actual), formatValue(r.faltanteField, r.faltante)])
			}
		}
		doc.moveDown(1)
	}

	for (const phase of PHASE_ORDER) {
		banner(PHASES[phase].title, PHASE_COLOR[phase])
		if (progreso.finished) {
			for (const t of TOTALES_POR_FASE[phase](answers)) row(t.label, t.value.toLocaleString('es-PE'))
			doc.moveDown(0.5)
		}
		for (const block of BLOCKS.filter((b) => b.phase === phase)) {
			subheading(block.title)
			const answer = answers[block.id]
			if (!answer) {
				row('Bloque', 'Sin responder')
				continue
			}
			if (block.fields.length > 0) answerRows(block.fields, answer.values)
			if (block.repeat) {
				answerRows([block.repeat.gate], answer.values)
				;(answer.items ?? []).forEach((item, i) => {
					ensure(40)
					doc.fillColor(GREY).font('Helvetica-Bold').fontSize(10).text(`${block.repeat?.itemTitle} ${i + 1}`, MARGIN, doc.y + 6)
					doc.x = MARGIN
					answerRows(block.repeat?.fields ?? [], item)
				})
			}
		}
		doc.moveDown(1)
	}

	const range = doc.bufferedPageRange()
	const stamp = `Generado el ${formatDate(new Date().toISOString())}`
	for (let i = range.start; i < range.start + range.count; i++) {
		doc.switchToPage(i)
		doc.page.margins.bottom = 0
		doc
			.font('Helvetica')
			.fontSize(8)
			.fillColor(GREY)
			.text(
				safe(`IPRESS ${est.codigo} · ${est.nombre} · Página ${i + 1} de ${range.count} · ${stamp}`),
				MARGIN,
				doc.page.height - 30,
				{ width, align: 'center', lineBreak: false },
			)
	}
	doc.end()
}
