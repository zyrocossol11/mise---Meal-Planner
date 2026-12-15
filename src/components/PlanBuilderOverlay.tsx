import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { MiseLogo } from './MiseLogo';

const BUILD_STEPS = [
  'matching meals to your shop + budget',
  'lining up dinners for the week',
  'putting together your grocery list',
];

const ORBIT_INGREDIENTS = ['🍋', '🥑', '🍅', '🫑', '🥬', '🍆', '🧄', '🌽', '🥦'];

interface PlanBuilderOverlayProps {
  storeName: string;
  onComplete: () => void;
}

export function PlanBuilderOverlay({
  storeName,
  onComplete,
}: PlanBuilderOverlayProps) {
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) {
      setCompletedCount(3);
      const t = setTimeout(onComplete, 250);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setCompletedCount(1), 450);
    const t2 = setTimeout(() => setCompletedCount(2), 950);
    const t3 = setTimeout(() => setCompletedCount(3), 1400);
    const t4 = setTimeout(onComplete, 1850);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <div
      className="min-h-screen bg-[#FAFBF9] flex flex-col items-center justify-center px-6 py-12"
      data-testid="plan-builder"
    >
      <div className="w-full max-w-md flex flex-col items-center text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#182019] tracking-tight mb-2">
          we&apos;re building your week...
        </h1>
        <p className="text-sm text-[#5C675E] mb-10">
          Syncing prices with {storeName}
        </p>

        {/* Orbiting ingredients around Mise emblem */}
        <div className="relative w-64 h-64 flex items-center justify-center mb-10">
          {ORBIT_INGREDIENTS.map((emoji, idx) => {
            const angle = (idx / ORBIT_INGREDIENTS.length) * Math.PI * 2 - Math.PI / 2;
            const radius = 104;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            return (
              <span
                key={emoji}
                aria-hidden="true"
                className="absolute text-2xl select-none transition-transform duration-500"
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                }}
              >
                {emoji}
              </span>
            );
          })}
          <div className="w-32 h-32 rounded-full bg-white border border-[#E8ECE6] flex items-center justify-center shadow-sm">
            <MiseLogo size="md" />
          </div>
        </div>

        {/* 3-step checklist card */}
        <div className="w-full bg-white border border-[#E8ECE6] rounded-2xl p-5 text-left space-y-4">
          {BUILD_STEPS.map((label, idx) => {
            const done = completedCount > idx;
            const active = completedCount === idx;
            return (
              <div key={label} className="flex items-center gap-3.5">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    done
                      ? 'bg-[#9AD92A] text-[#182019]'
                      : active
                        ? 'border-2 border-[#9AD92A] bg-[#9AD92A]/15'
                        : 'border border-[#D5DDD3] bg-[#F6F8F5]'
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                </span>
                <span
                  className={`text-sm font-medium transition-colors ${
                    done ? 'text-[#182019]' : 'text-[#5C675E]'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
