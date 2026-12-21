'use client';

import {
  clampStepIndex,
  getSevenStepsStep,
  stepUrl,
  type StepPane,
} from '@/lib/startProgram/sevenStepsConstants';

type StepPaneNavigatorProps = {
  stepIndex: number;
  pane: StepPane;
  onNavigate: (url: string) => void;
  className?: string;
};

const PANE_TABS: { id: StepPane; label: string }[] = [
  { id: 'guide', label: '説明シート' },
  { id: 'worksheet', label: 'ワークシート' },
];

/** 同一 Step 内の説明シート／ワークシート切替（Step 間移動は全体ナビ） */
export default function StepPaneNavigator({
  stepIndex,
  pane,
  onNavigate,
  className = '',
}: StepPaneNavigatorProps) {
  const safeIndex = clampStepIndex(stepIndex);
  const step = getSevenStepsStep(safeIndex);
  if (!step) return null;

  const tabs = PANE_TABS.filter((t) => step.panes.includes(t.id));
  // ペインが1つだけの Step（例: Step0）では切替ピル自体を出さない
  if (tabs.length < 2) return null;

  return (
    <div
      className={`seven-steps-pane-nav ${className}`.trim()}
      role="tablist"
      aria-label="説明シートとワークシート"
    >
      {tabs.map((tab) => {
        const selected = pane === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`seven-steps-pane-tab-${tab.id}`}
            className={`seven-steps-pane-nav-btn${selected ? ' is-active' : ''}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => {
              if (selected) return;
              onNavigate(stepUrl(safeIndex, tab.id));
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
