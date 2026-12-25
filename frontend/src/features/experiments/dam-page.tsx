import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DamComputed, DamModel, DamTrick } from "./dam-sections";
import { DamView, NeedChart, tonnes } from "./dam-views";
import { CHECKS } from "./checks/dam";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_BASE_M,
  LEAST_FRICTION,
  LEAST_HEIGHT_M,
  LEAST_LAKE_M,
  MOST_BASE_M,
  MOST_CREST_M,
  MOST_FRICTION,
  MOST_HEIGHT_M,
  MOST_LAKE_M,
  type Dam,
  type DamFigures,
} from "./simulate/dam";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the lake takes to fill to its depth, and a wall to give way, s. */
const FILL_S = 5;
const FALL_S = 1.2;
/** The preview holds the full lake so long before it fills again, s. */
const HOLD_S = 3;
/** Grande Dixence in the Valais: the operator's figures, Wikipedia's deepest water; half the pressure left under it
 *  and the friction are assumed. */
const DIXENCE: Dam = {
  height_m: 285,
  depth_m: 284,
  base_m: 200,
  crest_m: 15,
  uplift: 0.5,
  friction: 0.7,
  lake_m: 5300,
};

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The wall a check case asks for, over the reader's. */
function damFrom(current: Dam, setting: CheckSetting): Dam {
  const n = (key: keyof Dam) => settingNumber(setting, key, current[key]);
  return {
    height_m: n("height_m"),
    depth_m: n("depth_m"),
    base_m: n("base_m"),
    crest_m: n("crest_m"),
    uplift: n("uplift"),
    friction: n("friction"),
    lake_m: n("lake_m"),
  };
}

/** The film `at` seconds after the lake began to fill: how deep the water stands, and how far the wall has given
 *  way, 0 to 1. `at` null is the end. */
function filmAt(dam: Dam, shown: DamFigures, at: number | null) {
  const gives = shown.state === "slides" || shown.state === "tips";
  const stop = gives ? (shown.gives_way_m ?? dam.depth_m) : dam.depth_m;
  if (at === null) return { depth: stop, fallen: gives ? 1 : 0, ended: true };
  const full = dam.depth_m > 0 ? (FILL_S * stop) / dam.depth_m : 0;
  return {
    depth: at < full ? (stop * at) / full : stop,
    fallen: gives ? clamp((at - full) / FALL_S, 0, 1) : 0,
    ended: at >= full + (gives ? FALL_S : 0),
  };
}

/** The scene at one moment of the film. */
function DamScene({ dam, shown, at }: { dam: Dam; shown: DamFigures; at: number | null }) {
  const { depth, fallen } = filmAt(dam, shown, at);
  const now = { ...dam, depth_m: depth };
  return <DamView dam={now} shown={figures(now)} way={shown.state === "tips" ? "tips" : "slides"} fallen={fallen} />;
}

/**
 * The wall that feels only the depth (`experiments.dam`): a lake against a gravity dam the
 * reader shapes, from the browser port (`simulate/dam.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dam as DamRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="dam"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dam.at.wall")}</p>
          <p>{t("experiments.dam.at.play")}</p>
        </>
      }
      whatHappens={<DamModel />}
      computed={<DamComputed />}
      sweetSpot={start ? <DamTrick push_n={figures(start).push_n} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DamPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The full lake, then the lake filling, again and again, for the overview. */
export function DamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const dam = defaults.data?.dam as DamRequest | undefined;
  if (!dam) return <PreviewPending />;
  const into = (clock % (HOLD_S + FILL_S)) - HOLD_S;
  return <DamScene dam={dam} shown={figures(dam)} at={into < 0 ? null : into} />;
}

/** What the reader is told: whether the wall holds, how it gives way, and the foot it would need. */
function statusOf(p: Say, dam: Dam, shown: DamFigures, locale: string): string {
  if (dam.depth_m === 0) return p("status.empty");
  return p(`status.${shown.state}`, {
    push: formatNumber(tonnes(shown.push_n), 0, locale),
    needed: formatNumber(shown.needed_m, 1, locale),
    depth: formatNumber(shown.gives_way_m ?? dam.depth_m, 0, locale),
  });
}

