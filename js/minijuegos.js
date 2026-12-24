// Cada minijuego tiene su propia lógica (actualizar) y su propio dibujo (dibujar)
const minijuegos = {
  mini1: {
    titulo: 'Minijuego 1',
    actualizar(estado, dt, teclas) {
      // Aquí va la lógica real del minijuego 1
    },
    dibujar(ctx, estado) {
      ctx.fillStyle = '#2a9d8f';
      ctx.fillRect(0, 0, 800, 450);
    },
  },
  mini2: {
    titulo: 'Minijuego 2',
    actualizar(estado, dt, teclas) {},
    dibujar(ctx, estado) {
      ctx.fillStyle = '#e76f51';
      ctx.fillRect(0, 0, 800, 450);
    },
  },
  mini3: {
    titulo: 'Minijuego 3',
    actualizar(estado, dt, teclas) {},
    dibujar(ctx, estado) {
      ctx.fillStyle = '#6a4c93';
      ctx.fillRect(0, 0, 800, 450);
    },
  },
};

// Lo llama juego.js en cada frame mientras estás en un minijuego
export function actualizarMini(estado, dt, teclas) {
  if (teclas.salir) {                       // Escape: vuelve al mapa
    estado.modo = 'mapa';
    estado.minijuegoActual = null;
    estado.puedeEntrar = false;             // Evita volver a entrar al instante, hasta que te alejes del portal
    teclas.salir = false;
    return;
  }
  minijuegos[estado.minijuegoActual].actualizar(estado, dt, teclas);
}

// Lo llama render.js para dibujar el minijuego
export function dibujarMini(ctx, estado) {
  const m = minijuegos[estado.minijuegoActual];
  m.dibujar(ctx, estado);

  ctx.fillStyle = '#fff';                   // Título y ayuda encima de todo
  ctx.font = '20px sans-serif';
  ctx.fillText(m.titulo, 20, 35);
  ctx.font = '14px sans-serif';
  ctx.fillText('Esc para volver al mapa', 20, 60);
}