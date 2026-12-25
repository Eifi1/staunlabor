/**
 * The page of the positive test, its start the real engine's (`src/test/experiments.ts`): the crowd, the curve and the
 * arrows, every equation explained; the start's thirteen alarms; a frequent illness, even odds, a second test, a test
 * without a false alarm; the spam filter and back; the check cases' "Set it up"; the testing on faked frames; the
 * preview.
 *
 * But for the one with the frames, the tests ask for reduced motion: the page then opens with all thousand tested.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BayestestPage, BayestestPreview } from "./bayestest-page";

const T = E.bayestest;
const ILL = T.words.illness;
const MAIL = T.words.mail;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders. */
const status = () => document.querySelector("p[role=status]");
const says = (...lines: string[]) => waitFor(() => expect(status()).toHaveTextContent(lines.join(" ")));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const crowd = () => screen.findByRole("img", { name: T.view_crowd });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

const reducedMotion = () =>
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

/** Steps the browser's frames by hand: `run(n)` plays `n` frames, 20 ms each. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (count: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 20;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("positive, and mostly healthy still", () => {
  it("draws the crowd, the curve and the arrows, and explains every equation", async () => {
    reducedMotion();
    renderWithProviders(<BayestestPage />);
    await crowd();
    for (const name of [T.view_curve, T.view_arrows]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Three in the model, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    for (const line of [T.model.answer, T.model.mail, T.computed.left_out, T.sweet.survey])
      expect(screen.getByText(line, { exact: false })).toBeInTheDocument();
  });

  it("starts with thirteen alarms, three of them right", async () => {
    reducedMotion();
    renderWithProviders(<BayestestPage />);
    await crowd();
    await says(fill(ILL.count_1, { alarms: "13", right: "3" }), fill(T.status.wrong, { p: "23.0" }));
    expect(screen.getByTestId("right")).toHaveTextContent(fill(ILL.right, { n: "3" }));
    expect(screen.getByTestId("wrong")).toHaveTextContent(fill(ILL.wrong, { n: "10" }));
    expect(tile(T.figures.all_right)).toContain("99.0");
    expect(tile(ILL.quiet_right)).toContain("99.9970");
    expect(tile(T.figures.factor)).toContain("99.0");
  });

  it("is worth more where the illness is frequent, and always right without a false alarm", async () => {
    reducedMotion();
    renderWithProviders(<BayestestPage />);
    await crowd();
    setSlider(ILL.sensitivity, "80");
    await says(fill(ILL.count_1, { alarms: "12", right: "2" }));
    expect(sliderText(ILL.sensitivity)).toMatch(/^80/);
    setSlider(ILL.specificity, "100");
    await says(fill(ILL.count_1, { alarms: "2", right: "2" }), T.status.always);
    expect(tile(T.figures.factor)).toContain(T.figures.no_factor);
  });

  it("turns the doubt round with a second test", async () => {
    reducedMotion();
    renderWithProviders(<BayestestPage />);
    await crowd();
    choose(T.play.tests_2);
    await says(fill(ILL.count_2, { alarms: "3", right: "3" }), fill(T.status.right, { p: "96.7" }));
    expect(screen.getByText(ILL.key.once)).toBeInTheDocument();
  });

  it("sorts mail with the same sum, and comes back to people", async () => {
    reducedMotion();
    renderWithProviders(<BayestestPage />);
    await crowd();
    choose(T.play.kinds.mail);
    await says(fill(MAIL.count_1, { alarms: "466", right: "460" }), fill(T.status.right, { p: "98.8" }));
    expect(screen.queryByRole("radio", { name: T.play.tests_2 })).not.toBeInTheDocument();
    choose(T.play.kinds.illness);
    await says(fill(ILL.count_1, { alarms: "13", right: "3" }));
  });

  it("sets up the even odds and the question from Boston", async () => {
    reducedMotion();
    renderWithProviders(<BayestestPage />);
    await crowd();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(fill(ILL.count_1, { alarms: "20", right: "10" }), fill(T.status.half, { p: "50.0" }));
    act(() => fireEvent.click(buttons[0]));
    await says(fill(ILL.count_1, { alarms: "51", right: "1" }), fill(T.status.wrong, { p: "2.0" }));
  });

  it("tests one after another, to the last of the thousand", async () => {
    const run = frames();
    renderWithProviders(<BayestestPage />);
    await waitFor(() => {
      run(1);
      expect(screen.getByRole("img", { name: T.view_crowd })).toBeInTheDocument();
    });
    run(100);
    const [before, after] = T.status.running.split("{{n}}");
    expect(status()?.textContent?.startsWith(before)).toBe(true);
    expect(status()).toHaveTextContent(after.split("{{alarms}}")[0].trim());
    run(500);
    expect(status()).toHaveTextContent(fill(ILL.count_1, { alarms: "13", right: "3" }));
  });

  it("previews the crowd, no controls", async () => {
    renderWithProviders(<BayestestPreview paused />);
    expect(await crowd()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
