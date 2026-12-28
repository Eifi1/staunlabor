/**
 * The text below the play of the atom as thick as a hair: `GiantatomModel`, `GiantatomComputed`, `GiantatomTrick`. The page holds the
 * state and the climb, `giantatom-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ReachView } from "./giantatom-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.giantatom.${part}.${key}`);
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** How wide the atom is, and how loosely the electron hangs there. */
function LevelEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const level = { tex: "n", meaning: s("level") };
  return (
    <>
      <Equation
        tex={String.raw`D = 2\,a_0\,n^2`}
        reads={m("width")}
        symbols={[{ tex: "D", meaning: s("width"), unit: "m" }, { tex: "a_0", meaning: s("bohr"), unit: "m" }, level]}
      />
      <p>{m("width_numbers")}</p>
      <Equation
        tex={String.raw`E = \frac{\mathrm{Ry}}{n^2}`}
        reads={m("binding")}
        symbols={[
          { tex: "E", meaning: s("binding"), unit: "eV" },
          { tex: String.raw`\mathrm{Ry}`, meaning: s("rydberg"), unit: "eV" },
          level,
        ]}
      />
      <p>{m("binding_numbers")}</p>
    </>
  );
}

/** The wave of a fall. */
function WaveEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\nu = R_H\left(\frac{1}{n^2} - \frac{1}{(n+j)^2}\right)`}
      reads={m("wave")}
      symbols={[
        { tex: String.raw`\nu`, meaning: s("frequency"), unit: "Hz" },
        { tex: "R_H", meaning: s("rydberg_hz"), unit: "Hz" },
        { tex: "n", meaning: s("level") },
        { tex: "j", meaning: s("jump") },
      ]}
    />
  );
}

/** The field that tears it. */
function TearEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`F = \frac{F_0}{16\,n^4}`}
      reads={m("tear")}
      symbols={[
        { tex: "F", meaning: s("field"), unit: "V/m" },
        { tex: "F_0", meaning: s("field_unit"), unit: "V/m" },
        { tex: "n", meaning: s("level") },
      ]}
    />
  );
}

export function GiantatomModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <LevelEquations />
      <WaveEquation />
      <p>{m("wave_numbers")}</p>
      <TearEquation />
      <p>{m("tear_numbers")}</p>
      <p>{m("space")}</p>
      <p>{m("cloud")}</p>
      <Linked text={m("to_orbitals")} to="orbitals" />
      <Linked text={m("to_balmer")} to="balmer" />
    </>
  );
}

export function GiantatomComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`T = \frac{n^3}{2R}`}
        reads={c("orbit")}
        symbols={[
          { tex: "T", meaning: s("orbit"), unit: "s" },
          { tex: "n", meaning: s("level") },
          { tex: "R", meaning: s("rydberg_plain"), unit: "Hz" },
        ]}
      />
      <p>{c("same")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GiantatomTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ReachView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.giantatom.reach.caption")}
        </figcaption>
      </figure>
      <p>{w("space")}</p>
      <Linked text={w("to_hydrogenline")} to="hydrogenline" />
    </>
  );
}
