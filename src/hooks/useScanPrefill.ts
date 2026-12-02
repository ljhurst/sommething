import { useState, useCallback, type Dispatch, type SetStateAction } from 'react';
import { useWines } from '@/hooks/useWines';
import { describeLabel, mapLabelToWineForm, summarizeLabelDetails } from '@/lib/dio/mapToWineForm';
import type { DioExtractResponse } from '@/lib/dio/types';
import type { Wine, WineFormData } from '@/lib/types';

interface ScanOutcome {
  matches: Wine[];
  scanned: string;
}

export function useScanPrefill(setFormData: Dispatch<SetStateAction<WineFormData>>) {
  const { searchWines } = useWines();
  const [priceSuggestion, setPriceSuggestion] = useState<number | null>(null);

  const applyScan = useCallback(
    async (response: DioExtractResponse): Promise<ScanOutcome> => {
      const { label, enrichment } = response;

      setFormData((prev) => ({
        ...prev,
        ...mapLabelToWineForm(label, new Date().getFullYear()),
        notes: summarizeLabelDetails(label),
      }));
      setPriceSuggestion(enrichment.matched ? (enrichment.price ?? null) : null);

      const query = `${label.producer ?? ''} ${label.wine_name ?? ''}`.trim();
      const matches = query ? await searchWines(query) : [];

      return { matches, scanned: describeLabel(label) };
    },
    [setFormData, searchWines]
  );

  const applySuggestedPrice = useCallback(() => {
    if (priceSuggestion != null) {
      setFormData((prev) => ({ ...prev, price: String(priceSuggestion) }));
      setPriceSuggestion(null);
    }
  }, [priceSuggestion, setFormData]);

  const clearPriceSuggestion = useCallback(() => setPriceSuggestion(null), []);

  return { priceSuggestion, applyScan, applySuggestedPrice, clearPriceSuggestion };
}
