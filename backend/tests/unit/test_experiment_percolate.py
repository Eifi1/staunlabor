"""When the water gets through: the wet pores against a flood of its own, the flow against Kirchhoff's rule and against every layer
of two and three cells counted, the bounds, the checks, and every figure the page's texts state."""

from __future__ import annotations

import itertools
import json
import math
import random
from dataclasses import replace
from pathlib import Path
from statistics import pstdev

import pytest

from staunlabor.domain.checks.percolate import CASES
from staunlabor.domain.experiments import percolation as rock

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/percolate"
PAGE = rock.Setup()

# Watson and Leath 1974, the abstract: the mesh's crossings a side, and its exponent with the error.
MESH_SIDE = 137
MESH_EXPONENT = (1.38, 0.12)
# Grassberger 1998: the largest side he computed, and the layers of 16 x 16 in his table 1.
LARGEST_SIDE = 4096
LAYERS_OF_16 = 152_900_000


def _shown(setup: rock.Setup) -> rock.Figures:
    cells = rock.layer(setup)
    return rock.figures(setup.side, cells, rock.soak(setup.side, cells), rock.stream(setup.side, cells))


def _near(side: int, i: int) -> list[int]:
    r, c = divmod(i, side)
    return [
        a * side + b for a, b in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)) if 0 <= a < side and 0 <= b < side
    ]


@pytest.fixture(scope="module")
def leaking() -> tuple[tuple[bool, ...], rock.Soak, rock.Stream]:
    """The page's layer at 60 %."""
    cells = rock.layer(replace(PAGE, open=0.6))
    return cells, rock.soak(40, cells), rock.stream(40, cells)


def test_a_pore_gets_wet_exactly_when_it_is_joined_to_the_top_a_step_after_its_first_neighbour() -> None:
    for seed in range(20):
        cells = rock.layer(rock.Setup(0.62, 15, seed))
        found = rock.soak(15, cells)
        times = [0 if i < 15 and cells[i] else math.inf for i in range(225)]
        for _ in range(225):
            for i in range(225):
                if cells[i] and i >= 15:
                    times[i] = min([times[i], *(times[j] + 1 for j in _near(15, i))])
        assert [t if t < math.inf else -1 for t in times] == list(found.times)
        assert found.steps == max((t for t in found.times), default=-1) + 1
        assert found.through == any(t >= 0 for t in found.times[210:])


def test_what_flows_into_a_pore_flows_out_of_it_and_every_row_passes_the_whole() -> None:
    dice = random.Random(3)
    for side in (3, 8):
        for _ in range(15):
            cells = [dice.random() < 0.7 for _ in range(side**2)]
            flow = rock.stream(side, cells)
            # By relaxation, a method of its own: each pressure the mean of its neighbours'.
            wet = rock.soak(side, cells).times
            p = [0.5 if t >= 0 else 0.0 for t in wet]
            for _ in range(2500):
                for i, t in enumerate(wet):
                    if t >= 0:
                        ways = [p[j] for j in _near(side, i) if wet[j] >= 0]
                        ends = [1.0] * (i < side) + [0.0] * (i >= side * (side - 1))
                        p[i] = sum(ways + ends) / len(ways + ends)
            if rock.soak(side, cells).through:
                out = sum(p[-side:][c] for c in range(side) if wet[side * (side - 1) + c] >= 0)
                assert flow.outflow == pytest.approx(out * (side + 1) / side, abs=1e-6)
            else:
                assert flow.outflow == 0 and not any(flow.through)


def test_the_smallest_layers_counted_whole_carry_as_many_pores_as_grassberger_found() -> None:
    p = rock.THRESHOLD
    span = carrying = 0.0
    for cells in itertools.product((False, True), repeat=4):
        weight = p ** sum(cells) * (1 - p) ** (4 - sum(cells))
        flow = rock.stream(2, cells)
        span += weight * (flow.outflow > 0)
        carrying += weight * sum(share > 0 for share in flow.through)
    # His table 1: 0.579216 (143 million layers) and 3.0119.
    assert span == pytest.approx(2 * p**2 - p**4, abs=1e-12)
    assert span == pytest.approx(0.579216, abs=1e-4)
    assert carrying / span == pytest.approx(3.0119, abs=2e-4)


def test_more_pores_keep_the_ones_that_were_there() -> None:
    few, many = rock.layer(PAGE), rock.layer(replace(PAGE, open=0.6))
    assert all(b for a, b in zip(few, many, strict=True) if a)
    assert (sum(few), sum(many)) == (942, 960)


def test_the_ends_of_the_sliders() -> None:
    for side in rock.SIDE:
        shut, free = _shown(rock.Setup(0, side)), _shown(rock.Setup(1, side))
        assert shut == rock.Figures(pores=0, wet=0, flowing=0, outflow=0, depth=0)
        assert (free.pores, free.wet, free.flowing, free.depth) == (1, 1, 1, side)
        assert free.outflow == pytest.approx(1, abs=1e-9)
        cells = rock.layer(rock.Setup(1, side))
        # Without grains the undiminished outflow is L/(L + 1), and each pore of a row carries as much as the next.
        assert rock.stream(side, cells).through == pytest.approx([1 / side] * side**2, rel=1e-9)


