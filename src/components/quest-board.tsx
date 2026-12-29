"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  addComment, addQuest, boardSummary, COLUMNS, deleteQuest, dueStatus, exportBoard, filterQuests,
  guildStats, importBoard, levelFromXp, moveQuest, parseBoard, PARTY, partyXp, PRIORITIES, seedBoard,
  sortQuests, TAGS, todayKey, unlockedAchievements, updateQuest,
  type BoardState, type Difficulty, type Priority, type Quest, type QuestTag,
} from "@/lib/board";

const STORAGE_KEY = "questboard-state-v1";
const CHANNEL = "questboard-sync";
const DIFF_LABEL: Record<Difficulty, string> = { facil: "🟢 Fácil", media: "🟡 Media", epica: "🔴 Épica" };
const inputCls = "mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2";
const chipBtn = "rounded-full border border-stone-700 px-2 py-1 hover:bg-stone-800";

export default function QuestBoard() {
  const [state, setState] = useState<BoardState>(() => seedBoard());
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("media");
  const [assignee, setAssignee] = useState(PARTY[0].id);
  const [tag, setTag] = useState<QuestTag>("exploracion");
  const [priority, setPriority] = useState<Priority>("normal");
  const [dueDate, setDueDate] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState<Quest | null>(null);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [fAssignee, setFAssignee] = useState("");
  const [fTag, setFTag] = useState<QuestTag | "">("");
  const [fDifficulty, setFDifficulty] = useState<Difficulty | "">("");
  const [fPriority, setFPriority] = useState<Priority | "">("");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const applyingRemote = useRef(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const today = todayKey();

  useEffect(() => {
    const saved = parseBoard(localStorage.getItem(STORAGE_KEY));
    if (saved) setState(saved);
    setReady(true);
    const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
    channelRef.current = channel;
    const apply = (raw: string | null) => {
      const remote = parseBoard(raw);
      if (remote) { applyingRemote.current = true; setState(remote); }
    };
    if (channel) channel.onmessage = (e) => apply(typeof e.data === "string" ? e.data : null);
    const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) apply(e.newValue); };
    window.addEventListener("storage", onStorage);
    return () => { channel?.close(); window.removeEventListener("storage", onStorage); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (applyingRemote.current) { applyingRemote.current = false; return; }
    const raw = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, raw);
    channelRef.current?.postMessage(raw);
  }, [state, ready]);

  const stats = useMemo(() => guildStats(state), [state]);
  const achievements = useMemo(() => unlockedAchievements(state), [state]);
  const visible = useMemo(() => sortQuests(filterQuests(state.quests,
    { query, assignee: fAssignee, tag: fTag, difficulty: fDifficulty, priority: fPriority, onlyOverdue }, today)),
  [state, query, fAssignee, fTag, fDifficulty, fPriority, onlyOverdue, today]);
  const filtering = Boolean(query || fAssignee || fTag || fDifficulty || fPriority || onlyOverdue);

  const resetForm = () => { setTitle(""); setDescription(""); setDueDate(""); setEditing(null); };
  const submit = () => {
    const payload = { title, description, difficulty, assignee, tag, priority, dueDate: dueDate || null };
    if (editing) setState((s) => updateQuest(s, editing.id, payload));
    else setState((s) => addQuest(s, payload));
    resetForm();
  };
  const startEdit = (q: Quest) => {
    setEditing(q); setTitle(q.title); setDescription(q.description); setDifficulty(q.difficulty);
    setAssignee(q.assignee); setTag(q.tag); setPriority(q.priority); setDueDate(q.dueDate ?? "");
    document.getElementById("quest-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const moveBy = (q: Quest, dir: 1 | -1) => {
    const next = COLUMNS[COLUMNS.findIndex((c) => c.id === q.column) + dir];
    if (next) setState((s) => moveQuest(s, q.id, next.id));
  };
  const clearFilters = () => { setQuery(""); setFAssignee(""); setFTag(""); setFDifficulty(""); setFPriority(""); setOnlyOverdue(false); };

  const doExport = () => {
    const blob = new Blob([exportBoard(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `questboard-${today}.json`; a.click();
    URL.revokeObjectURL(url);
    setNotice("📦 Tablero exportado en JSON");
  };
  const doImport = async (file: File) => {
    const imported = importBoard(await file.text());
    if (imported) { setState(imported); setNotice("📥 Tablero importado correctamente"); }
    else setNotice("⚠️ Ese archivo no es un tablero de QuestBoard válido");
  };
  const shareSummary = async () => {
    const text = boardSummary(state);
    try {
      if (navigator.share) { await navigator.share({ title: "QuestBoard", text }); setNotice("📣 Resumen compartido"); return; }
      throw new Error("no-share");
    } catch {
      try { await navigator.clipboard.writeText(text); setNotice("📋 Resumen copiado al portapapeles"); }
      catch { setNotice("⚠️ No se pudo compartir ni copiar"); }
    }
  };

  const dueBadge = (q: Quest) => {
    const status = dueStatus(q, today);
    if (!q.dueDate) return null;
    const label = new Date(`${q.dueDate}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    if (q.column === "botin") return <span className="rounded-full bg-stone-800 px-2 py-0.5">📅 {label}</span>;
    if (status === "vencida") return <span className="rounded-full bg-red-900 px-2 py-0.5 font-bold text-red-200">🚨 Vencida · {label}</span>;
    if (status === "hoy") return <span className="rounded-full bg-orange-900 px-2 py-0.5 font-bold text-orange-200">⏰ Vence hoy</span>;
    if (status === "pronto") return <span className="rounded-full bg-amber-900 px-2 py-0.5 text-amber-200">⏳ {label}</span>;
    return <span className="rounded-full bg-stone-800 px-2 py-0.5">📅 {label}</span>;
  };

  return (
    <section id="tablero" className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-black">🗡️ Tablón de misiones</h2>
          <p className="mt-1 text-sm text-stone-400">
            Demo sin registro: se guarda en tu navegador y se sincroniza entre pestañas en tiempo real. Abre esta página en otra pestaña y mueve una misión 👀
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <button onClick={doExport} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">📦 Exportar</button>
          <button onClick={() => fileRef.current?.click()} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">📥 Importar</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Importar tablero JSON"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void doImport(f); e.target.value = ""; }} />
          <button onClick={() => void shareSummary()} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">📣 Compartir resumen</button>
          <button onClick={() => { setState(seedBoard()); resetForm(); }}
            className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">↺ Reiniciar demo</button>
        </div>
      </div>
      {notice && <p role="status" className="mt-3 rounded-2xl border border-amber-900/60 bg-stone-900 px-4 py-2 text-sm">{notice}</p>}

      {stats.overdue > 0 && (
        <p className="mt-4 rounded-2xl border border-red-900 bg-red-950/60 px-4 py-3 text-sm text-red-200">
          🚨 <strong>{stats.overdue} misión{stats.overdue > 1 ? "es" : ""} vencida{stats.overdue > 1 ? "s" : ""}</strong> en el tablón.
          <button onClick={() => setOnlyOverdue(true)} className="ml-2 underline">Ver solo vencidas</button>
        </p>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Estadísticas del gremio">
        {[
          ["🏆 Completadas", `${stats.completed}/${stats.total} · ${stats.completionRate}%`],
          ["⭐ XP del gremio", `${stats.totalXp} XP`],
          ["🔥 Racha", `${stats.streakDays} día(s) · ${stats.completedLast7Days} en 7 días`],
          ["⏳ Por vencer", `${stats.dueSoon} pronto · ${stats.overdue} vencida(s)`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-stone-800 bg-stone-900/70 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
            <p className="mt-1 font-black">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3" aria-label="Ranking de la party">
        {stats.ranking.map((r, i) => (
          <div key={r.adventurer.id} className="rounded-2xl border border-amber-900/60 bg-stone-900 px-4 py-3">
            <p className="font-bold">{["🥇", "🥈", "🥉", "🎖️"][i]} {r.adventurer.emoji} {r.adventurer.name} <span className="text-amber-400">Nv. {r.level}</span></p>
            <p className="text-xs text-stone-400">{r.adventurer.role} · {r.xp} XP · {r.completed} completada(s)</p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-3xl border border-stone-800 bg-stone-900/50 p-4" aria-label="Logros del gremio">
        <h3 className="font-black">🎖️ Logros <span className="text-sm font-normal text-stone-400">{achievements.filter((a) => a.unlocked).length}/{achievements.length} desbloqueados</span></h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {achievements.map((a) => (
            <span key={a.id} title={a.hint}
              className={`rounded-full border px-3 py-1 text-sm ${a.unlocked ? "border-amber-600 bg-amber-950 text-amber-200" : "border-stone-800 text-stone-500"}`}>
              {a.unlocked ? a.emoji : "🔒"} {a.name}
            </span>
          ))}
        </div>
      </div>

      <form id="quest-form" className="mt-6 grid gap-3 rounded-3xl border border-stone-800 bg-stone-900/70 p-4 md:grid-cols-3 lg:grid-cols-4"
        onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label className="text-sm">Misión
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Ej.: Derrotar al bug final" className={inputCls} />
        </label>
        <label className="text-sm">Descripción
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detalles de la gesta…" className={inputCls} />
        </label>
        <label className="text-sm">Clase de misión
          <select value={tag} onChange={(e) => setTag(e.target.value as QuestTag)} className={inputCls}>
            {TAGS.map((t) => <option key={t.id} value={t.id}>{t.emoji} {t.label}</option>)}
          </select>
        </label>
        <label className="text-sm">Aventurero
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className={inputCls}>
            {PARTY.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Dificultad
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className={inputCls}>
            {Object.entries(DIFF_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="text-sm">Prioridad
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={inputCls}>
            {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.label}</option>)}
          </select>
        </label>
        <label className="text-sm">Fecha límite
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} />
        </label>
        <div className="flex items-end gap-2">
          <button className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-stone-950 hover:bg-amber-400">
            {editing ? "Guardar" : "📜 Publicar"}
          </button>
          {editing && <button type="button" onClick={resetForm} className="rounded-xl border border-stone-700 px-3 py-2">Cancelar</button>}
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-3xl border border-stone-800 bg-stone-900/50 p-4" aria-label="Filtros de misiones">
        <label className="min-w-48 flex-1 text-sm">🔎 Buscar
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Título o descripción…" className={inputCls} />
        </label>
        <label className="text-sm">Aventurero
          <select value={fAssignee} onChange={(e) => setFAssignee(e.target.value)} className={inputCls}>
            <option value="">Toda la party</option>
            {PARTY.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Clase
          <select value={fTag} onChange={(e) => setFTag(e.target.value as QuestTag | "")} className={inputCls}>
            <option value="">Todas</option>
            {TAGS.map((t) => <option key={t.id} value={t.id}>{t.emoji} {t.label}</option>)}
          </select>
        </label>
        <label className="text-sm">Dificultad
          <select value={fDifficulty} onChange={(e) => setFDifficulty(e.target.value as Difficulty | "")} className={inputCls}>
            <option value="">Todas</option>
            {Object.entries(DIFF_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="text-sm">Prioridad
          <select value={fPriority} onChange={(e) => setFPriority(e.target.value as Priority | "")} className={inputCls}>
            <option value="">Todas</option>
            {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={onlyOverdue} onChange={(e) => setOnlyOverdue(e.target.checked)} /> 🚨 Solo vencidas
        </label>
        {filtering && <button onClick={clearFilters} className="rounded-full border border-stone-700 px-3 py-2 text-sm hover:bg-stone-800">Limpiar filtros</button>}
        <p className="pb-2 text-sm text-stone-400">{visible.length} misión(es) visible(s)</p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const colQuests = visible.filter((q) => q.column === col.id);
          return (
            <div key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragId) setState((s) => moveQuest(s, dragId, col.id)); setDragId(null); }}
              className="min-h-64 rounded-3xl border border-stone-800 bg-stone-900/50 p-3"
              aria-label={`Columna ${col.title}`}>
              <h3 className="px-1 font-black">{col.emoji} {col.title}
                <span className="ml-2 rounded-full bg-stone-800 px-2 py-0.5 text-xs">
                  {filtering ? `${colQuests.length}/${stats.byColumn[col.id]}` : stats.byColumn[col.id]}
                </span>
              </h3>
              <p className="px-1 pb-2 text-xs text-stone-500">{col.hint}</p>
              <div className="space-y-3">
                {colQuests.length === 0 && <p className="px-1 text-sm text-stone-500">Nada por aquí… de momento 🕸️</p>}
                {colQuests.map((q) => {
                  const hero = PARTY.find((a) => a.id === q.assignee);
                  const questTag = TAGS.find((t) => t.id === q.tag);
                  const questPriority = PRIORITIES.find((p) => p.id === q.priority);
                  const open = openId === q.id;
                  return (
                    <article key={q.id} draggable
                      onDragStart={() => setDragId(q.id)} onDragEnd={() => setDragId(null)}
                      className="cursor-grab rounded-2xl border border-stone-700 bg-stone-950 p-3 shadow">
                      <p className="font-bold">{q.title}</p>
                      {q.description && <p className="mt-1 text-sm text-stone-400">{q.description}</p>}
                      <p className="mt-2 flex flex-wrap gap-1 text-xs text-stone-300">
                        <span className="rounded-full bg-stone-800 px-2 py-0.5">{questTag?.emoji} {questTag?.label}</span>
                        <span className="rounded-full bg-stone-800 px-2 py-0.5">{questPriority?.emoji} {questPriority?.label}</span>
                        {dueBadge(q)}
                      </p>
                      <p className="mt-2 text-xs text-stone-400">
                        {DIFF_LABEL[q.difficulty]} · ⭐ {q.xp} XP · {hero?.emoji} {hero?.name} Nv. {levelFromXp(partyXp(state, q.assignee))}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1 text-xs">
                        <button aria-label={`Mover «${q.title}» a la columna anterior`} onClick={() => moveBy(q, -1)} className={chipBtn}>←</button>
                        <button aria-label={`Mover «${q.title}» a la columna siguiente`} onClick={() => moveBy(q, 1)} className={chipBtn}>→</button>
                        <button onClick={() => setOpenId(open ? null : q.id)} className={chipBtn}>💬 {q.comments.length}</button>
                        <button onClick={() => startEdit(q)} className={chipBtn}>✏️ Editar</button>
                        <button onClick={() => setState((s) => deleteQuest(s, q.id))} className={chipBtn}>🗑️</button>
                      </div>
                      {open && (
                        <div className="mt-3 border-t border-stone-800 pt-2">
                          {q.comments.length === 0 && <p className="text-xs text-stone-500">Sin comentarios todavía. ¡Que hable el bardo!</p>}
                          {q.comments.map((c) => (
                            <p key={c.id} className="py-1 text-sm"><strong>{c.author}:</strong> {c.text}</p>
                          ))}
                          <form className="mt-2 flex gap-2" onSubmit={(e) => {
                            e.preventDefault();
                            setState((s) => addComment(s, q.id, "Sergio", comment));
                            setComment("");
                          }}>
                            <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Comentar…"
                              aria-label={`Comentar en «${q.title}»`}
                              className="min-w-0 flex-1 rounded-xl border border-stone-700 bg-stone-900 px-2 py-1 text-sm" />
                            <button className="rounded-xl bg-amber-500 px-3 py-1 text-sm font-bold text-stone-950">Enviar</button>
                          </form>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <aside className="mt-6 rounded-3xl border border-stone-800 bg-stone-900/50 p-4" aria-label="Registro de actividad">
        <h3 className="font-black">📖 Crónica del gremio</h3>
        <ul className="mt-2 space-y-1 text-sm text-stone-300">
          {state.activity.slice(0, 8).map((a) => <li key={a.id}>{a.text}</li>)}
        </ul>
      </aside>
    </section>
  );
}
