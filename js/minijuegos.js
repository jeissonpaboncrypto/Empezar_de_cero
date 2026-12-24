// =====================================================================
//  minijuegos.js  ·  Lógica y dibujo de los minijuegos
//  Cada minijuego tiene: actualizar(), dibujar() y (opcional) puntero()
// =====================================================================

// ---------------------------------------------------------------------
//  UTILIDADES COMUNES
// ---------------------------------------------------------------------
const BOTON_X = { x: 750, y: 10, w: 40, h: 40 };   // Botón ✕ (esquina superior derecha, coords del canvas 800x450)

let estadoRef = null;                              // Referencia al estado del juego (la guarda actualizarMini cada frame)

function salirAlMapa(estado) {                     // Cierra el minijuego y vuelve al mapa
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

function titulo(ctx, texto) {                      // Título sencillo para los minijuegos de relleno
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(texto, 20, 35);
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
const N = 20;                                      // La sopa es de 20 x 20
const CELDA = 20;                                  // Tamaño de cada celda en píxeles del canvas
const PANEL = { x: 16, y: 16, w: 416, h: 416 };    // Cuadro blanco (con 16px de margen al borde del canvas)
const GX = 24;                                     // Donde empieza la primera celda (X) = panel + 8px de relleno
const GY = 24;                                     // Donde empieza la primera celda (Y)

// Palabras a encontrar: en MAYÚSCULAS, sin tildes y de máximo 20 letras
const PALABRAS = ['AMOR', 'CONFIANZA', 'CONEXION', 'FELICIDAD', 'PAZ',
                  'COMUNICACION', 'SINCERIDAD', 'PASION', 'DESEO', 'TERNURA'];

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

  // Selección en curso (azul violeta)
  if (s.sel) capsula(ctx, s.sel.r0, s.sel.c0, s.sel.r1, s.sel.c1, '#7c83fd', 0.4);

  // Letras
  ctx.fillStyle = '#3d3556';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      ctx.fillText(s.grid[r][c], cx(c), cy(r) + 1);

  // Título y contador (a la derecha de la sopa)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#5b4b8a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('SOPA DE LETRAS', 456, 44);

  const halladas = s.palabras.filter(p => p.encontrada).length;
  ctx.fillStyle = '#7a6f9b';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Encontradas: ${halladas} / ${s.palabras.length}`, 456, 68);

  // Lista de palabras: la encontrada se subraya con su color
  ctx.font = 'bold 17px sans-serif';
  s.palabras.forEach((p, i) => {
    const y = 108 + i * 30;
    ctx.fillStyle = p.encontrada ? '#9a96b3' : '#3d3556';
    ctx.fillText(p.texto, 460, y);
    if (p.encontrada) {
      const w = ctx.measureText(p.texto).width;
      ctx.fillStyle = p.color;
      ctx.fillRect(460, y + 6, w, 4);                               // Subrayado de color
    }
  });

  // Ayuda
  ctx.fillStyle = '#7a6f9b';
  ctx.font = '13px sans-serif';
  ctx.fillText('Mantén y desliza sobre las letras', 456, 436);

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
    ctx.fillStyle = '#5b4b8a';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('¡Completado!', PANEL.x + PANEL.w / 2, 215);
    ctx.font = '16px sans-serif';
    ctx.fillText('Toca para jugar de nuevo', PANEL.x + PANEL.w / 2, 250);
  }
}

// ---------------------------------------------------------------------
//  LISTA DE MINIJUEGOS
// ---------------------------------------------------------------------
const minijuegos = {
  mini1: {
    actualizar(estado, dt) {
      if (!estado.mini1) estado.mini1 = crearSopa();                // Crea la sopa la primera vez que entras
      if (estado.mini1.completada) estado.mini1.t += dt;            // Anima al personaje al ganar
    },

    puntero(estado, tipo, p) {                                      // Recibe mouse y dedo: 'down' | 'move' | 'up' | 'cancel'
      const s = estado.mini1;
      if (!s) return;

      if (s.completada) {                                           // Ya ganó: un toque reinicia
        if (tipo === 'down') estado.mini1 = crearSopa();
        return;
      }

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

  mini2: {                                                          // Relleno: pendiente de hacer
    actualizar() {},
    dibujar(ctx) {
      ctx.fillStyle = '#e76f51';
      ctx.fillRect(0, 0, 800, 450);
      titulo(ctx, 'Minijuego 2');
    },
  },

  mini3: {                                                          // Relleno: pendiente de hacer
    actualizar() {},
    dibujar(ctx) {
      ctx.fillStyle = '#6a4c93';
      ctx.fillRect(0, 0, 800, 450);
      titulo(ctx, 'Minijuego 3');
    },
  },
};

// ---------------------------------------------------------------------
//  FUNCIONES QUE USAN juego.js Y render.js
// ---------------------------------------------------------------------
export function actualizarMini(estado, dt, teclas) {
  estadoRef = estado;                                               // Guarda el estado para los eventos del mouse/dedo
  if (teclas.salir) {                                               // Esc o botón ✕ táctil
    salirAlMapa(estado);
    teclas.salir = false;
    return;
  }
  minijuegos[estado.minijuegoActual].actualizar(estado, dt, teclas);
}

export function dibujarMini(ctx, estado) {
  ctx.save();                                                       // Guarda la configuración del pincel
  minijuegos[estado.minijuegoActual].dibujar(ctx, estado);          // Dibuja el minijuego activo
  dibujarBotonX(ctx);                                               // Botón ✕ encima de todo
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

  if (dentro(aCoordenadas(e), BOTON_X)) { salirAlMapa(estadoRef); return; }  // Botón ✕

  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}       // Sigue el dedo aunque se salga del canvas
  enviarPuntero('down', e);
});
document.addEventListener('pointermove',   e => enviarPuntero('move', e));
document.addEventListener('pointerup',     e => enviarPuntero('up', e));
document.addEventListener('pointercancel', e => enviarPuntero('cancel', e));