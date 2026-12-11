<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';
  import { claseRegion } from '../lib/regions.js';
  import { duracion, fechaCorta } from '../lib/formato.js';

  // Pestaña del turista: en un rango de fechas, que experiencias ocuparon mas los turistas
  // y cuales dieron mas provecho (horas de experiencia disfrutadas = personas x duracion).
  // Solo cuentan las reservas hechas por turistas.
  // toLocaleDateString('en-CA') da la fecha como año-mes-día en la hora local.
  const hoy = new Date();
  const haceUnMes = new Date(hoy.getTime() - 29 * 24 * 60 * 60 * 1000);
  let form = $state({ desde: haceUnMes.toLocaleDateString('en-CA'), hasta: hoy.toLocaleDateString('en-CA') });
  let resultado = $state(null);
  let cargando = $state(true);
  let error = $state('');
  let errores = $state({});

  async function ver() {
    errores = {};
    error = '';
    cargando = true;
    try {
      // URLSearchParams arma "?desde=...&hasta=..." y cuida los caracteres raros
      resultado = await api('/turista/ranking?' + new URLSearchParams(form));
    } catch (err) {
      errores = err.fields || {};
      error = err.message;
      resultado = null;
    } finally {
      cargando = false;
    }
  }

  onMount(ver);

  function enviar(e) {
    e.preventDefault();
    ver();
  }

  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
</script>

<div class="bar">
  <div>
    <h1>Ranking de experiencias</h1>
    <p class="sub">Qué experiencias eligieron más los turistas y cuáles dieron más provecho en las fechas que elijas.</p>
  </div>
</div>

<form class="form card rango" onsubmit={enviar}>
  <label>Desde
    <input type="date" bind:value={form.desde} required />
    {#if errores.desde}<span class="field-error">{errores.desde}</span>{/if}
  </label>
  <label>Hasta
    <input type="date" bind:value={form.hasta} required />
    {#if errores.hasta}<span class="field-error">{errores.hasta}</span>{/if}
  </label>
  <button class="btn" type="submit" disabled={cargando}>{cargando ? 'Buscando...' : 'Ver ranking'}</button>
</form>

{#if error && Object.keys(errores).length === 0}<p class="alert" role="alert">{error}</p>{/if}

{#if resultado}
  <p class="resumen">
    {#if resultado.totales.reservas === 0}
      No hubo reservas de turistas entre {fechaCorta(resultado.desde)} y {fechaCorta(resultado.hasta)}. Prueba con otro rango.
    {:else}
      Del {fechaCorta(resultado.desde)} al {fechaCorta(resultado.hasta)}: {plural(resultado.totales.reservas, 'reserva', 'reservas')} y {plural(resultado.totales.personas, 'persona', 'personas')}.
    {/if}
  </p>

  {#if resultado.totales.reservas > 0}
    <section class="bloque">
      <h2>Más ocupadas</h2>
      <p class="def">Las que reunieron más personas.</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th class="num">#</th><th>Experiencia</th><th>Ciudad</th><th>Categoría</th><th class="num">Personas</th><th class="num">Reservas</th></tr>
          </thead>
          <tbody>
            {#each resultado.masOcupadas as e, i (e.id)}
              <tr>
                <td class="num">{i + 1}</td>
                <td class="nombre">{e.name}</td>
                <td><span class="tag {claseRegion(e.region)}">{e.region}</span> {e.city}</td>
                <td>{e.category}</td>
                <td class="num">{e.personas}</td>
                <td class="num">{e.reservas}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    <section class="bloque">
      <h2>Más provecho</h2>
      <p class="def">Las que dieron más horas de experiencia: personas × duración.</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th class="num">#</th><th>Experiencia</th><th>Ciudad</th><th>Categoría</th><th>Cálculo</th><th class="num">Horas</th></tr>
          </thead>
          <tbody>
            {#each resultado.masProvecho as e, i (e.id)}
              <tr>
                <td class="num">{i + 1}</td>
                <td class="nombre">{e.name}</td>
                <td><span class="tag {claseRegion(e.region)}">{e.region}</span> {e.city}</td>
                <td>{e.category}</td>
                <td>{e.personas} {e.personas === 1 ? 'persona' : 'personas'} × {duracion(e.duration_minutes)}</td>
                <td class="num"><strong>{e.horas} h</strong></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  {/if}
{/if}

<style>
  .rango { grid-template-columns: 1fr; align-items: end; }
  @media (min-width: 48em) { .rango { grid-template-columns: 1fr 1fr auto; } }
  .rango .btn { justify-self: start; }

  .resumen { margin: 0 0 1rem; color: var(--ink); font: 800 1.35rem/1.25 var(--font-title); }
  .bloque { margin-bottom: 1.5rem; }
  .bloque h2 { margin-bottom: .25rem; }
  .def { margin: 0 0 .75rem; font-size: .9rem; }
</style>
