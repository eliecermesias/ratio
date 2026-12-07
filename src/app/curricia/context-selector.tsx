"use client";

import { useState } from "react";

type Institution = { id: number; name: string };
type Program = { id: number; name: string; institutionId: number };

export function CurriciaContextSelector({
  institutions,
  programs,
  selectedInstitutionId,
  selectedProgramId,
}: {
  institutions: Institution[];
  programs: Program[];
  selectedInstitutionId?: number;
  selectedProgramId?: number;
}) {
  const [institutionId, setInstitutionId] = useState(String(selectedInstitutionId ?? ""));
  const visiblePrograms = programs.filter((program) => program.institutionId === Number(institutionId));

  function submitForm(form: HTMLFormElement) {
    form.requestSubmit();
  }

  return (
    <form className="curricia-context-form" method="get">
      <label>
        IES
        <select
          name="institutionId"
          value={institutionId}
          onChange={(event) => {
            setInstitutionId(event.currentTarget.value);
            const form = event.currentTarget.form;
            const program = form?.elements.namedItem("programId") as HTMLSelectElement | null;
            if (program) program.value = "";
            if (form) submitForm(form);
          }}
        >
          <option value="">Selecciona una IES</option>
          {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
        </select>
      </label>
      <label>
        Programa académico
        <select name="programId" defaultValue={selectedProgramId ?? ""} onChange={(event) => { if (event.currentTarget.form) submitForm(event.currentTarget.form); }}>
          <option value="">Selecciona un programa</option>
          {visiblePrograms.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
        </select>
      </label>
    </form>
  );
}
