import { useState } from 'react';
import { Recipe } from '../domain/types';

interface DishThumbnailProps {
  recipe: Pick<Recipe, 'title' | 'imageUrl' | 'motifEmoji' | 'motifBg'>;
  sizeClass?: string;
}

export function DishThumbnail({
  recipe,
  sizeClass = 'w-16 h-16 sm:w-18 sm:h-18',
}: DishThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (recipe.imageUrl && !imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden shrink-0 border border-[#E6EAE3] bg-[#F2F5F0]`}
      >
        <img
          src={recipe.imageUrl}
          alt={recipe.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full shrink-0 border border-[#E6EAE3] flex items-center justify-center shadow-inner`}
      style={{ backgroundColor: recipe.motifBg || '#EEF4EA' }}
      aria-hidden="true"
    >
      <div className="w-[74%] h-[74%] rounded-full bg-white/85 flex items-center justify-center text-2xl border border-black/5">
        {recipe.motifEmoji || '🍽️'}
      </div>
    </div>
  );
}
