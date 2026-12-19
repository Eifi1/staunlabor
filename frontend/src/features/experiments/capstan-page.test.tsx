/**
 * The rope round the bollard's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the scene, the chart and the
 * trick's drawing, every equation explained; one turn slipping at the start;
 * wound to three turns it still slips, and "Just enough" stops it at three and
 * a quarter, then, at rest, takes it back to three; three turns hold with 200 N, eased to 170 N the rope runs, and
 * 200 N no longer stop it, 270 N do; Euler's half turn hauled in; a pair
 * chosen; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CapstanPage, CapstanPreview } from "./capstan-page";
import { useTried } from "./tried";

const C = E.capstan;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: whether the rope holds, slips or comes in. */
const status = () =>
  screen.getAllByRole("status").find((element) => /rope|Your hand/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: C.view_scene });
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  act(() => fireEvent.click(buttons[index]));
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the rope round the bollard", () => {
  it("draws the bollard, the tension along the rope and the trick, every equation explained, slipping at one turn", async () => {
    renderWithProviders(<CapstanPage />);
    await scene();
    expect(screen.getByRole("img", { name: C.view_along })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(C.play.status.out, { catch: "4,714 N", turns: "3.25" }));
    expect(sliderText(C.play.turns)).toMatch(/^1\.00\b/);
    expect(screen.getByText(C.model.capstan_numbers)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
  });

  it("still slips when wound to three turns, just enough stops it at three and a quarter, and at rest three hold", async () => {
    renderWithProviders(<CapstanPage />);
    await scene();
    for (let k = 0; k < 8; k += 1) press(C.play.more);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.out, { catch: "262 N", turns: "3.25" })));
    press(C.play.enough);
    const held = fill(C.play.status.holds, { turns: "3.25", hold: "121 N", hand: "200 N", friction: "19.8 kN" });
    await waitFor(() => expect(status()).toBe(held));
    // At rest three turns are enough again: the static coefficient holds where the sliding one did not stop.
    press(C.play.enough);
    const three = fill(C.play.status.holds, { turns: "3", hold: "180 N", hand: "200 N", friction: "19.8 kN" });
    await waitFor(() => expect(status()).toBe(three));
    expect(screen.getByRole("button", { name: C.play.enough })).toBeDisabled();
  });

  it("holds with three turns, runs when eased, and takes more than before to stop", async () => {
    renderWithProviders(<CapstanPage />);
    await scene();
    await setUp(5);
    const held = { turns: "3", hold: "180 N", hand: "200 N", friction: "19.8 kN" };
    await waitFor(() => expect(status()).toBe(fill(C.play.status.holds, held)));
    setSlider(C.play.hand, "170");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.out, { catch: "262 N", turns: "3.50" })));
    setSlider(C.play.hand, "200");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.out, { catch: "262 N", turns: "3.25" })));
    setSlider(C.play.hand, "270");
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.holds, { ...held, hand: "270 N", friction: "19.7 kN" })),
    );
  });

  it("hauls the load in round half a turn with Euler's third, and sets up his table", async () => {
    renderWithProviders(<CapstanPage />);
    await scene();
    await setUp(1);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.in, { hand: "2,850 N" })));
    await setUp(0);
    const table = { turns: "4.50", hold: "81 N", hand: "83.3 kN", friction: "916.7 kN" };
    await waitFor(() => expect(status()).toBe(fill(C.play.status.holds, table)));
  });

  it("chooses the wire rope on a steel bollard, and an own coefficient by its slider", async () => {
    renderWithProviders(<CapstanPage />);
    await scene();
    const pair = screen.getByRole("combobox", { name: C.play.pair });
    act(() => fireEvent.change(pair, { target: { value: "wire" } }));
    await waitFor(() => expect(sliderText(C.play.mu)).toMatch(/^0\.15\b/));
    setSlider(C.play.mu, "0.4");
    await waitFor(() => expect((pair as HTMLSelectElement).value).toBe("custom"));
  });

  it("previews the rope wound on, no controls", async () => {
    renderWithProviders(<CapstanPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
