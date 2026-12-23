import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((props: { error: Error; reset: () => void }) => ReactNode);
  onError?: (error: Error, info: ErrorInfo) => void;
  onReset?: () => void;
  /** The error goes away when this changes, such as the address of the page. */
  resetKey?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidUpdate(previous: ErrorBoundaryProps): void {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  reset = (): void => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  override render(): ReactNode {
    const { error } = this.state;
    const { children, fallback } = this.props;

    if (error) {
      if (typeof fallback === 'function') {
        return fallback({ error, reset: this.reset });
      }

      if (fallback) {
        return fallback;
      }

      return (
        <div
          role="alert"
          className="flex min-h-50 flex-col items-center justify-center rounded-card border border-danger-200 bg-danger-50/50 p-6 text-center"
        >
          <h2 className="h3 mb-2">Something went wrong</h2>
          <p className="mb-4 max-w-md text-sm text-muted">
            {error.message || 'An unexpected rendering error occurred.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={this.reset}>
            Try again
          </button>
        </div>
      );
    }

    return children;
  }
}
