// =====================================================================
//  jefes.js  ·  Escena del cofre + pelea contra los dos jefes
//  Fases: 'cofre' (abres el cofre y recibes el arma) → 'pelea'
//         → 'victoria' o 'derrota'
// =====================================================================
import { IMG, lista, dibujarJugador, dibujarCofre, dibujarArma, rectRedondeado, fuente, escribir } from './sprites.js';
import { mostrarFinal } from './cuadros.js';
import { sonar } from './sonido.js';

const BOTON_CONTINUAR = { x: 300, y: 398, w: 200, h: 40 };  // Botón de la escena del cofre
let escena = null;                                 // Escena del cofre en curso (para saber si se hizo clic)

document.addEventListener('pointerdown', e => {    // Clic o toque en "Continuar"
  if (!escena || escena.fase !== 'cofre' || escena.t <= 1.8 || e.target.id !== 'lienzo') return;
  const r = e.target.getBoundingClientRect();      // Pasa de la pantalla a coordenadas del canvas
  const x = (e.clientX - r.left) * (800 / r.width);
  const y = (e.clientY - r.top) * (450 / r.height);
  const b = BOTON_CONTINUAR;
  if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) empezarPelea(escena);
});

function empezarPelea(s) {
  sonar('boton');
  s.fase = 'pelea';
  s.t = 0;
}

// ---------------------------------------------------------------------
//  CONFIGURACIÓN (aquí ajustas la dificultad)
// ---------------------------------------------------------------------
const W = 800, H = 450;                            // Tamaño del canvas
const JUGADOR = { 
  vel: 230,                                        // Velocidad de movimiento (píxeles/segundo)
  vidas: 7,                                        // Corazones
  invulnerable: 1.3,                               // Segundos sin recibir daño después de un golpe
  xMax: 520,                                       // Hasta dónde puede avanzar a la derecha (para no pasar a los jefes)
  yMin: 40,                                        // Hasta dónde puede subir (deja espacio al HUD)
  cadencia: 0.22,                                  // Segundos entre disparos (menor = dispara más rápido)
};
const DISPARO = { vel: 560, w: 22, h: 8 };        // Disparos del arma
const BOLA_R = 11;                                 // Radio de las bolas de fuego
const ENTRADA = 0.6;                               // Segundos que tarda en aparecer un jefe (sin disparar)

// Los dos jefes. "imagen" es el nombre en RUTAS (sprites.js). Si la imagen no existe se dibuja un monstruo.
const JEFES = [
  { nombre: 'JEFE 1', imagen: 'jefe1', color: '#e8505b', vida: 40, w: 120, h: 120,
    vel: 80,  oscila: 0,  cadencia: 1.25, patron: 1, velBola: 230, voltear: false },
  { nombre: 'JEFE 2', imagen: 'jefe2', color: '#8e5bd1', vida: 60, w: 120, h: 120,
    vel: 115, oscila: 40, cadencia: 1.45, patron: 3, velBola: 250, voltear: false },
];
// vida   = impactos que aguanta        patron = bolas por disparo (1 directa, 3 en abanico)
// vel    = velocidad vertical          oscila = vaivén horizontal (0 = solo sube y baja)
// voltear: pon true si tu imagen mira hacia la derecha (los jefes deben mirar a la izquierda)

// ---------------------------------------------------------------------
//  UTILIDADES
// ---------------------------------------------------------------------
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

function solapan(a, b) {                           // ¿Se superponen dos rectángulos?
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function circuloToca(c, r) {                       // ¿Un círculo toca un rectángulo?
  const nx = limitar(c.x, r.x, r.x + r.w);
  const ny = limitar(c.y, r.y, r.y + r.h);
  return Math.hypot(c.x - nx, c.y - ny) < c.r;
}

function cajaJugador(p) {                          // Zona del personaje que recibe daño (más pequeña que su imagen)
  return { x: p.x + p.w * 0.28, y: p.y + p.h * 0.18, w: p.w * 0.44, h: p.h * 0.72 };
}

function cajaJefe(b) {                             // Zona del jefe que recibe impactos
  const c = b.cfg;
  return { x: b.x + c.w * 0.1, y: b.y + c.h * 0.1, w: c.w * 0.8, h: c.h * 0.8 };
}

function chispas(s, x, y, n, color, vel, dur) {    // Genera partículas (impactos y explosiones)
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const v = vel * (0.4 + Math.random() * 0.6);
    s.chispas.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: 0, dur, color, r: 2 + Math.random() * 3 });
  }
}

