import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { SiloRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/silo";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SiloComputed, SiloModel, SiloTrick } from "./silo-sections";
import { FillChart, SiloView } from "./silo-views";
import {
  figures,
  LEAST_DIAMETER_M,
  LEAST_SIDE,
  MOST_DIAMETER_M,
  MOST_FRICTION,
  MOST_HEIGHT_M,
  MOST_SIDE,
  type Silo,
  type SiloFigures,
} from "./simulate/silo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long both silos take to fill, and how long the preview then shows them full, s. */
const FILL_S = 6;
const HOLD_S = 3;
/** Janssen's cell of run 4: 40 cm wide, its 384 kg of wheat 3 m high; the wall is the page's. */
const CELL: Silo = { diameter_m: 0.4, height_m: 3, friction: 0.3, side: 0.67 };

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The silo a check case asks for, over the reader's. */
function siloFrom(current: Silo, setting: CheckSetting): Silo {
  const n = (key: keyof Silo) => settingNumber(setting, key, current[key]);
  return { diameter_m: n("diameter_m"), height_m: n("height_m"), friction: n("friction"), side: n("side") };
}

/** The silo `at` seconds after the filling began; null is the full one. */
const filledAt = (silo: Silo, at: number | null): Silo =>
  at === null ? silo : { ...silo, height_m: silo.height_m * clamp(at / FILL_S, 0, 1) };

/**
 * More grain, but no more pressure below (`experiments.silo`): a silo of wheat beside one of
 * water, from the browser port (`simulate/silo.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function SiloPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.silo as SiloRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="silo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.silo.at.silos")}</p>
          <p>{t("experiments.silo.at.play")}</p>
        </>
      }
      whatHappens={<SiloModel />}
      computed={<SiloComputed />}
      sweetSpot={start ? <SiloTrick silo={start} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SiloPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two silos full, then filling, again and again, for the overview. */
export function SiloPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const silo = defaults.data?.silo as SiloRequest | undefined;
  if (!silo) return <PreviewPending />;
  const into = (clock % (HOLD_S + FILL_S)) - HOLD_S;
  const now = filledAt(silo, into < 0 ? null : into);
  return <SiloView silo={now} shown={figures(now)} full={silo.height_m} />;
}

/** What the reader is told: who carries the wheat, and how much harder water would press. */
function statusOf(p: Say, silo: Silo, shown: SiloFigures, locale: string): string {
  if (silo.height_m === 0) return p("status.empty");
  const grain = formatSig(shown.grain_t, locale, 3);
  if (silo.friction === 0) return p("status.smooth", { grain });
  return p("status.holds", {
    grain,
    floor: formatSig(shown.floor_t, locale, 3),
    share: formatNumber(100 * shown.floor_share, 0, locale),
    times: formatNumber(shown.water_pa / shown.side_pa, 1, locale),
  });
}

/** The height of the filling, the silo's width, and how the wheat holds on to the wall. */
function SiloSliders({ silo, onSilo }: { silo: Silo; onSilo: (next: Silo) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.silo.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={silo.height_m}
        min={0}
        max={MOST_HEIGHT_M}
        step={0.1}
        digits={1}
        marks={[25]}
        hint={p("height_hint")}
        onChange={(v) => onSilo({ ...silo, height_m: clamp(v, 0, MOST_HEIGHT_M) })}
      />
      <SliderField
        label={p("diameter")}
        unit="m"
        value={silo.diameter_m}
        min={LEAST_DIAMETER_M}
        max={MOST_DIAMETER_M}
        step={0.1}
        digits={1}
        marks={[4]}
        hint={p("diameter_hint")}
        onChange={(v) => onSilo({ ...silo, diameter_m: clamp(v, LEAST_DIAMETER_M, MOST_DIAMETER_M) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={silo.friction}
        min={0}
        max={MOST_FRICTION}
        step={0.01}
        digits={2}
        marks={[0.3]}
        hint={p("friction_hint")}
        onChange={(v) => onSilo({ ...silo, friction: clamp(v, 0, MOST_FRICTION) })}
      />
      <SliderField
        label={p("side")}
        unit=""
        value={silo.side}
        min={LEAST_SIDE}
        max={MOST_SIDE}
        step={0.01}
        digits={2}
        marks={[0.67]}
        hint={p("side_hint")}
        onChange={(v) => onSilo({ ...silo, side: clamp(v, LEAST_SIDE, MOST_SIDE) })}
      />
    </>
  );
}

function SiloTiles({ shown }: { shown: SiloFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.silo.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share_tile"), value: 100 * shown.floor_share, digits: 0, unit: "%" },
        {
          key: "ninety",
          label: p("ninety_tile"),
          value: shown.ninety_m,
          digits: 1,
          unit: "m",
          note: shown.ninety_m === null ? p("never") : undefined,
        },
        { key: "rim", label: p("rim_tile"), value: shown.rim_n_m / 1000, digits: 1, unit: "kN/m" },
        { key: "burst", label: p("burst_tile"), value: shown.burst_mm, digits: 2, unit: "mm" },
        { key: "buckle", label: p("buckle_tile"), value: shown.buckle_mm, digits: 2, unit: "mm" },
        { key: "water", label: p("water_tile"), value: shown.water_burst_mm, digits: 2, unit: "mm" },
      ]}
    />
  );
}

function SiloPlay({ start }: { start: Silo }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [silo, setSilo] = useState(start);
  /** Seconds since the filling began; null once both silos are full, which is how the page opens. */
  const [at, setAt] = useState<number | null>(null);
  const filling = at !== null && at < FILL_S;
  const now = filledAt(silo, filling ? at : null);
  const shown = figures(now);

  useFrameLoop(filling, (dt) => setAt((s) => (s === null ? null : s + dt)));

  /** Another silo: full at once, no filling left running for the one before. */
  const change = (next: Silo) => {
    setAt(null);
    setSilo(next);
  };

  // A check case's "Set it up": its whole silo.
  useCheckSetting("silo", (setting) => {
    change(siloFrom(silo, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.silo.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" disabled={silo.height_m === 0} onClick={() => setAt(filling ? null : 0)}>
          {p(filling ? "skip" : "fill")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => change({ ...silo, friction: 0 })}>
              {p("smooth")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change(CELL)}>
              {p("cell")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change(start)}>
              {p("large")}
            </Button>
          </div>
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {filling ? p("status.filling") : statusOf(p, silo, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SiloView silo={now} shown={shown} full={silo.height_m} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FillChart silo={silo} shown={figures(silo)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.silo.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SiloSliders silo={silo} onSilo={change} />
          <SiloTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
