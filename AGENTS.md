# AGENTS.md

Instrucciones para agentes que trabajen en el sitio de **Orinoco AI Solutions**.

## 1. Misión del proyecto

Construir y mantener un sitio estático, rápido y honesto para una agencia emergente de automatización e IA aplicada. El sitio debe explicar servicios concretos, publicar contenido útil y facilitar el contacto, sin inflar la empresa ni inventar pruebas sociales.

## 2. Idioma y tono

- Todo el contenido visible va en **español neutro**. No uses inglés salvo en nombres de productos o términos técnicos aceptados.
- Tono profesional, directo y cercano. Sin grandilocuencia, sin “revolucionar”, sin “sinergias” y sin promesas absolutas.
- Habla de procesos, datos y personas antes que de modelos o herramientas.
- Usa “tú” de forma consistente. No mezcles “tú” y “usted” en la misma página.
- Frases claras. Si una idea necesita tres subordinadas para entenderse, reescríbela.
- No uses emojis en el contenido del sitio.

## 3. Reglas de honestidad (no negociables)

No inventes, bajo ninguna circunstancia:

- Testimonios, clientes, casos de estudio o logos de empresas.
- Métricas, porcentajes de ahorro, resultados o retornos de inversión.
- Precios, tarifas o plazos concretos.
- Certificaciones, títulos, años de experiencia o credenciales.
- Datos legales, RIF, dirección postal o número de teléfono.
- Disponibilidad, alianzas o afiliaciones con herramientas.

Tampoco prometas que la IA “nunca se equivoca”, que sustituirá a un equipo o que resolverá el 100 % de los casos. La IA se presenta siempre dentro de un sistema con límites, supervisión y escalado humano.

Si falta un dato real, deja un texto explícito de pendiente o pregunta al propietario. No rellenes el hueco con una invención plausible.

### Datos confirmados

- Nombre: Orinoco AI Solutions.
- Fundador y responsable: Peter Córdova.
- Ubicación: Ciudad Bolívar, Venezuela.
- Email: `hola@orinocoaisolutions.com` (centralizado en `src/data/site.ts`).
- Mercados: Latinoamérica y España.
- Redes activas: X y LinkedIn personal de `petercordovadev`, más página de empresa en LinkedIn (`site.linkedinCompany`). Instagram y Threads fueron retirados del sitio.

## 4. Reglas de SEO

Cada página nueva debe cumplir:

- `<html lang="es">` y una sola etiqueta `<h1>`.
- Título único de aproximadamente 50–60 caracteres, con la propuesta de valor y la marca cuando quepa.
- Meta description única de 120–160 caracteres, escrita para una persona, no para un robot.
- Canonical absoluta generada por `SEO.astro` a partir de `Astro.url.pathname`.
- Open Graph y Twitter Card con imagen absoluta, ancho y alto correctos.
- Jerarquía de encabezados sin saltos (`h1` → `h2` → `h3`).
- Enlaces internos con ruta absoluta y barra final: `/servicios/`, `/blog/`, `/contacto/`.
- Texto alternativo descriptivo en todas las imágenes. No repitas el título si no aporta contexto.
- JSON-LD cuando corresponda:
  - `Organization` / `ProfessionalService` y `WebSite`: globales, ya están en `SEO.astro`.
  - `Service` y `FAQPage`: páginas de servicio y landings comerciales.
  - `WebPage` (`dateModified`): páginas BOFU como `/agencia-automatizacion-n8n/`.
  - `VideoObject`: tarjetas de demostración en `DemoVideoCard.astro`.
  - `WebApplication`: herramienta interactiva `/calculadora-roi/`.
  - `Article`: artículos del blog.
  - `BreadcrumbList`: lo genera `Breadcrumbs.astro` (no duplicar manualmente en `jsonLd`).
  - `Person`: página Sobre Orinoco.
- GEO/AEO: `public/robots.txt` abierto a bots IA + `public/llms.txt` sincronizado con la oferta confirmada.
- `noindex, nofollow` solo en `/gracias/` y en la página 404.
- Excluir `/gracias/` y `/404` del sitemap en `astro.config.mjs`.
- No crear rutas en inglés, con guiones bajos ni con mayúsculas.

### Contenido del blog

Frontmatter obligatorio:

```yaml
title: string        # 10–90 caracteres
description: string  # 70–180 caracteres
date: Date
category: "Automatización" | "IA aplicada" | "Integraciones"
image: ImageMetadata
imageAlt: string
keyword: string
```

Campos opcionales: `updatedDate`, `draft`.

Categorías válidas en `src/data/categories.ts`. Si añades una categoría, actualiza el tipo, el array y las rutas de categoría.

### Contenido de servicios

Frontmatter obligatorio: `title`, `shortTitle`, `description`, `summary`, `keyword`, `order`, `image`, `imageAlt`, `deliverables` (mínimo 3), `tools` (mínimo 3), `faq` (mínimo 3) y `draft`.

