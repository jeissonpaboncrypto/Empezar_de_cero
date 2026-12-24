export const teclas = {};                 // Objeto vacío que guardará qué teclas están pulsadas; export permite usarlo en otros archivos

addEventListener('keydown', e => {        // Se ejecuta cada vez que PRESIONAS una tecla (e = información del evento)
  if (e.code === 'ArrowLeft')  teclas.izquierda = true; // Flecha izquierda presionada: marca "izquierda" como activa
  if (e.code === 'ArrowRight') teclas.derecha = true;   // Flecha derecha presionada: marca "derecha" como activa
  if (e.code === 'ArrowUp')    teclas.arriba = true;    // Flecha arriba presionada: marca "arriba" como activa
  if (e.code === 'ArrowDown')  teclas.abajo = true;     // Flecha abajo presionada: marca "abajo" como activa
  if (e.code === 'Escape') teclas.salir = true;    // Para salir del minijuego
  if (e.code === 'Space')  teclas.accion = true;   // Tecla de acción dentro del minijuego
});                                       // Fin del bloque keydown

addEventListener('keyup', e => {          // Se ejecuta cada vez que SUELTAS una tecla
  if (e.code === 'ArrowLeft')  teclas.izquierda = false; // Soltaste izquierda: se desactiva
  if (e.code === 'ArrowRight') teclas.derecha = false;   // Soltaste derecha: se desactiva
  if (e.code === 'ArrowUp')    teclas.arriba = false;    // Soltaste arriba: se desactiva
  if (e.code === 'ArrowDown')  teclas.abajo = false;     // Soltaste abajo: se desactiva
    if (e.code === 'Escape') teclas.salir = false;
  if (e.code === 'Space')  teclas.accion = false;
});               // Fin del bloque keyup

// ----- Controles táctiles -----
document.querySelectorAll('#controles button').forEach(boton => {
  const tecla = boton.dataset.tecla;               // Lee data-tecla ("arriba", "accion"...)

  const pulsar = e => { e.preventDefault(); teclas[tecla] = true; };
  const soltar = e => { e.preventDefault(); teclas[tecla] = false; };

  boton.addEventListener('pointerdown', pulsar);   // Al tocar: tecla activa
  boton.addEventListener('pointerup', soltar);     // Al soltar: tecla inactiva
  boton.addEventListener('pointercancel', soltar); // Si el toque se interrumpe
  boton.addEventListener('pointerleave', soltar);  // Si el dedo se desliza fuera del botón
});