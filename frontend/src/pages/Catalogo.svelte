<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';
  import { claseRegion } from '../lib/regions.js';

  // Pantalla del usuario turista: elige una experiencia activa y registra su reserva.
  let experiencias = $state([]);
  let misReservas = $state([]);
  let cargando = $state(true);
  let error = $state('');
  let exito = $state('');
  let errores = $state({});
  let guardando = $state(false);
  // toLocaleDateString('en-CA') da la fecha de hoy como año-mes-día en la hora local
  let form = $state({ experienceId: '', people: 2, visitDate: new Date().toLocaleDateString('en-CA') });

  // La experiencia elegida, para mostrar su nombre en el formulario
  let elegida = $derived(experiencias.find((x) => x.id === form.experienceId));

  async function cargarMisReservas() {
    misReservas = await api('/turista/mis-reservas');
  }

  onMount(async () => {
    try {
      experiencias = await api('/turista/experiencias');
      await cargarMisReservas();
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  });

  function elegir(exp) {
    form.experienceId = exp.id;
    exito = '';
    errores = {};
  }

  async function reservar(e) {
    e.preventDefault();
    errores = {};
    error = '';
    exito = '';
    guardando = true;
    try {
      await api('/turista/reservas', { method: 'POST', body: form });
      exito = `Reserva registrada: ${form.people} ${Number(form.people) === 1 ? 'persona' : 'personas'} en "${elegida?.name}".`;
      form.experienceId = '';
      await cargarMisReservas();
    } catch (err) {
      errores = err.fields || {};
      error = err.message;
    } finally {
      guardando = false;
    }
  }
</script>

<div class="bar">
  <div>
    <h1>Elige tu experiencia</h1>
    <p class="sub">Escoge una experiencia, indica cuántas personas van y la fecha de la visita.</p>
  </div>
</div>

{#if error}<p class="alert" role="alert">{error}</p>{/if}
{#if exito}<p class="alert alert--ok" role="status">{exito}</p>{/if}

{#if cargando}
  <p class="estado">Cargando experiencias...</p>
{:else if experiencias.length === 0}
  <p class="estado">Por ahora no hay experiencias disponibles.</p>
{:else}
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Experiencia</th><th>Ciudad</th><th>Categoría</th><th>Duración</th><th class="num">Precio</th><th>Acciones</th></tr>
      </thead>
      <tbody>
        {#each experiencias as e (e.id)}
          <tr>
            <td class="nombre">{e.name}</td>
            <td><span class="tag {claseRegion(e.region)}">{e.region}</span> <span class="ciudad">{e.city}</span></td>
            <td>{e.category}</td>
            <td>{e.duration_minutes} min</td>
            <td class="num">${Number(e.price).toFixed(2)}</td>
            <td class="actions">
              <button class="btn {form.experienceId === e.id ? '' : 'btn--ghost'}" onclick={() => elegir(e)}>
                {form.experienceId === e.id ? 'Elegida' : 'Elegir'}
              </button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <form class="form card" style="margin-top: 1.25rem" onsubmit={reservar}>
    <p><strong>{elegida ? elegida.name : 'Primero elige una experiencia en la tabla.'}</strong></p>
    {#if errores.experienceId}<span class="field-error">{errores.experienceId}</span>{/if}
    <div class="grid-2">
      <label>Personas
        <input type="number" bind:value={form.people} min="1" max="50" required />
        {#if errores.people}<span class="field-error">{errores.people}</span>{/if}
      </label>
      <label>Fecha de la visita
        <input type="date" bind:value={form.visitDate} required />
        {#if errores.visitDate}<span class="field-error">{errores.visitDate}</span>{/if}
      </label>
    </div>
    <div class="actions">
      <button class="btn" type="submit" disabled={!elegida || guardando}>{guardando ? 'Reservando...' : 'Reservar'}</button>
    </div>
  </form>

  <h2 class="mis">Mis reservas</h2>
  {#if misReservas.length === 0}
    <p class="estado">Todavía no has reservado nada. Elige una experiencia arriba.</p>
  {:else}
    <div class="table-wrap">
      <table>
        <thead><tr><th>Fecha</th><th>Experiencia</th><th>Ciudad</th><th class="num">Personas</th></tr></thead>
        <tbody>
          {#each misReservas as r (r.id)}
            <tr>
              <td>{r.visit_date}</td>
              <td class="nombre">{r.experience}</td>
              <td>{r.city}</td>
              <td class="num">{r.people}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{/if}

<style>
  .mis { margin: 2rem 0 .75rem; color: var(--ink); font: 800 1.3rem/1.1 var(--font-title); }
</style>
