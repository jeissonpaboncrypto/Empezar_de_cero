import { dibujarLlave, COLOR_LLAVE, TEXTO, fuente, escribir } from './sprites.js';   // Para mostrar la llave al completar
import { sonar } from './sonido.js';

const imgFondo = new Image();                      // Madera que sale detrás del cartel con botón OK
imgFondo.src = 'img/fondo.png';

// =====================================================================
//  minijuegos.js  ·  Lógica y dibujo de los minijuegos
//  Cada minijuego tiene: actualizar(), dibujar() y (opcional) puntero()
// =====================================================================

// ---------------------------------------------------------------------
//  UTILIDADES COMUNES
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
//  CARTELES QUE SALEN AL COMPLETAR CADA MINIJUEGO  (¡edita estos textos!)
//  - "\n" en el texto hace un salto de línea.
//  - Procura que el texto no pase de unas 6 líneas para que el cartel quepa.
// ---------------------------------------------------------------------
const CARTELES = {
  mini1: {
    titulo: 'Felicidades',
    texto: 'Haz encotrado las palabras clave para formar una relacion.',
    boton: 'OK',
  },
  mini2: {
    titulo: 'Excelente',
    texto: 'Haz armado una pieza muy valiosa del pasado que podrias tener en cuenta para vivir un presente loco pero interesante.',
    boton: 'OK',
  },
  mini3: {
    titulo: 'Impresionante',
    texto: 'Siges teniendo muy buena punteria, asi como la que nesesitaste para flechar este corazon.',
    boton: 'OK',
  },
};
const RETRASO_CARTEL = 1.3;                        // Segundos que pasan desde que completas el minijuego hasta que sale el cartel
const ANCHO_CARTEL = 440;                          // Ancho del cartel en píxeles

let botonOk = null;                                // Zona del botón OK (solo existe mientras el cartel está visible)
let hoverOk = false;                               // true si el mouse está encima del botón OK
let accionPrev = false;                            // Para detectar el instante en que se pulsa A / Espacio

const BOTON_X = { x: 750, y: 10, w: 40, h: 40 };   // Botón ✕ (esquina superior derecha, coords del canvas 800x450)

let estadoRef = null;                              // Referencia al estado del juego (la guarda actualizarMini cada frame)

function darLlave(estado, id) {                    // Al completar un minijuego se obtiene su llave
  if (!estado.llaves) estado.llaves = {};
  estado.llaves[id] = true;
}

function contarLlaves(estado) {                    // Cuántas llaves se tienen (0 a 3)
  return Object.values(estado.llaves || {}).filter(Boolean).length;
}

function salirAlMapa(estado) {                     // Cierra el minijuego y vuelve al mapa
  sonar('boton');                                  // Suena con OK, ✕ y Esc
  botonOk = null;
  hoverOk = false;
  estado.modo = 'mapa';
  estado.minijuegoActual = null;
  estado.puedeEntrar = false;                      // Evita reentrar al instante al portal
}

function aCoordenadas(e) {                         // Convierte un clic/toque de la pantalla a coordenadas del canvas (800x450)
  const r = document.getElementById('lienzo').getBoundingClientRect(); // Tamaño real en pantalla (puede estar escalado)
  return {
    x: (e.clientX - r.left) * (800 / r.width),
    y: (e.clientY - r.top)  * (450 / r.height),
  };
}

function dentro(p, b) {                            // true si el punto p está dentro del rectángulo b
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

function rectRedondeado(ctx, x, y, w, h, r) {      // Traza un rectángulo con esquinas redondeadas (sin pintarlo)
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

function dibujarBotonX(ctx) {                      // Dibuja el botón ✕ encima de cualquier minijuego
  const b = BOTON_X;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.beginPath();
  ctx.moveTo(b.x + 11, b.y + 11);       ctx.lineTo(b.x + b.w - 11, b.y + b.h - 11);
  ctx.moveTo(b.x + b.w - 11, b.y + 11); ctx.lineTo(b.x + 11, b.y + b.h - 11);
  ctx.stroke();
}

// ---------------------------------------------------------------------
//  MINIJUEGO 1: SOPA DE LETRAS 20x20
// ---------------------------------------------------------------------
const N = 15;                                      // La sopa es de 20 x 20
const CELDA = 26;                                  // Tamaño de cada celda en píxeles del canvas
const PANEL = { x: 16, y: 16, w: 416, h: 416 };    // Cuadro blanco (con 16px de margen al borde del canvas)
const GX = 24;                                     // Donde empieza la primera celda (X) = panel + 8px de relleno
const GY = 24;                                     // Donde empieza la primera celda (Y)

// Palabras a encontrar: en MAYÚSCULAS, sin tildes y de máximo 20 letras
const PALABRAS = ['AMOR', 'CONFIANZA', 'COMUNICACION', 'CONEXION', 'TERNURA',
                  'DESEO', 'SINCERIDAD', 'PASION', 'FELICIDAD', 'PAZ'];

// Un color por palabra (se usa para el subrayado y para la marca en la sopa)
const COLORES = ['#ff6b81', '#ffa94d', '#fcc419', '#69db7c', '#38d9a9',
                 '#4dabf7', '#9775fa', '#f783ac', '#a9e34b', '#3bc9db'];

// 8 direcciones posibles [fila, columna]: derecha, abajo, diagonales y sus inversas
const DIRECCIONES = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];

const aleatorio = n => Math.floor(Math.random() * n);   // Número entero al azar de 0 a n-1

// Imágenes del personaje (de frente) para el costado de la sopa
const imgsPersonaje = [1, 2, 3, 4].map(n => {
  const img = new Image();
  img.src = `img/personaje/abajo_${n}.png`;        // Cambia esta ruta si tus archivos se llaman distinto
  return img;
});

// --- Generación de la sopa ---
function generarCuadricula() {                     // Intenta colocar todas las palabras; devuelve null si alguna no cabe
  const g = Array.from({ length: N }, () => Array(N).fill(''));   // Cuadrícula vacía

  for (const palabra of PALABRAS) {
    let puesta = false;
    for (let intento = 0; intento < 300 && !puesta; intento++) {
      const [dr, dc] = DIRECCIONES[aleatorio(DIRECCIONES.length)];  // Dirección al azar
      const r = aleatorio(N), c = aleatorio(N);                     // Celda inicial al azar
      const rf = r + dr * (palabra.length - 1);                     // Celda final
      const cf = c + dc * (palabra.length - 1);
      if (rf < 0 || rf >= N || cf < 0 || cf >= N) continue;         // Se sale de la sopa: otro intento

      let cabe = true;
      for (let i = 0; i < palabra.length; i++) {                    // ¿Choca con otra palabra con letra distinta?
        const letra = g[r + dr * i][c + dc * i];
        if (letra !== '' && letra !== palabra[i]) { cabe = false; break; }
      }
      if (!cabe) continue;

      for (let i = 0; i < palabra.length; i++) g[r + dr * i][c + dc * i] = palabra[i]; // Escribe la palabra
      puesta = true;
    }
    if (!puesta) return null;                                       // No se pudo colocar: se reinicia todo
  }

  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < N; r++)                                       // Rellena el resto con letras al azar
    for (let c = 0; c < N; c++)
      if (g[r][c] === '') g[r][c] = ABC[aleatorio(ABC.length)];
  return g;
}

