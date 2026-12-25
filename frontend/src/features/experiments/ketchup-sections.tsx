/**
 * The text below the ketchup's play: `KetchupModel`, `KetchupComputed`, `KetchupTrick`.
 *
 * Apart from `ketchup-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `ketchup-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PushChart } from "./ketchup-views";
import type { Tube } from "./simulate/ketchup";

const LINKS: readonly Exhibit[] = ["glacier", "quicksand", "silo"];

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ketchup.${part}.${key}`);
}

/** The push at the wall, and what the flowing ketchup sets against it. */
function PushEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\tau_w = \rho g\,(\sin\alpha + a)\,\frac{D}{4}`}
        reads={m("wall")}
        symbols={[
          { tex: String.raw`\tau_w`, meaning: s("tauw"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "a", meaning: s("a") },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\tau = \tau_0 + K\,\dot\gamma^{\,n}`}
        reads={m("law")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: String.raw`\tau_0`, meaning: s("tau0"), unit: "Pa" },
          { tex: "K", meaning: s("K"), unit: "Pa·sⁿ" },
          { tex: String.raw`\dot\gamma`, meaning: s("shear"), unit: "1/s" },
          { tex: "n", meaning: s("n") },
        ]}
      />
    </>
  );
}

/** How the rested structure comes back. */
function ReturnEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\tau_\text{start}(t) = \tau_0 + (\tau_s - \tau_0)\left(1 - e^{-t/T}\right)`}
      reads={m("back")}
      symbols={[
        { tex: String.raw`\tau_\text{start}`, meaning: s("start"), unit: "Pa" },
        { tex: String.raw`\tau_s`, meaning: s("taus"), unit: "Pa" },
        { tex: "t", meaning: s("t"), unit: "min" },
        { tex: "T", meaning: s("T"), unit: "min" },
      ]}
    />
  );
}

export function KetchupModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PushEquations />
      <p>{m("measured")}</p>
      <p>{m("two")}</p>
      <ReturnEquation />
      <p>{m("others")}</p>
      <p>
        {m("links")}
        {LINKS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 ? ", " : " "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function KetchupComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \bar U &= \frac{nD}{2}\left(\frac{\tau_w - \tau_0}{K}\right)^{1/n}(1-\varphi)\,S \\ \varphi &= \frac{\tau_0}{\tau_w} \\ S &= \frac{(1-\varphi)^2}{3n+1} + \frac{2\varphi(1-\varphi)}{2n+1} \\ &\quad + \frac{\varphi^2}{n+1} \end{aligned}`}
        reads={c("speed")}
        symbols={[
          { tex: String.raw`\bar U`, meaning: s("U"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{c("assembled")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function KetchupTrick({ tube }: { tube: Tube | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      {tube && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PushChart tube={tube} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.ketchup.push.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("why")}</p>
    </>
  );
}