@pytest.mark.parametrize(
    "change",
    [{"open": -0.01}, {"open": 1.01}, {"open": math.nan}, {"side": 2}, {"side": 61}, {"seed": -1}, {"seed": 2**32}],
)
def test_what_lies_outside_the_bounds_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match=r"lies between|cells a side|whole number"):
        rock.layer(replace(PAGE, **change))


def test_no_average_of_no_layers_nor_past_the_last_seed() -> None:
    for layers, seed in ((0, 1), (2, rock.MOST_SEED)):
        with pytest.raises(ValueError, match="at least one layer"):
            rock.average(0.6, 5, layers, seed)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert abs(case.measured() / case.expected() - 1) <= case.tolerance


def test_the_checks_small_layers_are_the_ones_described() -> None:
    assert rock.layer(rock.Setup(0.9, 3, 19)) == (True,) * 4 + (False,) + (True,) * 4
    assert rock.layer(rock.Setup(0.5, 3, 520)) == (False, True, False, True, True, True, False, True, False)


def test_the_figures_the_checks_words_state() -> None:
    found = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert found["mesh"][0] == pytest.approx(0.7015, abs=5e-5)
    assert found["mesh"][1] == pytest.approx(0.6978, abs=5e-5)
    assert (found["span"][1], round(found["carrying"][1], 1)) == (0.541, 81.9)
    assert found["ring"][0] == pytest.approx(16 / 21)
    # By hand, round one grain: the pressures 11/14 at the top corners and 6/7 between them.
    a, b = 11 / 14, 6 / 7
    assert (1 - a) + (b - a) + (1 / 2 - a) == pytest.approx(0) and (1 - b) + 2 * (a - b) == pytest.approx(0)
    assert 2 * (1 - a) + (1 - b) == pytest.approx(4 / 7)
    outflows = [_shown(rock.Setup(0.9, 40, PAGE.seed + k)).outflow for k in range(20)]
    assert pstdev(outflows) / math.sqrt(20) == pytest.approx(0.007, abs=0.0005)


def test_the_pages_layer_holds_at_59_percent_and_leaks_at_60(leaking) -> None:
    held = _shown(PAGE)
    assert (held.outflow, held.depth) == (0, 27)
    assert round(held.wet * 942) == 394
    cells, wet, flow = leaking
    shown = rock.figures(40, cells, wet, flow)
    assert wet.through
    assert round(shown.wet * 960) == 656 and round(shown.flowing * 960) == 351 and 656 - 351 == 305
    assert round(100 * shown.outflow, 1) == 2.3


def test_the_still_water_of_the_leaking_layer_stands_in_dead_ends(leaking) -> None:
    _, wet, flow = leaking
    still = {i for i in range(1600) if wet.times[i] >= 0 and flow.through[i] == 0}
    assert len(still) == 305
    while still:
        arm, todo, mouths = set(), [still.pop()], set()
        while todo:
            i = todo.pop()
            arm.add(i)
            if i < 40:
                mouths.add("top")
            for j in _near(40, i):
                if j in still:
                    still.remove(j)
                    todo.append(j)
                elif flow.through[j] > 0:
                    mouths.add(j)
        # One way in and no other out.
        assert len(mouths) == 1, sorted(arm)


def test_the_chart_and_what_the_text_reads_from_it() -> None:
    chart = {p: rock.average(p, rock.CHART_SIDE, rock.CHART_LAYERS, PAGE.seed) for p in rock.CHART_SHARES}
    outflows = [a.outflow for a in chart.values()]
    assert outflows == sorted(outflows)
    assert chart[0.4].through == 0
    assert chart[0.7].through == 1
    for p, through, outflow in ((0.6, 23, 4.0), (0.7, 40, 20.3), (0.8, 40, 43.5)):
        assert (p, round(chart[p].through * 40), round(100 * chart[p].outflow, 1)) == (p, through, outflow)


def test_the_measured_figures_the_text_quotes() -> None:
    # Watson and Leath: 0.413 ± 0.005 of the crossings removed, so 58.7 % left.
    assert round(100 * (1 - 0.413), 1) == 58.7
    # Grassberger's t = 1.3100 ± 0.0011, his (6): t/ν = 0.9826 with ν = 4/3.
    assert round(0.9826 * 4 / 3, 2) == 1.31
    assert round(100 * rock.THRESHOLD, 1) == 59.3
    # Wikipedia, "Percolation threshold", site percolation on the simple cubic lattice: 0.3116077(2).
    assert round(100 * 0.3116077, 1) == 31.2


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_state_the_sources_own_figures(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " "))["experiments"]
    page, span = words["percolate"], words["checks"]["cases"]["percolate"]["span"]

    def told(value: float, digits: int) -> str:
        return f"{value:.{digits}f}".replace(".", "." if code in ("de-CH", "en", "zh") else ",")

    assert f"{MESH_SIDE} × {MESH_SIDE}" in page["sweet"]["mesh"]
    assert " ± ".join(told(v, 2) for v in MESH_EXPONENT) in page["model"]["rise"]
    assert str(LARGEST_SIDE) in page["computed"]["sources"]
    # Chinese counts in units of a hundred million.
    layers = f"{told(LAYERS_OF_16 / 1e8, 3)} 亿" if code == "zh" else told(LAYERS_OF_16 / 1e6, 1)
    assert layers in span["reads"]
