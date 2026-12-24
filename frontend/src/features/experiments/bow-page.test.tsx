/**
 * The bow's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; the three bows; a weak bow that shoots short of the javelin; the
 * check cases' "Set it up"; the shot, which moves the arrow; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BowPage, BowPreview } from "./bow-page";
import { useTried } from "./tried";

const B = E.bow;
const STATUS = B.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: B.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the bow", () => {
  it("draws the bow, the three curves, the flight and the trick, every equation explained", async () => {
    renderWithProviders(<BowPage />);
    await scene();
    for (const name of [B.view_draw, B.view_flight, B.view_mass]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(STATUS.far, { push: "13", speed: "61", range: "231" }));
  });

  it("shoots farther with the compound bow, and short of the javelin with a weak pull and a heavy arrow", async () => {
    renderWithProviders(<BowPage />);
    await scene();
    pick(B.play.kind_compound);
    await says(fill(STATUS.far, { push: "15", speed: "69", range: "272" }));
    pick(B.play.kind_longbow);
    setSlider(B.play.force, "60");
    setSlider(B.play.draw, "30");
    setSlider(B.play.mass, "60");
    await says(fill(STATUS.short, { push: "29", speed: "17", range: "28" }));
  });

  it("sets up its check cases, the timed recurve and Kooi's longbow", async () => {
    renderWithProviders(<BowPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(5);
    act(() => fireEvent.click(buttons()[0]));
    await waitFor(() => expect(sliderText(B.play.mass)).toMatch(/^18\.1/));
    expect(sliderText(B.play.force)).toMatch(/^130/);
    act(() => fireEvent.click(buttons()[4]));
    await waitFor(() => expect(screen.getByRole("radio", { name: B.play.kind_longbow })).toBeChecked());
    expect(sliderText(B.play.force)).toMatch(/^275/);
  });

  it("moves the hand and then the arrow once it shoots", async () => {
    renderWithProviders(<BowPage />);
    await scene();
    const drawn = screen.getByTestId("arrow").getAttribute("x1");
    act(() => fireEvent.click(screen.getByRole("button", { name: B.play.shoot })));
    await waitFor(() => expect(screen.getByTestId("arrow").getAttribute("x1")).not.toBe(drawn), { timeout: 60_000 });
  }, 180_000);

  it("previews the bow without a button", async () => {
    renderWithProviders(<BowPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
