/**
 * The page of the falling weight that throws against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the views, every equation explained; the hook that lets go
 * too early, far too early and too late, and the best one; the check cases' "Set it up"; the throw,
 * which moves the ball; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TrebuchetPage, TrebuchetPreview } from "./trebuchet-page";
import { useTried } from "./tried";

const T = E.trebuchet;
const STATUS = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const GOOD = fill(STATUS.good, { fell: "1.5", range: "250" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the falling weight that throws", () => {
  it("draws the machine, the flight, the energy and the trick's slings, every equation explained", async () => {
    renderWithProviders(<TrebuchetPage />);
    await scene();
    for (const name of [T.view_flight, T.view_energy, T.view_sling]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(GOOD);
  });

  it("throws short when the hook lets go too early or too late, and far with the best hook", async () => {
    renderWithProviders(<TrebuchetPage />);
    await scene();
    setSlider(T.play.hook, "20");
    await says(fill(STATUS.early, { range: "31", best: "250" }));
    setSlider(T.play.hook, "0");
    await says(fill(STATUS.back, { range: "91" }));
    setSlider(T.play.hook, "90");
    await says(fill(STATUS.late, { range: "147", best: "250" }));
    click(T.play.best);
    await says(GOOD);
    expect(screen.getByRole("button", { name: T.play.best })).toBeDisabled();
  });

  it("sets up its check cases, the light box and the heavy ball", async () => {
    renderWithProviders(<TrebuchetPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(5);
    act(() => fireEvent.click(buttons()[0]));
    await waitFor(() => expect(sliderText(T.play.weight)).toMatch(/^3\.00/));
    act(() => fireEvent.click(buttons()[1]));
    await waitFor(() => expect(sliderText(T.play.ball)).toMatch(/^100/));
    act(() => fireEvent.click(buttons()[2]));
    await says(GOOD);
  });

  it("moves the ball and the weight once it throws", async () => {
    renderWithProviders(<TrebuchetPage />);
    await scene();
    click(T.play.throw);
    const before = screen.getByTestId("ball").getAttribute("cx");
    const box = screen.getByTestId("weight").getAttribute("y");
    await waitFor(
      () => {
        expect(screen.getByTestId("ball").getAttribute("cx")).not.toBe(before);
        expect(screen.getByTestId("weight").getAttribute("y")).not.toBe(box);
      },
      { timeout: 60_000 },
    );
  }, 180_000);

  it("previews the machine without a button", async () => {
    renderWithProviders(<TrebuchetPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
