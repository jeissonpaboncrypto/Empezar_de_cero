import { actualizarMini } from './minijuegos.js';      // Lógica de los 3 minijuegos
import { crearJefes, actualizarJefes } from './jefes.js'; // Cofre + pelea contra los jefes

// Pon true para empezar ya con las 3 llaves (sirve para probar el cofre y los jefes rápido).
// Recuerda volver a ponerlo en false cuando termines de probar.
const MODO_PRUEBA = false;

function llavesIniciales() {                       // Las 3 llaves, una por minijuego
  return { mini1: MODO_PRUEBA, mini2: MODO_PRUEBA, mini3: MODO_PRUEBA };
}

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
    { x: 0, y: 300, w: 1500,  h: 40 },    // Pared horizontal de abajo
    { x: 0, y: 150, w: 1500, h: 40  },    // Pared horizontal de arriba
  ],

  modo: 'mapa',                  // 'mapa' | 'minijuego' | 'jefes'
  minijuegoActual: null,         // Cuál minijuego está activo
  puedeEntrar: true,             // Evita reentrar en bucle al salir de un portal o del cofre

  portales: [                    // Los 3 cuadrados: id, posición y tamaño
    { id: 'mini1', x: 120, y: 200,  w: 64, h: 64 },
    { id: 'mini2', x: 380, y: 200, w: 64, h: 64 },
    { id: 'mini3', x: 640, y: 200, w: 64, h: 64 },
  ],

  // ----- Progreso del juego -----
  llaves: llavesIniciales(),     // Cada minijuego completado da una llave
  arma: false,                   // true cuando abres el cofre
  cofre: { x: 728, y: 205, w: 56, h: 56, abierto: false },  // Cofre: muévelo con x e y
  jefes: null,                   // Estado de la pelea (lo crea jefes.js)
  aviso: null,                   // Mensaje temporal en pantalla: { texto, t }
  avisoCofre: false,             // true cuando ya avisamos "ve al cofre"
  reiniciar: false,              // jefes.js lo pone en true al ganar, para empezar de cero

  mini1: null, mini2: null, mini3: null,   // Estado de cada minijuego (se crea al entrar)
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

function contarLlaves() {                          // Cuántas llaves tienes (0 a 3)
  return Object.values(estado.llaves).filter(Boolean).length;
}

function reiniciarTodo() {                         // Empieza una partida nueva desde cero
  estado.llaves = llavesIniciales();
  estado.arma = false;
  estado.cofre.abierto = false;
  estado.jefes = null;
  estado.aviso = null;
  estado.avisoCofre = false;
  estado.reiniciar = false;
  estado.mini1 = estado.mini2 = estado.mini3 = null;
  estado.modo = 'mapa';
  estado.minijuegoActual = null;
  estado.puedeEntrar = false;
  Object.assign(estado.jugador, { x: 100, y: 200, direccion: 'derecha_', frame: 0, moviendo: false });
}

function usarCofre() {                             // El personaje toca el cofre
  estado.puedeEntrar = false;
  const n = contarLlaves();
  if (n < 3) {                                     // Faltan llaves: solo muestra un aviso
    estado.aviso = { texto: `El cofre está cerrado: necesitas las 3 llaves (${n}/3)`, t: 3 };
    return;
  }
  estado.modo = 'jefes';                           // Con las 3 llaves: se abre y empieza la fase de jefes
  estado.jefes = crearJefes(estado);
}

export function actualizar(dt, teclas) {
  if (estado.reiniciar) reiniciarTodo();           // Pedido por jefes.js tras ganar

  if (estado.modo === 'minijuego') {               // En un minijuego, el mapa se pausa
    actualizarMini(estado, dt, teclas);
    return;
  }
  if (estado.modo === 'jefes') {                   // En la pelea, el mapa también se pausa
    actualizarJefes(estado, dt, teclas);
    return;
  }

  if (estado.aviso) {                              // Cuenta atrás del mensaje en pantalla
    estado.aviso.t -= dt;
    if (estado.aviso.t <= 0) estado.aviso = null;
  }
  if (!estado.avisoCofre && contarLlaves() === 3 && !estado.arma) {   // Al reunir las 3 llaves, avisa del cofre
    estado.avisoCofre = true;
    estado.aviso = { texto: '¡Tienes las 3 llaves! Ve al cofre', t: 4 };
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

  // ¿El personaje toca un portal (solo los que aún no dieron su llave) o el cofre?
  const pies = hitbox(j, j.x, j.y);
  const tocado = estado.portales.find(p => !estado.llaves[p.id] && chocan(pies, p));
  const tocaCofre = chocan(pies, estado.cofre);

  if (estado.puedeEntrar) {
    if (tocado) {                                  // Entra al minijuego
      estado.modo = 'minijuego';
      estado.minijuegoActual = tocado.id;
    } else if (tocaCofre) {                        // Intenta abrir el cofre
      usarCofre();
    }
  }
  if (!tocado && !tocaCofre) estado.puedeEntrar = true;   // Al alejarse de todos, vuelve a poder entrar
}