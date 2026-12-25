import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GpsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gps";
import { ExhibitFrame } from "./exhibit-frame";
import { GpsComputed, GpsModel, GpsTrick } from "./gps-sections";
import { FixesView, SkyView } from "./gps-views";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  fixesM,
  KM_PER_MS,
  LEAST_GAP_DEG,
  MOST_CLOCK_MS,
  MOST_JITTER_NS,
  MOST_SIDE_DEG,
  readingM,
  reckon,
  type GpsFigures,
  type Sky,
} from "./simulate/gps";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Satellites 1, 2 and 3 as the engine names them. */
const PLACES = ["left_deg", "right_deg", "third_deg"] as const;
/** The clock is right once this little is left of its error, ms: a kilometre and a half. */
const RIGHT_MS = 0.005;
/** The preview's round, s: a second at rest with the clock right, out to the start and back. */
const ROUND_S = 8;
const REST_S = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: GpsRequest): Sky {
  const { left_deg, right_deg, third_deg, fast_ms, taken_ms, jitter_ns } = start;
  return { left_deg, right_deg, third_deg, fast_ms, taken_ms, jitter_ns };
}

/** The sky a check case asks for, over the reader's. */
function skyFrom(current: Sky, setting: CheckSetting): Sky {
  const n = (key: keyof Sky) => settingNumber(setting, key, current[key]);
  return {
    left_deg: n("left_deg"),
    right_deg: n("right_deg"),
    third_deg: n("third_deg"),
    fast_ms: n("fast_ms"),
    taken_ms: n("taken_ms"),
    jitter_ns: n("jitter_ns"),
  };
}

/** The sky with one satellite put elsewhere, on whole degrees, kept between its neighbours. */
function moved(sky: Sky, satellite: number, degrees: number): Sky {
  const between = [
    [-MOST_SIDE_DEG, sky.third_deg - LEAST_GAP_DEG],
    [sky.third_deg + LEAST_GAP_DEG, MOST_SIDE_DEG],
    [sky.left_deg + LEAST_GAP_DEG, sky.right_deg - LEAST_GAP_DEG],
  ][satellite];
  return { ...sky, [PLACES[satellite]]: clamp(Math.round(degrees), between[0], between[1]) };
}

/** Another phone: its clock 1 to 5 ms fast or slow, in tenths, and nothing taken off it yet. */
function another(sky: Sky): Sky {
  const size = 1 + Math.floor(Math.random() * 41) / 10;
  return { ...sky, fast_ms: Math.random() < 0.5 ? -size : size, taken_ms: 0 };
}

/** What the preview has taken off the clock `t` seconds into its round, as a share of its error. */
function sharedOut(t: number): number {
  const way = clamp((t - REST_S) / (ROUND_S - 2 * REST_S), 0, 1);
  return (1 + Math.cos(2 * Math.PI * way)) / 2;
}

/**
 * Four clocks in the sky (`experiments.gps`): a phone, three satellites in the plane of the
 * drawing and the rings their signals give, from the browser port (`simulate/gps.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GpsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gps as GpsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gps"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gps.at.listen")}</p>
          <p>{t("experiments.gps.at.clock")}</p>
          <p>{t("experiments.gps.at.you")}</p>
        </>
      }
      whatHappens={<GpsModel />}
      computed={<GpsComputed />}
      sweetSpot={<GpsTrick sky={start ? startOf(start) : null} />}
    >
      {start ? <GpsPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The phone's clock put right and wrong again, the rings meeting and parting, for the overview. */
export function GpsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gps as GpsRequest | undefined;
  return start ? <SkyRound start={startOf(start)} paused={paused} /> : <PreviewPending />;
}

function SkyRound({ start, paused = false }: { start: Sky } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((t) => (t + dt) % ROUND_S));
  const sky = { ...start, taken_ms: start.fast_ms * sharedOut(clock) };
  return <SkyView sky={sky} heard={3} shown={figures(sky)} />;
}

