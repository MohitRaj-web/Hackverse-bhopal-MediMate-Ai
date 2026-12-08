import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let parsedMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed.error) {
          parsedMsg = `${parsed.error}${parsed.path ? ` (Path: ${parsed.path})` : ''}`;
        }
      } catch {
        // Not JSON, render plain message
      }

      return (
        <div className="min-h-screen bg-[#EFF7F9] dark:bg-[#080F18] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#0F1A2B] border border-rose-300 dark:border-rose-500/40 rounded-xl p-6 shadow-sm dark:shadow-none">
            <h2 className="text-lg font-semibold text-[#0F2438] dark:text-[#F0F6FC]">Something went wrong</h2>
            <p className="mt-2 text-sm text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">{parsedMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] rounded-lg transition-all"
            >
              Reload MediMate AI
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
