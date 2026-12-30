// =====================================================================
//  sprites.js  ·  Imágenes y dibujos compartidos
//  (personaje, llave, cofre, arma, jefes). Lo usan render.js,
//  minijuegos.js y jefes.js.
// =====================================================================

// ---------------------------------------------------------------------
//  RUTAS DE IMÁGENES  (contadas desde index.html)
//  Pon aquí la ruta de cada imagen que tengas. Con null se usa un dibujo
//  hecho por código, así el juego funciona aunque aún no tengas el arte.
// ---------------------------------------------------------------------
const RUTAS = {
  jefe1: 'img/dinosaurio.png',            // Imagen del primer jefe
  jefe2: 'img/dragon.png',            // Imagen del segundo jefe
  cofre: null,                       // Ejemplo: 'img/cofre.png' (cofre cerrado)
  cofreAbierto: null,                // Ejemplo: 'img/cofre_abierto.png'
  llave: null,                       // Ejemplo: 'img/llave.png' (se usa igual para las 3 llaves)
  arma: null,                        // Ejemplo: 'img/arma.png' (apuntando hacia la derecha)
  fondoJefes: 'img/fondojefes.png' ,                  // Ejemplo: 'img/fondo_jefes.jpg' (800x450)
};

export function cargarImagen(ruta) {               // Crea una imagen; si la ruta es null, queda vacía
  const img = new Image();
  if (ruta) img.src = ruta;
  return img;
}

export function lista(img) {                       // true si la imagen cargó bien
  return img.complete && img.naturalWidth > 0;
}

export const IMG = {};                             // Todas las imágenes opcionales, por nombre
for (const nombre in RUTAS) IMG[nombre] = cargarImagen(RUTAS[nombre]);

// ---------------------------------------------------------------------
//  PERSONAJE
// ---------------------------------------------------------------------
const CARPETA = 'img/personaje/';                   // Carpeta de las imágenes del personaje
const DIRS = ['arriba_', 'abajo_', 'izquierda_', 'derecha_']; // Prefijos de los archivos
const sprites = {};
DIRS.forEach(d => {
  sprites[d] = [1, 2, 3, 4].map(n => cargarImagen(`${CARPETA}${d}${n}.png`)); // Ej: img/personaje/derecha_1.png
});

// Dibuja al personaje: direccion = 'derecha_' etc., frame = 0 a 3
export function dibujarJugador(ctx, x, y, w, h, direccion, frame) {
  const img = sprites[direccion][frame];
  if (lista(img)) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    ctx.fillStyle = 'dodgerblue';                  // Cuadro azul de respaldo si la imagen falla
    ctx.fillRect(x, y, w, h);
  }
}

// ---------------------------------------------------------------------
//  TEXTO DEL JUEGO  (fuente y colores de TODOS los textos dibujados en el canvas)
//  Para cambiar la letra o el color de todo el juego, edita solo este bloque.
//  (Los textos HTML —título y botón de inicio— se cambian en css/estilos.css.)
// ---------------------------------------------------------------------
export const TEXTO = {
  fuente: '"Press Start 2P", monospace',  // la misma letra del título
  color: '#ffd000',                        // amarillo del título
  sombra: '#4e06a0',                       // sombra morada del título
  oscuro: '#4e06a0',                       // texto pequeño sobre fondo claro
  suave: '#ffffff',                        // texto apagado
};

export const fuente = px => `${px}px ${TEXTO.fuente}`;   // Ej: ctx.font = fuente(16)

if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
  document.fonts.load(fuente(16)).catch(() => {});       // Asegura que la fuente esté lista para el canvas
}

