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
  const [facultyId, setFacultyId] = useState("");
  const [programQuery, setProgramQuery] = useState("");
  const institutionInputRef = useRef<HTMLInputElement>(null);
  const programInputRef = useRef<HTMLInputElement>(null);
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
  }, [institutions, selectedInstitutionId]);
  useEffect(() => {
    const selectedProgram = programs.find((program) => program.id === selectedProgramId);
    setProgramQuery(selectedProgram?.name ?? "");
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
            const match = institutions.find((institution) => `${institution.name} - ${institution.municipalityName}`.toLocaleLowerCase("es-CO") === value.trim().toLocaleLowerCase("es-CO"));
            if (match && event.currentTarget.form) {
              setInstitutionId(String(match.id));
              setFacultyId("");
              if (institutionInputRef.current) institutionInputRef.current.value = String(match.id);
              submitForm(event.currentTarget.form);
            }
          }} placeholder="Escribe para buscar una IES" autoComplete="off" />
          <datalist id="curricia-institution-options">{institutions.filter((institution) => `${institution.name} ${institution.municipalityName}`.toLocaleLowerCase("es-CO").includes(institutionQuery.trim().toLocaleLowerCase("es-CO"))).slice(0, 20).map((institution) => <option key={institution.id} value={`${institution.name} - ${institution.municipalityName}`} />)}</datalist>
          <input ref={institutionInputRef} type="hidden" name="institutionId" value={institutionId} readOnly />
        </> : null}
      </label>
      <label>
        Facultad
        <select name="facultyId" value={facultyId} onChange={(event) => setFacultyId(event.currentTarget.value)}>
          <option value="">Seleccione una facultad</option>
          {faculties.map(([id, name]) => <option key={id} value={id ?? ""}>{name}</option>)}
        </select>
      </label>
      <label>
        Programa académico
        {institutions ? <>
          <input list="curricia-program-options" value={programQuery} onChange={(event) => {
            const value = event.currentTarget.value;
            setProgramQuery(value);
            const match = filteredPrograms.find((program) => program.name.toLocaleLowerCase("es-CO") === value.trim().toLocaleLowerCase("es-CO"));
            if (event.currentTarget.form && match) {
              if (programInputRef.current) programInputRef.current.value = String(match.id);
              submitForm(event.currentTarget.form);
            }
          }} placeholder="Escribe para buscar un programa" autoComplete="off" />
          <datalist id="curricia-program-options">{filteredPrograms.filter((program) => program.name.toLocaleLowerCase("es-CO").includes(programQuery.trim().toLocaleLowerCase("es-CO"))).slice(0, 20).map((program) => <option key={program.id} value={program.name} />)}</datalist>
          <input ref={programInputRef} type="hidden" name="programId" value={filteredPrograms.find((program) => program.name.toLocaleLowerCase("es-CO") === programQuery.trim().toLocaleLowerCase("es-CO"))?.id ?? ""} readOnly />
        </> : <select name="programId" value={selectedProgramId && filteredPrograms.some((program) => program.id === selectedProgramId) ? String(selectedProgramId) : ""} onChange={(event) => { if (event.currentTarget.form) submitForm(event.currentTarget.form); }}>
          <option value="">Seleccione un programa</option>
          {filteredPrograms.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
        </select>}
      </label>
    </form>
  );
}
