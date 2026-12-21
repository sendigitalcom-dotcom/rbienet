import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Une erreur technique est survenue lors du chargement des données.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error?.includes('permission') || parsed?.error?.includes('insufficient')) {
          friendlyMessage =
            'Accès refusé par les règles de sécurité. Vérifiez que votre adresse email est vérifiée et que vous disposez des autorisations requises.';
        }
      } catch {
        // Keep friendly fallback
      }

      return (
        <div className="min-h-screen bg-[#F1F6F5] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="mx-auto w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-[#123447] mb-2">
              Interruption momentanée
            </h1>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recharger l'application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
