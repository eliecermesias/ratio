import type { PlaneaIASyllabiaAgendaItem } from "../syllabia/contract.ts";

export function selectPublishedAgendaItems(items: PlaneaIASyllabiaAgendaItem[], requestedIds: string[]) {
  const uniqueIds = [...new Set(requestedIds.filter((id) => id.trim()))];
  const selected = uniqueIds.map((id) => items.find((item) => item.id === id));
  if (selected.some((item) => !item)) throw new Error("Uno de los temas seleccionados no pertenece a la agenda publicada de SyllabIA.");
  const complete = selected.filter((item): item is PlaneaIASyllabiaAgendaItem => Boolean(item && item.complete));
  if (complete.length !== selected.length) throw new Error("No puedes asociar al plan un tema incompleto de la agenda de SyllabIA.");
  return complete;
}
