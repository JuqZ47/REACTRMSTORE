import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const raiz = new URL('../', import.meta.url)
const salida = new URL('dist-vitrina/', raiz)
const fuentes = [
  {
    nombre: 'Productos',
    base: process.env.RMSTORE_PRODUCTOS_URL || 'http://127.0.0.1:8081',
    ruta: '/api/productos',
  },
  {
    nombre: 'Catálogos',
    base: process.env.RMSTORE_CATALOGOS_URL || 'http://127.0.0.1:8082',
    ruta: '/api/v1/categorias',
  },
]

async function exportarLista({ nombre, base, ruta }) {
  const url = new URL(ruta, base)
  try {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(10_000) })
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status}`)
    }

    const lista = await respuesta.json()
    if (!Array.isArray(lista) || lista.length === 0) {
      throw new Error('la respuesta no contiene registros')
    }
    return { nombre, ruta, lista }
  } catch (error) {
    throw new Error(`No se pudo exportar ${nombre} desde ${url}. Comprueba que RMSTORE esté iniciado. ${error.message}`)
  }
}

// El sitio de S3 lee los archivos exportados desde su propio dominio.
process.env.VITE_API_URL = ''
process.env.VITE_CATALOGOS_API_URL = ''

try {
  // Comprueba ambos servicios antes de reemplazar un build existente.
  const catalogo = await Promise.all(fuentes.map(exportarLista))
  await build({
    root: fileURLToPath(raiz),
    mode: 'vitrina',
    build: { outDir: 'dist-vitrina' },
    plugins: [{
      name: 'aviso-vitrina',
      transformIndexHtml: () => [{
        tag: 'p',
        attrs: { class: 'alert alert-light text-center rounded-0 mb-0' },
        children: 'Vitrina pública con datos del catálogo exportado. Las compras y la administración se ejecutan en RMSTORE con Docker.',
        injectTo: 'body-prepend',
      }],
    }],
  })

  for (const { nombre, ruta, lista } of catalogo) {
    const archivo = new URL(ruta.slice(1), salida)
    await mkdir(new URL('./', archivo), { recursive: true })
    await writeFile(archivo, JSON.stringify(lista, null, 2) + '\n')
    console.log(`${nombre}: ${lista.length} registros exportados en dist-vitrina${ruta}`)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
