# RATIO-SAD-001
# Modelo de Seguridad, Multi-Tenancy, Auditoría y Protección de Datos

**Proyecto:** RATIO - Academic Intelligence Platform  
**Versión:** 1.0  
**Estado:** Documento Base de Arquitectura  
**Autor:** Equipo de Arquitectura de Software  
**Fecha:** 2026

---

# 1. Introducción

## 1.1 Propósito

Este documento define la arquitectura de seguridad, aislamiento de datos, gestión de identidades, control de acceso, auditoría y protección de datos para la plataforma **RATIO**.

Su objetivo es garantizar que múltiples Instituciones de Educación Superior (IES) puedan operar sobre una misma infraestructura tecnológica sin comprometer la privacidad, integridad y confidencialidad de la información.

---

## 1.2 Alcance

Este documento aplica a todos los módulos de la plataforma:

- CurricIA
- SyllabIA
- PlaneaIA
- GeneraIA
- EvalIA
- ImpactIA
- GovernIA
- Portal Docente
- Portal Estudiante
- Aplicaciones móviles
- APIs públicas y privadas

---

# 2. Principios Arquitectónicos

## 2.1 Seguridad por Diseño

Toda funcionalidad deberá considerar los requisitos de seguridad desde su concepción.

---

## 2.2 Mínimo Privilegio

Los usuarios tendrán únicamente los permisos estrictamente necesarios para realizar sus funciones.

---

## 2.3 Aislamiento Institucional

La información perteneciente a una institución nunca podrá ser accesible por usuarios de otras instituciones sin autorización explícita.

---

## 2.4 Trazabilidad Total

Todas las acciones relevantes deberán quedar registradas para propósitos de auditoría.

---

## 2.5 Contexto Institucional Activo

Toda operación dentro de RATIO deberá ejecutarse bajo una Institución Activa (Institution Context).

---

# 3. Arquitectura Multi-Tenant

---

## 3.1 Definición de Tenant

Un Tenant corresponde a una Institución de Educación Superior registrada dentro de la plataforma.

Ejemplos:

```text
Universidad ICESI

Universidad del Valle

Universidad Javeriana

Universidad Nacional

Universidad San Buenaventura
```

---

## 3.2 Modelo de Operación

Todos los tenants comparten:

```text
Aplicación Web

APIs

Infraestructura

Servicios IA

Base de Datos
```

Sin embargo, sus datos permanecen aislados.

---

## 3.3 Estrategia de Multi-Tenancy

### Shared Database - Shared Schema

Todos los tenants utilizan la misma base de datos y esquema.

El aislamiento se realiza mediante:

```python
institution_id
```

presente en todas las entidades de negocio.

---

## 3.4 Contexto Institucional

Toda sesión tendrá una institución activa.

```python
current_institution
```

Ejemplo:

```text
Usuario:
Eliecer López

Instituciones:

- USB
- ICESI
- Javeriana
```

Al ingresar:

```text
Institución Activa:
ICESI
```

Todas las consultas se ejecutarán dentro de dicho contexto.

---

# 4. Gestión de Identidad

---

## 4.1 Usuario

Representa una identidad única dentro de la plataforma.

```python
User
```

Atributos:

```text
id
email
password
last_login
is_active
created_at
updated_at
```

---

## 4.2 Perfil de Usuario

Información personal.

```python
UserProfile
```

```text
nombres
apellidos
foto
idioma
zona_horaria
preferencias
```

---

# 5. Gestión de Instituciones

---

## 5.1 Catálogo Maestro

```python
InstitutionMaster
```

Representa instituciones registradas oficialmente.

Atributos:

```text
snies
nombre
pais
ciudad
tipo
estado
```

---

## 5.2 Institución Operativa

```python
Institution
```

Representa una institución habilitada dentro de RATIO.

---

# 6. Relación Usuario - Institución

---

## 6.1 UserInstitution

Define la pertenencia de un usuario a una o varias instituciones.

```python
UserInstitution
```

Campos:

```text
user
institution
role
is_active
start_date
end_date
```

---

## 6.2 Ejemplo

```text
Usuario

Eliecer López

────────────────

USB
Rol: Docente

ICESI
Rol: Director Programa

Javeriana
Rol: Consultor
```

---

# 7. Modelo de Roles

---

## 7.1 Roles Institucionales

```text
Super Administrador

Rector

Vicerrector Académico

Decano

Director de Programa

Coordinador Curricular

Docente

Estudiante

Invitado
```

---

## 7.2 Roles Técnicos

```text
Administrador Plataforma

Administrador Seguridad

Administrador Integraciones

Auditor
```

---

# 8. Modelo de Permisos

