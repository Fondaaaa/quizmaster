import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import '../../types/registerAll'
import { LanguageToggle } from '../components/LanguageToggle'
import { QuestionViewHost } from '../components/QuestionViewHost'
import { formatUnlockHint } from '../components/gameBoard.util'
import { en } from './en'
import { changeLocale, getActiveLocale, i18n } from './index'
import { it as itDict } from './it'

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') {
      return [path]
    }
    return collectKeys(value as Record<string, unknown>, path)
  })
}

describe('i18n', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('keeps English and Italian translation keys in exact parity', () => {
    const enKeys = collectKeys(en).sort()
    const itKeys = collectKeys(itDict).sort()
    expect(itKeys).toEqual(enKeys)
  })

  it('switches between English and Italian translations', async () => {
    await i18n.changeLanguage('en')
    expect(getActiveLocale()).toBe('en')
    expect(i18n.t('layout.games')).toBe('Games')

    changeLocale('it')
    expect(getActiveLocale()).toBe('it')
    expect(i18n.t('layout.games')).toBe('Partite')
  })

  it('renders LanguageToggle with localized aria labels', async () => {
    await i18n.changeLanguage('en')
    const enHtml = renderToStaticMarkup(<LanguageToggle />)
    expect(enHtml).toContain('aria-label="Language"')
    expect(enHtml).toContain('Switch language to Italian')

    await i18n.changeLanguage('it')
    const itHtml = renderToStaticMarkup(<LanguageToggle variant="surface" />)
    expect(itHtml).toContain('aria-label="Lingua"')
    expect(itHtml).toContain('Passa alla lingua inglese')
  })

  it('formats structured unlock conditions in English and Italian', async () => {
    await i18n.changeLanguage('en')
    expect(
      formatUnlockHint({ kind: 'TOTAL_SCORE', threshold: 500 }, i18n.t),
    ).toBe('500 total pts')
    expect(
      formatUnlockHint({ kind: 'TEAM_SCORE', threshold: 200 }, i18n.t),
    ).toBe('200 team pts')
    expect(
      formatUnlockHint({ kind: 'POSITIONS_CLEARED', threshold: 1 }, i18n.t),
    ).toBe('Clear 1')
    expect(
      formatUnlockHint({ kind: 'POSITIONS_CLEARED', threshold: 3 }, i18n.t),
    ).toBe('Clear 1-3')
    expect(formatUnlockHint(null, i18n.t)).toBeNull()

    await i18n.changeLanguage('it')
    expect(
      formatUnlockHint({ kind: 'TOTAL_SCORE', threshold: 500 }, i18n.t),
    ).toBe('500 pt totali')
    expect(
      formatUnlockHint({ kind: 'TEAM_SCORE', threshold: 200 }, i18n.t),
    ).toBe('200 pt squadra')
    expect(
      formatUnlockHint({ kind: 'POSITIONS_CLEARED', threshold: 1 }, i18n.t),
    ).toBe('Completa 1')
    expect(
      formatUnlockHint({ kind: 'POSITIONS_CLEARED', threshold: 3 }, i18n.t),
    ).toBe('Completa 1-3')
  })

  it('renders question renderers in Italian', async () => {
    await i18n.changeLanguage('it')
    const mcHtml = renderToStaticMarkup(
      <QuestionViewHost
        phase="REVEAL"
        role="player"
        question={{
          id: 1,
          type: 'MULTIPLE_CHOICE',
          text: 'Capitale?',
          points: 100,
          media: [],
          explanation: null,
          data: {
            options: [{ id: 'a', text: 'Roma', correct: true }],
          },
        }}
      />,
    )
    expect(mcHtml).toContain('100 pt')
    expect(mcHtml).toContain('Corretta')

    const openHtml = renderToStaticMarkup(
      <QuestionViewHost
        phase="REVEAL"
        role="player"
        question={{
          id: 2,
          type: 'OPEN',
          text: 'Anno?',
          points: 200,
          media: [],
          explanation: null,
          data: { answers: [] },
        }}
      />,
    )
    expect(openHtml).toContain('Risposte accettate')
    expect(openHtml).toContain('Nessuna risposta predefinita (decide il master).')
  })
})
