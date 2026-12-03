# Diseño

## Contexto

Véase `proposal.md` para la motivación. Actualmente `User` representa una cuenta con correo único, Auth.js mantiene `Account` por proveedor, `UserInstitution` permite múltiples vínculos autodeclarados y `UserActiveContext` selecciona una IES. La sincronización se ejecuta dentro de la petición, crea `CatalogSyncRun` al comenzar y solo persiste conteos detallados al finalizar.

La fuente principal del MEN contiene sitio web pero no un inventario autoritativo de dominios de identidad. Existen fuentes oficiales complementarias con correos de contacto que pueden aportar evidencia, pero RATIO no dispone de acceso administrativo a los tenants de las IES y no debe confundir un dominio descubierto con propiedad verificada.

## Objetivos / No objetivos

**Objetivos:**

- Mantener el flujo individual multi-IES y añadir cuentas corporativas estrictamente aisladas.
- Reconocer identidades de Microsoft y Google sin fusionarlas por coincidencia de correo.
- Derivar dominios candidatos mediante reglas reproducibles, trazables y conservadoras.
- Convertir la sincronización manual en un trabajo persistente con progreso observable y aplicación segura.
- Preservar el catálogo válido y las cuentas existentes ante fallos o cambios de fuente.

**No objetivos:**

- Obtener administración de tenants, consultar licencias de Copilot/Gemini o aprovisionar cuentas en Microsoft/Google.
- Compartir datos, preferencias o conexiones entre cuentas de una misma persona.
- Convertir al primer usuario corporativo en administrador de la IES.
- Mostrar progreso en tiempo real de sincronizaciones automáticas a docentes o usuarios anónimos.

## Decisiones

### 1. Modalidad de cuenta explícita y vínculo corporativo directo

`User` incorporará `accountMode` (`INDIVIDUAL`, `CORPORATE`) y `corporateInstitutionId` opcional. Una cuenta corporativa exigirá ese identificador y una cuenta individual lo mantendrá vacío. También se ampliará el origen de `UserInstitution` con `FEDERATED_INSTITUTION`; la fila correspondiente permite reutilizar los guards académicos actuales, pero `corporateInstitutionId` es la autoridad estable que impide agregar otra IES.

Las restricciones simples se reflejarán en la base de datos y las invariantes entre tablas se aplicarán en un servicio transaccional. Cada operación volverá a cargar modalidad, institución corporativa y pertenencia; no confiará únicamente en valores del JWT.

Se descarta inferir la modalidad en cada solicitud a partir del dominio porque los correos y las fuentes pueden cambiar y producir decisiones distintas para una cuenta ya creada.

### 2. Identidades externas separadas y sin fusión implícita

La identidad externa se reconocerá por `provider + providerAccountId`; el correo es un atributo verificado útil para el onboarding, no la clave de unión. Microsoft y Google se añadirán a Auth.js con los scopes mínimos de identidad. Cualquier consentimiento de IA se gestionará en otra conexión y no ampliará el inicio de sesión básico.

Una persona podrá mantener cuentas RATIO diferentes para su identidad individual, USB Cali, USC u otras IES. La coincidencia de nombre o correo no las fusionará. La vinculación explícita de proveedores solo se permitirá desde una sesión autenticada y no cruzará cuentas corporativas de instituciones diferentes.

Se descarta un modelo `Person` que agrupe todas las cuentas: introduciría una ruta de acceso transversal contraria al aislamiento solicitado.

### 3. Evidencias y bindings de dominio separados

Se añadirán:

- `InstitutionDomainEvidence`: dominio normalizado, IES, tipo de fuente, identificador/versión de fuente, valor original, fechas y huella.
- `InstitutionDomainCandidate`: evaluación agregada con estado `HIGH_CONFIDENCE`, `MEDIUM_CONFIDENCE`, `AMBIGUOUS` o `EXCLUDED`.
- `InstitutionDomainBinding`: relación activada, evidencia que la justificó, primer usuario, estado y auditoría.

La normalización usará el dominio registrable y reglas explícitas para URL, correo, IDN, mayúsculas y subdominios. Una lista mantenida por RATIO excluirá proveedores públicos/desechables. La evidencia conservará su procedencia; no se guardará un correo de directivo como credencial ni se expondrá a usuarios.

Se descarta escribir el dominio directamente en `Institution`: una IES puede tener varios dominios, una jerarquía puede compartirlos y cada evidencia tiene ciclo de vida propio.

### 4. Confianza determinista, no un puntaje opaco

La confianza alta exigirá evidencia concordante de fuentes independientes, dominio no excluido y relación única con una IES o grupo institucional compatible. El sitio web y un correo oficial coincidentes constituyen el caso inicial esperado. Una sola evidencia produce confianza media; conflictos entre IES no relacionadas producen ambigüedad.

