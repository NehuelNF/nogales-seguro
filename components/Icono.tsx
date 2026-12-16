import { categoria } from '@/lib/categorias'

export const TRAZOS = {
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  mas: 'M12 5v14 M5 12h14',
  hoja: 'M5 19C5 10 10 4 20 4c0 10-6 15-15 15z M5 19L14 10',
  aviso: 'M12 3l10 18H2z M12 10v5 M12 18v.5',
  ubicacion: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z M9.5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  flecha: 'M5 12h14 M13 6l6 6-6 6',
  casa: 'M3 11l9-8 9 8 M5 10v10h5v-6h4v6h5V10',
  mapa: 'M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14',
  persona: 'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M4 21c0-4 4-6 8-6s8 2 8 6',
  comentario: 'M4 5h16v11H9l-5 4z',
  visto: 'M5 12l5 5 9-10',
  no: 'M6 6l12 12 M18 6L6 18',
  whatsapp: 'M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8z M9 9c0 3 3 6 6 6l1-2-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z',
} as const

export function Icono({ d, tam = 20 }: { d: string; tam?: number }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" width={tam} height={tam} aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  )
}

export function IconoCategoria({ id, tam = 24 }: { id: string; tam?: number }) {
  return <Icono d={categoria(id)?.icono ?? TRAZOS.aviso} tam={tam} />
}
