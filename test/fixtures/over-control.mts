// The one measure a latency bound is held to on a machine whose load is not ours (KWB-457, KWB-459): what an answer costs beyond the
// control measured beside it, the median of the answers less the median of the controls. Load stretches both by the same amount, so
// it cannot fail the bound; a real slowdown adds to the answer alone and does.
import { percentile } from '../../lib/hook-budget.mts';

export const overControl = (answers: readonly number[], controls: readonly number[]): number => percentile(answers, 50) - percentile(controls, 50);
