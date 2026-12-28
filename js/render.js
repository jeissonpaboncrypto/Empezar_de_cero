import { dibujarMini } from './minijuegos.js';         // Dibujo de los minijuegos
import { dibujarJefes } from './jefes.js';             // Dibujo del cofre y la pelea
import { dibujarJugador, dibujarLlave, dibujarCofre, dibujarArma, rectRedondeado, COLOR_LLAVE } from './sprites.js';

const imgPortal = new Image();              // Una sola imagen para los 3 portales
imgPortal.src = 'img/icono.jpg';

const ctx = document.getElementById('lienzo').getContext('2d'); // Pincel 2D
ctx.imageSmoothingEnabled = false;         // Evita que se vea borroso si es pixel art (quítalo si tu arte no es pixelado)

const VER_PAREDES = false;                 // Ponlo en true para ver las paredes invisibles mientras ajustas

function dibujarHUD(estado) {              // Llaves y arma en la esquina superior izquierda
  const ids = ['mini1', 'mini2', 'mini3'];
  const ancho = 14 + ids.length * 36 + (estado.arma ? 36 : 0);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  rectRedondeado(ctx, 8, 8, ancho, 36, 10);
  ctx.fill();
  ids.forEach((id, i) => {
    const tiene = estado.llaves[id];
    ctx.globalAlpha = tiene ? 1 : 0.3;     // Las llaves que faltan se ven apagadas
    dibujarLlave(ctx, 32 + i * 36, 26, 26, tiene ? COLOR_LLAVE[id] : '#d0d0d0');
  });
  ctx.globalAlpha = 1;
  if (estado.arma) dibujarArma(ctx, 32 + ids.length * 36, 26, 26);
}

function dibujarAviso(estado) {            // Mensaje temporal en la parte de abajo
  if (!estado.aviso) return;
  const texto = estado.aviso.texto;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const w = ctx.measureText(texto).width + 32;
  ctx.globalAlpha = Math.min(1, estado.aviso.t);   // Se desvanece al final
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  rectRedondeado(ctx, (800 - w) / 2, 380, w, 36, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(texto, 400, 403);
  ctx.globalAlpha = 1;
}

export function dibujar(estado) {          // Dibuja el juego según el estado
  ctx.clearRect(0, 0, 800, 450);           // Borra el canvas

  if (estado.modo === 'minijuego') {       // En minijuego se dibuja solo eso
    dibujarMini(ctx, estado);
    return;
  }
  if (estado.modo === 'jefes') {           // En la pelea (y la escena del cofre) se dibuja solo eso
    dibujarJefes(ctx, estado);
    return;
  }

  estado.portales.forEach(p => {           // Portales: los completados se ven apagados y con su llave encima
    const hecho = estado.llaves[p.id];
    ctx.globalAlpha = hecho ? 0.4 : 1;
    if (imgPortal.complete && imgPortal.naturalWidth > 0) {
      ctx.drawImage(imgPortal, p.x, p.y, p.w, p.h);
    } else {
      ctx.fillStyle = 'purple';            // Cuadro morado si la imagen falla
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
    ctx.globalAlpha = 1;
    if (hecho) dibujarLlave(ctx, p.x + p.w / 2, p.y + p.h / 2, 40, COLOR_LLAVE[p.id]);
  });

  const c = estado.cofre;                  // Cofre
  dibujarCofre(ctx, c.x, c.y, c.w, c.h, c.abierto);

  const j = estado.jugador;                // Personaje
  dibujarJugador(ctx, j.x, j.y, j.w, j.h, j.direccion, j.frame);

  if (VER_PAREDES) {
    ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';
    estado.paredes.forEach(p => ctx.fillRect(p.x, p.y, p.w, p.h));
  }

  dibujarHUD(estado);                      // Llaves y arma
  dibujarAviso(estado);                    // Mensajes
}