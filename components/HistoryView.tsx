
import React, { useState, useMemo, useRef } from 'react';
import { NoteData } from '../types';

interface HistoryViewProps {
  history: NoteData[];
  onSelectNote: (note: NoteData) => void;
  onBack: () => void;
  onDeleteNote: (id: string) => void;
  onUpdateHistory: (newHistory: NoteData[]) => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ 
  history, 
  onSelectNote, 
  onBack, 
  onDeleteNote, 
  onUpdateHistory
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const moods = useMemo(() => {
    const uniqueMoods = Array.from(new Set(history.map(h => h.mood)));
    return uniqueMoods.sort();
  }, [history]);

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      const matchesSearch = item.topic.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            item.summary.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesMood = selectedMood ? item.mood === selectedMood : true;
      return matchesSearch && matchesMood;
    }).sort((a, b) => b.timestamp - a.timestamp);
  }, [history, searchQuery, selectedMood]);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const formatDuration = (seconds: number | undefined) => {
    if (seconds === undefined) return '';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleExport = () => {
    if (history.length === 0) {
      alert("No data to export.");
      return;
    }
    const dataStr = JSON.stringify(history, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const date = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `memomind_backup_${date}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target?.result as string);
        if (Array.isArray(importedData)) {
          // Merge logic: avoid duplicates based on ID
          const existingIds = new Set(history.map(n => n.id));
          const newNotes = importedData.filter((n: any) => n.id && !existingIds.has(n.id));
          
          if (newNotes.length === 0) {
            alert("No new notes found in this file.");
          } else {
            const updatedHistory = [...newNotes, ...history];
            onUpdateHistory(updatedHistory);
            alert(`Successfully imported ${newNotes.length} notes.`);
          }
        } else {
          alert("Invalid file format. Please use a valid MemoMind backup file.");
        }
      } catch (err) {
        alert("Error parsing backup file.");
      }
    };
    reader.readAsText(file);
    // Clear input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex flex-col h-full w-full bg-ios-bg">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImport} 
        accept=".json" 
        className="hidden" 
      />

      {/* Header */}
      <div className="p-4 pt-6 border-b border-white/10 bg-ios-card/80 backdrop-blur-xl sticky top-0 z-30">
        <div className="flex items-center justify-between mb-4">
          <button 
            onClick={onBack}
            className="text-ios-blue text-lg flex items-center gap-1"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            MemoMind
          </button>
          <h1 className="text-xl font-bold text-white">History</h1>
          <div className="w-10"></div>
        </div>

        {/* Data Management Buttons */}
        <div className="flex gap-2 mb-4">
          <button 
            onClick={handleExport}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-ios-gray hover:text-white hover:bg-white/10 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Export
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-ios-gray hover:text-white hover:bg-white/10 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Import
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative mb-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-ios-gray" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 bg-white/10 border-none rounded-xl text-white placeholder-ios-gray focus:ring-2 focus:ring-ios-blue text-sm transition-all"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Mood Filters */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setSelectedMood(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedMood === null ? 'bg-ios-blue text-white' : 'bg-white/5 text-ios-gray'
            }`}
          >
            All
          </button>
          {moods.map(mood => (
            <button
              key={mood}
              onClick={() => setSelectedMood(mood === selectedMood ? null : mood)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedMood === mood ? 'bg-ios-blue text-white' : 'bg-white/5 text-ios-gray'
              }`}
            >
              {mood}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 no-scrollbar pb-24">
        {filteredHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-ios-gray" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <p className="text-ios-gray">No notes found</p>
          </div>
        ) : (
          filteredHistory.map((note) => (
            <div 
              key={note.id}
              className="group relative"
            >
              <button
                onClick={() => onSelectNote(note)}
                className="w-full text-left bg-ios-card/50 hover:bg-ios-card border border-white/5 rounded-2xl p-4 transition-all active:scale-[0.98] flex justify-between items-center"
              >
                <div className="flex-1 min-w-0 pr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ios-blue bg-ios-blue/10 px-1.5 py-0.5 rounded">
                      {note.mood}
                    </span>
                    <span className="text-xs text-ios-gray">{formatDate(note.timestamp)}</span>
                    {note.duration !== undefined && (
                      <span className="text-[10px] font-mono font-bold text-ios-gray bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                        {formatDuration(note.duration)}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-white truncate">{note.topic}</h3>
                  <p className="text-sm text-ios-gray line-clamp-1">{note.summary}</p>
                </div>
                <svg className="w-5 h-5 text-ios-gray/50 group-hover:text-ios-blue transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteNote(note.id);
                }}
                className="absolute -top-1 -right-1 w-6 h-6 bg-ios-red text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity scale-75 group-hover:scale-100 shadow-lg z-10"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HistoryView;
