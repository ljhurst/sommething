import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BubblePattern } from '@/components/bottle/BubblePattern';

function renderBubbles(clearCenter = false) {
  render(<BubblePattern clearCenter={clearCenter} />);
  const circles = Array.from(screen.getByTestId('bubble-pattern').querySelectorAll('circle'));
  return circles.map((circle) => ({
    cx: Number(circle.getAttribute('cx')),
    cy: Number(circle.getAttribute('cy')),
    r: Number(circle.getAttribute('r')),
  }));
}

describe('BubblePattern', () => {
  it('draws plenty of bubbles', () => {
    expect(renderBubbles().length).toBeGreaterThanOrEqual(10);
  });

  it('keeps every bubble inside the circle', () => {
    for (const { cx, cy, r } of renderBubbles()) {
      expect(Math.hypot(cx - 50, cy - 50) + r).toBeLessThanOrEqual(50);
    }
  });

  it('spreads bubbles over every part of the circle, not just the rim', () => {
    const bubbles = renderBubbles();
    const inArea = (test: (cx: number, cy: number) => boolean) =>
      bubbles.filter(({ cx, cy }) => test(cx, cy)).length;

    expect(inArea((cx, cy) => cx < 50 && cy < 50)).toBeGreaterThan(0);
    expect(inArea((cx, cy) => cx > 50 && cy < 50)).toBeGreaterThan(0);
    expect(inArea((cx, cy) => cx < 50 && cy > 50)).toBeGreaterThan(0);
    expect(inArea((cx, cy) => cx > 50 && cy > 50)).toBeGreaterThan(0);
    expect(inArea((cx, cy) => Math.hypot(cx - 50, cy - 50) < 25)).toBeGreaterThan(0);
  });

  it('draws bubbles across the middle by default', () => {
    expect(renderBubbles().some(({ cy }) => Math.abs(cy - 50) < 10)).toBe(true);
  });

  it('can leave the middle band clear so text on top stays readable', () => {
    const bubbles = renderBubbles(true);

    expect(bubbles.length).toBeGreaterThanOrEqual(10);
    expect(bubbles.every(({ cy }) => Math.abs(cy - 50) >= 10)).toBe(true);
  });

  it('is hidden from assistive technology', () => {
    render(<BubblePattern />);

    expect(screen.getByTestId('bubble-pattern')).toHaveAttribute('aria-hidden', 'true');
  });
});