El primer inicio federado agrega evidencia `FIRST_VERIFIED_LOGIN`, pero solo activa una candidatura que ya era de confianza alta. Nunca transforma por sí mismo una selección libre del usuario en un binding.

Se descarta un porcentaje de confianza calculado por pesos difíciles de auditar; las reglas categóricas permiten explicar cada decisión y probarla con fixtures.

### 5. Activación transaccional durante el onboarding

El onboarding corporativo obtiene emisor, identificador externo y correo verificado, extrae su dominio y bloquea la candidatura correspondiente durante la decisión. Si existe una única candidatura alta, crea el binding cuando aún no existe, el `User` corporativo y su `UserInstitution` en una transacción. Si otro registro activa el mismo dominio concurrentemente, la restricción única obliga a releer el resultado.

Casos medios o ambiguos crean una solicitud de revisión sin revelar qué otras IES produjeron el conflicto. El usuario puede continuar con una cuenta individual distinta o esperar; no se crea una cuenta corporativa parcial.

### 6. Sincronización como trabajo persistente

`CatalogSyncRun` incorporará `stage`, `processedItems`, `totalItems`, `progressPercent`, `heartbeatAt` y `safeMessage`. El inicio manual solo encola una corrida y devuelve su identificador; un runner de fondo reclama la misma lease existente y ejecuta las etapas. La interfaz consulta un endpoint autorizado y puede recuperarse tras recargar.

El runner tendrá una interfaz común para ejecución local y despliegue. La base de datos actuará como cola durable; un comando o worker operativo consumirá trabajos sin depender de que la petición del navegador permanezca abierta. Se descarta una promesa no esperada dentro de una Server Action porque puede finalizar al terminar la petición o al reiniciarse el proceso.

### 7. Staging para progreso y aplicación atómica

Las descargas normalizadas se escribirán por lotes en tablas de staging asociadas a la corrida. Esto permite publicar avance por página/lote, validar completitud, extraer evidencias y calcular el diff sin modificar el catálogo vigente. La etapa de aplicación toma un bloqueo transaccional, aplica el snapshot validado, concilia solicitudes y confirma los conteos finales.

El porcentaje se calcula con pesos fijos por etapa y avance real dentro de etapas cuantificables. Nunca retrocede y solo llega a 100 después de auditoría/finalización. La interfaz muestra además etapa y conteos para que el porcentaje no sea la única señal.

Se descarta actualizar el catálogo en pequeños lotes visibles porque dejaría estados parciales si la ejecución falla.

### 8. Divergencias sin revocación automática

Una sincronización posterior puede cerrar evidencias que ya no aparecen, pero no revoca un binding activo ni reasigna cuentas. Crea una incidencia, bloquea nuevas altas automáticas cuando exista contradicción y exige una decisión administrativa auditada. Las cuentas existentes conservan su institución hasta resolver la incidencia.

### 9. Visibilidad y auditoría

El endpoint de progreso requiere superadministración y solo devuelve detalle en vivo para corridas `MANUAL`. Las corridas automáticas reutilizan el runner y conservan estado operativo, pero no activan la interfaz tipo instalador. Los eventos incluyen etapa, fuente, conteos y resultado, nunca tokens federados ni correos de contacto completos innecesarios.

## Riesgos / Compensaciones

- **[Una fuente oficial puede publicar un dominio equivocado o antiguo]** → exigir evidencia independiente para confianza alta y preservar revisiones/auditoría.
- **[Varias sedes pueden compartir dominio]** → permitir agrupación compatible por jerarquía y enviar a revisión cualquier relación no única.
- **[El proveedor puede bloquear OAuth para aplicaciones externas]** → mantener cuentas individuales y métodos existentes; no crear cuentas corporativas parciales.
- **[El worker puede detenerse]** → heartbeat, lease recuperable, staging durable y reanudación o fallo controlado.
- **[Staging aumenta almacenamiento temporal]** → retención limitada y limpieza solo después de conservar informe/auditoría.
- **[La nueva modalidad puede romper código que asume multi-IES]** → centralizar guards y probar cada ruta con cuentas individuales y corporativas.

## Plan de migración

1. Añadir enums, campos opcionales y tablas de evidencia/staging sin cambiar cuentas existentes; todas se marcan `INDIVIDUAL`.
2. Incorporar proveedores Microsoft/Google y probar inicio de sesión sin habilitar creación corporativa.
3. Extender fuentes y ejecutar ETL en modo observación para calcular candidatos sin activar bindings.
4. Revisar resultados, ajustar exclusiones y habilitar la activación automática solo para confianza alta.
5. Desplegar el runner persistente y la vista manual detrás de autorización de superadministración.
6. Activar onboarding corporativo y monitorear incidencias y rechazos.

Para rollback se deshabilita el alta corporativa y el nuevo runner, se conserva evidencia/staging para diagnóstico y las cuentas corporativas existentes siguen operando bajo su única IES. No se convierten automáticamente en individuales ni se mezclan datos.