function crearSopa() {                             // Crea el estado completo de una partida nueva
  let g = null;
  for (let k = 0; k < 50 && !g; k++) g = generarCuadricula();       // Reintenta hasta 50 veces
  if (!g) g = Array.from({ length: N }, () => Array(N).fill('X'));  // Respaldo (solo si alguna palabra mide más de 20)
  return {
    grid: g,                                                        // Letras de la sopa
    palabras: PALABRAS.map((texto, i) => ({
      texto,                                                        // La palabra
      color: COLORES[i % COLORES.length],                           // Su color
      encontrada: null,                                             // Cuando se halla: { r0, c0, r1, c1 }
    })),
    sel: null,                                                      // Selección en curso: { r0, c0, r1, c1 }
    completada: false,                                              // true cuando se encuentran todas
    t: 0,                                                           // Cronómetro para animar al personaje al ganar
  };
}

// --- Ayudas de selección ---
function celdaEn(p, limitar) {                     // Convierte un punto del canvas en celda (fila, columna)
  const c = Math.floor((p.x - GX) / CELDA);
  const r = Math.floor((p.y - GY) / CELDA);
  const fuera = c < 0 || c >= N || r < 0 || r >= N;
  if (fuera && !limitar) return null;                               // Si no se limita y está fuera: sin celda
  return { r: Math.max(0, Math.min(N - 1, r)), c: Math.max(0, Math.min(N - 1, c)) };
}

function ajustarFin(sel, celda) {                  // Fuerza que la selección sea una línea recta (8 direcciones)
  const dr = celda.r - sel.r0, dc = celda.c - sel.c0;
  if (dr === 0 && dc === 0) { sel.r1 = sel.r0; sel.c1 = sel.c0; return; }

  const paso = Math.round(Math.atan2(dr, dc) / (Math.PI / 4));      // Dirección más cercana (múltiplos de 45°)
  const sr = Math.round(Math.sin(paso * Math.PI / 4));              // Paso en filas: -1, 0 o 1
  const sc = Math.round(Math.cos(paso * Math.PI / 4));              // Paso en columnas: -1, 0 o 1

  let n = (sr !== 0 && sc !== 0)
    ? Math.round((Math.abs(dr) + Math.abs(dc)) / 2)                 // Diagonal: promedio de ambos desplazamientos
    : Math.max(Math.abs(dr), Math.abs(dc));                         // Recta: el mayor desplazamiento

  const fuera = (r, c) => r < 0 || r >= N || c < 0 || c >= N;
  while (n > 0 && fuera(sel.r0 + sr * n, sel.c0 + sc * n)) n--;     // Recorta si se sale de la sopa

  sel.r1 = sel.r0 + sr * n;
  sel.c1 = sel.c0 + sc * n;
}

function celdasDe(sel) {                           // Lista de celdas [fila, columna] que cubre una selección recta
  const dr = Math.sign(sel.r1 - sel.r0), dc = Math.sign(sel.c1 - sel.c0);
  const n = Math.max(Math.abs(sel.r1 - sel.r0), Math.abs(sel.c1 - sel.c0));
  const lista = [];
  for (let i = 0; i <= n; i++) lista.push([sel.r0 + dr * i, sel.c0 + dc * i]);
  return lista;
}

function comprobarSeleccion(s) {                   // Al soltar: ¿las letras seleccionadas forman una palabra?
  const celdas = celdasDe(s.sel);
  if (celdas.length < 2) return;                                    // Un solo toque no cuenta
  const texto = celdas.map(([r, c]) => s.grid[r][c]).join('');      // Letras en orden
  const inverso = [...texto].reverse().join('');                    // Y al revés (se puede marcar en cualquier sentido)

  const p = s.palabras.find(q => !q.encontrada && (q.texto === texto || q.texto === inverso));
  if (p) {
    p.encontrada = { r0: s.sel.r0, c0: s.sel.c0, r1: s.sel.r1, c1: s.sel.c1 };
    s.completada = s.palabras.every(q => q.encontrada);             // ¿Ya están todas?
  }
}

// --- Dibujo ---
const cx = c => GX + c * CELDA + CELDA / 2;        // Centro X de la columna c
const cy = r => GY + r * CELDA + CELDA / 2;        // Centro Y de la fila r

function capsula(ctx, r0, c0, r1, c1, color, alfa) {   // Resalta una línea de letras con una "píldora" de color
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.strokeStyle = color;
  ctx.lineWidth = CELDA * 0.82;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx(c0), cy(r0));
  ctx.lineTo(cx(c1), cy(r1));
  ctx.stroke();
  ctx.restore();
}

function dibujarSopa(ctx, estado) {
  const s = estado.mini1;
  if (!s) return;

  // Fondo pastel
  const fondo = ctx.createLinearGradient(0, 0, 800, 450);
  fondo.addColorStop(0, '#ffe3ec');                                 // Rosa pastel
  fondo.addColorStop(0.5, '#e8defa');                               // Lila pastel
  fondo.addColorStop(1, '#d8f3ee');                                 // Menta pastel
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, 800, 450);

  // Cuadro blanco de la sopa, con sombra suave
  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fff';
  rectRedondeado(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent';                                  // Apaga la sombra para lo demás
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Palabras ya encontradas (marcadas en la sopa)
  s.palabras.forEach(p => {
    if (p.encontrada) capsula(ctx, p.encontrada.r0, p.encontrada.c0, p.encontrada.r1, p.encontrada.c1, p.color, 0.55);
  });

  // Selección en curso (gris azulado)
  if (s.sel) capsula(ctx, s.sel.r0, s.sel.c0, s.sel.r1, s.sel.c1, '#7c83fd', 0.4);

  // Letras
  ctx.fillStyle = TEXTO.oscuro;
  ctx.font = fuente(12);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      ctx.fillText(s.grid[r][c], cx(c), cy(r) + 1);

  // Título y contador (a la derecha de la sopa)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fuente(16);
  escribir(ctx, 'SOPA DE LETRAS', 456, 44, 'titulo');

  const halladas = s.palabras.filter(p => p.encontrada).length;
  ctx.font = fuente(10);
  escribir(ctx, `Encontradas: ${halladas} / ${s.palabras.length}`, 456, 68, 'oscuro');

  // Lista de palabras: la encontrada se subraya con su color
  ctx.font = fuente(12);
  s.palabras.forEach((p, i) => {
    const y = 108 + i * 30;
    escribir(ctx, p.texto, 460, y, p.encontrada ? 'suave' : 'oscuro');
    if (p.encontrada) {
      const w = ctx.measureText(p.texto).width;
      ctx.fillStyle = p.color;
      ctx.fillRect(460, y + 6, w, 4);                               // Subrayado de color
    }
  });

  // Ayuda
  ctx.font = fuente(10);
  escribir(ctx, 'Mantén y desliza sobre las letras', 456, 436, 'oscuro');

  // Personaje al costado
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';                      // Círculo suave detrás
  ctx.beginPath();
  ctx.arc(700, 290, 78, 0, Math.PI * 2);
  ctx.fill();

  const frame = s.completada ? Math.floor(s.t / 0.2) % 4 : 0;      // Si ganó, "baila" cambiando de cuadro
  const img = imgsPersonaje[frame];
  if (img.complete && img.naturalWidth > 0) {
    const k = Math.min(150 / img.naturalWidth, 190 / img.naturalHeight);  // Escala sin deformar
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    ctx.drawImage(img, 700 - w / 2, 370 - h, w, h);                 // Centrado, con los pies en y = 370
  }

  // Mensaje de victoria
  if (s.completada) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    rectRedondeado(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
    ctx.fill();
    ctx.textAlign = 'center';
    dibujarLlave(ctx, PANEL.x + PANEL.w / 2, 150, 84, COLOR_LLAVE.mini1);   // La llave ganada
    ctx.font = fuente(24);
    escribir(ctx, '¡Completado!', PANEL.x + PANEL.w / 2, 225, 'titulo');
    ctx.font = fuente(12);
    escribir(ctx, `¡Llave conseguida! (${contarLlaves(estado)}/3)`, PANEL.x + PANEL.w / 2, 260, 'oscuro');

  }
}

