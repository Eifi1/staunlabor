/**
 * The text below the play of the two protons: `ColliderModel`, `ColliderComputed`, `ColliderTrick`.
 *
 * Apart from `collider-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `collider-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { MatchChart } from "./collider-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function ColliderModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.collider.model.${key}`);
  const s = (key: string) => t(`experiments.collider.symbols.${key}`);
  return (
    <>
      <p>{m("both_kept")}</p>
      <Equation
        tex={String.raw`\begin{aligned} W &= \sqrt{2T\,mc^2 + (2mc^2)^2} \\ &\quad - 2mc^2 \end{aligned}`}
        reads={m("resting")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "GeV" },
          { tex: "T", meaning: s("T"), unit: "GeV" },
          { tex: "mc^2", meaning: s("rest"), unit: "GeV" },
        ]}
      />
      <Equation
        tex="W = 2T"
        reads={m("headon")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "GeV" },
          { tex: "T", meaning: s("T"), unit: "GeV" },
        ]}
      />
      <p>{m("slow")}</p>
      <p>{m("parts")}</p>
      <p>{m("rare")}</p>
      <Equation
        tex={String.raw`R = L\,\sigma`}
        reads={m("rate")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "1/s" },
          { tex: "L", meaning: s("L"), unit: "1/(cm²·s)" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "cm²" },
        ]}
      />
      <Leads says={m("to_cyclotron")} to="cyclotron" />
      <Leads says={m("to_databump")} to="databump" />
      <Leads says={m("to_headon")} to="headon" />
    </>
  );
}

export function ColliderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.collider.computed.${key}`);
  const s = (key: string) => t(`experiments.collider.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`T = \frac{W^2}{2mc^2} + 2W`}
        reads={c("turned")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "GeV" },
          { tex: "W", meaning: s("W"), unit: "GeV" },
          { tex: "mc^2", meaning: s("rest"), unit: "GeV" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \tan\theta &= \frac{\sin\theta'}{\gamma\,(\cos\theta' + \beta)} \\ \beta &= \sqrt{\frac{T}{T + 2mc^2}} \\ \gamma &= \frac{1}{\sqrt{1 - \beta^2}} \end{aligned}`}
        reads={c("fan")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\theta'`, meaning: s("theta_own"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "T", meaning: s("T"), unit: "GeV" },
          { tex: "mc^2", meaning: s("rest"), unit: "GeV" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function ColliderTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.collider.sweet.${key}`);
  return (
    <>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MatchChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.collider.match.caption")}
        </figcaption>
      </figure>
      <p>{w("root")}</p>
      <p>{w("ride")}</p>
    </>
  );
}
