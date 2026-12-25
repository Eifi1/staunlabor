"""The penguins' huddle (`penguins`): the wind goes round the birds and never into them, the heat they lose is the heat
that arrives at the grid's rim, a bird alone loses what a disc in a sheet would; every figure the page's words state; and
the check cases against the engine.
"""

import json
import math
from functools import cache
from pathlib import Path

import pytest

from staunlabor.domain.checks import penguins as checks
from staunlabor.domain.experiments import penguin_huddle as e

PAGE = e.Setup()
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/penguins"
#: Waters et al.: "a length-to-thickness ratio of approximately 8" at the Péclet number expected outdoors; Gilbert et al.
#: 2006: "eight individually marked emperor penguins". One number for both, in words.
EIGHT = {"de-CH": "acht", "en": "eight", "es": "ocho", "fr": "huit", "it": "otto", "hu": "nyolc", "zh": "八"}


@cache
def ran(turns: int, wind: float = 2.0, birds: int = 60, moving: bool = True, seed: int = 7) -> e.Huddle:
    """A run, a round of sixty turns at a time, so that the longer ones go on from the shorter."""
    if turns <= 60:
        return e.run(e.Setup(birds=birds, wind=wind, seed=seed), turns, moving)
    h = ran(turns - 60, wind, birds, moving, seed)
    for _ in range(60):
        h = e.advance(h, moving)
    return h


def shares(h: e.Huddle) -> list[float]:
    mean = sum(h.sums) / len(h.sums)
    return sorted((round(s / mean, 3) for s in h.sums), reverse=True)


# ── the wind, the warmth and the loss ────────────────────────────────────────


def test_the_wind_that_reaches_an_open_place_leaves_it_again_and_none_goes_into_a_bird() -> None:
    h = ran(0)
    taken = set(h.cells)
    for cell in e.INNER:
        if cell not in taken:
            assert abs(sum(h.phi[j] - h.phi[cell] for j in e.ROUND[cell] if j not in taken)) < 1e-7


def test_the_heat_the_birds_lose_is_the_heat_that_arrives_at_the_rim() -> None:
    for wind in (0.0, 2.0):
        h = e.begin(e.Setup(wind=wind))
        taken = set(h.cells)
        inner = set(e.INNER)
        out = 0.0
        for cell in inner - taken:
            for j in e.ROUND[cell]:
                if j not in inner:
                    blown = max(0.0, wind * (h.phi[j] - h.phi[cell]))
                    out += h.warmth[cell] * (1 + blown)
        assert out == pytest.approx(sum(h.losses), rel=1e-5)


def test_a_bird_alone_in_calm_air_loses_what_a_dot_in_a_sheet_would() -> None:
    """A grid of six equal links conducts as a sheet of √3 from afar, and a single node as a disc of e^−γ/√12 distances
    (the known resistance of the endless triangular grid); the rim as a disc of the strip's 2h/π."""
    radius = math.exp(-0.5772156649) / math.sqrt(12)
    rim = 2 * (e.ROWS - 1) * e.ROW / math.pi
    assert e.begin(e.Setup(wind=0.0)).alone == pytest.approx(
        2 * math.pi * math.sqrt(3) / math.log(rim / radius), rel=0.01
    )


def test_the_front_loses_the_most_and_the_lee_the_least() -> None:
    h = ran(0)
    edge = [bird for bird, loss in enumerate(h.losses) if loss > 0]
    coldest = max(edge, key=lambda bird: h.losses[bird])
    warmest = min(edge, key=lambda bird: h.losses[bird])
    column = [cell % e.COLUMNS for cell in h.cells]
    assert column[coldest] <= min(column) + 1
    assert column[warmest] > sum(column) / len(column)


def test_a_whim_draws_and_none_draws_nothing() -> None:
    still = e.run(e.Setup(whim=0.0), 5)
    assert still.random == still.setup.seed
    assert ran(5).random != PAGE.seed


# ── what the page's words state ──────────────────────────────────────────────


def test_the_first_huddle_has_24_at_the_edge_and_36_inside() -> None:
    f = e.figures(ran(0))
    assert (f.edge, f.never_out) == (24, 36)
    assert round(f.coldest, 1) == 4.5
    assert f.warmest == 0
    assert round(100 * f.open_share) == 15
    assert round(100 * f.loss, 1) == 7.5
    assert (f.wait, f.spread) == (None, None)


def test_nobody_moves_and_the_same_ones_freeze() -> None:
    f = e.figures(ran(300, moving=False))
    assert round(f.coldest, 1) == 4.5
    assert f.never_out == 36
    assert f.most == 0


def test_in_the_wind_everybody_has_stood_outside_before_the_first_round_is_over() -> None:
    assert e.figures(ran(60)).never_out == 0
    for seed in (1, 2):
        assert e.figures(ran(60, seed=seed)).never_out == 0


