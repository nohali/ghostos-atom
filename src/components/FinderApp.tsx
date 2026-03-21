import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Folder, FileText, ChevronRight, ChevronLeft, Search, LayoutGrid, List, HardDrive, Cloud, Clock, Star, Trash2, Image as ImageIcon, Code, Sparkles, Tag, ArrowUpDown, BrainCircuit } from 'lucide-react';
import { FinderAtom, FileEntry } from '../core/FinderAtom';
import { WindowManager } from '../core/WindowManager';
import { TrashAtom } from '../core/TrashAtom';

export const FinderApp: React.FC = () => {
  const [currentPath, setCurrentPath] = useState('/');
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarSelection, setSidebarSelection] = useState('recents');
  const [contextMenu, setContextMenu] = useState<{ file?: FileEntry, x: number, y: number, type: 'file' | 'empty' } | null>(null);
  const [selectedFile, setSelectedFile] = useState<FileEntry | null>(null);
  const [isQuickLookOpen, setIsQuickLookOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size'>('name');
  const [sortDesc, setSortDesc] = useState(false);

  useEffect(() => {
    const finder = FinderAtom.getInstance();
    const unsubscribe = finder.onChange((atom) => {
      if ((atom as any).uiState?.path) setCurrentPath((atom as any).uiState.path);
      if ((atom as any).uiState?.files) setFiles((atom as any).uiState.files);
    });
    
    // Initial load
    setCurrentPath((finder as any).uiState?.path || '/');
    setFiles((finder as any).uiState?.files || []);

    const handleClickOutside = () => setContextMenu(null);
    document.addEventListener('click', handleClickOutside);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' && selectedFile) {
        e.preventDefault();
        setIsQuickLookOpen(prev => !prev);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const currentFiles = files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
        if (currentFiles.length === 0) return;
        
        if (!selectedFile) {
          setSelectedFile(currentFiles[0]);
          return;
        }
        
        const idx = currentFiles.findIndex(f => f.name === selectedFile.name);
        if (idx >= 0) {
          let nextIdx = idx;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = Math.min(currentFiles.length - 1, idx + 1);
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = Math.max(0, idx - 1);
          setSelectedFile(currentFiles[nextIdx]);
        }
      } else if (e.key === 'Enter' && selectedFile) {
        if (selectedFile.type === 'directory') {
          FinderAtom.getInstance().navigate(currentPath + selectedFile.name + '/');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unsubscribe();
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedFile, files, searchQuery, currentPath]);

  const handleNavigate = (path: string) => {
    FinderAtom.getInstance().navigate(path);
  };

  const handleContextMenu = (e: React.MouseEvent, file?: FileEntry) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ file, x: e.clientX, y: e.clientY, type: file ? 'file' : 'empty' });
  };

  let filteredFiles = files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  filteredFiles.sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
    if (sortBy === 'date') cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
    if (sortBy === 'size') cmp = (a.size || '').localeCompare(b.size || '');
    return sortDesc ? -cmp : cmp;
  });

  const suggestedFiles = currentPath === '/' && !searchQuery ? filteredFiles.slice(0, 3) : [];

  return (
    <div className="flex h-full w-full bg-[var(--background)] text-[var(--text-primary)] overflow-hidden rounded-b-xl relative">
      {/* Sidebar */}
      <div className="w-48 bg-white/5 border-r border-white/10 flex flex-col p-2 select-none relative group">
        <div className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-[var(--ghost-blue)]/50 transition-colors z-10" />
        <div className="text-xs font-semibold text-[var(--text-muted)] mb-2 px-2 mt-2">Favoris</div>
        <SidebarItem icon={<Clock size={16} />} label="Récents" active={sidebarSelection === 'recents'} onClick={() => setSidebarSelection('recents')} />
        <SidebarItem icon={<Star size={16} />} label="Favoris" active={sidebarSelection === 'favorites'} onClick={() => setSidebarSelection('favorites')} />
        <SidebarItem icon={<Folder size={16} />} label="Documents" active={sidebarSelection === 'documents'} onClick={() => setSidebarSelection('documents')} />
        <SidebarItem icon={<Cloud size={16} />} label="iCloud Drive" active={sidebarSelection === 'icloud'} onClick={() => setSidebarSelection('icloud')} />
        
        <div className="text-xs font-semibold text-[var(--text-muted)] mt-6 mb-2 px-2">Emplacements</div>
        <SidebarItem icon={<HardDrive size={16} />} label="Macintosh HD" active={sidebarSelection === 'hd'} onClick={() => setSidebarSelection('hd')} />
        
        <div className="mt-auto">
          <SidebarItem icon={<Trash2 size={16} />} label="Corbeille" active={sidebarSelection === 'trash'} onClick={() => { setSidebarSelection('trash'); WindowManager.getInstance().openApp('trash-app', 'Corbeille'); }} />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="h-14 border-b border-white/10 flex items-center px-4 justify-between bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="flex gap-1">
              <button 
                className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                onClick={() => {
                  const parts = currentPath.split('/').filter(Boolean);
                  if (parts.length > 0) {
                    parts.pop();
                    handleNavigate('/' + parts.join('/') + (parts.length > 0 ? '/' : ''));
                  }
                }}
              >
                <ChevronLeft size={18} />
              </button>
              <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors opacity-50 cursor-not-allowed">
                <ChevronRight size={18} />
              </button>
            </div>
            <div className="flex items-center text-sm font-semibold text-[var(--text-muted)]">
              <span className="hover:text-white cursor-pointer transition-colors" onClick={() => handleNavigate('/')}>Root</span>
              {currentPath.split('/').filter(Boolean).map((part, idx, arr) => (
                <React.Fragment key={idx}>
                  <ChevronRight size={14} className="mx-1 opacity-50" />
                  <span 
                    className={`hover:text-white cursor-pointer transition-colors ${idx === arr.length - 1 ? 'text-white' : ''}`}
                    onClick={() => handleNavigate('/' + arr.slice(0, idx + 1).join('/') + '/')}
                  >
                    {part}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-white/10 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors border border-white/5"
              onClick={() => {
                if (sortBy === 'name') setSortBy('date');
                else if (sortBy === 'date') setSortBy('size');
                else setSortBy('name');
                setSortDesc(!sortDesc);
              }}
            >
              <ArrowUpDown size={14} />
              Trier par {sortBy === 'name' ? 'Nom' : sortBy === 'date' ? 'Date' : 'Taille'}
            </button>
            <div className="flex bg-white/5 rounded-lg p-0.5 border border-white/10">
              <button 
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white/10 text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid size={16} />
              </button>
              <button 
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white/10 text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                onClick={() => setViewMode('list')}
              >
                <List size={16} />
              </button>
            </div>
            <div className="relative">
              <Sparkles size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ghost-blue)]" />
              <input 
                type="text" 
                placeholder="Recherche intelligente..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--ghost-blue)] w-56 transition-all"
              />
            </div>
          </div>
        </div>

        {/* File Area */}
        <div 
          className="flex-1 overflow-y-auto p-4 flex flex-col"
          onContextMenu={(e) => handleContextMenu(e)}
          onClick={() => setSelectedFile(null)}
        >
          {suggestedFiles.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ghost-blue)] mb-3 px-2">
                <BrainCircuit size={14} />
                Suggérés par l'IA
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-4">
                {suggestedFiles.map((file, idx) => (
                  <FileIcon 
                    key={`sug-${idx}`} 
                    file={file} 
                    selected={selectedFile?.name === file.name}
                    onClick={(e) => { e.stopPropagation(); setSelectedFile(file); }}
                    onDoubleClick={() => file.type === 'directory' && handleNavigate(currentPath + file.name + '/')} 
                    onContextMenu={(e) => { setSelectedFile(file); handleContextMenu(e, file); }} 
                  />
                ))}
              </div>
              <div className="h-px bg-white/10 my-4 mx-2" />
            </div>
          )}

          {filteredFiles.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-[var(--text-muted)] opacity-50">
              <Search size={48} className="mb-4" />
              <p className="text-lg font-medium">Aucun élément trouvé</p>
              <p className="text-sm">Essayez une autre recherche ou naviguez ailleurs.</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-4">
              {filteredFiles.map((file, idx) => (
                <FileIcon 
                  key={idx} 
                  file={file} 
                  selected={selectedFile?.name === file.name}
                  onClick={(e) => { e.stopPropagation(); setSelectedFile(file); }}
                  onDoubleClick={() => file.type === 'directory' && handleNavigate(currentPath + file.name + '/')} 
                  onContextMenu={(e) => { setSelectedFile(file); handleContextMenu(e, file); }} 
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="flex items-center px-4 py-2 border-b border-white/10 text-xs font-semibold text-[var(--text-muted)]">
                <div className="flex-1">Nom</div>
                <div className="w-32">Date de modification</div>
                <div className="w-24">Taille</div>
                <div className="w-24">Type</div>
              </div>
              {filteredFiles.map((file, idx) => (
                <FileListItem 
                  key={idx} 
                  file={file} 
                  selected={selectedFile?.name === file.name}
                  onClick={(e) => { e.stopPropagation(); setSelectedFile(file); }}
                  onDoubleClick={() => file.type === 'directory' && handleNavigate(currentPath + file.name + '/')} 
                  onContextMenu={(e) => { setSelectedFile(file); handleContextMenu(e, file); }} 
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {contextMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.1 }}
            className="fixed z-[3000] w-48 glass-ultraThick border border-white/20 rounded-xl shadow-2xl py-1 overflow-hidden"
            style={{ left: Math.max(10, Math.min(window.innerWidth - 200, contextMenu.x)), top: Math.max(10, Math.min(window.innerHeight - 200, contextMenu.y)) }}
          >
            {contextMenu.type === 'file' && contextMenu.file ? (
              <>
                <div 
                  className="px-3 py-1 text-sm text-[var(--text-primary)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-pointer flex justify-between items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (contextMenu.file?.type === 'directory') {
                      handleNavigate(currentPath + contextMenu.file.name + '/');
                    } else {
                      // Open file logic here
                    }
                    setContextMenu(null);
                  }}
                >
                  Ouvrir
                </div>
                <div className="h-px bg-white/10 my-1 mx-2" />
                <div 
                  className="px-3 py-1 text-sm text-[var(--text-primary)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-pointer flex justify-between items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    setContextMenu(null);
                  }}
                >
                  Copier
                </div>
                <div 
                  className="px-3 py-1 text-sm text-[var(--text-primary)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-pointer flex justify-between items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    setContextMenu(null);
                  }}
                >
                  Dupliquer
                </div>
                <div className="h-px bg-white/10 my-1 mx-2" />
                <div 
                  className="px-3 py-1 text-sm text-[var(--ghost-blue)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-pointer flex items-center gap-2 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setContextMenu(null);
                  }}
                >
                  <Sparkles size={14} />
                  Analyser avec l'IA
                </div>
                <div className="h-px bg-white/10 my-1 mx-2" />
                <div 
                  className="px-3 py-1 text-sm text-red-400 hover:bg-red-500 hover:text-white cursor-pointer flex justify-between items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (contextMenu.file) {
                      TrashAtom.getInstance().addItem({
                        name: contextMenu.file.name,
                        type: contextMenu.file.type === 'directory' ? 'folder' : 'file',
                        size: contextMenu.file.size || '--',
                        originalPath: currentPath + contextMenu.file.name
                      });
                    }
                    setContextMenu(null);
                  }}
                >
                  Placer dans la corbeille
                </div>
              </>
            ) : (
              <>
                <div 
                  className="px-3 py-1 text-sm text-[var(--text-primary)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-pointer flex justify-between items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    setContextMenu(null);
                  }}
                >
                  Nouveau dossier
                </div>
                <div 
                  className="px-3 py-1 text-sm text-[var(--text-primary)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-pointer flex justify-between items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    setContextMenu(null);
                  }}
                >
                  Nouveau fichier
                </div>
                <div className="h-px bg-white/10 my-1 mx-2" />
                <div 
                  className="px-3 py-1 text-sm text-[var(--text-primary)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-pointer flex justify-between items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    setContextMenu(null);
                  }}
                >
                  Obtenir des informations
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isQuickLookOpen && selectedFile && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[4000] flex items-center justify-center p-12 pointer-events-none"
          >
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto" onClick={() => setIsQuickLookOpen(false)} />
            <div className="relative z-10 w-full max-w-3xl h-full max-h-[80vh] glass-ultraThick rounded-2xl border border-white/20 shadow-2xl flex flex-col overflow-hidden pointer-events-auto">
              <div className="h-12 border-b border-white/10 flex items-center justify-between px-4 bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="text-[var(--ghost-blue)]">
                    {selectedFile.type === 'directory' ? <Folder size={20} fill="currentColor" className="opacity-80" /> : <FileText size={20} className="opacity-80" />}
                  </div>
                  <span className="font-semibold">{selectedFile.name}</span>
                </div>
                <button 
                  onClick={() => setIsQuickLookOpen(false)}
                  className="px-3 py-1 rounded-md bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors"
                >
                  Fermer
                </button>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-black/20">
                <div className="w-32 h-32 flex items-center justify-center text-[var(--ghost-blue)] mb-6">
                  {selectedFile.type === 'directory' ? <Folder size={120} fill="currentColor" className="opacity-80" /> : <FileText size={120} className="opacity-80" />}
                </div>
                <h2 className="text-2xl font-semibold mb-2">{selectedFile.name}</h2>
                <div className="text-[var(--text-muted)] flex flex-col items-center gap-1">
                  <span>{selectedFile.type === 'directory' ? 'Dossier' : 'Document'}</span>
                  <span>{selectedFile.size || '--'}</span>
                  <span>Modifié le {new Date(selectedFile.updatedAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const SidebarItem: React.FC<{ icon: React.ReactNode; label: string; active?: boolean; onClick?: () => void }> = ({ icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-2 px-2 py-1.5 rounded-md w-full text-sm transition-colors ${active ? 'bg-[var(--ghost-blue)]/20 text-[var(--ghost-blue)]' : 'text-[var(--text-primary)] hover:bg-white/10'}`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const getFileIcon = (name: string, type: string, size: number) => {
  if (type === 'directory') return <Folder size={size} fill="currentColor" className="text-blue-400 opacity-80" />;
  if (name.endsWith('.png') || name.endsWith('.jpg')) return <ImageIcon size={size} className="text-purple-400 opacity-80" />;
  if (name.endsWith('.ts') || name.endsWith('.tsx') || name.endsWith('.js')) return <Code size={size} className="text-yellow-400 opacity-80" />;
  return <FileText size={size} className="text-gray-400 opacity-80" />;
};

const getFileTag = (name: string) => {
  if (name.endsWith('.png') || name.endsWith('.jpg')) return 'Image';
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'Code';
  if (name.includes('Facture') || name.includes('Invoice')) return 'Finance';
  return null;
};

const FileIcon: React.FC<{ file: FileEntry; selected?: boolean; onClick?: (e: React.MouseEvent) => void; onDoubleClick?: () => void; onContextMenu?: (e: React.MouseEvent) => void }> = ({ file, selected, onClick, onDoubleClick, onContextMenu }) => {
  const tag = getFileTag(file.name);
  return (
    <motion.div 
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      className={`relative flex flex-col items-center gap-2 p-2 rounded-xl cursor-pointer ${selected ? 'bg-white/20 ring-2 ring-[var(--ghost-blue)]' : 'hover:bg-white/5'}`}
    >
      {tag && (
        <div className="absolute top-1 right-1 bg-[var(--ghost-blue)] text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full shadow-md z-10">
          {tag}
        </div>
      )}
      <div className="w-16 h-16 flex items-center justify-center text-[var(--ghost-blue)]">
        {getFileIcon(file.name, file.type, 48)}
      </div>
      <span className={`text-xs text-center break-words w-full line-clamp-2 ${selected ? 'bg-[var(--ghost-blue)] text-white px-1 rounded' : ''}`}>{file.name}</span>
    </motion.div>
  );
};

const FileListItem: React.FC<{ file: FileEntry; selected?: boolean; onClick?: (e: React.MouseEvent) => void; onDoubleClick?: () => void; onContextMenu?: (e: React.MouseEvent) => void }> = ({ file, selected, onClick, onDoubleClick, onContextMenu }) => {
  const tag = getFileTag(file.name);
  return (
    <div 
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      className={`flex items-center px-4 py-2 cursor-pointer text-sm border-b border-white/5 last:border-0 ${selected ? 'bg-[var(--ghost-blue)] text-white' : 'hover:bg-white/5'}`}
    >
      <div className="flex-1 flex items-center gap-3">
        <div className={selected ? 'text-white' : 'text-[var(--ghost-blue)]'}>
          {getFileIcon(file.name, file.type, 16)}
        </div>
        <span>{file.name}</span>
        {tag && (
          <span className="ml-2 bg-white/10 text-[10px] font-bold px-1.5 py-0.5 rounded-md text-[var(--text-muted)]">
            {tag}
          </span>
        )}
      </div>
      <div className={`w-32 text-xs ${selected ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>{new Date(file.updatedAt).toLocaleDateString()}</div>
      <div className={`w-24 text-xs ${selected ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>{file.size || '--'}</div>
      <div className={`w-24 text-xs ${selected ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>{file.type === 'directory' ? 'Dossier' : 'Document'}</div>
    </div>
  );
};
