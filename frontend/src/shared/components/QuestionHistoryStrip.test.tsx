import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from '../i18n'
import { QuestionHistoryStrip } from './QuestionHistoryStrip'

describe('QuestionHistoryStrip', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('renders nothing when attempts are empty', () => {
    const html = renderToStaticMarkup(
      <QuestionHistoryStrip
        attempts={[]}
        teams={[{ id: 1, name: 'Alpha', score: 0, color: 'RED' }]}
      />,
    )
    expect(html).toBe('')
  })

  it('renders chronological wrong and correct attempt chips with team colors', () => {
    const html = renderToStaticMarkup(
      <QuestionHistoryStrip
        attempts={[
          { teamId: 1, correct: false },
          { teamId: 2, correct: true },
        ]}
        teams={[
          { id: 1, name: 'Alpha', score: 0, color: 'RED' },
          { id: 2, name: 'Beta', score: 200, color: 'BLUE' },
        ]}
      />,
    )
    expect(html).toContain('Attempts')
    expect(html).toContain('Alpha: wrong')
    expect(html).toContain('Beta: correct')
    expect(html).toContain('bg-team-red')
    expect(html).toContain('bg-team-blue-bg')
    expect(html.indexOf('Alpha')).toBeLessThan(html.indexOf('Beta'))
  })

  it('localizes labels in Italian', async () => {
    await i18n.changeLanguage('it')
    const html = renderToStaticMarkup(
      <QuestionHistoryStrip
        attempts={[{ teamId: 1, correct: false }]}
        teams={[{ id: 1, name: 'Alpha', score: 0, color: 'GREEN' }]}
      />,
    )
    expect(html).toContain('Tentativi')
    expect(html).toContain('Alpha: risposta errata')
  })
})
