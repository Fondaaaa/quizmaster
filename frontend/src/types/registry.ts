import type { ComponentType } from 'react'

export interface QuestionRendererProps {
  question: unknown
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
