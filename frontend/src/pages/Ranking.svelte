<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';
  import { claseRegion, colorRegion } from '../lib/regions.js';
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

  // El ranking de personas y el de horas se miden contra el MAYOR de su propia lista
  let maxPersonas = $derived(Math.max(1, ...(resultado?.masOcupadas ?? []).map((e) => e.personas)));
  let maxMinutos = $derived(Math.max(1, ...(resultado?.masProvecho ?? []).map((e) => e.minutos)));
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
    <div class="grid-2">
      <section class="card">
        <h2>Más ocupadas</h2>
        <p class="def">Las que reunieron más personas.</p>
        <ol class="rank">
          {#each resultado.masOcupadas as e, i (e.id)}
            <li>
              <span class="rank__n">{i + 1}</span>
              <div class="rank__cuerpo">
                <p class="rank__nombre">{e.name}</p>
                <p class="rank__meta"><span class="tag {claseRegion(e.region)}">{e.region}</span> {e.city} · {e.category}</p>
                <div class="rank__barra"><span style="width: {(e.personas / maxPersonas) * 100}%; background: {colorRegion(e.region)}"></span></div>
                <p class="rank__valor"><strong>{plural(e.personas, 'persona', 'personas')}</strong> · {plural(e.reservas, 'reserva', 'reservas')}</p>
              </div>
            </li>
          {/each}
        </ol>
      </section>

      <section class="card">
        <h2>Más provecho</h2>
        <p class="def">Las que dieron más horas de experiencia: personas × duración.</p>
        <ol class="rank">
          {#each resultado.masProvecho as e, i (e.id)}
            <li>
              <span class="rank__n">{i + 1}</span>
              <div class="rank__cuerpo">
                <p class="rank__nombre">{e.name}</p>
                <p class="rank__meta"><span class="tag {claseRegion(e.region)}">{e.region}</span> {e.city} · {e.category}</p>
                <div class="rank__barra"><span style="width: {(e.minutos / maxMinutos) * 100}%; background: {colorRegion(e.region)}"></span></div>
                <p class="rank__valor"><strong>{e.horas} h</strong> · {e.personas} {e.personas === 1 ? 'persona' : 'personas'} × {duracion(e.duration_minutes)}</p>
              </div>
            </li>
          {/each}
        </ol>
      </section>
    </div>
  {/if}
{/if}

<style>
  .rango { grid-template-columns: 1fr; align-items: end; }
  @media (min-width: 48em) { .rango { grid-template-columns: 1fr 1fr auto; } }
  .rango .btn { justify-self: start; }

  .resumen { margin: 0 0 1rem; color: var(--ink); font: 800 1.35rem/1.25 var(--font-title); }
  .def { margin: 0 0 1rem; font-size: .9rem; }

  .rank { margin: 0; padding: 0; list-style: none; display: grid; gap: 1.1rem; }
  .rank li { display: grid; grid-template-columns: 2.2rem 1fr; gap: .75rem; align-items: start; }
  .rank__n { font: 800 1.6rem/1 var(--font-title); color: var(--ink); }
  .rank__cuerpo p { margin: 0; }
  .rank__nombre { font-weight: 700; color: var(--ink); }
  .rank__meta { font-size: .9rem; margin: .15rem 0 .4rem !important; }
  /* Barra con el mismo borde grueso y color de region que los graficos del Comparador */
  .rank__barra { height: .9rem; border: 2px solid var(--ink); background: #fff; }
  .rank__barra span { display: block; height: 100%; }
  .rank__valor { margin-top: .35rem !important; font-size: .95rem; color: var(--ink); }
</style>
