import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Acerca' }

export default function Acerca() {
  return (
    <div className="pagina texto-largo">
      <h1>Acerca de Nogales Seguro</h1>
      <p className="destacado">Esta es una versión de demostración. Las publicaciones marcadas &quot;Ejemplo&quot; no son reales y nada de lo que ves está respaldado por ninguna institución.</p>

      <section className="tarjeta">
        <h2>Qué es</h2>
        <p>Un portal comunitario y gratuito donde vecinos de la comuna de Nogales avisan y consultan lo que está pasando: incendios, asaltos, accidentes, cortes de luz o agua, rutas cortadas y mascotas perdidas. En Inicio se leen las publicaciones como en un foro, con comentarios; en Mapa se ven las activas con el límite de la comuna.</p>
      </section>

      <section className="tarjeta">
        <h2>Qué no es</h2>
        <ul>
          <li>No es un canal de emergencia. Si hay peligro, llama al 131 (SAMU), 132 (Bomberos), 133 (Carabineros) o 130 (CONAF).</li>
          <li>No es una denuncia formal. Una publicación aquí no reemplaza ir a Carabineros o a la Fiscalía.</li>
          <li>No tiene respaldo de la municipalidad, de Carabineros ni de Bomberos, y no hay nadie que responda a las publicaciones.</li>
          <li>No es una fuente verificada: por eso cada publicación muestra cuántos vecinos lo confirman y cuántos lo desmienten.</li>
        </ul>
      </section>
      <section className="tarjeta">
        <h2>Reglas para publicar</h2>
        <ul>
          <li>Cuenta solo hechos: qué pasó, dónde (de forma aproximada) y cuándo.</li>
          <li>Nunca acuses a una persona. Nada de nombres, apodos de terceros, &quot;sospechosos&quot; ni descripciones que permitan identificar a alguien.</li>
          <li>No escribas patentes, RUT, teléfonos, correos ni direcciones de casas. El sistema rechaza varios de estos datos, pero no todos: el cuidado es tuyo.</li>
          <li>No hay fotos, porque pueden mostrar caras, patentes o casas.</li>
          <li>Los comentarios siguen las mismas reglas. Se pueden hacer también en publicaciones resueltas o vencidas (por ejemplo, para contar que ya apareció la mascota), pero no en las ocultas.</li>
          <li>Un voto por persona. Puedes cambiarlo o quitarlo, pero no votar tu propia publicación.</li>
          <li>Máximo 5 publicaciones y 20 comentarios por hora por cuenta.</li>
          <li>Si algo rompe las reglas, denúncialo. Un admin puede ocultarlo y bloquear cuentas.</li>
        </ul>
      </section>
      <section className="tarjeta">
        <h2>Cómo funciona la ubicación</h2>
        <p>Tú marcas un punto en el mapa. Esta web nunca usa el GPS de tu teléfono. Antes de guardarse, el punto se redondea a unos 100 metros: la ubicación exacta no existe en la base de datos.</p>
      </section>
      <section className="tarjeta">
        <h2>Cuánto dura una publicación</h2>
        <p>Cada tipo de publicación vence solo: incendio, corte de luz o agua y ruta cortada, 12 horas; asalto o robo y otros, 6 horas; accidente, 4 horas; mascota perdida, 7 días. Quien publicó (o un admin) puede marcarla como resuelta antes. En el muro verás los últimos 7 días, también lo cerrado; en el mapa puedes incluir lo resuelto y vencido de los últimos 7 días.</p>
      </section>
      <section className="tarjeta">
        <h2>Qué datos se guardan</h2>
        <ul>
          <li>Tu correo y una contraseña protegida. El correo solo lo ve un admin; nunca se publica.</li>
          <li>Tu apodo, que es público.</li>
          <li>Tus publicaciones, comentarios, votos y denuncias. Lo público muestra tu apodo, no tu correo.</li>
          <li>No guardamos tu IP ni tu navegador en la sesión, ni tu ubicación exacta.</li>
        </ul>
        <p>Al ser una demostración, todavía no hay política de privacidad completa ni eliminación de cuenta. Esas piezas, y la revisión de un abogado, están pendientes antes de abrirlo a toda la comuna.</p>
      </section>
    </div>
  )
}
