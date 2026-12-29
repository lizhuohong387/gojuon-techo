import React, { useState } from 'react';
import { GojuonChart } from './components/Chart/GojuonChart';
import { AppShell } from './components/Layout/AppShell';
import { HandwritingStudio } from './components/Practice/HandwritingStudio';
import { QuizView } from './components/Quiz/QuizView';
import { TodayView } from './components/Today/TodayView';
import { TravelCards } from './components/Travel/TravelCards';
import { useAppState } from './hooks/useAppState';
import type { AppTab, KanaScript, QuizQuickLaunchId } from './types';

export const App: React.FC = () => {
  const {
    data,
    masteredSet,
    masteredCounts,
    speechStatus,
    addKanaProgress,
    toggleMastered,
    setMastered,
    markPracticed,
    recordQuizAnswer,
    recordQuizSessionComplete,
    removeMistake,
    toggleTheme,
    toggleJpFont,
    toggleAutoAdvanceQuiz,
    importJsonString,
    resetAllProgress,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [practicePairId, setPracticePairId] = useState<string>('a');
  const [practiceScript, setPracticeScript] = useState<KanaScript>('hiragana');
  const [quickLaunchReq, setQuickLaunchReq] = useState<{
    id: QuizQuickLaunchId;
    nonce: number;
  } | null>(null);

  const handleOpenPractice = (pairId: string, script: KanaScript) => {
    setPracticePairId(pairId);
    setPracticeScript(script);
    setActiveTab('practice');
    window.scrollTo(0, 0);
  };

  const handleQuickLaunchQuiz = (presetId: QuizQuickLaunchId) => {
    setQuickLaunchReq({ id: presetId, nonce: Date.now() });
    setActiveTab('quiz');
    window.scrollTo(0, 0);
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        window.scrollTo(0, 0);
      }}
      theme={data.settings.theme}
      onToggleTheme={toggleTheme}
      jpFont={data.settings.jpFont}
      onToggleJpFont={toggleJpFont}
      masteredTotal={masteredCounts.total}
      mistakeCount={Object.keys(data.mistakes).length}
      streakDays={data.daily.streakDays}
    >
      {activeTab === 'today' && (
        <TodayView
          data={data}
          kanaProgress={data.kanaProgress}
          masteredSet={masteredSet}
          masteredCounts={masteredCounts}
          onOpenPractice={handleOpenPractice}
          onQuickLaunchQuiz={handleQuickLaunchQuiz}
          onOpenTravel={() => {
            setActiveTab('travel');
            window.scrollTo(0, 0);
          }}
          onRemoveMistake={removeMistake}
          onImportJson={importJsonString}
          onResetAll={resetAllProgress}
        />
      )}

      {activeTab === 'chart' && (
        <GojuonChart
          kanaProgress={data.kanaProgress}
          masteredSet={masteredSet}
          speechStatus={speechStatus}
          onToggleMastered={toggleMastered}
          onOpenPractice={handleOpenPractice}
        />
      )}

      {activeTab === 'practice' && (
        <HandwritingStudio
          selectedPairId={practicePairId}
          selectedScript={practiceScript}
          onChangeTarget={(pairId, script) => {
            setPracticePairId(pairId);
            setPracticeScript(script);
          }}
          kanaProgress={data.kanaProgress}
          masteredSet={masteredSet}
          onAddKanaProgress={addKanaProgress}
          onToggleMastered={toggleMastered}
          onSetMastered={setMastered}
          onMarkPracticed={markPracticed}
          theme={data.settings.theme}
        />
      )}

      {activeTab === 'quiz' && (
        <QuizView
          masteredSet={masteredSet}
          mistakes={data.mistakes}
          speechStatus={speechStatus}
          autoAdvanceQuiz={data.settings.autoAdvanceQuiz}
          onToggleAutoAdvance={toggleAutoAdvanceQuiz}
          quickLaunchRequest={quickLaunchReq}
          onConsumeQuickLaunch={() => setQuickLaunchReq(null)}
          onRecordAnswer={recordQuizAnswer}
          onCompleteSession={recordQuizSessionComplete}
          onOpenPractice={handleOpenPractice}
          theme={data.settings.theme}
        />
      )}

      {activeTab === 'travel' && <TravelCards speechStatus={speechStatus} />}
    </AppShell>
  );
};

export default App;
