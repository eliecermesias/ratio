import spanish from "./es-CO.json";
import english from "./en.json";

export const messages = { "es-CO": spanish, en: english } as const;
export type AppMessages = typeof spanish;

const catalogsHaveSameShape: [AppMessages, AppMessages] = [spanish, english];
void catalogsHaveSameShape;