El slug sale del nombre del archivo. Usa kebab-case y sin guiones bajos.

## 5. Arquitectura y decisiones técnicas

- Astro con `output: 'static'`. No introduzcas SSR ni adaptadores de servidor sin una razón aprobada.
- Tailwind CSS 4 mediante `@tailwindcss/vite`. Los tokens están en `src/styles/global.css`.
- No añadas React, Vue ni Svelte salvo que sea imprescindible y esté justificado.
- Contenido con Content Collections y esquemas Zod en `src/content.config.ts`. No desactives las validaciones.
- Fuentes autoalojadas con Fontsource: Space Grotesk para títulos, Inter para cuerpo.
- Paleta:
  - Fondo: `#0B1A1F`
  - Superficie: `#12272E`
  - Primario: `#1E7F6B`
  - Acento/CTA: `#E8A33D`
  - Secundario: `#4FB3C8`
  - Texto: `#F4EEE3`
  - Texto atenuado: `#9FB3B5`
- El verde primario no se usa para texto normal sobre fondo oscuro (contraste insuficiente). El ámbar se usa para CTA y enlaces clave, con texto oscuro.
- Verifica contraste AA antes de añadir combinaciones nuevas. No uses texto atenuado con opacidades inferiores al 80 % sobre superficies.
- Respeta `prefers-reduced-motion`.

### Páginas interactivas y activos CRO

- Al añadir lógica cliente en nuevas rutas interactivas (como `/calculadora-roi/`), ubicar los scripts dentro del `body` de `BaseLayout` con inicialización segura en `DOMContentLoaded` (convención verificada en producción en `13effe6`).
- Antes de desplegar cualquier ruta nueva o activo CRO, auditar obligatoriamente:
  1. **Copy:** lenguaje directo, conversacional y sin adornos corporativos (referencia estilística Romuald Fons / Isra Bravo).
  2. **UX *user-first*:** cero fricciones de comprensión o uso para que cualquier decisor utilice la herramienta en segundos sin instrucciones adicionales.

### Cal.com

- Una sola variable: `PUBLIC_CAL_URL`.
- Deriva `href`, `origin`, `path` y `script` desde `src/lib/cal.ts`.
- No escribas `cal.com` a mano en componentes, páginas ni textos.
- El embed debe seguir siendo diferido y tener fallback a enlace directo.
- La redirección posterior a la reserva se configura en Cal.com hacia `/gracias/`.
- `/gracias/` no se indexa.

### Formulario y API del Worker

- Endpoint: `PUBLIC_FORM_ENDPOINT` (`/api/contacto` en producción, mismo origen servido por `worker/index.ts`).
- Método: `POST` JSON (`Content-Type: application/json`, máximo 16 KB UTF-8).
- Campos: `name` (2–120), `email` (máx. 254), `company` (opcional, máx. 120), `message` (20–5000), `privacy` (`true`), `source`, `page`, `sentAt` y `turnstileToken` (cuando Cloudflare Turnstile está activo).
- Honeypot: `website`.
- Protección contra abuso:
  - Binding nativo `ratelimits` en `wrangler.jsonc` (`CONTACT_RATE_LIMITER`: 5 peticiones cada 60 s por `CF-Connecting-IP`; responde `429` JSON `{ ok: false, error, code: "RATE_LIMITED" }` con `Retry-After: 60`).
  - **Cloudflare Turnstile** opcional: si `TURNSTILE_SECRET_KEY` está configurado en el Worker, `POST /api/contacto` valida `turnstileToken` contra `https://challenges.cloudflare.com/turnstile/v0/siteverify`; si `PUBLIC_TURNSTILE_SITE_KEY` está definido en build, `ContactForm.astro` renderiza el widget y envía `turnstileToken`. Sin esas variables, los envíos legítimos siguen funcionando sin bloqueo.
- Persistencia y notificación:
  - Namespace KV `ORINOCO_FORMS_QUEUE` con claves ordenadas más recientes primero (`contact/<reverseTs>/<uuid>`) y retención automática de 180 días (`expirationTtl`).
  - Aviso por correo *best-effort* vía Resend en `ctx.waitUntil` cuando `RESEND_API_KEY` está definido (`NOTIFY_EMAIL` y `FROM_EMAIL` opcionales).
- Administración (`/api/admin/messages`):
  - Protegido con comparación en tiempo constante (`SHA-256`) de `Authorization: Bearer <ADMIN_TOKEN>`.
  - `GET /api/admin/messages?limit=25&cursor=...`: lista mensajes paginados más recientes primero.
  - `DELETE /api/admin/messages?key=contact/...` o `?email=...`: suprime un mensaje específico (validando estrictamente el prefijo `contact/`) o todos los mensajes de un correo (derecho de supresión de `/privacidad/`), devolviendo `{ ok: true, deleted, keys }`.
