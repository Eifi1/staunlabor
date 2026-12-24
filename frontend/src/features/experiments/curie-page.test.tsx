/**
 * The wheel turned by heat's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the wheel and the trick's drawing,
 * every equation explained; the page's gadolinium ring turning at 29.5 rpm;
 * the nickel ring in its flame at 45.4 rpm and creeping at 580 °C; no heat, no
 * turn; the check cases' "Set it up"; and the preview.
 */
import { describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CuriePage, CuriePreview } from "./curie-page";

const C = E.curie;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: whether the wheel stands, creeps or turns. */
const status = () =>
  screen.getAllByRole("status").find((element) => (element.textContent ?? "").startsWith("The wheel"))?.textContent;
const scene = () => screen.findByRole("img", { name: C.view_scene });

describe("the wheel turned by heat", () => {
  it("draws the wheel and the trick, every equation explained, the gadolinium ring at 29.5 rpm", async () => {
    mockExperiments();
    renderWithProviders(<CuriePage />);
    await scene();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.gadolinium, { rpm: "29.5", in: "35.5", out: "35.8" })),
    );
    expect(screen.getByText(C.model.speed_numbers)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(C.trick.nickel, { n: "45.4" }))).toBeInTheDocument();
  });

  it("nickel in a flame of 700 °C turns at 45.4 rpm, and at 580 °C it only creeps", async () => {
    mockExperiments();
    renderWithProviders(<CuriePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.play.metal_nickel })));
    await waitFor(() => expect(status()).toBe(fill(C.play.status.nickel, { rpm: "45.4", in: "303.4", out: "305.1" })));
    setSlider(C.play.flame, "580");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.creeps, { min: "3", out: "352" })));
  });

  it("water no warmer than the room turns nothing", async () => {
    mockExperiments();
    renderWithProviders(<CuriePage />);
    await scene();
    setSlider(C.play.water, "20");
    await waitFor(() => expect(status()).toBe(C.play.status.still));
  });

  it("sets up Kishore's 22 °C room and the nickel's case", async () => {
    mockExperiments();
    renderWithProviders(<CuriePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.gadolinium, { rpm: "27.3", in: "35.9", out: "36.2" })),
    );
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(C.play.status.nickel, { rpm: "45.4", in: "303.4", out: "305.1" })));
  });

  it("previews the wheel turning, no controls", async () => {
    mockExperiments();
    renderWithProviders(<CuriePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
