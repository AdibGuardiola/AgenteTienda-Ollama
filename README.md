# 🛒 Agente de tienda (Node + Ollama)

Ejercicio de clase: una **tienda web** sencilla y un **agente de IA** que contesta preguntas sobre sus productos.

## Qué hay en el repositorio

| Carpeta / archivo | Para qué sirve |
|---|---|
| `ejemplo-basico/` | Versión mínima para hacer en clase paso a paso (3 archivos) |
| `web/productos.json` | **Los datos**: la lista de productos de la tienda |
| `web/index.html` | **La página**: lo que ve el cliente en el navegador |
| `tienda.mjs` | **El servidor** ("camarero"): sirve la web en `http://localhost:8080` |
| `agente.mjs` | **El agente**: lee los productos y contesta usando Ollama + qwen3 |
| `config.txt` | Modelo de Ollama y dirección de los productos |
| `Abrir tienda.bat` | Arranca todo con doble clic (Windows) |
| `docs/` | PDFs: presentación, explicación del código y quick start |

```
Navegador ──pide──▶ tienda.mjs (puerto 8080) ──lee──▶ web/index.html
                                             ──lee──▶ web/productos.json
Agente ─────pide──▶ tienda.mjs ──────────────────────▶ web/productos.json
```

> `index.html` es lo que se ve; `tienda.mjs` es quien lo sirve. Sin servidor, la página no puede leer los datos.

## Requisitos

- [Node.js](https://nodejs.org) 18 o superior (no hace falta `npm install`)
- [Ollama](https://ollama.com) con el modelo: `ollama pull qwen3:4b-instruct`

## Cómo se arranca

**Opción rápida (Windows):** doble clic en `Abrir tienda.bat`.

**A mano, con dos consolas:**

```bash
# Consola 1: la tienda
node tienda.mjs
# abre http://localhost:8080

# Consola 2: el agente
node agente.mjs
```

### Ejemplo básico (para clase)

```bash
cd ejemplo-basico
node tienda.mjs
# abre http://localhost:8080
```

Prueba primero a abrir `index.html` con doble clic: la lista sale vacía (error CORS en F12). Con el servidor, sí funciona.

## Preguntas para probar al agente

- ¿Tenéis portátiles?
- ¿Qué periféricos hay por menos de 50 euros?
- ¿Hay monitores 4K? *(está agotado: debe decirlo)*
- ¿Qué categorías vendéis?
- ¿Quién ganó el Mundial? *(debe decir que solo atiende la tienda)*

## Cómo funciona el agente

**Agente = modelo + instrucciones + herramientas + bucle.**

1. El usuario pregunta.
2. El modelo (qwen3 en Ollama) decide si necesita una herramienta: `buscar_productos`, `filtrar_por_precio` o `ver_categorias`.
3. El programa ejecuta la herramienta con los datos de `productos.json` y le devuelve el resultado.
4. El modelo contesta con datos reales, sin inventar.

Más detalle en `docs/Como funciona el codigo del agente.pdf`.
