'use client';

import { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { ModalActions } from '@/components/forms/ModalActions';
import { WineFormFields } from '@/components/forms/WineFormFields';
import type { NewWine, Wine, WineFormData } from '@/lib/types';
import { useWines } from '@/hooks/useWines';
import { Button } from '@/components/ui/Button';
import { LabelScanner } from '@/components/wine/LabelScanner';
import { PriceSuggestionAlert } from '@/components/wine/PriceSuggestionAlert';
import { WineOption } from '@/components/wine/WineOption';
import { useScanPrefill } from '@/hooks/useScanPrefill';
import { emptyWineFormData } from '@/lib/wineUtils';
import type { DioExtractResponse } from '@/lib/dio/types';

interface AddBottleModalProps {
  isOpen: boolean;
  slotNumber: number;
  spaceId: string;
  onClose: () => void;
  onSubmit: (wineIdOrData: string | NewWine, slotPosition: number) => Promise<void>;
}

type Stage =
  { kind: 'find' } | { kind: 'match'; wines: Wine[]; scanned: string } | { kind: 'create' };

export function AddBottleModal({
  isOpen,
  slotNumber,
  spaceId: _spaceId,
  onClose,
  onSubmit,
}: AddBottleModalProps) {
  const { searchWines } = useWines();
  const [stage, setStage] = useState<Stage>({ kind: 'find' });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Wine[]>([]);
  const [selectedWine, setSelectedWine] = useState<Wine | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [formData, setFormData] = useState<WineFormData>(emptyWineFormData);
  const [submitting, setSubmitting] = useState(false);
  const { priceSuggestion, applyScan, applySuggestedPrice, clearPriceSuggestion } =
    useScanPrefill(setFormData);

  useEffect(() => {
    if (!isOpen) {
      setStage({ kind: 'find' });
      setSearchQuery('');
      setSearchResults([]);
      setSelectedWine(null);
      setFormData(emptyWineFormData());
      clearPriceSuggestion();
    }
  }, [isOpen, clearPriceSuggestion]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    let cancelled = false;
    const debounce = setTimeout(async () => {
      const results = await searchWines(searchQuery);
      if (!cancelled) {
        setSearchResults(results);
        setIsSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(debounce);
    };
  }, [searchQuery, searchWines]);

  if (!isOpen) return null;

  const handleExtracted = async (response: DioExtractResponse) => {
    const { matches, scanned } = await applyScan(response);
    setSelectedWine(null);
    setStage(matches.length > 0 ? { kind: 'match', wines: matches, scanned } : { kind: 'create' });
  };

  const handleEnterManually = () => {
    setFormData(emptyWineFormData());
    clearPriceSuggestion();
    setSelectedWine(null);
    setStage({ kind: 'create' });
  };

  const handleCreateFromLabel = () => {
    setSelectedWine(null);
    setStage({ kind: 'create' });
  };

  const handleBack = () => {
    setFormData(emptyWineFormData());
    clearPriceSuggestion();
    setSelectedWine(null);
    setStage({ kind: 'find' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const wineIdOrData = stage.kind === 'create' ? buildNewWine(formData) : selectedWine?.id;
    if (!wineIdOrData) return;

    setSubmitting(true);

    try {
      await onSubmit(wineIdOrData, slotNumber);
      onClose();
    } catch (error) {
      console.error('Failed to add bottle:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add Bottle - Slot ${slotNumber}`}
      preventClose={submitting}
    >
      {stage.kind === 'find' && (
        <div className="mb-4">
          <LabelScanner onExtracted={handleExtracted} />
          <div className="flex items-center gap-3 mt-4 text-sm text-gray-500">
            <span className="h-px flex-1 bg-gray-200" />
            or
            <span className="h-px flex-1 bg-gray-200" />
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {stage.kind === 'find' && (
          <>
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">
                Search your wines
              </label>
              <input
                id="search"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedWine(null);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-wine-red focus:border-transparent text-gray-900"
                placeholder="Winery or wine"
              />
            </div>

            {isSearching && <div className="text-center py-4 text-gray-600">Searching...</div>}

            {searchQuery.trim().length >= 2 && !isSearching && searchResults.length === 0 && (
              <div className="text-center py-4 text-gray-500">No wines found</div>
            )}

            {searchResults.length > 0 && (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {searchResults.map((wine) => (
                  <WineOption
                    key={wine.id}
                    wine={wine}
                    selected={selectedWine?.id === wine.id}
                    onSelect={setSelectedWine}
                  />
                ))}
              </div>
            )}

            <Button type="button" variant="link" fullWidth onClick={handleEnterManually}>
              Enter manually
            </Button>
          </>
        )}

        {stage.kind === 'match' && (
          <>
            <div>
              <p className="text-sm text-gray-600 mb-3">Scanned: {stage.scanned}</p>
              <h3 className="text-sm font-medium text-gray-700 mb-2">In your cellar</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {stage.wines.map((wine) => (
                  <WineOption
                    key={wine.id}
                    wine={wine}
                    selected={selectedWine?.id === wine.id}
                    onSelect={setSelectedWine}
                  />
                ))}
              </div>
            </div>

            <Button type="button" variant="link" fullWidth onClick={handleCreateFromLabel}>
              Create new instead
            </Button>
            <Button type="button" variant="link" fullWidth onClick={handleBack}>
              Back
            </Button>
          </>
        )}

        {stage.kind === 'create' && (
          <>
            {priceSuggestion != null && (
              <PriceSuggestionAlert price={priceSuggestion} onUse={applySuggestedPrice} />
            )}

            <WineFormFields value={formData} onChange={setFormData} disabled={submitting} />

            <Button type="button" variant="link" fullWidth onClick={handleBack}>
              Back
            </Button>
          </>
        )}

        <ModalActions
          onCancel={onClose}
          submitLabel="Add Bottle"
          submitting={submitting}
          submitDisabled={stage.kind !== 'create' && !selectedWine}
        />
      </form>
    </Modal>
  );
}

function buildNewWine(formData: WineFormData): NewWine {
  return {
    winery: formData.winery,
    name: formData.name,
    type: formData.type,
    sparkling: formData.sparkling,
    year: formData.year,
    price: formData.price ? parseFloat(formData.price) : undefined,
    score: formData.score ? parseInt(formData.score) : undefined,
    notes: formData.notes || undefined,
    created_by_user_id: '',
  };
}
