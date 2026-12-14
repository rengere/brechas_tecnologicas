import { Download, RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { saveBlob, today } from '../lib/download'
import type { Estado } from '../types'
import { descargarUnificado, listarEstablecimientos, reiniciarEstablecimientos } from './api'
import EstadoBadge from './EstadoBadge'
import { formatDate } from './format'
import { ESTADO_TEXTO, type FilaSeguimiento } from './types'
import { useAdmin } from './useAdmin'

type Filtro = Estado | 'todos'

const FILTROS: { id: Filtro; label: string }[] = [
	{ id: 'todos', label: 'Todos' },
	{ id: 'completada', label: 'Completadas' },
	{ id: 'en_curso', label: 'En curso' },
	{ id: 'pendiente', label: 'Sin iniciar' },
]

const norm = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()

export default function SeguimientoPage() {
	const { call } = useAdmin()
	const [rows, setRows] = useState<FilaSeguimiento[] | null>(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [query, setQuery] = useState('')
	const [filtro, setFiltro] = useState<Filtro>('todos')
	const [descargando, setDescargando] = useState<'completadas' | 'todas' | null>(null)
	const [seleccion, setSeleccion] = useState<Set<string>>(new Set())
	const [confirmando, setConfirmando] = useState(false)
	const [limpiando, setLimpiando] = useState(false)

	useEffect(() => {
		document.title = 'Seguimiento de establecimientos · Panel de administración'
		call(listarEstablecimientos)
			.then(setRows)
			.catch(() => setError('No se pudo cargar la lista de establecimientos.'))
	}, [call])

	const indexed = useMemo(
		() =>
			(rows ?? []).map((r) => ({
				r,
				text: norm(
					[
						r.codigo,
						r.nombre,
						r.provincia,
						r.distrito,
						r.microred,
						r.red,
						r.categoria,
						r.encargado ?? '',
						ESTADO_TEXTO[r.estado],
					].join(' '),
				),
			})),
		[rows],
	)

	const searched = useMemo(() => {
		const terms = norm(query).split(/\s+/).filter(Boolean)
		return indexed.filter((x) => terms.every((t) => x.text.includes(t))).map((x) => x.r)
	}, [indexed, query])

	const filtered = filtro === 'todos' ? searched : searched.filter((r) => r.estado === filtro)
	const count = (f: Filtro) =>
		f === 'todos' ? searched.length : searched.filter((r) => r.estado === f).length
	const completadas = filtered.filter((r) => r.estado === 'completada').length

	const seleccionados = filtered.filter((r) => seleccion.has(r.codigo))
	const todosMarcados = filtered.length > 0 && seleccionados.length === filtered.length

	const alternar = (codigo: string) =>
		setSeleccion((prev) => {
			const next = new Set(prev)
			if (next.has(codigo)) next.delete(codigo)
			else next.add(codigo)
			return next
		})

	const alternarTodos = () =>
		setSeleccion(todosMarcados ? new Set() : new Set(filtered.map((r) => r.codigo)))

	const descargar = async (modo: 'completadas' | 'todas') => {
		setError('')
		setDescargando(modo)
		try {
			const blob = await call((t) => descargarUnificado(t, modo, filtered.map((r) => r.codigo)))
			saveBlob(blob, `encuesta-${modo}-${today()}.xlsx`)
		} catch {
			setError('No se pudo generar el Excel. Inténtalo otra vez.')
		} finally {
			setDescargando(null)
		}
	}

	const cancelar = useCallback(() => setConfirmando(false), [])

	const limpiar = async () => {
		setError('')
		setAviso('')
		setLimpiando(true)
		try {
			const res = await call((t) =>
				reiniciarEstablecimientos(t, seleccionados.map((r) => r.codigo)),
			)
			setRows(await call(listarEstablecimientos))
			setSeleccion(new Set())
			setAviso(
				res.reiniciados === 1
					? 'Se limpiaron los datos de 1 establecimiento.'
					: `Se limpiaron los datos de ${res.reiniciados} establecimientos.`,
			)
		} catch {
			setError('No se pudieron limpiar los datos. Inténtalo otra vez.')
		} finally {
			setLimpiando(false)
			setConfirmando(false)
		}
	}

	return (
		<div className="admin-page">
			<header className="admin-page__header">
				<h1>Seguimiento de establecimientos</h1>
				<p>
					Busca un establecimiento para ver en qué parte de la encuesta se quedó y descargar sus
					respuestas.
				</p>
			</header>

			<div className="admin-toolbar">
				<label className="search">
					<Search size={18} aria-hidden="true" />
					<input
						className="input"
						type="search"
						placeholder="Buscar por código, nombre, categoría, provincia, distrito, microred, red o jefe"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						aria-label="Buscar establecimientos"
					/>
				</label>

				<div className="chips" role="group" aria-label="Filtrar por estado">
					{FILTROS.map((f) => (
						<button
							key={f.id}
							type="button"
							className={`chip ${filtro === f.id ? 'is-active' : ''}`}
							aria-pressed={filtro === f.id}
							onClick={() => setFiltro(f.id)}
						>
							{f.label}
							<span className="chip__count">{rows ? count(f.id) : '…'}</span>
						</button>
					))}
				</div>

				<div className="admin-toolbar__downloads">
					<button
						type="button"
						className="btn btn--primary"
						disabled={completadas === 0 || descargando !== null}
						onClick={() => descargar('completadas')}
					>
						<Download size={18} />
						{descargando === 'completadas' ? 'Generando…' : `Descargar completadas (${completadas})`}
					</button>
					<button
						type="button"
						className="btn btn--outline"
						disabled={filtered.length === 0 || descargando !== null}
						onClick={() => descargar('todas')}
					>
						<Download size={18} />
						{descargando === 'todas'
							? 'Generando…'
							: `Descargar todo, incluso vacíos (${filtered.length})`}
					</button>
				</div>
				<p className="admin-toolbar__note">
					Los Excel incluyen solo lo que muestra la lista con la búsqueda y el filtro actuales.
				</p>
			</div>

			{error && (
				<p className="block__alert" role="alert">
					{error}
				</p>
			)}

			{aviso && (
				<p className="admin-ok" role="status">
					{aviso}
				</p>
			)}

			{seleccionados.length > 0 && (
				<div className="selection-bar" role="region" aria-label="Acciones sobre lo seleccionado">
					<span>
						<strong>{seleccionados.length}</strong>{' '}
						{seleccionados.length === 1 ? 'seleccionado' : 'seleccionados'}
					</span>
					<div className="selection-bar__actions">
						<button type="button" className="btn btn--outline" onClick={() => setSeleccion(new Set())}>
							Quitar selección
						</button>
						<button type="button" className="btn btn--danger" onClick={() => setConfirmando(true)}>
							<RotateCcw size={18} />
							Limpiar datos
						</button>
					</div>
				</div>
			)}

			{rows === null && !error && (
				<div className="state" role="status">
					<span className="spinner" aria-hidden="true" />
					Cargando establecimientos…
				</div>
			)}

			{rows !== null && filtered.length === 0 && (
				<p className="empty">
					{rows.length === 0
						? 'No hay establecimientos. Agrégalos en backend/data/establecimientos.json.'
						: 'Ningún establecimiento coincide con la búsqueda.'}
				</p>
			)}

			{filtered.length > 0 && (
				<div className="admin-table-wrap">
					<table className="admin-table">
						<thead>
							<tr>
								<th className="admin-table__check">
									<input
										type="checkbox"
										aria-label="Seleccionar todos los que se muestran"
										checked={todosMarcados}
										ref={(el) => {
											if (el) el.indeterminate = seleccionados.length > 0 && !todosMarcados
										}}
										onChange={alternarTodos}
									/>
								</th>
								<th>Código</th>
								<th>Establecimiento</th>
								<th>Provincia</th>
								<th>Distrito</th>
								<th>Microred</th>
								<th>Red</th>
								<th>Categoría</th>
								<th>Estado</th>
								<th>Avance</th>
								<th>Última actividad</th>
								<th>
									<span className="sr-only">Acciones</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{filtered.map((r) => {
								const marcado = seleccion.has(r.codigo)
								return (
									<tr key={r.codigo} className={marcado ? 'is-selected' : undefined}>
										<td className="admin-table__check">
											<input
												type="checkbox"
												aria-label={`Seleccionar ${r.nombre}`}
												checked={marcado}
												onChange={() => alternar(r.codigo)}
											/>
										</td>
										<td className="admin-table__code">{r.codigo}</td>
										<td>
											<strong>{r.nombre}</strong>
											{r.encargado && <small>Jefe: {r.encargado}</small>}
										</td>
										<td>{r.provincia}</td>
										<td>{r.distrito}</td>
										<td>{r.microred}</td>
										<td>{r.red}</td>
										<td>{r.categoria || '—'}</td>
										<td>
											<EstadoBadge estado={r.estado} />
										</td>
										<td>
											<div
												className="mini-progress"
												title={r.actual ? `Va en: ${r.actual}` : undefined}
											>
												<div className="mini-progress__track">
													<div
														className="mini-progress__fill"
														style={{ width: `${(r.completados / r.total) * 100}%` }}
													/>
												</div>
												<span>
													{r.completados}/{r.total}
												</span>
											</div>
										</td>
										<td>{formatDate(r.actualizadoEn)}</td>
										<td>
											<Link
												className="icon-btn"
												to={`/panel_admin/establecimiento/${r.codigo}`}
											>
												Ver respuestas
											</Link>
										</td>
									</tr>
								)
							})}
						</tbody>
					</table>
				</div>
			)}

			{confirmando && (
				<ConfirmDialog
					title={`¿Limpiar los datos de ${seleccionados.length} ${seleccionados.length === 1 ? 'establecimiento' : 'establecimientos'}?`}
					confirmLabel="Sí, limpiar"
					busy={limpiando}
					onConfirm={limpiar}
					onCancel={cancelar}
				>
					<p>
						Se eliminarán sus respuestas y volverán a «Sin iniciar». Los establecimientos no se borran
						de la lista.
					</p>
					{seleccionados.length <= 5 && (
						<ul>
							{seleccionados.map((r) => (
								<li key={r.codigo}>
									<strong>{r.codigo}</strong> · {r.nombre}
								</li>
							))}
						</ul>
					)}
					<p>
						<strong>Esta acción no se puede deshacer.</strong>
					</p>
				</ConfirmDialog>
			)}
		</div>
	)
}
