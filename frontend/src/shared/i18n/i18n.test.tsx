import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { LanguageToggle } from '../components/LanguageToggle'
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
})
