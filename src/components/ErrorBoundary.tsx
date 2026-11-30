/**
 * Kussiya Error Boundary
 * ----------------------
 * Catches unexpected runtime or Firestore permission errors gracefully
 * without exposing raw stack traces to visitors.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message:
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Kussiya ErrorBoundary:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0B] text-[#F4F3EF] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-white/10 bg-[#131313] rounded-2xl p-8 text-center">
            <p className="text-xs uppercase tracking-[0.18em] text-[#A8A49B] mb-3">
              Kussiya
            </p>
            <h1 className="text-xl font-semibold tracking-tight mb-2">
              Something needs a quick refresh
            </h1>
            <p className="text-sm text-[#A8A49B] mb-6 leading-relaxed">
              We ran into a temporary issue loading this view. Reloading usually
              clears it right up.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#F4F3EF] text-[#0B0B0B] hover:bg-white transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
