import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/** Top-level error boundary with a branded fallback UI. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('IRIS dashboard error boundary', error, info);
    }
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-iris-navy px-6 text-center text-white">
          <h1 className="font-display text-4xl font-semibold">IRIS</h1>
          <p className="mt-4 max-w-md text-slate-300">
            The dashboard hit an unexpected error. Refresh to continue — your data is safe.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 rounded-lg bg-iris-electric px-5 py-2.5 font-medium hover:bg-blue-700"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
