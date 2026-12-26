/**
 * The page of hydrogen's whisper against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the start's arms; the three buttons; the sliders and every status line; the map in
 * visible light; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HydrogenlinePage, HydrogenlinePreview } from "./hydrogenline-page";

const X = E.hydrogenline;
const P = X.play;

const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const map = () => screen.findByRole("img", { name: X.view_map });
const press = (name: string) => act(() => void fireEvent.click(screen.getByRole("button", { name })));
const field = (name: string) => screen.getByRole("textbox", { name });
/** Types a value into a slider's number field. */
const type = (name: string, value: string) =>
  act(() => {
    fireEvent.change(field(name), { target: { value } });
    fireEvent.blur(field(name));
  });
const DIRECTION = `${P.longitude} (°)`;
const SPEED = `${P.speed} (km/s)`;
const ROTATION = `${P.rotation} (km/s)`;
const one = (distance: string) => plain(P.status.one.replace("{{distance}}", distance));
const two = (near: string, far: string) => plain(P.status.two.replace("{{near}}", near).replace("{{far}}", far));

beforeEach(() => {
  mockExperiments();
});

describe("where the hydrogen is that a telescope hears", () => {
  it("opens on the Outer Arm, three arms in a row, three drawings, every equation explained", async () => {
    renderWithProviders(<HydrogenlinePage />);
    await map();
    for (const name of [X.view_wave, X.view_speeds]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(one("12.9"));
    const arms = screen.getAllByRole("listitem").map((item) => plain(item.textContent));
    for (const [arm, distance, speed] of [
      [P.arms.perseus, "10.2", "3"],
      [P.arms.outer, "12.9", "-32"],
      [P.arms.scutum, "20.4", "-91"],
    ]) {
      const says = plain(P.crossing).replace("{{arm}}", arm).replace("{{distance}}", distance);
      expect(arms.map((text) => text.replace("−", "-"))).toContain(says.replace("{{speed}}", speed));
    }
  });

  it("sets the three examples of its buttons", async () => {
    renderWithProviders(<HydrogenlinePage />);
    await map();
    press(P.presets.two);
    expect(status()).toContain(two("2.6", "11.5"));
    expect(field(DIRECTION)).toHaveValue("30");
    press(P.presets.outward);
    expect(status()).toContain(one("2.5"));
    press(P.presets.still);
    expect(status()).toContain(plain(P.status.still));
    expect(field(ROTATION)).toHaveValue("0");
    press(P.presets.two);
    expect(field(ROTATION)).toHaveValue("236");
  });

  it("says so where the speed tells no place, where nothing has it, and where the gas is around us", async () => {
    renderWithProviders(<HydrogenlinePage />);
    await map();
    type(DIRECTION, "180");
    expect(status()).toContain(plain(P.status.across));
    type(DIRECTION, "90");
    type(ROTATION, "9");
    expect(status()).toContain(plain(P.status.slow));
    type(ROTATION, "236");
    type(DIRECTION, "120");
    type(SPEED, "30");
    expect(status()).toContain(plain(P.status.none));
    // Faster than any circle in this direction, and still bright: the jostling smears the gas over.
    type(DIRECTION, "30");
    type(SPEED, "125");
    expect(status()).toContain(plain(P.status.smeared));
    type(DIRECTION, "120");
    type(SPEED, "0");
    expect(status()).toContain(plain(P.status.here));
    type(SPEED, "999");
    expect(field(SPEED)).toHaveValue("220");
  });

  it("shows how far visible light would get", async () => {
    renderWithProviders(<HydrogenlinePage />);
    const drawing = await map();
    expect(drawing.querySelector("radialGradient")).toBeNull();
    act(() => void fireEvent.click(screen.getByRole("radio", { name: P.seen_light })));
    expect(drawing.querySelector("radialGradient")).not.toBeNull();
    expect(screen.getByText(P.map_caption.light)).toBeInTheDocument();
  });

  it("sets a check case up", async () => {
    renderWithProviders(<HydrogenlinePage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => void fireEvent.click(buttons[3]));
    expect(status()).toContain(two("2.6", "11.5"));
  });

  it("previews the map alone, no controls", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<HydrogenlinePreview paused />);
      expect(await map()).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
