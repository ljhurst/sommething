import { Alert } from '@/components/ui/Alert';

interface PriceSuggestionAlertProps {
  price: number;
  onUse: () => void;
}

export function PriceSuggestionAlert({ price, onUse }: PriceSuggestionAlertProps) {
  return (
    <Alert variant="info">
      Listed price ${price.toFixed(2)}{' '}
      <button type="button" onClick={onUse} className="underline hover:no-underline">
        Use it
      </button>
    </Alert>
  );
}
