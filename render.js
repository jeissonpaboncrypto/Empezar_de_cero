const ctx = document.getElementById('lienzo').getContext('2d');

function cuadro(o, color) {
  ctx.fillStyle = color;
  ctx.fillRect(o.x, o.y, o.w, o.h);
}

export function dibujar(estado) {
  ctx.clearRect(0, 0, 800, 450);

  cuadro(estado.jugador, 'dodgerblue');
  estado.enemigos.forEach(e => cuadro(e, 'crimson'));
  estado.monedas.forEach(m => cuadro(m, 'gold'));

  document.getElementById('puntos').textContent = estado.puntos;
}