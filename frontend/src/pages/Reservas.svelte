<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';

  let reservas = $state([]);
  let experiencias = $state([]);
  // toLocaleDateString('en-CA') da la fecha de hoy como año-mes-día en la hora local
  let form = $state({ experienceId: '', people: 2, visitDate: new Date().toLocaleDateString('en-CA') });
  let errores = $state({});
  let error = $state('');
  let cargando = $state(true);

  async function cargar() {
    reservas = await api('/reservations');
  }

  onMount(async () => {
    try {
      const todas = await api('/experiences');
      experiencias = todas.filter((x) => x.active);
      await cargar();
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  });

  async function crear(e) {
    e.preventDefault();
    errores = {};
    error = '';
    try {
      await api('/reservations', { method: 'POST', body: form });
      await cargar();
    } catch (err) {
      errores = err.fields || {};
      error = err.message;
    }
  }

  async function borrar(r) {
    if (!confirm(`¿Borrar la reserva de ${r.people} personas en "${r.experience}"?`)) return;
    error = '';
    try {
      await api(`/reservations/${r.id}`, { method: 'DELETE' });
      reservas = reservas.filter((x) => x.id !== r.id);
    } catch (err) {
      error = err.message;
    }
  }
</script>

<div class="bar">
  <div>
    <h1>Reservas</h1>
    <p class="sub">La demanda que el core compara contra las experiencias.</p>
  </div>
</div>

{#if error}<p class="alert" role="alert">{error}</p>{/if}

<form class="form card" onsubmit={crear}>
  <label>Experiencia
    <select bind:value={form.experienceId} required>
      <option value="">Elige una experiencia</option>
      {#each experiencias as x (x.id)}
        <option value={x.id}>{x.name} · {x.city}</option>
      {/each}
    </select>
    {#if errores.experienceId}<span class="field-error">{errores.experienceId}</span>{/if}
  </label>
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
  <div class="actions"><button class="btn" type="submit">Registrar reserva</button></div>
</form>

{#if cargando}
  <p class="estado">Cargando reservas...</p>
{:else if reservas.length === 0}
  <p class="estado">Todavía no hay reservas. Registra la primera arriba.</p>
{:else}
  <div class="table-wrap">
    <table>
      <thead><tr><th>Fecha</th><th>Experiencia</th><th>Ciudad</th><th class="num">Personas</th><th>Acciones</th></tr></thead>
      <tbody>
        {#each reservas as r (r.id)}
          <tr>
            <td>{r.visit_date}</td>
            <td class="nombre">{r.experience}</td>
            <td>{r.city}</td>
            <td class="num">{r.people}</td>
            <td class="actions"><button class="btn btn--danger" onclick={() => borrar(r)}>Borrar</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
