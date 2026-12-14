const DECAY = 0.78

export function deceptiveProgress(done: number, total: number): number {
	if (total <= 0 || done <= 0) return 0
	if (done >= total) return 1
	return (1 - DECAY ** done) / (1 - DECAY ** total)
}
