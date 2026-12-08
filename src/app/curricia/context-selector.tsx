"use client";

type Program = { id: number; name: string };

export function CurriciaProgramSelector({
  programs,
  selectedProgramId,
}: {
  programs: Program[];
  selectedProgramId?: number;
}) {
  function submitForm(form: HTMLFormElement) {
    form.requestSubmit();
  }

  return (
    <form className="curricia-context-form" method="get">
      <label>
        Programa académico
        <select name="programId" defaultValue={selectedProgramId ?? ""} onChange={(event) => { if (event.currentTarget.form) submitForm(event.currentTarget.form); }}>
          <option value="">Selecciona un programa</option>
          {programs.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
        </select>
      </label>
    </form>
  );
}
