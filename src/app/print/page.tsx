"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useCharacter } from "@/hooks/useCharacter";
import type { AbilityScore, Character } from "@/lib/types";
import {
  abilityModifier,
  formatModifier,
  abilityName,
  abilityLabelShort,
  skillLabel,
  skillTotal,
  saveTotal,
} from "@/lib/utils";
import { sumMagicBonus } from "@/lib/recalculate";
import { isStrBasedAttack } from "@/lib/attackRoll";
import { Markdown } from "@/components/ui/Markdown";
import { BARBARIAN_LEVELS } from "@/data/barbarian-progression";
import { MASTERY_PROPERTIES } from "@/data/mastery";

const ABILITIES: AbilityScore[] = ["str", "dex", "con", "int", "wis", "cha"];

// Scoped to this page (removed with it): ink-on-paper palette over whatever app
// theme is active, A4 pages, and no app chrome (grain, nav) when printing.
const SHEET_CSS = `
html:has(.ps), html:has(.ps) body { background: #e9e4da !important; }
html:has(.ps) body::before, html:has(.ps) body::after { display: none !important; }
.ps {
  --fg: #1d1712; --muted: #5c4d3c; --accent: #6e1e1a; --cord: #6e1e1a;
  --border-color: #1d1712; --card: #fff; --danger: #6e1e1a; --success: #2f5e37;
  color: var(--fg); font-family: var(--font-body);
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.ps-page {
  background: #fff; width: 210mm; min-height: 297mm; margin: 0 auto 8mm;
  padding: 12mm; box-shadow: 0 2px 12px rgba(0,0,0,.18); box-sizing: border-box;
}
.ps-h { font-family: var(--font-heading); }
.ps-n { font-family: var(--font-numeric); font-variant-numeric: lining-nums tabular-nums; }
.ps-box { border: 1.5px solid var(--fg); border-radius: 6px; }
.ps-title {
  font-family: var(--font-heading); font-size: 13pt; color: var(--accent);
  border-bottom: 1px solid var(--fg); margin-bottom: 2mm; padding-bottom: .5mm;
}
.ps-avoid { break-inside: avoid; }
.ps-cols { column-count: 2; column-gap: 7mm; }
.ps table { width: 100%; border-collapse: collapse; font-size: 9pt; }
.ps th { text-align: left; font-weight: 600; border-bottom: 1px solid var(--fg); padding: 1mm 1.5mm 1mm 0; }
.ps td { border-bottom: .5px solid #bbb; padding: 1mm 1.5mm 1mm 0; vertical-align: top; }
.ps-check { display: inline-block; width: 3.4mm; height: 3.4mm; border: 1px solid var(--fg); border-radius: 1px; vertical-align: -0.5mm; }
.ps-check[data-on="true"] { background: var(--fg); }
.ps-dot { display: inline-block; width: 3mm; height: 3mm; border: 1px solid var(--fg); border-radius: 50%; vertical-align: -0.4mm; }
.ps-dot[data-on="true"] { background: var(--fg); }
.ps-blank { display: inline-block; min-width: 14mm; border-bottom: 1px solid var(--fg); }
@page { size: A4; margin: 12mm; }
@media print {
  html:has(.ps), html:has(.ps) body { background: #fff !important; }
  /* The sheet margin comes from @page, so long sections that spill onto a
     second sheet keep it too; no min-height, or a 1mm overflow adds a blank sheet. */
  .ps-page { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; break-after: page; }
  .ps-page:last-child { break-after: auto; }
}
@media screen and (max-width: 820px) {
  .ps-page { width: 100%; min-height: 0; padding: 6mm; }
}
`;

/** Filled square/dot boxes: `total` of them, the first `on` filled. */
function Marks({ total, on, round }: { total: number; on: number; round?: boolean }) {
  return (
    <span className="inline-flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={round ? "ps-dot" : "ps-check"} data-on={i < on} />
      ))}
    </span>
  );
}

