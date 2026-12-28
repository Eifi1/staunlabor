import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { GrapheneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/graphene";
import { ExhibitFrame } from "./exhibit-frame";
import { GrapheneComputed, GrapheneModel, GrapheneTrick } from "./graphene-sections";
import { percent, StepsView, WINDOWS, WindowsView } from "./graphene-views";
import { IconAction } from "./play-controls";
import { figures, LAYERS, type GrapheneFigures, type Setup } from "./simulate/graphene";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The window the sheet lies in when the page opens, counted from 0. */
const FIRST_PLACE = 2;

/** Where the sheet lies, and what the visitor has done about it: nothing yet, tapped a window, or asked for the edge. */
interface Hunt {
  place: number;
  answer: number | "shown" | null;
}

const whole = (v: number) => Math.round(Math.min(LAYERS[1], Math.max(LAYERS[0], v)));

/**
 * The sheet one atom thick (`experiments.graphene`): four lit windows, one partly covered by layers of graphene in the grey a screen has
 * for them, from the browser port (`simulate/graphene.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. What the visitor taps is kept in this page's memory only.
 */
export function GraphenePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.graphene as GrapheneRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="graphene"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.graphene.at.sheet")}</p>
          <p>{t("experiments.graphene.at.windows")}</p>
          <p>{t("experiments.graphene.at.real")}</p>
        </>
      }
      whatHappens={<GrapheneModel />}
      computed={<GrapheneComputed />}
      sweetSpot={<GrapheneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GraphenePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The light behind more and more layers, for the overview: one layer alone would hardly show there, and nothing moves. */
export function GraphenePreview() {
  return <StepsView />;
}

/** What is missing under the sheet, and whether the visitor has found it. */
function useStatus(shown: GrapheneFigures, { place, answer }: Hunt): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const said = answer === null ? "hidden" : answer === "shown" ? "shown" : answer === place ? "found" : "missed";
  return t(`experiments.graphene.play.status.${said}`, {
    missing: percent(shown.missing, locale),
    window: String(place + 1),
  });
}

/** Where the light goes, what the screen makes of it, and how thick and heavy the stack is. */
function GrapheneTiles({ shown, layers }: { shown: GrapheneFigures; layers: number }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.graphene.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("through", 100 * shown.through, 2, "%"),
        tile("swallowed", 100 * shown.swallowed, 2, "%"),
        tile("reflected", 100 * shown.reflected, 2, "%"),
        tile("screen", 100 * shown.screen_missing, 1, "%"),
        tile("thickness", shown.thickness_nm, layers < 10 ? 3 : 1, "nm"),
        tile("mass", shown.mass_mg_m2, 2, "mg"),
      ]}
    />
  );
}

function GraphenePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.graphene.play.${key}`);
  const [layers, setLayers] = useState(start.layers);
  const [hunt, setHunt] = useState<Hunt>({ place: FIRST_PLACE, answer: null });
  const shown = useMemo(() => figures({ layers }), [layers]);
  const status = useStatus(shown, hunt);

  // A check case's "Set it up": its layers, on the sheet where it lies.
  useCheckSetting("graphene", (setting) => {
    setLayers(whole(settingNumber(setting, "layers", layers)));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            variant="secondary"
            disabled={hunt.answer !== null}
            onClick={() => setHunt({ ...hunt, answer: "shown" })}
          >
            {p("show")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => setHunt({ place: Math.floor(Math.random() * WINDOWS), answer: null })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <WindowsView
              layers={layers}
              place={hunt.place}
              open={hunt.answer !== null}
              onPick={(window) => {
                // Once the edge is drawn in, a further tap tells nothing.
                if (hunt.answer === null) setHunt({ ...hunt, answer: window });
              }}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.graphene.windows.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <StepsView />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.graphene.steps.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("layers")}
            unit=""
            value={layers}
            min={LAYERS[0]}
            max={LAYERS[1]}
            step={1}
            digits={0}
            log
            marks={[10, 100]}
            hint={p("layers_hint")}
            onChange={(v) => setLayers(whole(v))}
          />
          <GrapheneTiles shown={shown} layers={layers} />
        </div>
      </div>
    </WidgetCard>
  );
}
