import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router'
import { MasterPage } from '../master/MasterPage'
import { PlayPage } from '../player/PlayPage'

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
  component: PlayPage,
})

const masterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/master',
  component: MasterPage,
})

const routeTree = rootRoute.addChildren([indexRoute, playRoute, masterRoute])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
