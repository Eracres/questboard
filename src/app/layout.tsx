import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://questboard.vercel.app"),
  title: "QuestBoard | Tablero de misiones en tiempo real",
  description: "Tablero colaborativo de misiones friki: crea gestas, mueve tarjetas entre la taberna y el botín, gana XP y comenta con tu party en tiempo real.",
  keywords: ["tablero colaborativo", "tiempo real", "misiones", "kanban", "Next.js", "TypeScript"],
  openGraph: {
    title: "QuestBoard | Tablero de misiones en tiempo real",
    description: "Tus tareas, como misiones de gremio: XP, niveles, party y botín.",
    type: "website",
    locale: "es_ES",
  },
  twitter: { card: "summary_large_image", title: "QuestBoard", description: "Tablero de misiones colaborativo en tiempo real." },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
