import { avatarById } from "@/lib/avatars";

const BASE_PALETTE: Record<string, string> = {
  K: "#1c1917", S: "#f2c49b", G: "#facc15", W: "#fafaf9", H: "#92400e",
};

/** Avatar pixel art 8 bits en SVG propio, con render nítido y acento recoloreable. */
export default function PixelAvatar({
  avatar, color, size = 40, title,
}: {
  avatar: string; color: string; size?: number; title?: string;
}) {
  const def = avatarById(avatar);
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  def.rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") { x += 1; continue; }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w += 1;
      rects.push({ x, y, w, fill: ch === "A" ? color : (def.palette[ch] ?? BASE_PALETTE[ch] ?? "#f0f") });
      x += w;
    }
  });
  return (
    <svg
      width={size} height={size} viewBox="0 0 16 16" role="img"
      aria-label={title ?? `Avatar ${def.label}`}
      style={{ imageRendering: "pixelated", shapeRendering: "crispEdges", flex: "none" }}
      className="rounded-lg bg-stone-900"
    >
      <title>{title ?? def.label}</title>
      <rect x={0} y={0} width={16} height={16} fill="#292524" />
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}
