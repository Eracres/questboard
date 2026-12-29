"use client";
import { useEffect, useRef, useState } from "react";
import {
  addComment, addQuest, COLUMNS, deleteQuest, levelFromXp, moveQuest, parseBoard, PARTY, partyXp,
  seedBoard, updateQuest, type BoardState, type ColumnId, type Difficulty, type Quest,
} from "@/lib/board";

const STORAGE_KEY = "questboard-state-v1";
const CHANNEL = "questboard-sync";
const DIFF_LABEL: Record<Difficulty, string> = { facil: "🟢 Fácil", media: "🟡 Media", epica: "🔴 Épica" };

export default function QuestBoard() {
  const [state, setState] = useState<BoardState>(() => seedBoard());
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("media");
  const [assignee, setAssignee] = useState(PARTY[0].id);
  const [dragId, setDragId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState<Quest | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const applyingRemote = useRef(false);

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

  const submit = () => {
    if (editing) {
      setState((s) => updateQuest(s, editing.id, { title, description, difficulty, assignee }));
      setEditing(null);
    } else {
      setState((s) => addQuest(s, { title, description, difficulty, assignee }));
    }
    setTitle(""); setDescription("");
  };

  const startEdit = (q: Quest) => {
    setEditing(q); setTitle(q.title); setDescription(q.description);
    setDifficulty(q.difficulty); setAssignee(q.assignee);
  };

  const moveBy = (q: Quest, dir: 1 | -1) => {
    const idx = COLUMNS.findIndex((c) => c.id === q.column);
    const next = COLUMNS[idx + dir];
    if (next) setState((s) => moveQuest(s, q.id, next.id));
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
        <button onClick={() => { setState(seedBoard()); setEditing(null); }}
          className="rounded-full border border-stone-700 px-4 py-2 text-sm hover:bg-stone-800">
          ↺ Reiniciar demo
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3" aria-label="Equipo de aventureros">
        {PARTY.map((a) => {
          const xp = partyXp(state, a.id);
          return (
            <div key={a.id} className="rounded-2xl border border-amber-900/60 bg-stone-900 px-4 py-3">
              <p className="font-bold">{a.emoji} {a.name} <span className="text-amber-400">Nv. {levelFromXp(xp)}</span></p>
              <p className="text-xs text-stone-400">{a.role} · {xp} XP</p>
            </div>
          );
        })}
      </div>

      <form className="mt-6 grid gap-3 rounded-3xl border border-stone-800 bg-stone-900/70 p-4 md:grid-cols-[2fr_2fr_1fr_1fr_auto]"
        onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label className="text-sm">Misión
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Ej.: Derrotar al bug final"
            className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2" />
        </label>
        <label className="text-sm">Descripción
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detalles de la gesta…"
            className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2" />
        </label>
        <label className="text-sm">Dificultad
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2">
            {Object.entries(DIFF_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="text-sm">Aventurero
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2">
            {PARTY.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-stone-950 hover:bg-amber-400">
            {editing ? "Guardar" : "📜 Publicar"}
          </button>
          {editing && <button type="button" onClick={() => { setEditing(null); setTitle(""); setDescription(""); }}
            className="rounded-xl border border-stone-700 px-3 py-2">Cancelar</button>}
        </div>
      </form>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => (
          <div key={col.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (dragId) setState((s) => moveQuest(s, dragId, col.id)); setDragId(null); }}
            className="min-h-64 rounded-3xl border border-stone-800 bg-stone-900/50 p-3"
            aria-label={`Columna ${col.title}`}>
            <h3 className="px-1 font-black">{col.emoji} {col.title}
              <span className="ml-2 rounded-full bg-stone-800 px-2 py-0.5 text-xs">{state.quests.filter((q) => q.column === col.id).length}</span>
            </h3>
            <p className="px-1 pb-2 text-xs text-stone-500">{col.hint}</p>
            <div className="space-y-3">
              {state.quests.filter((q) => q.column === col.id).map((q) => {
                const hero = PARTY.find((a) => a.id === q.assignee);
                const open = openId === q.id;
                return (
                  <article key={q.id} draggable
                    onDragStart={() => setDragId(q.id)} onDragEnd={() => setDragId(null)}
                    className="cursor-grab rounded-2xl border border-stone-700 bg-stone-950 p-3 shadow">
                    <p className="font-bold">{q.title}</p>
                    {q.description && <p className="mt-1 text-sm text-stone-400">{q.description}</p>}
                    <p className="mt-2 text-xs text-stone-400">
                      {DIFF_LABEL[q.difficulty]} · ⭐ {q.xp} XP · {hero?.emoji} {hero?.name}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1 text-xs">
                      <button aria-label={`Mover «${q.title}» a la columna anterior`} onClick={() => moveBy(q, -1)}
                        className="rounded-full border border-stone-700 px-2 py-1 hover:bg-stone-800">←</button>
                      <button aria-label={`Mover «${q.title}» a la columna siguiente`} onClick={() => moveBy(q, 1)}
                        className="rounded-full border border-stone-700 px-2 py-1 hover:bg-stone-800">→</button>
                      <button onClick={() => setOpenId(open ? null : q.id)}
                        className="rounded-full border border-stone-700 px-2 py-1 hover:bg-stone-800">
                        💬 {q.comments.length}
                      </button>
                      <button onClick={() => startEdit(q)} className="rounded-full border border-stone-700 px-2 py-1 hover:bg-stone-800">✏️ Editar</button>
                      <button onClick={() => setState((s) => deleteQuest(s, q.id))}
                        className="rounded-full border border-stone-700 px-2 py-1 hover:bg-stone-800">🗑️</button>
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
        ))}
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
