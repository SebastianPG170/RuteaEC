<script>
  import { claseRegion } from '../lib/regions.js';

  // filas: [{ nombre, oferta, demanda, nota }]  (oferta y demanda son porcentajes de 0 a 100)
  // El gráfico NO guarda números propios: dibuja lo que manda el servidor, así que cambia
  // solo cuando entra una reserva o una experiencia nueva.
  let { filas = [] } = $props();

  const W = 640;
  const H = 300;
  const IZQ = 44;
  const DER = 12;
  const ARR = 28;
  const ABA = 64;
  const BARRA = 44;
  const alto = H - ARR - ABA;
  const ancho = W - IZQ - DER;

  // El eje llega hasta el múltiplo de 10 que cubre el valor más alto
  let tope = $derived(Math.max(10, Math.ceil(Math.max(0, ...filas.flatMap((f) => [f.oferta, f.demanda])) / 10) * 10));
  let paso = $derived(tope <= 40 ? 10 : 20);
  let marcas = $derived(Array.from({ length: Math.floor(tope / paso) + 1 }, (_, i) => i * paso));
  let grupo = $derived(ancho / Math.max(1, filas.length));

  // Regla de tres: un valor de 0 a tope se convierte en una altura en pixeles
  const base = ARR + alto;
  let y = $derived((v) => base - (v / tope) * alto);

  function color(nombre) {
    const clave = claseRegion(nombre).replace('tag--', '');
    return clave ? `var(--${clave})` : '#888';
  }

  let resumen = $derived(
    filas.map((f) => `${f.nombre}: oferta ${f.oferta}%, demanda ${f.demanda}%`).join('. ')
  );
</script>

<ul class="leyenda">
  <li><span class="muestra muestra--oferta"></span> Oferta (% de las experiencias)</li>
  <li><span class="muestra muestra--demanda"></span> Demanda (% de las personas reservadas)</li>
</ul>

<div class="lienzo">
<svg viewBox="0 0 {W} {H}" role="img" aria-label="Oferta contra demanda por región. {resumen}">
  <defs>
    <pattern id="rayas-reg" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="7" height="7" fill="#fff" />
      <line x1="0" y1="0" x2="0" y2="7" stroke="#000" stroke-width="2.2" />
    </pattern>
  </defs>

  {#each marcas as m (m)}
    <line x1={IZQ} x2={W - DER} y1={y(m)} y2={y(m)} class="rejilla" class:eje={m === 0} />
    <text x={IZQ - 8} y={y(m) + 4} class="marca" text-anchor="end">{m}%</text>
  {/each}

  {#each filas as f, i (f.nombre)}
    {@const cx = IZQ + grupo * i + grupo / 2}
    <rect x={cx - BARRA - 3} y={y(f.oferta)} width={BARRA} height={base - y(f.oferta)} fill="url(#rayas-reg)" class="barra" />
    <text x={cx - BARRA / 2 - 3} y={y(f.oferta) - 7} class="valor" text-anchor="middle">{f.oferta}%</text>

    <rect x={cx + 3} y={y(f.demanda)} width={BARRA} height={base - y(f.demanda)} style="fill: {color(f.nombre)}" class="barra" />
    <text x={cx + BARRA / 2 + 3} y={y(f.demanda) - 7} class="valor" text-anchor="middle">{f.demanda}%</text>

    <text x={cx} y={base + 22} class="region" text-anchor="middle">{f.nombre}</text>
    {#if f.nota}<text x={cx} y={base + 40} class="nota" text-anchor="middle">{f.nota}</text>{/if}
  {/each}
</svg>
</div>

<style>
  /* En pantallas angostas el gráfico no se encoge: se desplaza de lado, como las tablas */
  .lienzo { overflow-x: auto; }
  svg { display: block; width: 100%; min-width: 560px; height: auto; max-width: 760px; }
  .rejilla { stroke: var(--line); stroke-width: 1; }
  .rejilla.eje { stroke: var(--ink); stroke-width: 2; }
  .marca { font: 12px var(--font-body); fill: var(--text); }
  .barra { stroke: var(--ink); stroke-width: 2; }
  .valor { font: 800 14px var(--font-title); fill: var(--ink); }
  .region { font: 800 15px var(--font-title); fill: var(--ink); }
  .nota { font: 12px var(--font-body); fill: var(--text); }
  .leyenda { display: flex; flex-wrap: wrap; gap: .4rem 1.5rem; margin: 0 0 .75rem; padding: 0; list-style: none; font-size: .9rem; }
  .leyenda li { display: flex; align-items: center; gap: .5rem; }
  .muestra { display: inline-block; width: 1.4rem; height: 1rem; border: 2px solid var(--ink); flex: none; }
  .muestra--oferta { background: repeating-linear-gradient(45deg, #fff 0 4px, var(--ink) 4px 6px); }
  .muestra--demanda { background: linear-gradient(90deg, var(--costa) 33%, var(--sierra) 33% 66%, var(--amazonia) 66%); }
</style>
