// CONSOLA 2: el agente que atiende a los clientes de la tienda
// Se arranca con:  node agente.mjs
// No necesita "npm install": solo Node 22 y Ollama.
import fs from 'node:fs';
import readline from 'node:readline';

// ---------- 0. LEER config.txt ----------
const config = {};
for (const linea of fs.readFileSync(new URL('./config.txt', import.meta.url), 'utf8').split('\n')) {
  const [clave, ...resto] = linea.split('=');
  if (clave.trim() && resto.length) config[clave.trim()] = resto.join('=').trim();
}
const OLLAMA = config.OLLAMA_URL ?? 'http://localhost:11434';
const MODELO = config.OLLAMA_MODEL ?? 'qwen3:4b-instruct';
const WEB = config.PRODUCTOS_URL ?? 'http://localhost:8080/productos.json';

// ---------- 1. LEER LOS PRODUCTOS DE LA WEB ----------
async function cargarProductos() {
  const respuesta = await fetch(WEB);
  const datos = await respuesta.json();
  return Array.isArray(datos) ? datos : datos.products; // acepta [..] o {products:[..]}
}

// quita tildes y mayúsculas para buscar mejor ("Portátil" = "portatil")
const limpiar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------- 2. LAS HERRAMIENTAS (funciones normales) ----------
const herramientas = {
  async buscar_productos({ texto }) {
    const productos = await cargarProductos();
    const palabras = limpiar(texto).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter((p) => p.length > 2).map((p) => p.replace(/e?s$/, ''));
    const encontrados = productos.filter((p) => {
      const ficha = limpiar(`${p.nombre ?? p.title} ${p.categoria ?? p.category} ${p.descripcion ?? p.description}`);
      return palabras.some((palabra) => ficha.includes(palabra));
    });
    return encontrados.length ? encontrados.slice(0, 6) : 'No hay productos que coincidan.';
  },

  async filtrar_por_precio({ maximo, categoria }) {
    const productos = await cargarProductos();
    return productos
      .filter((p) => p.precio <= maximo)
      .filter((p) => !categoria || limpiar(p.categoria).includes(limpiar(categoria)))
      .sort((a, b) => a.precio - b.precio);
  },

  async ver_categorias() {
    const productos = await cargarProductos();
    return [...new Set(productos.map((p) => p.categoria ?? p.category))];
  },
};

// la "ficha" que lee el modelo para saber qué herramientas tiene
const fichas = [
  { type: 'function', function: {
    name: 'buscar_productos',
    description: 'Busca productos de la tienda por nombre, tipo o característica. Devuelve precio, stock y descripción.',
    parameters: { type: 'object', properties: { texto: { type: 'string', description: 'Qué buscar, por ejemplo "ratón" o "portátil"' } }, required: ['texto'] } } },
  { type: 'function', function: {
    name: 'filtrar_por_precio',
    description: 'Lista los productos que cuestan como mucho un precio máximo en euros, opcionalmente de una categoría.',
    parameters: { type: 'object', properties: { maximo: { type: 'number' }, categoria: { type: 'string' } }, required: ['maximo'] } } },
  { type: 'function', function: {
    name: 'ver_categorias',
    description: 'Dice qué categorías de productos vende la tienda.',
    parameters: { type: 'object', properties: {} } } },
];

// ---------- 3. LAS INSTRUCCIONES (quién es) ----------
const mensajes = [{
  role: 'system',
  content: `Eres el dependiente amable de una tienda de informática.
Responde en español, corto y claro.
Para hablar de productos, precios o stock USA SIEMPRE tus herramientas: nunca te inventes productos ni precios.
Si un producto tiene stock 0, di que está agotado.
Si te preguntan algo que no es de la tienda, di educadamente que solo atiendes dudas de la tienda.`,
}];

// ---------- 4. EL BUCLE DEL AGENTE ----------
async function preguntarAlModelo() {
  const r = await fetch(`${OLLAMA}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODELO, messages: mensajes, tools: fichas, stream: false }),
  });
  if (!r.ok) throw new Error(`Ollama respondió ${r.status}: ${await r.text()}`);
  return (await r.json()).message;
}

async function atender(pregunta) {
  mensajes.push({ role: 'user', content: pregunta });
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    const respuesta = await preguntarAlModelo();
    mensajes.push(respuesta);

    // ¿quiere usar herramientas? -> las ejecutamos nosotros y le damos el resultado
    if (respuesta.tool_calls?.length) {
      for (const llamada of respuesta.tool_calls) {
        const { name, arguments: args } = llamada.function;
        console.log(`   🔧 ${name}(${JSON.stringify(args)})`);
        let resultado;
        try { resultado = await herramientas[name](args ?? {}); }
        catch (e) { resultado = `Error: ${e.message}`; }
        mensajes.push({ role: 'tool', tool_name: name, content: JSON.stringify(resultado) });
      }
      continue; // vuelve a preguntar al modelo con los resultados
    }
    return respuesta.content; // ya no pide herramientas: esta es la respuesta final
  }
  return 'Me he liado, ¿puedes preguntarlo de otra forma?';
}

// ---------- 5. EL CHAT EN LA CONSOLA ----------
console.log(`🛒 Dependiente virtual (${MODELO}). Productos de: ${WEB}`);
console.log('   Escribe tu pregunta. Para terminar escribe: salir\n');
const rl = readline.createInterface({ input: process.stdin });
process.stdout.write('Tú: ');
for await (const linea of rl) {
  const texto = linea.trim();
  if (texto === 'salir') break;
  if (texto) {
    try {
      console.log(`Dependiente: ${await atender(texto)}\n`);
    } catch (e) {
      if (String(e.cause?.code ?? e.message).includes('ECONNREFUSED')) {
        console.log('❌ No conecto. ¿Está abierta la tienda (node tienda.mjs) y encendido Ollama?\n');
      } else console.log(`❌ ${e.message}\n`);
    }
  }
  process.stdout.write('Tú: ');
}
rl.close();
