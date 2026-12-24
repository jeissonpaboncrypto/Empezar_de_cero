// Cada minijuego tiene su propia lógica (actualizar) y su propio dibujo (dibujar)
// Botón ✕ de la esquina superior derecha (coordenadas del canvas 800x450)
const BOTON_X = { x: 750, y: 10, w: 40, h: 40 };

// Cierra el minijuego y vuelve al mapa
function salirAlMapa(estado) {
  estado.modo = 'mapa';
  estado.minijuegoActual = null;
  estado.puedeEntrar = false;               // Evita reentrar al instante al portal
}

// Convierte un clic/toque de la pantalla a coordenadas del canvas (800x450)
function aCoordenadas(e) {
  const canvas = document.getElementById('lienzo');
  const r = canvas.getBoundingClientRect();           // Tamaño real en pantalla (puede estar escalado)
  return {
    x: (e.clientX - r.left) * (800 / r.width),        // Escala a 800
    y: (e.clientY - r.top)  * (450 / r.height),       // Escala a 450
  };
}

// Escucha clics y toques sobre el canvas
document.addEventListener('pointerdown', e => {
  const canvas = document.getElementById('lienzo');
  if (!canvas || e.target !== canvas) return;           // Solo clics sobre el canvas
  if (!window.__estadoJuego || window.__estadoJuego.modo !== 'minijuego') return;
  const p = aCoordenadas(e);
  const b = BOTON_X;
  if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
    salirAlMapa(window.__estadoJuego);
  }
});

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
  window.__estadoJuego = estado;            // Guarda el estado para que el clic pueda leerlo
  if (teclas.salir) {                       // Esc o botón ✕ táctil
    salirAlMapa(estado);
    teclas.salir = false;
    return;
  }
  minijuegos[estado.minijuegoActual].actualizar(estado, dt, teclas);
}



// Lo llama render.js para dibujar el minijuego
export function dibujarMini(ctx, estado) {
  const m = minijuegos[estado.minijuegoActual];
  m.dibujar(ctx, estado);

  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(m.titulo, 20, 35);
  ctx.font = '14px sans-serif';
  ctx.fillText('Esc para volver al mapa', 20, 60);

  // Botón ✕ en la esquina superior derecha
  const b = BOTON_X;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';     // Fondo del botón
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = '#fff';                 // Borde
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.beginPath();                          // Dibuja la X con dos líneas
  ctx.moveTo(b.x + 11, b.y + 11); ctx.lineTo(b.x + b.w - 11, b.y + b.h - 11);
  ctx.moveTo(b.x + b.w - 11, b.y + 11); ctx.lineTo(b.x + 11, b.y + b.h - 11);
  ctx.stroke();
}