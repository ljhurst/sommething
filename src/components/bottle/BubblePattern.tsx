const SPACING = 20;
const ROW_HEIGHT = 18;
const ROWS = 5;
const RADII = [3.5, 2.2, 3];
const EDGE_MARGIN = 4;
const TEXT_BAND = 10;

const BUBBLES = buildBubbles();

interface BubblePatternProps {
  clearCenter?: boolean;
}

export function BubblePattern({ clearCenter = false }: BubblePatternProps) {
  const bubbles = clearCenter
    ? BUBBLES.filter((bubble) => Math.abs(bubble.cy - 50) >= TEXT_BAND)
    : BUBBLES;

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-testid="bubble-pattern"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {bubbles.map((bubble) => (
        <circle
          key={`${bubble.cx}-${bubble.cy}`}
          cx={bubble.cx}
          cy={bubble.cy}
          r={bubble.r}
          fill="rgba(255,255,255,0.5)"
          stroke="rgba(0,0,0,0.25)"
          strokeWidth={0.8}
        />
      ))}
    </svg>
  );
}

function buildBubbles() {
  const bubbles: Array<{ cx: number; cy: number; r: number }> = [];

  for (let row = 0; row < ROWS; row++) {
    const cy = 50 + (row - (ROWS - 1) / 2) * ROW_HEIGHT;
    const offset = row % 2 === 0 ? SPACING / 2 : 0;

    for (let column = 0; offset + column * SPACING <= 100; column++) {
      const cx = offset + column * SPACING;
      const r = RADII[(row + column) % RADII.length];

      if (Math.hypot(cx - 50, cy - 50) + r <= 50 - EDGE_MARGIN) {
        bubbles.push({ cx, cy, r });
      }
    }
  }

  return bubbles;
}
