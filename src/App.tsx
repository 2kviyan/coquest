import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Mascot } from './components/Mascot'
import { isAppPath, pageByPath } from './content/seo'
import { wasHereBefore } from './lib/remember'
import { applySeo } from './lib/useSeo'
import { useDailyReminder } from './lib/useDailyReminder'
import { usePageViews } from './lib/usePageViews'
import { activeTier } from './lib/plans'
import { useLandOnLearn } from './lib/useLandOnLearn'
import { useTapHaptics } from './lib/useTapHaptics'
import { usePlanSync } from './lib/usePlanSync'
import { useStreakPage } from './lib/useStreakPage'
import { useUsernameClaim } from './lib/useUsernameClaim'
import { PlansPopup } from './components/PlansPopup'
import { usePushSync } from './lib/usePushSync'
import { loadPage } from './lib/freshPages'
import { Auth } from './pages/Auth'
import { Landing } from './pages/public/Landing'
import { NotFound, NotFoundBody } from './pages/public/NotFound'
import { SeoPage } from './pages/public/SeoPage'
import { useApp } from './state/AppContext'

/** Each page's code is loaded only when it is first visited, so the public pages stay light and fast. */
const Layout = lazy(() => loadPage(() => import('./components/Layout')).then((m) => ({ default: m.Layout })))
const BossBattle = lazy(() => loadPage(() => import('./pages/BossBattle')).then((m) => ({ default: m.BossBattle })))
const Bosses = lazy(() => loadPage(() => import('./pages/Bosses')).then((m) => ({ default: m.Bosses })))
const Daily = lazy(() => loadPage(() => import('./pages/Daily')).then((m) => ({ default: m.Daily })))
const Duels = lazy(() => loadPage(() => import('./pages/Duels')).then((m) => ({ default: m.Duels })))
const Glossary = lazy(() => loadPage(() => import('./pages/Glossary')).then((m) => ({ default: m.Glossary })))
const Leaderboard = lazy(() => loadPage(() => import('./pages/Leaderboard')).then((m) => ({ default: m.Leaderboard })))
const Learn = lazy(() => loadPage(() => import('./pages/Learn')).then((m) => ({ default: m.Learn })))
const LessonPage = lazy(() => loadPage(() => import('./pages/Lesson')).then((m) => ({ default: m.LessonPage })))
const Onboarding = lazy(() => loadPage(() => import('./pages/Onboarding')).then((m) => ({ default: m.Onboarding })))
const Playground = lazy(() => loadPage(() => import('./pages/Playground')).then((m) => ({ default: m.Playground })))
const Practice = lazy(() => loadPage(() => import('./pages/Practice')).then((m) => ({ default: m.Practice })))
const PuzzlePage = lazy(() => loadPage(() => import('./pages/Puzzle')).then((m) => ({ default: m.PuzzlePage })))
const Rewards = lazy(() => loadPage(() => import('./pages/Rewards')).then((m) => ({ default: m.Rewards })))
const Profile = lazy(() => loadPage(() => import('./pages/Profile')).then((m) => ({ default: m.Profile })))
const Quests = lazy(() => loadPage(() => import('./pages/Quests')).then((m) => ({ default: m.Quests })))
const Shop = lazy(() => loadPage(() => import('./pages/Shop')).then((m) => ({ default: m.Shop })))
const WelcomeBack = lazy(() => loadPage(() => import('./pages/WelcomeBack')).then((m) => ({ default: m.WelcomeBack })))
const Plans = lazy(() => loadPage(() => import('./pages/Plans')).then((m) => ({ default: m.Plans })))
const Tutor = lazy(() => loadPage(() => import('./pages/Tutor')).then((m) => ({ default: m.Tutor })))
const Streak = lazy(() => loadPage(() => import('./pages/Streak')).then((m) => ({ default: m.Streak })))
const Stats = lazy(() => loadPage(() => import('./pages/Stats')).then((m) => ({ default: m.Stats })))

function Loading() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3">
      <Mascot expression="curious" size={110} float />
      <p className="label text-[13px] text-faint">Loading…</p>
    </div>
  )
}

/** Everything behind the sign-in is private, so it is kept out of search results. */
function usePrivateSeo(active: boolean, path: string): void {
  useEffect(() => {
    if (active) applySeo({ title: 'CoQuest', description: 'Your CoQuest learning space.', path, noindex: true })
  }, [active, path])
}

export default function App() {
  const { status, state, greetPending } = useApp()
  const { pathname } = useLocation()
  useTapHaptics()
  useLandOnLearn(status)
  useDailyReminder()
  usePushSync()
  usePageViews()
  usePlanSync()
  useUsernameClaim()
  useStreakPage(state, status === 'ready' && state.onboarded && !greetPending)
  const publicPage = pageByPath(pathname)
  usePrivateSeo(isAppPath(pathname) && status !== 'loading', pathname)

  // Public landing pages are open to everyone, signed in or not.
  if (publicPage) return <SeoPage page={publicPage} />
  if (status === 'loading') return <Loading />
  if (status === 'signedOut') {
    // Players who have signed in on this browser before go straight to the log-in form.
    if (pathname === '/') return wasHereBefore() ? <Auth /> : <Landing />
    return isAppPath(pathname) ? <Auth /> : <NotFound />
  }
  // New players meet QUEST first; everyone who already has progress, or a paid plan, skips this.
  if (!state.onboarded && !activeTier(state)) return <Suspense fallback={<Loading />}><Onboarding /></Suspense>
  // Every log-in: QUEST says hello, then asks what to call the learner.
  if (greetPending) return <Suspense fallback={<Loading />}><WelcomeBack /></Suspense>

  return (
    <Suspense fallback={<Loading />}>
      <PlansPopup />
      <Routes>
        {/* Focused, full-screen flows */}
        {/* Signed-in players who land on the log-in page (just logged in) go to their path */}
        <Route path="/login" element={<Navigate to="/learn" replace />} />
        <Route path="/lesson/:lessonId" element={<LessonPage />} />
        <Route path="/streak" element={<Streak />} />
        <Route path="/boss/:bossId" element={<BossBattle />} />

        {/* Content column with the right-hand rail, as in the kit's web layout */}
        <Route element={<Layout rail />}>
          <Route index element={<Learn />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/:courseId" element={<Learn />} />
          <Route path="/learn/:courseId/glossary" element={<Glossary />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/tutor" element={<Tutor />} />
          <Route path="/quests" element={<Quests />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/bosses" element={<Bosses />} />
          <Route path="/settings" element={<Navigate to="/profile#settings" replace />} />
        </Route>

        {/* Tools that need the full width */}
        <Route element={<Layout />}>
          <Route path="/playground" element={<Playground />} />
          <Route path="/daily" element={<Daily />} />
          <Route path="/puzzle" element={<PuzzlePage />} />
          <Route path="/duels" element={<Duels />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="*" element={<NotFoundBody />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
