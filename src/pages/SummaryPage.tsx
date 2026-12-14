import { FileDown } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { requestBlob } from '../api/client'
import { Comparison, PhaseSections } from '../components/summary/SummaryParts'
import { useSurvey } from '../context/useSurvey'
import { saveBlob } from '../lib/download'
import { resumeTarget } from '../lib/navigation'
import { validateBlock } from '../lib/validation'
import { BLOCKS } from '../survey'

export default function SummaryPage() {
	const { session, metadata, answers } = useSurvey()
	const [descargando, setDescargando] = useState(false)
	const [error, setError] = useState('')
	if (!session) return <Navigate to="/ingreso" replace />
	if (!metadata.finished) return <Navigate to={resumeTarget(metadata)} replace />

	const descargarPdf = async () => {
		setError('')
		setDescargando(true)
		try {
			saveBlob(await requestBlob(`/encuesta/${session.ipress}/pdf`), `encuesta-${session.ipress}.pdf`)
		} catch {
			setError('No se pudo generar el PDF. Inténtalo otra vez.')
		} finally {
			setDescargando(false)
		}
	}

	const invalid = BLOCKS.filter(
		(b) => answers[b.id] && Object.keys(validateBlock(b, answers[b.id], answers)).length > 0,
	)

	return (
		<div className="summary">
			<div className="summary__toolbar">
				<button type="button" className="btn btn--outline" disabled={descargando} onClick={descargarPdf}>
					<FileDown size={18} />
					{descargando ? 'Generando PDF…' : 'Descargar PDF'}
				</button>
			</div>
			{error && (
				<p className="block__alert" role="alert">
					{error}
				</p>
			)}

			<header className="block__header">
				<p className="block__eyebrow">
					IPRESS {session.ipress}
					{session.establecimiento ? ` · ${session.establecimiento.nombre}` : ''} · {session.encargado}
				</p>
				<h1>Encuesta completada</h1>
				<p>Gracias por tu tiempo. Estas son tus respuestas y los totales calculados a partir de ellas.</p>
			</header>

			{invalid.length > 0 && (
				<div className="block__alert" role="alert">
					Algunas respuestas ya no son consistentes entre sí. Revisa:{' '}
					{invalid.map((b, i) => (
						<span key={b.id}>
							{i > 0 && ', '}
							<Link to={`/encuesta/${b.id}`}>{b.title}</Link>
						</span>
					))}
					.
				</div>
			)}

			<Comparison answers={answers} />
			<PhaseSections answers={answers} editable totals />
		</div>
	)
}