// ---------------------------------------------------------------------
//  CREACIÓN
// ---------------------------------------------------------------------
function nuevoJefe(i) {
  const c = JEFES[i];
  return {
    i, cfg: c,
    x: 640, y: 60 + Math.random() * 200,           // Aparece a la derecha, a una altura al azar
    dir: Math.random() < 0.5 ? 1 : -1,             // Sentido vertical (1 = baja, -1 = sube)
    vida: c.vida,
    t: 0,
    entrada: ENTRADA,                              // Mientras > 0 se está "materializando"
    espera: 0.8,                                   // Tiempo antes de su primer disparo
    golpe: 0,                                      // > 0 justo después de recibir un impacto
  };
}

export function crearJefes(estado) {               // Lo llama juego.js al tocar el cofre con las 3 llaves
  const conEscena = !estado.arma;                  // La primera vez hay escena de apertura
  estado.arma = true;                              // Desde aquí el jugador tiene el arma
  estado.cofre.abierto = true;
  const j = estado.jugador;
  return {
    fase: conEscena ? 'cofre' : 'pelea',
    t: 0,                                          // Segundos transcurridos en la fase actual
    accionPrev: true,                              // Para detectar el momento exacto en que se pulsa A
    jugador: { x: 60, y: 200, w: j.w, h: j.h, frame: 0, tiempoAnim: 0, moviendo: false,
               vidas: JUGADOR.vidas, inv: 0, espera: 0 },
    actual: 0,                                     // Cuál jefe se está peleando (0 o 1)
    jefe: nuevoJefe(0),
    balas: [],                                     // Disparos del jugador
    bolas: [],                                     // Bolas de fuego de los jefes
    chispas: [],                                   // Partículas
    ayuda: 6,                                      // Segundos que se muestra la ayuda de controles
  };
}

function salirAlMapa(estado) {
  estado.modo = 'mapa';
  estado.jefes = null;
  estado.puedeEntrar = false;                      // Evita reentrar al instante al cofre
}

// ---------------------------------------------------------------------
//  LÓGICA
// ---------------------------------------------------------------------
function dispararJefe(s) {                         // El jefe lanza bolas de fuego hacia el jugador
  const b = s.jefe, c = b.cfg, p = s.jugador;
  const ox = b.x + 10, oy = b.y + c.h / 2;         // Sale por su lado izquierdo
  const ang = Math.atan2(p.y + p.h / 2 - oy, p.x + p.w / 2 - ox);
  const angulos = c.patron === 3 ? [ang - 0.3, ang, ang + 0.3] : [ang];
  angulos.forEach(a => s.bolas.push({ x: ox, y: oy, vx: Math.cos(a) * c.velBola, vy: Math.sin(a) * c.velBola, r: BOLA_R, t: 0 }));
}

function matarJefe(s) {                            // El jefe muere: explosión y aparece el siguiente al instante
  const b = s.jefe, c = b.cfg;
  chispas(s, b.x + c.w / 2, b.y + c.h / 2, 36, '#ffb347', 260, 0.7);
  chispas(s, b.x + c.w / 2, b.y + c.h / 2, 18, '#ff5a3c', 160, 0.9);
  s.bolas = [];                                    // Se borran sus bolas de fuego
  if (s.actual >= JEFES.length - 1) {              // Era el último
    s.fase = 'victoria';
    s.t = 0;
    s.balas = [];
  } else {
    s.actual++;
    s.jefe = nuevoJefe(s.actual);                  // ¡Aparece el segundo jefe!
    s.jugador.inv = Math.max(s.jugador.inv, 0.8);  // Un respiro corto para el jugador
  }
}

