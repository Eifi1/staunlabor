import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ButtressRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ButtressComputed, ButtressModel, ButtressTrick } from "./buttress-sections";
import { ChurchView } from "./buttress-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/buttress";
import { ExhibitFrame } from "./exhibit-frame";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type ButtressFigures, type Setup, type Way } from "./simulate/buttress";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WAYS: readonly Way[] = ["arm", "wall"];
/** The sliders' ends. The push begins where the arm's own line of thrust still fits into the arm as drawn. */
const THRUST_KN = { lowest: 250, highest: 800 } as const;
const FOOT_M = { lowest: 8, highest: 25 } as const;
const DEPTH_M = { lowest: 2, highest: 8 } as const;
const PINNACLE_KN = { lowest: 0, highest: 600 } as const;
const WALL_M = { lowest: 0.5, highest: 6 } as const;
/** The preview: the push swells and ebbs around the pier's limit, in this many seconds. */
const PREVIEW = { middle: 400, swing: 120, period: 6 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setting a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "way">) => settingNumber(setting, key, current[key]);
  return {
    thrust_kn: n("thrust_kn"),
    foot_m: n("foot_m"),
    depth_m: n("depth_m"),
    pinnacle_kn: n("pinnacle_kn"),
    wall_m: n("wall_m"),
    way: WAYS.find((way) => way === setting.way) ?? current.way,
  };
}

/**
 * The flying buttress (`experiments.buttress`): the reader sets the vault's push and the stone that takes it, an arm with its pier or the
 * wall alone, from the browser port (`simulate/buttress.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function ButtressPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.buttress as ButtressRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="buttress"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.buttress.at.church")}</p>
          <p>{t("experiments.buttress.at.choice")}</p>
        </>
      }
      whatHappens={<ButtressModel />}
      computed={<ButtressComputed />}
      sweetSpot={<ButtressTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ButtressPlay setup={setup} onSetup={setSetup} onRestart={() => setSetup(null)} />
      )}
    </ExhibitFrame>
  );
}

/** The push growing until the pier goes over and falling again, for the overview. */
export function ButtressPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.buttress as ButtressRequest | undefined;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((now) => (now + dt) % PREVIEW.period));
  if (!start) return <PreviewPending />;
  const push = PREVIEW.middle - PREVIEW.swing * Math.cos((2 * Math.PI * time) / PREVIEW.period);
  const setup: Setup = { ...start, thrust_kn: push };
  return <ChurchView setup={setup} shown={figures(setup)} />;
}

/** Whether the stone stands, and where it cracks or gives way, in words. */
function useStatus(setup: Setup, shown: ButtressFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const m = (v: number | null, digits: number) => formatNumber(v ?? 0, digits, locale);
  return t(`experiments.buttress.play.status.${setup.way}_${shown.outcome}`, {
    edge: m(shown.line[shown.line.length - 1][1], 2),
    height: m(shown.crack_m, 2),
    bearing: m(shown.bearing_m, 2),
    depth: m(setup.way === "arm" ? setup.depth_m : setup.wall_m, 2),
    leaves: m(shown.leaves_m, 2),
  });
}

type Slid = Exclude<keyof Setup, "way">;

/** The push, the stone, whether it stands and the figures, in the column beside the view. */
function ButtressControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: ButtressFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(setup, shown);
  const p = (key: string) => t(`experiments.buttress.play.${key}`);
  const slider = (key: Slid, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: setup[key],
    onChange: (v: number) => onSetup({ ...setup, [key]: clamp(v, range.lowest, range.highest) }),
  });
  const armed = setup.way === "arm";
  return (
    <>
      <SliderField {...slider("thrust_kn", "kN", THRUST_KN)} step={5} digits={0} marks={[340]} />
      <SliderField {...slider("foot_m", "m", FOOT_M)} step={0.5} digits={1} marks={[15]} />
      {armed ? (
        <>
          <SliderField {...slider("depth_m", "m", DEPTH_M)} step={0.1} digits={1} marks={[5]} />
          <SliderField {...slider("pinnacle_kn", "kN", PINNACLE_KN)} step={10} digits={0} marks={[100]} />
        </>
      ) : (
        <SliderField {...slider("wall_m", "m", WALL_M)} step={0.1} digits={1} marks={[1]} />
      )}
      {/* Room for the longest sentence, or the figures below would jump. */}
      <p role="status" className="min-h-[4lh] text-sm font-medium text-primary">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "bears", label: p("bears"), value: shown.bears_kn, digits: 0, unit: "kN" },
          { key: "solid", label: p("solid"), value: shown.solid_kn, digits: 0, unit: "kN" },
          {
            key: "least",
            label: p(armed ? "least_depth" : "least_wall"),
            value: shown.least_m,
            digits: 2,
            unit: "m",
            note: shown.least_m === null ? p("over_eight") : undefined,
          },
          { key: "ground", label: p("ground"), value: shown.ground_kn, digits: 0, unit: "kN" },
          { key: "top_deg", label: p("top_deg"), value: shown.top_deg, digits: 1, unit: "°" },
          { key: "ground_deg", label: p("ground_deg"), value: shown.ground_deg, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

function ButtressPlay({
  setup,
  onSetup,
  onRestart,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  onRestart: () => void;
}) {
  const { t } = useTranslation();
  const shown = figures(setup);

  // A check case's "Set it up": the page's pier and its push.
  useCheckSetting("buttress", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.buttress.play.${key}`);
  /** The least stone that bears the push, up to the slider's next tenth of a metre. */
  const enough = () => {
    const tenth = Math.ceil((shown.least_m ?? 0) * 10 - 1e-9) / 10;
    if (setup.way === "arm") onSetup({ ...setup, depth_m: clamp(tenth, DEPTH_M.lowest, DEPTH_M.highest) });
    else onSetup({ ...setup, wall_m: clamp(tenth, WALL_M.lowest, WALL_M.highest) });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={shown.least_m === null} onClick={enough}>
            {p("enough")}
          </Button>
          <RestartButton onClick={onRestart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.way}
            onChange={(way: Way) => onSetup({ ...setup, way })}
            options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ChurchView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ButtressControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
