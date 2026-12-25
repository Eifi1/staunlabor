/**
 * The page of the state that is sent, not copied, against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the laboratories, the results and the two charts,
 * every equation explained; a hundred atoms with the call and without it; a noisy pair; new
 * draws after a restart; the check cases' "Set it up"; the preview.
 *
 * Atoms are sent by the buttons, so no frame has to be waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TeleportationPage, TeleportationPreview } from "./teleportation-page";
import { useTried } from "./tried";

const M = E.teleportation;
const S = M.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The play's line under the controls. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) =>
  act(() =>
    fireEvent.click(within(screen.getByRole("radiogroup", { name: M.play.phone })).getByRole("radio", { name })),
  );
const scene = () => screen.findByRole("img", { name: M.view_scene });
const counted = (n: string, same: string) => fill(S.count, { n, same });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the state that is sent, not copied", () => {
  it("draws the laboratories, the results and the charts, every equation explained", async () => {
    renderWithProviders(<TeleportationPage />);
    const drawing = await scene();
    for (const name of [M.view_results, M.view_tilt]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // The laboratories stand in the background, which is folded until it is asked for.
    expect(screen.getByLabelText(M.view_labs)).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toContain(fill(S.perfect, {}));
    // Before an atom goes nothing is measured.
    expect(within(drawing).queryByText(M.scene.gone)).not.toBeInTheDocument();
  });

  it("sends a hundred states with the call, and none without it", async () => {
    renderWithProviders(<TeleportationPage />);
    await scene();
    press(M.play.one);
    await waitFor(() => expect(status()).toContain(counted("1", "1")));
    expect(within(await scene()).getByText(M.scene.gone)).toBeInTheDocument();
    press(M.play.again);
    await waitFor(() => expect(status()).not.toContain(counted("1", "1")));
    pick(M.play.without_call);
    await waitFor(() => expect(status()).toContain(fill(S.silent, { share: "50.0" })));
    press(M.play.hundred);
    await waitFor(() => expect(status()).toContain("Sent: 100"));
    expect(status()).not.toContain(counted("100", "100"));
    expect(within(await scene()).getByText(M.scene.no_call)).toBeInTheDocument();
    pick(M.play.with_call);
    press(M.play.hundred);
    await waitFor(() => expect(status()).toContain(counted("100", "100")));
  });

  it("counts the engine's first hundred atoms without the call: 48", async () => {
    renderWithProviders(<TeleportationPage />);
    await scene();
    pick(M.play.without_call);
    press(M.play.hundred);
    await waitFor(() => expect(status()).toContain(counted("100", "48")));
  });

  it("carries the state only in part with a noisy pair", async () => {
    renderWithProviders(<TeleportationPage />);
    await scene();
    setSlider(M.play.purity, "50");
    await waitFor(() => expect(status()).toContain(fill(S.better, { share: "75.0", limit: "66.7" })));
    setSlider(M.play.purity, "33");
    await waitFor(() => expect(status()).toContain(fill(S.no_better, { share: "66.5", limit: "66.7" })));
  });

  it("sets up the check cases, each with its state, its pair and its call", async () => {
    renderWithProviders(<TeleportationPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(M.play.tilt)).toMatch(/^110\b/));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(fill(S.silent, { share: "50.0" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain(fill(S.no_better, { share: "66.7", limit: "66.7" })));
  });

  it("previews the state on its way, no controls", async () => {
    renderWithProviders(<TeleportationPreview paused />);
    expect(within(await scene()).getByText(M.scene.gone)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
