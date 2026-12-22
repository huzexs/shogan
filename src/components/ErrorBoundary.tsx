import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Shogan UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-obsidian text-ivory flex items-center justify-center px-6">
          <div className="max-w-md w-full border hairline bg-smoked p-8 text-center">
            <h1 className="font-display text-3xl text-ivory mb-3">
              Something interrupted your experience
            </h1>
            <p className="text-sm text-stone mb-6 leading-relaxed">
              We encountered a display error while loading Shogan. Please refresh the page or contact our concierge at +234 807 988 8886.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover transition-colors cursor-pointer"
            >
              Reload Shogan
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
