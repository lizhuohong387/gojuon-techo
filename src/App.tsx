import React, { useState } from 'react';
import { GojuonChart } from './components/Chart/GojuonChart';
import { AppShell } from './components/Layout/AppShell';
import { HandwritingStudio } from './components/Practice/HandwritingStudio';
import { ProgressView } from './components/Progress/ProgressView';
import { QuizView } from './components/Quiz/QuizView';
import { TravelCards } from './components/Travel/TravelCards';
import { useAppState } from './hooks/useAppState';
import type { AppTab, KanaScript, QuizScopeMode } from './types';

export const App: React.FC = () => {
  const {
    data,
    masteredSet,
    masteredCounts,
    speechStatus,
    toggleMastered,
    recordQuizAnswer,
    recordQuizSessionComplete,
    removeMistake,
    toggleTheme,
    toggleJpFont,
    importJsonString,
    resetAllProgress,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<AppTab>('chart');
  const [practicePairId, setPracticePairId] = useState<string>('a');
  const [practiceScript, setPracticeScript] = useState<KanaScript>('hiragana');
  const [quizInitialScope, setQuizInitialScope] = useState<QuizScopeMode | undefined>(
    undefined
  );

  const handleOpenPractice = (pairId: string, script: KanaScript) => {
    setPracticePairId(pairId);
    setPracticeScript(script);
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartMistakeQuiz = () => {
    setQuizInitialScope('mistakes-unmastered');
    setActiveTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      theme={data.settings.theme}
      onToggleTheme={toggleTheme}
      jpFont={data.settings.jpFont}
      onToggleJpFont={toggleJpFont}
      masteredTotal={masteredCounts.total}
      mistakeCount={Object.keys(data.mistakes).length}
    >
      {activeTab === 'chart' && (
        <GojuonChart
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
          masteredSet={masteredSet}
          onToggleMastered={toggleMastered}
          theme={data.settings.theme}
        />
      )}

      {activeTab === 'quiz' && (
        <QuizView
          masteredSet={masteredSet}
          mistakes={data.mistakes}
          speechStatus={speechStatus}
          initialScopeMode={quizInitialScope}
          onRecordAnswer={recordQuizAnswer}
          onCompleteSession={recordQuizSessionComplete}
          onOpenPractice={handleOpenPractice}
        />
      )}

      {activeTab === 'travel' && <TravelCards speechStatus={speechStatus} />}

      {activeTab === 'progress' && (
        <ProgressView
          data={data}
          masteredCounts={masteredCounts}
          onOpenPractice={handleOpenPractice}
          onStartMistakeQuiz={handleStartMistakeQuiz}
          onRemoveMistake={removeMistake}
          onImportJson={importJsonString}
          onResetAll={resetAllProgress}
        />
      )}
    </AppShell>
  );
};

export default App;
