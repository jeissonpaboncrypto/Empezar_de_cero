export const teclas = {};

addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft')  teclas.izquierda = true;
  if (e.code === 'ArrowRight') teclas.derecha = true;
  if (e.code === 'ArrowUp')    teclas.arriba = true;
  if (e.code === 'ArrowDown')  teclas.abajo = true;
});

addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft')  teclas.izquierda = false;
  if (e.code === 'ArrowRight') teclas.derecha = false;
  if (e.code === 'ArrowUp')    teclas.arriba = false;
  if (e.code === 'ArrowDown')  teclas.abajo = false;
});