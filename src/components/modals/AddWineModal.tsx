'use client';

import { useState } from 'react';
import { Modal } from './Modal';
import { Alert } from '@/components/ui/Alert';
import { ModalActions } from '@/components/forms/ModalActions';
import { WineFormFields } from '@/components/forms/WineFormFields';
import { LabelScanner } from '@/components/wine/LabelScanner';
import { PriceSuggestionAlert } from '@/components/wine/PriceSuggestionAlert';
import { useScanPrefill } from '@/hooks/useScanPrefill';
import { emptyWineFormData } from '@/lib/wineUtils';
import type { NewWine, Wine, WineFormData } from '@/lib/types';
import type { DioExtractResponse } from '@/lib/dio/types';

interface AddWineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (wine: Omit<NewWine, 'created_by_user_id'>) => Promise<void>;
}

export function AddWineModal({ isOpen, onClose, onSubmit }: AddWineModalProps) {
  const [formData, setFormData] = useState<WineFormData>(emptyWineFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [possibleDuplicates, setPossibleDuplicates] = useState<Wine[]>([]);
  const { priceSuggestion, applyScan, applySuggestedPrice, clearPriceSuggestion } =
    useScanPrefill(setFormData);

  const handleExtracted = async (response: DioExtractResponse) => {
    const { matches } = await applyScan(response);
    setPossibleDuplicates(matches);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.winery.trim() || !formData.name.trim()) {
      setError('Winery and wine name are required');
      return;
    }

    if (formData.year < 1900 || formData.year > 2100) {
      setError('Please enter a valid year');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit({
        winery: formData.winery.trim(),
        name: formData.name.trim(),
        type: formData.type,
        sparkling: formData.sparkling,
        year: formData.year,
        price: formData.price ? parseFloat(formData.price) : undefined,
        score: formData.score ? parseInt(formData.score) : undefined,
        notes: formData.notes.trim() || undefined,
      });
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add wine');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFormData(emptyWineFormData());
      setError(null);
      setPossibleDuplicates([]);
      clearPriceSuggestion();
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Wine" preventClose={isSubmitting}>
      <div className="mb-4">
        <LabelScanner onExtracted={handleExtracted} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {possibleDuplicates.length > 0 && (
          <Alert variant="warning">
            Found {possibleDuplicates.length} similar wine
            {possibleDuplicates.length !== 1 ? 's' : ''} already in your cellar:{' '}
            {possibleDuplicates
              .map((wine) => `${wine.winery} — ${wine.name} (${wine.year})`)
              .join('; ')}
          </Alert>
        )}

        {priceSuggestion != null && (
          <PriceSuggestionAlert price={priceSuggestion} onUse={applySuggestedPrice} />
        )}

        <WineFormFields value={formData} onChange={setFormData} disabled={isSubmitting} />

        <ModalActions onCancel={handleClose} submitLabel="Add Wine" submitting={isSubmitting} />
      </form>
    </Modal>
  );
}
