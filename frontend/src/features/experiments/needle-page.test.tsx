/**
 * Buffon's needle's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): an empty floor with the expected share
 * held back, a thousand needles dropped whose estimate of π is the one the
 * engine's drop of the same seed gives (`engine-cases.json`), one needle, a
 * new throw, and a needle long enough to cross two lines.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { NeedlePage } from "./needle-page";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const P = E.needle.play;
const drop = (count: number) =>
  count === 1 ? P.drop_one : P.drop_other.replace("{{batch}}", formatNumber(count, 0, "en"));
const caption = (run: number) => P.caption.replace("{{run}}", String(run));

describe("Buffon's needle", () => {
  it("waits with an empty floor, the expected share held back, every equation explained", async () => {
    renderWithProviders(<NeedlePage />);
    expect(await screen.findByRole("img", { name: E.needle.view })).toBeInTheDocument();
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    expect(screen.getByText(caption(1))).toBeInTheDocument();
    expect(screen.queryByText(E.needle.figures.expected_share)).not.toBeInTheDocument();
    // Five in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    showAnswer();
    expect(screen.getByText(E.needle.figures.expected_share)).toBeInTheDocument();
  });

  it("drops a thousand needles, estimates π as the engine's drop of the same seed does, and shows what was expected", async () => {
    renderWithProviders(<NeedlePage />);
    await screen.findByRole("img", { name: E.needle.view });
    fireEvent.click(screen.getByRole("button", { name: drop(1000) }));
    const engine = cases.needle.drops.find((d) => d.ratio === 1 && d.count === 1000 && d.seed === 1777);
    expect(engine).toBeDefined();
    expect(
      screen.getByText(
        P.status_other
          .replace("{{needles}}", formatNumber(1000, 0, "en"))
          .replace("{{estimate}}", formatNumber(engine!.estimate, 4, "en")),
      ),
    ).toBeInTheDocument();
    // A hundred needles and more let the answer out.
    expect(screen.getByText(E.needle.figures.expected_share)).toBeInTheDocument();
    expect(screen.getByText(P.expected)).toBeInTheDocument();
  });

  it("drops a single needle, picks the needles up for a new throw, and lets a long needle cross several lines", async () => {
    renderWithProviders(<NeedlePage />);
    await screen.findByRole("img", { name: E.needle.view });
    fireEvent.click(screen.getByRole("button", { name: drop(1) }));
    // The throw's first needle, as the engine lays it, crosses no line.
    expect(screen.getByText(P.none_one.replace("{{needles}}", "1"))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: P.pick_up }));
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    expect(screen.getByText(caption(2))).toBeInTheDocument();
    setSlider(E.needle.change.ratio, "2");
    expect(
      await screen.findByText(
        E.needle.change.long.replace("{{ratio}}", formatNumber(2, 2, "en")).replace("{{most}}", "2"),
      ),
    ).toBeInTheDocument();
  });
});
