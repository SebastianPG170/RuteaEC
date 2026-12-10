# Plantilla: agregar una consulta nueva (backend + frontend)

El camino siempre es el mismo, de abajo hacia arriba:

**SQL en el modelo -> metodo en el controlador -> ruta -> `api()` en la pantalla Svelte.**

Las plantillas del backend estan **comentadas** (con `//`) en estos archivos. Copia el bloque, quita los `//` y cambia solo los nombres:

| Paso | Archivo | Que cambias |
|---|---|---|
| 1 | `backend/models/coreModel.js` (al final del objeto) | nombre del metodo, tablas, columnas del SQL |
| 2 | `backend/controllers/coreController.js` | nombre del metodo (igual que el del modelo) |
| 3 | `backend/routes/index.js` | la direccion `/core/...` y `core.nombreDelMetodo` |
| 4 | un componente en `frontend/src/` | la direccion que llamas con `api('/core/...')` |

## Paso 4: la pantalla (Svelte)

```svelte
<script>
  import { onMount } from 'svelte';
  import { api } from '../lib/api.js';

  let datos = $state([]);
  let cargando = $state(true);
  let error = $state('');

  onMount(async () => {
    try {
      datos = await api('/core/categorias');   // <- la misma direccion de la ruta (api agrega /api)
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  });
</script>

{#if error}<p class="alert" role="alert">{error}</p>{/if}
{#if cargando}
  <p class="estado">Cargando...</p>
{:else}
  <table>
    <thead><tr><th>Categoria</th><th>Experiencias</th></tr></thead>
    <tbody>
      {#each datos as d (d.categoria)}
        <tr><td>{d.categoria}</td><td>{d.experiencias}</td></tr>
      {/each}
    </tbody>
  </table>
{/if}
```

## Nombres de las tablas y columnas (tambien en `backend/db/schema.sql`)

| Tabla | Columnas |
|---|---|
| `regions` | id, name |
| `cities` | id, name, region_id |
| `categories` | id, name |
| `experiences` | id, name, description, city_id, category_id, duration_minutes, price, active |
| `reservations` | id, experience_id, people, visit_date, created_at |
| `admins` | id, email, password_hash |

Relaciones: `cities.region_id -> regions.id`, `experiences.city_id -> cities.id`,
`experiences.category_id -> categories.id`, `reservations.experience_id -> experiences.id`.

## Como comprobar cada paso
1. SQL: pruebalo primero en el SQL Editor de Supabase.
2. Backend: con la sesion iniciada, abre `/api/core/categorias` en el navegador y mira el JSON.
3. Pantalla: recarga con Ctrl+Shift+R.

## Errores tipicos
- Falta la coma entre metodos de un objeto.
- El nombre del metodo no coincide en modelo, controlador y ruta (JavaScript distingue mayusculas).
- Una ruta fija puesta despues de una con `:id`.
- Valores del usuario pegados en el SQL: siempre `$1`, `$2` con un arreglo de valores.
