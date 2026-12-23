import { estado, actualizar } from './juego.js';
import { dibujar } from './render.js';
import { teclas } from './input.js';

const pantallaInicio = document.getElementById('pantalla-inicio');
const btnIniciar = document.getElementById('btn-iniciar');

let ultimo = 0;

function bucle(t) {
  const dt = (t - ultimo) / 1000;
  ultimo = t;

  actualizar(dt, teclas);
  dibujar(estado);

  requestAnimationFrame(bucle);
}

btnIniciar.addEventListener('click', () => {
  btnIniciar.blur();
  pantallaInicio.classList.add('oculta');   // esconde el menú
  ultimo = performance.now();               // evita un salto de tiempo al empezar
  requestAnimationFrame(bucle);             // arranca el escenario
});

// Dibuja el escenario una vez, para que se vea de fondo detrás del menú
dibujar(estado);