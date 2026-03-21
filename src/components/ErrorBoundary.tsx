import * as React from 'react';
import { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    (this as any).setState({ errorInfo });
    
    // Log to internal system if possible
    try {
      const journal = (window as any).ghostJournal;
      if (journal) {
        journal.append(`CRITICAL_ERROR: ${error.message}\n${errorInfo.componentStack}`);
      }
    } catch (e) {
      // Silent fail for logging
    }
  }

  private handleReset = () => {
    (this as any).setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  private handleGoHome = () => {
    (this as any).setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      if ((this as any).props.fallback) {
        return (this as any).props.fallback;
      }

      let displayError = {
        title: "Système Suspendu",
        message: "Une erreur critique a été détectée dans l'organisme numérique.",
        details: this.state.error?.message || "Erreur inconnue",
        code: `0x${Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase()}`
      };

      // Handle JSON-stringified errors (Firestore/DB context)
      try {
        if (this.state.error?.message && this.state.error.message.startsWith('{')) {
          const parsed = JSON.parse(this.state.error.message);
          if (parsed.error && parsed.operationType) {
            displayError.title = "Erreur de Persistance";
            displayError.message = `Une erreur est survenue lors d'une opération de ${parsed.operationType} sur ${parsed.path || 'la base de données'}.`;
            displayError.details = parsed.error;
            
            if (parsed.error.includes('insufficient permissions')) {
              displayError.message = "Accès refusé. Vous n'avez pas les permissions nécessaires pour cette action.";
            } else if (parsed.error.includes('client is offline')) {
              displayError.message = "Connexion perdue. Impossible de synchroniser les données avec le serveur.";
            }
          }
        }
      } catch (e) {
        // Fallback to default if parsing fails
      }

      return (
        <div className="min-h-screen bg-[#1E1E2E] flex items-center justify-center p-6 font-sans text-[#E8E8F0]">
          <div className="max-w-2xl w-full bg-[#2A2A3E] rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
            <div className="p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                  <AlertTriangle className="text-red-500" size={24} />
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight">{displayError.title}</h1>
                  <p className="text-[#9898B0] text-sm">{displayError.message}</p>
                </div>
              </div>

              <div className="bg-black/30 rounded-xl p-4 mb-8 font-mono text-xs overflow-auto max-h-48 border border-white/5">
                <div className="text-red-400 mb-2 font-bold">
                  {this.state.error?.name}: {displayError.details}
                </div>
                <div className="text-[#6868A0] whitespace-pre">
                  {this.state.errorInfo?.componentStack}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={this.handleReset}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-xl transition-all font-medium"
                >
                  <RefreshCcw size={18} />
                  Réinitialiser le Noyau
                </button>
                <button
                  onClick={this.handleGoHome}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-[#E8E8F0] rounded-xl border border-white/10 transition-all font-medium"
                >
                  <Home size={18} />
                  Retour à l'Accueil
                </button>
              </div>
            </div>
            
            <div className="px-8 py-4 bg-black/20 border-t border-white/5 flex justify-between items-center text-[10px] text-[#6868A0] uppercase tracking-widest">
              <span>Ghost OS v15 Atomic</span>
              <span>Error Code: {displayError.code}</span>
            </div>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
