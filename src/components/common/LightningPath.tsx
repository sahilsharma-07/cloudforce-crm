import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';

interface LightningPathProps<T extends string> {
  stages: readonly T[];
  currentStage: T;
  onSelectStage: (stage: T) => void;
  actionLabel?: string;
  disabledStages?: readonly T[];
  isClosedLost?: boolean;
}

export function LightningPath<T extends string>({
  stages,
  currentStage,
  onSelectStage,
  actionLabel = 'Mark Stage as Current',
  disabledStages = [],
  isClosedLost = false,
}: LightningPathProps<T>) {
  const [selectedStage, setSelectedStage] = useState<T>(currentStage);

  useEffect(() => {
    setSelectedStage(currentStage);
  }, [currentStage]);

  const currentIdx = stages.indexOf(currentStage);
  const selectedIdx = stages.indexOf(selectedStage);
  const hasChanged = selectedStage !== currentStage;
  const isDisabledSelection = disabledStages.includes(selectedStage);

  const handleActionClick = () => {
    if (isDisabledSelection) return;
    if (hasChanged) {
      onSelectStage(selectedStage);
    } else if (currentIdx >= 0 && currentIdx < stages.length - 1) {
      const nextStage = stages[currentIdx + 1];
      if (!disabledStages.includes(nextStage)) {
        onSelectStage(nextStage);
      }
    }
  };

  const canAdvance =
    !isDisabledSelection &&
    (hasChanged || (currentIdx >= 0 && currentIdx < stages.length - 1 && !disabledStages.includes(stages[currentIdx + 1])));

  return (
    <div className="bg-white border border-[#DDDBDA] rounded-md p-3">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex-1 flex items-center overflow-x-auto pb-0.5">
          {stages.map((stage, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === stages.length - 1;
            const isCurrent = stage === currentStage;
            const isSelected = stage === selectedStage;
            const isCompleted = !isClosedLost && currentIdx > idx;
            const isLostStage = stage === 'Closed Lost' && isCurrent;
            const isWonStage = stage === 'Closed Won' && isCurrent;

            let bgClass = 'bg-[#ECEBEA] text-[#3E3E3C] hover:bg-[#DDDBDA]';
            if (isLostStage) {
              bgClass = 'bg-[#BA0517] text-white';
            } else if (isWonStage) {
              bgClass = 'bg-[#2E844A] text-white';
            } else if (isSelected && !isCurrent) {
              bgClass = 'bg-[#0176D3] text-white';
            } else if (isCurrent) {
              bgClass = 'bg-[#032D60] text-white';
            } else if (isCompleted) {
              bgClass = 'bg-[#2E844A] text-white hover:bg-[#236B3B]';
            }

            const clipClass = isFirst
              ? 'sf-chevron-first pl-3 pr-5'
              : isLast
              ? 'sf-chevron-last pl-5 pr-3 -ml-2'
              : 'sf-chevron-mid pl-5 pr-5 -ml-2';

            return (
              <button
                key={stage}
                type="button"
                onClick={() => setSelectedStage(stage)}
                className={`relative flex-1 min-w-[104px] h-9 flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3] ${clipClass} ${bgClass}`}
                title={`Select ${stage}`}
              >
                {isCompleted && <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />}
                <span className="truncate">{stage}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleActionClick}
          disabled={!canAdvance}
          className={`shrink-0 px-4 py-2 text-xs font-semibold rounded whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3] ${
            canAdvance
              ? 'bg-[#0176D3] hover:bg-[#014486] text-white cursor-pointer'
              : 'bg-[#ECEBEA] text-[#969492] cursor-not-allowed'
          }`}
        >
          {hasChanged ? actionLabel : selectedIdx < stages.length - 1 ? `Advance to ${stages[selectedIdx + 1]}` : 'Stage Complete'}
        </button>
      </div>
    </div>
  );
}
