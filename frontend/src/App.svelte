<script>
  import { auth, cargarSesion, cerrarSesion } from './lib/auth.svelte.js';
  import Login from './pages/Login.svelte';
  import Experiencias from './pages/Experiencias.svelte';
  import ExperienciaForm from './pages/ExperienciaForm.svelte';
  import Ciudades from './pages/Ciudades.svelte';
  import Reservas from './pages/Reservas.svelte';
  import Comparador from './pages/Comparador.svelte';
  import Catalogo from './pages/Catalogo.svelte';
  import Plan from './pages/Plan.svelte';
  import Ranking from './pages/Ranking.svelte';
  // PLANTILLA DE REPORTE (comentada), paso 4a de 4: importar la pantalla (ver PLANTILLA_REPORTE.md)
  // import Reporte from './pages/Reporte.svelte';

  // Router por hash: la ruta es lo que va después del #
  let ruta = $state(location.hash.slice(1) || '/experiencias');
  // El usuario turista solo ve el catalogo y el planificador; el administrador ve todo el panel
  let esTurista = $derived(auth.admin?.role === 'turista');
  let idEditar = $derived(ruta.match(/^\/experiencias\/(\d+)\/editar$/)?.[1]);

  $effect(() => {
    const alCambiarHash = () => (ruta = location.hash.slice(1) || '/experiencias');
    window.addEventListener('hashchange', alCambiarHash);
    cargarSesion();
    return () => window.removeEventListener('hashchange', alCambiarHash);
  });

  // Guard de interfaz. La seguridad real es el 401 que devuelve el backend.
  $effect(() => {
    if (auth.loading) return;
    if (!auth.admin && ruta !== '/login') location.hash = '#/login';
    else if (auth.admin && ruta === '/login') location.hash = esTurista ? '#/catalogo' : '#/experiencias';
    else if (esTurista && ruta !== '/catalogo' && ruta !== '/plan' && ruta !== '/ranking') location.hash = '#/catalogo';
  });
</script>

{#if auth.loading}
  <p class="estado estado--centro">Cargando...</p>
{:else if !auth.admin}
  <Login />
{:else if esTurista}
  <div class="shell">
    <aside class="side">
      <a class="side__brand" href="#/catalogo"><img class="side__mapa" src="/ecuador.svg" alt="" /><span>Rutea<br />EC</span></a>
      <nav class="side__nav" aria-label="Principal">
        <a href="#/catalogo" class:activo={ruta === '/catalogo'}>Elegir experiencia</a>
        <a href="#/plan" class:activo={ruta === '/plan'}>Arma tu plan</a>
        <a href="#/ranking" class:activo={ruta === '/ranking'}>Ranking</a>
      </nav>
      <div class="side__user">
        <span class="side__email">{auth.admin.email}</span>
        <button class="btn btn--ghost" onclick={cerrarSesion}>Cerrar sesión</button>
      </div>
    </aside>
    <main class="content">
      {#if ruta === '/plan'}
        <Plan />
      {:else if ruta === '/ranking'}
        <Ranking />
      {:else}
        <Catalogo />
      {/if}
    </main>
  </div>
{:else}
  <div class="shell">
    <aside class="side">
      <a class="side__brand" href="#/experiencias"><img class="side__mapa" src="/ecuador.svg" alt="" /><span>Rutea<br />EC</span></a>
      <nav class="side__nav" aria-label="Principal">
        <a href="#/experiencias" class:activo={ruta.startsWith('/experiencias')}>Experiencias</a>
        <a href="#/ciudades" class:activo={ruta.startsWith('/ciudades')}>Ciudades</a>
        <a href="#/reservas" class:activo={ruta.startsWith('/reservas')}>Reservas</a>
        <a href="#/comparador" class:activo={ruta.startsWith('/comparador')}>Comparador</a>
        <!-- PLANTILLA DE REPORTE, paso 4b: enlace del menu. Quita este comentario y cambia el texto visible.
        <a href="#/reporte" class:activo={ruta.startsWith('/reporte')}>Reporte</a>
        -->
      </nav>
      <div class="side__user">
        <span class="side__email">{auth.admin.email}</span>
        <button class="btn btn--ghost" onclick={cerrarSesion}>Cerrar sesión</button>
      </div>
    </aside>

    <main class="content">
      {#if ruta === '/experiencias'}
        <Experiencias />
      {:else if ruta === '/experiencias/nueva'}
        <ExperienciaForm />
      {:else if idEditar}
        {#key idEditar}
          <ExperienciaForm id={Number(idEditar)} />
        {/key}
      {:else if ruta === '/ciudades'}
        <Ciudades />
      {:else if ruta === '/reservas'}
        <Reservas />
      {:else if ruta === '/comparador'}
        <Comparador />
      <!-- PLANTILLA DE REPORTE, paso 4c: la ruta. Quita este comentario (va antes del {:else} final).
      {:else if ruta === '/reporte'}
        <Reporte />
      -->
      {:else}
        <h1>Página no encontrada</h1>
        <p><a href="#/experiencias">Volver a experiencias</a></p>
      {/if}
    </main>
  </div>
{/if}
