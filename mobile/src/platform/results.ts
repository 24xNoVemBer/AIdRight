import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { createResultStore } from './policy';

function stored() { return new File(Paths.document, 'first-aide-results-v1.json'); }
const store = createResultStore({
  async read() { const file = stored(); return file.exists ? file.text() : null; },
  async write(value) { stored().write(value); },
  async clear() { const file = stored(); if (file.exists) file.delete(); },
  async share(value) { if (!await Sharing.isAvailableAsync()) return false; const file = new File(Paths.cache, 'first-aide-export.json'); file.write(value); await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' }); return true; },
});
export const { loadResults, saveResult, exportResult, clearResults } = store;
