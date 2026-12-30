import { avatarById } from "@/lib/avatars";

const BASE_PALETTE: Record<string, string> = {
  K: "#1c1917", S: "#f2c49b", R: "#b45309", G: "#facc15", W: "#fafaf9", H: "#92400e", q: "#f9a8d4",
};

/** Aclara (amount>0) u oscurece (amount<0) un color hex para sombrear por capas. */
export function shade(hex: string, amount: number): string {
  const n = hex.replace("#", "");
  const num = parseInt(n.length === 3 ? n.split("").map((c) => c + c).join("") : n, 16);
  if (Number.isNaN(num)) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const mix = (v: number) => clamp(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount));
  const r = mix((num >> 16) & 255), g = mix((num >> 8) & 255), b = mix(num & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/**
 * Avatar pixel art 8 bits en SVG propio, con render nítido y acento recoloreable.
 * Definición extra: contorno oscuro en el borde de la silueta, luz cenital en el
 * borde superior y sombra en el borde inferior/derecho de cada zona de color,
 * para que rasgos, pelo/barba, armas y armaduras se lean de un vistazo.
 */
export default function PixelAvatar({
  avatar, color, size = 40, title,
}: {
  avatar: string; color: string; size?: number; title?: string;
}) {
  const def = avatarById(avatar);
  const at = (x: number, y: number) => def.rows[y]?.[x] ?? ".";
  const size32 = def.rows.length;
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  def.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      const lower = ch >= "a" && ch <= "z" && ch !== "q";
      const upper = lower ? ch.toUpperCase() : ch;
      const raw = upper === "A" ? color : (def.palette[upper] ?? BASE_PALETTE[ch] ?? BASE_PALETTE[upper] ?? "#f0f");
      const base = lower ? shade(raw, -0.2) : raw;
      const edgeOut = at(x - 1, y) === "." || at(x + 1, y) === "." || at(x, y - 1) === "." || at(x, y + 1) === ".";
      const topEdge = at(x, y - 1) !== ch;
      const bottomEdge = at(x, y + 1) !== ch;
      const rightEdge = at(x + 1, y) !== ch;
      let fill = base;
      if (edgeOut) fill = shade(base, -0.42); // contorno marcado de la silueta
      else if (bottomEdge || rightEdge) fill = shade(base, -0.22); // sombra de la zona
      else if (topEdge) fill = shade(base, 0.28); // luz/brillo superior
      else fill = shade(base, -0.1 * (y / size32) + ((x + y) % 2 ? 0.02 : -0.02)); // degradado + damero suave
      const last = rects[rects.length - 1];
      if (last && last.y === y && last.x + last.w === x && last.fill === fill) last.w += 1;
      else rects.push({ x, y, w: 1, fill });
    });
  });
  return (
    <svg
      width={size} height={size} viewBox={`0 0 ${size32} ${size32}`} role="img"
      aria-label={title ?? `Avatar ${def.label}`}
      style={{ imageRendering: "pixelated", shapeRendering: "crispEdges", flex: "none" }}
      className="rounded-lg"
    >
      <title>{title ?? def.label}</title>
      <rect x={0} y={0} width={size32} height={size32} fill="#c3d2e2" />
      <rect x={0} y={0} width={size32} height={size32 / 3} fill="#d7e0ea" />
      <rect x={2} y={size32 - 1} width={size32 - 4} height={1} fill="#94a3b8" opacity={0.55} />
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}
