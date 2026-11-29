import {useEffect, useState} from 'react';
import type {Atlas} from './anatomy';

export interface CatalogueSnapshot {
  atlas: Atlas;
  bytes: ArrayBuffer;
}

type CatalogueState =
  | {status: 'loading'}
  | {status: 'error'; message: string}
  | {status: 'ready'; snapshot: CatalogueSnapshot};

const LOAD_ERROR = 'The anatomy catalogue could not be loaded.';

export async function fetchCatalogue(signal: AbortSignal): Promise<CatalogueSnapshot> {
  const response = await fetch('/models/atlas.json', {signal, cache: 'no-store'});
  if (!response.ok) throw new Error(LOAD_ERROR);
  const bytes = await response.arrayBuffer();
  signal.throwIfAborted();
  const atlas = JSON.parse(new TextDecoder().decode(bytes)) as Atlas | null;
  if (
    !atlas ||
    typeof atlas.version !== 'string' ||
    !Array.isArray(atlas.parts) ||
    !Array.isArray(atlas.concepts) ||
    !Array.isArray(atlas.chunks) ||
    (atlas.regions !== undefined && !Array.isArray(atlas.regions))
  )
    throw new Error(LOAD_ERROR);
  return {atlas, bytes};
}

export function useCatalogue(): CatalogueState {
  const [state, setState] = useState<CatalogueState>({status: 'loading'});
  useEffect(() => {
    const abort = new AbortController();
    void fetchCatalogue(abort.signal).then(
      (snapshot) => {
        if (!abort.signal.aborted) setState({status: 'ready', snapshot});
      },
      (error: unknown) => {
        if (!abort.signal.aborted)
          setState({status: 'error', message: error instanceof Error ? error.message : LOAD_ERROR});
      },
    );
    return () => abort.abort();
  }, []);
  return state;
}
