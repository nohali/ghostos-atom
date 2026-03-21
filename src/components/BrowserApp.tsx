import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, Home, Search, Lock } from 'lucide-react';

export const BrowserApp: React.FC = () => {
  const [url, setUrl] = useState('https://www.google.com');
  const [inputUrl, setInputUrl] = useState('https://www.google.com');
  const [loading, setLoading] = useState(false);

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault();
    let finalUrl = inputUrl;
    if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
      finalUrl = 'https://' + finalUrl;
    }
    setUrl(finalUrl);
    setInputUrl(finalUrl);
    setLoading(true);
  };

  const handleIframeLoad = () => {
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full bg-[var(--background)] text-[var(--text-primary)]">
      {/* Toolbar */}
      <div className="h-14 border-b border-white/10 flex items-center px-4 gap-4 bg-white/5 backdrop-blur-md">
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
            <ChevronLeft size={18} />
          </button>
          <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
            <ChevronRight size={18} />
          </button>
          <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors" onClick={() => setLoading(true)}>
            <RotateCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors" onClick={() => { setUrl('https://www.google.com'); setInputUrl('https://www.google.com'); }}>
            <Home size={16} />
          </button>
        </div>
        
        <form onSubmit={handleNavigate} className="flex-1 max-w-2xl mx-auto relative">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Lock size={12} className="text-[var(--text-muted)]" />
          </div>
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            className="w-full bg-black/20 border border-white/10 rounded-md py-1.5 pl-8 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ghost-blue)]/50 text-center transition-all focus:text-left"
            placeholder="Rechercher ou saisir une URL"
          />
        </form>
      </div>

      {/* Content */}
      <div className="flex-1 bg-white relative">
        {loading && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
            <div className="w-8 h-8 border-4 border-[var(--ghost-blue)] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <iframe
          src={url}
          className="w-full h-full border-none"
          onLoad={handleIframeLoad}
          sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
          title="Browser"
        />
      </div>
    </div>
  );
};
