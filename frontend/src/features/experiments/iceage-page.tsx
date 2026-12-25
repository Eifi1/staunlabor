import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IceageRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/iceage";
import { ExhibitFrame } from "./exhibit-frame";
import { IceageComputed, IceageModel, IceageTrick } from "./iceage-sections";
import { PathScene, TimeChart } from "./iceage-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIRST_KA,
  LAST_KA,
  MOVES,
  START_LAT_DEG,
  figures,
  type IceageFigures,
  type Moves,
  type Setup,
} from "./simulate/iceage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many thousand years pass a second. */
const KA_A_SECOND = 12;
/** The buttons' two moments: the last ice age at its height, and the warm age before it. */
const COLD_KA = -22;
const WARM_KA = -126;
/** The preview runs from the warm age to 1950, again and again. */
const PREVIEW_FROM_KA = -130;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The beat of the ice ages (`experiments.iceage`): the earth's path, its tilt and
 * the season of its nearest point over nine hundred thousand years, the
 * midsummer light they give, and the ice's record from the sea floor beside it,
 * from the browser port (`simulate/iceage.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function IceagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.iceage as IceageRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="iceage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.iceage.at.ice")}</p>
          <p>{t("experiments.iceage.at.page")}</p>
        </>
      }
      whatHappens={<IceageModel />}
      computed={<IceageComputed />}
      sweetSpot={<IceageTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IceagePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** From the last warm age through the last ice age to 1950, again and again, for the overview. */
export function IceagePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.iceage as IceageRequest | undefined;
  return start ? (
    <IceagePlay start={{ ...start, at_ka: PREVIEW_FROM_KA }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: when it is, how much light midsummer has, and what the mud says of the ice. */
function useStatus(setup: Setup, shown: IceageFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.iceage.play.${key}`, values);
  // Whole thousands, as the slider's; under half a thousand from 1950 it is 1950.
  const ka = Math.round(setup.at_ka);
  const years = formatNumber(Math.abs(ka) * 1000, 0, locale);
  const when = ka === 0 ? p("when.now") : p(ka < 0 ? "when.past" : "when.ahead", { years });
  const pct = Math.abs(shown.over_today_pct);
  const key = pct < 0.05 ? "same" : shown.over_today_pct > 0 ? "more" : "less";
  const light = p(`status.${ka === 0 || key !== "same" ? key : "more"}`, {
    when,
    light: formatNumber(shown.light_w_m2, 0, locale),
    lat: formatNumber(setup.lat_deg, 0, locale),
    pct: formatNumber(pct, 1, locale),
  });
  const alone = setup.moves === "all" ? [] : [p("alone")];
  return [light, ...alone, p(`ice.${shown.ice_word}`)].join(" ");
}

function IceageControls({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iceage.play.${key}`);
  return (
    <>
      <SliderField
        label={p("time")}
        unit=""
        value={now.at_ka}
        min={FIRST_KA}
        max={LAST_KA}
        step={1}
        digits={0}
        marks={[WARM_KA, COLD_KA, 0]}
        hint={p("time_hint")}
        onChange={(v) => onChange({ ...now, at_ka: clamp(Math.round(v), FIRST_KA, LAST_KA) })}
      />
      <ToggleGroup
        label={p("moves")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={now.moves}
        onChange={(v: string) => onChange({ ...now, moves: v as Moves })}
        options={MOVES.map((moves) => ({ value: moves, label: p(`options.${moves}`) }))}
      />
      <SliderField
        label={p("lat")}
        unit="°"
        value={now.lat_deg}
        min={0}
        max={90}
        step={1}
        digits={0}
        marks={[START_LAT_DEG]}
        hint={p("lat_hint")}
        onChange={(v) => onChange({ ...now, lat_deg: clamp(Math.round(v), 0, 90) })}
      />
    </>
  );
}

function IceageTiles({ shown }: { shown: IceageFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iceage.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "light", label: p("tile_light"), value: shown.light_w_m2, digits: 0, unit: "W/m²" },
        { key: "over", label: p("tile_over"), value: shown.over_today_pct, digits: 1, unit: "%" },
        { key: "tilt", label: p("tile_tilt"), value: shown.path.tilt_deg, digits: 1, unit: "°" },
        { key: "shape", label: p("tile_shape"), value: shown.path.eccentricity, digits: 3 },
        { key: "june", label: p("tile_june"), value: shown.june_gm, digits: 1, unit: p("million_km") },
        {
          key: "mud",
          label: p("tile_mud"),
          value: shown.mud,
          digits: 2,
          unit: "‰",
          note: shown.mud === null ? p("mud_none") : undefined,
        },
      ]}
    />
  );
}

function IceagePlay({ start, preview = false, paused = false }: { start: IceageRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [now, setNow] = useState<Setup>(() => ({ at_ka: start.at_ka, lat_deg: start.lat_deg, moves: start.moves }));
  const shown = useMemo(() => figures(now), [now]);
  const status = useStatus(now, shown);
  const last = preview ? 0 : LAST_KA;

  useFrameLoop(running, (dt) => {
    const at_ka = now.at_ka + KA_A_SECOND * dt;
    if (at_ka < last) setNow({ ...now, at_ka });
    else if (preview) setNow({ ...now, at_ka: PREVIEW_FROM_KA });
    else {
      setNow({ ...now, at_ka: last });
      setRunning(false);
    }
  });

  /** Another time: the clock stands. */
  const goTo = (next: Setup) => {
    setRunning(false);
    setNow(next);
  };
  /** Another latitude or movement: the clock goes on as it was, only the time's slider stops it. */
  const change = (next: Setup) => (next.at_ka === now.at_ka ? setNow(next) : goTo(next));

  // A check case's "Set it up": its time, latitude and movement.
  useCheckSetting("iceage", (setting) => {
    if (preview) return false;
    goTo({
      at_ka: settingNumber(setting, "at_ka", now.at_ka),
      lat_deg: settingNumber(setting, "lat_deg", now.lat_deg),
      moves: MOVES.find((moves) => moves === setting.moves) ?? now.moves,
    });
    return true;
  });

  const scene = <PathScene setup={now} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.iceage.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setNow({ ...now, at_ka: start.at_ka })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => goTo({ ...now, at_ka: COLD_KA })}>
            {p("cold")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => goTo({ ...now, at_ka: WARM_KA })}>
            {p("warm")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <TimeChart setup={now} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <IceageControls now={now} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <IceageTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
