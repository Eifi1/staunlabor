/**
 * The growth that levels off's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the flask, the course, the pace and
 * the trick's drawing, every equation explained; 9.9 units sown, full at the end;
 * a harvest of 89 that lasts and one of 90 that does not; the same harvest begun
 * early, which empties the flask; "As in 1913" setting Carlson's yeast back; more
 * sown than the flask holds; the check cases' "Set it up"; and the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the hours wait
 * for the Run button, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { YeastPage, YeastPreview } from "./yeast-page";

const P = E.yeast;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how much yeast there is and which way it goes. */
const status = () =>
  screen.getAllByRole("status").find((element) => /units|flask/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const flask = () => screen.findByRole("img", { name: P.view_flask });

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the growth that levels off", () => {
  it("draws the flask, the three charts and explains every equation, 9.9 units sown", async () => {
    renderWithProviders(<YeastPage />);
    await flask();
    for (const view of [P.view_course, P.view_pace, P.view_trick]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.play.status.start, { n: "9.9", doubled: "1.32" }));
    expect(sliderText(P.play.rate)).toMatch(/^0\.5355\b/);
    expect(screen.getByText(P.model.curve_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("is full at the end, where nothing grows any more", async () => {
    renderWithProviders(<YeastPage />);
    await flask();
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.full, { hour: "24.0", n: "665", share: "100.0" })));
    expect(screen.getByRole("button", { name: P.play.to_end })).toBeDisabled();
  });

  it("lasts with a harvest of 89 and runs empty with 90; “As in 1913” ends the harvest", async () => {
    renderWithProviders(<YeastPage />);
    await flask();
    setSlider(P.play.harvest, "89");
    press(P.play.to_end);
    await waitFor(() => expect(status()).toMatch(/That lasts: 338 are left/));
    setSlider(P.play.harvest, "90");
    await waitFor(() => expect(status()).toMatch(/at hour 122\.8 the flask is empty/));
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.empty, { empty: "122.8" })));
    press(P.play.as_1913);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.start, { n: "9.9", doubled: "1.32" })));
    expect(sliderText(P.play.harvest)).toMatch(/^0\b/);
  });

  it("empties the flask with a harvest of 50 begun at hour 4, which lasts begun at hour 5", async () => {
    renderWithProviders(<YeastPage />);
    await flask();
    setSlider(P.play.harvest, "50");
    setSlider(P.play.from, "4");
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.empty, { empty: "6.8" })));
    setSlider(P.play.from, "5");
    await waitFor(() => expect(status()).toMatch(/That lasts: 553 are left/));
  });

  it("dwindles to what the flask holds where more was sown", async () => {
    renderWithProviders(<YeastPage />);
    await flask();
    setSlider(P.play.capacity, "432");
    press(P.play.to_end);
    await waitFor(() => expect(status()).toMatch(/432 units, 100\.0 %/));
    setSlider(P.play.capacity, "100");
    setSlider(P.play.start, "200");
    press(P.play.as_1913);
    await waitFor(() => expect(sliderText(P.play.capacity)).toMatch(/^665\b/));
  });

  it("sets up Carlson's best hour and the harvest of 50", async () => {
    renderWithProviders(<YeastPage />);
    await flask();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(P.play.status.slowing, { hour: "8.0", n: "348", grown: "89" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() =>
      expect(status()).toBe(
        fill(P.play.status.lasting, { hour: "48.0", n: "553", taken: "50", grown: "50", settles: "553" }),
      ),
    );
  });

  it("previews the flask, no controls", async () => {
    renderWithProviders(<YeastPreview paused />);
    expect(await flask()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