/** The lake's three sliders: how long, how deep, and what of its pressure is left under the wall. */
function LakeSliders({ dam, onDam }: { dam: Dam; onDam: (next: Dam) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dam.play.${key}`);
  return (
    <>
      <SliderField
        label={p("lake")}
        unit="m"
        value={dam.lake_m}
        min={LEAST_LAKE_M}
        max={MOST_LAKE_M}
        step={1}
        digits={0}
        log
        hint={p("lake_hint")}
        onChange={(v) => onDam({ ...dam, lake_m: Math.round(clamp(v, LEAST_LAKE_M, MOST_LAKE_M)) })}
      />
      <SliderField
        label={p("depth")}
        unit="m"
        value={dam.depth_m}
        min={0}
        max={dam.height_m}
        step={1}
        digits={0}
        hint={p("depth_hint")}
        onChange={(v) => onDam({ ...dam, depth_m: Math.round(clamp(v, 0, dam.height_m)) })}
      />
      <SliderField
        label={p("uplift")}
        unit="%"
        value={100 * dam.uplift}
        min={0}
        max={100}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("uplift_hint")}
        onChange={(v) => onDam({ ...dam, uplift: Math.round(clamp(v, 0, 100)) / 100 })}
      />
    </>
  );
}

/** The wall's four sliders. Its crest never grows wider than its foot, nor the lake higher than its crest. */
function WallSliders({ dam, onDam }: { dam: Dam; onDam: (next: Dam) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dam.play.${key}`);
  const height = (v: number) => {
    const height_m = Math.round(clamp(v, LEAST_HEIGHT_M, MOST_HEIGHT_M));
    const full = dam.depth_m === dam.height_m;
    onDam({ ...dam, height_m, depth_m: full ? height_m : Math.min(dam.depth_m, height_m) });
  };
  const base = (v: number) => {
    const base_m = Math.round(clamp(v, LEAST_BASE_M, MOST_BASE_M));
    onDam({ ...dam, base_m, crest_m: Math.min(dam.crest_m, base_m) });
  };
  const crest = (v: number) => {
    const crest_m = Math.round(clamp(v, 0, MOST_CREST_M));
    onDam({ ...dam, crest_m, base_m: Math.max(dam.base_m, crest_m) });
  };
  return (
    <>
      <SliderField
        label={p("base")}
        unit="m"
        value={dam.base_m}
        min={LEAST_BASE_M}
        max={MOST_BASE_M}
        step={1}
        digits={0}
        hint={p("base_hint")}
        onChange={base}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={dam.height_m}
        min={LEAST_HEIGHT_M}
        max={MOST_HEIGHT_M}
        step={1}
        digits={0}
        hint={p("height_hint")}
        onChange={height}
      />
      <SliderField
        label={p("crest")}
        unit="m"
        value={dam.crest_m}
        min={0}
        max={MOST_CREST_M}
        step={1}
        digits={0}
        hint={p("crest_hint")}
        onChange={crest}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={dam.friction}
        min={LEAST_FRICTION}
        max={MOST_FRICTION}
        step={0.01}
        digits={2}
        marks={[0.7]}
        hint={p("friction_hint")}
        onChange={(v) => onDam({ ...dam, friction: clamp(v, LEAST_FRICTION, MOST_FRICTION) })}
      />
    </>
  );
}

function DamTiles({ dam, shown }: { dam: Dam; shown: DamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.dam.play.${key}`, o);
  return (
    <Figures
      title={p("tiles", { depth: formatNumber(dam.depth_m, 0, locale) })}
      tiles={[
        { key: "needed", label: p("needed_tile"), value: shown.needed_m, digits: 1, unit: "m" },
        {
          key: "gives",
          label: p("gives_tile"),
          value: shown.gives_way_m,
          digits: 0,
          unit: "m",
          note: shown.gives_way_m === null ? p("never") : undefined,
        },
        { key: "push", label: p("push_tile"), value: shown.push_n / 1e6, digits: 1, unit: "MN" },
        { key: "under", label: p("under_tile"), value: shown.uplift_n / 1e6, digits: 1, unit: "MN" },
        { key: "bottom", label: p("bottom_tile"), value: shown.bottom_kpa, digits: 0, unit: "kPa" },
        { key: "grip", label: p("grip_tile"), value: shown.grip, digits: 2 },
        { key: "water", label: p("water_tile"), value: shown.lake_t, digits: 0, unit: "t" },
      ]}
    />
  );
}

function DamPlay({ start }: { start: Dam }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [dam, setDam] = useState(start);
  /** Seconds since the lake began to fill; null once it is full or the wall is down, which is how the page opens. */
  const [at, setAt] = useState<number | null>(null);
  const shown = figures(dam);
  const filling = at !== null && !filmAt(dam, shown, at).ended;

  useFrameLoop(filling, (dt) => setAt((s) => (s === null ? null : s + dt)));

  /** Another wall or lake: how it ends at once, no film left running for the one before. */
  const change = (next: Dam) => {
    setAt(null);
    setDam(next);
  };

  // A check case's "Set it up": its whole wall and lake.
  useCheckSetting("dam", (setting) => {
    change(damFrom(dam, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.dam.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" disabled={dam.depth_m === 0} onClick={() => setAt(filling ? null : 0)}>
          {p(filling ? "skip" : "fill")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => change({ ...dam, base_m: clamp(Math.ceil(shown.needed_m), LEAST_BASE_M, MOST_BASE_M) })}
            >
              {p("enough")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change(DIXENCE)}>
              {p("dixence")}
            </Button>
          </div>
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {filling ? p("status.filling") : statusOf(p, dam, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <DamScene dam={dam} shown={shown} at={filling ? at : null} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <NeedChart dam={dam} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dam.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LakeSliders dam={dam} onDam={change} />
          <WallSliders dam={dam} onDam={change} />
          <DamTiles dam={dam} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
