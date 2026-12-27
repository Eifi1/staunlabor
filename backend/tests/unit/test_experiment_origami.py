"""The slanted fold's engine against the geometry its page states.

Every figure of the page's prose is asserted here; the check cases with their sources are ``domain/checks/origami.py``'s.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import miura_fold as engine
from staunlabor.domain.experiments import origami_figures

Fold = engine.Fold
SLANTS = (45.0, 60.0, 84.0, 89.0, 90.0)
PULLS = (0.0, 12.5, 50.0, 77.7, 100.0)
Point = tuple[float, float, float]


def _corner(fold: engine.Fold, i: int, j: int) -> Point:
    """The panels' corner ``i`` along and ``j`` across, in space, as the page draws it."""
    f = origami_figures(fold)
    return i * f.reach_mm + (j % 2) * f.shift_mm, j * f.step_mm, (i % 2) * f.rise_mm


@pytest.mark.parametrize("slant", SLANTS)
@pytest.mark.parametrize("pull", PULLS)
def test_every_panel_keeps_its_sides_and_its_angle(pull: float, slant: float) -> None:
    fold = Fold(pull, slant)
    f = origami_figures(fold)
    for i, j in itertools.product(range(2), range(2)):
        here = _corner(fold, i, j)
        one, other = _corner(fold, i + 1, j), _corner(fold, i, j + 1)
        assert math.dist(here, one) == pytest.approx(f.along_mm, rel=1e-12)
        assert math.dist(here, other) == pytest.approx(f.across_mm, rel=1e-12)
        a = [q - p for p, q in zip(here, one, strict=True)]
        b = [q - p for p, q in zip(here, other, strict=True)]
        dot = sum(p * q for p, q in zip(a, b, strict=True)) / (f.along_mm * f.across_mm)
        assert abs(dot) == pytest.approx(math.cos(math.radians(slant)), abs=1e-12)


@pytest.mark.parametrize("slant", SLANTS[:-1])
@pytest.mark.parametrize("pull", PULLS[1:-1])
def test_the_lengths_are_the_papers_and_the_two_angles_move_together(pull: float, slant: float) -> None:
    f = origami_figures(Fold(pull, slant))
    alpha, half = math.radians(slant), math.radians(f.strip_deg) / 2
    xi = math.sin(alpha) * math.sin(half)
    zeta = math.cos(alpha) / math.sqrt(1 - xi**2)
    assert f.length_share == pytest.approx(zeta, rel=1e-9)
    assert f.rise_mm == pytest.approx(f.along_mm * zeta * math.tan(alpha) * math.cos(half), rel=1e-9)
    assert f.column_deg == pytest.approx(2 * math.degrees(math.asin(zeta * math.sin(half))), rel=1e-9)
    assert math.tan(math.radians(f.column_deg) / 2) == pytest.approx(math.cos(alpha) * math.tan(half), rel=1e-9)
    assert (f.strip_deg + f.column_deg) / 360 == pytest.approx(pull / 100, rel=1e-12)


def test_the_widening_is_the_slope_between_the_two_lengths() -> None:
    lo, hi = origami_figures(Fold(49.99, 70.0)), origami_figures(Fold(50.01, 70.0))
    slope = math.log(hi.width_mm / lo.width_mm) / math.log(hi.length_share / lo.length_share)
    assert origami_figures(Fold(50.0, 70.0)).widening == pytest.approx(slope, rel=1e-6)
    assert origami_figures(Fold(0.0)).widening is None and origami_figures(Fold(slant_deg=90.0)).widening is None


def test_slanted_both_ways_grow_all_along_the_pull() -> None:
    for slant in SLANTS[:-1]:
        run = [origami_figures(Fold(float(p), slant)) for p in range(101)]
        for before, after in itertools.pairwise(run):
            assert after.width_mm > before.width_mm and after.length_share > before.length_share


def test_at_right_angles_one_way_opens_after_the_other() -> None:
    first, half, second = (origami_figures(Fold(p, 90.0)) for p in (30.0, 50.0, 70.0))
    assert first.length_share == 0 and 0 < first.width_share < 1
    assert half.width_share == 1 and half.length_share == 0 and half.length_mm < 1e-9
    assert second.width_share == 1 and 0 < second.length_share < 1


def test_the_map_as_the_page_tells_it() -> None:
    f = origami_figures(Fold())
    assert f.layers == 35 and f"{f.stack_mm:.1f}" == "3.5"
    assert (engine.LENGTH_MM, engine.WIDTH_MM) == (420.0, 297.0)
    assert (f"{f.width_share:.0%}", f"{f.length_share:.0%}") == ("95%", "32%")
    assert (f"{f.packet_mm:.0f}", f"{f.packet_high_mm:.0f}", f"{f.smaller:.0f}") == ("104", "60", "20")
    assert f"{f.slip_mm:.0f}" == "44"
    # The step of the check on the packet: seven columns further along, one slanted side, the height.
    assert (f"{f.slip_mm:.1f}", f"{f.across_mm:.1f}", f"{f.packet_high_mm:.1f}") == ("43.9", "59.7", "59.7")
    straight = origami_figures(Fold(slant_deg=90.0))
    assert (f"{straight.packet_mm:.0f}", f"{straight.packet_high_mm:.0f}") == ("59", "60")
    assert straight.smaller == pytest.approx(35.0, rel=1e-12)
    assert f"{origami_figures(Fold(0.0)).length_share:.0%}" == "10%"
    assert f"{origami_figures(Fold(slant_deg=60.0)).smaller:.1f}" == "8.6"


def test_what_the_slant_costs_does_not_shrink_with_finer_folds() -> None:
    fine = {slant: origami_figures(Fold(0.0, slant, 15, 15)) for slant in (84.0, 88.0, 90.0)}
    assert fine[84.0].slip_mm == origami_figures(Fold()).slip_mm
    assert [f"{fine[s].smaller:.0f}" for s in (84.0, 88.0, 90.0)] == ["70", "129", "225"]
    assert f"{fine[88.0].slip_mm:.0f}" == "15"


def test_a_closed_sheet_is_as_large_as_its_packet() -> None:
    for slant in SLANTS:
        f = origami_figures(Fold(0.0, slant))
        assert f.length_mm == pytest.approx(f.packet_mm, rel=1e-12) and f.rise_mm == pytest.approx(
            f.packet_high_mm, rel=1e-12
        )
        assert f.width_mm == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"pull_pct": -1.0}, "0 to 100 per cent"),
        ({"pull_pct": math.nan}, "0 to 100 per cent"),
        ({"slant_deg": 44.0}, "45 to 90 degrees"),
        ({"columns": 1}, "2 to 15 whole panels"),
        ({"strips": 2.5}, "2 to 15 whole panels"),
        ({"sheet_mm": 0.0}, "0.01 to 1 mm"),
    ],
)
def test_it_refuses_what_the_page_does_not_offer(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Fold(**change)  # type: ignore[arg-type]


def test_the_checks_hold() -> None:
    found = results("origami")
    assert [r.key for r in found] == ["angle", "length", "height", "widening", "closed", "smaller"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [f"{r.expected:.4g}" for r in found] == ["109.5", "0.7071", "42.43", "1", "0.1045", "20.17"]
