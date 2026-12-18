import { MultipleChoiceRenderer } from './MULTIPLE_CHOICE/MultipleChoiceRenderer'
import { OpenRenderer } from './OPEN/OpenRenderer'
import { registerQuestionRenderer } from './registry'

export function registerAllQuestionRenderers(): void {
  registerQuestionRenderer('MULTIPLE_CHOICE', MultipleChoiceRenderer)
  registerQuestionRenderer('OPEN', OpenRenderer)
}

registerAllQuestionRenderers()
