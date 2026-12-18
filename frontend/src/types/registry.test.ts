import { describe, expect, it } from 'vitest'
import { MultipleChoiceRenderer } from './MULTIPLE_CHOICE/MultipleChoiceRenderer'
import { OpenRenderer } from './OPEN/OpenRenderer'
import { registerAllQuestionRenderers } from './registerAll'
import {
  getQuestionRenderer,
  registerQuestionRenderer,
  type QuestionRendererProps,
} from './registry'

function DummyRenderer(_props: QuestionRendererProps) {
  return null
}

describe('question renderer registry', () => {
  it('returns undefined for unregistered type', () => {
    expect(getQuestionRenderer('UNREGISTERED_TYPE')).toBeUndefined()
  })

  it('registers and retrieves a renderer by type id', () => {
    registerQuestionRenderer('TEST_TYPE', DummyRenderer)
    expect(getQuestionRenderer('TEST_TYPE')).toBe(DummyRenderer)
  })

  it('registers built-in MULTIPLE_CHOICE and OPEN renderers', () => {
    registerAllQuestionRenderers()
    expect(getQuestionRenderer('MULTIPLE_CHOICE')).toBe(MultipleChoiceRenderer)
    expect(getQuestionRenderer('OPEN')).toBe(OpenRenderer)
  })
})
