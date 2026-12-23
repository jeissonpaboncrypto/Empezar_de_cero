export const estado = {
  jugador: { x: 100, y: 200, w: 40, h: 40 },
};

export function actualizar(dt, teclas) {
  const j = estado.jugador;
  const velocidad = 250;

  if (teclas.izquierda) j.x -= velocidad * dt;
  if (teclas.derecha)   j.x += velocidad * dt;
  if (teclas.arriba)    j.y -= velocidad * dt;
  if (teclas.abajo)     j.y += velocidad * dt;
}