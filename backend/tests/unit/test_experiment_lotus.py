"""The engine of the leaf that washes itself against the physics its page states.

Every figure in the page's sentences is asserted here: the page's drop, 10 μL, 2.7 mm across as a ball, on 1.2 mm of a rough leaf
at 170°, held by 6.6 μN and by 7.9 μN of dirt against 98 μN of weight, off at 8.6°, clean at 3.9°; on smooth wax 3.1 mm wide and
off at 20.8°, the grains left behind; with the water pressed in at 121° and 37.2°; the small and the large drop, 25° and 4.2°;
some 2000 grains to a centimetre of the way; 4.4 times and 0.88 times what holds a grain; the air's 3.8; the pillars Geyer and
others measured, where the model asks for half as much tilt again; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lotus_leaf
from staunlabor.domain.experiments.lotus_leaf import Setup, figures, outline

pytestmark = pytest.mark.unit

PAGE = Setup()
SMOOTH = Setup(surface="smooth")
WET = Setup(surface="wet")

#: Measured, as the page tells them. The lotus: 162° (Neinhuis and Barthlott 1997, in Ensikat and others 2011) and about 164°, a drop
#: off at about 3° (in Choubey and Rowthu 2024). Pillars of 5 by 5 μm, 20 μm from middle to middle: 6 μL off at 9° to 10° (Geyer).
LEAF_DEG = (162, 164)
LEAF_ROLL_DEG = 3
PILLAR_SHARE_PCT = 100 * 5 * 5 / 20**2
PILLAR_ROLL_DEG = (9, 10)
#: On smooth materials that hold water least: angles "as high as ≈ 120°" (Wikipedia, "Contact angle").
SMOOTH_MOST_DEG = 120
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/lotus"


def test_the_page_starts_with_a_dusty_leaf_at_15_degrees_and_a_drop_of_10_microlitres():
    assert (PAGE.surface, PAGE.volume_ul, PAGE.tilt_deg, PAGE.dirty) == ("air", 10.0, 15.0, True)
    assert (PAGE.wax_deg, PAGE.share_pct, PAGE.roughness) == (105.0, 2.0, 2.0)
    assert f"{(6 * PAGE.volume_ul / math.pi) ** (1 / 3):.1f}" == "2.7"
    assert lotus_leaf.GRAIN_M == 25e-6 and lotus_leaf.HALF_SPREAD_DEG == 6.0


def test_the_drop_stands_on_1_2_mm_and_runs_at_8_6_degrees_clean_at_3_9():
    f = figures(PAGE)
    assert f.state == "air" and f"{f.apparent_deg:.0f}" == "170"
    assert f"{f.base_mm:.1f}" == "1.2" and f"{f.height_mm:.1f}" == "2.3"
    assert f"{f.hold_un:.1f}" == "6.6" and f"{f.dirt_un:.1f}" == "7.9" and f"{f.weight_un:.0f}" == "98"
    assert f"{f.roll_deg:.1f}" == "8.6" and f.rolls and f.lifts
    clean = figures(replace(PAGE, dirty=False))
    assert clean.dirt_un == 0 and f"{clean.roll_deg:.1f}" == "3.9"
    assert 1900 < f.grains_per_cm < 2000


def test_on_smooth_wax_it_stands_on_3_1_mm_runs_at_20_8_degrees_and_leaves_the_grains():
    f = figures(SMOOTH)
    assert f.apparent_deg == pytest.approx(105) and f"{f.base_mm:.1f}" == "3.1" and f"{f.hold_un:.0f}" == "35"
    assert f"{f.roll_deg:.1f}" == "20.8" and not f.rolls
    assert f.grip > 1 and not f.lifts and f.dirt_un == 0
    # The roughness and the share of tops are the rough skin's.
    assert figures(replace(SMOOTH, share_pct=30.0, roughness=1.2)) == replace(
        f, air_from=figures(Setup(share_pct=30)).air_from
    )


def test_with_the_water_pressed_in_the_rough_leaf_holds_the_drop_harder_than_smooth_wax():
    f = figures(WET)
    assert f"{f.apparent_deg:.0f}" == "121" and f"{f.roll_deg:.1f}" == "37.2"
    assert not f.lifts and not f.rolls
    # On ground that is not rough the soaked skin is smooth wax.
    flat = figures(replace(WET, roughness=1.0))
    assert flat.roll_deg == pytest.approx(figures(SMOOTH).roll_deg, rel=1e-12)


def test_from_90_degrees_down_no_air_stays():
    for wax in (75.0, 90.0):
        assert figures(replace(PAGE, wax_deg=wax)) == figures(replace(WET, wax_deg=wax))
        assert figures(replace(PAGE, wax_deg=wax)).air_from is None
    assert figures(replace(PAGE, wax_deg=91.0)).state == "air"


def test_the_air_stays_by_itself_only_above_a_roughness_of_3_8():
    r = figures(PAGE).air_from
    assert r is not None and f"{r:.1f}" == "3.8" and r > PAGE.roughness
    # There both ways of sitting cost the same: φ·cos θ − (1 − φ) of tops and air, r·cos θ of the whole wet surface.
    # Naga's equation 3 leaves the tops in r, so the two are equal at r·cos θ = φ·cos θ − (1 − φ).
    wax = math.cos(math.radians(105))
    assert r * wax == pytest.approx(0.02 * wax - 0.98, rel=1e-12)


def test_small_drops_stay_and_large_ones_run():
    small, large = figures(replace(PAGE, volume_ul=1.0)), figures(replace(PAGE, volume_ul=50.0))
    assert f"{small.roll_deg:.0f}" == "25" and not small.rolls
    assert f"{large.roll_deg:.1f}" == "4.2" and large.rolls
    assert figures(replace(PAGE, share_pct=40.0)).roll_deg is None
    assert figures(replace(SMOOTH, volume_ul=1.0)).roll_deg is None


def test_water_draws_at_a_grain_4_4_times_as_hard_as_it_clings_to_the_rough_skin():
    assert f"{1 / figures(PAGE).grip:.1f}" == "4.4"
    assert f"{1 / figures(SMOOTH).grip:.2f}" == "0.88"
    # So any skin that a grain touches with less than 88 % of its contact would do.
    assert f"{100 * 4 * lotus_leaf.TENSION_N_M / (3 * lotus_leaf.ADHESION_N_M):.0f}" == "88"
    assert lotus_leaf.REAL_CONTACT == 0.2


def test_on_smooth_wax_the_outcome_hangs_on_the_estimated_work_of_adhesion(monkeypatch):
    # Geyer and others give 0.11 N/m as an order of magnitude; an eighth less and the drop would take the grains along.
    assert figures(SMOOTH).grip > 1
    monkeypatch.setattr(lotus_leaf, "ADHESION_N_M", 0.11 * 7 / 8)
    assert figures(SMOOTH).grip < 1
    # On the rough leaf even four times as much would not keep them.
    monkeypatch.setattr(lotus_leaf, "ADHESION_N_M", 0.11 * 4)
    assert figures(PAGE).grip < 1


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_every_language_states_the_most_a_smooth_material_reaches(code):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["lotus"]
    assert f"{SMOOTH_MOST_DEG}°" in words["model"]["intro"]
    assert SMOOTH_MOST_DEG < min(LEAF_DEG) < figures(PAGE).apparent_deg


def test_the_model_asks_more_tilt_than_was_measured():
    pillars = figures(Setup(volume_ul=6.0, wax_deg=110.0, share_pct=PILLAR_SHARE_PCT, dirty=False))
    assert PILLAR_SHARE_PCT == 6.25 and f"{pillars.roll_deg:.0f}" == "14"
    assert pillars.roll_deg is not None and 1.35 < pillars.roll_deg / max(PILLAR_ROLL_DEG) < 1.45
    leaf = figures(replace(PAGE, dirty=False))
    # The share is chosen for this; the angle then comes out above the measured one.
    assert leaf.roll_deg is not None and 0 < leaf.roll_deg - LEAF_ROLL_DEG < 1
    assert 6 <= leaf.apparent_deg - max(LEAF_DEG) <= 8


def test_the_drop_s_shape_carries_its_weight_and_holds_its_volume():
    """Under the drop the pressure on the disc is its weight and the pull of its edge."""
    for setup in (PAGE, SMOOTH, WET, Setup(volume_ul=50.0), Setup(volume_ul=1.0, surface="smooth", wax_deg=75.0)):
        line, f = outline(setup), figures(setup)
        assert line[0] == (0.0, pytest.approx(f.height_mm)) and line[-1] == (pytest.approx(f.base_mm / 2), 0.0)
        discs = sum(math.pi * (a[0] ** 2 + a[0] * b[0] + b[0] ** 2) / 3 * (a[1] - b[1]) for a, b in pairwise(line))
        assert discs == pytest.approx(setup.volume_ul, rel=2e-3)
        # Near the top the drop is a ball's cap of the radius x²/(2·depth).
        top = line[3][0] ** 2 / (2 * (f.height_mm - line[3][1])) + (f.height_mm - line[3][1]) / 2
        pressure = 2 * lotus_leaf.TENSION_N_M / (top / 1000) + 998 * 9.81 * f.height_mm / 1000
        radius = f.base_mm / 2000
        rim = 2 * math.pi * radius * lotus_leaf.TENSION_N_M * math.sin(math.radians(f.apparent_deg))
        assert (pressure * math.pi * radius**2 - rim) * 1e6 == pytest.approx(f.weight_un, rel=2e-2)


def test_a_small_drop_is_nearly_a_piece_of_a_ball():
    f = figures(Setup(volume_ul=1.0, surface="smooth", wax_deg=90.0))
    assert f.base_mm / 2 == pytest.approx((3 / (2 * math.pi)) ** (1 / 3), rel=0.03)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"surface": "glass"}, "rough with air"),
        ({"volume_ul": 0.5}, "microlitres"),
        ({"tilt_deg": 91.0}, "tilted"),
        ({"wax_deg": 120.0}, "75 to 115"),
        ({"share_pct": 0.1}, "percent"),
        ({"roughness": 2.5}, "1 to 2 times"),
        ({"volume_ul": math.nan}, "microlitres"),
    ],
)
def test_the_engine_refuses_what_is_no_drop_on_a_leaf(change, message):
    with pytest.raises(ValueError, match=message):
        Setup(**change)


def test_the_six_checks_hold_and_state_their_figures():
    found = {r.key: r for r in results("lotus")}
    assert list(found) == ["tops", "soaked", "air", "dust", "edge", "grain"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['tops'].expected:.1f}" == "170.1" and f"{found['soaked'].expected:.1f}" == "121.2"
    assert f"{found['air'].expected:.2f}" == "3.81" and f"{found['dust'].expected:.2f}" == "3.25"
    assert f"{found['edge'].expected:.2f}" == "6.64" and f"{found['grain'].expected:.2f}" == "1.13"
    assert f"{figures(Setup(volume_ul=1.95)).base_mm:.2f}" == "0.50"
