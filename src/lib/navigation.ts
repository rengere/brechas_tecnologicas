import { BLOCKS } from '../survey'
import type { Metadata } from '../types'

export function resumeTarget(metadata: Metadata): string {
	if (metadata.finished) return '/resumen'
	if (metadata.completedBlocks.length === 0) return '/establecimiento'
	const block = BLOCKS[Math.min(metadata.currentBlock, BLOCKS.length - 1)]
	return `/encuesta/${block.id}`
}
