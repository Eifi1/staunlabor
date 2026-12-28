import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CamouflageRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CamouflageComputed, CamouflageModel, CamouflageTrick } from "./camouflage-sections";
import { SkinView } from "./camouflage-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/camouflage";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  GROUNDS,
  changeS,
  figures,
  isGround,
  match,
  moved,
  type CamouflageFigures,
  type Ground,
  type Setup,
} from "./simulate/camouflage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const GROUND_NAMES = Object.keys(GROUNDS) as Ground[];
const KINDS = ["yellow", "red", "brown"] as const;
const SPEEDS = [0.1, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview lies on each ground so long, s; its muscles pull at a tenth of their speed. */
const STAY_S = 4;
const PREVIEW_SPEED = 0.1;

/** A change on its way: from which skin to which, and for how long already, s of the animal's time. */
interface Way {
  from: Setup;
  to: Setup;
  seconds: number;
}

const same = (a: Setup, b: Setup) => KINDS.every((kind) => a[kind] === b[kind]);
/** All muscles slack, on the ground the animal lies on. */
const slack = (setup: Setup): Setup => ({ ...setup, yellow: 0, red: 0, brown: 0 });

/**
 * The skin as a screen (`experiments.camouflage`): a square millimetre of cuttlefish skin whose dots of three pigments are
 * pulled open by hand or by the best match for a ground, and the animal from afar. From the browser port
 * (`simulate/camouflage.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults. Nothing
 * is held back: a button sets the answer.
 */
export function CamouflagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.camouflage as CamouflageRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="camouflage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.camouflage.at.skin")}</p>
          <p>{t("experiments.camouflage.at.play")}</p>
          <p>{t("experiments.camouflage.at.real")}</p>
        </>
      }
      whatHappens={<CamouflageModel />}
      computed={<CamouflageComputed />}
      sweetSpot={<CamouflageTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CamouflagePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The animal on one ground after the other, its skin following, for the overview. */
export function CamouflagePreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((s) => (s + dt) % (STAY_S * GROUND_NAMES.length)));
  if (!defaults.data) return <PreviewPending />;
  const at = Math.floor(seconds / STAY_S);
  const before = GROUND_NAMES[(at + GROUND_NAMES.length - 1) % GROUND_NAMES.length];
  const now = moved(match(before), match(GROUND_NAMES[at]), (seconds - at * STAY_S) * PREVIEW_SPEED);
  return <SkinView shown={figures(now)} />;
}

/** How far the skin is from the ground, what the eye makes of it, and whether it can come nearer. */
function Status({ shown, best, moving }: { shown: CamouflageFigures; best: boolean; moving: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = "experiments.camouflage.play.status";
  const wide = { d: formatNumber(88.8, 1, locale) };
  return (
    <StatusLine
      aria-live={moving ? "off" : "polite"}
      room={{ at, widest: { same: { d: formatNumber(8.8, 1, locale) }, lighter: wide, darker: wide, tint: wide } }}
    >
      {[
        t(`${at}.${shown.looks}`, { d: formatNumber(shown.difference, 1, locale) }),
        best && shown.looks !== "same" && ` ${t(`${at}.nearest`)}`,
      ]}
    </StatusLine>
  );
}

function Tiles({ setup, shown }: { setup: Setup; shown: CamouflageFigures }) {
  const { t } = useTranslation();
  const label = (key: string) => t(`experiments.camouflage.play.tiles.${key}`);
  const aim = match(setup.ground);
  return (
    <Figures
      tiles={[
        { key: "covered", label: label("covered"), value: 100 * shown.covered, digits: 0, unit: "%" },
        { key: "light", label: label("light"), value: 100 * shown.light, digits: 0, unit: "%" },
        { key: "best", label: label("best"), value: figures(aim).difference, digits: 1 },
        { key: "time", label: label("time"), value: changeS(setup, aim), digits: 2, unit: "s" },
      ]}
    />
  );
}

/** The play: the skin from near and from afar, four grounds, three pigments to pull open, the match and the slack skin. */
function CamouflagePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.camouflage.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [way, setWay] = useState<Way | null>(null);
  const [speed, setSpeed] = useState<Speed>(0.1);
  const shown = figures(setup);
  const aim = match(setup.ground);

  useFrameLoop(way !== null, (dt) => {
    if (!way) return;
    const seconds = way.seconds + dt * speed;
    setSetup(moved(way.from, way.to, seconds));
    setWay(seconds >= changeS(way.from, way.to) ? null : { ...way, seconds });
  });

  /** The muscles told to go to `to`: on their way, or there at once for a reader who asked for less motion. */
  const go = (to: Setup) => {
    if (startsRunning()) setWay({ from: setup, to, seconds: 0 });
    else setSetup(to);
  };
  /** The reader's own hand: a change on its way stops there. */
  const change = (next: Partial<Setup>) => {
    setWay(null);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its three openings and its ground.
  useCheckSetting("camouflage", (setting) => {
    change({
      yellow: settingNumber(setting, "yellow", setup.yellow),
      red: settingNumber(setting, "red", setup.red),
      brown: settingNumber(setting, "brown", setup.brown),
      ground: isGround(setting.ground) ? setting.ground : setup.ground,
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => go(aim)} disabled={same(setup, aim)}>
            {p("match")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => go(slack(setup))} disabled={same(setup, slack(setup))}>
            {p("slack")}
          </Button>
          <RestartButton onClick={() => change(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<Ground>
            label={p("ground")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.ground}
            onChange={(ground) => change({ ground })}
            options={GROUND_NAMES.map((name) => ({ value: name, label: p(`grounds.${name}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SkinView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} best={way === null && same(setup, aim)} moving={way !== null} />
          {/* A change moves all three: it stops once the reader is in a field, or it would type over him. */}
          <div className="space-y-3" onFocusCapture={() => setWay(null)}>
            {KINDS.map((kind) => (
              <SliderField
                key={kind}
                label={p(kind)}
                unit="%"
                value={setup[kind]}
                min={0}
                max={100}
                step={1}
                digits={0}
                hint={p(`${kind}_hint`)}
                onChange={(v) => change({ [kind]: Math.min(100, Math.max(0, v)) })}
              />
            ))}
          </div>
          <Tiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
