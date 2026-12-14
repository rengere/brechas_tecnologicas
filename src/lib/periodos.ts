const MESES = [
	'enero',
	'febrero',
	'marzo',
	'abril',
	'mayo',
	'junio',
	'julio',
	'agosto',
	'septiembre',
	'octubre',
	'noviembre',
	'diciembre',
]

const MESES_DEL_PERIODO = [0, 3, 6, 9]
const DIA_INICIO = 1
const DIA_FIN = 5
const HORAS_UTC_DE_LIMA = 5
const MS_POR_HORA = 3_600_000

const inicioDe = (anio: number, mes: number) => Date.UTC(anio, mes, DIA_INICIO, HORAS_UTC_DE_LIMA)
const finDe = (anio: number, mes: number) => Date.UTC(anio, mes, DIA_FIN + 1, HORAS_UTC_DE_LIMA)

export interface EstadoPeriodo {
	abierto: boolean
	objetivo: number
	mes: string
	anio: number
}

export function estadoPeriodo(ahora: number): EstadoPeriodo {
	const anioActual = new Date(ahora - HORAS_UTC_DE_LIMA * MS_POR_HORA).getUTCFullYear()
	let proximo = { inicio: Infinity, mes: 0, anio: anioActual }

	for (let anio = anioActual - 1; anio <= anioActual + 1; anio++) {
		for (const mes of MESES_DEL_PERIODO) {
			const inicio = inicioDe(anio, mes)
			const fin = finDe(anio, mes)
			if (ahora >= inicio && ahora < fin) {
				return { abierto: true, objetivo: fin, mes: MESES[mes], anio }
			}
			if (inicio > ahora && inicio < proximo.inicio) proximo = { inicio, mes, anio }
		}
	}
	return { abierto: false, objetivo: proximo.inicio, mes: MESES[proximo.mes], anio: proximo.anio }
}

export function descomponer(ms: number) {
	const total = Math.max(0, Math.floor(ms / 1000))
	return {
		dias: Math.floor(total / 86_400),
		horas: Math.floor((total % 86_400) / 3_600),
		minutos: Math.floor((total % 3_600) / 60),
		segundos: total % 60,
	}
}

export function fechaDeHoy(ahora: number): string {
	const texto = new Date(ahora).toLocaleDateString('es-PE', {
		timeZone: 'America/Lima',
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	})
	return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export const DIAS_DEL_PERIODO = { inicio: DIA_INICIO, fin: DIA_FIN }
