import { describe, expect, it } from 'vitest'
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
})
