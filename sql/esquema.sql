-- FitFree · esquema de la nube
--
-- Pegar esto en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar varias veces sin romper nada.
--
-- Una fila por persona. Dentro, su FitFree entero como JSON: es lo mismo que
-- ya guarda el navegador, así que no hace falta partir los datos en tablas.

create table if not exists public.datos (
  usuario     uuid primary key references auth.users(id) on delete cascade,
  contenido   jsonb       not null,
  actualizado timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- LO IMPORTANTE DE VERDAD
--
-- La clave que lleva la app dentro es pública: cualquiera puede leerla mirando
-- el código. Lo único que impide que una persona lea el diario de otra son
-- estas reglas. Sin ellas, con esa clave se leería la tabla entera.
--
-- auth.uid() es quien ha iniciado sesión. Cada regla exige que coincida con
-- la columna "usuario" de la fila, así que nadie toca filas que no son suyas.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.datos enable row level security;

drop policy if exists "leer lo propio"       on public.datos;
drop policy if exists "crear lo propio"      on public.datos;
drop policy if exists "actualizar lo propio" on public.datos;
drop policy if exists "borrar lo propio"     on public.datos;

create policy "leer lo propio" on public.datos
  for select using (auth.uid() = usuario);

create policy "crear lo propio" on public.datos
  for insert with check (auth.uid() = usuario);

create policy "actualizar lo propio" on public.datos
  for update using (auth.uid() = usuario) with check (auth.uid() = usuario);

create policy "borrar lo propio" on public.datos
  for delete using (auth.uid() = usuario);

-- "actualizado" lo pone el servidor, no el navegador: así no depende de que el
-- reloj del móvil esté en hora.
create or replace function public.marcar_actualizado()
returns trigger language plpgsql as $$
begin
  new.actualizado = now();
  return new;
end;
$$;

drop trigger if exists datos_actualizado on public.datos;
create trigger datos_actualizado
  before insert or update on public.datos
  for each row execute function public.marcar_actualizado();
