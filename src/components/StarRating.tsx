import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  readOnly?: boolean;
}

const SIZE_MAP = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-8 w-8',
  xl: 'h-11 w-11',
};

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  size = 'md',
  readOnly = false,
}) => {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const activeValue = hovered ?? value;

  return (
    <div
      className="inline-flex items-center gap-1"
      role={readOnly ? 'img' : 'radiogroup'}
      aria-label={`Nota ${value} de 5 estrelas`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= activeValue;
        if (readOnly) {
          return (
            <Star
              key={star}
              className={`${SIZE_MAP[size]} ${
                filled ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
              }`}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(null)}
            className="rounded-lg p-1 transition-transform active:scale-90 focus:outline-none focus:ring-2 focus:ring-amber-400"
            aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
            aria-checked={value === star}
            role="radio"
          >
            <Star
              className={`${SIZE_MAP[size]} transition-colors ${
                filled
                  ? 'fill-amber-400 text-amber-400 drop-shadow-sm'
                  : 'text-slate-300 hover:text-amber-300'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};
