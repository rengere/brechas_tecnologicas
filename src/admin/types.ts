import type { EstablecimientoInfo, Estado, SurveyFile } from '../types'

export interface FilaSeguimiento extends EstablecimientoInfo {
	estado: Estado
	completados: number
	total: number
	actual: string | null
	encargado: string | null
	actualizadoEn: string | null
}

export interface DetalleEstablecimiento {
	establecimiento: EstablecimientoInfo
	survey: SurveyFile | null
}

export const ESTADO_TEXTO: Record<Estado, string> = {
	pendiente: 'Sin iniciar',
	en_curso: 'En curso',
	completada: 'Completada',
}
