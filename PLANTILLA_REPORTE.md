# Plantilla: reporte (consulta + pantalla, con opcion de imprimir o descargar)

Un reporte = una consulta con filtros + una pantalla con una tabla (+ botones si lo piden).
Las plantillas estan **comentadas** en estos archivos. Quita los comentarios y cambia solo lo necesario:

| Paso | Archivo | Que hay |
|---|---|---|
| 1 | `backend/models/coreModel.js` | metodo `reporte(desde, hasta)` con las 4 variantes de agrupacion en los comentarios |
| 2 | `backend/controllers/coreController.js` | metodo `reporte` que lee `?desde=` y `?hasta=` y valida las fechas |
| 3 | `backend/routes/index.js` | `router.get('/core/reporte', core.reporte)` |
| 4 | `frontend/src/App.svelte` | tres lineas comentadas: importar, enlace del menu y ruta |
| 4 | `frontend/src/pages/Reporte.svelte` | **archivo nuevo**: copia el codigo de abajo |

## Que cambiar segun lo que pidan

| Si piden... | Cambia en el SQL (paso 1) |
|---|---|
| Por **region** | `FROM regions r LEFT JOIN cities c ... LEFT JOIN experiences e ...`, `r.name AS grupo`, `GROUP BY r.name` |
| Por **ciudad** | `FROM cities c LEFT JOIN experiences e ...`, `c.name AS grupo`, `GROUP BY c.name` |
| Por **categoria** | `FROM categories cat LEFT JOIN experiences e ON e.category_id = cat.id`, `cat.name`, `GROUP BY cat.name` |
| Por **mes** | `FROM reservations rs WHERE rs.visit_date BETWEEN $1 AND $2`, `TO_CHAR(DATE_TRUNC('month', rs.visit_date), 'YYYY-MM') AS grupo`, `GROUP BY 1 ORDER BY 1` |
| Otra **medida** | `COUNT(rs.id)` = reservas, `SUM(rs.people)` = personas, `COUNT(DISTINCT e.id)` = experiencias, `ROUND(AVG(e.price), 2)` = precio promedio |
| Solo **activas** | agrega `AND e.active` en el `ON` del JOIN de experiencias (no en un WHERE) |

Si cambias la medida o los nombres de columna del SELECT, cambia tambien las columnas de la tabla en la pantalla (`d.reservas`, `d.personas`).

## Pantalla: `frontend/src/pages/Reporte.svelte`

```svelte
<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';

  let filas = $state([]);
  let cargando = $state(true);
  let error = $state('');
  let desde = $state('');   // vacio = sin filtro
  let hasta = $state('');

  async function cargar() {
    cargando = true;
    error = '';
    try {
      const filtro = new URLSearchParams();
      if (desde) filtro.set('desde', desde);
      if (hasta) filtro.set('hasta', hasta);
      const texto = filtro.toString();
      filas = await api('/core/reporte' + (texto ? `?${texto}` : ''));
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  }
  onMount(cargar);

  // --- OPCIONAL: descargar CSV (borra esta funcion y su boton si solo piden pantalla) ---
  function descargarCsv() {
    const lineas = [['Grupo', 'Reservas', 'Personas'], ...filas.map((d) => [d.grupo, d.reservas, d.personas])];
    const texto = lineas.map((l) => l.join(',')).join('\n');
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv' }));
    enlace.download = 'reporte.csv';
    enlace.click();
  }
</script>

<div class="bar">
  <div>
    <h1>Reporte</h1>
    <p class="sub">Reservas y personas por grupo.</p>
  </div>
</div>

{#if error}<p class="alert" role="alert">{error}</p>{/if}

<!-- Filtro de fechas (borra este formulario si no piden filtrar) -->
<form class="form card" onsubmit={(e) => { e.preventDefault(); cargar(); }}>
  <div class="grid-2">
    <label>Desde <input type="date" bind:value={desde} /></label>
    <label>Hasta <input type="date" bind:value={hasta} /></label>
  </div>
  <div class="actions"><button class="btn" type="submit">Ver reporte</button></div>
</form>

{#if cargando}
  <p class="estado">Cargando reporte...</p>
{:else if filas.length === 0}
  <p class="estado">No hay datos para ese rango.</p>
{:else}
  <div class="table-wrap">
    <table>
      <thead><tr><th>Grupo</th><th class="num">Reservas</th><th class="num">Personas</th></tr></thead>
      <tbody>
        {#each filas as d (d.grupo)}
          <tr><td class="nombre">{d.grupo}</td><td class="num">{d.reservas}</td><td class="num">{d.personas}</td></tr>
        {/each}
      </tbody>
    </table>
  </div>

  <!-- OPCIONAL: botones de salida. Deja solo el que pidan. -->
  <div class="actions">
    <button class="btn" onclick={() => window.print()}>Imprimir / Guardar PDF</button>
    <button class="btn btn--ghost" onclick={descargarCsv}>Descargar CSV</button>
  </div>
{/if}
```

## Solo pantalla, imprimir o descargar

| Pidan... | Que dejas |
|---|---|
| **Solo en pantalla** | La tabla. Borra la funcion `descargarCsv` y el bloque de botones. |
| **Imprimir** | El boton `window.print()`. En el dialogo del navegador eliges "Guardar como PDF". |
| **Descargar** | La funcion `descargarCsv` y su boton. Cambia los titulos de la primera linea y los campos `d.xxx` para que coincidan con tu SELECT. |
| **Sin filtro de fechas** | Borra el `<form>` y las variables `desde` y `hasta`; el reporte usa todo el rango. |

## Comprobar
1. SQL: pruebalo primero en Supabase (cambia `$1` y `$2` por fechas entre comillas).
2. Backend: con sesion iniciada abre `/api/core/reporte` y `/api/core/reporte?desde=2026-11-01&hasta=2026-11-30`.
3. Pantalla: Ctrl+Shift+R despues del deploy.

## Errores tipicos
- Nombre distinto entre modelo, controlador y ruta (`reporte`), con mayusculas.
- Olvidar la coma entre metodos del objeto.
- Cambiar el SELECT y no las columnas de la tabla (`d.grupo`, `d.reservas`...).
- Olvidar importar la pantalla en `App.svelte` o su rama `{:else if ...}`.
