import { estado, actualizar } from './juego.js';   // Datos y lógica del juego
import { dibujar } from './render.js';             // Función que dibuja todo
import { teclas } from './input.js';               // Teclado y botones táctiles (importarlo activa los eventos)
import { sonar, desbloquearSonidos, actualizarSonido } from './sonido.js'; // Efectos y música
import { mostrarInicio } from './cuadros.js';      // Cuadro de indicaciones

const pantallaInicio = document.getElementById('pantalla-inicio'); // Menú con el botón de iniciar
const btnIniciar = document.getElementById('btn-iniciar');         // Botón "Iniciar juego"
const canvas = document.getElementById('lienzo');                  // Canvas del juego
const controles = document.getElementById('controles');            // Botones táctiles (D-pad y acciones)

let ultimo = 0;                                    // Momento del frame anterior, para calcular dt

function bucle(t) {                                // Se repite en cada frame; t = tiempo en milisegundos
  const dt = (t - ultimo) / 1000;                  // Segundos transcurridos desde el último frame
  ultimo = t;                                      // Guarda este momento para el siguiente frame

  actualizar(dt, teclas);                          // Lógica: mueve al personaje, revisa paredes, portales, minijuegos
  dibujar(estado);                                 // Visual: dibuja el mapa o el minijuego según el modo
  actualizarSonido(estado);                        // Música según la zona y sonido de pasos

  requestAnimationFrame(bucle);                    // Pide al navegador repetir el bucle
}

btnIniciar.addEventListener('click', () => {       // Al pulsar "Iniciar juego"...
  btnIniciar.blur();                               // Quita el foco del botón para que las flechas lleguen al juego
  sonar('boton');
  desbloquearSonidos();                            // Permite que los demás sonidos funcionen en celular
  pantallaInicio.classList.add('oculta');          // Esconde el menú
  mostrarInicio(empezar);                          // Primero salen las indicaciones
});

function empezar() {                               // Al pulsar "Continuar"
  canvas.classList.remove('oculto');               // Muestra el canvas
  controles.classList.remove('oculto-controles');  // Muestra los controles táctiles (solo se ven en celular)
  ultimo = performance.now();                      // Reinicia el reloj para evitar un salto de tiempo
  requestAnimationFrame(bucle);                    // Arranca el bucle del juego
}