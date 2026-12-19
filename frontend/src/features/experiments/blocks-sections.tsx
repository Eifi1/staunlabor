/**
 * The text below two blocks counting π's play: `BlocksModel`, `BlocksComputed`, `BlocksTrick`.
 *
 * Apart from `blocks-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `blocks-views.tsx` the
 * drawings. The table of exact and double counts is the port's
 * (`simulate/blocks.ts`).
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./blocks-views";
import { digitsHits, doublesHits, type Blocks } from "./simulate/blocks";

/** The hits, the circle, the count and the digits. */
function CountEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.blocks.model.${key}`);
  const s = (key: string) => t(`experiments.blocks.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`u' = \frac{e\,M\,(V - u) + m\,u + M\,V}{m + M}, \quad V' = \frac{e\,m\,(u - V) + m\,u + M\,V}{m + M}, \quad u'_{\text{W}} = -e\,u`}
        reads={m("hit")}
        symbols={[
          { tex: "m, M", meaning: s("masses"), unit: "kg" },
          { tex: "u, V", meaning: s("speeds"), unit: "m/s" },
          { tex: "u', V'", meaning: s("after"), unit: "m/s" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("hit_numbers")}</p>
      <Equation
        tex={String.raw`\tfrac12\,m\,u^2 + \tfrac12\,M\,V^2 = \tfrac12\,M\,V_0^2 \ \Leftrightarrow\ \big(\sqrt{M}\,V\big)^2 + \big(\sqrt{m}\,u\big)^2 = M\,V_0^2`}
        reads={m("circle")}
        symbols={[{ tex: "V_0", meaning: s("v0"), unit: "m/s" }]}
      />
      <Equation
        tex={String.raw`\tan\theta = \sqrt{\frac{m}{M}}, \qquad N = \left\lceil \frac{\pi}{\theta} \right\rceil - 1`}
        reads={m("count")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("count_numbers")}</p>
      <Equation
        tex={String.raw`\frac{M}{m} = 100^n:\quad \theta = \arctan 10^{-n} = 10^{-n} - \tfrac13\,10^{-3n} + \dots, \qquad N = \big\lfloor \pi \cdot 10^n \big\rfloor`}
        reads={m("digits")}
        symbols={[{ tex: "n", meaning: s("n") }]}
      />
    </>
  );
}

/** The hits' moments, and what a loss does. */
function TimeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.blocks.model.${key}`);
  const s = (key: string) => t(`experiments.blocks.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`t_k = \frac{a + b - a\,\tan\theta\,\cot(k\,\theta)}{V_0}, \qquad k = 1, \dots, N`}
        reads={m("times")}
        symbols={[
          { tex: "t_k", meaning: s("tk"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("times_numbers")}</p>
      <Equation
        tex={String.raw`\cos\psi = \frac{\rho\,(1 + e^2) - 2e}{2e\,(\rho + 1)}, \qquad \rho\,(1 - e)^2 \ge 4e \ \Rightarrow\ N = \infty`}
        reads={m("loss")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: String.raw`\rho`, meaning: s("rho") },
        ]}
      />
      <p>{m("loss_numbers")}</p>
    </>
  );
}

export function BlocksModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.blocks.model.intro")}</p>
      <CountEquations />
      <TimeEquations />
    </>
  );
}

/** The counts for `100^n` the table shows: where the doubles go wrong. */
const TABLE_DIGITS = [12, 13, 14, 15, 16, 17, 18, 20];

/** Exactly and in doubles, side by side, a wrong count marked. */
function DigitsTable() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.blocks.computed.${key}`);
  return (
    <figure className="space-y-1">
      {/* The smallest text on a phone: two counts of 21 digits side by side fit 360 px. */}
      <div className="overflow-x-auto">
        <table className="mx-auto font-mono text-micro sm:text-xs">
          <thead>
            <tr className="text-left">
              <th className="pr-3 font-normal">n</th>
              <th className="pr-3 font-normal">{c("exact")}</th>
              <th className="font-normal">{c("doubles")}</th>
            </tr>
          </thead>
          <tbody>
            {TABLE_DIGITS.map((n) => {
              const [exact, doubles] = [String(digitsHits(n)), String(doublesHits(n))];
              return (
                <tr key={n}>
                  <td className="pr-3">{n}</td>
                  <td className="pr-3">{exact}</td>
                  <td className={doubles === exact ? undefined : "text-danger"}>
                    {doubles === exact ? doubles : `${doubles} ✗`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <figcaption className="text-center text-caption text-muted">{c("table_caption")}</figcaption>
    </figure>
  );
}

export function BlocksComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.blocks.computed.${key}`);
  const s = (key: string) => t(`experiments.blocks.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\Delta t_{\text{W}} = \frac{x}{-u}, \qquad \Delta t = \frac{y - x}{u - V}`}
        reads={c("step")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\pi = 16 \arctan\tfrac15 - 4 \arctan\tfrac1{239}, \qquad \arctan\tfrac1x = \sum_{j \ge 0} \frac{(-1)^j}{(2j + 1)\,x^{2j + 1}}`}
        reads={c("machin")}
        symbols={[
          { tex: "x", meaning: s("xm") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{c("exact_text")}</p>
      <DigitsTable />
      <p>{c("left_out")}</p>
    </>
  );
}

export function BlocksTrick({ blocks }: { blocks: Blocks | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.blocks.sweet.trick")}</p>
      <p>{t("experiments.blocks.sweet.numbers")}</p>
      {blocks && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView blocks={blocks} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.blocks.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