export function actualizarJefes(estado, dt, teclas) {
  const s = estado.jefes;
  if (!s) return;
  dt = Math.min(dt, 0.05);                         // Evita saltos enormes si la pestaña se pausó
  s.t += dt;

  const pulsa = !!teclas.accion && !s.accionPrev;  // true solo en el instante en que se pulsa A / Espacio
  s.accionPrev = !!teclas.accion;

  s.chispas = s.chispas.filter(c => {              // Partículas (siempre se animan)
    c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt;
    return c.t < c.dur;
  });

  if (s.fase === 'victoria') {                     // Ganaste: tras la explosión sale el cuadro final
    teclas.salir = false;                          // Ya no se puede salir: el juego acaba con "SI"
    if (s.t > 1.5 && !s.cuadroFinal) { s.cuadroFinal = true; mostrarFinal(); }
    return;
  }

  if (teclas.salir) {                              // Esc / botón ✕: vuelve al mapa
    teclas.salir = false;
    salirAlMapa(estado);
    return;
  }

  // --- Escena del cofre: espera a que pulses "Continuar" (o A / Espacio) ---
  if (s.fase === 'cofre') {
    escena = s;
    if (s.t > 1.8 && pulsa) empezarPelea(s);
    return;
  }
  // --- Pantallas finales ---
  if (s.fase === 'derrota') {                      // A / Espacio: reintentar
    if (s.t > 1 && pulsa) estado.jefes = crearJefes(estado);
    return;
  }

  // ================= FASE DE PELEA =================
  const p = s.jugador;
  if (s.ayuda > 0) s.ayuda -= dt;
  if (p.inv > 0) p.inv -= dt;

  // 1) Movimiento del jugador (arriba, abajo y a los lados)
  let dx = 0, dy = 0;
  if (teclas.izquierda) dx -= 1;
  if (teclas.derecha)   dx += 1;
  if (teclas.arriba)    dy -= 1;
  if (teclas.abajo)     dy += 1;
  if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }          // En diagonal no va más rápido
  p.x = limitar(p.x + dx * JUGADOR.vel * dt, 0, JUGADOR.xMax);
  p.y = limitar(p.y + dy * JUGADOR.vel * dt, JUGADOR.yMin, H - p.h - 4);
  p.moviendo = dx !== 0 || dy !== 0;
  if (p.moviendo) {                                                  // Animación de caminar
    p.tiempoAnim += dt;
    if (p.tiempoAnim >= 0.12) { p.tiempoAnim = 0; p.frame = (p.frame + 1) % 4; }
  }

  // 2) Disparo (mantén A / Espacio)
  p.espera -= dt;
  if (teclas.accion && p.espera <= 0) {
    s.balas.push({ x: p.x + p.w * 0.88, y: p.y + p.h * 0.56 });      // Sale de la punta del arma
    p.espera = JUGADOR.cadencia;
  }
  s.balas.forEach(b => { b.x += DISPARO.vel * dt; });
  s.balas = s.balas.filter(b => b.x < W + 30);

  // 3) Movimiento del jefe: sube y baja (y a veces va y viene un poco)
  const jf = s.jefe, c = jf.cfg;
  jf.t += dt;
  if (jf.entrada > 0) jf.entrada -= dt;
  if (jf.golpe > 0) jf.golpe -= dt;
  const yMin = 44, yMax = H - c.h - 16;
  jf.y += jf.dir * c.vel * dt;
  if (jf.y > yMax) { jf.y = yMax; jf.dir = -1; }
  if (jf.y < yMin) { jf.y = yMin; jf.dir = 1; }
  jf.x = 640 + Math.sin(jf.t * 1.6) * c.oscila;

  // 4) El jefe dispara bolas de fuego
  if (jf.entrada <= 0) {
    jf.espera -= dt;
    if (jf.espera <= 0) {
      dispararJefe(s);
      jf.espera = c.cadencia * (0.8 + Math.random() * 0.4);          // Un poco de variación para que no sea predecible
    }
  }

  // 5) Bolas de fuego: se mueven y golpean al jugador
  s.bolas.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; });
  s.bolas = s.bolas.filter(b => b.x > -40 && b.x < W + 40 && b.y > -40 && b.y < H + 40);
  if (p.inv <= 0) {
    const caja = cajaJugador(p);
    const i = s.bolas.findIndex(b => circuloToca(b, caja));
    if (i >= 0) {
      const b = s.bolas[i];
      s.bolas.splice(i, 1);
      chispas(s, b.x, b.y, 10, '#ff8a3c', 150, 0.4);
      p.vidas--;
      p.inv = JUGADOR.invulnerable;
      if (p.vidas <= 0) {                                            // El jugador murió
        s.fase = 'derrota';
        s.t = 0;
        s.bolas = [];
        s.balas = [];
        return;
      }
    }
  }

  // 6) Disparos del jugador contra el jefe (no lo golpean mientras se materializa)
  if (jf.entrada <= 0) {
    const caja = cajaJefe(jf);
    for (let i = s.balas.length - 1; i >= 0; i--) {
      const b = s.balas[i];
      if (solapan({ x: b.x, y: b.y - DISPARO.h / 2, w: DISPARO.w, h: DISPARO.h }, caja)) {
        s.balas.splice(i, 1);
        jf.vida--;
        jf.golpe = 0.1;
        chispas(s, b.x + DISPARO.w, b.y, 5, '#9be7ff', 120, 0.3);
        if (jf.vida <= 0) { matarJefe(s); break; }
      }
    }
  }
}