// Escribe un texto con el estilo del juego.
//   tipo 'titulo' → letras amarillas con sombra morada (como el título)
//   tipo 'oscuro' → letras moradas, sin sombra (para fondos claros)
//   tipo 'suave'  → letras moradas apagadas
export function escribir(ctx, texto, x, y, tipo = 'titulo') {
  ctx.save();
  if (tipo === 'titulo') {
    const px = parseInt(ctx.font, 10) || 16;
    ctx.fillStyle = TEXTO.color;
    ctx.shadowColor = TEXTO.sombra;
    ctx.shadowBlur = 0;                                  // Sombra dura, igual que text-shadow del título
    ctx.shadowOffsetX = ctx.shadowOffsetY = Math.max(2, Math.round(px / 8));
  } else {
    ctx.fillStyle = tipo === 'suave' ? TEXTO.suave : TEXTO.oscuro;
  }
  ctx.fillText(texto, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------------
//  UTILIDADES DE DIBUJO
// ---------------------------------------------------------------------
export function rectRedondeado(ctx, x, y, w, h, r) { // Traza un rectángulo con esquinas redondeadas
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

// ---------------------------------------------------------------------
//  LLAVES (una por minijuego, cada una de su color)
// ---------------------------------------------------------------------
export const COLOR_LLAVE = { mini1: '#ff6b81', mini2: '#4dabf7', mini3: '#ffa94d' };

// Dibuja una llave centrada en (x, y); "tam" es su largo total en píxeles
export function dibujarLlave(ctx, x, y, tam, color) {
  if (lista(IMG.llave)) {                          // Si tienes imagen de llave, se usa
    const k = tam / IMG.llave.naturalWidth;
    ctx.drawImage(IMG.llave, x - tam / 2, y - IMG.llave.naturalHeight * k / 2, tam, IMG.llave.naturalHeight * k);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tam / 44, tam / 44);                   // El dibujo está diseñado en 44 de ancho
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-14, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // Anillo
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath(); ctx.arc(-14, 0, 3.6, 0, Math.PI * 2); ctx.fill();               // Agujero del anillo
  ctx.fillStyle = color;
  ctx.fillRect(-6, -2.6, 28, 5.2); ctx.strokeRect(-6, -2.6, 28, 5.2);              // Caña
  ctx.fillRect(14, 2.6, 4.5, 8);   ctx.strokeRect(14, 2.6, 4.5, 8);                // Diente largo
  ctx.fillRect(20.5, 2.6, 4.5, 5); ctx.strokeRect(20.5, 2.6, 4.5, 5);              // Diente corto
  ctx.restore();
}

// ---------------------------------------------------------------------
//  COFRE
// ---------------------------------------------------------------------
// (x, y) = esquina superior izquierda; w y h = tamaño
export function dibujarCofre(ctx, x, y, w, h, abierto) {
  const img = abierto ? IMG.cofreAbierto : IMG.cofre;
  if (lista(img)) { ctx.drawImage(img, x, y, w, h); return; }

  const baseY = y + h * 0.42, baseH = h * 0.58;    // Cuerpo del cofre (la parte de abajo)
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5b3213';

  if (abierto) {                                   // Resplandor dorado saliendo del cofre
    const g = ctx.createRadialGradient(x + w / 2, baseY, 2, x + w / 2, baseY, w * 0.7);
    g.addColorStop(0, 'rgba(255, 240, 150, 0.9)');
    g.addColorStop(1, 'rgba(255, 240, 150, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + w / 2, baseY, w * 0.7, 0, Math.PI * 2);   // Círculo: sin bordes duros
    ctx.fill();
    // Tapa levantada hacia atrás
    ctx.fillStyle = '#b8702d';
    ctx.beginPath();
    ctx.moveTo(x + 4, baseY - 2); ctx.lineTo(x + w - 4, baseY - 2);
    ctx.lineTo(x + w - 10, y - h * 0.1); ctx.lineTo(x + 10, y - h * 0.1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = '#9c5a24';                       // Cuerpo
  rectRedondeado(ctx, x, baseY, w, baseH, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e0b04a';                       // Bandas doradas
  ctx.fillRect(x + w * 0.12, baseY, w * 0.08, baseH);
  ctx.fillRect(x + w * 0.80, baseY, w * 0.08, baseH);

  if (abierto) {                                   // Interior oscuro con brillo
    ctx.fillStyle = '#2a1707';
    ctx.fillRect(x + 4, baseY, w - 8, h * 0.1);
    ctx.fillStyle = 'rgba(255, 230, 120, 0.9)';
    ctx.fillRect(x + 8, baseY + h * 0.02, w - 16, h * 0.04);
  } else {                                         // Tapa cerrada + cerradura
    ctx.fillStyle = '#b8702d';
    rectRedondeado(ctx, x, y, w, h * 0.46, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0b04a';
    ctx.fillRect(x + w * 0.12, y, w * 0.08, h * 0.46);
    ctx.fillRect(x + w * 0.80, y, w * 0.08, h * 0.46);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(x + w / 2 - 5, baseY - 5, 10, 13); ctx.strokeRect(x + w / 2 - 5, baseY - 5, 10, 13);
  }
}

// ---------------------------------------------------------------------
//  ARMA (apunta hacia la derecha), centrada en (x, y); "tam" = largo
// ---------------------------------------------------------------------
export function dibujarArma(ctx, x, y, tam) {
  if (lista(IMG.arma)) {
    const k = tam / IMG.arma.naturalWidth;
    const h = IMG.arma.naturalHeight * k;
    ctx.drawImage(IMG.arma, x - tam / 2, y - h / 2, tam, h);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tam / 40, tam / 40);                   // Diseñada en 40 de ancho
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#2f3a45';
  ctx.fillStyle = '#4b5563';                       // Empuñadura
  ctx.beginPath(); ctx.moveTo(-14, 3); ctx.lineTo(-5, 3); ctx.lineTo(-8, 15); ctx.lineTo(-16, 15); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7b8794';                       // Cuerpo y cañón
  rectRedondeado(ctx, -20, -7, 34, 11, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd43b';                       // Franja dorada
  ctx.fillRect(-14, -4.5, 16, 3);
  ctx.fillStyle = '#7ee7ff';                       // Punta que brilla
  ctx.beginPath(); ctx.arc(15, -1.5, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

