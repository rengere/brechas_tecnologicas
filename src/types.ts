export type Scalar = number | string | null

export type Estado = 'pendiente' | 'en_curso' | 'completada'
export type Item = Record<string, Scalar>

export interface EstablecimientoInfo {
	codigo: string
	nombre: string
	provincia: string
	distrito: string
	red: string
	microred: string
	categoria: string
}

export type Phase = 'actual' | 'faltante'

type FieldType = 'number' | 'text' | 'toggle' | 'select' | 'ip' | 'mask'

export interface FieldRef {
	block: string
	field: string
}

export interface Field {
	id: string
	label: string
	type: FieldType
	section?: string
	hint?: string
	dynamicHint?: (all: Answers) => string
	helpLink?: { label: string; href: string }
	unit?: string
	placeholder?: string
	inputMode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email'
	maxLength?: number
	format?: 'letras' | 'telefono' | 'email'
	secret?: boolean
	options?: string[]
	allowNA?: boolean
	min?: number
	max?: number
	decimal?: boolean
	positive?: boolean
	lteField?: string
	yesLabel?: string
	noLabel?: string
	showIf?: (values: Item) => boolean
	ref?: FieldRef
	prefill?: (session: Session) => Scalar
	computed?: (values: Item, all: Answers) => number | null
}

export interface RepeatConfig {
	gate: Field
	itemTitle: string
	addLabel: string
	fields: Field[]
}

export type Errors = Record<string, string>

export interface BlockAnswer {
	values: Item
	items?: Item[]
}
export type Answers = Record<string, BlockAnswer>

export interface Block {
	id: string
	phase: Phase
	title: string
	subtitle?: string
	fields: Field[]
	repeat?: RepeatConfig
	crossValidate?: (values: Item, all: Answers) => Errors
}

export interface Metadata {
	started: boolean
	finished: boolean
	completedBlocks: string[]
	currentBlock: number
	lastBlock: string | null
	startedAt: string | null
	updatedAt: string | null
	finishedAt: string | null
}

export interface Session {
	ipress: string
	encargado: string
	establecimiento?: EstablecimientoInfo
}

export interface SurveyFile {
	ipress: string
	encargado: string
	establecimiento?: EstablecimientoInfo
	creadoEn?: string
	actualizadoEn?: string
	metadata: Partial<Metadata>
	answers: Answers
}

export interface SaveBlockPayload {
	blockId: string
	answer: BlockAnswer
}

export interface SaveBlockResult {
	ok: true
	answers: Answers
	metadata: Partial<Metadata>
}
