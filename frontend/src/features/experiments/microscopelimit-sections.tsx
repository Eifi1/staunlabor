/**
 * The text below the play of the page `microscopelimit`: `MicroscopelimitModel`, `MicroscopelimitComputed`, `MicroscopelimitTrick`.
 * The page holds the state and the play, `microscopelimit-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { EnlargedView } from "./microscopelimit-views";
import { figures, type Setup } from "./simulate/microscopelimit";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.microscopelimit.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["electronmicroscope", "to_electrons"],
    ["telescope", "to_telescope"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** The lens's opening and what the cover glass lets out to it. */
function LensEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const aperture = { tex: String.raw`\mathrm{NA}`, meaning: s("NA") };
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{NA} = n\,\sin\alpha`}
        reads={m("aperture")}
        symbols={[aperture, { tex: "n", meaning: s("n") }, { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" }]}
      />
      <p>{m("aperture_numbers")}</p>
      <Equation
        tex={String.raw`\sin\theta = \frac{\mathrm{NA}}{n_G}`}
        reads={m("glass")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          aperture,
          { tex: "n_G", meaning: s("nG") },
        ]}
      />
      <p>{m("glass_numbers")}</p>
    </>
  );
}

export function MicroscopelimitModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const aperture = { tex: String.raw`\mathrm{NA}`, meaning: s("NA") };
  const wave = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" };
  return (
    <>
      <p>{m("intro")}</p>
      <LensEquations />
      <Equation
        tex={String.raw`\begin{gathered} I(r) = \left(\frac{2\,J_1(v)}{v}\right)^{2} \\[4pt] v = \frac{2\pi\,\mathrm{NA}\,r}{\lambda} \end{gathered}`}
        reads={m("spot")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "r", meaning: s("r"), unit: "nm" },
          { tex: "J_1", meaning: s("J1") },
          { tex: "v", meaning: s("v") },
          aperture,
          wave,
        ]}
      />
      <p>{m("spot_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} d_S &= 0.47\,\frac{\lambda}{\mathrm{NA}} \\[4pt] d_A &= \frac{\lambda}{2\,\mathrm{NA}} \\[4pt] d_R &= 0.61\,\frac{\lambda}{\mathrm{NA}} \end{aligned}`}
        reads={m("limits")}
        symbols={[
          { tex: "d_S", meaning: s("dS"), unit: "nm" },
          { tex: "d_A", meaning: s("dA"), unit: "nm" },
          { tex: "d_R", meaning: s("dR"), unit: "nm" },
          wave,
          aperture,
        ]}
      />
      <p>{m("limits_numbers")}</p>
      <Equation
        tex={String.raw`w = \frac{2\,\mathrm{NA}\,d}{\lambda}`}
        reads={m("waves")}
        symbols={[{ tex: "w", meaning: s("w") }, { tex: "d", meaning: s("d"), unit: "nm" }, aperture, wave]}
      />
      <p>{m("waves_numbers")}</p>
      <Neighbours />
    </>
  );
}

export function MicroscopelimitComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("how")}</p>
      <Equation
        tex={String.raw`B(x) = I\!\left(x - \tfrac{d}{2}\right) + I\!\left(x + \tfrac{d}{2}\right)`}
        reads={c("sum")}
        symbols={[
          { tex: "B", meaning: s("B") },
          { tex: "x", meaning: s("x"), unit: "nm" },
          { tex: "I", meaning: s("I") },
          { tex: "d", meaning: s("d"), unit: "nm" },
        ]}
      />
      <p>{c("search")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function Enlarged({ start }: { start: Setup }) {
  const shown = useMemo(() => figures(start), [start]);
  return <EnlargedView setup={start} shown={shown} />;
}

export function MicroscopelimitTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("magnify")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <Enlarged start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("why")}</p>
      <p>{w("helps")}</p>
      <p>{w("virus")}</p>
      <p>{w("beyond")}</p>
    </>
  );
}
