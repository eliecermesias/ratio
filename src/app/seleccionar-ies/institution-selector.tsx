"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { BuildingOffice2Icon, CheckCircleIcon, ArrowPathIcon } from "@heroicons/react/24/outline";
import { searchInstitutionOptions, selectInstitutionContextAction } from "./actions";

type Institution = { id: number; officialName: string; shortName: string | null; municipalityName: string | null; departmentName: string | null; sniesCode: string };

function institutionAcronym(institution: Institution) {
  if (institution.shortName?.trim()) return institution.shortName.trim().toUpperCase();
  const normalized = institution.officialName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-CO");
  if (normalized.includes("universidad de san buenaventura")) return "USB";
  if (normalized.includes("universidad santiago de cali")) return "USC";
  return "";
}

export function InstitutionSelector({ institutions }: { institutions: Institution[] }) {
  const [state, formAction, pending] = useActionState(selectInstitutionContextAction, { error: "" });
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Institution[]>(institutions);
  const [isSearching, startSearch] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const requestId = useRef(0);
  useEffect(() => {
    if (institutions.length === 1 && !pending) {
      setSelected(institutions[0].id);
      const timer = window.setTimeout(() => formRef.current?.requestSubmit(), 450);
      return () => window.clearTimeout(timer);
    }
  }, [institutions, pending]);
  useEffect(() => {
    const normalized = query.trim();
    if (normalized.length < 2) {
      setSearchResults(institutions);
      return;
    }

    // La pantalla ya recibe todas las IES accesibles para la cuenta. Esto evita
    // depender de una ruta de búsqueda reservada para operadores de plataforma
    // y permite que docentes y demás perfiles encuentren su IES asociada.
    if (institutions.length > 0) {
      setSearchResults(institutions);
      return;
    }

    const currentRequest = ++requestId.current;
    const timer = window.setTimeout(() => {
      startSearch(async () => {
        const result = await searchInstitutionOptions(normalized);
        if (currentRequest === requestId.current) setSearchResults(result);
      });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [institutions, query]);
  const localQuery = query.trim().toLocaleLowerCase("es-CO");
  const hasQuery = localQuery.length >= 2;
  const filteredInstitutions = hasQuery ? searchResults.filter((institution) => `${institutionAcronym(institution)} ${institution.officialName} ${institution.municipalityName ?? ""} ${institution.departmentName ?? ""} ${institution.sniesCode}`.toLocaleLowerCase().includes(localQuery)) : [];
  return <form ref={formRef} className="institution-selector" action={formAction} aria-busy={pending || isSearching}><div className="institution-selector-heading"><span className="institution-selector-icon"><BuildingOffice2Icon aria-hidden="true" /></span><div><p className="eyebrow">Contexto institucional</p><h1>Selecciona tu institución</h1><p>Elige la IES que quieres utilizar en RATIO. Puedes cambiarla después.</p></div></div><label className="institution-search">Buscar institución<input autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre, sigla, ciudad o código SNIES" aria-describedby="institution-search-help" /><small id="institution-search-help">Escribe al menos 2 caracteres para buscar en el catálogo disponible.</small></label>{isSearching && <div className="institution-search-status" role="status" aria-live="polite">Buscando instituciones…</div>}<div className="institution-choice-grid">{filteredInstitutions.map((institution) => { const acronym = institutionAcronym(institution); return <button className={`institution-choice${selected === institution.id ? " is-selected" : ""}`} type="submit" name="institutionId" value={institution.id} key={institution.id} onClick={() => setSelected(institution.id)} disabled={pending}><span className="institution-choice-mark">{selected === institution.id ? <CheckCircleIcon aria-hidden="true" /> : <BuildingOffice2Icon aria-hidden="true" />}</span><span><strong>{acronym ? `${acronym} · ` : ""}{institution.officialName}</strong><small>{[institution.municipalityName, institution.departmentName].filter(Boolean).join(" · ") || "Institución activa"}</small><small>SNIES {institution.sniesCode}</small></span></button>; })}</div>{hasQuery && filteredInstitutions.length === 0 && !isSearching && <p className="security-empty-state" role="status">No encontramos una IES con esos datos. Prueba con otro nombre, ciudad o código SNIES.</p>}{pending && <div className="institution-loading" role="status" aria-live="polite"><ArrowPathIcon aria-hidden="true" /><span>Preparando tu espacio…</span></div>}{state.error && <div className="form-error" role="alert">{state.error}</div>}</form>;
}