Cada acción del sistema deberá estar protegida mediante permisos.

Ejemplos:

```text
curriculum.view
curriculum.create
curriculum.edit
curriculum.delete

syllabus.view
syllabus.create
syllabus.edit
syllabus.approve

evaluation.create
evaluation.grade

analytics.view
analytics.export

governance.approve
governance.audit
```

---

# 9. Seguridad de Datos

---

## 9.1 Regla Obligatoria

Todas las tablas de negocio deberán incluir:

```python
institution
created_by
created_at
updated_at
```

Ejemplo:

```python
class Syllabus
```

```python
institution
created_by
title
status
created_at
updated_at
```

---

## 9.2 Filtro Institucional Obligatorio

Incorrecto:

```python
Syllabus.objects.all()
```

Correcto:

```python
Syllabus.objects.filter(
    institution=current_institution
)
```

---

# 10. Niveles de Visibilidad

---

## 10.1 Información Personal

Visible únicamente para su propietario.

Ejemplos:

```text
Preferencias

Notificaciones

Historial IA

Borradores Privados

Configuraciones
```

---

## 10.2 Información Académica

Controlada mediante permisos y roles.

---

## 10.3 Información Institucional

Visible únicamente dentro de la institución correspondiente.

---

# 11. Seguridad de Inteligencia Artificial

---

## 11.1 Espacio Personal IA

Información privada.

```text
Conversaciones

Prompts

Historial

Plantillas Personales

Materiales Privados
```

---

## 11.2 Espacio Institucional IA

Información compartida.

```text
Plantillas Institucionales

Rúbricas Oficiales

Bibliografía Institucional

Casos de Estudio Compartidos

Prompts Institucionales
```

---

# 12. Auditoría

---

## 12.1 Objetivo

Garantizar trazabilidad completa de las operaciones realizadas dentro de la plataforma.

---

## 12.2 Entidad AuditLog

```python
AuditLog
```

Campos:

```text
id

institution

user

module

table_name

record_id

action

old_values

new_values

ip_address

user_agent

created_at
```

---

## 12.3 Acciones Auditables

```text
CREATE

UPDATE

DELETE

LOGIN

LOGOUT

EXPORT

APPROVAL

REJECTION

ROLE_CHANGE

PERMISSION_CHANGE
```

---

# 13. Protección de Datos

---

## 13.1 Datos Sensibles

Deben almacenarse cifrados:

```text
Correos electrónicos sensibles

Identificación personal

Tokens

Secretos API

Credenciales externas
```

---

## 13.2 Contraseñas

Las contraseñas nunca serán almacenadas en texto plano.

Utilizar:

```text
Argon2

PBKDF2

BCrypt
```

---

## 13.3 Cifrado de Comunicaciones

Todo acceso deberá realizarse mediante:

```text
HTTPS

TLS 1.3
```

---

# 14. Autenticación

---

## 14.1 Métodos Permitidos

```text
Usuario y Contraseña

Microsoft Entra ID

Google Workspace

LDAP Institucional

SAML 2.0
```

---

## 14.2 MFA

El sistema deberá soportar autenticación multifactor.

Ejemplos:

```text
Correo electrónico

Aplicación autenticadora

SMS

Llaves FIDO2
```

---

# 15. Arquitectura de Contexto

```text
┌──────────────────────┐
│       USER           │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ USER INSTITUTION     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│   INSTITUTION        │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│       ROLE           │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│    PERMISSIONS       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  BUSINESS MODULES    │
│                      │
│ CurricIA             │
│ SyllabIA             │
│ PlaneaIA             │
│ GeneraIA             │
│ EvalIA               │
│ ImpactIA             │
│ GovernIA             │
└──────────────────────┘
```

---

# 16. Decisiones Arquitectónicas

## DA-001

La plataforma utilizará arquitectura Multi-Tenant.

---

## DA-002

Todos los objetos de negocio deberán pertenecer a una institución.

---

## DA-003

Ningún usuario podrá acceder a información fuera de su contexto institucional.

---

## DA-004

Todos los cambios relevantes deberán auditarse.

---

## DA-005

Las operaciones estarán protegidas mediante roles y permisos.

---

## DA-006

El contexto institucional será persistente entre módulos.

---

# 17. Conclusión

La arquitectura de seguridad y multi-tenancy de RATIO garantiza:

- Aislamiento institucional.
- Protección de datos personales.
- Escalabilidad nacional e internacional.
- Compatibilidad con múltiples universidades.
- Trazabilidad completa.
- Cumplimiento de buenas prácticas de seguridad.
- Base sólida para los módulos CurricIA, SyllabIA, PlaneaIA, GeneraIA, EvalIA, ImpactIA y GovernIA.