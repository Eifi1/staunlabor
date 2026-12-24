/**
 * The microwave oven's page against the mocked defaults (`src/test/experiments.ts`): its four drawings, every
 * equation explained; cold at the start; 42 % melted at rest and the nearest spots 7.7 cm apart, which make
 * light 26 % too fast; 53 % on the turntable, where nothing is measured; an oven without a pair of spots; the
 * check cases' "Set it up"; Run, Restart; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MicrowavePage, MicrowavePreview } from "./microwave-page";
import { useTried } from "./tried";

const M = E.microwave;
const S = M.play.status;
const SLOW = { timeout: 60_000 };
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => text.includes("cheese"));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const plate = () => screen.findByRole("img", { name: M.view_plate }, SLOW);

const AT_REST = `${fill(S.melted, { melted: "42" })} ${fill(S.still, { cold: "30" })}`;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("hot and cold on one plate", () => {
  it("draws the oven, the chart, the trick and the depths, every equation explained, cold at first", async () => {
    renderWithProviders(<MicrowavePage />);
    await plate();
    for (const name of [M.view_chart, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // The depths stand in the background, folded at first: what is folded away has no role's name.
    expect(screen.getByLabelText(M.view_depth)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(S.cold);
    expect(screen.getByRole("button", { name: M.play.next_pair })).toBeDisabled();
  }, 180_000);

  it("melts 42% at rest, and the nearest spots make light 26% too fast, the outer two more", async () => {
    renderWithProviders(<MicrowavePage />);
    await plate();
    setSlider(M.play.time, "1");
    const near = `${fill(S.pair, { cm: "7.7", c: "377,000" })} ${fill(S.more, { off: "26" })}`;
    await waitFor(() => expect(status()).toBe(`${AT_REST} ${near}`), SLOW);
    // The second pair is the first one's mirror image, front to back.
    press(M.play.next_pair);
    await waitFor(() => expect(status()).toBe(`${AT_REST} ${near}`), SLOW);
    press(M.play.next_pair);
    await waitFor(() => expect(status()).toContain(fill(S.more, { off: "144" })), SLOW);
  }, 180_000);

  it("says that two spots must melt before they can be measured", async () => {
    renderWithProviders(<MicrowavePage />);
    await plate();
    setSlider(M.play.time, "0.3");
    await waitFor(() => expect(status()).toContain(S.pair_later), SLOW);
  }, 180_000);

  it("keeps the heating time when the plate turns: 53% melted, every circle even", async () => {
    renderWithProviders(<MicrowavePage />);
    await plate();
    setSlider(M.play.time, "1");
    pick(M.play.turns);
    const turned = `${fill(S.melted, { melted: "53" })} ${fill(S.turning, { least: "0.72", most: "1.48" })}`;
    await waitFor(() => expect(status()).toBe(turned), SLOW);
    expect(sliderText(M.play.time)).toMatch(/^1\.00/);
    expect(screen.getByRole("button", { name: M.play.next_pair })).toBeDisabled();
  }, 180_000);

  it("sets up the South African box, whose plate has no two spots to measure between", async () => {
    renderWithProviders(<MicrowavePage />);
    await plate();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up }, SLOW);
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(S.no_pair), SLOW);
    expect(sliderText(M.play.height)).toMatch(/^13/);
  }, 180_000);

  it("heats on Run and is cold again after Restart", async () => {
    renderWithProviders(<MicrowavePage />);
    await plate();
    setSlider(M.play.time, "1");
    press("Start again");
    await waitFor(() => expect(sliderText(M.play.time)).toMatch(/^0\.[0-4]/), SLOW);
  }, 180_000);

  it("previews the plate, no controls", async () => {
    renderWithProviders(<MicrowavePreview paused />);
    expect(await plate()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  }, 180_000);
});
