
import React, { useState, useCallback, useEffect } from 'react';
import { AppState, NoteData, ProcessingMethod } from './types';
import Recorder from './components/Recorder';
import Processing from './components/Processing';
import ResultView from './components/ResultView';
import HistoryView from './components/HistoryView';
import { processAudioDirectly, transcribeAudio, analyzeTranscriptText } from './services/gemini';

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [currentNote, setCurrentNote] = useState<NoteData | null>(null);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<NoteData[]>([]);
  const [processingStatus, setProcessingStatus] = useState<string>("Analyzing...");

  useEffect(() => {
    const saved = localStorage.getItem('memo_mind_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('memo_mind_history', JSON.stringify(history));
  }, [history]);

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
      reader.readAsDataURL(blob);
    });
  };

  const handleRecordingComplete = useCallback(async (audioBlob: Blob, duration: number, method: ProcessingMethod, nativeTranscript?: string) => {
    const url = URL.createObjectURL(audioBlob);
    setCurrentAudioUrl(url);
    setAppState(AppState.PROCESSING);
    
    try {
      let finalNote: NoteData;

      if (method === ProcessingMethod.NATIVE) {
        setProcessingStatus("Generating summary from native transcript...");
        
        // If native recognition failed or was empty, fall back to AI transcription
        let transcriptToUse = nativeTranscript || "";
        
        if (!transcriptToUse.trim()) {
           setProcessingStatus("Native failed. Extracting via AI...");
           const base64Audio = await blobToBase64(audioBlob);
           transcriptToUse = await transcribeAudio(base64Audio, audioBlob.type || 'audio/mp4');
        }

        const analysis = await analyzeTranscriptText(transcriptToUse);
        
        finalNote = {
          ...analysis,
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          duration,
          method
        };
      } else {
        setProcessingStatus("Uploading audio to Gemini...");
        const base64Audio = await blobToBase64(audioBlob);
        const result = await processAudioDirectly(base64Audio, audioBlob.type || 'audio/mp4');
        finalNote = { ...result, duration, method };
      }
      
      setCurrentNote(finalNote);
      setHistory(prev => [finalNote, ...prev]);
      setAppState(AppState.RESULT);
    } catch (error) {
      alert("Processing failed. Please check your connection.");
      setAppState(AppState.IDLE);
    }
    setProcessingStatus("Analyzing...");
  }, []);

  return (
    <div className="h-full w-full bg-ios-bg text-white overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-blue-900/10 to-transparent pointer-events-none"></div>
      <main className="h-full w-full relative z-10">
        {(appState === AppState.IDLE || appState === AppState.RECORDING) && <Recorder onRecordingComplete={handleRecordingComplete} setAppState={setAppState} />}
        {appState === AppState.PROCESSING && <Processing status={processingStatus} />}
        {appState === AppState.HISTORY && <HistoryView history={history} onSelectNote={(n) => { setCurrentNote(n); setAppState(AppState.RESULT); }} onBack={() => setAppState(AppState.IDLE)} onDeleteNote={(id) => setHistory(h => h.filter(x => x.id !== id))} />}
        {appState === AppState.RESULT && currentNote && <ResultView data={currentNote} audioUrl={currentAudioUrl} onBack={() => { setAppState(AppState.IDLE); setCurrentNote(null); }} />}
      </main>
    </div>
  );
}

export default App;