- El formulario no debe redirigir; muestra éxito, errores de campo (`400`) o límite de intentos (`429`) en la misma página y reinicia a `idle` (`EDIT`) al editar después de `success` o `error`.
- No pongas secretos en variables `PUBLIC_*`.
- Si cambias el contrato del payload, actualiza `README.md`.

## 6. Flujo de trabajo obligatorio

Para cada cambio:

1. **Escribe** el cambio en el archivo correcto, respetando la estructura y el estilo existentes.
2. **Valida** con:

   ```bash
   npm run check && npm run build
   ```

3. **Revisa** el resultado: enlaces internos, metadatos, títulos, JSON-LD, sitemap y comportamiento responsive.
4. **Commit** con un mensaje descriptivo en español o inglés consistente:
   - `feat: añade página de casos`
   - `fix: corrige canonical del blog`
   - `content: publica artículo sobre integraciones`
5. **Push** al remoto configurado.

No hagas commit ni push si el build falla. El repositorio está conectado al remoto `origin` (`petercordovadev/orinocoai-landing-page`) y cuenta con CI en `.github/workflows/ci.yml` (`npm ci`, `npm run check`, `npm run build`). No hagas push a producción sin que el propietario lo haya pedido.

### Antes de cada commit

```bash
npm run check && npm run build
```

Comprueba además:

- Que no se haya añadido `.env` ni credenciales.
- Que `dist/` y `.astro/` sigan ignorados.
- Que los enlaces internos nuevos apunten a rutas existentes.
- Que las páginas nuevas tengan título, descripción y canonical.
- Que no se hayan inventado datos de empresa, clientes o resultados.

## 7. Archivos que no debes tocar sin permiso

- `src/data/site.ts`: email, redes y navegación. Cambiar el email afecta a todo el sitio.
- `src/pages/privacidad.astro` y `src/pages/terminos.astro`: textos legales. No inventes jurisdicciones, direcciones ni datos fiscales.
- `astro.config.mjs`: sitio, sitemap y esquema de entorno.
- `scripts/generate-assets.mjs` y `scripts/fonts/`: generación de marca y licencias.
- `public/_headers`: cabeceras de seguridad y caché.

## 8. Despliegue

- **Cloudflare Workers + Static Assets** (no Cloudflare Pages), configurado en `wrangler.jsonc`:
  - Build: `npm run build`, directorio de assets `./dist`, entrypoint API `worker/index.ts` con `run_worker_first: ["/api/*"]`.
  - Bindings: KV `ORINOCO_FORMS_QUEUE` y rate limiter nativo `CONTACT_RATE_LIMITER` (`ratelimits`: 5 req / 60 s).
- Variables de build (`Settings → Build → Build variables and secrets`):
  - `PUBLIC_CAL_URL` (obligatoria)
  - `PUBLIC_FORM_ENDPOINT=/api/contacto` (obligatoria)
  - `PUBLIC_TURNSTILE_SITE_KEY` (opcional; activa el widget Turnstile en `ContactForm.astro`)
- Secretos y variables de runtime del Worker (`Settings → Variables & Secrets`, o `.dev.vars` en local):
  - `ADMIN_TOKEN` (obligatorio para `GET`/`DELETE /api/admin/messages`)
  - `TURNSTILE_SECRET_KEY` (opcional; exige verificación Turnstile en `POST /api/contacto`)
  - `RESEND_API_KEY`, `NOTIFY_EMAIL`, `FROM_EMAIL` (opcionales; aviso por correo vía Resend)
- Node: `22.23.4` (`.nvmrc`); añadir `NODE_VERSION=22.23.4` si Cloudflare no respeta el archivo.
- Cloudflare Web Analytics se activa desde el panel; no hay token en el código.
- No despliegues ni modifiques secretos en Cloudflare sin autorización explícita.

## 9. Checklist de calidad

- [x] `npm run check` sin errores.
- [x] `npm run build` sin errores.
- [x] Una sola `h1` por página.
- [x] Título y descripción únicos.
- [x] Canonical correcta y absoluta.
- [x] Open Graph con imagen y dimensiones.
- [x] Enlaces internos sin 404.
- [x] Imágenes con `alt`.
- [x] Formulario con etiquetas y errores accesibles.
- [x] Embed de Cal.com con fallback.
- [x] Contraste AA.
- [x] Sin datos inventados.
- [x] Sin secretos en el repositorio.

## Regla de cierre documental

> **Regla de cierre documental:** Cada vez que modifiques, renombres o muevas archivos `.md` o cambies la estructura de directorios en este proyecto, ejecuta `/home/peterjcm/.local/bin/vault_guard.py` al finalizar para verificar si alguna nota del Obsidian Vault quedó rota o desactualizada.
