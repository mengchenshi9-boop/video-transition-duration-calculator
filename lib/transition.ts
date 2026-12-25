// The calculator's canonical model. One formula governs everything the site
// derives: total = sum(clip durations) - sum(transition lengths), and
// transition share = transition time / total runtime. The result display, the
// seam strip and the page's worked example all read from these functions.

export type ClipLine = { duration: number; transition: number | null };

export type ParseResult =
  | { ok: true; lines: ClipLine[] }
  | { ok: false; error: "number" | "longer" | "total" | "empty" };

/**
 * One clip per line: "45" (hard cut after) or "45,2" (a 2 s transition at its
 * right seam). Blank lines are skipped.
 */
export function parseClips(text: string): ParseResult {
  const raw = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (raw.length === 0) return { ok: false, error: "empty" };

  const lines: ClipLine[] = [];
  for (const line of raw) {
    const parts = line.split(",").map((p) => p.trim()).filter((p) => p.length > 0);
    const duration = Number(parts[0]);
    if (!Number.isFinite(duration) || duration <= 0) return { ok: false, error: "number" };
    let transition: number | null = null;
    if (parts.length > 1) {
      transition = Number(parts[1]);
      if (!Number.isFinite(transition) || transition < 0) return { ok: false, error: "number" };
      if (parts.length > 2) return { ok: false, error: "number" };
    }
    lines.push({ duration, transition });
  }

  // A transition overlaps the end of one clip and the start of the next, so it
  // cannot be longer than the shorter clip it joins.
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].transition;
    if (t == null || t === 0) continue;
    const next = lines[i + 1];
    // A transition on the last line overlaps the end of that clip only: it is
    // subtracted from the runtime like any other (the canonical formula), and
    // it is invalid only when it is longer than its own clip.
    const shorter = next ? Math.min(lines[i].duration, next.duration) : lines[i].duration;
    if (t >= shorter) return { ok: false, error: "longer" };
  }

  const total = computeTotals(lines).totalSeconds;
  if (!(total > 0)) return { ok: false, error: "total" };

  return { ok: true, lines };
}

export function computeTotals(lines: ClipLine[]): {
  clipSeconds: number;
  transitionSeconds: number;
  totalSeconds: number;
  share: number;
} {
  const clipSeconds = lines.reduce((sum, l) => sum + l.duration, 0);
  const transitionSeconds = lines.reduce((sum, l) => sum + (l.transition ?? 0), 0);
  const totalSeconds = clipSeconds - transitionSeconds;
  const share = totalSeconds > 0 ? (transitionSeconds / totalSeconds) * 100 : 0;
  return { clipSeconds, transitionSeconds, totalSeconds, share };
}

/** 133 -> "2:13", 60 -> "1:00", 19 -> "0:19". */
export function formatMmSs(seconds: number): string {
  const whole = Math.round(seconds);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** The exact value as m:ss with a decimal when needed: 28.5 -> "00:28.5",
 *  30 -> "00:30", 133 -> "02:13". No rounding of the main result. */
export function formatPrecise(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const rest = seconds - m * 60;
  const whole = Number.isInteger(seconds);
  const s = whole ? rest : Math.floor(rest);
  const secPart = whole
    ? String(s).padStart(2, "0")
    : `${String(s).padStart(2, "0")}.${Math.round((rest - s) * 10)}`;
  return `${String(m).padStart(2, "0")}:${secPart}`;
}

/** Indices of middle clips whose left and right overlaps add up to more than
 *  the clip's own length: the model still subtracts both, so the seam needs a
 *  look in the editor. */
export function overlapWarnings(lines: ClipLine[]): number[] {
  const warned: number[] = [];
  for (let i = 1; i < lines.length - 1; i++) {
    const sum = (lines[i - 1].transition ?? 0) + (lines[i].transition ?? 0);
    if (sum > lines[i].duration) warned.push(i);
  }
  return warned;
}

/** 133 -> "133", 19 -> "19", 18.5 -> "18.5". */
export function formatSeconds(seconds: number): string {
  const rounded = Math.round(seconds * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/** 1.5037… -> "1.5%", 0 -> "0%", 5 -> "5%". */
export function formatShare(sharePct: number): string {
  const rounded = Math.round(sharePct * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

export type SeamSegment = { kind: "clip" | "overlap"; weight: number };

/** The seam strip: each clip as a segment, each transition as an amber notch. */
export function seamSegments(lines: ClipLine[]): SeamSegment[] {
  const segments: SeamSegment[] = [];
  for (const line of lines) {
    segments.push({ kind: "clip", weight: line.duration });
    if (line.transition && line.transition > 0) {
      segments.push({ kind: "overlap", weight: line.transition });
    }
  }
  return segments;
}
