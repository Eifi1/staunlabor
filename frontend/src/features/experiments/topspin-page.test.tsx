/**
 * The page of the ball that drops into the court, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): both drawings and every equation explained; the start's shot in and the same one out without
 * spin; the harder shot; backspin; the net; the grass; a check case's "Set it up"; a shot flown at half speed; and the
 * preview.
 *
 * All but the flown shot is read for a reader who asked for reduced motion, for whom the shot stands complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TopspinPage, TopspinPreview } from "./topspin-page";
import { useTried } from "./tried";

const K = E.topspin;
const S = K.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text);
/** The play's line under the sliders, among the page's other live regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join("\n");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const court = () => screen.findByRole("img", { name: K.view_court });
const calm = (query: string) => ({
  matches: query === "(prefers-reduced-motion: reduce)",
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", calm);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the ball that drops into the court", () => {
  it("draws the court and the angles, every equation explained, the start's shot in", async () => {
    renderWithProviders(<TopspinPage />);
    await court();
    expect(screen.getByRole("img", { name: K.view_window })).toBeInTheDocument();
    expect(screen.getByLabelText(K.view_trick)).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.in, { m: "4.4" }));
    expect(status()).toContain(fill(S.plain_long, { m: "2.3" }));
  });

  it("goes out without spin and comes in again harder, with more topspin", async () => {
    renderWithProviders(<TopspinPage />);
    await court();
    press(K.play.no_spin);
    expect(sliderText(K.play.spin)).toMatch(/^0/);
    expect(status()).toContain(fill(S.long, { m: "2.3" }));
    expect(status()).toContain(S.still);
    press(K.play.hard);
    expect(sliderText(K.play.speed)).toMatch(/^144/);
    expect(status()).toContain(fill(S.in, { m: "2.8" }));
    expect(status()).toContain(fill(S.plain_long, { m: "7.5" }));
  });

  it("flies farther with backspin, and into the net hit level", async () => {
    renderWithProviders(<TopspinPage />);
    await court();
    setSlider(K.play.spin, "-20");
    expect(status()).toContain(fill(S.long, { m: "5.8" }));
    setSlider(K.play.angle, "0");
    expect(status()).toContain(S.net);
    expect(status()).toContain(S.plain_net);
  });

  it("bounces lower on grass", async () => {
    const { container } = renderWithProviders(<TopspinPage />);
    await court();
    // The height of the drawn way after the bounce, not the higher one reckoned without the air.
    const kicks = (metres: string) => new RegExp(`${K.play.kick_tile}\\s*${metres.replace(".", "\\.")}\\s*m`);
    expect(container.textContent).toMatch(kicks("1.0"));
    act(() => fireEvent.click(screen.getByRole("radio", { name: K.play.grass })));
    await waitFor(() =>
      expect(container.textContent).toContain(fill(K.play.after_note, { before: "63", plain: "42" })),
    );
    expect(container.textContent).toMatch(kicks("0.7"));
  });

  it("sets up a check case's shot", async () => {
    renderWithProviders(<TopspinPage />);
    await court();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(K.play.spin)).toMatch(/^20/));
    expect(sliderText(K.play.angle)).toMatch(/^9/);
    expect(status()).toContain(S.in.split("{{m}}")[0]);
  });

  it("flies on its own where motion is welcome", { timeout: 180_000 }, async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ ...calm(query), matches: false }));
    renderWithProviders(<TopspinPage />);
    const scene = await court();
    await waitFor(() => expect(scene.textContent).toMatch(/0\.[2-9]\ss/), { timeout: 60_000 });
  });

  it("previews the shot, no controls", async () => {
    renderWithProviders(<TopspinPreview paused />);
    expect(await court()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
