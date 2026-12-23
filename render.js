
const ctx = document.getElementById('lienzo').getContext('2d');

export function dibujar(estado) {
  ctx.clearRect(0, 0, 800, 450);

  const j = estado.jugador;
  ctx.fillStyle = 'dodgerblue';
  ctx.fillRect(j.x, j.y, j.w, j.h);
}