export const teclas = {};                      // Guarda qué teclas/botones están activos

// ---------- Teclado (computador) ----------
addEventListener('keydown', e => {             // Al PRESIONAR una tecla
  if (e.code === 'ArrowLeft')  teclas.izquierda = true;  // Flecha izquierda
  if (e.code === 'ArrowRight') teclas.derecha = true;    // Flecha derecha
  if (e.code === 'ArrowUp')    teclas.arriba = true;     // Flecha arriba
  if (e.code === 'ArrowDown')  teclas.abajo = true;      // Flecha abajo
  if (e.code === 'Escape')     teclas.salir = true;      // Esc: salir del minijuego
  if (e.code === 'Space')      teclas.accion = true;     // Espacio: acción
});

addEventListener('keyup', e => {               // Al SOLTAR una tecla
  if (e.code === 'ArrowLeft')  teclas.izquierda = false;
  if (e.code === 'ArrowRight') teclas.derecha = false;
  if (e.code === 'ArrowUp')    teclas.arriba = false;
  if (e.code === 'ArrowDown')  teclas.abajo = false;
  if (e.code === 'Escape')     teclas.salir = false;
  if (e.code === 'Space')      teclas.accion = false;
});

// ---------- Botones táctiles (celular) ----------
document.querySelectorAll('#controles button').forEach(boton => { // Recorre cada botón del panel
  const tecla = boton.dataset.tecla;           // Lee data-tecla: "arriba", "accion", etc.

  const pulsar = e => { e.preventDefault(); teclas[tecla] = true;  }; // Al tocar: activa esa tecla
  const soltar = e => { e.preventDefault(); teclas[tecla] = false; }; // Al soltar: la desactiva

  boton.addEventListener('pointerdown', pulsar);       // Dedo (o mouse) baja
  boton.addEventListener('pointerup', soltar);         // Dedo sube
  boton.addEventListener('pointercancel', soltar);     // El sistema interrumpe el toque
  boton.addEventListener('pointerleave', soltar);      // El dedo se sale del botón
  boton.addEventListener('contextmenu', e => e.preventDefault()); // Evita el menú al mantener pulsado
});

// Si la página pierde el foco (cambias de app), suelta todo para que no quede "pegado"
addEventListener('blur', () => {
  for (const k in teclas) teclas[k] = false;
});