import { EXPOSURE_ADAPTERS, EXPOSURE_SOURCE_DEFINITIONS, getExposureAdapter } from './adapters';
import { finishExposureRun, listDueExposureSourceIds, seedExposureSources, stageExposureCandidates, startExposureRun } from './store';

export async function collectExposureSource(sourceId: string) {
  const adapter = getExposureAdapter(sourceId);
  if (!adapter) throw new Error(`No automated adapter exists for ${sourceId}.`);
  const runId = await startExposureRun(sourceId);
  try {
    const candidates = await adapter.collect();
    const result = await stageExposureCandidates(candidates);
    await finishExposureRun({ runId, sourceId, status: 'success', ...result });
    return { sourceId, runId, ...result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await finishExposureRun({ runId, sourceId, status: 'failed', error: message });
    return { sourceId, runId, discovered: 0, staged: 0, rejected: 0, error: message };
  }
}

export async function collectDueExposureSources() {
  await seedExposureSources(EXPOSURE_SOURCE_DEFINITIONS);
  const due = await listDueExposureSourceIds();
  const automated = new Set(EXPOSURE_ADAPTERS.map(adapter => adapter.source.id));
  const results = [];
  for (const sourceId of due.filter(id => automated.has(id))) results.push(await collectExposureSource(sourceId));
  return results;
}

