import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SoapboatRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/soapboat";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DISH_CM,
  DRAFT_MM,
  DROP_MN_M,
  END_S,
  figures,
  LENGTH_CM,
  moment,
  track,
  WIDTH_CM,
  type Fuel,
  type Moment,
  type Setup,
  type SoapboatFigures,
} from "./simulate/soapboat";
import { SoapboatComputed, SoapboatModel, SoapboatTrick } from "./soapboat-sections";
import { DishView, PullView, pullDigits, SpeedChart } from "./soapboat-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.soapboat.play.status",
  widest: {
    going: { at: "00.0", speed: "00.0" },
  },
};

const FUELS: readonly Fuel[] = ["soap", "camphor"];
/** By how much each fuel lowers the tension when it is chosen, mN/m: soap by half, camphor as Suematsu and others measured. */
const USUAL_DROP: Readonly<Record<Fuel, number>> = { soap: 36, camphor: 1.1 };
/** The preview runs from just after the start until the dish is full, and again. */
const PREVIEW_S = { from: 1.5, to: 12 } as const;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The boat a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "fuel">) => settingNumber(setting, key, current[key]);
  return {
    fuel: FUELS.find((fuel) => fuel === setting.fuel) ?? current.fuel,
    drop_mn_m: n("drop_mn_m"),
    length_cm: n("length_cm"),
    width_cm: n("width_cm"),
    draft_mm: n("draft_mm"),
    dish_cm: n("dish_cm"),
  };
}

/**
 * The boat driven by soap (`experiments.soapboat`): a flat boat in a round dish, soap or camphor at its stern, from the browser
 * port (`simulate/soapboat.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SoapboatPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soapboat as SoapboatRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="soapboat"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.soapboat.at.dish")}</p>
          <p>{t("experiments.soapboat.at.you")}</p>
        </>
      }
      whatHappens={<SoapboatModel />}
      computed={<SoapboatComputed />}
      sweetSpot={<SoapboatTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SoapboatPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The soap run, again and again, for the overview. */
export function SoapboatPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soapboat as SoapboatRequest | undefined;
  return start ? <SoapboatPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: at rest, under way, coasting in a full dish or as good as still. */
function useStatus(setup: Setup, shown: SoapboatFigures, now: Moment, at: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.soapboat.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (setup.drop_mn_m === 0) return s("still");
  const digits = pullDigits(shown.push_mn);
  const pulls = { front: n(now.front_mn, digits), back: n(now.back_mn, digits) };
  if (at === 0) return s("ready", pulls);
  const speed = n(now.speed_cm_s, 1);
  if (shown.full_s !== null && at >= shown.full_s) {
    const full = n(shown.full_s, 1);
    return now.speed_cm_s < 0.05 ? s("stopped", { full }) : s("coasting", { full, speed });
  }
  return s("going", { at: n(at, 1), speed, ...pulls });
}

function SoapboatSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soapboat.play.${key}`);
  return (
    <>
      <SliderField
        label={p("drop")}
        unit="mN/m"
        value={setup.drop_mn_m}
        min={DROP_MN_M[0]}
        max={DROP_MN_M[1]}
        step={0.1}
        digits={1}
        hint={p("drop_hint")}
        onChange={(v) => onSetup({ ...setup, drop_mn_m: clamp(v, DROP_MN_M) })}
      />
      <SliderField
        label={p("width")}
        unit="cm"
        value={setup.width_cm}
        min={WIDTH_CM[0]}
        max={WIDTH_CM[1]}
        step={0.01}
        digits={2}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ ...setup, width_cm: clamp(v, WIDTH_CM) })}
      />
      <SliderField
        label={p("length")}
        unit="cm"
        value={setup.length_cm}
        min={LENGTH_CM[0]}
        max={LENGTH_CM[1]}
        step={0.1}
        digits={1}
        hint={p("length_hint")}
        onChange={(v) => onSetup({ ...setup, length_cm: clamp(v, LENGTH_CM) })}
      />
      <SliderField
        label={p("draft")}
        unit="mm"
        value={setup.draft_mm}
        min={DRAFT_MM[0]}
        max={DRAFT_MM[1]}
        step={0.01}
        digits={2}
        hint={p("draft_hint")}
        onChange={(v) => onSetup({ ...setup, draft_mm: clamp(v, DRAFT_MM) })}
      />
      <SliderField
        label={p("dish")}
        unit="cm"
        value={setup.dish_cm}
        min={DISH_CM[0]}
        max={DISH_CM[1]}
        step={1}
        digits={0}
        hint={p("dish_hint")}
        onChange={(v) => onSetup({ ...setup, dish_cm: clamp(v, DISH_CM) })}
      />
    </>
  );
}

function SoapboatTiles({ shown }: { shown: SoapboatFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soapboat.play.${key}`);
  const small = pullDigits(shown.push_mn);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "push", label: p("push_tile"), value: shown.push_mn, digits: small, unit: "mN", note: p("push_note") },
        {
          key: "steady",
          label: p("steady_tile"),
          value: shown.steady_cm_s,
          digits: 1,
          unit: "cm/s",
          note: p("steady_note"),
        },
        { key: "skin", label: p("skin_tile"), value: shown.skin_mn, digits: small, unit: "mN", note: p("drag_note") },
        { key: "bow", label: p("bow_tile"), value: shown.bow_mn, digits: small, unit: "mN", note: p("drag_note") },
        { key: "boat", label: p("boat_tile"), value: shown.boat_g, digits: 2, unit: "g", note: p("boat_note") },
        { key: "start", label: p("start_tile"), value: shown.start_m_s2, digits: 2, unit: "m/s²" },
        {
          key: "full",
          label: p("full_tile"),
          value: shown.full_s,
          digits: 1,
          unit: "s",
          note: shown.full_s === null ? p("full_note") : undefined,
        },
        {
          key: "last",
          label: p("last_tile"),
          value: shown.last_cm_s,
          digits: 1,
          unit: "cm/s",
          // A full dish stops the boat whatever is left at the stern; only camphor runs until its supply is gone.
          note: p(shown.full_s === null ? "last_note" : "last_note_soap"),
        },
        { key: "way", label: p("way_tile"), value: shown.way_m, digits: 2, unit: "m" },
      ]}
    />
  );
}

function SoapboatPlay({ start, preview = false, paused = false }: { start: SoapboatRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [at, setAt] = useState<number>(preview ? PREVIEW_S.from : 0);
  const run = useMemo(() => track(setup), [setup]);
  const shown = useMemo(() => figures(setup, run), [setup, run]);
  const now = moment(setup, run, at);
  const status = useStatus(setup, shown, now, at);
  const done = at >= END_S;

  useFrameLoop(running, (dt) => {
    const next = at + dt;
    if (preview) setAt(next < PREVIEW_S.to ? next : PREVIEW_S.from);
    else if (next < END_S) setAt(next);
    else {
      setAt(END_S);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && done) setAt(0);
    setRunning(on);
  };
  /** Another boat: it lies at rest in clean water again. */
  const change = (next: Setup) => {
    setRunning(false);
    setAt(0);
    setSetup(next);
  };

  useCheckSetting("soapboat", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <DishView setup={setup} now={now} at={at} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.soapboat.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={at > 0 && !done} onRunningChange={go} />
          <RestartButton onClick={() => setAt(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.fuel")}
            labelPlacement="above"
            size="sm"
            value={setup.fuel}
            onChange={(fuel: Fuel) => change({ ...setup, fuel, drop_mn_m: USUAL_DROP[fuel] })}
            options={FUELS.map((fuel) => ({ value: fuel, label: p(`play.fuels.${fuel}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PullView now={now} width_cm={setup.width_cm} push_mn={shown.push_mn} />
            <figcaption className="text-center text-caption text-muted">{p("pull.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart run={run} shown={shown} at={at} speed={now.speed_cm_s} />
            <figcaption className="text-center text-caption text-muted">{p("speed.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A reader who types a moment is not overtaken by the clock. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.at")}
              unit="s"
              value={at}
              min={0}
              max={END_S}
              step={0.1}
              digits={1}
              hint={p("play.at_hint")}
              onChange={(v) => {
                setRunning(false);
                // The track's last step counts as the end, however the browser rounds it.
                setAt(v > END_S - 0.05 ? END_S : Math.max(0, v));
              }}
            />
          </div>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <SoapboatSliders setup={setup} onSetup={change} />
          <SoapboatTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
