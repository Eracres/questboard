import { existsSync, readFileSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

function loadDatabaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/);
      if (match) return match[1].replace(/^["']|["']$/g, "");
    }
  }
  if (process.argv.includes("generate")) return "postgresql://localhost:5432/questboard";
  throw new Error("Falta DATABASE_URL. Copia .env.example a .env.local y pega la cadena de Neon.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: loadDatabaseUrl() },
  strict: true,
  verbose: true,
});
