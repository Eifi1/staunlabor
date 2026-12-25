import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { XraytubeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/xraytube";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  channels,
  figures,
  FILTERS_MM,
  LIMBS_CM,
  METAL_NAMES,
  VOLTAGES_KV,
  type MetalName,
  type Setup,
  type XraytubeFigures,
} from "./simulate/xraytube";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { XraytubeComputed, XraytubeModel, XraytubeTrick } from "./xraytube-sections";
import { SpectrumChart, TubeView } from "./xraytube-views";

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.xraytube.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: "voltage_kv" | "filter_mm" | "limb_cm") => settingNumber(setting, key, was[key]);
  return {
    metal: METAL_NAMES.find((name) => name === setting.metal) ?? was.metal,
    voltage_kv: n("voltage_kv"),
    filter_mm: n("filter_mm"),
    limb_cm: n("limb_cm"),
  };
}

/**
 * Where X-rays come from (`experiments.xraytube`): electrons run into metal, brake and knock, and a hundredth or so of
 * their energy comes out as rays, from the browser port (`simulate/xraytube.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function XraytubePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.xraytube as XraytubeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="xraytube"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.xraytube.at.tube")}</p>
          <p>{t("experiments.xraytube.at.picture")}</p>
          <p>{t("experiments.xraytube.at.you")}</p>
        </>
      }
      whatHappens={<XraytubeModel />}
      computed={<XraytubeComputed />}
      sweetSpot={<XraytubeTrick />}
    >
      {start ? <XraytubePlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The tube at work, for the overview. */
export function XraytubePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.xraytube as XraytubeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  const shown = useMemo(() => figures(start), [start]);
  return <TubeView setup={start} shown={shown} seconds={seconds} />;
}

/** Whether the electrons are fast enough for the metal's lines, and how sure their strength is. */
function useStatus(setup: Setup, shown: XraytubeFigures): string {
  const { p, n } = useWords();
  const values = {
    end: n(setup.voltage_kv, 0),
    metal: p(`metals.${setup.metal}`),
    edge: n(shown.edge_kev, 1),
    line: n(shown.line_kev, 1),
  };
  if (setup.voltage_kv <= shown.edge_kev) return p("status.none", values);
  if (shown.line_rays < 1) return p("status.barely", values);
  return p(shown.rough ? "status.rough" : "status.lines", values);
}

/** The voltage, the aluminium and the limb. */
function XraytubeSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("voltage")}
        unit="kV"
        value={setup.voltage_kv}
        min={VOLTAGES_KV[0]}
        max={VOLTAGES_KV[1]}
        step={1}
        digits={0}
        marks={[50, 100]}
        hint={p("voltage_hint")}
        onChange={(v) => onChange({ voltage_kv: clamp(v, VOLTAGES_KV) })}
      />
      <SliderField
        label={p("filter")}
        unit="mm"
        value={setup.filter_mm}
        min={FILTERS_MM[0]}
        max={FILTERS_MM[1]}
        step={0.1}
        digits={1}
        marks={[2.5]}
        hint={p("filter_hint")}
        onChange={(v) => onChange({ filter_mm: clamp(v, FILTERS_MM) })}
      />
      <SliderField
        label={p("limb")}
        unit="cm"
        value={setup.limb_cm}
        min={LIMBS_CM[0]}
        max={LIMBS_CM[1]}
        step={1}
        digits={0}
        marks={[5, 20]}
        hint={p("limb_hint")}
        onChange={(v) => onChange({ limb_cm: clamp(v, LIMBS_CM) })}
      />
    </>
  );
}

/** The energy's fate, the rays' kind and what the picture gets. */
function XraytubeTiles({ shown }: { shown: XraytubeFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "heat", label: p("tiles.heat"), value: shown.heat_j, digits: 1, unit: "J", note: p("of_1000") },
        { key: "brake", label: p("tiles.brake"), value: shown.brake_j, digits: 2, unit: "J", note: p("of_1000") },
        { key: "line", label: p("tiles.line"), value: shown.line_j, digits: 2, unit: "J", note: p("of_1000") },
        { key: "line_rays", label: p("tiles.line_rays"), value: shown.line_rays, digits: 0 },
        { key: "shortest", label: p("tiles.shortest"), value: shown.shortest_pm, digits: 1, unit: "pm" },
        { key: "mean", label: p("tiles.mean"), value: shown.mean_kev, digits: 1, unit: "keV" },
        { key: "filter", label: p("tiles.filter"), value: 100 * shown.filter_share, digits: 1, unit: "%" },
        { key: "flesh", label: p("tiles.flesh"), value: 100 * shown.flesh_share, digits: 2, unit: "%" },
        { key: "contrast", label: p("tiles.contrast"), value: 100 * shown.contrast, digits: 0, unit: "%" },
      ]}
    />
  );
}

function XraytubePlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const seen = useMemo(() => channels(setup), [setup]);
  const shown = useMemo(() => figures(setup, seen), [setup, seen]);
  const status = useStatus(setup, shown);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its metal, voltage, filter and limb.
  useCheckSetting("xraytube", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("metal")}
            labelPlacement="above"
            size="sm"
            value={setup.metal}
            onChange={(metal: MetalName) => change({ metal })}
            options={METAL_NAMES.map((value) => ({ value, label: p(`metals.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <TubeView setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpectrumChart setup={setup} shown={shown} seen={seen} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.xraytube.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <XraytubeSliders setup={setup} onChange={change} />
          <XraytubeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
