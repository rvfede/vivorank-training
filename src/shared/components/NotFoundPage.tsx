import { Link } from 'react-router'
import type { Locale } from '../../app/locale'
import { PageScaffold } from './PageScaffold'

export function NotFoundPage({ locale }: { locale: Locale }) {
  return (
    <PageScaffold
      locale={locale}
      title={{ es: 'Ruta no encontrada', en: 'Route not found' }}
      description={{ es: 'La dirección solicitada no forma parte del mapa inicial.', en: 'The requested address is not part of the initial route map.' }}
      route="*"
    >
      <Link className="text-link" to="/">{locale === 'es' ? 'Volver a Mis rutinas' : 'Return to My routines'}</Link>
    </PageScaffold>
  )
}
