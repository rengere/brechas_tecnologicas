import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
	title: string
	children: ReactNode
	confirmLabel: string
	busy?: boolean
	onConfirm: () => void
	onCancel: () => void
}

export default function ConfirmDialog({ title, children, confirmLabel, busy = false, onConfirm, onCancel }: Props) {
	const cancelRef = useRef<HTMLButtonElement>(null)

	useEffect(() => {
		cancelRef.current?.focus()
	}, [])

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && !busy) onCancel()
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [busy, onCancel])

	return (
		<div className="dialog-backdrop" onClick={busy ? undefined : onCancel}>
			<div
				className="dialog"
				role="alertdialog"
				aria-modal="true"
				aria-labelledby="dialog-title"
				onClick={(e) => e.stopPropagation()}
			>
				<h2 id="dialog-title">{title}</h2>
				<div className="dialog__body">{children}</div>
				<div className="dialog__actions">
					<button ref={cancelRef} type="button" className="btn btn--outline" disabled={busy} onClick={onCancel}>
						Cancelar
					</button>
					<button type="button" className="btn btn--danger" disabled={busy} onClick={onConfirm}>
						{busy ? 'Limpiando…' : confirmLabel}
					</button>
				</div>
			</div>
		</div>
	)
}
