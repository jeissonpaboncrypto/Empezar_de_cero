// =====================================================================
//  sonido.js  ·  Todos los sonidos del juego
//  Pon tus archivos en la carpeta "sonidos" con estos nombres.
//  Si falta alguno, el juego sigue funcionando (solo no suena).
// =====================================================================
function crear(ruta, volumen, repetir = false) {
  const a = new Audio(ruta);
  a.volume = volumen;                        // 0 = mudo, 1 = máximo
  a.loop = repetir;                          // true = vuelve a empezar al terminar
  a.preload = 'auto';
  return a;
}

const boton      = crear('sonidos/boton.mp3', 0.8);
const completado = crear('sonidos/completado.mp3', 0.9);
const victoria   = crear('sonidos/victoria.mp3', 0.9);
const caminar    = crear('sonidos/caminar.mp3', 0.5, true);
const musica = {                             // Las 4 pistas de fondo
  mini1: crear('sonidos/mini1.mp3', 0.4, true),
  mini2: crear('sonidos/mini2.mp3', 0.4, true),
  mini3: crear('sonidos/mini3.mp3', 0.4, true),
  jefes: crear('sonidos/jefes.mp3', 0.4, true),
};

let pista = null;                            // Nombre de la pista que debe sonar ahora

function reproducir(a) {
  if (a.error) return;                       // El archivo no existe
  a.play().catch(() => {});                  // El navegador puede bloquearlo: se ignora
}

export function sonar(nombre) {              // Efectos cortos: 'boton', 'completado' o 'victoria'
  const a = { boton, completado, victoria }[nombre];
  a.currentTime = 0;
  reproducir(a);
}

// En celular los audios se deben "despertar" con un toque. Se llama al pulsar "Iniciar juego".
export function desbloquearSonidos() {
  [completado, victoria, caminar, ...Object.values(musica)].forEach(a => {
    a.muted = true;
    a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; })
            .catch(() => { a.muted = false; });
  });
}

function ponerPista(nombre) {                // Cambia la música de fondo (null = silencio)
  if (nombre === pista) return;
  if (pista) musica[pista].pause();
  pista = nombre;
  if (pista) { musica[pista].currentTime = 0; reproducir(musica[pista]); }
}

export function actualizarSonido(estado) {   // main.js la llama en cada frame
  let nombre = null;
  let camina = false;

  if (estado.modo === 'mapa') {
    camina = estado.jugador.moviendo;
  } else if (estado.modo === 'minijuego') {
    const s = estado[estado.minijuegoActual];
    if (s && s.completada) {
      if (!s.sonoCompletado) { s.sonoCompletado = true; sonar('completado'); }  // Solo una vez
    } else {
      nombre = estado.minijuegoActual;       // 'mini1' | 'mini2' | 'mini3'
    }
  } else if (estado.modo === 'jefes' && estado.jefes) {
    const s = estado.jefes;
    if (s.fase !== 'victoria') nombre = 'jefes';
    camina = s.fase === 'pelea' && s.jugador.moviendo;
  }

  ponerPista(nombre);
  if (camina) { if (caminar.paused) reproducir(caminar); }
  else if (!caminar.paused) caminar.pause();
}

// Si cambias de pestaña o de app, se silencia todo; al volver, sigue la música
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { caminar.pause(); if (pista) musica[pista].pause(); }
  else if (pista) reproducir(musica[pista]);
});