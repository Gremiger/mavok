import type { AbilityScore, Character } from "./types";
import { abilityModifier, formatModifier, abilityLabelShort } from "./utils";

const W = 1080;
const H = 1350;
const ABILITIES: AbilityScore[] = ["str", "dex", "con", "int", "wis", "cha"];
// The real family names next/font registers (layout.tsx); canvas can't read CSS variables.
const HEADING = '"IM Fell English", Georgia, serif';
const BODY = 'Spectral, Georgia, serif';
const NUMERIC = 'Fraunces, Georgia, serif';

function themeColors() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    bg: v("--bg", "#17130f"),
    card: v("--card", "#1f1913"),
    fg: v("--fg", "#e8dcc2"),
    muted: v("--muted", "#a8977a"),
    accent: v("--accent", "#e9b877"),
    border: v("--border-color", "#4a3d2e"),
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Shrinks the font until `text` fits `maxWidth` (long names, subclasses). */
function fitText(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, size: number, maxWidth: number) {
  let px = size;
  ctx.font = font(px);
  while (px > 18 && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = font(px);
  }
}

export async function drawShareCard(c: Character): Promise<HTMLCanvasElement> {
  await document.fonts.ready;
  const col = themeColors();
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d unavailable");
  const { meta, combat, attributes, attacks } = c;

  ctx.fillStyle = col.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = col.card;
  ctx.strokeStyle = col.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(48, 48, W - 96, H - 96, 36);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  let y = 120;
  const portrait = meta.portraitDataUrl ? await loadImage(meta.portraitDataUrl) : null;
  if (portrait) {
    const r = 120;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, y + r, r, 0, Math.PI * 2);
    ctx.clip();
    const side = Math.min(portrait.width, portrait.height);
    ctx.drawImage(portrait, (portrait.width - side) / 2, (portrait.height - side) / 2, side, side, W / 2 - r, y, r * 2, r * 2);
    ctx.restore();
    ctx.strokeStyle = col.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(W / 2, y + r, r, 0, Math.PI * 2);
    ctx.stroke();
    y += r * 2 + 110;
  } else {
    y += 160; // no portrait: drop the block so the card doesn't end in a blank band
  }

  ctx.fillStyle = col.fg;
  fitText(ctx, meta.name, (px) => `${px}px ${HEADING}`, 104, W - 200);
  ctx.fillText(meta.name, W / 2, y);
  y += 64;
  const subtitle = `${meta.class}${meta.subclass ? ` · ${meta.subclass}` : ""} · Nivel ${meta.level}`;
  ctx.fillStyle = col.accent;
  fitText(ctx, subtitle, (px) => `italic ${px}px ${HEADING}`, 46, W - 200);
  ctx.fillText(subtitle, W / 2, y);
  y += 50;
  const origin = [meta.species, meta.giantAncestry, meta.background].filter(Boolean).join(" · ");
  ctx.fillStyle = col.muted;
  fitText(ctx, origin, (px) => `${px}px ${BODY}`, 34, W - 200);
  ctx.fillText(origin, W / 2, y);

  // Vitals
  y += 60;
  const vitals: [string, string][] = [
    ["HP", String(combat.maxHp)],
    ["CA", String(combat.armorClass)],
    ["Iniciativa", formatModifier(combat.initiative)],
    ["Vel. (ft)", String(combat.speed)],
  ];
  const boxW = (W - 96 - 80 - 3 * 24) / 4;
  vitals.forEach(([label, value], i) => {
    const x = 88 + i * (boxW + 24);
    ctx.strokeStyle = col.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, 170, 20);
    ctx.stroke();
    ctx.fillStyle = col.accent;
    ctx.font = `900 76px ${NUMERIC}`;
    ctx.fillText(value, x + boxW / 2, y + 98);
    ctx.fillStyle = col.muted;
    ctx.font = `italic 32px ${HEADING}`;
    ctx.fillText(label, x + boxW / 2, y + 145);
  });

  // Abilities
  y += 250;
  const colW = (W - 176) / 6;
  ABILITIES.forEach((ab, i) => {
    const x = 88 + colW * i + colW / 2;
    ctx.fillStyle = col.muted;
    ctx.font = `600 28px ${BODY}`;
    ctx.fillText(abilityLabelShort(ab), x, y);
    ctx.fillStyle = col.fg;
    ctx.font = `900 62px ${NUMERIC}`;
    ctx.fillText(formatModifier(abilityModifier(attributes[ab])), x, y + 70);
    ctx.fillStyle = col.muted;
    ctx.font = `30px ${NUMERIC}`;
    ctx.fillText(String(attributes[ab]), x, y + 112);
  });

  // Attacks
  y += 175;
  ctx.strokeStyle = col.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(100, y);
  ctx.lineTo(W - 100, y);
  ctx.stroke();
  y += 70;
  ctx.textAlign = "left";
  for (const a of attacks.slice(0, 3)) {
    ctx.fillStyle = col.fg;
    fitText(ctx, a.name, (px) => `${px}px ${HEADING}`, 44, 460);
    ctx.fillText(a.name, 100, y);
    ctx.textAlign = "right";
    ctx.fillStyle = col.accent;
    ctx.font = `600 38px ${NUMERIC}`;
    ctx.fillText(`${formatModifier(a.attackBonus)} · ${a.damage}`, W - 100, y);
    ctx.textAlign = "left";
    y += 64;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = col.muted;
  ctx.font = `italic 28px ${HEADING}`;
  ctx.fillText("Diario de campaña · D&D 2024", W / 2, H - 84);
  return canvas;
}

export interface ShareCard {
  file: File;
  /** Object URL for the preview <img>; revoke it when the preview closes. */
  url: string;
}

/** Renders the card ahead of time, so the share tap can call navigator.share synchronously. */
export async function renderShareCard(c: Character): Promise<ShareCard> {
  const canvas = await drawShareCard(c);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("could not encode the card");
  const fileName = `${c.meta.name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase() || "personaje"}.png`;
  const file = new File([blob], fileName, { type: "image/png" });
  return { file, url: URL.createObjectURL(blob) };
}

export function canShareFile(file: File): boolean {
  return !!navigator.canShare?.({ files: [file] });
}

/**
 * Must run straight from the tap (no awaits before it): iOS Safari rejects
 * navigator.share once the user gesture has passed.
 */
export async function shareFile(file: File, title: string): Promise<"shared" | "cancelled" | "failed"> {
  try {
    await navigator.share({ files: [file], title });
    return "shared";
  } catch (e) {
    return (e as DOMException).name === "AbortError" ? "cancelled" : "failed";
  }
}

export function downloadFile(file: File, url: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
}
