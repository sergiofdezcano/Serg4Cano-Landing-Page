// Coordenadas en porcentaje sobre el encuadre; compacto desplaza solo la etiqueta.
const escenasSetup = {
  puesto: [
    {id:'central',nombre:'Monitor principal',x:36,y:57,compacto:[46,38],ficha:'principal'},
    {id:'arriba',nombre:'Monitor superior',x:38,y:24,compacto:[42,13],ficha:'tercero'},
    {id:'vertical',nombre:'Monitor vertical',x:69,y:43,compacto:[66,38],ficha:'secundario'},
    {id:'micro',nombre:'Micrófono',x:79.5,y:32,compacto:[85,38],ficha:'microfono'},
    {id:'plus',nombre:'Stream Deck +',x:54.6,y:70,compacto:[57,63],ficha:'control'},
    {id:'xl',nombre:'Stream Deck XL',x:39.7,y:70,compacto:[34,63],ficha:'control'},
    {id:'teclas',nombre:'Teclado',x:43,y:81,compacto:[43,88],ficha:'teclado'},
    {id:'mouse',nombre:'Ratón',x:65,y:80,compacto:[68,88],ficha:'raton'},
    {id:'tablero',nombre:'Mesa',x:11,y:86,compacto:[11,87],ficha:'mesa'},
    {id:'ps5',nombre:'PlayStation 5',x:88,y:58,compacto:[87,63],ficha:'consola'},
    {id:'pantalla',nombre:'Teleprompter',x:27.5,y:48,compacto:[27,38],ficha:'prompter'},
    {id:'camara',nombre:'Cámara tras el Prompter',x:21.5,y:38,compacto:[10,38],oculto:true,ficha:'camara'},
    {id:'luz',nombre:'Luz de relleno',x:16,y:13.4,compacto:[14,13],ficha:'luz'},
    {id:'principal-luz',nombre:'Luz principal',x:84,y:13.4,compacto:[86,13],ficha:'luz-principal'},
    {id:'auriculares',nombre:'Auriculares',x:7,y:63,compacto:[10,63],ficha:'auriculares'}
  ],
  pc: [
    {id:'cpu',nombre:'Procesador',x:36,y:43,compacto:[35,37],ficha:'procesador',detalle:'AMD Ryzen 9 9900X, bajo el bloque de refrigeración'},
    {id:'gpu',nombre:'Tarjeta gráfica',x:38,y:65,compacto:[40,72],ficha:'grafica'},
    {id:'board',nombre:'Placa base',x:19,y:36,compacto:[14,34],ficha:'placa'},
    {id:'ram',nombre:'RAM',x:51,y:37,compacto:[56,35],ficha:'ram'},
    {id:'ssd',nombre:'Almacenamiento',x:31,y:55,compacto:[22,55],ficha:'almacenamiento',detalle:'Samsung 990 PRO de 2 TB, bajo el disipador M.2'},
    {id:'aio',nombre:'Refrigeración',x:47,y:16,ficha:'refrigeracion'},
    {id:'fan',nombre:'Ventiladores',x:80,y:55,ficha:'ventiladores'},
    {id:'psu',nombre:'Fuente',x:8,y:73,compacto:[11,78],oculto:true,ficha:'fuente'},
    {id:'case',nombre:'Caja',x:92,y:20,compacto:[88,20],ficha:'caja'}
  ]
};
// Un valor vacío no crea ningún enlace.
const comprasSetup = {};
