# Guia de Configuracion de Supabase

Sigue estos pasos para conectar manualmente tu base de datos de Supabase a Fmhealthhub.

## 1. Crear el Proyecto en Supabase
1. Ve a [Supabase Dashboard](https://supabase.com/dashboard) y crea un nuevo proyecto.
2. Anota tu **Project URL** y tu **API Key (anon/public)** que se encuentran en `Project Settings > API`.

## 2. Configurar la Base de Datos
1. En el panel lateral de Supabase, ve a **SQL Editor**.
2. Haz clic en **New query**.
3. Abre el archivo `schema.sql` que he generado en la raiz de tu proyecto.
4. Copia todo el contenido del archivo y pegalo en el editor de Supabase.
5. Haz clic en **Run**. Esto creara todas las tablas, relaciones, disparadores y politicas RLS.

## 3. Variables de Entorno
1. En la raiz de tu proyecto (`Fmhealthhub-main`), crea un archivo llamado `.env` (puedes usar `.env.example` como plantilla).
2. Completa los valores con la informacion de tu proyecto:
   ```env
   VITE_SUPABASE_URL=tu-project-url.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-anon-key
   ```

## 4. Notas sobre RLS
- He configurado las tablas con **Row Level Security (RLS)** habilitado.
- Los profesionales podran gestionar sus propios datos si se autentican.
- El publico puede ver perfiles y crear turnos (insertar datos en `appointments`).
- Para que la gestion de perfiles funcione correctamente, el `id` del profesional en la tabla `professionals` debe coincidir con el `auth.uid()` del usuario autenticado en Supabase.

## 5. Proximos Pasos
Una vez que hayas ejecutado el SQL y configurado el `.env`, la aplicacion estara lista para conectarse usando el cliente en `src/lib/supabase.ts`.