function Stat({ label, children, sub }: { label: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="ps-box px-2 py-1.5 text-center ps-avoid">
      <div className="ps-n font-black text-[20pt] leading-none">{children}</div>
      <div className="ps-h italic text-[9pt] mt-0.5">{label}</div>
      {sub && <div className="text-[7.5pt] text-[color:var(--muted)]">{sub}</div>}
    </div>
  );
}

function Header({ c, fill }: { c: Character; fill: boolean }) {
  const { meta } = c;
  return (
    <header className="flex items-center gap-4 border-b-2 border-[color:var(--fg)] pb-2 mb-3 ps-avoid">
      {meta.portraitDataUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- static export, data URL
        <img src={meta.portraitDataUrl} alt="" className="w-[22mm] h-[22mm] object-cover rounded-md ps-box" />
      )}
      <div className="flex-1 min-w-0">
        {/* Names hyphenate ("Toduk-Rojum"): break only between words. */}
        <h1 className="ps-h text-[24pt] leading-none">
          {meta.name.split(" ").map((w, i) => (
            <span key={i} className="whitespace-nowrap">
              {i > 0 ? " " : ""}
              {w}
            </span>
          ))}
        </h1>
        <div className="flex items-end justify-between gap-4 mt-1">
          <div>
            <p className="text-[10pt]">
              {meta.class}
              {meta.subclass ? ` · ${meta.subclass}` : ""} · Nivel {meta.level}
            </p>
            <p className="text-[9pt] text-[color:var(--muted)]">
              {[meta.species, meta.giantAncestry, meta.background, meta.originFeat && `Dote de origen: ${meta.originFeat}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="text-right text-[9pt] shrink-0 space-y-0.5">
            <div>
              Bonif. de competencia{" "}
              <span className="ps-n font-black text-[13pt]">{formatModifier(meta.proficiencyBonus)}</span>
            </div>
            <div>
              Heroic Inspiration <Marks total={1} on={fill && meta.inspiration ? 1 : 0} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function Vitals({ c, fill }: { c: Character; fill: boolean }) {
  const { combat, resources, meta } = c;
  const ac = combat.armorClass;
  const magicAc = sumMagicBonus(c, "ac");
  const rageDamage = BARBARIAN_LEVELS.find((l) => l.level === meta.level)?.rageDamage ?? 2;
  const rages = resources.rpiRages;
  const spentRages = rages.slots?.length === rages.total
    ? rages.slots.filter((s) => !s).length
    : rages.total - rages.remaining;
  return (
    <>
      <section className="grid grid-cols-5 gap-2 mb-3">
        <Stat label="Clase de armadura" sub={magicAc ? `incluye +${magicAc} mágico` : undefined}>{ac}</Stat>
        <Stat label="Iniciativa">{formatModifier(combat.initiative)}</Stat>
        <Stat label="Velocidad">{combat.speed} ft</Stat>
        <Stat label="Percepción pasiva">{combat.passivePerception}</Stat>
        <Stat label="Dados de golpe" sub={<Marks total={combat.hitDice.total} on={fill ? combat.hitDice.total - combat.hitDice.remaining : 0} />}>
          {combat.hitDice.total}
          {combat.hitDice.die}
        </Stat>
      </section>

      <section className="grid grid-cols-[1.3fr_1fr] gap-2 mb-3">
        <div className="ps-box px-3 py-2 ps-avoid">
          <div className="flex items-baseline justify-between">
            <span className="ps-h italic text-[11pt]">Puntos de golpe</span>
            <span className="text-[9pt]">
              Máximo <span className="ps-n font-black text-[14pt]">{combat.maxHp}</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-2 text-[9pt]">
            <div>
              Actuales{" "}
              <span className="ps-blank ps-n text-[16pt] font-black text-center">{fill ? combat.currentHp : ""}</span>
            </div>
            <div>
              Temporales{" "}
              <span className="ps-blank ps-n text-[16pt] font-black text-center">{fill && combat.tempHp ? combat.tempHp : ""}</span>
            </div>
          </div>
          <div className="flex gap-6 mt-2 text-[9pt]">
            <span>
              Salvaciones de muerte: éxitos <Marks round total={3} on={fill ? combat.deathSaves.successes : 0} />
            </span>
            <span>
              fallos <Marks round total={3} on={fill ? combat.deathSaves.failures : 0} />
            </span>
          </div>
        </div>
        <div className="ps-box px-3 py-2 ps-avoid">
          <div className="flex items-baseline justify-between">
            <span className="ps-h italic text-[11pt]">Rage</span>
            <span className="text-[9pt]">
              Daño <span className="ps-n font-black text-[14pt]">+{rageDamage}</span>
            </span>
          </div>
          <div className="text-[9pt] mt-1">
            Usos gastados <Marks total={rages.total} on={fill ? spentRages : 0} />
          </div>
          {/* Summary of XPHB Rage (5etools class-barbarian.json). */}
          <p className="text-[7.5pt] leading-snug mt-1.5 text-[color:var(--muted)]">
            Acción adicional, sin armadura pesada. Resistencia a contundente, perforante y cortante; +{rageDamage} al
            daño con ataques de FUE; Ventaja en pruebas y salvaciones de FUE; sin Concentración ni conjuros. Dura hasta
            el final de tu próximo turno; se extiende atacando, forzando una salvación o con una Acción adicional (máx.
            10 min). 1 uso vuelve con descanso corto, todos con descanso largo.
          </p>
        </div>
      </section>
    </>
  );
}

function Abilities({ c }: { c: Character }) {
  return (
    <section className="grid grid-cols-6 gap-2 mb-3">
      {ABILITIES.map((ab) => (
        <div key={ab} className="ps-box text-center py-1.5 ps-avoid">
          <div className="ps-h text-[9pt]">{abilityName(ab)}</div>
          <div className="ps-n font-black text-[22pt] leading-none">{formatModifier(abilityModifier(c.attributes[ab]))}</div>
          <div className="ps-n text-[9pt]">{c.attributes[ab]}</div>
          <div className="text-[8pt] border-t border-[color:var(--fg)] mt-1 pt-0.5">
            <Marks round total={1} on={c.savingThrows[ab]?.proficient ? 1 : 0} /> Salv.{" "}
            <span className="ps-n font-semibold">{formatModifier(saveTotal(c, ab))}</span>
          </div>
        </div>
      ))}
    </section>
  );
}

function Skills({ c }: { c: Character }) {
  const rows = Object.entries(c.skills).sort(([a], [b]) => skillLabel(a).localeCompare(skillLabel(b), "es"));
  return (
    <section className="mb-3 ps-avoid">
      <h2 className="ps-title">Habilidades</h2>
      <div className="grid grid-cols-3 gap-x-5 text-[9pt]">
        {rows.map(([key, skill]) => (
          <div key={key} className="flex items-center gap-1.5 py-[1px] border-b border-[#ddd]">
            <Marks round total={1} on={skill.proficient ? 1 : 0} />
            <span className="flex-1">
              {skillLabel(key)} <span className="text-[7.5pt] text-[color:var(--muted)]">{abilityLabelShort(skill.attribute)}</span>
            </span>
            <span className="ps-n font-semibold">{formatModifier(skillTotal(c, key))}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Attacks({ c }: { c: Character }) {
  const rageDamage = BARBARIAN_LEVELS.find((l) => l.level === c.meta.level)?.rageDamage ?? 2;
  const masteries = MASTERY_PROPERTIES.filter((m) => c.attacks.some((a) => a.mastery === m.name));
  return (
    <section className="mb-3 ps-avoid">
      <h2 className="ps-title">Ataques</h2>
      <table>
        <thead>
          <tr>
            <th>Arma</th>
            <th>Ataque</th>
            <th>Daño</th>
            <th>Alcance</th>
            <th>Propiedades</th>
            <th>Maestría</th>
          </tr>
        </thead>
        <tbody>
          {c.attacks.map((a) => (
            <tr key={a.id}>
              <td className="font-semibold">{a.name}</td>
              <td className="ps-n">{formatModifier(a.attackBonus)}</td>
              <td>
                <span className="ps-n">{a.damage}</span> {a.damageType}
                {a.versatileDamage && <span className="text-[7.5pt]"> (a dos manos {a.versatileDamage})</span>}
                {isStrBasedAttack(a, c.attributes) && <span className="text-[7.5pt] text-[color:var(--accent)]"> +{rageDamage} en Rage</span>}
              </td>
              <td>{a.range}</td>
              <td className="text-[8pt]">{a.properties.join(", ")}</td>
              <td className="text-[8pt]">
                {a.mastery ?? "—"}
                {a.masterySaveDC ? ` (CD ${a.masterySaveDC})` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {masteries.length > 0 && (
        <div className="mt-1.5 text-[7.5pt] leading-snug space-y-0.5">
          {masteries.map((m) => (
            <p key={m.name}>
              <strong>{m.name}:</strong> {m.description}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}

function Proficiencies({ c }: { c: Character }) {
  const p = c.proficiencies;
  const rows: [string, string[]][] = [
    ["Armaduras", p.armor],
    ["Armas", p.weapons],
    ["Herramientas", p.tools],
    ["Idiomas", p.languages],
  ];
  return (
    <section className="ps-avoid text-[9pt] mb-3">
      <h2 className="ps-title">Competencias e idiomas</h2>
      <div className="grid grid-cols-2 gap-x-5 gap-y-0.5">
        {rows.map(([label, list]) => (
          <p key={label}>
            <strong>{label}:</strong> {list.length ? list.join(", ") : "—"}
          </p>
        ))}
      </div>
    </section>
  );
}

function Features({ c }: { c: Character }) {
  const list = c.features.filter((f) => f.level <= c.meta.level);
  return (
    <section className="mb-3">
      <h2 className="ps-title">Rasgos y dotes</h2>
      <div className="ps-cols text-[8.5pt] leading-snug">
        {list.map((f, i) => (
          <div key={i} className="ps-avoid mb-2">
            <p className="ps-h text-[10.5pt] leading-tight">
              {f.name} <span className="text-[7.5pt] text-[color:var(--muted)] font-[family-name:var(--font-body)]">· {f.source}{f.level > 1 ? ` · nivel ${f.level}` : ""}</span>
            </p>
            <Markdown>{f.description}</Markdown>
          </div>
        ))}
      </div>
    </section>
  );
}

function Equipment({ c }: { c: Character }) {
  const { inventory, currency } = c;
  const totalWeight = inventory.reduce((s, i) => s + (i.weight ?? 0) * i.quantity, 0);
  const attuned = inventory.filter((i) => i.attuned).length;
  return (
    <section className="mb-3">
      <h2 className="ps-title">Equipo</h2>
      <div className="flex flex-wrap gap-x-6 text-[9pt] mb-1.5">
        <span>
          Monedas:{" "}
          <span className="ps-n">
            {currency.pp} pp · {currency.gp} gp · {currency.ep} ep · {currency.sp} sp · {currency.cp} cp
          </span>
        </span>
        <span>
          Peso total: <span className="ps-n">{Math.round(totalWeight * 10) / 10} lb</span>
        </span>
        <span>
          Sintonizados: <span className="ps-n">{attuned}/3</span>
        </span>
      </div>
      <table>
        <thead>
          <tr>
            <th>Objeto</th>
            <th>Cant.</th>
            <th>Peso</th>
            <th>Notas</th>
          </tr>
        </thead>
        <tbody>
          {inventory.map((item) => (
            <tr key={item.id} className="ps-avoid">
              <td className="font-semibold">{item.name}</td>
              <td className="ps-n">{item.quantity}</td>
              <td className="ps-n">{item.weight !== null ? `${Math.round(item.weight * item.quantity * 10) / 10} lb` : "—"}</td>
              <td className="text-[8pt]">
                {[
                  item.equipped && "equipado",
                  item.attuned && "sintonizado",
                  item.requiresAttunement && !item.attuned && "requiere sintonización",
                  item.magicBonus ? formatModifier(item.magicBonus) : null,
                  item.grantedAction?.charges &&
                    `${item.grantedAction.name}: ${item.grantedAction.charges.total} cargas`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function hasPersona(c: Character): boolean {
  const m = c.meta;
  return [m.appearance, m.personalityTrait, m.ideal, m.bond, m.flaw, m.backstory, ...m.goals].some((v) => v?.trim());
}

function Persona({ c }: { c: Character }) {
  const { meta } = c;
  const traits: [string, string][] = (
    [
      ["Apariencia", meta.appearance],
      ["Rasgo de personalidad", meta.personalityTrait],
      ["Ideal", meta.ideal],
      ["Vínculo", meta.bond],
      ["Defecto", meta.flaw],
    ] as [string, string][]
  ).filter(([, v]) => v?.trim());
  const goals = meta.goals.filter((g) => g.trim());
  return (
    <section className="text-[9pt] leading-snug">
      <h2 className="ps-title">Personaje</h2>
      <div className="ps-cols mb-3">
        {traits.map(([label, value]) => (
          <div key={label} className="ps-avoid mb-2">
            <p className="ps-h text-[10.5pt]">{label}</p>
            <p>{value}</p>
          </div>
        ))}
        {goals.length > 0 && (
          <div className="ps-avoid mb-2">
            <p className="ps-h text-[10.5pt]">Objetivos</p>
            <ul className="list-disc pl-4">
              {goals.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {meta.backstory?.trim() && (
        <>
          <p className="ps-h text-[10.5pt]">Historia</p>
          <div className="ps-cols">
            <Markdown>{meta.backstory}</Markdown>
          </div>
        </>
      )}
    </section>
  );
}

export default function PrintPage() {
  const { character } = useCharacter();
  const [mode, setMode] = useState<"full" | "card">("full");
  const [fill, setFill] = useState(true);

  if (!character) {
    return <div className="p-8 text-center">Cargando...</div>;
  }
  const c = character;
  const footer = (
    <p className="text-[7pt] text-[color:var(--muted)] text-right mt-2">
      Mavok · {new Date().toLocaleDateString("es")} · reglas D&D 2024 (XPHB)
    </p>
  );

  return (
    <div className="ps py-4">
      <style>{SHEET_CSS}</style>

      <div className="print:hidden max-w-[210mm] mx-auto mb-4 px-3 flex flex-wrap items-center gap-2 text-sm">
        <Link href="/" className="px-3 py-2 rounded-lg border border-[color:var(--fg)] bg-white">
          ← Volver
        </Link>
        <div className="flex rounded-lg border border-[color:var(--fg)] overflow-hidden bg-white" role="group" aria-label="Formato">
          {(
            [
              ["full", "Ficha completa"],
              ["card", "Tarjeta de combate"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={`px-3 py-2 ${mode === id ? "bg-[color:var(--fg)] text-white" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 px-2 py-2">
          <input type="checkbox" checked={fill} onChange={(e) => setFill(e.target.checked)} />
          Estado actual (desmarcá para dejar HP y usos en blanco)
        </label>
        <button
          type="button"
          onClick={() => window.print()}
          className="ml-auto px-4 py-2 rounded-lg bg-[color:var(--accent)] text-white font-semibold"
        >
          Imprimir / Guardar PDF
        </button>
      </div>

      {mode === "card" ? (
        <div className="ps-page">
          <Header c={c} fill={fill} />
          <Vitals c={c} fill={fill} />
          <Abilities c={c} />
          <Attacks c={c} />
          {footer}
        </div>
      ) : (
        <>
          <div className="ps-page">
            <Header c={c} fill={fill} />
            <Vitals c={c} fill={fill} />
            <Abilities c={c} />
            <Skills c={c} />
            <Attacks c={c} />
            {footer}
          </div>
          <div className="ps-page">
            <Proficiencies c={c} />
            <Features c={c} />
            <Equipment c={c} />
            {footer}
          </div>
          {hasPersona(c) && (
            <div className="ps-page">
              <Persona c={c} />
              {footer}
            </div>
          )}
        </>
      )}
    </div>
  );
}
