import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Edit, Trash2, Star, Sparkles, Bold, Italic, CheckSquare, Wand2, Tag, List } from 'lucide-react';

interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  isPinned: boolean;
  tags: string[];
}

const DEFAULT_NOTES: Note[] = [
  {
    id: '1',
    title: 'Idées de projet Ghost OS',
    content: '1. Améliorer le Finder\n2. Ajouter une app Notes avec IA\n3. Intégrer le VFS partout',
    updatedAt: Date.now() - 100000,
    isPinned: true,
    tags: ['Dev', 'OS']
  },
  {
    id: '2',
    title: 'Liste de courses',
    content: '- Lait\n- Café\n- Pain\n- Pommes',
    updatedAt: Date.now() - 500000,
    isPinned: false,
    tags: ['Personnel']
  }
];

export const NotesApp: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('ghost_notes');
    return saved ? JSON.parse(saved) : DEFAULT_NOTES;
  });
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const contentRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    localStorage.setItem('ghost_notes', JSON.stringify(notes));
  }, [notes]);

  const selectedNote = notes.find(n => n.id === selectedId) || null;

  const handleCreateNote = () => {
    const newNote: Note = {
      id: Date.now().toString(),
      title: '',
      content: '',
      updatedAt: Date.now(),
      isPinned: false,
      tags: []
    };
    setNotes([newNote, ...notes]);
    setSelectedId(newNote.id);
    setTimeout(() => contentRef.current?.focus(), 100);
  };

  const handleDeleteNote = (id: string) => {
    const newNotes = notes.filter(n => n.id !== id);
    setNotes(newNotes);
    if (selectedId === id) {
      setSelectedId(newNotes.length > 0 ? newNotes[0].id : null);
    }
  };

  const handleUpdateNote = (id: string, updates: Partial<Note>) => {
    setNotes(notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n));
  };

  const togglePin = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const note = notes.find(n => n.id === id);
    if (note) {
      handleUpdateNote(id, { isPinned: !note.isPinned });
    }
  };

  // AI Features (Simulated)
  const handleAISummarize = () => {
    if (!selectedNote) return;
    setAiLoading(true);
    setTimeout(() => {
      const summary = `\n\n--- Résumé IA ---\nCette note parle de : ${selectedNote.title || 'Sujet inconnu'}. Elle contient ${selectedNote.content.split(' ').length} mots.`;
      handleUpdateNote(selectedNote.id, { content: selectedNote.content + summary });
      setAiLoading(false);
    }, 1500);
  };

  const handleAIImprove = () => {
    if (!selectedNote) return;
    setAiLoading(true);
    setTimeout(() => {
      handleUpdateNote(selectedNote.id, { content: selectedNote.content + '\n\n[Texte amélioré par l\'IA : Plus clair et concis]' });
      setAiLoading(false);
    }, 1500);
  };

  const handleAITags = () => {
    if (!selectedNote) return;
    setAiLoading(true);
    setTimeout(() => {
      const newTags = [...new Set([...selectedNote.tags, 'IA', 'Auto'])];
      handleUpdateNote(selectedNote.id, { tags: newTags });
      setAiLoading(false);
    }, 1000);
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedNotes = filteredNotes.filter(n => n.isPinned).sort((a, b) => b.updatedAt - a.updatedAt);
  const unpinnedNotes = filteredNotes.filter(n => !n.isPinned).sort((a, b) => b.updatedAt - a.updatedAt);

  const formatDate = (ts: number) => {
    const date = new Date(ts);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { day: '2-digit', month: 'short' });
  };

  return (
    <div className="flex h-full w-full bg-[var(--background)] text-[var(--text-primary)] overflow-hidden rounded-b-xl">
      {/* Sidebar */}
      <div className="w-64 bg-white/5 border-r border-white/10 flex flex-col flex-shrink-0 backdrop-blur-xl">
        {/* Sidebar Header */}
        <div className="h-14 border-b border-white/10 flex items-center px-4 justify-between">
          <div className="flex gap-2">
             <button className="p-1.5 rounded-md hover:bg-white/10 transition-colors">
               <List size={18} className="text-[var(--text-muted)]" />
             </button>
          </div>
          <button 
            onClick={handleCreateNote}
            className="p-1.5 rounded-md hover:bg-white/10 transition-colors text-[#eab308]"
          >
            <Edit size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="p-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input 
              type="text" 
              placeholder="Rechercher" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-md pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#eab308] transition-all"
            />
          </div>
        </div>

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto">
          {pinnedNotes.length > 0 && (
            <div className="mb-4">
              <div className="px-4 py-1 text-xs font-semibold text-[var(--text-muted)]">Épinglées</div>
              {pinnedNotes.map(note => (
                <NoteListItem 
                  key={note.id} 
                  note={note} 
                  isSelected={selectedId === note.id} 
                  onClick={() => setSelectedId(note.id)}
                  onTogglePin={(e) => togglePin(note.id, e)}
                />
              ))}
            </div>
          )}
          
          <div>
            {pinnedNotes.length > 0 && <div className="px-4 py-1 text-xs font-semibold text-[var(--text-muted)]">Toutes les notes</div>}
            {unpinnedNotes.map(note => (
              <NoteListItem 
                key={note.id} 
                note={note} 
                isSelected={selectedId === note.id} 
                onClick={() => setSelectedId(note.id)}
                onTogglePin={(e) => togglePin(note.id, e)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-white/[0.02] relative">
        {selectedNote ? (
          <>
            {/* Toolbar */}
            <div className="h-14 border-b border-white/10 flex items-center px-4 justify-between">
              <div className="flex items-center gap-1">
                <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] transition-colors"><Bold size={16} /></button>
                <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] transition-colors"><Italic size={16} /></button>
                <div className="w-px h-4 bg-white/10 mx-1" />
                <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] transition-colors"><CheckSquare size={16} /></button>
              </div>
              
              <div className="flex items-center gap-2">
                {/* AI Tools */}
                <div className="flex bg-purple-500/10 rounded-lg p-0.5 border border-purple-500/20">
                  <button 
                    onClick={handleAISummarize}
                    disabled={aiLoading}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-purple-500/20 text-purple-400 text-xs font-medium transition-colors disabled:opacity-50"
                    title="Résumer avec l'IA"
                  >
                    <Sparkles size={14} />
                    Résumer
                  </button>
                  <button 
                    onClick={handleAIImprove}
                    disabled={aiLoading}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-purple-500/20 text-purple-400 text-xs font-medium transition-colors disabled:opacity-50"
                    title="Améliorer le style"
                  >
                    <Wand2 size={14} />
                    Améliorer
                  </button>
                  <button 
                    onClick={handleAITags}
                    disabled={aiLoading}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-purple-500/20 text-purple-400 text-xs font-medium transition-colors disabled:opacity-50"
                    title="Générer des tags"
                  >
                    <Tag size={14} />
                    Tags
                  </button>
                </div>
                
                <div className="w-px h-4 bg-white/10 mx-1" />
                
                <button 
                  onClick={() => handleDeleteNote(selectedNote.id)}
                  className="p-1.5 rounded-md hover:bg-red-500/20 text-[var(--text-muted)] hover:text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Editor */}
            <div className="flex-1 overflow-y-auto p-8 lg:px-16">
              <div className="max-w-3xl mx-auto">
                <div className="text-center text-xs text-[var(--text-muted)] mb-6">
                  {formatDate(selectedNote.updatedAt)}
                </div>
                
                {selectedNote.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {selectedNote.tags.map(tag => (
                      <span key={tag} className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-md text-xs text-[var(--text-muted)] flex items-center gap-1">
                        <Tag size={10} />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) => handleUpdateNote(selectedNote.id, { title: e.target.value })}
                  className="w-full bg-transparent text-3xl font-bold text-[var(--text-primary)] focus:outline-none mb-4 placeholder-white/20"
                  placeholder="Titre"
                />
                
                <textarea
                  ref={contentRef}
                  value={selectedNote.content}
                  onChange={(e) => handleUpdateNote(selectedNote.id, { content: e.target.value })}
                  className="w-full h-[calc(100vh-300px)] bg-transparent text-[var(--text-primary)] focus:outline-none resize-none placeholder-white/20 leading-relaxed"
                  placeholder="Commencez à écrire..."
                />
              </div>
            </div>
            
            {/* AI Loading Overlay */}
            <AnimatePresence>
              {aiLoading && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-10"
                >
                  <div className="bg-white/10 border border-white/20 rounded-xl p-4 flex items-center gap-3 shadow-2xl">
                    <Sparkles className="animate-spin text-purple-400" size={20} />
                    <span className="text-sm font-medium">L'IA réfléchit...</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-[var(--text-muted)] opacity-50">
            <Edit size={48} className="mb-4 text-white/20" />
            <p className="text-lg font-medium">Aucune note sélectionnée</p>
            <p className="text-sm">Sélectionnez une note ou créez-en une nouvelle.</p>
          </div>
        )}
      </div>
    </div>
  );
};

const NoteListItem: React.FC<{ note: Note; isSelected: boolean; onClick: () => void; onTogglePin: (e: React.MouseEvent) => void }> = ({ note, isSelected, onClick, onTogglePin }) => {
  const formatDate = (ts: number) => {
    const date = new Date(ts);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' });
  };

  return (
    <div 
      onClick={onClick}
      className={`group px-4 py-3 cursor-pointer border-b border-white/5 transition-colors relative ${isSelected ? 'bg-[#eab308]/20' : 'hover:bg-white/5'}`}
    >
      <div className={`font-semibold text-sm truncate pr-6 ${isSelected ? 'text-[#eab308]' : 'text-[var(--text-primary)]'}`}>
        {note.title || 'Nouvelle note'}
      </div>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-xs text-[var(--text-muted)] shrink-0">{formatDate(note.updatedAt)}</span>
        <span className="text-xs text-[var(--text-muted)] truncate opacity-70">{note.content || 'Pas de texte supplémentaire'}</span>
      </div>
      
      <button 
        onClick={onTogglePin}
        className={`absolute right-3 top-3 p-1 rounded-md transition-opacity ${note.isPinned ? 'opacity-100 text-[#eab308]' : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-white'}`}
      >
        <Star size={14} fill={note.isPinned ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
};
