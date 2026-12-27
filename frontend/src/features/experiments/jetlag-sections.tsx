/**
 * The text below the jet lag's play: `JetlagModel`, `JetlagComputed`, `JetlagTrick`.
 *
 * Apart from `jetlag-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `jetlag-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CatchingView, ZonesView } from "./jetlag-views";
import type { Clock } from "./simulate/jetlag";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.jetlag.${part}.${key}`);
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

export function JetlagModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const drift = { tex: String.raw`\delta`, meaning: s("delta"), unit: "h/d" };
  const pull = { tex: "P", meaning: s("P"), unit: "h/d" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\delta = 24\,\Bigl(1 - \frac{24}{\tau}\Bigr)`}
        reads={m("drift")}
        symbols={[drift, { tex: String.raw`\tau`, meaning: s("tau"), unit: "h" }]}
      />
      <p>{m("light")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}x}{\mathrm{d}t} = \delta - P\,\sin\frac{2\pi x}{24}`}
        reads={m("rate")}
        symbols={[{ tex: "x", meaning: s("x"), unit: "h" }, { tex: "t", meaning: s("t"), unit: "d" }, drift, pull]}
      />
      <p>{m("speeds")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x^* = \frac{24}{2\pi}\,\arcsin\frac{\delta}{P} \\ U = 12 - 2\,|x^*| \end{gathered}`}
        reads={m("turn")}
        symbols={[
          { tex: "x^*", meaning: s("xstar"), unit: "h" },
          { tex: "U", meaning: s("U"), unit: "h" },
          drift,
          pull,
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("asymmetry")}</p>
      <Linked text={m("sleep_link")} exhibit="sleep" />
      <Linked text={m("firefly_link")} exhibit="firefly" />
    </>
  );
}

export function JetlagComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} w = \frac{\sin\frac{\theta - \theta^*}{2}}{\cos\frac{\theta + \theta^*}{2}} \\ w(t) = w(0)\,e^{-t/T} \\ T = \frac{24}{2\pi P\cos\theta^*} \end{gathered}`}
        reads={c("closed")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\theta^*`, meaning: s("thetastar"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: "P", meaning: s("P"), unit: "h/d" },
        ]}
      />
      <p>{c("near")}</p>
      <p>{c("crowd")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function JetlagTrick({ clock }: { clock: Clock | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {clock && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CatchingView clock={clock} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.jetlag.catching.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("nine")}</p>
      {clock && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ZonesView clock={clock} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.jetlag.zones.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("even")}</p>
    </>
  );
}
