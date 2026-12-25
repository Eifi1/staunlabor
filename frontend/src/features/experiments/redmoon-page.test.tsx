/**
 * The page of every sunset on the moon against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the four drawings, every
 * equation explained and the red moon the page opens on; the earth without
 * air; Pinatubo's dust; the clouds that hide the shadow's middle and those
 * that leave the moon black; the moon on its way out of the shadow; the check
 * cases' "Set it up"; and the preview.
 *
 * The moon stands still here (the test asks for reduced motion).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RedmoonPage, RedmoonPreview } from "./redmoon-page";

const P = E.redmoon;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const moon = () => screen.findByRole("img", { name: P.view_moon });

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

describe("every sunset on the moon", () => {
  it("opens on the red moon, with its four drawings and every equation explained", async () => {
    renderWithProviders(<RedmoonPage />);
    await moon();
    for (const name of [P.view_earth, P.view_chart, P.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.total, { times: "42,000", red: "940" });
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("leaves the moon black without the earth's air", async () => {
    renderWithProviders(<RedmoonPage />);
    await moon();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.air_without })));
    await said(S.black_airless);
    expect(screen.getAllByText(P.play.none)).toHaveLength(2);
    expect(screen.getByRole("slider", { name: P.play.dust })).toBeDisabled();
  });

  it("darkens the moon with Pinatubo's dust, and hides its middle and then all of it with clouds", async () => {
    renderWithProviders(<RedmoonPage />);
    await moon();
    setSlider(P.play.dust, "0.149");
    await said(S.total, { times: "4,200,000", red: "1,200" });
    setSlider(P.play.dust, "0");
    setSlider(P.play.miss, "0");
    setSlider(P.play.cloud, "5");
    await said(S.total_hidden, { times: "200,000" });
    setSlider(P.play.cloud, "12");
    await said(S.black_clouds);
  });

  it("takes the moon out of the umbra, through the penumbra and into full light", async () => {
    renderWithProviders(<RedmoonPage />);
    await moon();
    setSlider(P.play.hours, "1.2");
    await said(S.partial, { times: "17" });
    setSlider(P.play.hours, "2.2");
    await said(S.penumbral, { left: "84" });
    setSlider(P.play.hours, "3");
    await said(S.out);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<RedmoonPage />);
    await moon();
    setSlider(P.play.hours, "3");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The fifth is the earth without air, the last the clear air again, the moon in the shadow's middle.
    act(() => fireEvent.click(buttons[4]));
    await said(S.black_airless);
    act(() => fireEvent.click(buttons[5]));
    await said(S.total, { times: "67,000", red: "5,500" });
  });

  it("begins again before the shadow, and previews without controls", async () => {
    const page = renderWithProviders(<RedmoonPage />);
    await moon();
    press("Start again");
    await said(S.out);
    page.unmount();
    renderWithProviders(<RedmoonPreview paused />);
    await moon();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
