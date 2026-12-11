<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';
  import { claseRegion } from '../lib/regions.js';
  import GraficoTendencia from './GraficoTendencia.svelte';

  // El servidor manda el estado (sube, baja, igual, nueva, sin); aquí se traduce a texto y símbolo.
  const ESTADOS = {
    sube: { texto: 'Sube', simbolo: '▲' },
    baja: { texto: 'Baja', simbolo: '▼' },
    igual: { texto: 'Igual', simbolo: '=' },
    nueva: { texto: 'Demanda nueva', simbolo: '▲' },
    sin: { texto: 'Sin reservas', simbolo: '–' },
  };

  let ciudades = $state([]);
  let cargando = $state(true);
  let error = $state('');

  // De la que más crece a la que más cae. Ordena una copia para no tocar el arreglo original.
  let ordenadas = $derived(
    [...ciudades].sort((a, b) => b.cambio - a.cambio || a.city.localeCompare(b.city))
  );
  let hayReservas = $derived(ciudades.some((c) => c.ultimos > 0 || c.anteriores > 0));

  // Texto corto para el gráfico: el porcentaje si se puede sacar, y si no el nombre del estado
  function porcentajeTexto(c) {
    if (c.porcentaje === null) return ESTADOS[c.estado].texto;
    return c.porcentaje > 0 ? `+${c.porcentaje}%` : `${c.porcentaje}%`.replace('-', '−');
  }

  function cambioTexto(c) {
    const n = c.cambio > 0 ? `+${c.cambio}` : `${c.cambio}`.replace('-', '−');
    if (c.porcentaje === null) return n;
    const p = c.porcentaje > 0 ? `+${c.porcentaje}` : `${c.porcentaje}`.replace('-', '−');
    return `${n} (${p}%)`;
  }

  // Lo que dibuja el gráfico, en el mismo orden que la tabla
  let filas = $derived(
    ordenadas.map((c) => ({
      city: c.city,
      region: c.region,
      anteriores: c.anteriores,
      ultimos: c.ultimos,
      etiqueta: `${ESTADOS[c.estado].simbolo} ${porcentajeTexto(c)}`,
    }))
  );

  onMount(async () => {
    try {
      ciudades = (await api('/core/tendencia')).ciudades;
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  });
</script>

{#if error}<p class="alert" role="alert">{error}</p>{/if}

{#if cargando}
  <p class="estado">Calculando comparación...</p>
{:else}
  <p class="formula card">
    Compara las personas de los últimos 30 días con las de los 30 días anteriores, según la fecha de visita de cada reserva.
    Las reservas con fecha futura todavía no cuentan. Una ciudad sin demanda antes aparece como "Demanda nueva" porque no se puede sacar porcentaje de cero.
  </p>

  {#if !hayReservas}
    <p class="estado">Todavía no hay reservas en los últimos 60 días. Registra una en Reservas.</p>
  {:else}
    <section class="card">
      <h2>Personas por ciudad: antes y ahora</h2>
      <GraficoTendencia {filas} />
    </section>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th class="num">#</th>
            <th>Ciudad</th>
            <th class="num">Últimos 30 días</th>
            <th class="num">30 días anteriores</th>
            <th class="num">Cambio</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {#each ordenadas as c, i (c.id)}
            <tr>
              <td class="num">{i + 1}</td>
              <td class="nombre">{c.city} <span class="tag {claseRegion(c.region)}">{c.region}</span></td>
              <td class="num">{c.ultimos}</td>
              <td class="num">{c.anteriores}</td>
              <td class="num">{cambioTexto(c)}</td>
              <td><strong>{ESTADOS[c.estado].simbolo} {ESTADOS[c.estado].texto}</strong></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{/if}
