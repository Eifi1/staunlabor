/**
 * The page "Catch the ruler" against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings and every equation explained; a whole run on a clock held by hand, with a press before the fall, one too soon
 * after it and a stick that falls through; the space bar; the click that ends a catching press; the model's settings; the
 * check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RulerdropPage, RulerdropPreview } from "./rulerdrop-page";

const X = E.rulerdrop;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const stick = () => screen.findByRole("img", { name: X.view_stick });
// The page's own line: the frame has a second status region, empty and for screen readers only.
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const says = () => screen.getByTestId("model-says").textContent;
const button = (name: string) => screen.getByRole("button", { name });
const patient = { timeout: 60_000 };

/** The page's clock, held by hand: the fall takes as long as the test says. */
let now = 0;
/** Begins a try by the button of that name, and waits until the stick is falling. */
const letFall = async (name: string) => {
  const begin = await waitFor(() => button(name), patient);
  act(() => fireEvent.click(begin));
  await waitFor(() => expect(screen.getByTestId("falling")).toBeInTheDocument(), patient);
};
const grabAfter = (ms: number) => {
  now += ms;
  act(() => {
    fireEvent.pointerDown(button(X.run.grab), { button: 0 });
  });
};

beforeEach(() => {
  mockExperiments();
  now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("catch the ruler", () => {
  it("draws the stick, the model and the clock, every equation explained", async () => {
    renderWithProviders(<RulerdropPage />);
    await stick();
    for (const name of [X.view_drop, X.view_chart, X.view_clock]) {
      expect(await screen.findByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(X.run.status.idle);
    expect(says()).toBe(
      `${fill(X.play.status.time_earth, { cm: "20.0", ms: "202" })} ${fill(X.play.status.gone, { note: "118" })}`,
    );
  });

  it("times five tries, two too early ones apart and one that fell through", { timeout: 180_000 }, async () => {
    renderWithProviders(<RulerdropPage />);
    await stick();
    act(() => fireEvent.click(button(X.run.ready)));
    // Before the hand opens.
    act(() => fireEvent.pointerDown(button(X.run.grab), { button: 0 }));
    expect(status()).toBe(X.run.status.early);
    // Within 110 ms of it.
    await letFall(X.run.next);
    grabAfter(100);
    expect(status()).toBe(X.run.status.early);
    await letFall(X.run.next);
    grabAfter(202);
    expect(status()).toBe(fill(X.run.status.caught, { cm: "20.0", ms: "202" }));
    expect(within(await stick()).getByTestId("reading")).toHaveTextContent("20.0 cm");
    await letFall(X.run.next);
    now += 500;
    await waitFor(() => expect(status()).toBe(X.run.status.through), patient);
    for (const ms of [240, 213, 227]) {
      await letFall(X.run.next);
      grabAfter(ms);
    }
    await waitFor(() => expect(status()).toBe(fill(X.run.status.done, { ms: "227", cm: "25.3" })), patient);
    expect(screen.getAllByTestId("try")).toHaveLength(5);
    expect(screen.getByTestId("mine")).toBeInTheDocument();
    expect(button(X.run.again)).toBeInTheDocument();
  });

  it("catches by the space bar, and the lifting finger does not begin the next try", { timeout: 180_000 }, async () => {
    renderWithProviders(<RulerdropPage />);
    await stick();
    await letFall(X.run.ready);
    now += 180;
    act(() => {
      fireEvent.keyDown(window, { code: "Space", key: " " });
    });
    expect(status()).toBe(fill(X.run.status.caught, { cm: "15.9", ms: "180" }));
    await letFall(X.run.next);
    grabAfter(200);
    // The finger stays down past the button's rest, and its click comes only then.
    const next = await waitFor(() => button(X.run.next), patient);
    act(() => fireEvent.click(next, { detail: 1 }));
    expect(button(X.run.next)).toBeInTheDocument();
    expect(status()).toBe(fill(X.run.status.caught, { cm: "19.6", ms: "200" }));
  });

  it("follows the reading, the banknote and the place", async () => {
    renderWithProviders(<RulerdropPage />);
    await stick();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.moon })));
    await waitFor(() =>
      expect(says()).toBe(
        `${fill(X.play.status.time_moon, { cm: "20.0", ms: "202", fallen: "3.3" })} ${fill(X.play.status.caught, { note: "291" })}`,
      ),
    );
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.earth })));
    setSlider(X.play.fell, "5");
    await waitFor(() =>
      expect(says()).toBe(
        [
          fill(X.play.status.time_earth, { cm: "5.0", ms: "101" }),
          fill(X.play.status.caught, { note: "118" }),
          X.play.status.early,
        ].join(" "),
      ),
    );
    setSlider(X.play.note, "100");
    await waitFor(() => expect(says()).toContain(fill(X.play.status.caught, { note: "101" })));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<RulerdropPage />);
    await stick();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(says()).toContain(fill(X.play.status.time_earth, { cm: "30.0", ms: "247" })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(says()).toContain(fill(X.play.status.caught, { note: "291" })));
  });

  it("previews the stick as it is caught, no controls", async () => {
    renderWithProviders(<RulerdropPreview paused />);
    expect(within(await stick()).getByTestId("reading")).toHaveTextContent("20.0 cm");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
