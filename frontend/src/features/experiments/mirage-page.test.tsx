/**
 * The floating image's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the coin's image floating in the
 * opening, moving the other way as the coin is moved, gone under the upper
 * mirror, sinking as the mirror is lifted, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MiragePage } from "./mirage-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const floats = (mm: string) => E.mirage.play.floats.replace("{{above}}", mm);
const sunk = (mm: string) => E.mirage.play.sunk.replace("{{below}}", mm);

describe("the floating image", () => {
  it("shows the coin's image floating 3.4 mm above the opening's edge, every equation explained", async () => {
    renderWithProviders(<MiragePage />);
    expect(await screen.findByRole("group", { name: E.mirage.section_view })).toBeInTheDocument();
    expect(await screen.findByText(floats("3.4"))).toBeInTheDocument();
    // Four in the model, four check cases.
    expect(legends()).toHaveLength(8);
  });

  it("moves the image the other way as the coin is moved, and loses it past 3.4 cm", async () => {
    renderWithProviders(<MiragePage />);
    const coin = await screen.findByRole("slider", { name: E.mirage.coin });
    for (let i = 0; i < 10; i++) fireEvent.keyDown(coin, { key: "ArrowRight" });
    expect(coin.getAttribute("aria-valuenow")).toBe("10");
    expect(await screen.findByText(floats("2.9"))).toBeInTheDocument();
    for (let i = 0; i < 5; i++) fireEvent.keyDown(coin, { key: "ArrowRight", shiftKey: true });
    expect(coin.getAttribute("aria-valuenow")).toBe("35");
    expect(await screen.findByText(E.mirage.play.none)).toBeInTheDocument();
  });

  it("sinks the image below the opening's edge as the upper mirror is lifted", async () => {
    renderWithProviders(<MiragePage />);
    await screen.findByRole("group", { name: E.mirage.section_view });
    setSlider(E.mirage.play.lift, "0.2");
    expect(await screen.findByText(sunk("0.6"))).toBeInTheDocument();
    setSlider(E.mirage.play.lift, "1");
    expect(await screen.findByText(sunk("15.6"))).toBeInTheDocument();
  });

  it("shows a second image in the opening with the mirror lifted 3.25 cm", async () => {
    renderWithProviders(<MiragePage />);
    await screen.findByRole("group", { name: E.mirage.section_view });
    setSlider(E.mirage.play.lift, "3.25");
    expect(await screen.findByText(E.mirage.play.second_above.replace("{{above}}", "1.5"))).toBeInTheDocument();
  });

  it("sets up the lifted mirror of the mirror-equation case", async () => {
    renderWithProviders(<MiragePage />);
    await screen.findByRole("group", { name: E.mirage.section_view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(4);
    fireEvent.click(buttons[3]);
    await waitFor(() => expect(sliderText(E.mirage.play.lift)).toContain("1"));
    expect(await screen.findByText(sunk("15.6"))).toBeInTheDocument();
  });
});
