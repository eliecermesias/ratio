# Design

## Context

See `proposal.md` for motivation and `specs/` for route behavior. The App Router now has dedicated settings directories. The full user-facing institutions application and details were under `/instituciones`; `/configuracion/instituciones` held only a summary. Catalog administration is under `/admin/instituciones` and its components/actions have started moving into the configuration tree.

## Goals / Non-Goals

**Goals:**
- Give every configuration menu option its own route directory.
- Put the complete user-facing institutions application and details under `/configuracion/instituciones`; keep global catalog administration under its `catalogo` child route.
- Preserve authorization behavior and maintain redirects from retired paths.
- Keep domain review code protected but remove its links from user-visible navigation until it is reintroduced.

**Non-Goals:**
- Change institution membership rules, catalog synchronization, domain-review decisions, account permissions, or database schema.
- Redesign the pages or menu beyond updating navigation labels, active states, breadcrumbs, and destinations as required by the new paths.

## Decisions

### Dedicated directories per configuration option

Replace the generic `/configuracion/[section]` page dispatch with directories for `perfil`, `preferencias`, `instituciones`, `notificaciones`, `accesibilidad`, `cuenta-seguridad`, `servicios-ia`, and `moodle-integraciones`. Reuse existing components and server actions; move or import them without duplicating the underlying business logic.

### One canonical user institutions application

Move the existing complete `/instituciones` page, detail page, actions and supporting components into `/configuracion/instituciones`, replacing the summary page there. Preserve a copy of the summary before replacement at `backups/route-adjustment-2026-12-02/configuracion-instituciones-page.tsx.bak`.

Make `/instituciones` and `/instituciones/[id]` compatibility redirects to the new user-facing route, preserving the detail ID and search query. `/gestion-ies` redirects to `/configuracion/instituciones`. Keep `/admin/instituciones` redirects to `/configuracion/instituciones/catalogo`, preserving detail IDs and safe query parameters. Keep user and admin mutations in their respective action modules inside the configuration institution route tree.

### Hide domain review entry points temporarily

Remove the domain review links from the sidebar and catalog page. Keep `/configuracion/instituciones/dominios` protected for superadministrators so the feature can be surfaced again without reconstructing it.

### Centralize route references

Update sidebar configuration links, admin/mobile links, breadcrumbs, action redirects, `revalidatePath` calls, and route-related tests together. Use the existing configuration navigation catalog where practical so menu hrefs and directory slugs agree. Point the dedicated `Instituciones` navigation entry to `/configuracion/instituciones`; keep `/instituciones` as a redirect alias.

## Risks / Trade-offs

- [Legacy links may still be bookmarked] -> Keep redirects for `/admin/instituciones`, its detail route, and `/gestion-ies`.
- [Moving server actions can leave stale imports or revalidation paths] -> Search the repository for old route strings and verify route/navigation tests after the move.
- [The same institution domain has personal and superadmin views] -> Keep the routes and permission checks distinct; do not infer authorization from being under `/configuracion`.

## Migration Plan

1. Create the mini backup of the current configuration institution summary.
2. Move the complete user-facing institutions application into `configuracion/instituciones` and move admin catalog/detail views and actions into their existing canonical directories.
3. Convert old user and admin route entry points to redirects; update links, breadcrumbs, actions and revalidation targets.
4. Remove visible domain review links while retaining its protected route.
5. Search for old route references and verify the resulting routes.

Rollback is a code revert: restore the previous route files and navigation targets. No data migration is needed.

## Open Questions

None.
