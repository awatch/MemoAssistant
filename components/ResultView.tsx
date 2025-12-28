import React, { useRef, useState, useEffect } from 'react';
import { NoteData } from '../types';

interface ResultViewProps {
  data: NoteData;
  audioUrl: string | null;
  onBack: () => void;
}

const ResultView: React.FC<ResultViewProps> = ({ data, audioUrl, onBack }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.onended = () => setIsPlaying(false);
      audioRef.current = audio;
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUrl]);

  const togglePlay = () => {
    if (audioRef.current) {
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current.play().catch(err => {
              console.error("Playback error:", err);
            });
            setIsPlaying(true);
        }
    }
  };

  const handleSaveMarkdown = () => {
    const dateStr = new Date(data.timestamp).toLocaleString();
    
    let markdown = `# ${data.topic}\n\n`;
    markdown += `**Date:** ${dateStr}\n`;
    markdown += `**Mood:** ${data.mood}\n\n`;
    
    markdown += `## Summary\n${data.summary}\n\n`;
    
    markdown += `## Key Points\n`;
    data.keyPoints.forEach(point => {
      markdown += `- ${point}\n`;
    });
    markdown += `\n`;
    
    if (data.actionItems && data.actionItems.length > 0) {
      markdown += `## Action Items\n`;
      data.actionItems.forEach(item => {
        markdown += `- [ ] ${item}\n`;
      });
      markdown += `\n`;
    }

    markdown += `## Full Transcript\n${data.transcript}\n`;

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const safeTopic = data.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const dateStamp = new Date(data.timestamp).toISOString().split('T')[0];
    
    link.href = url;
    link.download = `${safeTopic}_${dateStamp}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveTranscript = () => {
    const blob = new Blob([data.transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const safeTopic = data.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const dateStamp = new Date(data.timestamp).toISOString().split('T')[0];
    
    link.href = url;
    link.download = `${safeTopic}_transcript_${dateStamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveAudio = async () => {
    if (!audioUrl) return;

    try {
      const response = await fetch(audioUrl);
      const blob = await response.blob();
      
      let extension = 'mp3'; 
      if (blob.type.includes('mp4')) extension = 'm4a';
      else if (blob.type.includes('webm')) extension = 'webm';
      else if (blob.type.includes('ogg')) extension = 'ogg';
      else if (blob.type.includes('mpeg')) extension = 'mp3';

      const safeTopic = data.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const dateStamp = new Date(data.timestamp).toISOString().split('T')[0];
      const filename = `${safeTopic}_${dateStamp}.${extension}`;

      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Failed to save audio:", error);
      alert("Could not save audio file.");
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-ios-bg">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-ios-card/50 backdrop-blur-md sticky top-0 z-20">
        <button 
          onClick={onBack}
          className="text-ios-blue text-lg flex items-center gap-1 hover:opacity-80 transition-opacity"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <span className="text-white font-semibold truncate px-2">Note Details</span>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleSaveTranscript}
            className="text-ios-blue p-1.5 rounded-full hover:bg-white/5 transition-colors"
            title="Download Transcript"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>
          <button 
            onClick={handleSaveAudio}
            className="text-ios-blue p-1.5 rounded-full hover:bg-white/5 transition-colors"
            title="Download Audio"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
          <button 
            onClick={handleSaveMarkdown}
            className="text-ios-blue p-1.5 rounded-full hover:bg-white/5 transition-colors"
            title="Download Complete Record"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-24 no-scrollbar">
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-1 bg-white/10 rounded-md text-[10px] font-bold text-ios-gray uppercase tracking-wider">
              {data.mood}
            </span>
            <span className="text-xs text-ios-gray">
              {new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white leading-tight">{data.topic}</h1>
        </div>
        
        {audioUrl && (
          <div className="bg-ios-card rounded-2xl p-4 shadow-lg border border-white/5 flex items-center justify-between gap-4">
             <div className="flex items-center gap-4">
               <button 
                 onClick={togglePlay}
                 className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 text-white transition-all transform active:scale-95 ${isPlaying ? 'bg-ios-red' : 'bg-ios-blue shadow-[0_0_15px_rgba(0,122,255,0.3)]'}`}
               >
                  {isPlaying ? (
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                  ) : (
                      <svg className="w-5 h-5 fill-current ml-0.5" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                  )}
               </button>
               <div>
                   <div className="text-sm font-semibold text-white">Recording</div>
                   <div className="text-xs text-ios-gray">{isPlaying ? 'Playing...' : 'Tap to listen'}</div>
               </div>
             </div>
             <button 
                onClick={handleSaveAudio}
                className="flex flex-col items-center gap-1 text-ios-blue hover:text-white transition-colors px-2"
             >
                <div className="p-2 bg-white/5 rounded-xl border border-white/5">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                   </svg>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-tighter">MP3</span>
             </button>
          </div>
        )}

        {/* Summary Card */}
        <div className="bg-ios-card rounded-2xl p-5 shadow-lg border border-white/5">
          <h3 className="text-ios-blue text-xs font-bold uppercase mb-3 flex items-center gap-2 tracking-widest">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg>
            Summary
          </h3>
          <p className="text-gray-200 leading-relaxed text-lg">
            {data.summary}
          </p>
        </div>

        {/* Key Points Card */}
        <div className="bg-ios-card rounded-2xl p-5 shadow-lg border border-white/5">
          <h3 className="text-green-500 text-xs font-bold uppercase mb-3 flex items-center gap-2 tracking-widest">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Key Points
          </h3>
          <ul className="space-y-4">
            {data.keyPoints.map((point, idx) => (
              <li key={idx} className="flex gap-3 text-gray-300">
                <span className="text-green-500/50 text-lg mt-0.5">•</span>
                <span className="leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Transcript Card */}
        <div className="bg-ios-card rounded-2xl p-5 shadow-lg border border-white/5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-purple-400 text-xs font-bold uppercase flex items-center gap-2 tracking-widest">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11h-6m-2 0H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              Full Transcript
            </h3>
            <button 
              onClick={handleSaveTranscript}
              className="text-ios-blue text-xs font-semibold flex items-center gap-1 active:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Save Text
            </button>
          </div>
          <div className="max-h-60 overflow-y-auto no-scrollbar bg-black/20 rounded-xl p-4 border border-white/5">
            <p className="text-gray-400 text-sm leading-relaxed whitespace-pre-wrap font-mono italic">
              {data.transcript}
            </p>
          </div>
        </div>

        {/* Action Items Card */}
         {data.actionItems && data.actionItems.length > 0 && (
          <div className="bg-ios-card rounded-2xl p-5 shadow-lg border border-white/5">
            <h3 className="text-ios-red text-xs font-bold uppercase mb-3 flex items-center gap-2 tracking-widest">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Action Items
            </h3>
            <ul className="space-y-3">
              {data.actionItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full border border-ios-red/40 mt-0.5 flex-shrink-0 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-ios-red/20 opacity-0 active:opacity-100 transition-opacity" />
                  </div>
                  <span className="text-gray-300 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
         )}
      </div>
    </div>
  );
};

export default ResultView;