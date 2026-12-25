/**
 * The text below the defibrillator's play: `DefibModel`, `DefibComputed`, `DefibTrick`.
 *
 * Apart from `defib-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `defib-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { ShareChart, type Course } from "./defib-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { STEP, advance, excited, fibrillating, shock } from "./simulate/defib";

/** The Swiss Heart Foundation's page on what to do in an emergency, in the languages it has; else the German one. */
const HEART_URL = "https://swissheart.ch";
const HEART_DE = "erkrankungen-und-notfall/notfall/verhalten-im-notfall";
const HEART_PAGES: Record<string, string> = {
  fr: "fr/maladies-et-urgences/urgence/r%C3%A9agir-en-cas-durgence",
  it: "it/malattie-e-urgenze/emergenza/comportamento-in-caso-demergenza",
};

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.defib.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.defib.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The sheet: a cell's voltage, its recovery, its threshold and what the jolt does to it. */
function SheetEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\partial u}{\partial t} &= \frac{1}{\varepsilon}\,u\,(1 - u)\left(u - \frac{v + b}{a}\right) \\ &\quad + \nabla^2 u \end{aligned}`}
        reads={p("model.voltage")}
        symbols={[
          symbol("u", "u"),
          symbol("v", "v"),
          symbol("t", "t"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("a, b", "ab"),
          symbol(String.raw`\nabla^2 u`, "lap"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{\partial v}{\partial t} &= f(u) - v \\ f(u) &= 0, \quad u < \tfrac13 \\ f(u) &= 1 - 6.75\,u\,(u - 1)^2, \\ &\qquad \tfrac13 \le u \le 1 \\ f(u) &= 1, \quad u > 1 \end{aligned}`}
        reads={p("model.recovery")}
        symbols={[symbol("v", "v"), symbol("f", "f"), symbol("u", "u"), symbol("t", "t")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} u &\to u + s\,(1 - u) \\ s &> \frac{v + b}{a} \ \Leftrightarrow\ v < a\,s - b \end{aligned}`}
        reads={p("model.jolt")}
        symbols={[symbol("s", "s"), symbol("u", "u"), symbol("v", "v"), symbol("a, b", "ab")]}
      />
    </>
  );
}

/** The capacitor: its voltage, the current, and what the chest gets of the energy. */
function CapacitorEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} E &= \tfrac12\,C\,V_0^2 \ \Rightarrow\ V_0 = \sqrt{\frac{2E}{C}} \\ I_0 &= \frac{V_0}{R} \end{aligned}`}
        reads={p("model.charge")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("C", "C", "F"),
          symbol("V_0", "V0", "V"),
          symbol("I_0", "I0", "A"),
          symbol("R", "R", "Ω"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} V(t) &= V_0\,e^{-t/\tau}, \quad \tau = R\,C \\ \frac{E_1}{E} &= 1 - e^{-2T/\tau} \end{aligned}`}
        reads={p("model.discharge")}
        symbols={[
          symbol("V", "V", "V"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol(String.raw`E_1`, "E1", "J"),
          symbol("T", "T", "s"),
        ]}
      />
    </>
  );
}

export function DefibModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <SheetEquations />
      <p>{p("model.pacemaker")}</p>
      <p>{p("model.box")}</p>
      <CapacitorEquations />
      <p>{p("model.gap")}</p>
    </>
  );
}

export function DefibComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.grid")}</p>
      <Equation
        tex={String.raw`\begin{aligned} u_k' &= u_k + \Delta t\,\Big[\,g(u_k, v_k) \\ &\quad + \frac{\sum_{4} u_\mathrm{N} - 4u_k}{h^2}\Big] \end{aligned}`}
        reads={p("computed.step")}
        symbols={[
          symbol("u_k", "uk"),
          symbol(String.raw`\Delta t`, "dt"),
          symbol("g", "g"),
          symbol(String.raw`u_\mathrm{N}`, "uN"),
          symbol("h", "h"),
        ]}
      />
      <p>{p("computed.start")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The trick's drawing: how strong its two jolts are, how long it runs, in time units, and a value every so many steps. */
const TWO = [0.6, 0.8] as const;
const RUN = 18;
const EVERY_STEPS = 20;

/** The excited share after a jolt of `strength` on the page's start. */
function courseAfter(strength: number): Omit<Course, "name"> {
  let sheet = shock(fibrillating(), strength);
  const values = [excited(sheet)];
  for (let n = 0; n < Math.round(RUN / (EVERY_STEPS * STEP)); n++) {
    sheet = advance(sheet, EVERY_STEPS, true);
    values.push(excited(sheet));
  }
  return { values, from: 0, every: EVERY_STEPS * STEP };
}

export function DefibTrick() {
  const { t, p } = useWords();
  const locale = useLocale();
  const runs = useMemo(() => TWO.map(courseAfter), []);
  const courses = runs.map((run, i) => ({
    ...run,
    name: t("experiments.defib.trick.jolt", { s: formatNumber(100 * TWO[i], 0, locale) }),
  }));
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.rest")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <ShareChart
          courses={courses}
          span={RUN}
          words={{
            label: p("view_trick"),
            left: p("trick.left"),
            right: t("experiments.defib.trick.right", { t: formatNumber(RUN, 0, locale) }),
          }}
        />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.flat")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.help")}{" "}
        <TextLink href={`${HEART_URL}/${HEART_PAGES[locale.slice(0, 2)] ?? HEART_DE}`} external>
          {p("sweet.help_link")}
        </TextLink>
      </p>
      <Linked text={p("sweet.nerve")} exhibit="nerve" />
      <Linked text={p("sweet.heart")} exhibit="heart" />
      <Linked text={p("sweet.zebra")} exhibit="zebra" />
    </>
  );
}
