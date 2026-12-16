import { LIMITE } from './limite.ts'
import { CENTRO } from './reglas.ts'

// La silueta de la comuna (LIMITE) en un viewBox de 100 de ancho. Proyección simple: x = lng * cos(lat), y = -lat.
// Se calcula una vez al cargar el módulo; la página la define una sola vez como <symbol> y todo lo demás la reutiliza con <use>.
const K = Math.cos((CENTRO[0] * Math.PI) / 180)
const bruto = LIMITE.map(([lat, lng]) => [lng * K, -lat] as const)
const xs = bruto.map((p) => p[0])
const ys = bruto.map((p) => p[1])
const x0 = Math.min(...xs)
const y0 = Math.min(...ys)
const escala = 100 / (Math.max(...xs) - x0)

const proyectar = (lat: number, lng: number) => ({ x: (lng * K - x0) * escala, y: (-lat - y0) * escala })
const r1 = (n: number) => Math.round(n * 10) / 10

// Douglas-Peucker: con ~56 px de ancho sobran los detalles finos (tolerancia en unidades del viewBox).
function simplificar(p: { x: number; y: number }[], tol: number): { x: number; y: number }[] {
  if (p.length < 3) return p
  const [a, b] = [p[0], p[p.length - 1]]
  const largo = Math.hypot(b.x - a.x, b.y - a.y) || 1
  let max = 0
  let en = 0
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((b.x - a.x) * (a.y - p[i].y) - (a.x - p[i].x) * (b.y - a.y)) / largo
    if (d > max) [max, en] = [d, i]
  }
  if (max <= tol) return [a, b]
  return [...simplificar(p.slice(0, en + 1), tol).slice(0, -1), ...simplificar(p.slice(en), tol)]
}

const pts = LIMITE.map(([lat, lng]) => proyectar(lat, lng))
// El contorno es cerrado (inicio = fin): se parte por la mitad para que cada tramo tenga cuerda.
const mitad = Math.floor(pts.length / 2)
const simples = [...simplificar(pts.slice(0, mitad + 1), 0.7).slice(0, -1), ...simplificar([...pts.slice(mitad), pts[0]], 0.7).slice(0, -1)]

export const SILUETA = {
  ancho: 100,
  alto: r1(Math.max(...pts.map((p) => p.y))),
  d: `M${simples.map((p) => `${r1(p.x)} ${r1(p.y)}`).join('L')}Z`,
}

// Dónde cae un punto dentro del viewBox de la silueta.
export function puntoEn(lat: number, lng: number) {
  const p = proyectar(lat, lng)
  return { x: r1(p.x), y: r1(p.y) }
}
