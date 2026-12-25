import { Component, type ReactNode } from 'react'
export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="center panel stack" role="alert">
        <h1>We couldn’t open this page.</h1>
        <p>Reload to try again. If you submitted a form, check its status before sending it again.</p>
        <button onClick={() => location.reload()}>Reload page</button>
        <a href="/">Go home</a>
      </main>
    ) : (
      this.props.children
    )
  }
}
