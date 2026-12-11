<script>
  import { claseRegion } from '../lib/regions.js';

  // filas: [{ city, region, valor, texto }]  ya vienen ORDENADAS (la primera es la que gana).
  // valor puede ser null (ciudad sin experiencias): se dibuja sin barra y con el texto "Sin datos".
  let { filas = [] } = $props();

  const W = 640;
  const FILA = 38;
  const ETIQ = 118;     // ancho reservado para el nombre de la ciudad
  const X0 = ETIQ + 8;  // donde empiezan las barras
  const LARGO = 330;    // largo máximo de una barra
  const ARR = 4;

  let tope = $derived(Math.max(1, ...filas.map((f) => f.valor ?? 0)));
  let alto = $derived(ARR + FILA * filas.length);
  // Regla de tres: el valor más grande ocupa LARGO pixeles y los demás en proporción
  let largo = $derived((v) => ((v ?? 0) / tope) * LARGO);

  function color(nombre) {
    const clave = claseRegion(nombre).replace('tag--', '');
    return clave ? `var(--${clave})` : '#888';
  }

  let resumen = $derived(filas.map((f) => `${f.city}: ${f.texto}`).join('. '));
</script>

<div class="lienzo">
<svg viewBox="0 0 {W} {alto}" role="img" aria-label="Ciudades ordenadas de la mejor a la peor. {resumen}">
  <line x1={X0} x2={X0} y1={ARR} y2={alto} class="eje" />

  {#each filas as f, i (f.city)}
    {@const y = ARR + FILA * i}
    <text x={ETIQ} y={y + 24} class="ciudad" class:primero={i === 0} text-anchor="end">{f.city}</text>
    {#if f.valor !== null}
      <rect x={X0} y={y + 8} width={largo(f.valor)} height="22" style="fill: {color(f.region)}" class="barra" />
    {/if}
    <text x={X0 + largo(f.valor) + 8} y={y + 24} class="valor" class:primero={i === 0}>{f.texto}</text>
  {/each}
</svg>
</div>

<style>
  /* En pantallas angostas el gráfico no se encoge: se desplaza de lado, como las tablas */
  .lienzo { overflow-x: auto; }
  svg { display: block; width: 100%; min-width: 560px; height: auto; max-width: 760px; }
  .eje { stroke: var(--ink); stroke-width: 2; }
  .barra { stroke: var(--ink); stroke-width: 2; }
  .ciudad { font: 600 15px var(--font-title); fill: var(--ink); }
  .valor { font: 500 14px var(--font-body); fill: var(--ink); }
  .ciudad.primero, .valor.primero { font-weight: 800; }
</style>
