import { estado, actualizar } from './juego.js'; // Trae los datos y la lógica desde juego.js ('./' = misma carpeta)
import { dibujar } from './render.js';    // Trae la función que dibuja desde render.js
import { teclas } from './input.js';      // Trae el registro de teclas (esto además activa los eventos del teclado)

const pantallaInicio = document.getElementById('pantalla-inicio'); // Guarda el menú de inicio para poder ocultarlo
const btnIniciar = document.getElementById('btn-iniciar');         // Guarda el botón de iniciar

let ultimo = 0;                           // Guarda el momento del frame anterior (para calcular dt)

function bucle(t) {                       // El bucle del juego; t = tiempo actual en milisegundos
  const dt = (t - ultimo) / 1000;         // Tiempo transcurrido desde el último frame, convertido a segundos
  ultimo = t;                             // Guarda este momento para el siguiente frame

  actualizar(dt, teclas);                 // Mueve las cosas según las teclas pulsadas
  dibujar(estado);                        // Dibuja todo en su nueva posición

  requestAnimationFrame(bucle);           // Pide al navegador repetir el bucle en el siguiente frame
}                                         // Fin del bucle

btnIniciar.addEventListener('click', () => { // Cuando se hace clic en el botón de iniciar...
  btnIniciar.blur();                      // Le quita el foco al botón para que las flechas lleguen al juego
  pantallaInicio.classList.add('oculta'); // Añade la clase "oculta": el CSS esconde el menú
  ultimo = performance.now();             // Reinicia el reloj para evitar un salto de tiempo al empezar
  requestAnimationFrame(bucle);           // Arranca el bucle del juego
});                                       // Fin del evento click

const canvas = document.getElementById('lienzo');   // Guarda el canvas para poder mostrarlo

btnIniciar.addEventListener('click', () => {
  btnIniciar.blur();                      // Quita el foco del botón
  pantallaInicio.classList.add('oculta'); // Esconde el menú (el botón)
  canvas.classList.remove('oculto');      // Muestra el canvas
  ultimo = performance.now();             // Reinicia el reloj
  requestAnimationFrame(bucle);           // Arranca el juego
});

                       // Dibuja el cuadro una vez, para que se vea de fondo detrás del menú