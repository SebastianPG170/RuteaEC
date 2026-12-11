<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';
  import { claseRegion } from '../lib/regions.js';
  import RegionesVista from '../components/RegionesVista.svelte';
  import TendenciaVista from '../components/TendenciaVista.svelte';
  import GraficoCiudades from '../components/GraficoCiudades.svelte';

  // Las tres formas de comparar. Cada una pregunta algo distinto.
  const VISTAS = {
    ciudades: 'Por ciudad',
    regiones: 'Por región',
    tendencia: 'En el tiempo',
  };
  let vista = $state('ciudades');

  // Cada criterio dice qué campo se compara, si gana el mayor o el menor, y cómo se calcula.
  const CRITERIOS = {
    ocupada: {
      etiqueta: 'Más ocupada', campo: 'visitantes', mejor: 'mayor',
      formula: 'Suma de las personas de todas las reservas de sus experiencias activas.',
    },
    barata: {
      etiqueta: 'Más barata', campo: 'precioHora', mejor: 'menor',
      formula: 'Precio por hora = promedio de (precio ÷ horas) de sus experiencias activas. Gana el menor.',
    },
    aprovechamiento: {
      etiqueta: 'Mejor aprovechamiento', campo: 'aprovechamiento', mejor: 'mayor',
      formula: 'Aprovechamiento = personas reservadas ÷ número de experiencias activas. Mide cuánta demanda recibe cada experiencia que se ofrece.',
    },
  };

  let datos = $state({ ciudades: [], experiencias: [] });
  let criterio = $state('ocupada');
  let cargando = $state(true);
  let error = $state('');

  // Ordena una copia (sort cambiaría el arreglo original). Los nulos (ciudad sin experiencias) van al final.
  function ordenar(ciudades, clave) {
    const { campo, mejor } = CRITERIOS[clave];
    return [...ciudades].sort((a, b) => {
      const x = a[campo];
      const y = b[campo];
      if (x === null && y === null) return a.city.localeCompare(b.city);
      if (x === null) return 1;
      if (y === null) return -1;
      return (mejor === 'mayor' ? y - x : x - y) || a.city.localeCompare(b.city);
    });
  }

  function dinero(v) {
    return v === null ? '—' : '$' + v.toFixed(2);
  }

  function mostrar(c, clave) {
    const v = c[CRITERIOS[clave].campo];
    if (v === null) return 'Sin datos';
    if (clave === 'barata') return dinero(v) + ' / h';
    if (clave === 'aprovechamiento') return `${v.toFixed(1)} por experiencia`;
    return `${v} ${v === 1 ? 'persona' : 'personas'}`;
  }

  let ordenadas = $derived(ordenar(datos.ciudades, criterio));
  let maximo = $derived(Math.max(1, ...datos.ciudades.map((c) => c[CRITERIOS[criterio].campo] ?? 0)));
  // Lo que dibuja el gráfico: la misma lista ordenada de la tabla, con el valor y el texto de cada ciudad
  let filasGrafico = $derived(
    ordenadas.map((c) => ({
      city: c.city,
      region: c.region,
      valor: c[CRITERIOS[criterio].campo],
      texto: mostrar(c, criterio),
    }))
  );
  let masReservadas = $derived(datos.experiencias.filter((e) => e.visitantes > 0).slice(0, 5));
  let sinReservas = $derived(datos.experiencias.filter((e) => e.visitantes === 0));

  onMount(async () => {
    try {
      datos = await api('/core/comparador');
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  });
</script>

<div class="bar">
  <div>
    <h1>Comparador</h1>
    <p class="sub">El core compara la oferta (experiencias) contra la demanda (reservas).</p>
  </div>
</div>

<div class="vistas" role="group" aria-label="Tipo de comparación">
  {#each Object.entries(VISTAS) as [clave, etiqueta] (clave)}
    <button class="vista" class:activa={vista === clave} aria-pressed={vista === clave} onclick={() => (vista = clave)}>{etiqueta}</button>
  {/each}
</div>

{#if vista === 'regiones'}
  <RegionesVista />
{:else if vista === 'tendencia'}
  <TendenciaVista />
{:else}
{#if error}<p class="alert" role="alert">{error}</p>{/if}

{#if cargando}
  <p class="estado">Calculando comparación...</p>
{:else}
  <div class="segmentos" role="group" aria-label="Criterio de comparación">
    {#each Object.entries(CRITERIOS) as [clave, c] (clave)}
      <button class="btn btn--ghost" class:activo={criterio === clave} aria-pressed={criterio === clave} onclick={() => (criterio = clave)}>{c.etiqueta}</button>
    {/each}
  </div>

  <p class="formula card">{CRITERIOS[criterio].formula}</p>

  <section class="card">
    <h2>{CRITERIOS[criterio].etiqueta}: ciudades de mejor a peor</h2>
    <GraficoCiudades filas={filasGrafico} />
  </section>

  <div class="table-wrap">
    <table>
      <thead>
        <tr><th class="num">#</th><th>Ciudad</th><th class="num">Experiencias</th><th class="num">Personas</th><th class="num">Precio / h</th><th class="num">Aprovechamiento</th><th>{CRITERIOS[criterio].etiqueta}</th></tr>
      </thead>
      <tbody>
        {#each ordenadas as c, i (c.id)}
          <tr>
            <td class="num">{i + 1}</td>
            <td class="nombre">{c.city} <span class="tag {claseRegion(c.region)}">{c.region}</span></td>
            <td class="num">{c.experiencias}</td>
            <td class="num">{c.visitantes}</td>
            <td class="num">{dinero(c.precioHora)}</td>
            <td class="num">{c.aprovechamiento === null ? '—' : c.aprovechamiento.toFixed(1)}</td>
            <td>
              <div class="medida" title={mostrar(c, criterio)}>
                <span class="medida__barra"><span class="medida__relleno {claseRegion(c.region)}" style="width: {((c[CRITERIOS[criterio].campo] ?? 0) / maximo) * 100}%"></span></span>
                <span class="medida__texto">{mostrar(c, criterio)}</span>
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="grid-2 listas">
    <section class="card">
      <h2>Experiencias más reservadas</h2>
      {#if masReservadas.length === 0}
        <p class="estado">Todavía no hay reservas.</p>
      {:else}
        <ol>
          {#each masReservadas as e (e.id)}
            <li><strong>{e.name}</strong> ({e.city}) · {e.visitantes} {e.visitantes === 1 ? 'persona' : 'personas'}</li>
          {/each}
        </ol>
      {/if}
    </section>
    <section class="card">
      <h2>Oferta sin demanda</h2>
      {#if sinReservas.length === 0}
        <p class="estado">Todas las experiencias activas tienen reservas.</p>
      {:else}
        <ul>
          {#each sinReservas as e (e.id)}
            <li><strong>{e.name}</strong> ({e.city})</li>
          {/each}
        </ul>
      {/if}
    </section>
  </div>
{/if}
{/if}
