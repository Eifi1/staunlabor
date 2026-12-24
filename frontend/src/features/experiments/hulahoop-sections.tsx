/**
 * The text below the hoop's play: `HulahoopModel`, `HulahoopComputed`, `HulahoopTrick`.
 *
 * Apart from `hulahoop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hulahoop-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PeopleView } from "./hulahoop-views";
import type { Setup } from "./simulate/hulahoop";

/** Round: the hoop's way into step with the hips, and which launches it finds it from. */
function RoundEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hulahoop.model.${key}`);
  const s = (key: string) => t(`experiments.hulahoop.symbols.${key}`);
  return (
    <>
      <p>{m("round_intro")}</p>
      <Equation
        tex={String.raw`\ddot\delta = -\frac{a\,\omega^2}{2D}\,\sin\delta - \frac{c\,r\,N}{2D^2}, \qquad D = R - r`}
        reads={m("round")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "c", meaning: s("c") },
          { tex: "N", meaning: s("N"), unit: "m/s²" },
        ]}
      />
      <p>{m("round_numbers")}</p>
      <Equation
        tex={String.raw`\left|\frac{\Omega_0}{\omega} - 1\right| < 2\sqrt{\frac{a}{2D}}`}
        reads={m("catch")}
        symbols={[
          { tex: String.raw`\Omega_0`, meaning: s("Omega0"), unit: "rad/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("catch_numbers")}</p>
    </>
  );
}

/** Up: the part of the push that carries, and when the height is held. */
function UpEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hulahoop.model.${key}`);
  const s = (key: string) => t(`experiments.hulahoop.symbols.${key}`);
  return (
    <>
      <p>{m("up_intro")}</p>
      <Equation
        tex={String.raw`S = \frac{\omega^2}{g}\,\left(a - r + R\cos\beta\right)\tan\beta`}
        reads={m("up")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
        ]}
      />
      <p>{m("up_numbers")}</p>
      <Equation
        tex={String.raw`S(z^*) = 1, \qquad \left.\frac{\mathrm{d}S}{\mathrm{d}z}\right|_{z^*} < 0`}
        reads={m("holds")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "z^*", meaning: s("zstar"), unit: "m" },
        ]}
      />
      <p>{m("holds_numbers")}</p>
    </>
  );
}

export function HulahoopModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hulahoop.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <RoundEquations />
      <UpEquations />
      <p>{m("people")}</p>
      <p>
        {m("kapitza")}{" "}
        <TextLink href={exhibitEntry("kapitza").path}>{t("experiments.exhibits.kapitza.title")}</TextLink>
      </p>
    </>
  );
}

export function HulahoopComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hulahoop.computed.${key}`);
  const s = (key: string) => t(`experiments.hulahoop.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`N = a\,\omega^2\cos\delta + D\,(\omega + \dot\delta)^2`}
        reads={c("push")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`r(z) = \sqrt{r_0^2 + (z\tan\alpha)^2}, \qquad \tan\beta = -\frac{\mathrm{d}r}{\mathrm{d}z}`}
        reads={c("shape")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
        ]}
      />
      <p>{c("drift")}</p>
      <p>{c("resistance")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HulahoopTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.hulahoop.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("waist")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PeopleView start={start} />
          <figcaption className="text-center text-caption text-muted">{s("people_caption")}</figcaption>
        </figure>
      )}
      <p>{s("big")}</p>
    </>
  );
}
