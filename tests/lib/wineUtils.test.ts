import { describe, it, expect } from 'vitest';
import {
  describeWineType,
  emptyWineFormData,
  getWineColor,
  splitSearchTerms,
} from '@/lib/wineUtils';
import { WineType } from '@/lib/types';

describe('Wine Utilities', () => {
  describe('getWineColor', () => {
    it('should return correct color for red wine', () => {
      expect(getWineColor(WineType.RED)).toBe('#722F37');
    });

    it('should return correct color for white wine', () => {
      expect(getWineColor(WineType.WHITE)).toBe('#F4E8C1');
    });

    it('should return correct color for rosé wine', () => {
      expect(getWineColor(WineType.ROSE)).toBe('#FFB6C1');
    });

    it('should fall back to the other color for an unknown type', () => {
      expect(getWineColor('sparkling' as WineType)).toBe(getWineColor(WineType.OTHER));
    });
  });

  describe('splitSearchTerms', () => {
    it('splits a query into words', () => {
      expect(splitSearchTerms('argyle winery  nuthouse')).toEqual(['argyle', 'winery', 'nuthouse']);
    });

    it('drops characters that could break a filter or act as wildcards', () => {
      expect(splitSearchTerms('a,b (c) "d" 50% e*f g_h i\\j')).toEqual([
        'ab',
        'c',
        'd',
        '50',
        'ef',
        'gh',
        'ij',
      ]);
    });

    it('returns no terms for a blank query', () => {
      expect(splitSearchTerms('   ')).toEqual([]);
      expect(splitSearchTerms('%,()')).toEqual([]);
    });
  });

  describe('emptyWineFormData', () => {
    it('starts as an empty red wine for the current year', () => {
      expect(emptyWineFormData()).toEqual({
        winery: '',
        name: '',
        type: WineType.RED,
        sparkling: false,
        year: new Date().getFullYear(),
        price: '',
        score: '',
        notes: '',
      });
    });
  });

  describe('describeWineType', () => {
    it('names just the colour for a still wine', () => {
      expect(describeWineType({ type: WineType.ROSE, sparkling: false })).toBe('rose');
    });

    it('adds sparkling for a sparkling wine', () => {
      expect(describeWineType({ type: WineType.ROSE, sparkling: true })).toBe('rose · sparkling');
    });
  });
});
