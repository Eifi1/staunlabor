"""The shadow with a halo: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: where the red rings stand and which droplets belong to one, how the three
colours lie, how many rings unequal droplets leave, the ring's size on the cloud, the shadow's; Mie's sum against published values for a
sphere (W. J. Wiscombe's, as the tests of miepython list them); the corona against the diffraction of a disc; the refusals; and the checks
held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glory_brocken as e
from staunlabor.domain.experiments import glory_figures, glory_light

pytestmark = pytest.mark.unit

PAGE = e.Setup()
EQUAL = replace(PAGE, spread_pct=0.0)
SUN = replace(PAGE, side="corona")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/glory"
#: Radii and inequalities over the sliders' whole ranges.
GRID = [(r, s) for r in (4.0, 10.0, 20.0) for s in (0.0, 20.0)]


def _extinction(x: float, index: float) -> float:
    """What a sphere takes out of the light, over its cross-section, from the same coefficients as the rings."""
    terms = e._coefficients(x, index)
    return 2 / x**2 * sum((2 * n + 1) * (a + b) for n, (a, _, b, _) in enumerate(terms, 1))


@pytest.mark.parametrize(("x", "index", "known"), [(10.0, 1.5, 2.8820), (100.0, 1.5, 2.0944), (1000.0, 0.75, 1.997908)])
def test_mie_s_coefficients_are_the_published_ones(x: float, index: float, known: float):
    assert _extinction(x, index) == pytest.approx(known, abs=6e-5)


def test_the_light_straight_back_is_the_published_one():
    # S₁ at 180° for x = 100, m = 1.5, and S₂ of the same size.
    assert e._scattered("glory", 100.0, 1.5)[0] == pytest.approx(2 * (40.77**2 + 51.75**2), rel=1e-3)


def test_the_page_opens_with_a_red_ring_at_2_1_degrees():
    f = glory_figures(PAGE)
    assert (PAGE.side, PAGE.radius_um, PAGE.spread_pct, PAGE.cloud_m, PAGE.seat_pct) == ("glory", 10, 5, 800, 40)
    assert [f"{deg:.1f}" for deg in f.rings_deg] == ["2.1", "3.7", "5.5"] and f.count == 5
    assert f.detour_um == pytest.approx(20 * math.sin(math.radians(f.rings_deg[0])))
    assert (f"{f.ring_m:.0f}", f"{f.nose_deg:.1f}", f"{f.tail_deg:.1f}") == ("30", "1.1", "1.6")
    assert f"{glory_figures(replace(PAGE, cloud_m=2000.0)).ring_m:.0f}" == "75"


def test_the_ring_keeps_its_angle_while_the_shadow_shrinks():
    low, high = (glory_figures(replace(PAGE, cloud_m=m)) for m in (100.0, 2000.0))
    assert low.rings_deg == high.rings_deg
    assert low.nose_deg + low.tail_deg > 2 * low.rings_deg[0] > high.nose_deg + high.tail_deg
    seats = [glory_figures(replace(PAGE, seat_pct=p)) for p in (0.0, 50.0, 100.0)]
    assert {f.rings_deg for f in seats} == {low.rings_deg}
    assert seats[0].nose_deg == 0 and seats[2].tail_deg == 0 and seats[1].nose_deg == pytest.approx(seats[1].tail_deg)


def test_blue_is_brightest_at_1_2_green_at_1_5_and_red_at_1_8_degrees():
    rows = glory_light("glory", 10.0, 5.0)
    ring = [k for k in range(e.ANGLES) if 0.9 < k * e.STEP_DEG < 2.4]
    peaks = [max(ring, key=lambda k, i=i: rows[k][i]) for i in range(3)]
    assert [f"{k * e.STEP_DEG:.1f}" for k in peaks] == ["1.8", "1.5", "1.2"]
    red, green, blue = rows[round(2.14 / e.STEP_DEG)]
    assert red > 1.5 * green and red > 1.5 * blue


def test_the_smaller_the_droplets_the_larger_the_rings():
    radii = (4.0, 8.0, 10.0, 20.0)
    for side, of in (("glory", 21), ("corona", 16)):
        first = [glory_figures(replace(PAGE, side=side, radius_um=r)).rings_deg[0] for r in radii]
        assert first == sorted(first, reverse=True)
        # A rule of thumb: within 7 % over the whole slider (round the Sun, large droplets' rings are widened by its own width).
        assert [deg * r for deg, r in zip(first, radii, strict=True)] == pytest.approx([of] * 4, rel=0.07)
        assert first[0] / first[1] == pytest.approx(2, rel=0.06)
    assert f"{glory_figures(replace(PAGE, radius_um=7.0)).rings_deg[0]:.0f}" == "3"


def test_unequal_droplets_leave_only_the_innermost_ring():
    counts = {s: glory_figures(replace(PAGE, spread_pct=s)).count for s in (0.0, 5.0, 10.0, 20.0)}
    assert counts == {0.0: 5, 5.0: 5, 10.0: 3, 20.0: 1}


@pytest.mark.parametrize("side", ["glory", "corona"])
def test_a_first_red_ring_stands_wherever_the_sliders_do(side: e.Side):
    for radius, spread in GRID:
        f = glory_figures(replace(PAGE, side=side, radius_um=radius, spread_pct=spread))
        assert f.count >= 1 and 0.6 < f.rings_deg[0] < 5.5 and f.exposure > 0


def test_the_photographed_glory_has_8_9_and_15_1_degrees_in_this_model():
    f = glory_figures(replace(EQUAL, radius_um=4.8))
    assert [f"{2 * deg:.1f}" for deg in f.rings_deg[:2]] == ["8.9", "15.1"]


def test_round_the_sun_a_droplet_acts_almost_like_a_disc():
    f = glory_figures(SUN)
    assert f"{f.rings_deg[0]:.1f}" == "1.6" and (f.ring_m, f.nose_deg, f.tail_deg) == (None, None, None)
    # The first dark ring of a disc: sin θ = 3.8317/x, whatever the droplet is made of.
    x = 200.0
    dark = math.degrees(math.asin(3.8317 / x))
    for index in (1.336, 1.5):
        row = e._scattered("corona", x, index)
        found = min(range(round(0.6 * dark / e.STEP_DEG), round(1.4 * dark / e.STEP_DEG)), key=lambda k: row[k])
        assert found * e.STEP_DEG == pytest.approx(dark, rel=0.08)


def test_a_droplet_is_36_wavelengths_wide_and_takes_135_terms():
    assert f"{20 / 0.55:.0f}" == "36" and e.STEPS == 240 and e.LEAST_RISE == 0.05
    assert len(e._coefficients(2 * math.pi * 10 / 0.55, e.index_at(550.0))) == 135


def test_the_sun_is_about_half_a_degree_wide():
    assert f"{2 * e.SUN_RADIUS_DEG:.1f}" == "0.5"


def test_every_language_has_the_page_s_figures():
    paths = sorted(LOCALES.glob("*.json"))
    assert len(paths) == 7
    for path in paths:
        page = json.loads(path.read_text(encoding="utf-8"))["experiments"]["glory"]
        said = {
            ("sweet", "droplet"): ("10", "2.1"),
            ("sweet", "yours"): ("30", "800", "75", "2000"),
            ("sweet", "colours"): ("1.2", "1.5", "1.8", "2.1"),
            ("sweet", "read"): ("3", "7", "20"),
            ("model", "wave"): ("10", "36"),
            ("model", "rule"): ("21", "16", "24"),
            ("model", "photo"): ("8.2", "14.6", "4.8", "8.9", "15.1"),
            ("model", "edge"): ("1947", "14.4"),
            ("model", "shadow"): ("37.57",),
            ("computed", "mie"): ("10", "135"),
            ("computed", "colours"): ("240",),
        }
        for (part, key), figures in said.items():
            text = page[part][key].replace(",", ".")
            for figure in figures:
                assert figure in text, (path.name, part, key, figure)


def test_what_does_not_exist_is_refused():
    for wrong in (
        {"side": "rainbow"},
        {"radius_um": 3.9},
        {"radius_um": 20.1},
        {"spread_pct": -1.0},
        {"spread_pct": 21.0},
        {"cloud_m": 99.0},
        {"cloud_m": 2001.0},
        {"seat_pct": -1.0},
        {"seat_pct": 101.0},
        {"radius_um": math.nan},
    ):
        with pytest.raises(ValueError):
            replace(PAGE, **wrong)


def test_the_checks_hold():
    found = {result.key: result for result in results("glory")}
    assert list(found) == ["first", "second", "photo", "corona", "washed", "shadow"]
    assert [key for key, result in found.items() if result.derived] == ["shadow"]
    assert f"{found['shadow'].expected:.2f}" == "2.15"
