# Spec Delta

## Purpose

Permite vincular la planeación docente con solicitudes trazables de laboratorios, software, instrumentos, equipos e insumos, aplicando aprobación por alcance y generando documentos dirigidos a un destinatario ingresado por el usuario.

## ADDED Requirements

### Requirement: Detectar y preparar solicitudes de recursos

El sistema MUST permitir al docente crear un borrador de solicitud a partir de una o varias sesiones, temas, actividades, cantidad de estudiantes y recursos requeridos.

#### Scenario: Crear solicitud desde una sesión

- **WHEN** el docente selecciona una sesión y confirma recursos necesarios
- **THEN** el sistema crea un borrador con curso, grupo, temas, fechas, cantidades, justificación y responsable solicitante

#### Scenario: Recurso incompleto

- **WHEN** un ítem no tiene categoría, cantidad o fecha de necesidad válida
- **THEN** el sistema impide enviar la solicitud y señala los campos que deben completarse

### Requirement: Consultar disponibilidad sin aprobar automáticamente

El sistema MUST mostrar la disponibilidad conocida, conflictos y restricciones de los recursos solicitados, sin convertir la sugerencia de IA en reserva, compra o aprobación.

#### Scenario: Recurso disponible

- **WHEN** una solicitud consulta un recurso con capacidad suficiente para la franja indicada
- **THEN** el sistema muestra su disponibilidad y permite incorporarlo al borrador sujeto al flujo institucional

#### Scenario: Recurso insuficiente

- **WHEN** la cantidad solicitada supera la disponibilidad o existe mantenimiento o conflicto
- **THEN** el sistema advierte la restricción y permite ajustar, justificar o enviar a revisión según la política

### Requirement: Flujo de revisión y aprobación por alcance

El sistema MUST gestionar solicitudes con estados Borrador, Enviada, En revisión, Aprobada, Aprobada con cambios y Rechazada, aplicando permisos por IES, facultad, programa y tipo de recurso.

#### Scenario: Aprobación ordinaria por director

- **WHEN** una solicitud ordinaria pertenece a un programa dentro del alcance vigente del director
- **THEN** el director puede revisarla, aprobarla, aprobarla con cambios o rechazarla dejando motivo

#### Scenario: Solicitud fuera de alcance

- **WHEN** un usuario intenta revisar o decidir una solicitud de otra IES, programa o facultad no autorizada
- **THEN** el sistema rechaza la operación y no revela el detalle protegido

### Requirement: Consulta y escalamiento de decanatura

El sistema MUST permitir al decano consultar solicitudes y capacidad de recursos de su facultad, y MUST reservar su decisión para excepciones o escalaciones configuradas por la institución.

#### Scenario: Decano consulta solicitudes

- **WHEN** el decano abre el tablero de su facultad
- **THEN** puede consultar estados, prioridades, conflictos, disponibilidad, consumo y brechas sin modificar solicitudes ordinarias

#### Scenario: Escalamiento extraordinario

- **WHEN** una solicitud supera el umbral o tipo de recurso configurado para escalamiento
- **THEN** el sistema la presenta al decano para resolverla o devolverla con una decisión auditada

### Requirement: Consulta institucional de vicerrectoría

El sistema MUST ofrecer a la vicerrectoría consultas agregadas de recursos y solicitudes de la IES, sin permitir aprobación, edición o reserva operativa.

#### Scenario: Consultar indicadores institucionales

- **WHEN** la vicerrectoría consulta el tablero de la IES activa
- **THEN** recibe demanda, ocupación, solicitudes pendientes, déficit, conflictos y tendencias agregadas dentro de su ámbito

#### Scenario: Intentar aprobar desde vicerrectoría

- **WHEN** la vicerrectoría intenta aprobar, rechazar o editar una solicitud operativa
- **THEN** el sistema deniega la acción y mantiene el perfil en modo consulta

### Requirement: Generar documento con destinatario manual

El sistema MUST permitir generar un documento de solicitud con un destinatario ingresado directamente por el usuario y conservar los datos del destinatario como una fotografía del documento.

#### Scenario: Generar solicitud dirigida

- **WHEN** una persona autorizada genera el documento e ingresa nombre y, opcionalmente, cargo, organización, correo y dirección
- **THEN** el sistema produce un documento con destinatario, contexto académico, recursos, fechas, justificación, estado y responsables

#### Scenario: Modificar destinatario después de generar

- **WHEN** el usuario cambia los datos del destinatario para una nueva emisión
- **THEN** el sistema crea una nueva versión o documento y conserva intacta la fotografía del documento anterior

### Requirement: Trazabilidad de solicitudes y decisiones

El sistema MUST auditar creación, consulta sensible, envío, revisión, aprobación, rechazo, cambios, generación documental y escalamiento sin registrar secretos ni prompts privados.

#### Scenario: Decisión auditada

- **WHEN** una persona aprueba, modifica o rechaza una solicitud
- **THEN** la auditoría registra actor, IES, alcance, solicitud, estado anterior y nuevo, motivo, fecha y referencia documental segura

#### Scenario: Cambio de contexto

- **WHEN** el usuario cambia la IES activa o pierde vigencia de su responsabilidad
- **THEN** el sistema invalida las acciones pendientes fuera del nuevo alcance y conserva el historial autorizado
