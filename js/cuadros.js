// =====================================================================
//  cuadros.js  ·  Cuadros con fondo de madera: inicio y final
//  ¡Edita aquí todos los textos!  ("\n" hace un salto de línea)
// =====================================================================
import { sonar } from './sonido.js';

const TEXTOS = {
  inicio: {
    titulo: 'Indicaciones',
    texto: '1. Muévete con las flechas.\n2. Entra a los 3 portales y supera cada minijuego para ganar sus llaves.\n3. Con las 3 llaves, abre el cofre.\n4. Derrota a los dos jefes (mantén A o Espacio para disparar).',
  },
  final:    { titulo: '', texto: 'A veces pueden existir miedos o inseguridades pero se que si nos comunicamos, y nos hacesmo sentir escuchados podremos derrotar cualquier cosa que nos queiera complicar el camino, te gustaria empzar una historia imperfecta pero increible de cero?' },
  mensajeSi: { titulo: '', texto: 'Felicidades, ahora sois una pareja increible' },
  mensajeNo: { titulo: '', texto: 'Para este loco enamorado no existe el no, ya no tienes opcion, vuelve y di que si y se feliz' },
};

const caja    = document.getElementById('cuadro');
const titulo  = document.getElementById('cuadro-titulo');
const texto   = document.getElementById('cuadro-texto');
const botones = document.getElementById('cuadro-botones');

function mostrar(contenido, lista) {         // lista = [{ texto, accion }]
  titulo.textContent = contenido.titulo;
  texto.textContent = contenido.texto;
  botones.replaceChildren(...lista.map(b => {
    const el = document.createElement('button');
    el.className = 'btn-cuadro';
    el.textContent = b.texto;
    el.addEventListener('click', () => { sonar('boton'); b.accion(); });
    return el;
  }));
  caja.classList.remove('oculta');
}

export function mostrarInicio(alContinuar) {
  mostrar(TEXTOS.inicio, [{ texto: 'Continuar', accion: () => {
    caja.classList.add('oculta');
    alContinuar();
  } }]);
}

export function mostrarFinal() {             // Pregunta SI / NO
  document.getElementById('controles').classList.add('oculto-controles');
  mostrar(TEXTOS.final, [
    { texto: 'SI', accion: () => { sonar('victoria'); mostrar(TEXTOS.mensajeSi, []); } },   // Sin botones: se acabó el juego
    { texto: 'NO', accion: () => mostrar(TEXTOS.mensajeNo, [{ texto: 'Volver', accion: mostrarFinal }]) },
  ]);
}