/** Where the rings say the phone is, in words. */
function useStatus(sky: Sky, heard: number, shown: GpsFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.gps.play.status.${key}`, values);
  const km = (v: number) => formatNumber(Math.abs(v), Math.abs(v) < 10 ? 1 : 0, locale);
  const right = Math.abs(sky.fast_ms - sky.taken_ms) < RIGHT_MS;
  if (shown.off_km === null || shown.miss_km === null) return s("apart");
  if (heard === 2) return right ? s("two_right") : s("two", { off: km(shown.off_km) });
  if (!right) return s("open", { off: km(shown.off_km), miss: km(shown.miss_km) });
  return s(sky.fast_ms < 0 ? "met_slow" : "met_fast", { ms: formatNumber(Math.abs(sky.fast_ms), 1, locale) });
}

/** The clock's correction, the satellites, the readings' scatter, what is found and the figures,
 *  in the column beside the views. */
function GpsControls({
  sky,
  onSky,
  heard,
  shown,
}: {
  sky: Sky;
  onSky: (next: Sky) => void;
  heard: number;
  shown: GpsFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const status = useStatus(sky, heard, shown);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.gps.play.${key}`, o);
  const metres = readingM(sky.jitter_ns);
  const digits = shown.blur_m < 100 ? 1 : 0;
  return (
    <>
      <SliderField
        label={p("taken")}
        unit="ms"
        value={sky.taken_ms}
        min={-MOST_CLOCK_MS}
        max={MOST_CLOCK_MS}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("taken_hint", { km: formatNumber(KM_PER_MS, 0, locale) })}
        onChange={(v) => onSky({ ...sky, taken_ms: clamp(v, -MOST_CLOCK_MS, MOST_CLOCK_MS) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      {PLACES.slice(0, heard).map((place, i) => (
        <SliderField
          key={place}
          label={p("satellite", { number: String(i + 1) })}
          unit="°"
          value={sky[place]}
          min={-MOST_SIDE_DEG}
          max={MOST_SIDE_DEG}
          step={1}
          digits={0}
          marks={[0]}
          hint={i === 0 ? p("satellite_hint") : undefined}
          onChange={(v) => onSky(moved(sky, i, v))}
        />
      ))}
      {heard === 3 && (
        <SliderField
          label={p("jitter")}
          unit="ns"
          value={sky.jitter_ns}
          min={1}
          max={MOST_JITTER_NS}
          step={1}
          digits={0}
          marks={[10]}
          hint={p("jitter_hint", { metres: formatNumber(metres, 1, locale) })}
          onChange={(v) => onSky({ ...sky, jitter_ns: clamp(v, 1, MOST_JITTER_NS) })}
        />
      )}
      <Figures
        tiles={[
          { key: "off", label: p("off"), value: shown.off_km ?? undefined, digits: 0, unit: "km" },
          ...(heard === 3
            ? [
                { key: "across", label: p("across"), value: shown.across * metres, digits, unit: "m" },
                { key: "up", label: p("up"), value: shown.up * metres, digits, unit: "m" },
                { key: "blur", label: p("blur"), value: shown.blur_m, digits, unit: "m" },
              ]
            : []),
        ]}
      />
    </>
  );
}

function GpsPlay({ start }: { start: GpsRequest }) {
  const { t } = useTranslation();
  const [sky, setSky] = useState<Sky>(() => startOf(start));
  const [heard, setHeard] = useState(2);
  const [round, setRound] = useState(0);
  const shown = useMemo(() => figures(sky), [sky]);
  const fixes = useMemo(() => fixesM(sky, start.seed + round), [sky, start.seed, round]);

  // A check case's "Set it up": its sky and its clock, all three satellites heard.
  useCheckSetting("gps", (setting) => {
    setSky(skyFrom(sky, setting));
    setHeard(3);
    return true;
  });

  const p = (key: string) => t(`experiments.gps.play.${key}`);
  /** The phone's own reckoning, on the slider's tenths. */
  const put = () => {
    const steps = reckon(sky);
    setSky({ ...sky, taken_ms: Math.round(steps[steps.length - 1][2] * 10) / 10 });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="accent" size="sm" disabled={heard === 2} onClick={put}>
            {p("reckon")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={p("random")}
            variant="secondary"
            onClick={() => {
              setSky(another(sky));
              setRound(round + 1);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("heard")}
            labelPlacement="above"
            size="sm"
            value={String(heard)}
            onChange={(value: string) => setHeard(Number(value))}
            options={[
              { value: "2", label: p("heard_two") },
              { value: "3", label: p("heard_three") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SkyView
              sky={sky}
              heard={heard}
              shown={shown}
              onMove={(satellite, degrees) => setSky(moved(sky, satellite, degrees))}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {heard === 3 && (
            <figure className="mx-auto w-full max-w-xl space-y-1">
              <FixesView fixes={fixes} blur={shown.blur_m} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.gps.fixes.caption")}
              </figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <GpsControls sky={sky} onSky={setSky} heard={heard} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
