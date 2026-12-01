export function programCodeLabel(code: string) {
  return code.startsWith("SIN-SNIES-") ? "SNIES no informado" : `SNIES ${code}`;
}
