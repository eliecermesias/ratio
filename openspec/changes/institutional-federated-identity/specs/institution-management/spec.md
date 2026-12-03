# Delta de especificación

## ADDED Requirements

### Requirement: Descubrimiento trazable de dominios institucionales
El sistema MUST extraer dominios candidatos desde sitios web, correos y otras fuentes oficiales vinculables a una IES, y MUST conservar fuente, fecha, valor original y resultado de normalización.

#### Scenario: Dominio obtenido del sitio oficial
- **WHEN** una sincronización recibe una URL institucional válida
- **THEN** el sistema extrae su dominio registrable como evidencia asociada a la IES sin activarlo por ese único hecho

#### Scenario: Dominio obtenido de un correo oficial
- **WHEN** una fuente complementaria del MEN contiene un correo que puede cruzarse de forma confiable con una IES
- **THEN** el sistema extrae el dominio, descarta la parte local y registra la procedencia sin almacenar el correo como credencial

#### Scenario: Fuente sin clave de conciliación
- **WHEN** un correo o dominio no puede relacionarse de forma inequívoca con un código institucional
- **THEN** el sistema lo omite de la activación automática y registra una incidencia revisable

### Requirement: Clasificación de confianza de dominios
El sistema MUST clasificar cada relación dominio-IES según la cantidad, independencia, consistencia y exclusividad de sus evidencias.

#### Scenario: Confianza alta y única
- **WHEN** fuentes oficiales concordantes relacionan un dominio no público con una sola IES activa
- **THEN** el sistema marca la relación como candidata de confianza alta para validación durante el primer inicio federado

#### Scenario: Dominio compartido o contradictorio
- **WHEN** el mismo dominio aparece en IES no relacionadas o las fuentes discrepan
- **THEN** el sistema marca la relación como ambigua y prohíbe su activación automática

#### Scenario: Dominio público o desechable
- **WHEN** una fuente contiene un dominio de correo público, temporal o excluido
- **THEN** el sistema conserva como máximo la incidencia y no lo propone como identidad institucional

### Requirement: Preservación de dominios validados
El sistema MUST conservar una relación dominio-IES ya validada cuando una sincronización posterior omita o cambie su evidencia, y MUST señalar la divergencia para revisión antes de revocarla.

#### Scenario: Evidencia desaparece de la fuente
- **WHEN** una sincronización válida deja de publicar un dominio previamente activado
- **THEN** el sistema conserva la relación activa, registra la ausencia y evita bloquear cuentas existentes automáticamente

#### Scenario: Nueva evidencia contradictoria
- **WHEN** una fuente posterior relaciona el dominio activo con otra IES
- **THEN** el sistema crea una incidencia de alta prioridad y suspende nuevas activaciones automáticas sin trasladar cuentas existentes

### Requirement: Progreso real de la sincronización manual
El sistema MUST mostrar al superadministrador que inicia una sincronización manual sus etapas reales, porcentaje, registros procesados, tiempo transcurrido y resultado, mediante un estado durable recuperable al recargar.

#### Scenario: Ejecución manual en curso
- **WHEN** el superadministrador inicia una sincronización desde la interfaz administrativa
- **THEN** el sistema muestra el avance de descarga, validación, dominios, comparación, aplicación y finalización con conteos verificables

#### Scenario: Recargar o cerrar la vista
- **WHEN** el superadministrador abandona y vuelve a la página durante una corrida manual
- **THEN** el sistema recupera la ejecución activa y continúa mostrando su última etapa confirmada sin iniciar otra corrida

#### Scenario: Sincronización manual fallida
- **WHEN** la ejecución falla en una etapa
- **THEN** el sistema identifica la etapa, muestra un mensaje seguro, conserva el último catálogo válido y permite consultar las incidencias

#### Scenario: Sincronización manual completada
- **WHEN** la ejecución termina
- **THEN** el sistema muestra altas, cambios, registros sin cambios, dominios candidatos, ambigüedades e incidencias y fija el progreso en finalizado

### Requirement: Visibilidad restringida del progreso manual
El sistema MUST restringir la vista de progreso detallado de una sincronización manual a superadministración y MUST impedir que docentes o usuarios anónimos consulten su estado interno.

#### Scenario: Docente solicita el progreso
- **WHEN** un usuario sin permiso administrativo consulta la ejecución o su detalle
- **THEN** el sistema rechaza la solicitud sin revelar fuentes, conteos, etapas ni errores

#### Scenario: Sincronización automática
- **WHEN** se ejecuta la sincronización programada de enero o julio
- **THEN** el sistema conserva su estado e informe operativo sin abrir ni publicar la experiencia de progreso manual

### Requirement: Exclusión mutua de sincronizaciones
El sistema MUST impedir una segunda sincronización mientras exista una ejecución vigente y MUST distinguir una corrida activa de otra abandonada mediante señales persistentes de actividad.

#### Scenario: Segundo inicio manual
- **WHEN** un superadministrador intenta iniciar otra sincronización mientras una corrida mantiene actividad válida
- **THEN** el sistema conserva la primera ejecución y dirige la interfaz hacia su estado actual

#### Scenario: Ejecución abandonada
- **WHEN** una corrida permanece sin actividad más allá del umbral operativo
- **THEN** el sistema la marca para recuperación o fallo controlado antes de permitir un reintento
