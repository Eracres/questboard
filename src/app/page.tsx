import QuestBoard from "@/components/quest-board";

export default function Home() {
  return (
    <main>
      <header className="border-b border-stone-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <p className="text-xl font-black">🗡️ QuestBoard</p>
          <a href="#tablero" className="rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-stone-950 hover:bg-amber-400">
            Ir al tablón
          </a>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-4 pb-4 pt-14 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-amber-400">Tablero colaborativo · tiempo real</p>
        <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-black sm:text-6xl">
          Tus tareas son misiones. Tu equipo, una party. ⚔️
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-stone-400">
          Publica gestas en la taberna, arrástralas a la aventura y cobra el botín en XP.
          Clases de misión, prioridades, fechas límite, logros, estadísticas del gremio y sincronización en vivo entre pestañas, sin registro.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
          {["🍺 Taberna", "⚔️ En aventura", "🏆 Botín conseguido", "⭐ XP y niveles", "🎖️ Logros", "⏰ Fechas límite", "🔎 Filtros", "🧭 Party editable", "🏅 Hitos por jugador", "📖 Tutorial"].map((chip) => (
            <span key={chip} className="rounded-full border border-stone-700 bg-stone-900 px-3 py-1">{chip}</span>
          ))}
        </div>
      </section>
      <QuestBoard />
      <footer className="border-t border-stone-800 py-8 text-center text-sm text-stone-500">
        QuestBoard — proyecto de portfolio de Sergio Cáceres · Next.js + TypeScript
      </footer>
    </main>
  );
}
