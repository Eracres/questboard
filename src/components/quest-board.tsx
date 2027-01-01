"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  addBotinDeReyes, addComment, addNikoStark, addPlayer, addQuest, addSpecialQuest, addSweetChiliToUvas, findUvasQuest, hasSweetChili, reyesTeamReady, sweetChiliInUvasTeam, boardSummary, clampTutorialStep, COLUMNS, deletePlayer, deleteQuest, hasNikoStark, hasSpecialQuest, questParticipants, SPECIAL_QUEST_TEMPLATES,
  dueStatus, exportBoard, filterQuests, guildStats, importBoard, isLastTutorialStep, levelFromXp, moveQuest,
  loadBoardAndMigrate, looksLikeLegacyDemo, migrateBoardState, nextTutorialStep, parseBoard, partyXp, resetBoardAndSave, saveBoard, shouldApplyRemoteState, PLAYER_CLASSES, PLAYER_COLORS, playerAchievements,
  PIXEL_AVATARS, playerStats, prevTutorialStep, PRIORITIES, seedBoard, shouldShowTutorial, sortQuests, TAGS, todayKey,
  TUTORIAL_STEPS, unlockedAchievements, updatePlayer, updateQuest,
  type Adventurer, type AvatarId, type BoardState, type Difficulty, type Priority, type Quest, type QuestTag,
} from "@/lib/board";
import PixelAvatar from "@/components/pixel-avatar";
import { invitePath, normalizeInviteCode, parseSharedSession, type SharedSession } from "@/lib/shared";

const STORAGE_KEY = "questboard-state-v1";
const TUTORIAL_KEY = "questboard-tutorial-seen-v1";
const CHANNEL = "questboard-sync";
const SHARED_KEY = "questboard-shared-v1";
const LOCAL_BACKUP_KEY = "questboard-local-backup-v1";
const DIFF_LABEL: Record<Difficulty, string> = { facil: "🟢 Fácil", media: "🟡 Media", epica: "🔴 Épica" };
const inputCls = "mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2";
const chipBtn = "rounded-full border border-stone-700 px-2 py-1 hover:bg-stone-800";

