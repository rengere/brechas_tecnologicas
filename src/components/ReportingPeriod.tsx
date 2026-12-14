import { DIAS_DEL_PERIODO, descomponer, estadoPeriodo, fechaDeHoy } from '../lib/periodos'
import { useNow } from '../lib/useNow'

const two = (n: number) => String(n).padStart(2, '0')

export default function ReportingPeriod() {
	const ahora = useNow()
	const estado = estadoPeriodo(ahora)
	const restante = descomponer(estado.objetivo - ahora)
	const { inicio, fin } = DIAS_DEL_PERIODO

	const estadoTexto = estado.abierto
		? `Periodo de reporte abierto: del ${inicio} al ${fin} de ${estado.mes}`
		: `Próximo periodo de reporte: del ${inicio} al ${fin} de ${estado.mes} de ${estado.anio}`
	const leyenda = estado.abierto
		? 'Tiempo que falta para que cierre el periodo'
		: 'Tiempo que falta para que abra el periodo'

	const unidades = [
		{ valor: String(restante.dias), nombre: 'días' },
		{ valor: two(restante.horas), nombre: 'horas' },
		{ valor: two(restante.minutos), nombre: 'min' },
		{ valor: two(restante.segundos), nombre: 'seg' },
	]

	return (
		<div className={`period ${estado.abierto ? 'period--open' : ''}`}>
			<p className="period__date">{fechaDeHoy(ahora)}</p>
			<p className="period__status">{estadoTexto}</p>
			<div className="countdown" role="timer" aria-label={leyenda}>
				{unidades.map((u) => (
					<div key={u.nombre}>
						<strong className="countdown__value">{u.valor}</strong>
						<span className="countdown__label">{u.nombre}</span>
					</div>
				))}
			</div>
			<p className="period__caption">{leyenda}</p>
		</div>
	)
}
