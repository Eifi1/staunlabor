"""Heavier than on Earth: the engine against the sources and the words of the page ``centrifuge``.

Asserted here is every figure the page states: the pull at the start, the half-times in the rotor and in the rack, what ten minutes
and a day do, the lone cell, the crowd and the clump, the laboratory's recipe, the pull at the tube's ends, and the two papers'
numbers. The closed form of the piling up is held to a numerical solution of the same conservation law.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lab_centrifuge as engine
from staunlabor.domain.experiments.lab_centrifuge import Setup, edge_mm, figures, pace_mm_s, share_at

pytestmark = pytest.mark.unit

PAGE = Setup()
F = figures(PAGE)
MINUTE, DAY = 60.0, 86400.0


def _clear_pct(path_mm: float, haematocrit_pct: float) -> float:
    """How much of the plasma stands clear above the cells, %: worked out here, as the page does from the edge's height."""
    return 100 * (80 - edge_mm(path_mm, haematocrit_pct)) / (80 * (1 - haematocrit_pct / 100))


def _clear(cells: float, pull: float, seconds: float) -> float:
    return _clear_pct(pace_mm_s(cells, pull) * seconds, 45.0)


def test_3000_turns_a_minute_at_14_cm_pull_1409_times_as_strongly_as_the_earth():
    assert (PAGE.rpm, PAGE.radius_cm, PAGE.haematocrit_pct, PAGE.cells, engine.TUBE_MM) == (3000, 14, 45, 15, 80)
    assert F.rcf == pytest.approx(1409, abs=0.5)
    assert F.tilt_deg == pytest.approx(90, abs=0.05)
    assert F.plasma_mm == pytest.approx(44)
    # Twice the turns, four times the pull; twice the radius, twice the pull.
    assert figures(replace(PAGE, rpm=1500)).rcf == pytest.approx(F.rcf / 4)
    assert figures(replace(PAGE, radius_cm=20, rpm=1500)).rcf == pytest.approx(F.rcf / 4 * 20 / 14)


def test_half_the_plasma_is_clear_after_a_minute_and_a_half_or_35_hours():
    assert F.half_s == pytest.approx(90, abs=0.5)
    assert F.rack_half_s / 3600 == pytest.approx(35, abs=0.5)
    lone = figures(replace(PAGE, cells=1))
    assert lone.half_s / MINUTE == pytest.approx(9.2, abs=0.05)
    assert lone.rack_half_s / DAY == pytest.approx(9, abs=0.05)
    for setup in (PAGE, replace(PAGE, haematocrit_pct=36), replace(PAGE, haematocrit_pct=55)):
        f = figures(setup)
        path = f.half_s * f.alone_um_s / 1000
        assert _clear_pct(path, setup.haematocrit_pct) == pytest.approx(50, abs=1e-6)


def test_ten_minutes_in_the_rotor_are_9_8_days_in_the_rack():
    assert 10 * MINUTE * F.pull / DAY == pytest.approx(9.8, abs=0.05)
    assert _clear(15, F.pull, 10 * MINUTE) == pytest.approx(81, abs=0.5)
    assert _clear(15, F.pull, 30 * MINUTE) == pytest.approx(87, abs=0.5)
    assert _clear(15, 1, 10 * MINUTE) == pytest.approx(0.2, abs=0.05)
    assert _clear(15, 1, DAY) == pytest.approx(34, abs=0.5)


def test_a_lone_cell_needs_two_days_for_the_tube_and_the_crowd_slows_it_16_times():
    lone = figures(Setup(rpm=0, cells=1))
    assert (lone.rcf, lone.pull, lone.tilt_deg) == (0, 1, 0)
    assert lone.alone_um_s == pytest.approx(0.46, abs=0.005)
    assert 80_000 / lone.alone_um_s / 3600 == pytest.approx(48, abs=0.5)
    assert lone.alone_um_s / lone.crowd_um_s == pytest.approx(16, abs=0.2)
    assert F.alone_um_s / figures(replace(PAGE, cells=1)).alone_um_s == pytest.approx(6, abs=0.1)
    assert pytest.approx(1.05, abs=0.003) == engine.CELL_KG_M3 / engine.PLASMA_KG_M3
    assert (3 * 90 / (4 * math.pi)) ** (1 / 3) == pytest.approx(2.78, abs=0.005)


def test_the_laboratory_s_recipe_clears_78_to_84_percent_with_clumps_and_39_to_63_without():
    assert [round(_clear(15, g, 600)) for g in (1000, 2000)] == [78, 84]
    assert [round(_clear(1, g, 600)) for g in (1000, 2000)] == [39, 63]


