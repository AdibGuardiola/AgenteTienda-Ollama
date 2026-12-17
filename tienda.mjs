// CONSOLA 1: enciende la web de la tienda en http://localhost:8080
// Se arranca con:  node tienda.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const CARPETA = path.join(import.meta.dirname, 'web');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8' };

http.createServer((pedido, respuesta) => {
  const nombre = pedido.url === '/' ? 'index.html' : path.basename(pedido.url.split('?')[0]);
  const archivo = path.join(CARPETA, nombre);
  fs.readFile(archivo, (error, datos) => {
    if (error) { respuesta.writeHead(404); return respuesta.end('No encontrado'); }
    respuesta.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] ?? 'text/plain' });
    respuesta.end(datos);
  });
}).listen(8080, () => {
  console.log('🛒 Tienda encendida en http://localhost:8080');
  console.log('   Deja esta ventana abierta. Para apagarla: Ctrl + C');
});
