import { dibujarMini } from './minijuegos.js';

const imgPortal = new Image();              // Una sola imagen para los 3 portales
imgPortal.src = 'img/icono.jpg'; 

const ctx = document.getElementById('lienzo').getContext('2d'); // Pincel 2D
ctx.imageSmoothingEnabled = false;         // Evita que se vea borroso si es pixel art (quítalo si tu arte no es pixelado)

const RUTA = 'img/personaje/';             // Carpeta de las imágenes, contada desde index.html
const direcciones = ['arriba_', 'abajo_', 'izquierda_', 'derecha_']; // Nombres usados en los archivos

const sprites = {};                        // Aquí se guardarán las 16 imágenes de movimiento
direcciones.forEach(dir => {               // Para cada dirección...
  sprites[dir] = [];                       // Crea una lista vacía
  for (let n = 1; n <= 4; n++) {           // Del 1 al 4
    const img = new Image();               // Crea una imagen
    img.src = `${RUTA}${dir}${n}.png`;     // Ejemplo: img/personaje/arriba1.png
    sprites[dir].push(img);                // La guarda en la lista
  }
});


function lista(img) {                      // Revisa que la imagen cargó bien
  return img.complete && img.naturalWidth > 0; // true si terminó de cargar y no está rota
}

export function dibujar(estado) {          // Dibuja el juego según el estado
  ctx.clearRect(0, 0, 800, 450);           // Borra el canvas

  if (estado.modo === 'minijuego') {        // En minijuego se dibuja solo eso
    dibujarMini(ctx, estado);
    return;
  }

  estado.portales.forEach(p => {            // Dibuja los 3 portales con la misma imagen
    if (imgPortal.complete && imgPortal.naturalWidth > 0) {
      ctx.drawImage(imgPortal, p.x, p.y, p.w, p.h);
    } else {
      ctx.fillStyle = 'purple';             // Cuadro morado si la imagen falla
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
  });

  const j = estado.jugador;                // Atajo

  const img = sprites[j.direccion][j.frame];

  if (lista(img)) {                        // Si la imagen está cargada
    ctx.drawImage(img, j.x, j.y, j.w, j.h);// Dibújala en la posición y tamaño del jugador
  } else {                                 // Si no (cargando o ruta mal)
    ctx.fillStyle = 'dodgerblue';          // Cuadro azul de respaldo
    ctx.fillRect(j.x, j.y, j.w, j.h);      // Así sabes que algo falla con la ruta
  }
  
   const VER_PAREDES = false;                  // Ponlo en false cuando termines
if (VER_PAREDES) {
  ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';  // Rojo semitransparente
  estado.paredes.forEach(p => ctx.fillRect(p.x, p.y, p.w, p.h));


  }
}