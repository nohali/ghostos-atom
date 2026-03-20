import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Mail, Ghost, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { AuthGateway } from '../core/AuthGateway';

import { IVE_SPRINGS, Z_INDEX } from '../config/designTokens';

export const Login: React.FC = () => {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('rachid@getlood.com');
  const [password, setPassword] = useState('ghost');
  const [name, setName] = useState('Rachid');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const authGateway = AuthGateway.getInstance();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      let success = false;
      if (isSignup) {
        success = await authGateway.signup(email, password, name);
      } else {
        success = await authGateway.login(email, password);
      }
      
      if (!success) {
        setError(isSignup ? 'Échec de la création du compte.' : 'Identifiants invalides. Veuillez réessayer.');
      }
    } catch (err) {
      setError('Une erreur réseau est survenue.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[var(--background)] flex items-center justify-center" style={{ zIndex: Z_INDEX.overlay }}>
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[var(--ghost-blue)]/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[var(--phantom-purple)]/10 blur-[120px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={IVE_SPRINGS.gentle}
        className="w-full max-w-md p-8 glass-ultraThick rounded-[32px] border border-white/10 ghost-shadow-xl relative z-10"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-[var(--ghost-blue)] flex items-center justify-center mb-4 shadow-lg shadow-[var(--ghost-blue)]/30">
            <Ghost size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight">Ghost OS</h1>
          <p className="text-[var(--text-muted)] text-sm font-medium uppercase tracking-widest mt-1">v15 Atomic Edition</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest ml-1">Nom complet</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 px-4 text-sm outline-none focus:border-[var(--ghost-blue)]/50 transition-all focus:bg-white/10"
                  placeholder="Votre nom"
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest ml-1">Email</label>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm outline-none focus:border-[var(--ghost-blue)]/50 transition-all focus:bg-white/10"
                placeholder="nom@exemple.com"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest ml-1">Mot de passe</label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm outline-none focus:border-[var(--ghost-blue)]/50 transition-all focus:bg-white/10"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 p-3 rounded-xl bg-[var(--alert-coral)]/10 border border-[var(--alert-coral)]/20 text-[var(--alert-coral)] text-xs font-bold"
            >
              <AlertCircle size={14} />
              <span>{error}</span>
            </motion.div>
          )}

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-[var(--ghost-blue)] hover:bg-[var(--ghost-blue)]/90 text-white rounded-2xl py-4 font-bold text-sm transition-all shadow-lg shadow-[var(--ghost-blue)]/20 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                <span>{isSignup ? 'Créer mon compte' : 'Accéder au Système'}</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>

          <button 
            type="button"
            onClick={() => setIsSignup(!isSignup)}
            className="w-full text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest hover:text-[var(--text-primary)] transition-colors mt-2"
          >
            {isSignup ? 'Déjà un compte ? Se connecter' : 'Pas de compte ? Créer un profil'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-widest">
            Souveraineté Numérique · GETLOOD France
          </p>
        </div>
      </motion.div>
    </div>
  );
};
