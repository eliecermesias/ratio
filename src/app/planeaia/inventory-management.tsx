"use client";

import { useState, type FormEvent } from "react";
import {
  ArchiveBoxIcon,
  PencilSquareIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";

type Space = {
  id: number;
  code: string | null;
  name: string;
  type:
    | "CLASSROOM"
    | "LABORATORY"
    | "SPORTS"
    | "COURT"
    | "POOL"
    | "GYM"
    | "AUDITORIUM"
    | "MUSIC";
  capacity: number | null;
  locationLabel: string | null;
  status: "ACTIVE" | "INACTIVE" | "MAINTENANCE";
};
type Resource = {
  id: number;
  name: string;
  category:
    | "AMBIENT"
    | "LABORATORY"
    | "AUDIOVISUAL"
    | "SOFTWARE"
    | "INSTRUMENT"
    | "EQUIPMENT"
    | "SUPPLY";
  unit: string;
  quantityAvailable: number | null;
  availabilityStatus: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "MAINTENANCE";
};
type SpaceDraft = {
  id: number | null;
  code: string;
  name: string;
  type: Space["type"];
  capacity: string;
  locationLabel: string;
  status: Space["status"];
};
type ResourceDraft = {
  id: number | null;
  name: string;
  category: Resource["category"];
  unit: string;
  quantityAvailable: string;
  availabilityStatus: Resource["availabilityStatus"];
};

const categoryLabels: Record<Resource["category"], string> = {
  AMBIENT: "Ambiente",
  LABORATORY: "Laboratorio",
  AUDIOVISUAL: "Audiovisual",
  SOFTWARE: "Software",
  INSTRUMENT: "Instrumento",
  EQUIPMENT: "Equipo",
  SUPPLY: "Insumo",
};
const resourceStatusLabels: Record<Resource["availabilityStatus"], string> = {
  AVAILABLE: "Disponible",
  PARTIAL: "Parcial",
  UNAVAILABLE: "No disponible",
  MAINTENANCE: "Mantenimiento",
};
const spaceStatusLabels: Record<Space["status"], string> = {
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
  MAINTENANCE: "Mantenimiento",
};
const spaceTypeLabels: Record<Space["type"], string> = {
  CLASSROOM: "Aula",
  LABORATORY: "Laboratorio",
  SPORTS: "Espacio deportivo",
  COURT: "Cancha",
  POOL: "Piscina",
  GYM: "Gimnasio",
  AUDITORIUM: "Auditorio",
  MUSIC: "Música",
};
const emptySpace: SpaceDraft = {
  id: null,
  code: "",
  name: "",
  type: "CLASSROOM",
  capacity: "",
  locationLabel: "",
  status: "ACTIVE",
};
const emptyResource: ResourceDraft = {
  id: null,
  name: "",
  category: "LABORATORY",
  unit: "unidad",
  quantityAvailable: "",
  availabilityStatus: "AVAILABLE",
};

export function PlaneaIAInventoryManagement({
  spaces,
  resources,
  canManage,
  saveSpace,
  archiveSpace,
  saveResource,
  archiveResource,
}: {
  spaces: Space[];
  resources: Resource[];
  canManage: boolean;
  saveSpace: (form: FormData) => Promise<void>;
  archiveSpace: (form: FormData) => Promise<void>;
  saveResource: (form: FormData) => Promise<void>;
  archiveResource: (form: FormData) => Promise<void>;
}) {
  const [spaceQuery, setSpaceQuery] = useState("");
  const [spaceBuildingFilter, setSpaceBuildingFilter] = useState("ALL");
  const [spaceTypeFilter, setSpaceTypeFilter] = useState<Space["type"] | "ALL">("ALL");
  const [resourceQuery, setResourceQuery] = useState("");
  const [resourceCategoryFilter, setResourceCategoryFilter] = useState<Resource["category"] | "ALL">("ALL");
  const [resourceStatusFilter, setResourceStatusFilter] = useState<Resource["availabilityStatus"] | "ALL">("ALL");
  const [spaceDraft, setSpaceDraft] = useState<SpaceDraft>(emptySpace);
  const [resourceDraft, setResourceDraft] =
    useState<ResourceDraft>(emptyResource);
  const [dialog, setDialog] = useState<"space" | "resource" | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const buildingOptions = Array.from(
    new Set(
      spaces
        .map((space) => space.locationLabel?.trim())
        .filter((location): location is string => Boolean(location)),
    ),
  ).sort((left, right) => left.localeCompare(right, "es-CO"));
  const filteredSpaces = spaces.filter((space) => {
    const matchesQuery = `${space.name} ${space.code ?? ""} ${space.locationLabel ?? ""}`
      .toLocaleLowerCase("es-CO")
      .includes(spaceQuery.trim().toLocaleLowerCase("es-CO"));
    const matchesBuilding =
      spaceBuildingFilter === "ALL" || space.locationLabel === spaceBuildingFilter;
    const matchesType = spaceTypeFilter === "ALL" || space.type === spaceTypeFilter;
    return matchesQuery && matchesBuilding && matchesType;
  });
  const filteredResources = resources.filter((resource) => {
    const matchesQuery = `${resource.name} ${categoryLabels[resource.category]}`
      .toLocaleLowerCase("es-CO")
      .includes(resourceQuery.trim().toLocaleLowerCase("es-CO"));
    const matchesCategory =
      resourceCategoryFilter === "ALL" || resource.category === resourceCategoryFilter;
    const matchesStatus =
      resourceStatusFilter === "ALL" || resource.availabilityStatus === resourceStatusFilter;
    return matchesQuery && matchesCategory && matchesStatus;
  });
  function openSpace(space?: Space) {
    setMessage("");
    setSpaceDraft(
      space
        ? {
            id: space.id,
            code: space.code ?? "",
            name: space.name,
            type: space.type,
            capacity: space.capacity ? String(space.capacity) : "",
            locationLabel: space.locationLabel ?? "",
            status: space.status,
          }
        : emptySpace,
    );
    setDialog("space");
  }
  function openResource(resource?: Resource) {
    setMessage("");
    setResourceDraft(
      resource
        ? {
            id: resource.id,
            name: resource.name,
            category: resource.category,
            unit: resource.unit,
            quantityAvailable:
              resource.quantityAvailable === null
                ? ""
                : String(resource.quantityAvailable),
            availabilityStatus: resource.availabilityStatus,
          }
        : emptyResource,
    );
    setDialog("resource");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData(event.currentTarget);
      if (dialog === "space") {
        await saveSpace(form);
        setMessage(spaceDraft.id ? "Espacio actualizado." : "Espacio creado.");
      } else if (dialog === "resource") {
        await saveResource(form);
        setMessage(
          resourceDraft.id ? "Recurso actualizado." : "Recurso creado.",
        );
      }
      setDialog(null);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No fue posible guardar.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function archive(kind: "space" | "resource", id: number) {
    if (
      !window.confirm(
        `¿Deseas desactivar este ${kind === "space" ? "espacio" : "recurso"}?`,
      )
    )
      return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set(kind === "space" ? "spaceId" : "resourceId", String(id));
      if (kind === "space") await archiveSpace(form);
      else await archiveResource(form);
      setMessage(`${kind === "space" ? "Espacio" : "Recurso"} desactivado.`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No fue posible desactivar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="planeaia-inventory-workspace"
      aria-labelledby="planeaia-inventory-title"
    >
      <div className="planeaia-inventory-heading">
        <div>
          <p className="eyebrow">PlaneaIA · catálogo institucional</p>
          <h2 id="planeaia-inventory-title">Espacios y recursos académicos</h2>
          <p>
            Administra aulas, laboratorios, espacios deportivos y ambientes
            especiales para programar cursos sin duplicar solicitudes.
          </p>
        </div>
        <span className="planeaia-source-badge">
          {canManage ? "Gestión de director" : "Consulta institucional"}
        </span>
      </div>
      {message ? (
        <p className="planeaia-feedback" role="status">
          {message}
        </p>
      ) : null}
      <div className="planeaia-inventory-grid">
        <section
          className="planeaia-inventory-panel"
          aria-labelledby="planeaia-spaces-title"
        >
          <div className="planeaia-inventory-panel-heading">
            <div>
              <h3 id="planeaia-spaces-title">Espacios académicos</h3>
              <p>
                Aulas, laboratorios, deporte formativo y ambientes especiales.
              </p>
            </div>
            {canManage ? (
              <button
                type="button"
                className="button button-secondary button-small planeaia-inventory-add-button"
                onClick={() => openSpace()}
              >
                <PlusIcon aria-hidden="true" /> Nuevo espacio
              </button>
            ) : null}
          </div>
          <div className="planeaia-inventory-filter-row">
            <label className="planeaia-inventory-search">
              Buscar espacio
              <input
                type="search"
                value={spaceQuery}
                onChange={(event) => setSpaceQuery(event.target.value)}
                placeholder="Nombre, código o ubicación"
              />
            </label>
            <label className="planeaia-inventory-filter-field">
              Edificio
              <select
                value={spaceBuildingFilter}
                onChange={(event) => setSpaceBuildingFilter(event.target.value)}
                aria-label="Filtrar espacios por edificio"
              >
                <option value="ALL">Todos los edificios</option>
                {buildingOptions.map((building) => (
                  <option value={building} key={building}>
                    {building}
                  </option>
                ))}
              </select>
            </label>
            <label className="planeaia-inventory-filter-field">
              Categoría
              <select
                value={spaceTypeFilter}
                onChange={(event) =>
                  setSpaceTypeFilter(event.target.value as Space["type"] | "ALL")
                }
                aria-label="Filtrar espacios por categoría"
              >
                <option value="ALL">Todas las categorías</option>
                {Object.entries(spaceTypeLabels).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="planeaia-inventory-table-wrap">
            <table className="planeaia-inventory-table">
              <caption className="sr-only">
                Espacios académicos de la institución
              </caption>
              <thead>
                <tr>
                  <th>Espacio</th>
                  <th>Tipo</th>
                  <th>Capacidad</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredSpaces.map((space) => (
                  <tr key={space.id}>
                    <td data-label="Espacio">
                      <strong>{space.name}</strong>
                      <small>
                        {space.code || "Sin código"}
                        {space.locationLabel ? ` · ${space.locationLabel}` : ""}
                      </small>
                    </td>
                    <td data-label="Tipo">{spaceTypeLabels[space.type]}</td>
                    <td data-label="Capacidad">{space.capacity ?? "—"}</td>
                    <td data-label="Estado">
                      <span className="planeaia-table-status">
                        {spaceStatusLabels[space.status]}
                      </span>
                    </td>
                    <td data-label="Acciones">
                      {canManage ? (
                        <div className="planeaia-table-actions">
                          <button
                            type="button"
                            className="planeaia-table-icon-button"
                            onClick={() => openSpace(space)}
                            aria-label={`Editar ${space.name}`}
                            title="Editar"
                          >
                            <PencilSquareIcon aria-hidden="true" />
                          </button>
                          {space.status !== "INACTIVE" ? (
                            <button
                              type="button"
                              className="planeaia-table-icon-button is-danger"
                              onClick={() => void archive("space", space.id)}
                              aria-label={`Desactivar ${space.name}`}
                              title="Desactivar"
                            >
                              <ArchiveBoxIcon aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <span>Consulta</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filteredSpaces.length ? (
              <div className="planeaia-readonly-empty">
                No hay espacios registrados.
              </div>
            ) : null}
          </div>
        </section>
        <section
          className="planeaia-inventory-panel"
          aria-labelledby="planeaia-resources-title"
        >
          <div className="planeaia-inventory-panel-heading">
            <div>
              <h3 id="planeaia-resources-title">Recursos</h3>
              <p>Laboratorio, audiovisual, software, equipos e insumos.</p>
            </div>
            {canManage ? (
              <button
                type="button"
                className="button button-secondary button-small planeaia-inventory-add-button"
                onClick={() => openResource()}
              >
                <PlusIcon aria-hidden="true" /> Nuevo recurso
              </button>
            ) : null}
          </div>
          <div className="planeaia-inventory-filter-row">
            <label className="planeaia-inventory-search">
              Buscar recurso
              <input
                type="search"
                value={resourceQuery}
                onChange={(event) => setResourceQuery(event.target.value)}
                placeholder="Nombre o categoría"
              />
            </label>
            <label className="planeaia-inventory-filter-field">
              Categoría
              <select
                value={resourceCategoryFilter}
                onChange={(event) =>
                  setResourceCategoryFilter(
                    event.target.value as Resource["category"] | "ALL",
                  )
                }
                aria-label="Filtrar recursos por categoría"
              >
                <option value="ALL">Todas las categorías</option>
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="planeaia-inventory-filter-field">
              Estado
              <select
                value={resourceStatusFilter}
                onChange={(event) =>
                  setResourceStatusFilter(
                    event.target.value as Resource["availabilityStatus"] | "ALL",
                  )
                }
                aria-label="Filtrar recursos por estado"
              >
                <option value="ALL">Todos los estados</option>
                {Object.entries(resourceStatusLabels).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="planeaia-inventory-table-wrap">
            <table className="planeaia-inventory-table planeaia-resource-table">
              <caption className="sr-only">
                Recursos académicos de la institución
              </caption>
              <thead>
                <tr>
                  <th>Recurso</th>
                  <th>Categoría</th>
                  <th>Unidad</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredResources.map((resource) => (
                  <tr key={resource.id}>
                    <td data-label="Recurso">
                      <strong>{resource.name}</strong>
                    </td>
                    <td data-label="Categoría">
                      {categoryLabels[resource.category]}
                    </td>
                    <td data-label="Unidad">{resource.unit}</td>
                    <td data-label="Acciones">
                      {canManage ? (
                        <div className="planeaia-table-actions">
                          <button
                            type="button"
                            className="planeaia-table-icon-button"
                            onClick={() => openResource(resource)}
                            aria-label={`Editar ${resource.name}`}
                            title="Editar"
                          >
                            <PencilSquareIcon aria-hidden="true" />
                          </button>
                          {resource.availabilityStatus !== "UNAVAILABLE" ? (
                            <button
                              type="button"
                              className="planeaia-table-icon-button is-danger"
                              onClick={() =>
                                void archive("resource", resource.id)
                              }
                              aria-label={`Desactivar ${resource.name}`}
                              title="Desactivar"
                            >
                              <ArchiveBoxIcon aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <span>Consulta</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filteredResources.length ? (
              <div className="planeaia-readonly-empty">
                No hay recursos registrados.
              </div>
            ) : null}
          </div>
        </section>
      </div>
      {dialog === "space" ? (
        <>
          <div
            className="planeaia-inventory-backdrop"
            role="presentation"
            onClick={() => setDialog(null)}
          />
          <dialog
            open
            className="planeaia-inventory-dialog"
            aria-labelledby="planeaia-space-dialog-title"
            aria-modal="true"
            onCancel={(event) => {
              event.preventDefault();
              setDialog(null);
            }}
          >
            <form onSubmit={(event) => void submit(event)}>
              <h3 id="planeaia-space-dialog-title">
                {spaceDraft.id ? "Editar espacio" : "Nuevo espacio"}
              </h3>
              <label>
                Nombre del espacio
                <input
                  name="name"
                  value={spaceDraft.name}
                  onChange={(event) =>
                    setSpaceDraft({ ...spaceDraft, name: event.target.value })
                  }
                  placeholder="Aula 101, cancha múltiple, piscina…"
                  required
                />
              </label>
              <label>
                Ubicación / edificio
                <input
                  name="locationLabel"
                  list="planeaia-space-location-options"
                  value={spaceDraft.locationLabel}
                  onChange={(event) =>
                    setSpaceDraft({
                      ...spaceDraft,
                      locationLabel: event.target.value,
                    })
                  }
                  placeholder="Edificio Cedros, Edificio El Lago…"
                />
                <small>Indica la sede, edificio, bloque o zona.</small>
                <datalist id="planeaia-space-location-options">
                  <option value="Edificio Cedros" />
                  <option value="Edificio El Lago" />
                  <option value="Campus deportivo" />
                  <option value="Auditorio" />
                </datalist>
              </label>
              <label>
                Tipo
                <select
                  name="type"
                  value={spaceDraft.type}
                  onChange={(event) =>
                    setSpaceDraft({
                      ...spaceDraft,
                      type: event.target.value as SpaceDraft["type"],
                    })
                  }
                >
                  <option value="CLASSROOM">Aula</option>
                  <option value="LABORATORY">Laboratorio</option>
                  <option value="SPORTS">Espacio deportivo</option>
                  <option value="COURT">Cancha</option>
                  <option value="POOL">Piscina</option>
                  <option value="GYM">Gimnasio</option>
                  <option value="AUDITORIUM">Auditorio</option>
                  <option value="MUSIC">Música</option>
                </select>
              </label>
              <label>
                Capacidad
                <input
                  name="capacity"
                  type="number"
                  min="1"
                  value={spaceDraft.capacity}
                  onChange={(event) =>
                    setSpaceDraft({
                      ...spaceDraft,
                      capacity: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                Código interno
                <input
                  name="code"
                  value={spaceDraft.code}
                  onChange={(event) =>
                    setSpaceDraft({ ...spaceDraft, code: event.target.value })
                  }
                  placeholder="Opcional"
                />
              </label>
              <label>
                Estado
                <select
                  name="status"
                  value={spaceDraft.status}
                  onChange={(event) =>
                    setSpaceDraft({
                      ...spaceDraft,
                      status: event.target.value as SpaceDraft["status"],
                    })
                  }
                >
                  <option value="ACTIVE">Activo</option>
                  <option value="MAINTENANCE">Mantenimiento</option>
                  <option value="INACTIVE">Inactivo</option>
                </select>
              </label>
              <input type="hidden" name="spaceId" value={spaceDraft.id ?? ""} />
              <div className="planeaia-dialog-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setDialog(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={busy}
                >
                  {busy ? "Guardando…" : "Guardar"}
                </button>
              </div>
            </form>
          </dialog>
        </>
      ) : null}
      {dialog === "resource" ? (
        <>
          <div
            className="planeaia-inventory-backdrop"
            role="presentation"
            onClick={() => setDialog(null)}
          />
          <dialog
            open
            className="planeaia-inventory-dialog"
            aria-labelledby="planeaia-resource-dialog-title"
            aria-modal="true"
            onCancel={(event) => {
              event.preventDefault();
              setDialog(null);
            }}
          >
            <form onSubmit={(event) => void submit(event)}>
              <h3 id="planeaia-resource-dialog-title">
                {resourceDraft.id ? "Editar recurso" : "Nuevo recurso"}
              </h3>
              <label>
                Nombre
                <input
                  name="name"
                  value={resourceDraft.name}
                  onChange={(event) =>
                    setResourceDraft({
                      ...resourceDraft,
                      name: event.target.value,
                    })
                  }
                  required
                />
              </label>
              <label>
                Categoría
                <select
                  name="category"
                  value={resourceDraft.category}
                  onChange={(event) =>
                    setResourceDraft({
                      ...resourceDraft,
                      category: event.target.value as ResourceDraft["category"],
                    })
                  }
                >
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Unidad
                <input
                  name="unit"
                  value={resourceDraft.unit}
                  onChange={(event) =>
                    setResourceDraft({
                      ...resourceDraft,
                      unit: event.target.value,
                    })
                  }
                  required
                />
              </label>
              <label>
                Cantidad disponible
                <input
                  name="quantityAvailable"
                  type="number"
                  min="0"
                  value={resourceDraft.quantityAvailable}
                  onChange={(event) =>
                    setResourceDraft({
                      ...resourceDraft,
                      quantityAvailable: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                Estado
                <select
                  name="availabilityStatus"
                  value={resourceDraft.availabilityStatus}
                  onChange={(event) =>
                    setResourceDraft({
                      ...resourceDraft,
                      availabilityStatus: event.target
                        .value as ResourceDraft["availabilityStatus"],
                    })
                  }
                >
                  {Object.entries(resourceStatusLabels).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <input
                type="hidden"
                name="resourceId"
                value={resourceDraft.id ?? ""}
              />
              <div className="planeaia-dialog-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setDialog(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={busy}
                >
                  {busy ? "Guardando…" : "Guardar"}
                </button>
              </div>
            </form>
          </dialog>
        </>
      ) : null}
    </section>
  );
}