// ---------------------------------------------------------------------
//  MINIJUEGO 2: ROMPECABEZAS DE 20 PIEZAS (4 columnas x 5 filas)
// ---------------------------------------------------------------------
const COLS = 4;                                    // Columnas del rompecabezas
const FILAS = 5;                                   // Filas del rompecabezas (4 x 5 = 20 piezas)
const PW = 54;                                     // Ancho del "cuerpo" de cada pieza (sin contar las lengüetas)
const PH = 62;                                     // Alto del "cuerpo" de cada pieza
const TAB = 11;                                    // Cuánto sobresale una lengüeta (se usa para dar espacio en las bandejas)
const BX = 292;                                    // Esquina izquierda del tablero (centrado: (800 - 4*54) / 2)
const BY = 70;                                     // Esquina superior del tablero
const SNAP = 28;                                   // Distancia máxima (en píxeles) para que la pieza se "pegue" sola

const RUTA_PUZZLE = 'img/rompecabezas.jpg';        // Imagen del rompecabezas (ruta contada desde index.html)

const imgPuzzle = new Image();                     // Carga la imagen del rompecabezas
imgPuzzle.src = RUTA_PUZZLE;

// Bandejas laterales: x del panel y x de las 2 columnas de fichas (cuerpo de la pieza)
const BANDEJAS = [
  { x: 84,  cols: [101, 177] },                    // Bandeja izquierda
  { x: 552, cols: [569, 645] },                    // Bandeja derecha
];
const BANDEJA_Y = 26;                              // Y de la primera fila de fichas
const BANDEJA_PASO = PH + 2 * TAB;                 // Separación vertical entre filas (deja sitio a las lengüetas)

function posicionesCasa() {                        // Devuelve las 20 posiciones donde reposan las fichas
  const lista = [];
  BANDEJAS.forEach(b => {
    for (let f = 0; f < 5; f++)
      b.cols.forEach(x => lista.push({ x, y: BANDEJA_Y + f * BANDEJA_PASO }));
  });
  return lista;
}

// --- Forma de las piezas (lengüetas y huecos) ---
// En cada lado de una pieza: 1 = lengüeta hacia afuera, -1 = hueco hacia adentro, 0 = borde recto.
// Dos piezas vecinas siempre tienen valores opuestos en el lado que comparten, así encajan.
function crearFormas() {
  const azar = () => (Math.random() < 0.5 ? 1 : -1);
  // hor[f][c]: lado entre la fila f-1 y la fila f, en la columna c (el valor es el de la pieza de arriba)
  const hor = Array.from({ length: FILAS + 1 }, () => Array.from({ length: COLS }, azar));
  // ver[f][c]: lado entre la columna c-1 y la columna c, en la fila f (el valor es el de la pieza de la izquierda)
  const ver = Array.from({ length: FILAS }, () => Array.from({ length: COLS + 1 }, azar));

  const formas = {};                                                // Se guarda por id de pieza (0..19)
  for (let f = 0; f < FILAS; f++)
    for (let c = 0; c < COLS; c++)
      formas[f * COLS + c] = {
        t: f === 0 ? 0 : -hor[f][c],                                // Arriba: recto si es la primera fila
        b: f === FILAS - 1 ? 0 : hor[f + 1][c],                     // Abajo: recto si es la última fila
        l: c === 0 ? 0 : -ver[f][c],                                // Izquierda: recto si es la primera columna
        r: c === COLS - 1 ? 0 : ver[f][c + 1],                      // Derecha: recto si es la última columna
      };
  return formas;
}

// Traza UN lado de la pieza, desde (x0,y0) en la dirección (ux,uy), con la normal hacia afuera (nx,ny)
function trazarLado(ctx, x0, y0, ux, uy, nx, ny, L, signo) {
  if (signo === 0) {                                                // Lado recto
    ctx.lineTo(x0 + ux * L, y0 + uy * L);
    return;
  }
  const K = 0.8 * Math.min(PW, PH);                                 // Escala de la altura de la lengüeta
  const t = 0.1;                                                    // Grosor relativo del cuello
  // P(l, w): punto a una fracción "l" del lado y a una altura "w" (signo + = afuera, - = adentro)
  const P = (l, w) => [x0 + ux * L * l + nx * signo * w * K, y0 + uy * L * l + ny * signo * w * K];
  ctx.bezierCurveTo(...P(0.2, 0),       ...P(0.5, -t),        ...P(0.5 - t, t));       // Hasta el cuello
  ctx.bezierCurveTo(...P(0.5 - 2 * t, 3 * t), ...P(0.5 + 2 * t, 3 * t), ...P(0.5 + t, t)); // La "cabeza" redonda
  ctx.bezierCurveTo(...P(0.5, -t),      ...P(0.8, 0),         ...P(1, 0));             // Vuelve al borde
}

// Traza el contorno completo de una pieza con su esquina superior izquierda en (x, y)
function trazarPieza(ctx, x, y, f) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  trazarLado(ctx, x,      y,      1,  0,  0, -1, PW, f.t);          // Arriba (de izquierda a derecha)
  trazarLado(ctx, x + PW, y,      0,  1,  1,  0, PH, f.r);          // Derecha (de arriba a abajo)
  trazarLado(ctx, x + PW, y + PH, -1, 0,  0,  1, PW, f.b);          // Abajo (de derecha a izquierda)
  trazarLado(ctx, x,      y + PH, 0, -1, -1,  0, PH, f.l);          // Izquierda (de abajo a arriba)
  ctx.closePath();
}