export default function QuestBoard() {
  const [state, setState] = useState<BoardState>(() => seedBoard());
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("media");
  const [assignee, setAssignee] = useState("sergio");
  const [selectedPlayerId, setSelectedPlayerId] = useState("sergio");
  const [editingPlayer, setEditingPlayer] = useState<Adventurer | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [playerRole, setPlayerRole] = useState<string>(PLAYER_CLASSES[0].label);
  const [playerEmoji, setPlayerEmoji] = useState<string>(PLAYER_CLASSES[0].emoji);
  const [playerColor, setPlayerColor] = useState<string>(PLAYER_COLORS[0]);
  const [playerAvatar, setPlayerAvatar] = useState<AvatarId>("paladin");
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tag, setTag] = useState<QuestTag>("exploracion");
  const [priority, setPriority] = useState<Priority>("normal");
  const [dueDate, setDueDate] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState<Quest | null>(null);
  const [notice, setNotice] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [confirmResetAt, setConfirmResetAt] = useState<"top" | "stats" | "hitos" | null>(null);
  const [legacyDemo, setLegacyDemo] = useState(false);
  const [query, setQuery] = useState("");
  const [fAssignee, setFAssignee] = useState("");
  const [fTag, setFTag] = useState<QuestTag | "">("");
  const [fDifficulty, setFDifficulty] = useState<Difficulty | "">("");
  const [fPriority, setFPriority] = useState<Priority | "">("");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [shared, setShared] = useState<SharedSession | null>(null);
  const [sharedStatus, setSharedStatus] = useState("Tablero local en este navegador");
  const [joinCode, setJoinCode] = useState("");
  const [sharedBusy, setSharedBusy] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const confirmResetRef = useRef<HTMLDivElement | null>(null);
  const applyingRemote = useRef(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const sharedRef = useRef<SharedSession | null>(null);
  const sharedDirty = useRef(false);
  const sharedPushing = useRef(false);
  const sharedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const today = todayKey();

  const setSharedSession = (session: SharedSession | null) => {
    sharedRef.current = session;
    setShared(session);
    try {
      if (session) localStorage.setItem(SHARED_KEY, JSON.stringify(session));
      else localStorage.removeItem(SHARED_KEY);
    } catch { /* sin almacenamiento */ }
  };

  const applySharedBoard = (board: BoardState, version: number, code: string, message?: string) => {
    applyingRemote.current = true;
    saveBoard(localStorage, STORAGE_KEY, board);
    channelRef.current?.postMessage(JSON.stringify(board));
    setState(board);
    setLegacyDemo(looksLikeLegacyDemo(board));
    setSavedAt(Date.now());
    sharedDirty.current = false;
    setSharedSession({ code, version });
    setSharedStatus(`👥 Tablero compartido conectado · v${version} · se sincroniza solo`);
    if (message) setNotice(message);
  };

  const sharedApi = async (path: string, init?: RequestInit) => {
    const response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const data = await response.json().catch(() => null) as
      | { ok: boolean; code?: string; version?: number; state?: BoardState; error?: string }
      | null;
    return { status: response.status, data };
  };

  const pushShared = async (snapshot: BoardState) => {
    const session = sharedRef.current;
    if (!session || sharedPushing.current) return;
    sharedPushing.current = true;
    try {
      const { status, data } = await sharedApi("/api/shared-boards", {
        method: "PUT",
        body: JSON.stringify({ code: session.code, baseVersion: session.version, state: snapshot }),
      });
      if (data?.ok && data.version) {
        setSharedSession({ code: session.code, version: data.version });
        setSharedStatus(`👥 Tablero compartido conectado · v${data.version} · guardado ${new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`);
        if (JSON.stringify(stateRef.current) === JSON.stringify(snapshot)) sharedDirty.current = false;
        else scheduleSharedPush(stateRef.current);
      } else if (status === 409 && data?.state && data.version) {
        // Otro móvil guardó antes: adoptamos su versión sin pisarla y
        // guardamos copia local de lo nuestro por si acaso.
        try { localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(snapshot)); } catch { /* sin almacenamiento */ }
        applySharedBoard(data.state, data.version, session.code,
          "⚠️ Otro dispositivo guardó cambios a la vez: se ha cargado la versión más reciente y tu copia quedó guardada como respaldo local");
      } else {
        setSharedStatus(`⚠️ Sin conexión con el tablero compartido${data?.error ? `: ${data.error}` : ""}. Tus cambios quedan en este navegador y se reintentará`);
      }
    } catch {
      setSharedStatus("⚠️ Sin conexión con el tablero compartido. Tus cambios quedan en este navegador y se reintentará");
    } finally {
      sharedPushing.current = false;
    }
  };

  const scheduleSharedPush = (snapshot: BoardState) => {
    if (!sharedRef.current) return;
    sharedDirty.current = true;
    if (sharedTimer.current) clearTimeout(sharedTimer.current);
    sharedTimer.current = setTimeout(() => { void pushShared(snapshot); }, 800);
  };

  const createShared = async () => {
    setSharedBusy(true);
    try {
      const { data } = await sharedApi("/api/shared-boards", {
        method: "POST",
        body: JSON.stringify({ action: "create", state: stateRef.current }),
      });
      if (data?.ok && data.code && data.version && data.state) {
        applySharedBoard(data.state, data.version, data.code,
          `👥 ¡Tablero compartido creado! Tu código es ${data.code}. Comparte el enlace de invitación con tu party`);
        window.history.replaceState(null, "", invitePath(data.code));
      } else {
        setNotice(`⚠️ ${data?.error ?? "No se pudo crear el tablero compartido"}`);
      }
    } catch { setNotice("⚠️ No se pudo contactar con el servidor del tablero compartido"); }
    finally { setSharedBusy(false); }
  };

  const joinShared = async (rawCode: string, fromLink = false) => {
    const code = normalizeInviteCode(rawCode);
    if (!code) { setNotice("⚠️ Ese código no tiene el formato QB-XXXX-XXXX-XXXX"); return; }
    setSharedBusy(true);
    try {
      const { data } = await sharedApi("/api/shared-boards", {
        method: "POST",
        body: JSON.stringify({ action: "join", code }),
      });
      if (data?.ok && data.version && data.state) {
        try { localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(stateRef.current)); } catch { /* sin almacenamiento */ }
        applySharedBoard(data.state, data.version, code,
          fromLink ? "👥 Te has unido al tablero compartido del enlace: misma party y misiones en todos los móviles"
            : "👥 ¡Dentro! Ya ves el mismo tablero que tu party en cualquier móvil");
        window.history.replaceState(null, "", invitePath(code));
        setJoinCode("");
      } else {
        setNotice(`⚠️ ${data?.error ?? "No se pudo entrar en ese tablero"}`);
      }
    } catch { setNotice("⚠️ No se pudo contactar con el servidor del tablero compartido"); }
    finally { setSharedBusy(false); }
  };

  const leaveShared = () => {
    if (sharedTimer.current) clearTimeout(sharedTimer.current);
    sharedDirty.current = false;
    setSharedSession(null);
    setSharedStatus("Tablero local en este navegador");
    window.history.replaceState(null, "", "/#tablero");
    setNotice("👋 Has salido del tablero compartido. Te quedas con una copia local tal cual está ahora");
  };

  const copyInvite = async () => {
    if (!sharedRef.current) return;
    const url = `${window.location.origin}${invitePath(sharedRef.current.code)}`;
    try {
      if (navigator.share) { await navigator.share({ title: "QuestBoard compartido", text: `Únete a nuestro tablero: ${sharedRef.current.code}`, url }); return; }
      throw new Error("no-share");
    } catch {
      try { await navigator.clipboard.writeText(url); setNotice("📋 Enlace de invitación copiado. ¡Pásaselo a tu party!"); }
      catch { setNotice(`🔑 Tu código de invitación es ${sharedRef.current.code}`); }
    }
  };


  useEffect(() => {
    const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
    channelRef.current = channel;
    // Migración automática: si el navegador (ordenador o móvil) trae el
    // progreso de ejemplo exacto de la demo antigua, se reinicia a cero al
    // cargar y se guarda en el acto, sin depender de pulsar ningún aviso.
    const loaded = loadBoardAndMigrate(localStorage, STORAGE_KEY);
    if (loaded) {
      setState(loaded.state);
      setLegacyDemo(looksLikeLegacyDemo(loaded.state));
      if (loaded.changed) {
        setSavedAt(Date.now());
        channel?.postMessage(JSON.stringify(loaded.state));
      }
      if (loaded.migrated) {
        setNotice("🔄 Hemos reiniciado automáticamente el progreso de ejemplo de la demo antigua: estadísticas, XP e hitos a cero. Tu party, avatares, la misión de las 12 uvas y tus misiones propias se conservan en la Taberna");
      }
    }
    if (shouldShowTutorial(localStorage.getItem(TUTORIAL_KEY))) setTutorialOpen(true);
    setReady(true);
    // Tablero compartido: enlace de invitación (?board=QB-…) o sesión guardada.
    const linkCode = normalizeInviteCode(new URLSearchParams(window.location.search).get("board"));
    const savedSession = parseSharedSession(localStorage.getItem(SHARED_KEY));
    if (linkCode && linkCode !== savedSession?.code) {
      void joinShared(linkCode, true);
    } else if (savedSession) {
      setSharedSession(savedSession);
      setSharedStatus(`👥 Tablero compartido · conectando…`);
      void (async () => {
        try {
          const { data } = await sharedApi(`/api/shared-boards?code=${encodeURIComponent(savedSession.code)}`);
          if (data?.ok && data.version && data.state) {
            if (data.version !== savedSession.version) applySharedBoard(data.state, data.version, savedSession.code);
            else setSharedStatus(`👥 Tablero compartido conectado · v${data.version} · se sincroniza solo`);
          } else {
            setSharedStatus(`⚠️ No se pudo conectar con el tablero compartido${data?.error ? `: ${data.error}` : ""}`);
          }
        } catch { setSharedStatus("⚠️ Sin conexión con el tablero compartido; sigues en local de momento"); }
      })();
    }
    const apply = (raw: string | null) => {
      const parsed = parseBoard(raw);
      if (!parsed) return;
      const remote = migrateBoardState(parsed);
      // Ignora estados anteriores al último reset: una pestaña antigua no
      // puede resucitar el progreso que ya se reinició a cero.
      if (shouldApplyRemoteState(stateRef.current, remote.state)) {
        applyingRemote.current = true;
        setState(remote.state); setLegacyDemo(looksLikeLegacyDemo(remote.state));
        if (remote.changed) {
          saveBoard(localStorage, STORAGE_KEY, remote.state);
          setSavedAt(Date.now());
          if (remote.migrated) setNotice("🔄 Progreso de ejemplo de la demo antigua reiniciado automáticamente a cero");
        }
      }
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
    if (saveBoard(localStorage, STORAGE_KEY, state)) setSavedAt(Date.now());
    channelRef.current?.postMessage(raw);
    scheduleSharedPush(state);
  }, [state, ready]);

  useEffect(() => {
    if (!shared) return;
    const tick = async () => {
      const session = sharedRef.current;
      if (!session || sharedPushing.current) return;
      if (sharedDirty.current) { void pushShared(stateRef.current); return; }
      try {
        const { data } = await sharedApi(`/api/shared-boards?code=${encodeURIComponent(session.code)}`);
        if (data?.ok && data.version && data.state && data.version > session.version && !sharedDirty.current) {
          applySharedBoard(data.state, data.version, session.code);
        }
      } catch { /* se reintenta en el siguiente ciclo */ }
    };
    const id = setInterval(() => { void tick(); }, 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared?.code]);

  useEffect(() => {
    if (!state.players.some((p) => p.id === assignee)) setAssignee(state.players[0].id);
    if (!state.players.some((p) => p.id === selectedPlayerId)) setSelectedPlayerId(state.players[0].id);
    if (fAssignee && !state.players.some((p) => p.id === fAssignee)) setFAssignee("");
  }, [state.players, assignee, selectedPlayerId, fAssignee]);

  const stats = useMemo(() => guildStats(state), [state]);
  const selectedStats = useMemo(() => playerStats(state, selectedPlayerId), [state, selectedPlayerId]);
  const selectedAchievements = useMemo(() => playerAchievements(state, selectedPlayerId), [state, selectedPlayerId]);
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

  const resetPlayerForm = () => {
    setEditingPlayer(null); setPlayerName("");
    setPlayerRole(PLAYER_CLASSES[0].label); setPlayerEmoji(PLAYER_CLASSES[0].emoji); setPlayerColor(PLAYER_COLORS[0]);
    setPlayerAvatar("paladin");
  };
  const submitPlayer = () => {
    const input = { name: playerName, role: playerRole, emoji: playerEmoji, color: playerColor, avatar: playerAvatar };
    if (editingPlayer) {
      setState((s) => updatePlayer(s, editingPlayer.id, input));
      setNotice(`🧭 Ficha de ${playerName.trim()} actualizada`);
    } else {
      setState((s) => addPlayer(s, input));
      setNotice(`🧭 ${playerEmoji} ${playerName.trim()} se ha unido a la party`);
    }
    resetPlayerForm();
  };
  const startEditPlayer = (player: Adventurer) => {
    setEditingPlayer(player); setPlayerName(player.name); setPlayerRole(player.role);
    setPlayerEmoji(player.emoji); setPlayerColor(player.color); setPlayerAvatar(player.avatar);
    document.getElementById("player-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const removePlayer = (player: Adventurer) => {
    if (state.players.length <= 1) { setNotice("⚠️ La party necesita al menos un jugador"); return; }
    setState((s) => deletePlayer(s, player.id));
    if (editingPlayer?.id === player.id) resetPlayerForm();
    setNotice(`👋 ${player.name} ha dejado la party; sus misiones se han reasignado`);
  };
  const closeTutorial = () => {
    setTutorialOpen(false);
    try { localStorage.setItem(TUTORIAL_KEY, "1"); } catch { /* sin almacenamiento */ }
  };
  const openTutorial = () => { setTutorialStep(0); setTutorialOpen(true); };
  const tutorial = TUTORIAL_STEPS[clampTutorialStep(tutorialStep)];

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
    if (imported) { setState(imported); setLegacyDemo(looksLikeLegacyDemo(imported)); setNotice("📥 Tablero importado correctamente"); }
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

  useEffect(() => {
    if (confirmResetAt) confirmResetRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [confirmResetAt]);

  const doReset = () => {
    // Guardado y aviso a otras pestañas en el acto, sin esperar efectos.
    const reset = resetBoardAndSave(localStorage, STORAGE_KEY, stateRef.current);
    channelRef.current?.postMessage(JSON.stringify(reset));
    applyingRemote.current = true; // ya está guardado; el efecto no debe re-guardar
    setState(reset); setSavedAt(Date.now());
    setConfirmResetAt(null); setLegacyDemo(false); resetForm(); clearFilters();
    setNotice("🔄 Tablero reiniciado a cero: party, avatares y misiones propias conservados en la Taberna; progreso guardado automáticamente");
  };

  const resetConfirmation = (at: "top" | "stats" | "hitos") => confirmResetAt === at && (
    <div ref={confirmResetRef} className="mt-3 rounded-2xl border border-red-900 bg-stone-900 px-4 py-3 text-sm" role="alertdialog" aria-label="Confirmar reinicio del tablero">
      <p><strong>¿Reiniciar el tablero a cero?</strong> Todas las misiones volverán a la Taberna y XP, estadísticas, hitos y crónica quedarán a 0. Tu party, sus avatares y tus misiones propias se conservan.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button autoFocus onClick={doReset} className="rounded-full bg-red-700 px-4 py-2 font-bold text-white hover:bg-red-600">Sí, empezar de cero</button>
        <button onClick={() => setConfirmResetAt(null)} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">Cancelar</button>
      </div>
    </div>
  );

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
            Sin registro: en local tu progreso se guarda en tu navegador; crea un tablero compartido y tu party verá las mismas misiones, XP e hitos en cualquier móvil 👥
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <button onClick={doExport} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">📦 Exportar</button>
          <button onClick={() => fileRef.current?.click()} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">📥 Importar</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Importar tablero JSON"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void doImport(f); e.target.value = ""; }} />
          <button onClick={() => void shareSummary()} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">📣 Compartir resumen</button>
          <button onClick={openTutorial} className="rounded-full border border-amber-800 px-4 py-2 hover:bg-stone-800">📖 Tutorial</button>
          <button onClick={() => setConfirmResetAt("top")}
            className="rounded-full border border-red-900 px-4 py-2 hover:bg-stone-800">🔄 Reiniciar tablero</button>
        </div>
      </div>
      <p role="status" className="mt-2 text-xs text-stone-500">
        💾 {savedAt ? `Progreso guardado · ${new Date(savedAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "Guardado automático activado"}
      </p>

      <div className="mt-4 rounded-3xl border border-emerald-800/70 bg-gradient-to-r from-stone-950 to-emerald-950/50 px-5 py-4" aria-label="Tablero compartido">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-black">👥 Tablero compartido</p>
            <p role="status" className="mt-1 text-sm text-stone-300">{sharedStatus}</p>
            {shared && <p className="mt-1 text-sm">🔑 Código de invitación: <strong className="tracking-wider">{shared.code}</strong> <span className="text-stone-400">(quien lo tenga puede entrar: compártelo solo con tu party)</span></p>}
          </div>
          {shared ? (
            <div className="flex flex-wrap gap-2 text-sm">
              <button onClick={() => void copyInvite()} className="rounded-full bg-emerald-500 px-4 py-2 font-bold text-stone-950 hover:bg-emerald-400">📣 Compartir invitación</button>
              <button onClick={leaveShared} className="rounded-full border border-stone-700 px-4 py-2 hover:bg-stone-800">👋 Salir a local</button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <button disabled={sharedBusy} onClick={() => void createShared()}
                className="rounded-full bg-emerald-500 px-4 py-2 font-bold text-stone-950 hover:bg-emerald-400 disabled:opacity-50">
                {sharedBusy ? "Creando…" : "👥 Crear tablero compartido"}
              </button>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void joinShared(joinCode); }}>
                <label className="sr-only" htmlFor="join-code">Código de invitación</label>
                <input id="join-code" value={joinCode} onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="QB-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters"
                  className="w-48 rounded-full border border-stone-700 bg-stone-950 px-4 py-2 uppercase" />
                <button disabled={sharedBusy || !joinCode.trim()} type="submit"
                  className="rounded-full border border-emerald-800 px-4 py-2 hover:bg-stone-800 disabled:opacity-50">Unirme</button>
              </form>
            </div>
          )}
        </div>
        {!shared && <p className="mt-2 text-xs text-stone-400">Al crear se sube tu tablero actual (party, Niko Stark y las 12 uvas incluidos). Al unirte con un código se descarga el tablero de tu party y tu copia local queda guardada como respaldo.</p>}
      </div>
      {legacyDemo && (
        <p className="mt-3 rounded-2xl border border-amber-900 bg-amber-950/50 px-4 py-3 text-sm text-amber-200">
          👋 Tu tablero trae el progreso de ejemplo de la demo anterior (misiones ya empezadas).
          <button onClick={doReset} className="ml-2 font-bold underline">Empezar de cero</button>
          <button onClick={() => setLegacyDemo(false)} className="ml-2 underline">Seguir así</button>
        </p>
      )}
      {resetConfirmation("top")}
      {notice && <p role="status" className="mt-3 rounded-2xl border border-amber-900/60 bg-stone-900 px-4 py-2 text-sm">{notice}</p>}

      {(() => {
        const nikoReady = hasNikoStark(state);
        const uvas = findUvasQuest(state);
        const teamReady = Boolean(uvas && questParticipants(uvas).length > 1);
        return (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-cyan-800/70 bg-gradient-to-r from-stone-950 to-cyan-950/60 px-5 py-4" aria-label="Perfil de Niko Stark">
            <div className="flex items-center gap-3">
              <PixelAvatar avatar="niko-stark" color="#38bdf8" size={56} title="Avatar pixel de Niko Stark con esmoquin y reactor ARC" />
              <div>
                <p className="font-black">🤵 Niko Stark</p>
                <p className="mt-1 text-sm text-stone-300">Esmoquin, pajarita y reactor ARC. {teamReady ? "Ya está en tu party y la misión de las 12 uvas es en equipo: +120 XP para cada uno al completarla." : "Añádelo a tu party y la misión de las 12 uvas quedará en equipo Sergio + Niko: +120 XP para cada uno."}</p>
              </div>
            </div>
            <button disabled={nikoReady && teamReady}
              onClick={() => {
                setState((current) => addNikoStark(current));
                setSelectedPlayerId(state.players.find((pl) => pl.id === "niko" || pl.name.toLowerCase().startsWith("niko"))?.id ?? "niko");
                clearFilters();
                setNotice("🤵 ¡Niko Stark en la party! Misión de las 12 uvas en equipo y progreso guardado automáticamente");
              }}
              className="rounded-full bg-cyan-500 px-5 py-2.5 font-bold text-stone-950 hover:bg-cyan-400 disabled:cursor-default disabled:bg-stone-700 disabled:text-stone-300">
              {nikoReady && teamReady ? "✅ Niko Stark en tu party" : nikoReady ? "🍇 Poner las uvas en equipo" : "🤵 Añadir a Niko Stark"}
            </button>
          </div>
        );
      })()}


      {(() => {
        const sweetReady = sweetChiliInUvasTeam(state);
        const sweetExists = hasSweetChili(state);
        return (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-fuchsia-800/70 bg-gradient-to-r from-stone-950 to-fuchsia-950/60 px-5 py-4" aria-label="Sweet_chili en el equipo de las 12 uvas">
            <div className="flex items-center gap-3">
              <PixelAvatar avatar="asesino" color="#e879f9" size={56} title="Avatar pixel de Sweet_chili, Asesino" />
              <div>
                <p className="font-black">🥷 Sweet_chili</p>
                <p className="mt-1 text-sm text-stone-300">{sweetReady
                  ? "Ya está en el equipo de las 12 uvas: +120 XP para Sergio, Niko y Sweet_chili al completarla."
                  : sweetExists
                    ? "Está en la party: añádela al equipo de las 12 uvas para que también gane +120 XP esta noche."
                    : "Aún no está en este tablero: crea su perfil Asesino y métela en el equipo de las 12 uvas (+120 XP para cada uno)."}</p>
              </div>
            </div>
            <button disabled={sweetReady}
              onClick={() => {
                setState((current) => addSweetChiliToUvas(current));
                clearFilters();
                setNotice("🥷 ¡Sweet_chili en el equipo de las 12 uvas! +120 XP para cada uno y progreso guardado automáticamente");
              }}
              className="rounded-full bg-fuchsia-500 px-5 py-2.5 font-bold text-stone-950 hover:bg-fuchsia-400 disabled:cursor-default disabled:bg-stone-700 disabled:text-stone-300">
              {sweetReady ? "✅ Sweet_chili en el equipo" : "🍇 Añadir a Sweet_chili al equipo"}
            </button>
          </div>
        );
      })()}

      <div className="mt-4 grid gap-3" aria-label="Misiones especiales">
        {SPECIAL_QUEST_TEMPLATES.map((template) => {
          const isReyes = template.id === "reyes-botin-2027";
          const already = isReyes ? reyesTeamReady(state) : hasSpecialQuest(state, template.id);
          const exists = hasSpecialQuest(state, template.id);
          return (
            <div key={template.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl border px-5 py-4 ${isReyes ? "border-amber-800/70 bg-gradient-to-r from-amber-950/80 to-stone-900" : "border-purple-800/70 bg-gradient-to-r from-purple-950/80 to-stone-900"}`}>
              <div>
                <p className="font-black">{template.emoji} {template.eventLabel}: {template.title} <span className="text-amber-300">+{template.xp} XP</span></p>
                <p className="mt-1 text-sm text-stone-300">{isReyes
                  ? "Prepara carta, zapatos y agua para los camellos la noche del 5 de enero y recoge el botín el 6: en la Taberna en equipo Sergio + Niko Stark + Sweet_chili (+150 XP para cada uno), creando los perfiles que falten sin duplicados. Tu progreso no se toca y se sincroniza en el tablero compartido."
                  : <>Estrena el tablero esta noche: vence hoy, 31 de diciembre a las 23:59, en la Taberna para Sergio{hasNikoStark(state) ? " y Niko Stark" : ""}{sweetChiliInUvasTeam(state) ? " y Sweet_chili" : ""}{(hasNikoStark(state) || sweetChiliInUvasTeam(state)) ? " en equipo (+120 XP para cada uno)" : ""}. Tu progreso no se toca.</>}</p>
              </div>
              <button
                disabled={already}
                onClick={() => {
                  setState((s) => isReyes ? addBotinDeReyes(s) : addSpecialQuest(s, template.id));
                  clearFilters();
                  setNotice(isReyes
                    ? "👑 ¡Botín de Reyes en equipo (Sergio + Niko Stark + Sweet_chili)! +150 XP para cada uno y progreso guardado automáticamente"
                    : exists ? "🍇 La misión de las 12 uvas ya está en tu tablero" : "🍇 ¡Misión de las 12 uvas añadida a la Taberna! Progreso guardado automáticamente");
                }}
                className={`rounded-full px-5 py-2.5 font-bold text-white disabled:cursor-default disabled:bg-stone-700 disabled:text-stone-300 ${isReyes ? "bg-amber-600 hover:bg-amber-500" : "bg-purple-600 hover:bg-purple-500"}`}>
                {already
                  ? isReyes ? "✅ Botín de Reyes en equipo" : "✅ Ya está en tu tablero"
                  : isReyes ? exists ? "👑 Completar el equipo de Reyes" : "👑 Añadir Botín de Reyes en equipo"
                  : "🍇 Añadir misión de las 12 uvas"}
              </button>
            </div>
          );
        })}
      </div>

      {stats.overdue > 0 && (
        <p className="mt-4 rounded-2xl border border-red-900 bg-red-950/60 px-4 py-3 text-sm text-red-200">
          🚨 <strong>{stats.overdue} misión{stats.overdue > 1 ? "es" : ""} vencida{stats.overdue > 1 ? "s" : ""}</strong> en el tablón.
          <button onClick={() => setOnlyOverdue(true)} className="ml-2 underline">Ver solo vencidas</button>
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-black">📊 Estadísticas del gremio</h3>
        <button onClick={() => setConfirmResetAt("stats")}
          className="rounded-full border border-red-900 px-4 py-2 text-sm hover:bg-stone-800">🔄 Reiniciar tablero</button>
      </div>
      {resetConfirmation("stats")}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Estadísticas del gremio">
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
            <p className="flex items-center gap-2 font-bold">{["🥇", "🥈", "🥉", "🎖️"][i]}
              <PixelAvatar avatar={r.adventurer.avatar} color={r.adventurer.color} size={36} title={`Avatar de ${r.adventurer.name}`} />
              {r.adventurer.name} <span className="text-amber-400">Nv. {r.level}</span></p>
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


      <div id="party" className="mt-6 rounded-3xl border border-stone-800 bg-stone-900/50 p-4" aria-label="Jugadores de la party">
        <h3 className="font-black">🧭 La party <span className="text-sm font-normal text-stone-400">{state.players.length} jugador(es) · pulsa una ficha para ver su perfil e hitos</span></h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {state.players.map((player) => {
            const ps = playerStats(state, player.id);
            const selected = player.id === selectedPlayerId;
            return (
              <div key={player.id} className={`rounded-2xl border bg-stone-950 p-3 ${selected ? "border-amber-500" : "border-stone-800"}`}
                style={{ boxShadow: `inset 0 3px 0 ${player.color}` }}>
                <button onClick={() => setSelectedPlayerId(player.id)} className="w-full text-left"
                  aria-label={`Ver perfil de ${player.name}`} aria-pressed={selected}>
                  <p className="flex items-center gap-2">
                    <PixelAvatar avatar={player.avatar} color={player.color} size={48} title={`Avatar de ${player.name}`} />
                    <span className="text-base font-black">{player.name}</span>
                  </p>
                  <p className="text-xs" style={{ color: player.color }}>{player.role}</p>
                  <p className="mt-1 text-xs text-stone-400">Nv. {ps?.level} · {ps?.xp} XP · {ps?.completed} completada(s) · {ps?.active} activa(s)</p>
                </button>
                <div className="mt-2 flex gap-1 text-xs">
                  <button onClick={() => startEditPlayer(player)} className={chipBtn}>✏️ Editar</button>
                  <button onClick={() => removePlayer(player)} disabled={state.players.length <= 1}
                    className={`${chipBtn} disabled:opacity-40`}>👋 Retirar</button>
                </div>
              </div>
            );
          })}
        </div>

        <form id="player-form" className="mt-4 grid gap-3 rounded-2xl border border-stone-800 bg-stone-950/60 p-3 md:grid-cols-3 lg:grid-cols-5"
          onSubmit={(e) => { e.preventDefault(); submitPlayer(); }}>
          <label className="text-sm">Nombre del jugador
            <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} required maxLength={40}
              placeholder="Ej.: Alex" className={inputCls} />
          </label>
          <label className="text-sm">Clase
            <select value={PLAYER_CLASSES.some((c) => c.label === playerRole) ? playerRole : ""}
              onChange={(e) => {
                const cls = PLAYER_CLASSES.find((c) => c.label === e.target.value);
                if (cls) {
                  setPlayerRole(cls.label); setPlayerEmoji(cls.emoji);
                  const suggested = PIXEL_AVATARS.find((a) => a.label === cls.label);
                  if (suggested) setPlayerAvatar(suggested.id);
                }
              }} className={inputCls}>
              <option value="" disabled>Elige clase…</option>
              {PLAYER_CLASSES.map((c) => <option key={c.id} value={c.label}>{c.emoji} {c.label}</option>)}
            </select>
          </label>
          <label className="text-sm">Título / rol
            <input value={playerRole} onChange={(e) => setPlayerRole(e.target.value)} maxLength={60}
              placeholder="Ej.: Paladín del código" className={inputCls} />
          </label>
          <div className="text-sm md:col-span-3 lg:col-span-5">
            <span id="avatar-picker-label">Avatar 8 bits 🐉</span>
            <div role="radiogroup" aria-labelledby="avatar-picker-label" className="mt-2 flex flex-wrap gap-2">
              {PIXEL_AVATARS.map((a) => (
                <button key={a.id} type="button" role="radio" aria-checked={playerAvatar === a.id}
                  aria-label={`Avatar ${a.label}`} title={a.label} onClick={() => setPlayerAvatar(a.id)}
                  className={`rounded-xl border p-1 ${playerAvatar === a.id ? "border-amber-400 bg-amber-950" : "border-stone-700 hover:bg-stone-800"}`}>
                  <PixelAvatar avatar={a.id} color={playerColor} size={44} />
                  <span className="block text-center text-[10px] leading-tight">{a.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-end gap-2">
            <label className="text-sm">Color
              <input type="color" value={playerColor} onChange={(e) => setPlayerColor(e.target.value)}
                className="mt-1 block h-10 w-14 cursor-pointer rounded-xl border border-stone-700 bg-stone-950" />
            </label>
            <button className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-stone-950 hover:bg-amber-400">
              {editingPlayer ? "Guardar" : "➕ Añadir"}
            </button>
            {editingPlayer && <button type="button" onClick={resetPlayerForm} className="rounded-xl border border-stone-700 px-3 py-2">Cancelar</button>}
          </div>
        </form>
      </div>

      {selectedStats && (
        <div id="hitos" className="mt-4 rounded-3xl border border-stone-800 bg-stone-900/50 p-4" aria-label={`Perfil e hitos de ${selectedStats.player.name}`}>
          <div className="flex flex-wrap items-center gap-3">
            <PixelAvatar avatar={selectedStats.player.avatar} color={selectedStats.player.color} size={64}
              title={`Avatar de ${selectedStats.player.name}`} />
            <div>
              <h3 className="font-black">{selectedStats.player.name} <span className="text-amber-400">Nv. {selectedStats.level}</span></h3>
              <p className="text-xs" style={{ color: selectedStats.player.color }}>{selectedStats.player.role}</p>
            </div>
            <p className="ml-auto text-sm text-stone-300">
              ⭐ {selectedStats.xp} XP · faltan {selectedStats.xpToNextLevel} XP para el nivel {selectedStats.level + 1}
            </p>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-stone-800" role="progressbar"
            aria-valuenow={selectedStats.levelProgress} aria-valuemin={0} aria-valuemax={100}
            aria-label={`Progreso de nivel de ${selectedStats.player.name}`}>
            <div className="h-full rounded-full" style={{ width: `${selectedStats.levelProgress}%`, background: selectedStats.player.color }} />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["🏆 Completadas", `${selectedStats.completed} de ${selectedStats.assigned} asignada(s)`],
              ["⚔️ Activas", `${selectedStats.active} misión(es) en marcha`],
              ["🔥 Racha", `${selectedStats.streakDays} día(s) · ${selectedStats.completedLast7Days} en 7 días`],
              ["🧭 Clase favorita", selectedStats.favoriteTag
                ? `${TAGS.find((t) => t.id === selectedStats.favoriteTag)?.emoji} ${TAGS.find((t) => t.id === selectedStats.favoriteTag)?.label}`
                : "Aún sin botín"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-stone-800 bg-stone-950/70 px-4 py-3">
                <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
                <p className="mt-1 font-black">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-black">🏅 Catálogo de hitos de {selectedStats.player.name}
              <span className="ml-2 text-sm font-normal text-stone-400">
                {selectedAchievements.filter((a) => a.unlocked).length}/{selectedAchievements.length} desbloqueados
              </span>
            </h4>
            <button onClick={() => setConfirmResetAt("hitos")}
              className="rounded-full border border-red-900 px-4 py-2 text-sm hover:bg-stone-800">🔄 Reiniciar tablero</button>
          </div>
          {resetConfirmation("hitos")}
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {selectedAchievements.map((a) => (
              <div key={a.id} className={`rounded-2xl border p-3 ${a.unlocked ? "border-amber-600 bg-amber-950/50" : "border-stone-800 bg-stone-950/60"}`}>
                <p className="font-bold">{a.unlocked ? a.emoji : "🔒"} {a.name}
                  <span className="float-right text-xs text-stone-400">{a.progressLabel}</span>
                </p>
                <p className="mt-1 text-xs text-stone-400">{a.hint}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-800" role="progressbar"
                  aria-valuenow={a.progress} aria-valuemin={0} aria-valuemax={a.target} aria-label={`Progreso del hito ${a.name}`}>
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.round((a.progress / a.target) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
            {state.players.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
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

      <div id="filtros" className="mt-6 flex flex-wrap items-end gap-3 rounded-3xl border border-stone-800 bg-stone-900/50 p-4" aria-label="Filtros de misiones">
        <label className="min-w-48 flex-1 text-sm">🔎 Buscar
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Título o descripción…" className={inputCls} />
        </label>
        <label className="text-sm">Aventurero
          <select value={fAssignee} onChange={(e) => setFAssignee(e.target.value)} className={inputCls}>
            <option value="">Toda la party</option>
            {state.players.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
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
                  const hero = state.players.find((a) => a.id === q.assignee);
                  const team = questParticipants(q).map((id) => state.players.find((a) => a.id === id)).filter(Boolean) as Adventurer[];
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
                        {DIFF_LABEL[q.difficulty]} · ⭐ {q.xp} XP{team.length > 1 ? " para cada uno" : ""} ·{" "}
                        {team.length > 1 && <span className="font-bold text-cyan-300">👥 Equipo: </span>}
                        {team.map((member, i) => (
                          <span key={member.id} className="inline-flex items-center gap-1 align-middle" style={{ color: member.color }}>
                            {i > 0 && <span className="text-stone-400">+</span>}
                            <PixelAvatar avatar={member.avatar} color={member.color} size={24} title={`Avatar de ${member.name}`} />
                            {member.name} Nv. {levelFromXp(partyXp(state, member.id))}
                          </span>
                        ))}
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
                          {q.comments.map((c) => {
                            const author = state.players.find((pl) => pl.name === c.author);
                            return (
                              <p key={c.id} className="flex items-center gap-2 py-1 text-sm">
                                {author && <PixelAvatar avatar={author.avatar} color={author.color} size={28} title={`Avatar de ${author.name}`} />}
                                <span><strong>{c.author}:</strong> {c.text}</span>
                              </p>
                            );
                          })}
                          <form className="mt-2 flex gap-2" onSubmit={(e) => {
                            e.preventDefault();
                            setState((s) => addComment(s, q.id, selectedStats?.player.name ?? s.players[0].name, comment));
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

      {tutorialOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" role="presentation"
          onClick={closeTutorial}>
          <div role="dialog" aria-modal="true" aria-labelledby="tutorial-title"
            className="w-full max-w-lg rounded-3xl border border-amber-900 bg-stone-950 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}>
            <p className="text-xs uppercase tracking-wide text-stone-500">
              📖 Tutorial · Paso {clampTutorialStep(tutorialStep) + 1} de {TUTORIAL_STEPS.length}
            </p>
            <h3 id="tutorial-title" className="mt-2 text-2xl font-black">{tutorial.emoji} {tutorial.title}</h3>
            <p className="mt-3 text-stone-300">{tutorial.body}</p>
            <div className="mt-4 flex justify-center gap-1" aria-hidden="true">
              {TUTORIAL_STEPS.map((step, i) => (
                <span key={step.id} className={`h-2 w-2 rounded-full ${i === clampTutorialStep(tutorialStep) ? "bg-amber-400" : "bg-stone-700"}`} />
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button onClick={closeTutorial} className="rounded-full border border-stone-700 px-4 py-2 text-sm hover:bg-stone-800">
                Saltar tutorial
              </button>
              <div className="ml-auto flex gap-2">
                <button onClick={() => setTutorialStep((step) => prevTutorialStep(step))}
                  disabled={clampTutorialStep(tutorialStep) === 0}
                  className="rounded-full border border-stone-700 px-4 py-2 text-sm hover:bg-stone-800 disabled:opacity-40">
                  ← Anterior
                </button>
                {isLastTutorialStep(tutorialStep) ? (
                  <button onClick={closeTutorial} className="rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-stone-950 hover:bg-amber-400">
                    🗡️ ¡A la aventura!
                  </button>
                ) : (
                  <button onClick={() => setTutorialStep((step) => nextTutorialStep(step))}
                    className="rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-stone-950 hover:bg-amber-400">
                    Siguiente →
                  </button>
                )}
              </div>
            </div>
            <button onClick={() => {
              const anchor = tutorial.anchor;
              closeTutorial();
              document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }} className="mt-3 text-sm text-amber-400 underline">
              Ver esta parte del tablón
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
