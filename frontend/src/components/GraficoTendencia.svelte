<script>
  import { claseRegion } from '../lib/regions.js';

  // filas: [{ city, region, anteriores, ultimos, etiqueta }]
  // Dos barras por ciudad: los 30 días anteriores (rayada) y los últimos 30 días (color de la región).
  let { filas = [] } = $props();

  const W = 700;
  const FILA = 50;
  const ETIQ = 118;      // ancho reservado para el nombre de la ciudad
  const X0 = ETIQ + 8;   // donde empiezan las barras
  const LARGO = 340;     // largo máximo de una barra
  const ARR = 6;

  let tope = $derived(Math.max(1, ...filas.flatMap((f) => [f.anteriores, f.ultimos])));
  let alto = $derived(ARR + FILA * filas.length);
  // Regla de tres: personas -> largo de la barra
  let largo = $derived((v) => (v / tope) * LARGO);

  function color(nombre) {
    const clave = claseRegion(nombre).replace('tag--', '');
    return clave ? `var(--${clave})` : '#888';
  }

  let resumen = $derived(
    filas.map((f) => `${f.city}: antes ${f.anteriores}, ahora ${f.ultimos}`).join('. ')
  );
</script>

<ul class="leyenda">
  <li><span class="muestra muestra--antes"></span> 30 días anteriores</li>
  <li><span class="muestra muestra--ahora"></span> Últimos 30 días</li>
</ul>

<div class="lienzo">
<svg viewBox="0 0 {W} {alto}" role="img" aria-label="Personas por ciudad: 30 días anteriores contra últimos 30 días. {resumen}">
  <defs>
    <pattern id="rayas-tie" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="7" height="7" fill="#fff" />
      <line x1="0" y1="0" x2="0" y2="7" stroke="#000" stroke-width="2.2" />
    </pattern>
  </defs>

  <line x1={X0} x2={X0} y1={ARR} y2={alto} class="eje" />

  {#each filas as f, i (f.city)}
    {@const y = ARR + FILA * i}
    <text x={ETIQ} y={y + 28} class="ciudad" text-anchor="end">{f.city}</text>

    <rect x={X0} y={y + 6} width={Math.max(0, largo(f.anteriores))} height="15" fill="url(#rayas-tie)" class="barra" />
    <text x={X0 + largo(f.anteriores) + 8} y={y + 18} class="valor">{f.anteriores}</text>

    <rect x={X0} y={y + 24} width={Math.max(0, largo(f.ultimos))} height="15" style="fill: {color(f.region)}" class="barra" />
    <text x={X0 + largo(f.ultimos) + 8} y={y + 36} class="valor">{f.ultimos}</text>

    <text x={X0 + LARGO + 44} y={y + 28} class="estado">{f.etiqueta}</text>
  {/each}
</svg>
</div>

<style>
  /* En pantallas angostas el gráfico no se encoge: se desplaza de lado, como las tablas */
  .lienzo { overflow-x: auto; }
  svg { display: block; width: 100%; min-width: 560px; height: auto; max-width: 760px; }
  .eje { stroke: var(--ink); stroke-width: 2; }
  .barra { stroke: var(--ink); stroke-width: 2; }
  .ciudad { font: 800 15px var(--font-title); fill: var(--ink); }
  .valor { font: 800 13px var(--font-title); fill: var(--ink); }
  .estado { font: 800 14px var(--font-body); fill: var(--ink); }
  .leyenda { display: flex; flex-wrap: wrap; gap: .4rem 1.5rem; margin: 0 0 .75rem; padding: 0; list-style: none; font-size: .9rem; }
  .leyenda li { display: flex; align-items: center; gap: .5rem; }
  .muestra { display: inline-block; width: 1.4rem; height: 1rem; border: 2px solid var(--ink); flex: none; }
  .muestra--antes { background: repeating-linear-gradient(45deg, #fff 0 4px, var(--ink) 4px 6px); }
  .muestra--ahora { background: linear-gradient(90deg, var(--costa) 33%, var(--sierra) 33% 66%, var(--amazonia) 66%); }
</style>