def test_in_the_wind_everybody_also_has_its_time_in_the_middle() -> None:
    h = ran(0)
    inside = {bird for bird, loss in enumerate(h.losses) if loss == 0}
    for _ in range(180):
        h = e.advance(h)
        inside |= {bird for bird, loss in enumerate(h.losses) if loss == 0}
    assert len(inside) == 60


def test_after_five_rounds_all_have_moved_four_to_six_times_and_the_cold_is_shared_far_more_evenly() -> None:
    f = e.figures(ran(300))
    assert (f.fewest, f.most) == (4, 6)
    assert round(f.coldest, 1) == 1.8
    assert round(f.warmest, 2) == 0.37
    assert f.wait == pytest.approx(60, rel=0.01)
    assert f.spread is not None
    assert round(100 * f.spread) == 11
    assert round(100 * f.chance) == 99
    # The huddle that forms costs each more than the round one did: 8.4 against 7.5 per cent of a lone bird's loss.
    assert round(100 * f.loss, 1) == 8.4
    assert round(f.length_m, 1) == 4.6
    assert round(f.breadth_m, 1) == 1.5
    other = e.figures(ran(300, seed=1))
    assert (other.fewest, other.most) == (4, 6)
    assert 1.5 < other.coldest < 2


def test_after_ten_rounds_the_coldest_has_1_6_times_the_mean() -> None:
    f = e.figures(ran(600))
    assert round(f.coldest, 1) == 1.6
    assert (f.fewest, f.most) == (9, 11)


def test_the_huddle_wanders_with_the_wind_about_four_metres_a_round() -> None:
    there, later = e.figures(ran(240)), e.figures(ran(300))
    assert round(later.drift_m - there.drift_m, 1) == 4.1


def test_without_wind_the_middle_never_comes_out() -> None:
    f = e.figures(ran(300, wind=0.0))
    assert f.never_out == 32
    assert (f.fewest, f.most) == (0, 96)
    assert round(f.coldest, 1) == 4.0
    assert abs(f.drift_m) < 0.1


def test_a_little_wind_is_enough() -> None:
    f = e.figures(ran(300, wind=0.2))
    assert f.never_out == 0
    assert f.fewest == 4


def test_a_larger_huddle_costs_each_less() -> None:
    losses = [round(100 * e.figures(ran(0, birds=birds)).loss) for birds in (20, 60, 100)]
    assert losses == [16, 7, 5]


def test_the_page_reaches_a_peclet_number_of_21_where_the_paper_expects_100() -> None:
    assert round(e.peclet(100, 4.0)) == 21
    assert round(e.figures(ran(0)).peclet, 1) == 8.1
    assert round(100 * e.SPACING_M) == 34


def test_the_long_runs_set_down_are_the_engines_own() -> None:
    assert list(e.LONG_STILL) == shares(ran(0))
    assert list(e.LONG_WIND) == shares(ran(e.LONG_TURNS))
    assert list(e.LONG_CALM) == shares(ran(e.LONG_TURNS, wind=0.0))


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_have_the_papers_eight_times_as_long_and_the_eight_birds(code: str) -> None:
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["penguins"]
    assert EIGHT[code] in page["computed"]["compared"]
    assert EIGHT[code] in page["model"]["real"]


# ── the books and the bounds ─────────────────────────────────────────────────


@pytest.mark.parametrize("setup", [e.Setup(100, 4.0, 1.0), e.Setup(20, 0.0, 1.0), e.Setup(100, 4.0, 0.0, 3)])
def test_no_two_birds_share_a_place_and_none_comes_near_the_rim(setup: e.Setup) -> None:
    h = e.begin(setup)
    for _ in range(120):
        h = e.advance(h)
        assert len(set(h.cells)) == setup.birds
        assert all(4 <= cell % e.COLUMNS < e.COLUMNS - 8 for cell in h.cells)
        assert all(4 <= cell // e.COLUMNS < e.ROWS - 4 for cell in h.cells)
    assert sum(h.moves) == h.turn == 120


def test_the_birds_stay_on_their_ground_when_the_grid_moves_along() -> None:
    h = ran(120)
    after = e.advance(h)

    def ground(one: e.Huddle, cell: int) -> tuple[int, int]:
        return cell % e.COLUMNS + one.shift[0], cell // e.COLUMNS + one.shift[1]

    for bird in range(60):
        if bird != after.mover:
            assert ground(h, h.cells[bird]) == ground(after, after.cells[bird])
    assert ground(after, after.left) == ground(h, h.cells[after.mover])
    assert after.shift != ran(0).shift


@pytest.mark.parametrize(
    "change",
    [
        {"birds": 19},
        {"birds": 101},
        {"birds": 40.5},
        {"wind": -0.1},
        {"wind": 4.1},
        {"wind": math.nan},
        {"whim": 1.1},
        {"seed": -1},
        {"seed": 1_000_000},
    ],
)
def test_a_setup_outside_the_bounds_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        e.Setup(**change)  # type: ignore[arg-type]


def test_a_run_outside_the_bounds_is_refused() -> None:
    for turns in (-1, 2001):
        with pytest.raises(ValueError):
            e.run(PAGE, turns)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_check_cases_hold(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
