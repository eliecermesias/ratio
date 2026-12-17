"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Program = { id: number; name: string; institutionId: number; institutionName: string; facultyId: number | null; facultyName: string };
type Institution = { id: number; name: string; municipalityName: string };

export function CurriciaProgramSelector({
  programs,
  institutions,
  selectedInstitutionId,
  selectedProgramId,
}: {
  programs: Program[];
  institutions?: Institution[];
  selectedInstitutionId?: number;
  selectedProgramId?: number;
}) {
  const [institutionId, setInstitutionId] = useState(selectedInstitutionId ? String(selectedInstitutionId) : "");
  const [institutionQuery, setInstitutionQuery] = useState("");
  const [institutionOptions, setInstitutionOptions] = useState<Institution[]>(institutions ?? []);
  const [institutionSearchPending, setInstitutionSearchPending] = useState(false);
  const [facultyId, setFacultyId] = useState("");
  const institutionInputRef = useRef<HTMLInputElement>(null);
  const institutionPrograms = useMemo(() => programs.filter((program) => !institutionId || String(program.institutionId) === institutionId), [programs, institutionId]);
  const faculties = useMemo(() => [...new Map(institutionPrograms.filter((program) => program.facultyId !== null).map((program) => [program.facultyId, program.facultyName])).entries()].sort((left, right) => left[1].localeCompare(right[1], "es-CO")), [institutionPrograms]);
  const filteredPrograms = useMemo(() => institutionPrograms.filter((program) => !facultyId || String(program.facultyId) === facultyId), [institutionPrograms, facultyId]);
  useEffect(() => {
    if (facultyId && !faculties.some(([id]) => String(id) === facultyId)) setFacultyId("");
  }, [faculties, facultyId]);
  useEffect(() => {
    setInstitutionId(selectedInstitutionId ? String(selectedInstitutionId) : "");
    const selectedInstitution = institutions?.find((institution) => institution.id === selectedInstitutionId);
    setInstitutionQuery(selectedInstitution ? `${selectedInstitution.name} - ${selectedInstitution.municipalityName}` : "");
    setInstitutionOptions(institutions ?? []);
  }, [institutions, selectedInstitutionId]);
  useEffect(() => {
    if (!institutions) return;
    const query = institutionQuery.trim();
    if (query.length < 2) {
      setInstitutionOptions(institutions);
      setInstitutionSearchPending(false);
      return;
    }
    const controller = new AbortController();
    setInstitutionSearchPending(true);
    fetch(`/api/catalog/institutions/search?q=${encodeURIComponent(query)}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("No fue posible consultar las IES.");
        const data = await response.json() as { institutions?: Institution[] };
        setInstitutionOptions(data.institutions ?? []);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setInstitutionOptions([]);
      })
      .finally(() => setInstitutionSearchPending(false));
    return () => controller.abort();
  }, [institutions, institutionQuery]);
  useEffect(() => {
    const selectedProgram = programs.find((program) => program.id === selectedProgramId);
    setFacultyId(selectedProgram?.facultyId === null || selectedProgram?.facultyId === undefined ? "" : String(selectedProgram.facultyId));
  }, [programs, selectedProgramId]);
  function submitForm(form: HTMLFormElement) {
    form.requestSubmit();
  }

  return (
    <form className={`curricia-context-form${institutions ? " curricia-context-form-with-institution" : ""}`} method="get">
      <label>
        {institutions ? <>
          IES
          <input list="curricia-institution-options" value={institutionQuery} onChange={(event) => {
            const value = event.currentTarget.value;
            setInstitutionQuery(value);
            const match = institutionOptions.find((institution) => `${institution.name} - ${institution.municipalityName}`.toLocaleLowerCase("es-CO") === value.trim().toLocaleLowerCase("es-CO"));
            if (match && event.currentTarget.form) {
              setInstitutionId(String(match.id));
              setFacultyId("");
              if (institutionInputRef.current) institutionInputRef.current.value = String(match.id);
              submitForm(event.currentTarget.form);
            } else {
              setInstitutionId("");
              setFacultyId("");
              if (institutionInputRef.current) institutionInputRef.current.value = "";
            }
          }} placeholder="Escribe para buscar una IES" autoComplete="off" />
          <datalist id="curricia-institution-options">{institutionOptions.map((institution) => <option key={institution.id} value={`${institution.name} - ${institution.municipalityName}`} />)}</datalist>
          <small className="curricia-institution-search-status" aria-live="polite">{institutionSearchPending ? "Buscando IES…" : institutionQuery.trim().length < 2 ? "Escribe al menos 2 caracteres para buscar." : `${institutionOptions.length} IES encontradas`}</small>
          <input ref={institutionInputRef} type="hidden" name="institutionId" value={institutionId} readOnly />
        </> : null}
      </label>
      <label>
        Facultad
        <select name="facultyId" value={facultyId} disabled={Boolean(institutions) && !institutionId} onChange={(event) => setFacultyId(event.currentTarget.value)}>
          <option value="">Seleccione una facultad</option>
          {faculties.map(([id, name]) => <option key={id} value={id ?? ""}>{name}</option>)}
        </select>
      </label>
      <label>
        Programa académico
        <select name="programId" value={selectedProgramId && filteredPrograms.some((program) => program.id === selectedProgramId) ? String(selectedProgramId) : ""} disabled={!facultyId || (Boolean(institutions) && !institutionId)} onChange={(event) => { if (event.currentTarget.form) submitForm(event.currentTarget.form); }}>
          <option value="">Seleccione un programa</option>
          {filteredPrograms.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
        </select>
      </label>
    </form>
  );
}
