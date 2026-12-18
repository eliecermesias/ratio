# Documento de solicitud de recursos PlaneaIA

La plantilla `planeaia-resource-document.v1` se genera a partir de la fotografía persistida de una solicitud que ya no está en `DRAFT`. Incluye:

- destinatario capturado por el usuario: nombre, cargo, organización, correo y dirección;
- contexto académico: IES activa, programa, curso y período;
- trazabilidad de la solicitud: identificador, versión temporal, estado, solicitante y justificación;
- recursos solicitados: categoría, nombre, cantidad, unidad, notas y rango de necesidad;
- formato solicitado y versión de emisión.

La emisión crea un destinatario y un documento nuevos. Nunca sobrescribe una emisión anterior: el servicio incrementa `version` por solicitud y tipo de documento. La descarga JSON se realiza desde `/api/planeaia/documentos/:id` y registra `PLANEAIA_DOCUMENT_DOWNLOADED` sin incluir prompts, credenciales, secretos ni datos privados de la IA.

La generación no depende de fuentes externas de materiales. Si una búsqueda externa está indisponible, la solicitud conserva su contexto académico y el documento puede emitirse con los recursos registrados en la solicitud.
