import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || "Une erreur inattendue s'est produite.";
    try {
      const parsed = JSON.parse(readable) as { error?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        readable = "Accès refusé par les règles de sécurité. Vérifiez que vous êtes connecté avec un compte vérifié.";
      }
    } catch {
      // keep raw message if not structured JSON
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-lg p-8">
            <h1 className="font-display text-2xl font-medium text-[#111827] mb-2">
              Interruption temporaire
            </h1>
            <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer"
            >
              Recharger l&apos;application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
