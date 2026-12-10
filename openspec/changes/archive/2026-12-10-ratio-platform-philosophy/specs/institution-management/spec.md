# Spec Delta

## MODIFIED Requirements

### Requirement: Acceso a módulos tras configurar el perfil académico
El sistema MUST mostrar accesos de trabajo académico según las capacidades efectivas del contexto institucional, no únicamente porque existan IES y programas asociados.

#### Scenario: Perfil con responsabilidad vigente
- **WHEN** el docente abre el dashboard y tiene una membresía activa, un programa asociado y una responsabilidad o asignación docente vigente
- **THEN** el sistema presenta únicamente los módulos y acciones compatibles con ese alcance

#### Scenario: Perfil sin responsabilidad
- **WHEN** una persona tiene IES y programas asociados pero no una responsabilidad ni asignación vigente
- **THEN** el sistema no muestra accesos privados de autoría o gobierno curricular y orienta a completar la habilitación institucional correspondiente

#### Scenario: Perfil académico configurado
- **WHEN** el docente abre el dashboard y tiene una IES y programas asociados activos
- **THEN** el sistema presenta accesos enlazados a los submódulos académicos disponibles, limitados por sus capacidades efectivas

#### Scenario: Perfil académico sin configurar
- **WHEN** el docente abre el dashboard sin una configuración válida de IES y programas
- **THEN** el sistema dirige su atención a completar la configuración institucional antes de mostrar accesos de trabajo académico

### Requirement: Vinculación autodeclarada del docente
El sistema MUST permitir seleccionar IES y programas como vínculos personales o de membresía, pero MUST NOT convertir esa selección en autorización automática para consultar, editar o aprobar información privada.

#### Scenario: Selección válida de IES y programas
- **WHEN** un docente selecciona una IES activa y uno de sus programas activos
- **THEN** el sistema conserva el vínculo personal con origen autodeclarado, sin crear una responsabilidad curricular distinta de la asignación inicial definida por política

#### Scenario: Docente trabaja en varias instituciones
- **WHEN** un docente selecciona programas de más de una IES
- **THEN** el sistema conserva las vinculaciones separadas y exige responsabilidades o asignaciones independientes por institución para acceder a recursos privados

#### Scenario: Docente multi-IES con perfil contextual
- **WHEN** una misma persona tiene membresía y perfil DOCENTE vigente en varias IES
- **THEN** puede seleccionar cualquiera de sus IES activas y consultar CurricIA en modo lectura dentro del contexto seleccionado, sin mezclar facultades, programas o permisos de otra IES

#### Scenario: Perfil administrativo en una IES y DOCENTE en otra
- **WHEN** una persona tiene un cargo administrativo en una IES y DOCENTE en otra
- **THEN** la selección de contexto activa el conjunto de permisos correspondiente a esa IES: edición administrativa donde corresponda y solo lectura docente en la otra

#### Scenario: Asociar una nueva IES como docente
- **WHEN** una persona selecciona una IES nueva desde su perfil institucional con membresía DOCENTE
- **THEN** la plataforma activa DOCENTE para esa IES, registra el contexto y muestra CurricIA en consulta sin habilitar edición

#### Scenario: Selección incompatible
- **WHEN** un docente intenta vincular a una IES un programa que pertenece a otra
- **THEN** el sistema rechaza la relación y conserva las selecciones válidas

### Requirement: Institución activa y aislamiento operativo
El sistema MUST mantener una institución activa perteneciente al usuario, pero MUST validar además responsabilidad, alcance, permiso y pertenencia del recurso en cada operación sensible.

#### Scenario: Cambiar institución activa
- **WHEN** el usuario cambia de IES activa
- **THEN** el sistema invalida permisos y recursos derivados de la IES anterior y resuelve las siguientes operaciones únicamente con el contexto nuevo

#### Scenario: Membresía sin permiso
- **WHEN** el usuario tiene la IES activa pero no una asignación vigente para el recurso solicitado
- **THEN** el sistema rechaza la operación sin revelar datos del recurso

#### Scenario: Selección de institución activa
- **WHEN** un docente con varias IES selecciona una de sus vinculaciones activas
- **THEN** el sistema cambia el contexto y muestra únicamente programas y operaciones de esa institución autorizadas por su alcance

#### Scenario: Contexto manipulado
- **WHEN** una solicitud intenta usar una institución que no pertenece al docente
- **THEN** el sistema rechaza la operación sin revelar datos de esa IES

#### Scenario: Vinculación activa eliminada por el docente
- **WHEN** el docente retira la IES que estaba activa y aún conserva otra vinculación
- **THEN** el sistema exige seleccionar un nuevo contexto antes de continuar

### Requirement: Privacidad entre docentes
El sistema MUST impedir que la selección de IES o programas conceda acceso al trabajo privado, responsabilidades, asignaciones o permisos de otros usuarios de la misma institución.

#### Scenario: Consultar trabajo privado de otro usuario
- **WHEN** un docente intenta abrir una malla, documento, prompt, asignación o configuración privada de otro usuario sin permiso y alcance compatibles
- **THEN** el sistema rechaza la consulta y registra el intento según la política de auditoría

#### Scenario: Administración multiinstitucional explícita
- **WHEN** un usuario requiere reportes agregados o gestión sobre varias IES
- **THEN** el sistema exige una capacidad multiinstitucional separada, explícita, limitada y auditable

#### Scenario: Docentes vinculados a la misma IES
- **WHEN** dos docentes autodeclaran la misma institución y programa
- **THEN** cada uno conserva acceso únicamente a sus recursos propios salvo una autorización compartida explícita futura
