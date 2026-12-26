/**
 * The page of the hundred-year flood against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; other years, a higher house, a river that rises, other rivers, another record; a check case's
 * "Set it up"; the preview.
 *
 * Nothing moves until it is started, so no frame is waited for; the run itself is the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { HundredfloodPage, HundredfloodPreview } from "./hundredflood-page";
import { band, outlook, street } from "./simulate/hundredflood";

const X = E.hundredflood;
const P = X.play;
const START = { period: 100, years: 30, drift: 0, measured: 21, seed: 3 };
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const drawn = () => screen.findByRole("img", { name: X.street.view });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
/** What the page must say of the houses after all their years. */
function lineOf(setup: typeof START) {
  const times = street(setup).map((house) => house.length);
  return fill(X.status.after, {
    year: String(setup.years),
    wet: String(times.filter((n) => n > 0).length),
    again: String(times.filter((n) => n > 1).length),
    expected: formatNumber(100 * (1 - outlook(setup).never), 1, "en"),
  });
}
const captionOf = (measured: number) => {
  const [low, high] = band(100, measured).map((flow) => formatNumber(flow, 0, "en"));
  return plain(fill(X.record.caption, { measured: String(measured), low, high }));
};

beforeEach(() => {
  mockExperiments();
});

describe("the hundred-year flood", () => {
  it("opens before the first year, with what to expect, every equation explained", async () => {
    const { container } = renderWithProviders(<HundredfloodPage />);
    expect(await drawn()).toBeInTheDocument();
    await says(fill(X.status.before, { years: "30", expected: "26.0" }));
    expect(screen.getByRole("img", { name: X.record.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.century.view })).toBeInTheDocument();
    expect(plain(container.textContent)).toContain(captionOf(21));
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("shows all the years at once when a slider moves", async () => {
    renderWithProviders(<HundredfloodPage />);
    await drawn();
    setSlider(P.years, 100);
    await says(lineOf({ ...START, years: 100 }));
    setSlider(P.drift, 5);
    await says(lineOf({ ...START, years: 100, drift: 5 }));
  });

  it("takes other rivers", async () => {
    renderWithProviders(<HundredfloodPage />);
    await drawn();
    press(P.next);
    await says(lineOf({ ...START, seed: 4 }));
  });

  it("narrows the band of the readings with a longer record, and leaves the houses alone", async () => {
    const { container } = renderWithProviders(<HundredfloodPage />);
    await drawn();
    setSlider(X.record.slider, 150);
    await waitFor(() => expect(plain(container.textContent)).toContain(captionOf(150)));
    await says(fill(X.status.before, { years: "30", expected: "26.0" }));
  });

  it("sets up a check case: the river that rises for a hundred years", async () => {
    renderWithProviders(<HundredfloodPage />);
    await drawn();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(lineOf({ ...START, years: 100, drift: 3.57 }));
    expect(sliderText(P.drift)).toMatch(/3\.57/);
  });

  it("previews the houses, no controls", async () => {
    renderWithProviders(<HundredfloodPreview paused />);
    expect(await drawn()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
