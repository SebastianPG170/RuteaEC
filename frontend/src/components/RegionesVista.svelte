<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';
  import { claseRegion } from '../lib/regions.js';
  import GraficoRegiones from './GraficoRegiones.svelte';

  // La lectura (falta / sobra / equilibrada) la calcula el servidor; aquí solo se escribe en español.
  const LECTURAS = {
    falta: 'Falta oferta',
    sobra: 'Sobra oferta',
    equilibrada: 'Equilibrada',
  };

  let regiones = $state([]);
  let cargando = $state(true);
  let error = $state('');

  let hayDemanda = $derived(regiones.some((r) => r.visitantes > 0));
  // La región donde más se separan oferta y demanda es la más interesante de contar
  let masDesbalanceada = $derived(
    [...regiones].sort((a, b) => Math.abs(b.brecha) - Math.abs(a.brecha))[0]
  );

  // Lo que dibuja el gráfico: los mismos números que la tabla, listos para barras
  let filas = $derived(
    regiones.map((r) => ({
      nombre: r.region,
      oferta: r.ofertaPct,
      demanda: r.demandaPct,
      nota: hayDemanda ? `${LECTURAS[r.lectura]} (${signo(r.brecha)} pts)` : '',
    }))
  );

  function signo(n) {
    return n > 0 ? `+${n}` : `${n}`.replace('-', '−');
  }

  onMount(async () => {
    try {
      regiones = (await api('/core/regiones')).regiones;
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
    Oferta = qué porcentaje de las experiencias activas está en la región. Demanda = qué porcentaje de las personas reservadas fue a esa región.
    Si la demanda supera a la oferta por más de 5 puntos, falta oferta; si la oferta supera a la demanda por más de 5 puntos, sobra.
  </p>

  {#if hayDemanda && masDesbalanceada}
    <p class="hallazgo">
      {masDesbalanceada.region} tiene el {masDesbalanceada.ofertaPct}% de la oferta y recibe el {masDesbalanceada.demandaPct}% de la demanda.
    </p>
  {/if}

  {#if hayDemanda}
    <section class="card">
      <h2>Oferta contra demanda por región</h2>
      <GraficoRegiones {filas} />
    </section>
  {/if}

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Región</th>
          <th class="num">Ciudades</th>
          <th class="num">Experiencias</th>
          <th class="num">Personas</th>
          <th>% de la oferta</th>
          <th>% de la demanda</th>
          <th>Lectura</th>
        </tr>
      </thead>
      <tbody>
        {#each regiones as r (r.id)}
          <tr>
            <td class="nombre"><span class="tag {claseRegion(r.region)}">{r.region}</span></td>
            <td class="num">{r.ciudades}</td>
            <td class="num">{r.experiencias}</td>
            <td class="num">{r.visitantes}</td>
            <td>
              <div class="medida">
                <span class="medida__barra"><span class="medida__relleno" style="width: {r.ofertaPct}%"></span></span>
                <span class="medida__texto">{r.ofertaPct}%</span>
              </div>
            </td>
            <td>
              <div class="medida">
                <span class="medida__barra"><span class="medida__relleno {claseRegion(r.region)}" style="width: {r.demandaPct}%"></span></span>
                <span class="medida__texto">{r.demandaPct}%</span>
              </div>
            </td>
            <td>
              {#if hayDemanda}
                <strong>{LECTURAS[r.lectura]}</strong> ({signo(r.brecha)} pts)
              {:else}
                Sin reservas
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
