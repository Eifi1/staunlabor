/**
 * The page "Six arms from one grain of ice" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): its drawings, every equation explained; a flake grown to
 * the edge with a true sentence; the weather changed; uneven air and another draw of it; dry air;
 * the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SnowflakePage, SnowflakePreview } from "./snowflake-page";
import { useTried } from "./tried";

const M = E.snowflake;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(statuses()).toContain(lines.join(" ")), { timeout: 60_000 });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const flake = () => screen.findByRole("img", { name: M.view_flake });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const counted = (ice: string, steps: string) => fill(S.counted, { ice, steps });
const alike = (arm: string) => fill(S.alike, { arm });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the snowflake grown cell by cell", () => {
  it(
    "draws its views, explains every equation, and grows a fern with six arms alike",
    { timeout: 180_000 },
    async () => {
      renderWithProviders(<SnowflakePage />);
      await flake();
      for (const name of [M.view_reach, M.view_corner]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
      // Two in the model, two in how it is computed, five check cases.
      expect(legends()).toHaveLength(9);
      press(M.play.finish);
      await says(counted("1,831", "1,011"), alike("48"), S.done);
      expect(tile(M.play.share)).toContain("100");
      expect(screen.getByRole("button", { name: M.play.finish })).toBeDisabled();
      expect(screen.getByRole("button", { name: M.play.other_air })).toBeDisabled();
      // Done, more from above and below grows the next flake, a broad one.
      choose(M.play.much);
      press(M.play.finish);
      await says(counted("5,515", "333"), alike("48"), S.done);
      press("Start again");
      await says(S.grain);
    },
  );

  it("tells the arms apart in uneven air, and draws another air", { timeout: 180_000 }, async () => {
    renderWithProviders(<SnowflakePage />);
    await flake();
    act(() => setSlider(M.play.uneven, 20));
    press(M.play.finish);
    await says(counted("1,792", "973"), fill(S.unlike, { low: "45", high: "48", share: "69" }), S.done);
    press(M.play.other_air);
    press(M.play.finish);
    await says(counted("1,797", "969"), fill(S.unlike, { low: "45", high: "48", share: "67" }), S.done);
  });

  it("grows a full hexagon in dry air", { timeout: 180_000 }, async () => {
    renderWithProviders(<SnowflakePage />);
    await flake();
    choose(M.play.much);
    act(() => setSlider(M.play.vapour, 0));
    press(M.play.finish);
    await says(counted("7,057", "960"), fill(S.hexagon, { arm: "48" }), S.done);
  });

  it("sets up a check's air and its steps at a press", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<SnowflakePage />);
    await flake();
    const cards = screen.getAllByRole("button", { name: "Set it up" });
    expect(cards).toHaveLength(5);
    act(() => fireEvent.click(cards[1]));
    await says(counted("331", "200"), fill(S.hexagon, { arm: "10" }));
    act(() => fireEvent.click(cards[4]));
    await says(counted("2,233", "95"), alike("48"), S.done);
    act(() => fireEvent.click(cards[0]));
    await says(S.grain);
  });

  it("previews a growing flake", async () => {
    renderWithProviders(<SnowflakePreview paused />);
    await flake();
  });
});
