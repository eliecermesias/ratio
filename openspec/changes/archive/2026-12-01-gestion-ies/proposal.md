# Propuesta

## Por qué

RATIO necesita un catálogo confiable de Instituciones de Educación Superior y programas académicos que sirva como base del modelo multi-IES y evite que cada docente capture información oficial por su cuenta. El docente también necesita declarar en qué IES y programas trabaja, elegir su contexto activo y comenzar a gestionar su trabajo académico sin depender de un proceso administrativo de vinculación.

## Qué cambia

- Sincronizar desde fuentes oficiales estructuradas del SNIES/MEN el catálogo nacional de IES, sedes y programas académicos.
- Ejecutar la sincronización automáticamente cada seis meses, al inicio de los periodos de enero y julio en fechas configurables, y permitir ejecuciones manuales por superadministradores o desarrolladores autorizados.
- Hacer que la sincronización sea idempotente, conserve la última copia válida ante fallos, no elimine registros históricos y produzca un informe auditable de altas, cambios, inactivaciones, inconsistencias y errores.
- Registrar datos institucionales alineados con SNIES/MEN: código SNIES, NIT, nombre oficial, nombre corto, IES padre, tipo de sede, sector, carácter académico, naturaleza jurídica, estado oficial, ubicación, sitio web y acto de creación o reconocimiento.
- Registrar datos oficiales de programas: institución, código SNIES, registro único, nombre, estado, nivel académico y de formación, modalidad, reconocimiento del MEN, clasificación CINE, ubicación de oferta y demás campos publicados por la fuente seleccionada.
- Mantener el historial de acreditaciones institucionales de alta calidad con tipo, lugares cubiertos, resolución ministerial, fechas, vigencia y observaciones.
- Permitir que un docente autenticado seleccione una o varias IES del catálogo y, dentro de cada una, uno o varios programas en los que trabaja; la vinculación será inmediata, autodeclarada y tendrá rol inicial `DOCENTE`.
- Exigir al menos una IES y un programa seleccionado antes de usar los módulos académicos, y permitir que el docente elija una institución activa para delimitar toda la operación.
- Mantener privados los datos y artefactos académicos de cada usuario: seleccionar una IES o programa no concede acceso al trabajo de otros docentes ni permisos administrativos institucionales.
- Impedir que los docentes creen programas provisionales. Cuando un programa no aparezca, permitir una solicitud interna que notifique por correo al superadministrador y conserve seguimiento hasta su resolución.
- Permitir que un superadministrador resuelva faltantes ejecutando una sincronización o creando, después de validación, una excepción manual verificada que pueda conciliarse posteriormente con el registro oficial.
- Incorporar un CRUD administrativo para excepciones verificadas, correcciones controladas, disponibilidad en RATIO, acreditaciones y revisión del catálogo, sin sobrescribir silenciosamente la procedencia oficial.
- Ofrecer una interfaz docente con búsqueda por autocompletado, resultados paginados, contexto activo, gestión de programas en modal y acciones individuales o en bloque; reutilizar los controles accesibles y el menú de acciones en módulos futuros.
- Separar el estado oficial reportado por SNIES, la disponibilidad del registro en RATIO y el futuro estado operativo del tenant.
- Excluir el aprovisionamiento institucional completo, la aprobación de vínculos laborales, el RBAC/ABAC institucional completo y la gestión de cursos dentro del catálogo SNIES.

## Capacidades

### Capacidades nuevas

- `institution-management`: Sincronización y administración segura del catálogo oficial de IES y programas, vinculación autodeclarada de docentes, selección del contexto institucional activo, acreditación institucional y resolución de faltantes.

### Capacidades modificadas

Ninguna.

## Impacto

- Persistencia: modelos para IES, programas, acreditaciones, procedencia y ejecuciones de sincronización, vínculos usuario-IES-programa, contexto activo, solicitudes de faltantes, roles globales y auditoría.
- Aplicación: onboarding docente, selector de institución activa, catálogo consultable, sección administrativa, acciones de servidor, formularios y seguimiento de solicitudes.
- Interfaz compartida: controles de selección y menú de acciones reutilizables, con iconografía, foco de teclado y comportamiento flotante sobre las tablas.
- Integraciones: cliente desacoplado para las fuentes oficiales estructuradas del MEN/SNIES, ejecución programada semestral y transporte de correo configurable.
- Seguridad: catálogo oficial visible para usuarios autenticados; mutaciones, sincronización y excepciones limitadas a permisos globales; aislamiento obligatorio de toda operación académica por usuario e institución activa.
- Operación: configuración de fechas de enero/julio, ejecución manual, reintentos, alertas por fuente desactualizada y reportes de cada corrida.
- Pruebas: cobertura de sincronización, conciliación, onboarding, aislamiento, autorización, auditoría, correo, validación y flujos de interfaz.
