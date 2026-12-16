// Datos puros (sin dependencias) para poder usarlos en tests, scripts y cliente.
// `icono` son trazos SVG propios en una grilla de 24x24.
export const CATEGORIAS = [
  { id: 'incendio', etiqueta: 'Incendio', vigenciaHoras: 12, icono: 'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z' },
  { id: 'asalto', etiqueta: 'Asalto o robo', vigenciaHoras: 6, icono: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M12 8v5 M12 16.5v.5' },
  { id: 'accidente', etiqueta: 'Accidente', vigenciaHoras: 4, icono: 'M4 15v-3l2-5h12l2 5v3z M4 15v3h3v-3 M17 15v3h3v-3 M6 12h12' },
  { id: 'corte', etiqueta: 'Corte de luz o agua', vigenciaHoras: 12, icono: 'M13 2L4 14h7l-1 8 9-12h-7z' },
  { id: 'ruta', etiqueta: 'Ruta cortada', vigenciaHoras: 12, icono: 'M3 7h18v6H3z M6 13v7 M18 13v7 M8 7l-3 6 M14 7l-3 6 M20 7l-3 6' },
  {
    id: 'mascota',
    etiqueta: 'Mascota perdida',
    vigenciaHoras: 168,
    icono:
      'M4.8 10.5a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0 M8.3 6.5a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0 M12.3 6.5a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0 M15.8 10.5a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0 M12 12c-3 0-5 3-5 5.5 0 1.5 1 2 2.5 2 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c1.5 0 2.5-.5 2.5-2C17 15 15 12 12 12z',
  },
  { id: 'otro', etiqueta: 'Otro', vigenciaHoras: 6, icono: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 11v5 M12 7.5v.5' },
] as const

export type CategoriaId = (typeof CATEGORIAS)[number]['id']

export const categoria = (id: string) => CATEGORIAS.find((c) => c.id === id)
export const esCategoria = (v: unknown): v is CategoriaId => CATEGORIAS.some((c) => c.id === v)
