# Boutique L&R Importaciones — Catálogo de Moda

Catálogo web para un emprendimiento de ropa de una sola persona en Iquitos. Las clientas y clientes eligen prenda, talla y color, arman un carrito y piden por WhatsApp. Solo la dueña inicia sesión.

## Arquitectura

```
Celular del cliente ── public/ (HTML, CSS, JS) ──> Supabase (catálogo y fotos)
                   └── /api/asistente-estilo ────> Supabase + Gemini
Dueña (con sesión) ──> panel ──> Supabase Auth + tabla + Storage
```

| Archivo | Para qué sirve |
|---|---|
| `public/app.js` | Catálogo, detalle, carrito, WhatsApp y asistente |
| `public/admin.js` | Panel de la dueña |
| `public/productos.json` | Catálogo de respaldo para la demo |
| `api/asistente-estilo.js` | Recomendaciones con IA |
| `api/describir.js` | Descripción con IA (solo la dueña) |
| `database.sql` | Tablas, seguridad RLS, Storage y datos iniciales |

## 1. Supabase
1. Crea un proyecto en supabase.com.
2. En **SQL Editor** pega y ejecuta `database.sql`. Crea las tablas y el bucket `productos`.
3. En **Authentication**, desactiva el registro de usuarios nuevos.
4. En **Authentication > Users**, crea el usuario de la dueña con correo y contraseña.
5. En SQL Editor ejecuta la última línea de `database.sql` (sin `--`) con su correo. Así queda como admin.
6. En **Project Settings > API** copia la URL y la clave `anon` en las líneas 9 y 10 de `public/app.js`.

## 2. Google AI Studio
Entra a aistudio.google.com y crea una clave de API. No la pegues en ningún archivo.

## 3. GitHub y Vercel
1. Sube el contenido de la carpeta `boutique-lr` a un repositorio.
2. En Vercel: **Add New > Project** e importa el repositorio.
3. En **Environment Variables** agrega, sin comillas:

| Variable | Valor |
|---|---|
| `GEMINI_API_KEY` | tu clave (marcada como secreta) |
| `SUPABASE_URL` | la misma URL de `app.js` |
| `SUPABASE_ANON_KEY` | la misma clave anon |
| `GEMINI_MODEL` | opcional; por defecto `gemini-3.5-flash-lite` |

4. Pulsa **Deploy**. Si cambias una variable, vuelve a desplegar.

**Importante:** el plan gratuito (Hobby) de Vercel es solo para uso no comercial. Sirve para la exposición; para vender de verdad se necesita el plan Pro u otro hosting.

## Demo sin configurar nada
En la carpeta, ejecuta `npm run demo`. Se ve el catálogo y funciona el carrito. El asistente y el panel necesitan Supabase y Gemini.

## Guía rápida para la dueña

**Para entrar**
1. Abre tu página en el celular.
2. Abajo, toca **SOY LA DUEÑA**.
3. Escribe tu correo y contraseña. Toca **ENTRAR**.

**Para agregar una prenda**
1. Toca **➕ NUEVA PRENDA**.
2. Toma la foto o elígela. Toca **SIGUIENTE**.
3. Escribe el nombre y el precio. Toca **SIGUIENTE**.
4. Marca las tallas y escribe los colores. Toca **SIGUIENTE**.
5. Toca **✔ GUARDAR**.

**Cuando se acaba una prenda**
1. Búscala en tu lista.
2. Toca **MARCAR AGOTADO**. Cuando vuelva, toca **MARCAR DISPONIBLE**.

**Para cambiar un precio**
1. En la prenda, toca **EDITAR**.
2. Toca **SIGUIENTE** y cambia el precio.
3. Sigue tocando **SIGUIENTE** y al final **✔ GUARDAR**.

## Guion de exposición
- **Problema:** los productos se publican sueltos en Facebook y el cliente tiene que preguntar precio, talla y color.
- **Solución:** un catálogo que arma el pedido completo y lo envía por WhatsApp.
- **Tecnologías:** HTML, CSS y JavaScript; Supabase (PostgreSQL, Auth, Storage, RLS); función serverless en Vercel; Gemini.
- **Seguridad:** la clave de Gemini vive solo en el servidor; RLS impide que alguien sin permiso cambie el catálogo.
- **Demo:** 1) filtrar vestidos, 2) elegir talla y color, 3) pedir por WhatsApp, 4) pedir ayuda al asistente, 5) la dueña marca algo como agotado y el cliente lo ve.

## Pendiente de confirmar (EDITAR)
- Precios (son de ejemplo, entre S/ 50 y S/ 100).
- Tallas, sobre todo de las sandalias: el calzado suele ir por número.
- Que el número 982 735 739 tenga WhatsApp.
- Logo: copiarlo como `public/img/logo.png`.
- Fotos originales en mejor calidad: reemplaza las de `public/img/` con los mismos nombres. Si cambias fotos después de crear la base de datos, súbelas desde el panel.