def test_the_formula_meets_the_measurement_in_salt_water():
    # Zhbanov and Yang: 1.040 g/cm³, 0.90 mPa·s, 45 % cells, no clumps; 0.06 µm/s measured, 0.057 by their formula.
    crowd = figures(Setup(rpm=0, cells=1)).crowd_um_s
    salt = crowd * (1095 - 1040) / (1095 - 1045) * 1.65 / 0.90
    assert salt == pytest.approx(0.057, abs=0.0006)


def test_the_cells_of_the_other_paper_sink_7_times_as_fast():
    # Its sphere: 8 µm across, 1125 against 1032 kg/m³, 1.0 mPa·s.
    theirs = 2 / 9 * (1125 - 1032) * 9.80665 * (4e-6) ** 2 / 1e-3 * 1e6
    assert theirs / figures(Setup(rpm=0, cells=1)).alone_um_s == pytest.approx(7, abs=0.1)
    assert (theirs / figures(Setup(rpm=0, cells=1)).alone_um_s) ** 1.5 == pytest.approx(19, abs=0.5)


def test_the_pull_is_29_percent_weaker_at_the_top_of_the_blood_and_stronger_at_the_bottom():
    # At the start's 14 cm, as the page says; at 10 cm it would be 40 %, at 20 cm 20 %.
    assert pytest.approx(0.29, abs=0.005) == engine.TUBE_MM / 2 / (10 * PAGE.radius_cm)


def test_the_model_s_blood_sinks_far_less_in_an_hour_than_real_blood_may():
    # MedlinePlus: up to 15 mm in the first hour are normal for men under 50 (another tube, thinned blood).
    first_hour = [80 - edge_mm(pace_mm_s(15, 1) * 3600, share) for share in (45, 36)]
    assert first_hour == [pytest.approx(0.62, abs=0.005), pytest.approx(1.26, abs=0.005)]
    assert max(first_hour) < 15 / 10


def test_the_haematocrit_s_bound_keeps_the_closed_form_valid():
    assert engine.BOUNDS["haematocrit_pct"][0] / 100 > 2 / (engine.CROWDING + 1)


def test_no_cell_is_lost_and_the_shares_grow_towards_the_bottom():
    for path in (0.0, 5.0, 200.0, 5000.0):
        edge = edge_mm(path, 45)
        shares = [share_at((k + 0.5) * edge / 4000, path, 45) for k in range(4000)]
        assert shares == sorted(shares, reverse=True)
        assert sum(shares) * edge / 4000 == pytest.approx(36, abs=0.005)
        assert share_at(edge + 0.01, path, 45) == 0


def test_the_closed_form_is_the_solution_of_the_conservation_law():
    """Godunov's scheme on 800 cells for ``∂φ/∂t = ∂(φ(1 − φ)^n)/∂x``, the flux nowhere through the ends."""
    n, count = engine.CROWDING, 800
    dx = engine.TUBE_MM / count
    peak = 1 / (n + 1)

    def flux(above: float, below: float) -> float:
        """Downwards from the slice above to the one below: Godunov's demand and supply for a flux with one peak."""
        send = min(above, peak)
        take = max(below, peak)
        return min(send * (1 - send) ** n, take * (1 - take) ** n)

    shares = [0.45] * count
    path, end, dt = 0.0, 160.0, 0.9 * dx
    while path < end - 1e-9:
        step = min(dt, end - path)
        down = [0.0, *(flux(shares[k], shares[k - 1]) for k in range(1, count)), 0.0]
        shares = [s + step / dx * (down[k + 1] - down[k]) for k, s in enumerate(shares)]
        path += step
    for height in (2.0, 10.0, 25.0):
        assert shares[int(height / dx)] == pytest.approx(share_at(height + dx / 2, end, 45), abs=0.01)
    edge = next(k for k, s in enumerate(shares) if s < 0.225) * dx
    assert edge == pytest.approx(edge_mm(end, 45), abs=0.5)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rpm": -1.0}, "rpm"),
        ({"radius_cm": 21.0}, "radius_cm"),
        ({"haematocrit_pct": 35.0}, "haem"),
        ({"cells": math.nan}, "cells"),
    ],
)
def test_a_setting_beyond_the_sliders_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_cells_only_sink():
    with pytest.raises(ValueError, match="only sink"):
        edge_mm(-1.0, 45)
    assert edge_mm(0.0, 45) == 80


def test_the_checks_stand():
    found = {r.key: r for r in results("centrifuge")}
    assert list(found) == ["rcf", "lone", "crowd", "clump", "volume", "minutes"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert {key for key, r in found.items() if r.derived} == {"volume", "minutes"}
    assert found["crowd"].measured == pytest.approx(41, abs=0.05)
    assert found["clump"].measured == pytest.approx(6.08, abs=0.005)
