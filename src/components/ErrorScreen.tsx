import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Mascot } from './Mascot'
import { Button } from './ui'

function Oops() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center px-5 py-16 text-center">
      <Mascot expression="thinking" size={150} />
      <h1 className="mt-6 text-[28px] font-extrabold tracking-tight text-ink">This page did not load</h1>
      <p className="mt-3 max-w-md text-[17px] leading-relaxed text-mute">Your progress is safe. Check your connection, then try again.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => window.location.reload()}>Try again</Button>
        <Button size="lg" variant="ghost" onClick={() => window.location.assign('/learn')}>Back to Learn</Button>
      </div>
    </main>
  )
}

class Boundary extends Component<{ path: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('A page failed to show.', error, info.componentStack)
  }

  componentDidUpdate(before: { path: string }) {
    if (this.state.failed && before.path !== this.props.path) this.setState({ failed: false })
  }

  render() {
    return this.state.failed ? <Oops /> : this.props.children
  }
}

/** If a page fails, QUEST says so instead of leaving a blank screen. Opening another page clears it. */
export function ErrorScreen({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return <Boundary path={pathname}>{children}</Boundary>
}
