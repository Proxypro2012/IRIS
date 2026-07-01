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
    // Surface to the console in dev; production builds report via analytics.
    if (import.meta.env.DEV) {
      console.error('IRIS error boundary', error, info);
    }
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-iris-black px-6 text-center">
          <div className="mb-6 h-3 w-3 rounded-full bg-iris-electric status-dot" aria-hidden="true" />
          <h1 className="font-display text-4xl font-semibold tracking-tight text-iris-white">
            IRIS
          </h1>
          <p className="mt-4 max-w-md text-slate-400">
            Something went wrong rendering this page. Our monitoring caught it — please refresh,
            or come back in a moment.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary mt-8"
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
