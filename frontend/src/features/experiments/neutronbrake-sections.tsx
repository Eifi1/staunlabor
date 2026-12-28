/**
 * The text below the play of the neutron's brake: `NeutronbrakeModel`, `NeutronbrakeComputed`, `NeutronbrakeTrick`.
 *
 * Apart from `neutronbrake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `neutronbrake-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TransferChart } from "./neutronbrake-views";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function NeutronbrakeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.neutronbrake.model.${key}`);
  const s = (key: string) => t(`experiments.neutronbrake.symbols.${key}`);
  return (
    <>
      <p>{m("push")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{E'}{E} &= 1 - (1 - \alpha)(1 - b^2) \\ \alpha &= \left(\frac{A - 1}{A + 1}\right)^{2} \end{aligned}`}
        reads={m("kept")}
        symbols={[
          { tex: "E, E'", meaning: s("energies"), unit: "eV" },
          { tex: "b", meaning: s("b") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <p>{m("chance")}</p>
      <Equation
        tex={String.raw`\frac{\overline{\Delta E}}{E} = \frac{1 - \alpha}{2} = \frac{2A}{(A + 1)^2}`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\overline{\Delta E}`, meaning: s("loss"), unit: "eV" },
          { tex: "E", meaning: s("E"), unit: "eV" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <p>{m("water")}</p>
      <p>{m("real")}</p>
      <p>{m("caught")}</p>
      <Leads says={m("to_cradle")} to="cradle" />
      <Leads says={m("to_reactor")} to="reactor" />
      <Leads says={m("to_shielding")} to="shielding" />
    </>
  );
}

export function NeutronbrakeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.neutronbrake.computed.${key}`);
  const s = (key: string) => t(`experiments.neutronbrake.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \xi &= \overline{\ln\frac{E}{E'}} \\ &= 1 + \frac{\alpha}{1 - \alpha}\,\ln\alpha \end{aligned}`}
        reads={c("decrement")}
        symbols={[
          { tex: String.raw`\xi`, meaning: s("xi") },
          { tex: "E, E'", meaning: s("energies"), unit: "eV" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} N &= \frac{1}{\xi}\,\ln\frac{E_0}{E_1} \\ \overline{N} &= N + \frac{\overline{\ln^2(E/E')}}{2\,\xi^2} \end{aligned}`}
        reads={c("count")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\overline{N}`, meaning: s("mean") },
          { tex: "E_0, E_1", meaning: s("ends"), unit: "eV" },
          { tex: "E, E'", meaning: s("energies"), unit: "eV" },
          { tex: String.raw`\xi`, meaning: s("xi") },
        ]}
      />
      <p>{c("halving")}</p>
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function NeutronbrakeTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.neutronbrake.sweet.${key}`);
  return (
    <>
      <p>{w("equal")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TransferChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.neutronbrake.transfer.caption")}
        </figcaption>
      </figure>
      <p>{w("why")}</p>
      <p>{w("count")}</p>
    </>
  );
}
