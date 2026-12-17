import http from 'node:http';
import fs from 'node:fs';

http.createServer((pedido, respuesta) => {
  // ¿qué archivo me piden? si es "/", doy la página principal
  const archivo = pedido.url === '/' ? 'index.html' : pedido.url.slice(1);

  fs.readFile(archivo, (error, datos) => {
    if (error) { respuesta.writeHead(404); return respuesta.end('No encontrado'); }
    respuesta.end(datos);                   // le entrego el archivo
  });
}).listen(8080, () => console.log('Tienda en http://localhost:8080'));