import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, FileText, Folder, AlertTriangle } from 'lucide-react';
import { TrashAtom, TrashItem } from '../core/TrashAtom';

export const TrashApp: React.FC = () => {
  const [files, setFiles] = useState<TrashItem[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const trashAtom = TrashAtom.getInstance();
    setFiles(trashAtom.getItems());
    
    const unsubscribe = trashAtom.onChange((atom) => {
      if ((atom as any).uiState?.items) {
        setFiles((atom as any).uiState.items);
      }
    });
    
    return () => { unsubscribe(); };
  }, []);

  const emptyTrash = () => {
    TrashAtom.getInstance().emptyTrash();
    setShowConfirm(false);
  };

  const restoreFile = (id: string) => {
    TrashAtom.getInstance().restoreItem(id);
  };

  return (
    <div className="flex flex-col h-full bg-[var(--background)] text-[var(--text-primary)] relative">
      {/* Toolbar */}
      <div className="h-14 border-b border-white/10 flex items-center px-4 justify-between bg-white/5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Trash2 size={20} className="text-[var(--text-muted)]" />
          <span className="font-semibold">Corbeille</span>
        </div>
        <button 
          onClick={() => setShowConfirm(true)}
          disabled={files.length === 0}
          className="px-4 py-1.5 rounded-lg bg-[var(--alert-coral)]/20 text-[var(--alert-coral)] text-xs font-bold uppercase tracking-widest hover:bg-[var(--alert-coral)]/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Vider
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {files.length > 0 ? (
          <div className="flex flex-col">
            <div className="flex items-center px-4 py-2 border-b border-white/10 text-xs font-semibold text-[var(--text-muted)]">
              <div className="flex-1">Nom</div>
              <div className="w-40">Date de suppression</div>
              <div className="w-24">Taille</div>
              <div className="w-24 text-right">Action</div>
            </div>
            {files.map((file) => (
              <div key={file.id} className="flex items-center px-4 py-3 hover:bg-white/5 border-b border-white/5 last:border-0 group transition-colors">
                <div className="flex-1 flex items-center gap-3">
                  <div className="text-[var(--text-muted)]">
                    {file.type === 'folder' ? <Folder size={18} fill="currentColor" className="opacity-50" /> : <FileText size={18} className="opacity-50" />}
                  </div>
                  <span className="text-sm font-medium">{file.name}</span>
                </div>
                <div className="w-40 text-[var(--text-muted)] text-xs">{file.deletedAt.toLocaleDateString()} {file.deletedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                <div className="w-24 text-[var(--text-muted)] text-xs">{file.size}</div>
                <div className="w-24 text-right">
                  <button 
                    onClick={() => restoreFile(file.id)}
                    className="text-[10px] font-bold text-[var(--ghost-blue)] uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity hover:underline"
                  >
                    Restaurer
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-50">
            <Trash2 size={64} className="mb-4" />
            <h2 className="text-lg font-bold">La corbeille est vide</h2>
            <p className="text-sm">Les éléments supprimés apparaîtront ici.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showConfirm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[var(--surface-1)] border border-white/10 p-6 rounded-2xl shadow-2xl max-w-sm w-full mx-4"
            >
              <div className="flex items-center gap-4 mb-4 text-[var(--alert-coral)]">
                <AlertTriangle size={32} />
                <h3 className="text-lg font-bold text-white">Vider la corbeille ?</h3>
              </div>
              <p className="text-[var(--text-muted)] text-sm mb-6">
                Voulez-vous vraiment supprimer définitivement les éléments de la corbeille ? Cette action est irréversible.
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setShowConfirm(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-sm font-medium transition-colors"
                >
                  Annuler
                </button>
                <button 
                  onClick={emptyTrash}
                  className="px-4 py-2 rounded-lg bg-[var(--alert-coral)] hover:bg-[var(--alert-coral)]/80 text-white text-sm font-bold transition-colors"
                >
                  Vider la corbeille
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
