import type { Field, Item } from '../types'

export const cantidad = (id: string, label: string, extra: Partial<Field> = {}): Field => ({
	id,
	label,
	type: 'number',
	...extra,
})

export const siNo = (id: string, label: string, extra: Partial<Field> = {}): Field => ({
	id,
	label,
	type: 'toggle',
	...extra,
})

export const OTROS = 'Otros'

export const TIPO_CONTRATO = ['Convenio', 'Contrato con EESS', 'Contrato con red de salud', 'Internet social', OTROS]
export const TIPO_INTERNET = ['Internet empresarial', 'Internet hogar']
export const OPERADORES = ['Claro', 'Movistar', 'Bitel', 'Entel', OTROS]
export const TENENCIA = ['Propio', 'Alquilado', 'Prestado', 'Donado']
export const ESTADOS = ['Operativo en uso', 'Operativo sin uso', 'No operativo']

export const selectConOtros = (
	id: string,
	label: string,
	options: string[],
	extra: Partial<Field> = {},
): Field[] => [
	{ id, label, type: 'select', options, ...extra },
	{
		id: `${id}_otros`,
		label: `Especifica cuál: ${label.toLowerCase()}`,
		type: 'text',
		section: extra.section,
		showIf: (values) => (extra.showIf ? extra.showIf(values) : true) && values[id] === OTROS,
	},
]

export const hayInternet = (v: Item) => typeof v.ancho_banda === 'number' && v.ancho_banda > 0
