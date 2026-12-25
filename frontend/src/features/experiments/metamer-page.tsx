import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MetamerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/metamer";
import { ExhibitFrame } from "./exhibit-frame";
import { MetamerComputed, MetamerModel, MetamerTrick } from "./metamer-sections";
import { ConesView, SceneView, SpectraView } from "./metamer-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  EYES,
  figures,
  FROM_NM,
  LAMPS_NM,
  NEAR,
  settle,
  THINGS,
  TO_NM,
  type Eye,
  type MetamerFigures,
  type Setup,
  type Target,
} from "./simulate/metamer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const TARGETS: Target[] = [...THINGS, "pure"];
const EYE_NAMES = Object.keys(EYES) as Eye[];
const LAMP_NAMES = ["red", "green", "blue"] as const;
const CONE_NAMES = ["L", "M", "S"] as const;
/** The preview goes from the start's mixture to the matching one and back in this time, s. */
const PREVIEW_S = 8;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    target: TARGETS.find((target) => target === setting.target) ?? current.target,
    eye: EYE_NAMES.find((eye) => eye === setting.eye) ?? current.eye,
    nm: settingNumber(setting, "nm", current.nm),
    red: settingNumber(setting, "red", current.red),
    green: settingNumber(setting, "green", current.green),
    blue: settingNumber(setting, "blue", current.blue),
  };
}

const settled = (setup: Setup): Setup => {
  const [red, green, blue] = settle(setup);
  return { ...setup, red, green, blue };
};

/**
 * Yellow without yellow (`experiments.metamer`): a lemon, half in daylight and half on a screen of three laser lamps;
 * the reader sets the three until all his cones answer alike. From the browser port (`simulate/metamer.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MetamerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.metamer as MetamerRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="metamer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.metamer.at.lemon")}</p>
          <p>{t("experiments.metamer.at.play")}</p>
          <p>{t("experiments.metamer.at.more")}</p>
        </>
      }
      whatHappens={<MetamerModel />}
      computed={<MetamerComputed />}
      sweetSpot={<MetamerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MetamerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lamps gliding to the mixture that matches the lemon and back, for the overview. */
export function MetamerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const start = defaults.data?.metamer as MetamerRequest | undefined;
  if (!start) return <PreviewPending />;
  const goal = settled(start);
  const share = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_S)) / 2;
  const between = (lamp: (typeof LAMP_NAMES)[number]) => start[lamp] + share * (goal[lamp] - start[lamp]);
  const setup = { ...start, red: between("red"), green: between("green"), blue: between("blue") };
  return <SceneView setup={setup} shown={figures(setup)} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether this eye tells the two lights apart, and why. */
function statusOf(s: Say, setup: Setup, shown: MetamerFigures, locale: string): string {
  const points = (value: number) => formatNumber(value, 1, locale);
  const nm = formatNumber(setup.nm, 0, locale);
  if (setup.red + setup.green + setup.blue === 0) return s("status.dark");
  if (shown.alike && setup.eye !== "all") {
    const eye = s(`eyes.${setup.eye}`);
    return shown.apart_all > NEAR
      ? s("status.two", { eye, apart: points(shown.apart_all) })
      : s("status.two_same", { eye });
  }
  if (shown.alike && setup.target !== "pure") return s("status.alike");
  if (shown.alike) return s(LAMPS_NM.includes(setup.nm) ? "status.lamp" : "status.pure", { nm });
  // A level of −0.04 % would read as naught: such a wavelength is a lamp's own but for a hair.
  if (setup.eye === "all" && shown.beyond >= 0 && 100 * shown.needed[shown.beyond] <= -0.05) {
    return s("status.beyond", {
      nm,
      lamp: s(`lamps.${LAMP_NAMES[shown.beyond]}`),
      level: points(100 * shown.needed[shown.beyond]),
      cone: CONE_NAMES[shown.worst],
      apart: points(shown.apart),
    });
  }
  return s("status.apart", {
    cone: CONE_NAMES[shown.worst],
    wanted: points(shown.wanted[shown.worst]),
    mixed: points(shown.mixed[shown.worst]),
  });
}

interface Controlled {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** What is matched, and by which eye, over the views. */
function MetamerChoices({ setup, onSetup }: Controlled) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.metamer.play.${key}`);
  return (
    <>
      <ToggleGroup<Target>
        label={p("target")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.target}
        onChange={(target) => onSetup({ ...setup, target })}
        options={TARGETS.map((target) => ({ value: target, label: p(`targets.${target}`) }))}
      />
      <ToggleGroup<Eye>
        label={p("eye")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.eye}
        onChange={(eye) => onSetup({ ...setup, eye })}
        options={EYE_NAMES.map((eye) => ({ value: eye, label: p(`eyes.${eye}`) }))}
      />
    </>
  );
}

/** The three lamps, the single wavelength, and the figures. */
function MetamerControls({ setup, onSetup, shown }: Controlled & { shown: MetamerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.metamer.play.${key}`);
  const within = (v: number, from: number, to: number) => Math.min(to, Math.max(from, v));
  return (
    <>
      {LAMP_NAMES.map((lamp, k) => (
        <SliderField
          key={lamp}
          label={p(`sliders.${lamp}`)}
          unit="%"
          // To the tenth: 100 · 0.58 is 57.99999999999999.
          value={Math.round(1000 * setup[lamp]) / 10}
          min={0}
          max={100}
          step={0.5}
          digits={1}
          hint={k === 0 ? p("lamp_hint") : undefined}
          onChange={(v) => onSetup({ ...setup, [lamp]: within(v, 0, 100) / 100 })}
        />
      ))}
      <SliderField
        label={p("nm")}
        unit="nm"
        value={setup.nm}
        min={FROM_NM}
        max={TO_NM}
        step={1}
        digits={0}
        marks={[500, 580]}
        hint={p("nm_hint")}
        onChange={(v) => onSetup({ ...setup, target: "pure", nm: within(v, FROM_NM, TO_NM) })}
      />
      <Figures
        tiles={[
          { key: "apart", label: p("apart"), value: shown.apart, digits: 1, note: p("apart_note") },
          ...LAMP_NAMES.map((lamp, k) => ({
            key: lamp,
            label: p(`needed.${lamp}`),
            value: 100 * shown.needed[k],
            digits: 1,
            unit: "%",
          })),
        ]}
      />
      <p className="text-caption text-muted">{p("needed_note")}</p>
    </>
  );
}

function MetamerPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  const shown = figures(setup);

  // A check case's "Set it up": its light, its eye and its lamps.
  useCheckSetting("metamer", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.metamer.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button variant="secondary" size="sm" onClick={() => setSetup(settled(setup))}>
          {p("settle")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MetamerChoices setup={setup} onSetup={setSetup} />
          <p className="min-h-10 text-sm font-medium text-primary" role="status">
            {statusOf(p, setup, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ConesView eye={setup.eye} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.metamer.cones.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpectraView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.metamer.spectra.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MetamerControls setup={setup} onSetup={setSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
