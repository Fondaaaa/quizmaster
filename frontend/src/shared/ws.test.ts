import { afterEach, describe, expect, it, vi } from 'vitest'
import type { IMessage, StompConfig, StompSubscription } from '@stomp/stompjs'
import type { GameSnapshot } from './types'
import {
  buildWsUrl,
  gameTopicDestination,
  subscribeGameSnapshots,
  type ConnectionStatus,
} from './ws'

interface MockClientInstance {
  config: StompConfig
  activate: ReturnType<typeof vi.fn>
  deactivate: ReturnType<typeof vi.fn>
  subscribe: ReturnType<typeof vi.fn>
  lastCallback: ((message: IMessage) => void) | null
  lastDestination: string | null
  lastUnsubscribe: ReturnType<typeof vi.fn>
}

const mockInstances: MockClientInstance[] = []

vi.mock('@stomp/stompjs', () => {
  class MockClient {
    config: StompConfig
    activate = vi.fn()
    deactivate = vi.fn().mockResolvedValue(undefined)
    lastCallback: ((message: IMessage) => void) | null = null
    lastDestination: string | null = null
    lastUnsubscribe = vi.fn()
    subscribe = vi.fn(
      (destination: string, callback: (message: IMessage) => void): StompSubscription => {
        this.lastDestination = destination
        this.lastCallback = callback
        return {
          id: 'sub-1',
          unsubscribe: this.lastUnsubscribe,
        }
      },
    )

    constructor(config: StompConfig) {
      this.config = config
      mockInstances.push(this)
    }
  }

  return { Client: MockClient }
})

const sampleSnapshot: GameSnapshot = {
  id: 7,
  quizName: 'Quiz',
  mode: 'TEAMS',
  phase: 'QUESTION_OPEN',
  currentQuestionId: 10,
  playedCount: 1,
  questionCount: 3,
  currentCategoryName: 'General',
  pointScale: [],
  strictShape: false,
  board: [],
  teams: [{ id: 1, name: 'Blue', score: 0 }],
  currentQuestion: null,
  seq: 3,
}

describe('shared ws client', () => {
  afterEach(() => {
    mockInstances.length = 0
    vi.clearAllMocks()
  })

  it('builds ws and wss URLs from location', () => {
    expect(buildWsUrl({ protocol: 'http:', host: '192.168.1.5:8080' })).toBe(
      'ws://192.168.1.5:8080/ws',
    )
    expect(buildWsUrl({ protocol: 'https:', host: 'quiz.local' })).toBe(
      'wss://quiz.local/ws',
    )
  })

  it('builds role-scoped topic destinations', () => {
    expect(gameTopicDestination(12, 'player')).toBe('/topic/games/12/player')
    expect(gameTopicDestination(12, 'master')).toBe('/topic/games/12/master')
  })

  it('subscribes, parses snapshots, tracks reconnects, and cleans up', () => {
    const statuses: ConnectionStatus[] = []
    const snapshots: GameSnapshot[] = []
    const onReconnect = vi.fn()

    const unsubscribe = subscribeGameSnapshots({
      gameId: 7,
      role: 'player',
      brokerURL: 'ws://localhost:8080/ws',
      onSnapshot: (snap) => snapshots.push(snap),
      onStatusChange: (status) => statuses.push(status),
      onReconnect,
    })

    const client = mockInstances[0]
    expect(client).toBeDefined()
    expect(client?.activate).toHaveBeenCalledTimes(1)
    expect(statuses).toEqual(['connecting'])

    // First connect
    client?.config.onConnect?.({} as never)
    expect(client?.lastDestination).toBe('/topic/games/7/player')
    expect(statuses).toEqual(['connecting', 'connected'])
    expect(onReconnect).not.toHaveBeenCalled()

    // Incoming snapshot frame
    client?.lastCallback?.({
      body: JSON.stringify(sampleSnapshot),
    } as IMessage)
    expect(snapshots).toEqual([sampleSnapshot])

    // Socket closes -> reconnecting
    client?.config.onWebSocketClose?.({} as never)
    expect(statuses).toEqual(['connecting', 'connected', 'reconnecting'])

    // Reconnects -> triggers onReconnect callback
    client?.config.onConnect?.({} as never)
    expect(onReconnect).toHaveBeenCalledTimes(1)
    expect(statuses).toEqual([
      'connecting',
      'connected',
      'reconnecting',
      'connected',
    ])

    // Cleanup
    unsubscribe()
    expect(client?.lastUnsubscribe).toHaveBeenCalled()
    expect(client?.deactivate).toHaveBeenCalledTimes(1)
    expect(statuses[statuses.length - 1]).toBe('disconnected')
  })
})
