import type { ReactNode } from 'react'
import type { Locale } from '../../app/locale'

type BilingualText = {
  es: string
  en: string
}

type PageScaffoldProps = {
  locale: Locale
  title: BilingualText
  description: BilingualText
  route: string
  children?: ReactNode
}

export function PageScaffold({ locale, title, description, route, children }: PageScaffoldProps) {
  const primary = title[locale]
  const secondary = title[locale === 'es' ? 'en' : 'es']

  return (
    <section className="page-scaffold" aria-labelledby="page-title">
      <div className="page-heading">
        <p className="eyebrow">{locale === 'es' ? 'VISTA PREVISTA' : 'PLANNED VIEW'}</p>
        <h1 id="page-title">{primary}</h1>
        <p className="translated-title" lang={locale === 'es' ? 'en' : 'es'}>{secondary}</p>
        <p className="page-description">{description[locale]}</p>
      </div>
      <div className="scaffold-card">
        <div className="scaffold-card-heading">
          <span className="status-mark" aria-hidden="true" />
          <span>{locale === 'es' ? 'Estructura inicial' : 'Initial structure'}</span>
        </div>
        <p>
          {locale === 'es'
            ? 'La ruta y el espacio de la pantalla están preparados para una etapa posterior.'
            : 'The route and screen area are ready for a later stage.'}
        </p>
        <code>{route}</code>
        {children}
      </div>
    </section>
  )
}
