/**
 * The page of the gas that condenses against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the warm cloud at the start,
 * half of it and most of it in the lowest state; more atoms and a wider trap; the cooling run to its
 * end and back; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CondensatePage, CondensatePreview } from "./condensate-page";

const X = E.condensate;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Every status region's words together: the frame may have one of its own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
/** Types `value` into a slider's number: a logarithmic track counts in its own steps. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("when all atoms do the same", () => {
  it("draws the cloud, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<CondensatePage />);
    const view = await scene();
    for (const name of [X.view_chart, X.view_room]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.cloud, { nk: "400", ground: "0.7" }));
    expect(within(view).getByText(X.scene.none)).toBeInTheDocument();
  });

  it("fills the lowest state below the threshold", async () => {
    renderWithProviders(<CondensatePage />);
    const view = await scene();
    typeIn(`${X.play.temperature} (nK)`, "260");
    await waitFor(() => expect(status()).toContain(fill(S.some, { nk: "260", share: "22" })));
    typeIn(`${X.play.temperature} (nK)`, "150");
    const most = fill(S.most, { nk: "150", share: "84", atoms: "40,000", ordinary: "7.8" });
    await waitFor(() => expect(status()).toContain(most));
    expect(within(view).getByText(fill(X.scene.share, { share: "84" }))).toBeInTheDocument();
  });

  it("begins earlier with more atoms and later in a wider trap", async () => {
    renderWithProviders(<CondensatePage />);
    await scene();
    typeIn(X.play.atoms, "1000000");
    await waitFor(() => expect(status()).toContain("89 %"));
    setSlider(X.play.trap, "50");
    await waitFor(() => expect(status()).toContain(S.cloud.split("{{nk}}")[1].split("{{ground}}")[0]));
  });

  it("cools until nearly all share it, and starts again warm", { timeout: 180_000 }, async () => {
    renderWithProviders(<CondensatePage />);
    await scene();
    typeIn(`${X.play.temperature} (nK)`, "31");
    await waitFor(() => expect(sliderText(X.play.temperature)).toMatch(/^31\b/));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Run" })));
    await waitFor(() => expect(sliderText(X.play.temperature)).toMatch(/^29\b/), { timeout: 60_000 });
    expect(status()).toContain("99.8 %");
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(Number.parseInt(sliderText(X.play.temperature) ?? "", 10)).toBeGreaterThan(300));
  });

  it("sets a check case up, its atoms and its temperature", async () => {
    renderWithProviders(<CondensatePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(X.play.atoms)).toMatch(/^1,?000\b/));
    expect(sliderText(X.play.temperature)).toMatch(/^42\b/);
    expect(status()).toContain("81 %");
  });

  it("previews the cooling cloud, without a control", async () => {
    renderWithProviders(<CondensatePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
