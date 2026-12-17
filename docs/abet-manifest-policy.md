# Política de carga del manifiesto ABET

La carga inicial de ABET en RATIO debe usar una publicación oficial de ABET y conservar, como mínimo, el código del marco, la versión exacta, el proveedor, la fuente consultada y la evidencia de aprobación académica.

En esta entrega no se inventa una versión ni se importa contenido automáticamente desde internet. El manifiesto debe ser aprobado por la institución antes de ejecutarse en producción y debe declarar:

- `code`: `ABET`.
- `version`: versión normativa exacta aprobada por la IES.
- `provider`: `ABET`.
- `sourceKind`: `OFFICIAL_PUBLICATION` o `CONTROLLED_MANIFEST` según la evidencia disponible.
- `sourceUri` y `evidence`: enlace y soporte documental de la aprobación.
- `criteria`: identificadores y textos tal como aparecen en la fuente aprobada.

El cargador de `importExternalFramework` es idempotente para la combinación `code + version`. Una versión publicada se considera inmutable: cualquier cambio requiere un manifiesto con una nueva versión. Los criterios importados quedan bloqueados para edición institucional y SyllabIA solo puede relacionarlos con RA, sin copiar ni alterar su texto.

## Candidatos oficiales identificados

La publicación aplicable depende de la comisión y del nombre/tipo del programa; no se debe crear un único catálogo ABET para todas las carreras:

- EAC, `2026-2027`, *Criteria for Accrediting Engineering Programs*: <https://www.abet.org/wp-content/uploads/2025/12/2026-2027_EAC_Criteria.pdf>.
- Computing, `2026-2027`, *Criteria for Accrediting Computing Programs*: <https://www.abet.org/accreditation/accreditation-criteria/criteria-for-accrediting-computing-programs-2026-2027/>.

Estos son candidatos documentales, no una aprobación institucional. El responsable académico debe seleccionar la comisión y ciclo para cada programa, registrar la evidencia de esa decisión y aprobar el manifiesto exacto antes de ejecutar la carga productiva. Hasta entonces, no debe ejecutarse una carga ABET productiva. En desarrollo se ejecutó una carga controlada solicitada para USB Cali; esa carga no constituye por sí sola la aprobación institucional requerida para producción.

Los criterios importados desde un manifiesto aprobado se persisten con `immutable=true`, `origin=ACADEMIC_FRAMEWORK`, el código externo, la versión, la fuente y la evidencia; la edición institucional solo puede crear relaciones con RA, nunca alterar o eliminar el texto fuente.
