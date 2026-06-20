import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import './ErrorBoundary.css';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary-content">
            <span className="error-boundary-mark"><AlertTriangle size={32} /></span>
            <div className="error-boundary-eyebrow">Something broke</div>
            <h2 className="error-boundary-title">That wasn’t supposed to happen</h2>
            <p className="error-boundary-message">
              {this.state.error?.message || 'An unexpected error occurred. Try again — your work is safe.'}
            </p>
            <button className="btn btn-primary" onClick={this.handleReset}>
              <RotateCcw size={15} />
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
