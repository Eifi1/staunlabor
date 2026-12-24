import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Input, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { BarcodeRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BarcodeRules } from "./barcode-rules";
import { BarcodeComputed, BarcodeModel, BarcodeTrick } from "./barcode-sections";
import {
  isChanged,
  opened,
  setupFrom,
  slipped,
  tapped,
  unslipped,
  verdictOf,
  written,
  type Setup,
  type Tap,
} from "./barcode-state";
import { BarsView } from "./barcode-views";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/barcode";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { checkDigit, DIGITS, NUMBERS, sum, type NumberName } from "./simulate/barcode";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = [...(Object.keys(NUMBERS) as NumberName[]), "own"] as const;

/** The overview's round, a beat each: as printed, a digit wrong, as printed, and the pen's 3 and 8
 *  changed over, which slips through. */
const PREVIEW = {
  beat: 1.6,
  steps: [
    (setup: Setup) => setup,
    (setup: Setup) => tapped(setup, 7),
    (setup: Setup) => setup,
    (setup: Setup) => tapped({ ...setup, tap: "swap" }, 4),
  ],
} as const;

/**
 * The last digit keeps watch (`experiments.barcode`): a bar code whose digits the
 * reader changes, changes over or types anew, with the sum the last one makes come
 * out, and five rules compared by the slips they notice, from the browser port
 * (`simulate/barcode.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults, and a number typed stays in the browser's memory.
 */
export function BarcodePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.barcode as BarcodeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="barcode"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.barcode.at.till")}</p>
          <p>{t("experiments.barcode.at.page")}</p>
          <p>{t("experiments.barcode.at.history")}</p>
        </>
      }
      whatHappens={<BarcodeModel />}
      computed={<BarcodeComputed />}
      sweetSpot={<BarcodeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BarcodePlay start={start} />
          <BarcodeRules />
        </>
      )}
    </ExhibitFrame>
  );
}

/** One slip that is noticed and one that is not, in turn, for the overview. */
export function BarcodePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.barcode as BarcodeRequest | undefined;
  return start ? <PreviewLabel start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewLabel({ start, paused }: { start: BarcodeRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const setup = PREVIEW.steps[Math.floor(clock / PREVIEW.beat) % PREVIEW.steps.length](opened(start.number));
  return <BarsView digits={setup.typed} printed={setup.printed} touched={setup.touched} />;
}

/** What the till says, what a tap does, the reader's own number and the figures. */
function Column({
  setup,
  mend,
  onMend,
  onSetup,
}: {
  setup: Setup;
  mend: boolean;
  onMend: (on: boolean) => void;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.barcode.play.${key}`, values);
  const { typed, draft } = setup;
  const total = sum(typed);
  const twelve = draft?.length === DIGITS - 1 ? [...draft].map(Number) : typed.slice(0, -1);
  const last = checkDigit(twelve);
  const tile = (key: string, value: number | null, note?: string) => ({ key, label: p(key), value, digits: 0, note });
  // While a number is being typed only its last digit can be told, and that from twelve on.
  const known = draft === null;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${verdictOf(setup)}`, {
          sum: String(total),
          digit: String(last),
          n: String(DIGITS - (draft?.length ?? 0)),
        })}
      </p>
      {setup.name === "own" && (
        <Input
          label={p("own")}
          hint={p("own_hint")}
          inputMode="numeric"
          autoComplete="off"
          value={draft ?? typed.join("")}
          onChange={(e) => onSetup(written(setup, e.target.value))}
        />
      )}
      <ToggleGroup
        label={p("tap")}
        labelPlacement="above"
        size="sm"
        value={setup.tap}
        onChange={(tap: Tap) => onSetup({ ...setup, tap })}
        options={(["one", "swap"] as const).map((tap) => ({ value: tap, label: p(`taps.${tap}`) }))}
      />
      <Switch label={p("mend")} description={p("mend_note")} checked={mend} onCheckedChange={onMend} />
      <Figures
        tiles={[
          tile("sum", known ? total : null),
          tile("over", known ? total % 10 : null, p("over_note")),
          tile("last", known || twelve.length === draft.length ? last : null, p("last_note")),
        ]}
      />
    </>
  );
}

/** Holds the state itself: kept by the page, every tap would set the text and its formulas anew. */
function BarcodePlay({ start }: { start: BarcodeRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.barcode.play.${key}`);
  const [setup, setSetup] = useState<Setup>(() => opened(start.number));
  const [mend, setMend] = useState(false);
  useCheckSetting("barcode", (setting) => {
    if (!("number" in setting)) return false;
    setSetup(setupFrom(setting));
    return true;
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction icon={Dices} label={p("slip")} onClick={() => setSetup(slipped(setup))} />
          <RestartButton
            labels={{ restart: p("restart") }}
            disabled={!isChanged(setup) && setup.draft === null}
            onClick={() => setSetup(unslipped(setup))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("number")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.name}
            onChange={(name: Setup["name"]) =>
              setSetup(name === "own" ? { ...setup, name } : { ...opened(name), tap: setup.tap })
            }
            options={NAMES.map((name) => ({ value: name, label: p(`numbers.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BarsView
              digits={setup.typed}
              printed={setup.printed}
              touched={setup.touched}
              mend={mend}
              swap={setup.tap === "swap"}
              faint={setup.draft !== null}
              onDigit={(place) => setSetup(tapped(setup, place))}
            />
            <figcaption className="text-center text-caption text-muted">
              {p(`captions.${setup.name}`)} {p(setup.touched.includes(0) ? "first" : "legend")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Column setup={setup} mend={mend} onMend={setMend} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
