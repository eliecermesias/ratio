const forbiddenAuditKeyPattern = /(password|secret|credential|token|api.?key|prompt|private.?history|access.?key)/i;

export function assertPlaneaIAAuditChangesSafe(value: unknown, path = "changes"): true {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertPlaneaIAAuditChangesSafe(item, `${path}[${index}]`));
    return true;
  }
  if (!value || typeof value !== "object") return true;
  for (const [key, nested] of Object.entries(value)) {
    if (forbiddenAuditKeyPattern.test(key)) throw new Error(`El evento de auditoría no puede incluir ${path}.${key}.`);
    assertPlaneaIAAuditChangesSafe(nested, `${path}.${key}`);
  }
  return true;
}
