export const estado ={
    jugador: { x:100, y:300, w:40, h:40},
    enemigos:[
        { x:400, y:300, w:40, h:40},
        { x:600, y:200, w:40, h:40},
    ],
    monedas:[
        { x:300, y:250, w:40, h:40},
        { x:500, y:350, w:40, h:40},
    ],
    puntos: 0,
    eventos: [],
};

export function actualizar(dt, teclas){
    const j= estado.jugador;
    if(teclas.izquierda) j.x -= 200*dt;
    if(teclas.derecha) j.x +=200*dt;
    if(teclas.ariba) j.y -= 200*dt;
    if(teclas.abajo) j.y +=200*dt;
}