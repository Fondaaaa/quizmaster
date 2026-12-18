import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router'
import { GameControlPage } from './master/GameControlPage'
import { GamesPage } from './master/GamesPage'
import { MasterLayout } from './master/MasterLayout'
import { QuizEditorPage } from './master/QuizEditorPage'
import { QuizListPage } from './master/QuizListPage'
import { PlayerGamePage } from './player/PlayerGamePage'
import { PlayerLayout } from './player/PlayerLayout'
import { PlayPage } from './player/PlayPage'

const rootRoute = createRootRoute({
  component: () => <Outlet />,
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/play' })
  },
})

const playRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/play',
  component: PlayerLayout,
})

const playIndexRoute = createRoute({
  getParentRoute: () => playRoute,
  path: '/',
  component: PlayPage,
})

const playGameRoute = createRoute({
  getParentRoute: () => playRoute,
  path: '/$gameId',
  component: PlayerGamePage,
})

const masterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/master',
  component: MasterLayout,
})

const masterIndexRoute = createRoute({
  getParentRoute: () => masterRoute,
  path: '/',
  component: QuizListPage,
})

const quizEditorRoute = createRoute({
  getParentRoute: () => masterRoute,
  path: '/quizzes/$quizId',
  component: QuizEditorPage,
})

const masterGamesRoute = createRoute({
  getParentRoute: () => masterRoute,
  path: '/games',
  component: GamesPage,
})

const masterGameControlRoute = createRoute({
  getParentRoute: () => masterRoute,
  path: '/games/$gameId',
  component: GameControlPage,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  playRoute.addChildren([playIndexRoute, playGameRoute]),
  masterRoute.addChildren([
    masterIndexRoute,
    quizEditorRoute,
    masterGamesRoute,
    masterGameControlRoute,
  ]),
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
