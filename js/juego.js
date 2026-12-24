import { actualizarMini } from './minijuegos.js';
export const estado = {
  jugador: {
    x: 100, y: 200,
    w: 64, h: 64,                          // Tamaño con el que se dibuja
    direccion: 'derecha_',
    moviendo: false,
    frame: 0,
    tiempoAnim: 0,
  },

  // Paredes invisibles: cada una es un rectángulo { x, y, w, h }
  paredes: [
    { x: 0, y: 300, w: 1500,  h: 40 },    // Pared horizontal arriba
    { x: 0, y: 150, w: 1500, h: 40  },    // Pared horizontal abajp
  ],

  modo: 'mapa',                  // 'mapa' o 'minijuego'
  minijuegoActual: null,         // Cuál minijuego está activo
  puedeEntrar: true,             // Evita reentrar en bucle al salir de un portal

  portales: [                    // Los 3 cuadrados: id, posición y tamaño
    { id: 'mini1', x: 120, y: 200,  w: 64, h: 64 },
    { id: 'mini2', x: 380, y: 200, w: 64, h: 64 },
    { id: 'mini3', x: 640, y: 200, w: 64, h: 64 },
  ],
};

const VELOCIDAD = 250;
const TIEMPO_POR_FRAME = 0.12;
const TOTAL_FRAMES = 4;
const ANCHO_MAPA = 800;                    // Mismo ancho del canvas
const ALTO_MAPA = 450;                     // Mismo alto del canvas

// Hitbox: zona del personaje que cuenta para chocar (más pequeña que la imagen,
// así no se "pega" a las paredes por los bordes transparentes)
function hitbox(j, x, y) {
  return { x: x + 12, y: y + 28, w: j.w - 24, h: j.h - 32 };
}

// true si los rectángulos a y b se superponen
function chocan(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

// true si el personaje, puesto en (x, y), tocaría alguna pared
function bloqueado(j, x, y) {
  return estado.paredes.some(p => chocan(hitbox(j, x, y), p));
}

export function actualizar(dt, teclas) {

   if (estado.modo === 'minijuego') {        // Si está en un minijuego, el mapa se pausa
    actualizarMini(estado, dt, teclas);
    return;
  }
  const j = estado.jugador;
  j.moviendo = false;


  // Calcula cuánto quiere moverse en cada eje
  let dx = 0, dy = 0;
  if (teclas.izquierda) { dx -= VELOCIDAD * dt; j.direccion = 'izquierda_'; j.moviendo = true; }
  if (teclas.derecha)   { dx += VELOCIDAD * dt; j.direccion = 'derecha_';   j.moviendo = true; }
  if (teclas.arriba)    { dy -= VELOCIDAD * dt; j.direccion = 'arriba_';    j.moviendo = true; }
  if (teclas.abajo)     { dy += VELOCIDAD * dt; j.direccion = 'abajo_';     j.moviendo = true; }

  // Mueve en X solo si la nueva posición no choca con una pared
  if (!bloqueado(j, j.x + dx, j.y)) j.x += dx;
  // Mueve en Y solo si la nueva posición no choca con una pared
  if (!bloqueado(j, j.x, j.y + dy)) j.y += dy;

  // Límites del mapa: el personaje no sale del canvas
  j.x = Math.max(0, Math.min(ANCHO_MAPA - j.w, j.x));
  j.y = Math.max(0, Math.min(ALTO_MAPA - j.h, j.y));

  // Animación
  if (j.moviendo) {
    j.tiempoAnim += dt;
    if (j.tiempoAnim >= TIEMPO_POR_FRAME) {
      j.tiempoAnim = 0;
      j.frame = (j.frame + 1) % TOTAL_FRAMES;
    }
  }

    // ¿El personaje toca algún portal?
  const pies = { x: j.x + 12, y: j.y + 28, w: j.w - 24, h: j.h - 32 };  // Mismo hitbox de antes
  const tocado = estado.portales.find(p => chocan(pies, p));

  if (tocado && estado.puedeEntrar) {       // Toca un portal y está permitido entrar
    estado.modo = 'minijuego';
    estado.minijuegoActual = tocado.id;     // Guarda cuál es
  }
  if (!tocado) estado.puedeEntrar = true;   // Al alejarse de todos, vuelve a poder entrar

}