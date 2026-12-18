import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs'
import type { GameRole, GameSnapshot } from './types'

export type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'

export interface GameSubscriptionOptions {
  gameId: number
  role: GameRole
  onSnapshot: (snapshot: GameSnapshot) => void
  onStatusChange?: (status: ConnectionStatus) => void
  onReconnect?: () => void
  brokerURL?: string
}

export function buildWsUrl(
  loc: Pick<Location, 'protocol' | 'host'> = window.location,
): string {
  const protocol = loc.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${loc.host}/ws`
}

export function gameTopicDestination(gameId: number, role: GameRole): string {
  return `/topic/games/${gameId}/${role}`
}

export function subscribeGameSnapshots(
  options: GameSubscriptionOptions,
): () => void {
  const { gameId, role, onSnapshot, onStatusChange, onReconnect, brokerURL } =
    options

  let disposed = false
  let hasConnectedOnce = false
  let subscription: StompSubscription | null = null

  const client = new Client({
    brokerURL: brokerURL ?? buildWsUrl(),
    reconnectDelay: 2000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      if (disposed) {
        return
      }
      const isReconnect = hasConnectedOnce
      hasConnectedOnce = true

      subscription?.unsubscribe()
      subscription = client.subscribe(
        gameTopicDestination(gameId, role),
        (message: IMessage) => {
          if (disposed) {
            return
          }
          try {
            const snapshot = JSON.parse(message.body) as GameSnapshot
            onSnapshot(snapshot)
          } catch {
            // Ignore malformed frames
          }
        },
      )

      onStatusChange?.('connected')
      if (isReconnect) {
        onReconnect?.()
      }
    },
    onWebSocketClose: () => {
      if (!disposed) {
        onStatusChange?.(hasConnectedOnce ? 'reconnecting' : 'connecting')
      }
    },
    onStompError: () => {
      if (!disposed) {
        onStatusChange?.(hasConnectedOnce ? 'reconnecting' : 'connecting')
      }
    },
  })

  onStatusChange?.('connecting')
  client.activate()

  return () => {
    disposed = true
    subscription?.unsubscribe()
    subscription = null
    onStatusChange?.('disconnected')
    void client.deactivate()
  }
}
