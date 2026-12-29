import type { CacheFigures } from './ccache.mts';
import type { Env } from './types.d.mts';
export function watchCache(_o: { env: Env; session: string; read?: () => CacheFigures | null; free?: (dir: string) => number }): string { return ''; }
