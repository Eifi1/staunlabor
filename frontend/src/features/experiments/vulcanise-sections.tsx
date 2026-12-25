/**
 * The text below the play of "Sulphur makes the tyre": `VulcaniseModel`, `VulcaniseComputed`, `VulcaniseTrick`.
 *
 * `vulcanise-page.tsx` holds the state and the play, `vulcanise-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Rubber } from "./simulate/vulcanise";
import { LoopBars, MeasuredChart } from "./vulcanise-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.vulcanise.${part}.${key}`);
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The symbols more than one formula uses. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    P: { tex: "P", meaning: s("P") },
    b: { tex: "b", meaning: s("b") },
    xi: { tex: String.raw`\xi`, meaning: s("xi") },
    G: { tex: "G", meaning: s("G"), unit: "Pa" },
    M: { tex: "M", meaning: s("M"), unit: "kg/mol" },
  };
}

/** One piece, and its loops. */
function NetEquations() {
  const m = useWords("model");
  const { P, b, xi } = useSymbols();
  return (
    <>
      <Equation tex={String.raw`P = 1 - e^{-2bP}`} reads={m("piece")} symbols={[P, b]} />
      <p>{m("piece_numbers")}</p>
      <Equation tex={String.raw`\xi = b\left(1 - (1 - P)^2\right) - P`} reads={m("loops")} symbols={[xi, b, P]} />
    </>
  );
}

/** What the loops hold, and how far they let the rubber be stretched. */
function PullEquations({ rubber }: { rubber: Rubber }) {
  const { t } = useTranslation();
  const m = useWords("model");
  const { s, b, xi, G, M } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`G = 2\,\xi\,\frac{\rho R T}{M}`}
        reads={m("stiffness")}
        symbols={[
          G,
          xi,
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          M,
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredChart rubber={rubber} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.vulcanise.wood.caption")}
        </figcaption>
      </figure>
      <p>{m("wood")}</p>
      <Equation
        tex={String.raw`\begin{aligned} n &= \frac{M}{2b\,m} \\ \lambda_\text{max} &= \sqrt{\frac{n}{2.2}} \end{aligned}`}
        reads={m("limit")}
        symbols={[
          { tex: "n", meaning: s("n") },
          M,
          b,
          { tex: "m", meaning: s("m"), unit: "kg/mol" },
          { tex: String.raw`\lambda_\text{max}`, meaning: s("limit") },
        ]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

export function VulcaniseModel({ rubber }: { rubber: Rubber }) {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <NetEquations />
      <PullEquations rubber={rubber} />
      <p>{m("cold")}</p>
      <p>{m("hard")}</p>
      <p>{m("tyre")}</p>
      <Linked text={m("warm")} exhibit="rubber" />
      <Linked text={m("chains")} exhibit="polymer" />
    </>
  );
}

export function VulcaniseComputed() {
  const c = useWords("computed");
  const { s, b, G, M } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{F}{A} = G\left(\lambda - \frac{1}{\lambda^2}\right)`}
        reads={c("strip")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          G,
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <Equation
        tex={String.raw`w = \frac{b\,q\,m_\text{S}}{M}`}
        reads={c("sulphur")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "g/kg" },
          b,
          { tex: "q", meaning: s("q") },
          { tex: String.raw`m_\text{S}`, meaning: s("mS"), unit: "g/mol" },
          M,
        ]}
      />
      <p>{c("picture")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VulcaniseTrick({ rubber }: { rubber: Rubber }) {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LoopBars rubber={rubber} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.vulcanise.bars.caption")}
        </figcaption>
      </figure>
      <p>{s("price")}</p>
    </>
  );
}
