import { createElement } from 'react'
import { getQuestionRenderer } from '../../types/registry'
import type { GamePhase, GameRole, QuestionView } from '../types'

interface QuestionViewHostProps {
  question: QuestionView
  phase: GamePhase
  role: GameRole
}

export function QuestionViewHost({
  question,
  phase,
  role,
}: QuestionViewHostProps) {
  const renderer = getQuestionRenderer(question.type)

  if (!renderer) {
    return (
      <div className="rounded-base border border-border bg-surface p-5 text-sm text-text-muted">
        Unsupported question type: <strong>{question.type}</strong>
      </div>
    )
  }

  return createElement(renderer, { question, phase, role })
}
