import { Component, type ReactNode } from 'react'

interface Props { children: ReactNode; resetKey?: string }
interface State { error: Error | null }

// If one page crashes, show a friendly message instead of a blank screen.
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }
  static getDerivedStateFromError(error: Error): State { return { error } }
  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="card text-center" role="alert">
        <div className="text-4xl mb-2">😕</div>
        <h3 className="font-semibold text-lg">Something went wrong on this page</h3>
        <p className="mt-1 text-sm text-mist break-words">{this.state.error.message}</p>
        <button className="btn-primary mt-4" onClick={() => this.setState({ error: null })}>Try again</button>
      </div>
    )
  }
}
