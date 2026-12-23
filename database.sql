-- Boutique L&R: ejecutar completo en Supabase > SQL Editor (una sola vez)

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 80),
  descripcion text not null default '',
  precio numeric(8,2) not null check (precio > 0),
  categoria text not null check (categoria in ('Vestidos','Conjuntos','Polos','Sandalias')),
  genero text not null check (genero in ('Mujer','Hombre','Unisex')),
  tallas text[] not null default '{S,M,L,XL}',
  colores text[] not null default '{}',
  imagen_url text not null,
  imagenes_extra text[] not null default '{}',
  disponible boolean not null default true,
  destacado boolean not null default false,
  created_at timestamptz not null default now()
);

-- Opcional: la web no guarda pedidos todavía (llegan por WhatsApp)
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_nombre text not null,
  detalle jsonb not null,
  total numeric(10,2) not null,
  estado text not null default 'nuevo',
  created_at timestamptz not null default now()
);

create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

alter table public.productos enable row level security;
alter table public.pedidos enable row level security;
alter table public.admins enable row level security;

create policy "ver mi permiso" on public.admins for select to authenticated using (user_id = auth.uid());

-- El público lee todo el catálogo para poder mostrar la etiqueta AGOTADO.
-- Si prefieres OCULTAR los agotados, cambia "true" por "disponible = true".
create policy "catalogo publico" on public.productos for select using (true);
create policy "admin crea" on public.productos for insert to authenticated with check (exists (select 1 from public.admins where user_id = auth.uid()));
create policy "admin edita" on public.productos for update to authenticated using (exists (select 1 from public.admins where user_id = auth.uid())) with check (exists (select 1 from public.admins where user_id = auth.uid()));
create policy "admin borra" on public.productos for delete to authenticated using (exists (select 1 from public.admins where user_id = auth.uid()));
create policy "admin pedidos" on public.pedidos for all to authenticated using (exists (select 1 from public.admins where user_id = auth.uid())) with check (exists (select 1 from public.admins where user_id = auth.uid()));

-- Fotos
insert into storage.buckets (id, name, public) values ('productos', 'productos', true);
create policy "admin fotos" on storage.objects for all to authenticated
  using (bucket_id = 'productos' and exists (select 1 from public.admins where user_id = auth.uid()))
  with check (bucket_id = 'productos' and exists (select 1 from public.admins where user_id = auth.uid()));

-- Productos iniciales
-- EDITAR: confirmar precio y tallas
insert into public.productos (nombre, descripcion, precio, categoria, genero, colores, imagen_url, imagenes_extra, destacado)
values ('Vestido largo halter', 'Vestido largo con cuello halter y abertura lateral.', 90, 'Vestidos', 'Mujer', array['azul marino','vino','blanco','crema']::text[], 'img/vestido-halter-azul.jpg', array['img/vestido-halter-vino.jpg','img/vestido-halter-blanco.jpg','img/vestido-halter-crema.jpg']::text[], true);

-- EDITAR: confirmar precio y tallas
insert into public.productos (nombre, descripcion, precio, categoria, genero, colores, imagen_url, imagenes_extra, destacado)
values ('Conjunto lunares + palazzo', 'Top de lunares con pantalón palazzo.', 100, 'Conjuntos', 'Mujer', array['rojo/blanco','blanco/rojo']::text[], 'img/conjunto-lunares-blanco.jpg', array['img/conjunto-lunares-rojo.jpg']::text[], true);

-- EDITAR: confirmar precio y tallas
insert into public.productos (nombre, descripcion, precio, categoria, genero, colores, imagen_url, imagenes_extra, destacado)
values ('Polo con franjas', 'Polo de manga corta con franjas al frente.', 70, 'Polos', 'Hombre', array['celeste','gris']::text[], 'img/polo-celeste.jpg', array['img/polo-gris.jpg']::text[], false);

-- EDITAR: confirmar precio y tallas
insert into public.productos (nombre, descripcion, precio, categoria, genero, colores, imagen_url, imagenes_extra, destacado)
values ('Sandalias azul y rojo', 'Sandalias de tira en azul marino y rojo.', 60, 'Sandalias', 'Unisex', array['azul/rojo']::text[], 'img/sandalia-azul-rojo.jpg', array[]::text[], false);

-- EDITAR: confirmar precio y tallas
insert into public.productos (nombre, descripcion, precio, categoria, genero, colores, imagen_url, imagenes_extra, destacado)
values ('Sandalias coral y celeste', 'Sandalias de tira. Elige coral o celeste.', 50, 'Sandalias', 'Unisex', array['coral','celeste']::text[], 'img/sandalias-coral-celeste.jpg', array[]::text[], false);

-- REGISTRAR A LA DUEÑA (después de crear su usuario en Authentication > Users):
-- insert into public.admins select id from auth.users where email = 'CORREO_DE_LA_DUEÑA';
