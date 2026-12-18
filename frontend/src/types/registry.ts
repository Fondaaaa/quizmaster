import type { ComponentType } from 'react'
import type { GamePhase, GameRole, QuestionView } from '../shared/types'

export interface QuestionRendererProps {
  question: QuestionView
  phase: GamePhase
  role: GameRole
}

const renderers = new Map<string, ComponentType<QuestionRendererProps>>()

export function registerQuestionRenderer(
  typeId: string,
  component: ComponentType<QuestionRendererProps>,
): void {
  renderers.set(typeId, component)
}

export function getQuestionRenderer(
  typeId: string,
): ComponentType<QuestionRendererProps> | undefined {
  return renderers.get(typeId)
}
