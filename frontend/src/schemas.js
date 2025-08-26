// schemas.js — Zod via CDN ESM (sem build)
import { z } from "https://cdn.jsdelivr.net/npm/zod@3.23.8/+esm";

// Schema da linha normalizada que o extrato usa
export const NormalizedRow = z.object({
  id: z.union([z.number(), z.string()]).optional(),
  data: z.string().optional(), // ISO string opcional
  tipo: z.enum(["DEBITO", "CREDITO"]),
  valor: z.number(),
  descricao: z.string().optional(),
});

// expõe globalmente pro extrato.js
window.Schemas = { NormalizedRow };
