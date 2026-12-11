<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';
  import { claseRegion } from '../lib/regions.js';

  // Planificador por tiempo (pantalla del turista): dice cuanto tiempo tiene y que le gusta,
  // y el backend devuelve, por ciudad, el plan que mas tiempo llena.
  let categorias = $state([]); // nombres de categorias que existen en experiencias activas
  let form = $state({ horas: 4, people: 2, presupuesto: '', categorias: [] });
  let resultado = $state(null);
  let cargando = $state(true);
  let calculando = $state(false);
  let error = $state('');
  let errores = $state({});

  onMount(async () => {
    try {
      const activas = await api('/turista/experiencias');
      // new Set quita repetidas; sort las deja en orden alfabetico
      categorias = [...new Set(activas.map((e) => e.category))].sort((a, b) => a.localeCompare(b));
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  });

  async function armar(e) {
    e.preventDefault();
    errores = {};
    error = '';
    calculando = true;
    try {
      resultado = await api('/turista/plan', { method: 'POST', body: form });
    } catch (err) {
      errores = err.fields || {};
      error = err.message;
      resultado = null;
    } finally {
      calculando = false;
    }
  }

  // 150 -> "2 h 30 min", 60 -> "1 h", 45 -> "45 min"
  function duracion(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h} h` : `${h} h ${m} min`;
  }

  function dinero(v) {
    return '$' + v.toFixed(2);
  }

  // Color de la region, el mismo de las etiquetas y de los graficos
  function color(region) {
    const clave = claseRegion(region).replace('tag--', '');
    return clave ? `var(--${clave})` : 'var(--ink)';
  }
</script>

<div class="bar">
  <div>
    <h1>Arma tu plan</h1>
    <p class="sub">Dinos cuánto tiempo tienes y qué te gusta. Te mostramos en qué ciudad lo aprovechas mejor.</p>
  </div>
</div>

{#if error}<p class="alert" role="alert">{error}</p>{/if}

{#if cargando}
  <p class="estado">Cargando...</p>
{:else}
  <form class="form card" onsubmit={armar}>
    <div class="datos">
      <label>Horas disponibles
        <input type="number" bind:value={form.horas} min="0.25" max="24" step="0.25" required />
        {#if errores.horas}<span class="field-error">{errores.horas}</span>{/if}
      </label>
      <label>Personas
        <input type="number" bind:value={form.people} min="1" max="50" required />
        {#if errores.people}<span class="field-error">{errores.people}</span>{/if}
      </label>
      <label>Presupuesto total
        <input type="number" bind:value={form.presupuesto} min="1" step="0.01" placeholder="Opcional (sin tope)" />
        {#if errores.presupuesto}<span class="field-error">{errores.presupuesto}</span>{/if}
      </label>
    </div>

    <fieldset class="gustos">
      <legend>Qué te gusta <span class="opcional">(si no eliges ninguna, miramos todas)</span></legend>
      <div class="chips">
        {#each categorias as c (c)}
          <label class="chip">
            <input type="checkbox" value={c} bind:group={form.categorias} />
            <span>{c}</span>
          </label>
        {/each}
      </div>
      {#if errores.categorias}<span class="field-error">{errores.categorias}</span>{/if}
    </fieldset>

    <div class="actions">
      <button class="btn" type="submit" disabled={calculando}>{calculando ? 'Armando...' : 'Armar mi plan'}</button>
    </div>
  </form>

  {#if resultado}
    {#if resultado.planes.length === 0}
      <p class="estado">Ninguna experiencia cabe con ese tiempo, esas categorías y ese presupuesto. Prueba con más horas, quita una categoría o sube el presupuesto.</p>
    {:else}
      <p class="resumen">
        Con {duracion(resultado.minutosDisponibles)} y {resultado.personas} {resultado.personas === 1 ? 'persona' : 'personas'}, esto es lo que mejor alcanzas a hacer:
      </p>

      {#each resultado.planes as p, i (p.city)}
        <section class="card plan" class:plan--mejor={i === 0}>
          <header class="plan__cab">
            <h2>{p.city} <span class="tag {claseRegion(p.region)}">{p.region}</span></h2>
            <p class="plan__pct"><strong>{p.aprovechamiento}%</strong> del tiempo{#if i === 0}{' · mejor opción'}{/if}</p>
          </header>

          <div class="tiempo" role="img" aria-label="{duracion(p.minutos)} ocupados de {duracion(resultado.minutosDisponibles)} en {p.city}">
            {#each p.experiencias as e (e.id)}
              <span class="seg" style="flex: {e.duration_minutes} 1 0; background: {color(p.region)}" title={e.name}></span>
            {/each}
            {#if p.minutosLibres > 0}<span class="libre" style="flex: {p.minutosLibres} 1 0"></span>{/if}
          </div>
          <p class="plan__tiempo">
            {duracion(p.minutos)} de {duracion(resultado.minutosDisponibles)}
            {#if p.minutosLibres > 0}· te quedan {duracion(p.minutosLibres)} libres{:else}· no te sobra tiempo{/if}
          </p>

          <ul class="plan__lista">
            {#each p.experiencias as e (e.id)}
              <li>
                <span class="plan__nombre">{e.name}</span>
                <span class="plan__meta">{e.category} · {duracion(e.duration_minutes)}</span>
                <span class="plan__precio">{dinero(e.price)}</span>
              </li>
            {/each}
          </ul>

          <p class="plan__costo">
            <strong>{dinero(p.costoPorPersona)}</strong> por persona
            {#if resultado.personas > 1}· <strong>{dinero(p.costoTotal)}</strong> en total{/if}
          </p>
        </section>
      {/each}

      <p class="nota">Para reservar, ve a <a href="#/catalogo">Elegir experiencia</a>.</p>
    {/if}
  {/if}
{/if}

<style>
  .datos { display: grid; gap: 1rem; align-items: end; }
  @media (min-width: 48em) { .datos { grid-template-columns: 1fr 1fr 1.4fr; } }
  .opcional { font-weight: 400; color: var(--text); font-size: .9rem; }

  .gustos { margin: 0; padding: 0; border: 0; min-width: 0; }
  .gustos legend { padding: 0; margin-bottom: .5rem; font-weight: 700; color: var(--ink); }
  .chips { display: flex; flex-wrap: wrap; gap: .5rem; }
  /* Cada categoria es un boton de dos estados: vacio = no, negro = si */
  .chip { display: block; font-weight: 700; cursor: pointer; }
  .chip input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .chip span { display: block; padding: .45rem .9rem; border: 2px solid var(--ink); border-radius: 999px; background: #fff; color: var(--ink); }
  .chip input:checked + span { background: var(--ink); color: #fff; }
  .chip input:focus-visible + span { outline: 3px solid var(--azul); outline-offset: 2px; }

  .resumen { margin: 1.5rem 0 1rem; color: var(--ink); font: 800 1.35rem/1.25 var(--font-title); }

  .plan--mejor { border-left: 6px solid var(--amarillo); }
  .plan__cab { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .25rem 1rem; margin-bottom: .9rem; }
  .plan__cab h2 { margin: 0; }
  .plan__pct { margin: 0; color: var(--ink); }

  /* Barra de tiempo: un tramo por experiencia (ancho = su duracion) y, rayado, el tiempo que sobra */
  .tiempo { display: flex; height: 1.5rem; border: 2px solid var(--ink); background: #fff; overflow: hidden; }
  .seg { border-right: 2px solid var(--ink); }
  .seg:last-child { border-right: 0; }
  .libre { background: repeating-linear-gradient(45deg, #fff 0 4px, var(--ink) 4px 6px); }
  .plan__tiempo { margin: .4rem 0 1rem; font-size: .9rem; }

  .plan__lista { margin: 0 0 1rem; padding: 0; list-style: none; }
  .plan__lista li { display: grid; grid-template-columns: 1fr auto; gap: 0 1rem; padding: .55rem 0; border-top: 1px solid var(--line); }
  .plan__nombre { font-weight: 700; color: var(--ink); }
  .plan__meta { grid-column: 1; font-size: .9rem; }
  .plan__precio { grid-column: 2; grid-row: 1 / span 2; align-self: center; font-variant-numeric: tabular-nums; font-weight: 700; color: var(--ink); }
  .plan__costo { margin: 0; color: var(--ink); }
  .nota { margin: 0 0 1.5rem; }
</style>
