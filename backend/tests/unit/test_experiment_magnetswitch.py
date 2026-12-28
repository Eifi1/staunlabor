"""The magnet with a switch: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import magnetswitch as checks
from staunlabor.domain.experiments import magnetswitch_figures
from staunlabor.domain.experiments import switchable_magnet as engine

PAGE = engine.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/magnetswitch"


def at(**change: float) -> engine.MagnetswitchFigures:
    return magnetswitch_figures(replace(PAGE, **change))


def test_the_page_starts_fully_on_and_holds_its_load():
    f = at()
    assert (PAGE.angle_deg, PAGE.gap_mm, PAGE.remanence_t, PAGE.load_kg) == (0.0, 0.2, 1.2, 10.0)
    assert f.holds and f.pull_n == pytest.approx(f.most_pull_n)
    assert f"{f.pull_n:.0f} {f.pull_kg:.0f} {f.weight_n:.1f}" == "334 34 98.1"


def test_the_flux_adds_up_at_every_angle():
    slits = engine.MU0 * 2 * engine.MAGNET_M * (engine.BLOCK_M - engine.BORE_M) / engine.SLIT_M
    for angle in range(0, 181, 15):
        f = at(angle_deg=float(angle))
        assert f.fixed_wb + f.turned_wb == pytest.approx(f.plate_wb + slits * f.drop_a, abs=1e-15)
        # The gap's field over the pole's face is the flux through the plate.
        assert f.gap_t * f.face_m2 == pytest.approx(f.plate_wb, abs=1e-15)


def test_off_each_magnet_takes_in_all_the_other_gives():
    f = at(angle_deg=180.0)
    assert f.pull_n == f.plate_wb == f.drop_a == 0
    assert not f.holds
    # The magnet has lost nothing: all its flux runs, and a little more than while it is on.
    assert f.fixed_wb == f.source_wb == -f.turned_wb
    assert f.fixed_wb > at().fixed_wb


def test_half_way_a_quarter_of_the_pull_is_left():
    assert at(angle_deg=90.0).pull_n / at().pull_n == pytest.approx(0.25, rel=1e-12)
    for angle in (10.0, 45.0, 120.0, 170.0):
        share = math.cos(math.radians(angle / 2)) ** 4
        assert at(angle_deg=angle).pull_n / at().pull_n == pytest.approx(share, rel=1e-9)


def test_the_load_drops_just_past_85_degrees():
    release = at().release_deg
    assert release is not None and 85 < release < 85.5
    assert at(angle_deg=release - 0.01).holds and not at(angle_deg=release + 0.01).holds
    # Too heavy even fully on: no angle at which it drops.
    assert at(gap_mm=3.0).release_deg is None and not at(gap_mm=3.0).holds


def test_a_thin_gap_costs_much():
    assert [f"{at(gap_mm=g).pull_n:.0f}" for g in (0.05, 1.0, 3.0)] == ["382", "186", "70"]
    # The iron would not saturate even with the strongest magnets on the thinnest gap: under the 1.6 T of the source.
    assert at(gap_mm=0.05, remanence_t=1.3).gap_t < 1.6


def test_the_moment_is_the_slope_of_the_fields_energy():
    def energy(angle: float) -> float:
        f = at(angle_deg=angle)
        whole = 2 * f.source_wb**2 / f.work_j
        return (f.source_wb * (1 + math.cos(math.radians(angle)))) ** 2 / (2 * whole)

    for angle in (20.0, 60.0, 90.0, 150.0):
        f = at(angle_deg=angle)
        slope = (energy(angle - 0.01) - energy(angle + 0.01)) / math.radians(0.02)
        assert f.moment_nm == pytest.approx(slope, rel=1e-6)
        assert f.moment_nm == pytest.approx(f.drop_a * f.source_wb * math.sin(math.radians(angle)), rel=1e-12)
    # Turning on is its sum over the half turn.
    steps = [at(angle_deg=(k + 0.5) / 10).moment_nm for k in range(1800)]
    assert sum(steps) * math.radians(0.1) == pytest.approx(at().work_j, rel=1e-6)


def test_the_moment_is_greatest_at_60_degrees():
    on, air = ([getattr(at(angle_deg=float(k)), name) for k in range(181)] for name in ("moment_nm", "air_moment_nm"))
    assert on.index(max(on)) == air.index(max(air)) == 60
    assert max(on) == pytest.approx(at().peak_nm, rel=1e-12)
    assert max(air) == pytest.approx(at().air_peak_nm, rel=1e-12)
    assert f"{1000 * at().peak_nm:.1f}" == "47.5"
    assert f"{at().air_peak_nm / at().peak_nm:.0f}" == "12"


def test_a_dropped_plate_leaves_the_knob_twelve_times_as_hard_to_turn():
    # Both tiles name their condition, for at 90° the plate is on the floor.
    f = at(angle_deg=90.0)
    assert not f.holds and f"{f.moment_nm:.3f} {f.air_moment_nm:.3f}" == "0.037 0.429"


def test_who_pays_for_the_switching():
    f = at()
    assert f"{1000 * f.work_j:.0f} {1000 * f.air_work_j:.0f}" == "73 859"
    assert f"{1000 * (f.air_work_j - f.work_j):.0f}" == "786"

    # Tearing the plate off while the magnet is on: the pull summed over the gap to far away, in closed form of its own.
    def pull(gap_m: float) -> float:
        whole = 2 * f.source_wb**2 / f.air_work_j + engine.MU0 * f.face_m2 / (2 * gap_m)
        return (engine.MU0 * 2 * f.source_wb / whole / (2 * gap_m)) ** 2 * f.face_m2 / engine.MU0

    assert pull(0.0002) == pytest.approx(f.pull_n, rel=1e-12)
    # Even steps in the gap's logarithm, from 0.2 mm to 200 m.
    ends = (math.log(2e-4), math.log(200.0))
    width = (ends[1] - ends[0]) / 20_000
    gaps = [math.exp(ends[0] + (k + 0.5) * width) for k in range(20_000)]
    assert sum(pull(g) * g for g in gaps) * width == pytest.approx(f.air_work_j - f.work_j, rel=1e-4)


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance, abs=1e-12), case.key
    spelt = {c.key: c.measured() for c in checks.CASES}
    assert f"{spelt['gap']:.1f} {spelt['pressure']:.0f} {spelt['off']:.0f} {spelt['half']:.0f}" == "795.8 1019 0 25"
    assert f"{spelt['hardest']:.1f} {spelt['balance']:.0f}" == "47.5 427"
    turn = math.sin(math.radians(60)) * 1.5
    flux, whole = 1.2 * 0.02 * 0.01, 2 * at().source_wb ** 2 / at().work_j
    assert f"{turn:.3f} {1000 * flux:.2f} {1e6 * whole:.3f}" == "1.299 0.24 1.576"
    assert f"{1000 * flux**2 / whole:.2f}" == "36.55" and f"{36.55 * 1.299:.1f}" == "47.5"
    assert math.cos(math.radians(60)) + math.cos(math.radians(120)) == pytest.approx(0, abs=1e-12)
    assert f"{1000 * at(gap_mm=3.0).work_j:.0f}" == "500"


def test_the_measures_and_the_sources_figures_stand_in_every_language():
    said = {
        # Rochat and others, table 1, the "light pin": 17 g, 146 N, 95 mNm in air, 30 mNm in iron.
        ("model", "measured"): ("17 g", "146 N", "95 mN·m", "30 mN·m"),
        ("model", "gap"): ("382 N", "186 N", "70 N"),
        ("computed", "body"): ("36 mm", "20 mm", "10 mm", "4 mm"),
        # Wikipedia, "Remanence": neodymium 1 to 1.3 T, ferrite 0.35 T.
        ("play", "remanence_hint"): ("1.3 T", "0.35 T"),
        ("sweet", "work"): ("73 mJ", "859 mJ"),
        ("sweet", "books"): ("786 mJ",),
        ("sweet", "pull_caption"): ("10 kg", "85°"),
    }
    # Three times less on iron.
    assert f"{95 / 30:.0f}" == "3"
    assert (engine.BLOCK_M, engine.BORE_M, engine.MAGNET_M, engine.SLIT_M) == (0.036, 0.02, 0.01, 0.004)
    for path in sorted(LOCALES.glob("*.json")):
        text = json.loads(path.read_text(encoding="utf-8"))["experiments"]["magnetswitch"]
        for (part, key), figures in said.items():
            words = text[part][key].replace("\u00a0", " ").replace(",", ".")
            for figure in figures:
                assert figure in words.replace("36 mm-es", "36 mm"), (path.name, part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"angle_deg": -1.0},
        {"angle_deg": 181.0},
        {"angle_deg": math.nan},
        {"gap_mm": 0.0},
        {"gap_mm": 3.1},
        {"remanence_t": 0.1},
        {"remanence_t": 1.4},
        {"load_kg": 0.0},
        {"load_kg": 41.0},
    ],
)
def test_what_is_no_such_magnet_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