// ---------------------------------------------------------------------
//  DIBUJO
// ---------------------------------------------------------------------
function dibujarFondo(ctx) {
  if (lista(IMG.fondoJefes)) { ctx.drawImage(IMG.fondoJefes, 0, 0, W, H); return; }
  const g = ctx.createLinearGradient(0, 0, 0, H);                    // Atardecer: azul oscuro → violeta → rojizo
  g.addColorStop(0, '#272a5a');
  g.addColorStop(0.55, '#6a3f7d');
  g.addColorStop(1, '#d9646f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';                             // Suelo
  ctx.fillRect(0, H - 14, W, 14);
}

function corazon(ctx, x, y, tam, lleno) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tam / 24, tam / 24);
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-18, -4, -9, -17, 0, -7);
  ctx.bezierCurveTo(9, -17, 18, -4, 0, 9);
  ctx.closePath();
  if (lleno) { ctx.fillStyle = '#ff4d6d'; ctx.fill(); }
  ctx.lineWidth = 2;
  ctx.strokeStyle = lleno ? '#7a1230' : 'rgba(255, 255, 255, 0.45)';
  ctx.stroke();
  ctx.restore();
}

function dibujarMonstruo(ctx, c) {                 // Dibujo de respaldo si aún no tienes la imagen del jefe
  const r = c.w * 0.4;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  [-1, 1].forEach(l => {                                             // Cuernos
    ctx.fillStyle = '#f1e3c6';
    ctx.beginPath(); ctx.moveTo(l * r * 0.5, -r * 0.8); ctx.lineTo(l * r * 0.95, -r * 1.4); ctx.lineTo(l * r * 0.15, -r * 0.95);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  ctx.fillStyle = c.color;                                           // Cuerpo
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  [-1, 1].forEach(l => {                                             // Ojos (miran a la izquierda)
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(l * r * 0.4, -r * 0.15, r * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(l * r * 0.4 - r * 0.08, -r * 0.13, r * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(l * r * 0.1, -r * 0.5 + (l < 0 ? 0 : -r * 0.15)); ctx.lineTo(l * r * 0.7, -r * 0.45 + (l < 0 ? -r * 0.15 : 0));
    ctx.lineWidth = 4; ctx.strokeStyle = '#2a1015'; ctx.stroke(); ctx.lineWidth = 3;
  });
  ctx.fillStyle = '#3b0d12';                                         // Boca
  ctx.beginPath(); ctx.arc(0, r * 0.35, r * 0.38, 0, Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * r * 0.14 - 3, r * 0.35, 6, r * 0.12);   // Dientes
}

function dibujarJefe(ctx, b) {
  const c = b.cfg, img = IMG[c.imagen];
  const alfa = b.entrada > 0 ? 1 - b.entrada / ENTRADA : 1;          // Aparece poco a poco
  const sacudida = b.golpe > 0 ? (Math.random() - 0.5) * 7 : 0;      // Tiembla al recibir un impacto
  const cx = b.x + c.w / 2 + sacudida, cy = b.y + c.h / 2;

  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';                             // Sombra en el suelo
  ctx.beginPath(); ctx.ellipse(cx, b.y + c.h + 2, c.w * 0.4, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(cx, cy);
  if (c.voltear) ctx.scale(-1, 1);
  if (lista(img)) {                                                  // Imagen del jefe, sin deformarla
    const k = Math.min(c.w / img.naturalWidth, c.h / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    dibujarMonstruo(ctx, c);
  }
  ctx.restore();
}

function dibujarBola(ctx, b) {                     // Bola de fuego con estela
  const ang = Math.atan2(b.vy, b.vx);
  for (let i = 3; i >= 1; i--) {                                     // Estela (círculos que se achican)
    ctx.fillStyle = `rgba(255, ${120 + i * 25}, 40, ${0.22 * (4 - i)})`;
    ctx.beginPath();
    ctx.arc(b.x - Math.cos(ang) * i * 8, b.y - Math.sin(ang) * i * 8, b.r * (1 - i * 0.18), 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.r);    // Núcleo
  g.addColorStop(0, '#fff7c2');
  g.addColorStop(0.45, '#ffb21e');
  g.addColorStop(1, '#e8331c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
}

function dibujarDisparo(ctx, b) {                  // Disparo del arma (rayo azul brillante)
  const g = ctx.createLinearGradient(b.x, 0, b.x + DISPARO.w, 0);
  g.addColorStop(0, 'rgba(126, 231, 255, 0.1)');
  g.addColorStop(1, '#e8fbff');
  ctx.fillStyle = g;
  rectRedondeado(ctx, b.x, b.y - DISPARO.h / 2, DISPARO.w, DISPARO.h, 4);
  ctx.fill();
  ctx.strokeStyle = '#4cc9f0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function dibujarJugadorPelea(ctx, p) {
  ctx.save();
  if (p.inv > 0 && Math.floor(p.inv * 12) % 2 === 0) ctx.globalAlpha = 0.35;   // Parpadea tras un golpe
  dibujarJugador(ctx, p.x, p.y, p.w, p.h, 'derecha_', p.moviendo ? p.frame : 0);
  dibujarArma(ctx, p.x + p.w * 0.74, p.y + p.h * 0.62, 30);
  ctx.restore();
}

function dibujarHUD(ctx, s) {
  for (let i = 0; i < JUGADOR.vidas; i++) corazon(ctx, 24 + i * 28, 26, 22, i < s.jugador.vidas);   // Corazones

  const c = s.jefe.cfg;                                              // Barra de vida del jefe
  const bx = 260, by = 24, bw = 280, bh = 14;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fuente(10);
  escribir(ctx, `${c.nombre}  (${s.actual + 1}/${JEFES.length})`, bx + bw / 2, by - 6, 'titulo');
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  rectRedondeado(ctx, bx, by, bw, bh, 7); ctx.fill();
  const f = Math.max(0, s.jefe.vida / c.vida);
  if (f > 0) {
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#ff9f43'); g.addColorStop(1, '#ee3b3b');
    ctx.fillStyle = g;
    rectRedondeado(ctx, bx + 2, by + 2, Math.max(6, (bw - 4) * f), bh - 4, 5); ctx.fill();
  }
}

function pantallaFinal(ctx, titulo, subtitulo, ayuda) {
  ctx.fillStyle = 'rgba(10, 10, 30, 0.68)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fuente(28);
  escribir(ctx, titulo, W / 2, 200, 'titulo');
  ctx.font = fuente(12);
  escribir(ctx, subtitulo, W / 2, 242, 'titulo');
  if (ayuda) { ctx.font = fuente(10); escribir(ctx, ayuda, W / 2, 284, 'titulo'); }
}

function dibujarEscenaCofre(ctx, s) {
  const t = s.t;
  const abre = limitar((t - 0.5) / 0.7, 0, 1);                       // 0 = cerrado, 1 = abierto
  const cx = W / 2, base = 320;                                      // base = suelo del cofre

  if (abre > 0) {                                                    // Luz detrás del cofre
    const g = ctx.createRadialGradient(cx, base - 60, 10, cx, base - 60, 210 * abre);
    g.addColorStop(0, 'rgba(255, 244, 170, 0.85)');
    g.addColorStop(1, 'rgba(255, 244, 170, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  dibujarCofre(ctx, cx - 80, base - 130, 160, 130, abre >= 0.5);

  if (t > 1.2) {                                                     // El arma sale flotando del cofre
    const k = limitar((t - 1.2) / 0.8, 0, 1);
    const y = base - 120 - k * 50 + Math.sin(t * 3) * 4;             // Termina sobre el cofre, sin tapar el texto
    dibujarArma(ctx, cx, y, 96);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = fuente(26);
  escribir(ctx, t < 0.5 ? 'El cofre...' : '¡COFRE ABIERTO!', cx, 68, 'titulo');
  if (t > 1.6) {
    ctx.font = fuente(14);
    escribir(ctx, 'Obtuviste un arma, tu arma se llama comunicacion', cx, 104, 'titulo');
    escribir(ctx, 'Prepárate: dos jefes te esperan,', cx, 352, 'titulo');
    escribir(ctx, 'el jefe miedo y el jefe inseguridad', cx, 376, 'titulo');

    const b = BOTON_CONTINUAR;                                       // Botón "Continuar"
    ctx.fillStyle = '#3d2a6b';
    rectRedondeado(ctx, b.x, b.y, b.w, b.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd000';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = fuente(14);
    ctx.textBaseline = 'middle';
    escribir(ctx, 'Continuar', cx, b.y + b.h / 2 + 1, 'titulo');
  }
}

export function dibujarJefes(ctx, estado) {
  const s = estado.jefes;
  if (!s) return;
  ctx.save();
  dibujarFondo(ctx);

  if (s.fase === 'cofre') {
    dibujarEscenaCofre(ctx, s);
    ctx.restore();
    return;
  }

  ctx.setLineDash([6, 8]);                                           // Línea que marca hasta dónde llega el jugador
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(JUGADOR.xMax + s.jugador.w + 24, 50); ctx.lineTo(JUGADOR.xMax + s.jugador.w + 24, H - 14); ctx.stroke();
  ctx.setLineDash([]);

  if (s.fase !== 'victoria') dibujarJefe(ctx, s.jefe);
  s.balas.forEach(b => dibujarDisparo(ctx, b));
  s.bolas.forEach(b => dibujarBola(ctx, b));
  if (s.fase !== 'derrota') dibujarJugadorPelea(ctx, s.jugador);
  s.chispas.forEach(c => {
    ctx.globalAlpha = Math.max(0, 1 - c.t / c.dur);
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;

  if (s.fase === 'pelea') {
    dibujarHUD(ctx, s);
    if (s.ayuda > 0) {
      ctx.globalAlpha = Math.min(1, s.ayuda);
      ctx.textAlign = 'center';
      ctx.font = fuente(10);
      escribir(ctx, 'Muévete con las flechas · Mantén A / Espacio para disparar', W / 2, H - 22, 'titulo');
      ctx.globalAlpha = 1;
    }
  } else if (s.fase === 'derrota') {
    pantallaFinal(ctx, '¡Te derrotaron!', 'Los jefes fueron más fuertes esta vez', s.t > 1 ? 'Pulsa A / Espacio para reintentar' : '');
  } else if (s.fase === 'victoria') {
    pantallaFinal(ctx, '¡VICTORIA!', 'Derrotaste a los dos jefes', '');
  }
  ctx.restore();
}