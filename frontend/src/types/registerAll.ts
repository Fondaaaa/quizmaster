import { MultipleChoiceRenderer } from './MULTIPLE_CHOICE/MultipleChoiceRenderer'
import { registerQuestionRenderer } from './registry'

export function registerAllQuestionRenderers(): void {
  registerQuestionRenderer('MULTIPLE_CHOICE', MultipleChoiceRenderer)
}

registerAllQuestionRenderers()