function crearPuzzle() {                           // Crea una partida nueva con las fichas mezcladas
  const casas = posicionesCasa();
  const formas = crearFormas();
  const ids = Array.from({ length: COLS * FILAS }, (_, i) => i);    // 0..19
  for (let i = ids.length - 1; i > 0; i--) {                        // Mezcla (Fisher-Yates)
    const j = aleatorio(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return {
    piezas: ids.map((id, k) => ({
      id,
      col: id % COLS,                                               // Columna que le corresponde en el tablero
      fila: Math.floor(id / COLS),                                  // Fila que le corresponde en el tablero
      forma: formas[id],                                            // Sus lengüetas y huecos
      hx: casas[k].x, hy: casas[k].y,                               // Su casa (fuera del tablero)
      x: casas[k].x,  y: casas[k].y,                                // Posición actual
      objetivo: null,                                               // Hacia dónde se desliza (si se mueve sola)
      colocada: false,                                              // true cuando ya está en su lugar correcto
    })),
    arrastre: null,                                                 // Pieza que se arrastra: { pieza, dx, dy }
    completada: false,
    t: 0,                                                           // Cronómetro para animar al personaje al ganar
  };
}

function recortePuzzle(img) {                      // Recorta la imagen (centrada) para que encaje en el tablero sin deformarse
  const A = (COLS * PW) / (FILAS * PH);                             // Proporción del tablero
  let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
  if (sw / sh > A) { const nw = sh * A; sx = (sw - nw) / 2; sw = nw; }   // Imagen más ancha: recorta a los lados
  else             { const nh = sw / A; sy = (sh - nh) / 2; sh = nh; }   // Imagen más alta: recorta arriba/abajo
  return { sx, sy, sw, sh };
}

function dibujarPieza(ctx, q, rec, elevada) {      // Dibuja una pieza con su forma de rompecabezas
  if (elevada) {                                                    // Pieza en el aire: primero su sombra
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#fff';
    trazarPieza(ctx, q.x, q.y, q.forma);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  trazarPieza(ctx, q.x, q.y, q.forma);
  ctx.clip();                                                       // Todo lo que se dibuje ahora queda recortado a la forma
  if (rec) {
    // Dibuja la imagen completa desplazada para que SU trozo caiga justo sobre esta pieza
    ctx.drawImage(imgPuzzle, rec.sx, rec.sy, rec.sw, rec.sh,
                  q.x - q.col * PW, q.y - q.fila * PH, COLS * PW, FILAS * PH);
  } else {                                                          // Si la imagen no carga: color liso con el número
    ctx.fillStyle = '#ffd6e0';
    ctx.fillRect(q.x - TAB, q.y - TAB, PW + 2 * TAB, PH + 2 * TAB);
    ctx.fillStyle = TEXTO.oscuro;
    ctx.font = fuente(14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(q.id + 1, q.x + PW / 2, q.y + PH / 2);
  }
  ctx.restore();                                                    // Quita el recorte

  trazarPieza(ctx, q.x, q.y, q.forma);                              // Contorno de la pieza
  ctx.strokeStyle = q.colocada ? 'rgba(74, 93, 143, 0.35)' : 'rgba(74, 93, 143, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function dibujarRompecabezas(ctx, estado) {
  const s = estado.mini2;
  if (!s) return;

  const lista = imgPuzzle.complete && imgPuzzle.naturalWidth > 0;   // ¿Ya cargó la imagen?
  const rec = lista ? recortePuzzle(imgPuzzle) : null;

  // Fondo pastel (azul cielo → lila → durazno)
  const fondo = ctx.createLinearGradient(0, 0, 800, 450);
  fondo.addColorStop(0, '#d6f0ff');
  fondo.addColorStop(0.5, '#e3e8ff');
  fondo.addColorStop(1, '#fff0d9');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, 800, 450);

  // Bandejas laterales (panel translúcido + huecos donde reposan las fichas)
  BANDEJAS.forEach(b => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    rectRedondeado(ctx, b.x, BANDEJA_Y - TAB - 6, 164, 5 * BANDEJA_PASO + 12, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(74, 93, 143, 0.07)';
    for (let f = 0; f < 5; f++)
      b.cols.forEach(x => { rectRedondeado(ctx, x, BANDEJA_Y + f * BANDEJA_PASO, PW, PH, 6); ctx.fill(); });
  });

  // Cuadro central: totalmente blanco, con sombra suave
  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fff';
  rectRedondeado(ctx, BX - 8, BY - 8, COLS * PW + 16, FILAS * PH + 16, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (s.completada && rec) {
    // Al terminar se muestra la imagen entera, sin líneas entre piezas
    ctx.drawImage(imgPuzzle, rec.sx, rec.sy, rec.sw, rec.sh, BX, BY, COLS * PW, FILAS * PH);
  } else {
    // Piezas: primero las ya colocadas, luego las sueltas y por último la que arrastras (encima de todo)
    const arrastrada = s.arrastre ? s.arrastre.pieza : null;
    s.piezas.filter(q => q.colocada).forEach(q => dibujarPieza(ctx, q, rec, false));
    s.piezas.filter(q => !q.colocada && q !== arrastrada).forEach(q => dibujarPieza(ctx, q, rec, false));
    if (arrastrada) dibujarPieza(ctx, arrastrada, rec, true);
  }

  // Título y mensajes
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fuente(16);
  escribir(ctx, s.completada ? '¡COMPLETADO!' : 'ROMPECABEZAS', 400, 38, 'titulo');
  ctx.font = fuente(10);
  escribir(ctx, s.completada ? '' : 'Arrastra las fichas al cuadro', 400, 424, 'oscuro');

  if (s.completada) {                                               // Llave ganada (a la derecha)
    dibujarLlave(ctx, 758, 150, 56, COLOR_LLAVE.mini2);
    ctx.font = fuente(10);
    escribir(ctx, '¡LLAVE!', 758, 182, 'titulo');
  }

  // Contador (a la derecha)
  const puestas = s.piezas.filter(q => q.colocada).length;
  ctx.font = fuente(10);
  escribir(ctx, 'PIEZAS', 758, 205, 'oscuro');
  ctx.font = fuente(14);
  escribir(ctx, `${puestas}/${COLS * FILAS}`, 758, 236, 'titulo');

  // Personaje (a la izquierda)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(42, 372, 38, 0, Math.PI * 2);
  ctx.fill();
  const img = imgsPersonaje[s.completada ? Math.floor(s.t / 0.2) % 4 : 0];
  if (img.complete && img.naturalWidth > 0) {
    const k = Math.min(72 / img.naturalWidth, 140 / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    ctx.drawImage(img, 42 - w / 2, 430 - h, w, h);
  }
}

function soltarPieza(s, cancelar) {                // Se llama al soltar la pieza: ¿se pega o vuelve a su casa?
  const q = s.arrastre.pieza;
  s.arrastre = null;
  const tx = BX + q.col * PW, ty = BY + q.fila * PH;                // Posición correcta en el tablero
  if (!cancelar && Math.hypot(q.x - tx, q.y - ty) <= SNAP) {        // Suficientemente cerca
    q.colocada = true;
    q.objetivo = { x: tx, y: ty };                                  // Se desliza sola a su lugar exacto
    s.completada = s.piezas.every(z => z.colocada);
  } else {                                                          // Muy lejos (o cancelado)
    q.objetivo = { x: q.hx, y: q.hy };                              // Vuelve a su casa
  }
}

// ---------------------------------------------------------------------
//  MINIJUEGO 3: PUNTERÍA (encestar 5 pelotas)
// ---------------------------------------------------------------------
const CANCHA = { x: 130, y: 16, w: 540, h: 418 };  // Cuadro blanco donde ocurre todo
const ORIGEN = { x: 400, y: 320 };                 // Donde reposa la pelota lista para lanzar
const RADIO = 13;                                  // Radio de la pelota
const GRAVEDAD = 560;                              // Qué tan rápido cae la pelota (píxeles/segundo²)
const VMAX = 700;                                  // Velocidad máxima de lanzamiento (con el arrastre al máximo)
const ARRASTRE_MAX = 110;                           // Hasta dónde se puede jalar la pelota (píxeles)
const ARRASTRE_MIN = 14;                           // Jalón mínimo: menos que esto cancela el lanzamiento
const META = 5;                                    // Pelotas que hay que encestar para ganar
const ESPERA_BOLA = 0.4;                           // Segundos hasta que aparece la siguiente pelota
const MOSTRAR_TRAYECTORIA = true;                  // true = muestra puntitos con la trayectoria mientras apuntas
const TRAYECTORIA_SEG = 1.0;                       // Cuántos segundos de trayectoria se muestran

const ARO_Y = 140;                                 // Altura del aro (no cambia)
const ARO_ANCHO = 76;                              // Distancia entre los dos bordes del aro (la "boca")
const ARO_R = 5;                                   // Grosor de los bordes del aro (con física)
const ARO_VEL = 100;                               // Velocidad constante del aro (píxeles/segundo)
const ARO_MIN = CANCHA.x + ARO_ANCHO / 2 + 30;     // Límite izquierdo del recorrido del aro
const ARO_MAX = CANCHA.x + CANCHA.w - ARO_ANCHO / 2 - 30; // Límite derecho
const REBOTE = 0.62;                               // Rebote en el aro (0 = se pega, 1 = rebote perfecto)

const K_LANZAMIENTO = VMAX / ARRASTRE_MAX;         // Cuánta velocidad se gana por cada píxel jalado

function crearPunteria() {                         // Crea una partida nueva
  return {
    aro: { x: (ARO_MIN + ARO_MAX) / 2, dir: 1 },   // Posición del aro y sentido (1 = derecha, -1 = izquierda)
    bolas: [],                                     // Pelotas en el aire
    lista: true,                                   // true = hay una pelota esperando en el origen
    espera: 0,                                     // Cronómetro para la siguiente pelota
    arrastre: null,                                // Mientras jalas: { dx, dy, len }
    puntos: 0,                                     // Pelotas encestadas
    destellos: [],                                 // Textos "+1" que suben al encestar
    completada: false,
    t: 0,                                          // Cronómetro para animar al personaje al ganar
  };
}

function limitarArrastre(p) {                      // Convierte la posición del dedo en un jalón válido
  let dx = p.x - ORIGEN.x;
  let dy = p.y - ORIGEN.y;
  if (dy < 0) dy = 0;                                               // Solo se puede jalar hacia abajo
  const len = Math.hypot(dx, dy);
  if (len > ARRASTRE_MAX) {                                         // Limita la potencia máxima
    dx *= ARRASTRE_MAX / len;
    dy *= ARRASTRE_MAX / len;
  }
  return { dx, dy, len: Math.min(len, ARRASTRE_MAX) };
}

function pasoPunteria(s, h) {                      // Avanza la física un pequeño paso de tiempo h (segundos)
  // 1) Mueve el aro a velocidad constante y rebota en los límites (ida y vuelta)
  s.aro.x += s.aro.dir * ARO_VEL * h;
  if (s.aro.x > ARO_MAX) { s.aro.x = ARO_MAX; s.aro.dir = -1; }
  else if (s.aro.x < ARO_MIN) { s.aro.x = ARO_MIN; s.aro.dir = 1; }
  const vAro = s.aro.dir * ARO_VEL;                                 // Velocidad actual del aro

  // 2) Mueve cada pelota
  for (const b of s.bolas) {
    b.py = b.y;                                                     // Guarda la altura anterior (para saber si cruzó el aro)
    b.vy += GRAVEDAD * h;                                           // La gravedad acelera hacia abajo
    b.x += b.vx * h;                                                // Movimiento parabólico: x constante...
    b.y += b.vy * h;                                                // ...y y con gravedad
    b.rot += (b.vx * h) / RADIO;                                    // Giro visual
    b.t += h;

    if (b.encestada) { b.vx *= Math.pow(0.05, h); continue; }       // Ya encestó: cae por la red sin chocar

    // 3) Choque con los dos bordes del aro (son círculos pequeños)
    for (const lado of [-1, 1]) {
      const rx = s.aro.x + lado * ARO_ANCHO / 2;                    // Posición del borde
      const dx = b.x - rx, dy = b.y - ARO_Y;
      const dist = Math.hypot(dx, dy);
      const minimo = RADIO + ARO_R;
      if (dist < minimo && dist > 0.0001) {                         // La pelota toca el borde
        const nx = dx / dist, ny = dy / dist;                       // Dirección del choque (de borde a pelota)
        b.x = rx + nx * minimo;                                     // La saca del borde para que no se incruste
        b.y = ARO_Y + ny * minimo;
        const rvx = b.vx - vAro, rvy = b.vy;                        // Velocidad respecto al aro (el aro también se mueve)
        const vn = rvx * nx + rvy * ny;                             // Qué tanto se acerca al borde
        if (vn < 0) {                                               // Solo rebota si se estaba acercando
          const j = -(1 + REBOTE) * vn;
          b.vx += j * nx;
          b.vy += j * ny;
        }
      }
    }

    // 4) ¿Encestó? Cruza la línea del aro hacia abajo, dentro de la boca
    if (b.py < ARO_Y && b.y >= ARO_Y && b.vy > 0 && Math.abs(b.x - s.aro.x) < ARO_ANCHO / 2) {
      b.encestada = true;
      s.puntos++;
      s.destellos.push({ x: s.aro.x, y: ARO_Y - 14, t: 0 });
      if (s.puntos >= META) {                                       // ¡Ganó!
        s.completada = true;
        s.bolas = [];
        s.arrastre = null;
        s.lista = false;                                            // Ya no hay pelota de reposo
        return;
      }
    }
  }

  // 5) Quita las pelotas que fallaron (salen del cuadro) o que ya cayeron por la red
  s.bolas = s.bolas.filter(b =>
    !(b.y > CANCHA.y + CANCHA.h + RADIO ||                          // Cayó por debajo del cuadro
      b.x < CANCHA.x - RADIO || b.x > CANCHA.x + CANCHA.w + RADIO ||// Salió por un lado
      (b.encestada && b.y > ARO_Y + 80) ||                          // Atravesó la red
      b.t > 10));                                                   // Seguridad: no vive más de 10 s
}

// --- Dibujo ---
function dibujarBola(ctx, x, y, rot, alfa, escala) {  // Dibuja una pelota de baloncesto
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(escala, escala);
  ctx.beginPath();
  ctx.arc(0, 0, RADIO, 0, Math.PI * 2);
  ctx.fillStyle = '#ff9d4d';
  ctx.fill();
  ctx.save();
  ctx.clip();                                                       // Las líneas no se salen de la pelota
  ctx.strokeStyle = '#b5561a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-RADIO, 0); ctx.lineTo(RADIO, 0);
  ctx.moveTo(0, -RADIO); ctx.lineTo(0, RADIO);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(-RADIO * 1.55, 0, RADIO * 1.15, -0.8, 0.8); ctx.stroke();
  ctx.beginPath(); ctx.arc(RADIO * 1.55, 0, RADIO * 1.15, Math.PI - 0.8, Math.PI + 0.8); ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, RADIO, 0, Math.PI * 2);
  ctx.strokeStyle = '#b5561a';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function dibujarAro(ctx, x) {                      // Dibuja el aro con su red
  const l = x - ARO_ANCHO / 2, r = x + ARO_ANCHO / 2;
  const w = ARO_ANCHO, inset = 12, bajo = ARO_Y + 46, n = 6;       // Ancho, estrechamiento y largo de la red

  ctx.strokeStyle = 'rgba(110, 110, 140, 0.75)';                    // Red (malla de rombos)
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    ctx.moveTo(l + i * w / n, ARO_Y);
    ctx.lineTo(l + inset + (i + 1) * (w - 2 * inset) / n, bajo);
  }
  for (let i = 1; i <= n; i++) {
    ctx.moveTo(l + i * w / n, ARO_Y);
    ctx.lineTo(l + inset + (i - 1) * (w - 2 * inset) / n, bajo);
  }
  ctx.moveTo(l + inset, bajo); ctx.lineTo(r - inset, bajo);
  ctx.stroke();

  ctx.strokeStyle = '#ff6b35';                                      // Aro
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(l, ARO_Y); ctx.lineTo(r, ARO_Y);
  ctx.stroke();
  ctx.fillStyle = '#d9480f';                                        // Bordes con física (donde rebota la pelota)
  [l, r].forEach(px => { ctx.beginPath(); ctx.arc(px, ARO_Y, ARO_R, 0, Math.PI * 2); ctx.fill(); });
}

function dibujarTrayectoria(ctx, x0, y0, vx, vy) { // Puntitos de la trayectoria prevista (sin contar los rebotes)
  const paso = 1 / 40;
  for (let i = 2; i * paso <= TRAYECTORIA_SEG; i += 2) {
    const t = i * paso;
    const x = x0 + vx * t;
    const y = y0 + vy * t + 0.5 * GRAVEDAD * t * t;
    const f = 1 - (t / TRAYECTORIA_SEG);                            // 1 al inicio, 0 al final
    ctx.fillStyle = `rgba(90, 80, 130, ${0.25 + 0.6 * f})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + 1.8 * f, 0, Math.PI * 2);
    ctx.fill();
  }
}

function dibujarPunteria(ctx, estado) {
  const s = estado.mini3;
  if (!s) return;

  // Fondo pastel (amarillo mantequilla → durazno → verde menta)
  const fondo = ctx.createLinearGradient(0, 0, 800, 450);
  fondo.addColorStop(0, '#fff4c2');
  fondo.addColorStop(0.5, '#ffe3d1');
  fondo.addColorStop(1, '#e1f5d9');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, 800, 450);

  // Cuadro blanco con sombra suave
  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fff';
  rectRedondeado(ctx, CANCHA.x, CANCHA.y, CANCHA.w, CANCHA.h, 14);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Todo lo del juego se recorta al cuadro: lo que sale del cuadro "desaparece"
  ctx.save();
  rectRedondeado(ctx, CANCHA.x, CANCHA.y, CANCHA.w, CANCHA.h, 14);
  ctx.clip();

  // Textos del cuadro
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fuente(16);
  escribir(ctx, 'PUNTERÍA', CANCHA.x + 20, CANCHA.y + 36, 'titulo');
  ctx.font = fuente(10);
  escribir(ctx, 'Mantén la pelota, desliza hacia abajo y suelta', CANCHA.x + 20, CANCHA.y + 58, 'oscuro');

  // Marca donde se agarra la pelota
  ctx.fillStyle = 'rgba(255, 157, 77, 0.14)';
  ctx.beginPath();
  ctx.arc(ORIGEN.x, ORIGEN.y, RADIO + 8, 0, Math.PI * 2);
  ctx.fill();

  // Pelotas en el aire
  s.bolas.forEach(b => {
    const alfa = b.encestada ? Math.max(0, Math.min(1, 1 - (b.y - (ARO_Y + 35)) / 45)) : 1;
    dibujarBola(ctx, b.x, b.y, b.rot, alfa, 1);
  });

  // Pelota lista / pelota que estás jalando
  if (s.arrastre) {
    const a = s.arrastre;
    const bx = ORIGEN.x + a.dx, by = ORIGEN.y + a.dy;
    if (MOSTRAR_TRAYECTORIA && a.len >= ARRASTRE_MIN)
      dibujarTrayectoria(ctx, ORIGEN.x, ORIGEN.y, -a.dx * K_LANZAMIENTO, -a.dy * K_LANZAMIENTO);
    ctx.strokeStyle = 'rgba(181, 86, 26, 0.35)';                    // Liga que se estira
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ORIGEN.x, ORIGEN.y);
    ctx.lineTo(bx, by);
    ctx.stroke();
    dibujarBola(ctx, bx, by, 0, 1, 1);
  } else if (s.lista) {
    dibujarBola(ctx, ORIGEN.x, ORIGEN.y, 0, 1, 1);
  } else if (!s.completada) {                                       // Aparece la siguiente pelota creciendo
    dibujarBola(ctx, ORIGEN.x, ORIGEN.y, 0, 1, Math.max(0.05, 1 - s.espera / ESPERA_BOLA));
  }

  // Aro y red (encima de las pelotas para que la pelota se vea "dentro" de la red)
  dibujarAro(ctx, s.aro.x);

  // Textos "+1" al encestar
  s.destellos.forEach(d => {
    ctx.globalAlpha = Math.max(0, 1 - d.t / 0.9);
    ctx.font = fuente(16);
    ctx.textAlign = 'center';
    escribir(ctx, '¡+1!', d.x, d.y - d.t * 40, 'titulo');
  });
  ctx.globalAlpha = 1;

  // Mensaje de victoria
  if (s.completada) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(CANCHA.x, CANCHA.y, CANCHA.w, CANCHA.h);
    ctx.textAlign = 'center';
    dibujarLlave(ctx, CANCHA.x + CANCHA.w / 2, 150, 84, COLOR_LLAVE.mini3);  // La llave ganada
    ctx.font = fuente(24);
    escribir(ctx, '¡Ganaste!', CANCHA.x + CANCHA.w / 2, 225, 'titulo');
    ctx.font = fuente(12);
    escribir(ctx, `¡Llave conseguida! (${contarLlaves(estado)}/3)`, CANCHA.x + CANCHA.w / 2, 260, 'oscuro');

  }
  ctx.restore();                                                    // Quita el recorte

  // Contador (a la derecha)
  ctx.textAlign = 'center';
  ctx.font = fuente(10);
  escribir(ctx, 'ENCESTADAS', 735, 190, 'oscuro');
  ctx.font = fuente(16);
  escribir(ctx, `${s.puntos}/${META}`, 735, 222, 'titulo');
  for (let i = 0; i < META; i++) {                                  // Una pelotita por cada canasta
    const px = 735 + (i - (META - 1) / 2) * 20;
    ctx.beginPath();
    ctx.arc(px, 246, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < s.puntos ? '#ff9d4d' : 'rgba(165, 139, 120, 0.25)';
    ctx.fill();
  }

  // Personaje (a la izquierda)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(65, 370, 48, 0, Math.PI * 2);
  ctx.fill();
  const img = imgsPersonaje[s.completada ? Math.floor(s.t / 0.2) % 4 : 0];
  if (img.complete && img.naturalWidth > 0) {
    const k = Math.min(100 / img.naturalWidth, 165 / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    ctx.drawImage(img, 65 - w / 2, 430 - h, w, h);
  }
}

// ---------------------------------------------------------------------
//  LISTA DE MINIJUEGOS
// ---------------------------------------------------------------------
const minijuegos = {
  mini1: {
    actualizar(estado, dt) {
      if (!estado.mini1) estado.mini1 = crearSopa();                // Crea la sopa la primera vez que entras
      if (estado.mini1.completada) {
        darLlave(estado, 'mini1');                                  // ¡Llave conseguida!
        estado.mini1.t += dt;                                       // Anima al personaje al ganar
      }
    },

    puntero(estado, tipo, p) {                                      // Recibe mouse y dedo: 'down' | 'move' | 'up' | 'cancel'
      const s = estado.mini1;
      if (!s) return;

      if (s.completada) return;                                     // Ya ganó: no se juega más

      if (tipo === 'down') {                                        // Empieza a seleccionar (solo dentro de la sopa)
        const celda = celdaEn(p, false);
        if (celda) s.sel = { r0: celda.r, c0: celda.c, r1: celda.r, c1: celda.c };
      } else if (tipo === 'move' && s.sel) {                        // Arrastra: la línea sigue al dedo/mouse
        ajustarFin(s.sel, celdaEn(p, true));
      } else if (tipo === 'up' && s.sel) {                          // Suelta: comprueba si es una palabra
        comprobarSeleccion(s);
        s.sel = null;
      } else if (tipo === 'cancel') {
        s.sel = null;
      }
    },

    dibujar: dibujarSopa,
  },

  mini2: {
    actualizar(estado, dt) {
      if (!estado.mini2) estado.mini2 = crearPuzzle();              // Crea el rompecabezas la primera vez
      const s = estado.mini2;
      const arrastrada = s.arrastre ? s.arrastre.pieza : null;
      s.piezas.forEach(q => {                                       // Desliza suavemente las piezas hacia su destino
        if (q === arrastrada || !q.objetivo) return;
        const k = Math.min(1, dt * 14);
        q.x += (q.objetivo.x - q.x) * k;
        q.y += (q.objetivo.y - q.y) * k;
        if (Math.abs(q.objetivo.x - q.x) < 0.3 && Math.abs(q.objetivo.y - q.y) < 0.3) {
          q.x = q.objetivo.x; q.y = q.objetivo.y; q.objetivo = null;
        }
      });
      if (s.completada) {
        darLlave(estado, 'mini2');                                  // ¡Llave conseguida!
        s.t += dt;                                                  // Anima al personaje al ganar
      }
    },

    puntero(estado, tipo, p) {                                      // Mouse o dedo: 'down' | 'move' | 'up' | 'cancel'
      const s = estado.mini2;
      if (!s) return;

      if (s.completada) return;                                     // Ya terminó: no se juega más

      if (tipo === 'down') {                                        // Agarra la ficha que quede bajo el dedo
        for (let i = s.piezas.length - 1; i >= 0; i--) {
          const q = s.piezas[i];
          if (q.colocada) continue;                                 // Las ya colocadas no se mueven
          if (p.x >= q.x - 3 && p.x <= q.x + PW + 3 && p.y >= q.y - 3 && p.y <= q.y + PH + 3) {  // Cuerpo de la pieza + 3px de margen
            s.piezas.splice(i, 1);                                  // La pasa al final de la lista (queda al frente)
            s.piezas.push(q);
            q.objetivo = null;                                      // Cancela cualquier deslizamiento
            s.arrastre = { pieza: q, dx: p.x - q.x, dy: p.y - q.y };// Recuerda dónde la tomaste
            break;
          }
        }
      } else if (tipo === 'move' && s.arrastre) {                   // La ficha sigue al dedo
        const a = s.arrastre;
        a.pieza.x = Math.max(0, Math.min(800 - PW, p.x - a.dx));
        a.pieza.y = Math.max(0, Math.min(450 - PH, p.y - a.dy));
      } else if (tipo === 'up' && s.arrastre) {
        soltarPieza(s, false);
      } else if (tipo === 'cancel' && s.arrastre) {
        soltarPieza(s, true);
      }
    },

    dibujar: dibujarRompecabezas,
  },

  mini3: {
    actualizar(estado, dt) {
      if (!estado.mini3) estado.mini3 = crearPunteria();            // Crea la partida la primera vez
      const s = estado.mini3;

      if (s.completada) {                                           // Ganó: solo se anima el personaje
        darLlave(estado, 'mini3');                                  // ¡Llave conseguida!
        s.t += dt;
        return;
      }

      dt = Math.min(dt, 0.05);                                      // Evita saltos enormes si la pestaña se pausó
      const pasos = Math.max(1, Math.ceil(dt / (1 / 120)));         // Divide el frame en pasos pequeños (física más precisa)
      for (let i = 0; i < pasos && !s.completada; i++) pasoPunteria(s, dt / pasos);

      if (!s.lista) {                                               // Cuenta atrás para la siguiente pelota
        s.espera -= dt;
        if (s.espera <= 0) s.lista = true;
      }
      s.destellos = s.destellos.filter(d => (d.t += dt) < 0.9);     // Los "+1" duran 0.9 s
    },

    puntero(estado, tipo, p) {                                      // Mouse o dedo: 'down' | 'move' | 'up' | 'cancel'
      const s = estado.mini3;
      if (!s) return;

      if (s.completada) return;                                     // Ya ganó: no se juega más

      if (tipo === 'down') {                                        // Agarra la pelota si la tocas
        if (s.lista && Math.hypot(p.x - ORIGEN.x, p.y - ORIGEN.y) <= RADIO + 20)
          s.arrastre = limitarArrastre(p);
      } else if (tipo === 'move' && s.arrastre) {                   // Jala la pelota
        s.arrastre = limitarArrastre(p);
      } else if (tipo === 'up' && s.arrastre) {                     // Suelta: lanza en dirección contraria al jalón
        const a = s.arrastre;
        s.arrastre = null;
        if (a.len >= ARRASTRE_MIN) {
          s.bolas.push({
            x: ORIGEN.x, y: ORIGEN.y,                               // Sale desde su posición de reposo (como una resortera)
            vx: -a.dx * K_LANZAMIENTO,                              // Dirección y potencia = jalón al revés
            vy: -a.dy * K_LANZAMIENTO,
            py: ORIGEN.y, rot: 0, t: 0, encestada: false,
          });
          s.lista = false;                                          // Hay que esperar la siguiente (son infinitas)
          s.espera = ESPERA_BOLA;
        }
      } else if (tipo === 'cancel') {
        s.arrastre = null;
      }
    },

    dibujar: dibujarPunteria,
  },
};

// ---------------------------------------------------------------------
//  FUNCIONES QUE USAN juego.js Y render.js
// ---------------------------------------------------------------------
function envolverTexto(ctx, texto, maxAncho) {     // Parte un texto en líneas que quepan en el ancho dado
  const lineas = [];
  texto.split('\n').forEach(parrafo => {                            // "\n" = salto de línea manual
    let linea = '';
    parrafo.split(' ').forEach(palabra => {
      const prueba = linea ? linea + ' ' + palabra : palabra;
      if (ctx.measureText(prueba).width > maxAncho && linea) { lineas.push(linea); linea = palabra; }
      else linea = prueba;
    });
    lineas.push(linea);
  });
  return lineas;
}

function dibujarCartel(ctx, estado) {              // Cartel informativo con botón OK (aparece al completar el minijuego)
  botonOk = null;
  const id = estado.minijuegoActual;
  const s = estado[id];
  if (!s || !s.completada || s.t < RETRASO_CARTEL) return;          // Aún no toca mostrarlo

  const c = CARTELES[id];
  const color = COLOR_LLAVE[id];
  const prog = Math.min(1, (s.t - RETRASO_CARTEL) / 0.25);          // 0 → 1 durante la animación de entrada
  const suave = 1 - Math.pow(1 - prog, 3);                          // Entra frenando suavemente

  ctx.save();
  ctx.globalAlpha = prog;                                           // El fondo aparece poco a poco
  if (imgFondo.complete && imgFondo.naturalWidth > 0) {
    ctx.drawImage(imgFondo, 0, 0, 800, 450);                        // Fondo de madera (tapa el minijuego)
  } else {
    ctx.fillStyle = '#5a3200';                                      // Respaldo si la imagen no carga
    ctx.fillRect(0, 0, 800, 450);
  }
  ctx.restore();

  ctx.font = fuente(12);
  const lineas = envolverTexto(ctx, c.texto, ANCHO_CARTEL - 64);
  const alto = 132 + lineas.length * 22 + 14 + 46 + 26;            // El cartel crece según el texto
  const x = (800 - ANCHO_CARTEL) / 2;
  const y = Math.max(10, (450 - alto) / 2);
  const mx = 400, my = y + alto / 2;

  // Zona del botón OK (posición final, la usa el clic/toque)
  botonOk = { x: 400 - 70, y: y + alto - 26 - 46, w: 140, h: 46 };

  ctx.save();
  ctx.globalAlpha = prog;
  ctx.translate(mx, my);                                            // Crece desde el centro
  ctx.scale(0.85 + 0.15 * suave, 0.85 + 0.15 * suave);
  ctx.translate(-mx, -my);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';                           // Tarjeta blanca con sombra y borde del color de la llave
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#874f00';
  rectRedondeado(ctx, x, y, ANCHO_CARTEL, alto, 18);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();

  dibujarLlave(ctx, 400, y + 54, 60, color);                        // Llave ganada

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fuente(14);
  escribir(ctx, c.titulo, 400, y + 112, 'titulo');                  // Título

  ctx.font = fuente(12);
  lineas.forEach((l, i) => escribir(ctx, l, 400, y + 148 + i * 22, 'suave')); // Texto

  const b = botonOk;                                                // Botón OK
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';                            // Sombra "3D" del botón
  rectRedondeado(ctx, b.x, b.y + 4, b.w, b.h, 14);
  ctx.fill();
  ctx.fillStyle = TEXTO.oscuro;                                     // Botón morado (como el botón de inicio)
  rectRedondeado(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  if (hoverOk) {                                                    // Se ilumina al pasar el mouse
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    rectRedondeado(ctx, b.x, b.y, b.w, b.h, 14);
    ctx.fill();
  }
  ctx.font = fuente(16);
  ctx.textBaseline = 'middle';
  escribir(ctx, c.boton, 400, b.y + b.h / 2 + 1, 'titulo');
  ctx.restore();
}

export function actualizarMini(estado, dt, teclas) {
  estadoRef = estado;                                               // Guarda el estado para los eventos del mouse/dedo
  const pulsa = !!teclas.accion && !accionPrev;                     // true solo en el instante en que se pulsa A / Espacio
  accionPrev = !!teclas.accion;

  if (teclas.salir) {                                               // Esc o botón ✕ táctil
    salirAlMapa(estado);
    teclas.salir = false;
    return;
  }
  const s = estado[estado.minijuegoActual];
  if (pulsa && botonOk && s && s.completada && s.t >= RETRASO_CARTEL) {  // Con el cartel abierto, A / Espacio = OK
    salirAlMapa(estado);
    return;
  }
  minijuegos[estado.minijuegoActual].actualizar(estado, dt, teclas);
}

export function dibujarMini(ctx, estado) {
  ctx.save();                                                       // Guarda la configuración del pincel
  minijuegos[estado.minijuegoActual].dibujar(ctx, estado);          // Dibuja el minijuego activo
  dibujarBotonX(ctx);                                               // Botón ✕
  dibujarCartel(ctx, estado);                                       // Cartel con botón OK (solo si ya completaste el minijuego)
  ctx.restore();                                                    // Restaura el pincel para el resto del juego
}

// ---------------------------------------------------------------------
//  ENTRADA: MOUSE Y DEDO (Pointer Events, sirven para ambos)
// ---------------------------------------------------------------------
function enviarPuntero(tipo, e) {                                   // Pasa el evento al minijuego activo
  if (!estadoRef || estadoRef.modo !== 'minijuego') return;
  const m = minijuegos[estadoRef.minijuegoActual];
  if (m && m.puntero) m.puntero(estadoRef, tipo, aCoordenadas(e));
}

const lienzo = document.getElementById('lienzo');
if (lienzo) {
  lienzo.style.touchAction = 'none';                                // Al deslizar el dedo NO se hace scroll ni zoom
  lienzo.addEventListener('contextmenu', e => e.preventDefault());  // Evita el menú al mantener pulsado
}

document.addEventListener('pointerdown', e => {
  const canvas = document.getElementById('lienzo');
  if (!canvas || e.target !== canvas) return;                       // Solo toques sobre el canvas
  if (!estadoRef || estadoRef.modo !== 'minijuego') return;         // Solo dentro de un minijuego

  const p = aCoordenadas(e);
  if (botonOk) {                                                    // Con el cartel abierto solo cuenta el botón OK
    if (dentro(p, botonOk)) salirAlMapa(estadoRef);
    return;
  }
  if (dentro(p, BOTON_X)) { salirAlMapa(estadoRef); return; }       // Botón ✕

  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}       // Sigue el dedo aunque se salga del canvas
  enviarPuntero('down', e);
});
document.addEventListener('pointermove', e => {
  if (botonOk && estadoRef && estadoRef.modo === 'minijuego') hoverOk = dentro(aCoordenadas(e), botonOk);  // Brillo al pasar el mouse
  enviarPuntero('move', e);
});
document.addEventListener('pointerup',     e => enviarPuntero('up', e));
document.addEventListener('pointercancel', e => enviarPuntero('cancel', e));