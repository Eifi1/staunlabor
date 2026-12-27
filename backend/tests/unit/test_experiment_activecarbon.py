"""A football pitch in a spoon: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 1174 m² in a gram with slits of 1 nm, a pitch in 6 g and those 6 g in a
spoon; half of it at 2 nm, a tenth at 10 nm where 12 % of the dye runs through at once; ordinary charcoal's 2 to 5 m²; the wall
0.83 nm thick; 2 g of dye held, 198 L to fill, 150 L clean in 12.5 days; 347 L with twice the charcoal; Langmuir's 11, 56 and
93 %; six measured carbons between 3 % over and 11 % under; and the checks' figures. The filter is held to a run in small steps.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import activecarbon as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import activated_carbon as e

pytestmark = pytest.mark.unit

#: Wikipedia, "Activated carbon": charcoal before activation, m²/g; the loose carbon's density, g/mL. A tablespoon, mL.
PLAIN_M2_G = (2.0, 5.0)
LOOSE_G_ML = (0.4, 0.5)
SPOON_ML = 15.0
#: The rates of Thomas's formula in the two column studies, L/(mg·min): acyclovir's lowest, indigo carmine's highest.
RATES = (1.35e-5, 11.827e-5)
#: The dye molecule's length, nm (Lawtae and Tangsathitkulchai, §3.2), and the narrowest pore that lets it in, after Graham.
DYE_LONG_NM = 1.447
NARROWEST_NM = 1.33


def _shown(**change: float) -> e.FilterFigures:
    return e.figures(e.Filter(**change))


def test_six_grams_with_slits_of_a_nanometre_have_a_football_pitch_of_wall():
    shown = _shown()
    assert f"{shown.gram_m2:.0f}" == "1174" and f"{shown.area_m2:.0f}" == "7044"
    assert e.PITCH_M2 == 7140 and f"{shown.pitches:.2f}" == "0.99"
    # The wall between two slits, and what is hollow of a grain: a good half.
    assert f"{shown.wall_nm:.2f}" == "0.83"
    assert 1 / (1 + shown.wall_nm) == pytest.approx(0.55, abs=0.005)


def test_six_grams_are_a_level_tablespoon():
    assert [round(SPOON_ML * density, 1) for density in LOOSE_G_ML] == [6.0, 7.5]


def test_pores_twice_as_wide_have_half_the_wall_and_wide_ones_are_plain_charcoal():
    assert _shown(pore_nm=2.0).gram_m2 == pytest.approx(587)
    assert f"{_shown(pore_nm=10.0).gram_m2:.0f}" == "117"
    coarse = _shown(pore_nm=300.0).gram_m2
    assert f"{coarse:.1f}" == "3.9" and PLAIN_M2_G[0] < coarse < PLAIN_M2_G[1]


def test_the_wall_and_the_hollow_make_up_the_grain():
    for pore in (0.9, 1.0, 10.0, 300.0):
        shown = _shown(pore_nm=pore)
        # Half the surface times slit and wall is the volume of a gram, hollow and solid.
        volume = shown.gram_m2 / 2 * (pore + shown.wall_nm) * 1e-3
        assert volume == pytest.approx(e.PORES_CM3_G + 1 / e.SOLID_G_CM3)


def test_one_layer_of_dye_is_what_six_measured_carbons_hold_within_eleven_per_cent():
    off = [100 * (e.layer_mg_g(surface) / held - 1) for surface, held in e.CARBONS]
    assert f"{max(off):.0f}" == "3" and f"{min(off):.0f}" == "-11"
    assert f"{e.layer_mg_g(1140):.0f}" == "577"


def test_the_wall_is_covered_to_11_56_and_93_per_cent():
    assert [f"{100 * _shown(dye_mg_l=dye).cover:.0f}" for dye in (1.0, 10.0, 100.0)] == ["11", "56", "93"]


def test_the_page_filter_holds_two_grams_of_dye_and_lets_150_litres_out_clean():
    shown = _shown()
    assert f"{shown.full_mg / 1000:.1f}" == "2.0" and f"{shown.full_mg / 6000:.2f}" == "0.33"
    assert f"{shown.full_l:.0f}" == "198" and f"{shown.clean_l:.0f}" == "150"
    assert f"{shown.clean_days:.1f}" == "12.5"
    assert shown.leak < 1e-8


def test_twice_the_charcoal_cleans_more_than_twice_the_water():
    one, two = _shown().clean_l, _shown(carbon_g=12.0).clean_l
    assert f"{two:.0f}" == "347" and f"{two / one:.1f}" == "2.3"


def test_ten_times_wider_pores_let_the_blue_through_at_once():
    shown = _shown(pore_nm=10.0)
    assert shown.clean_l == 0 and shown.clean_days == 0 and f"{100 * shown.leak:.0f}" == "12"


def test_the_assumed_rate_lies_among_the_measured_ones():
    assert RATES[0] < e.RATE_L_MG_MIN < RATES[1]


def test_the_molecule_is_longer_than_the_slit_is_wide():
    assert DYE_LONG_NM > NARROWEST_NM > e.Filter().pore_nm


def _march(filter_: e.Filter, filled: float, cells: int = 200) -> tuple[list[float], list[float]]:
    """Thomas's two equations in small steps: down the bed ``u' = −R``, in time ``y' = R``, ``R = u(1 − y) − r·y(1 − u)``."""
    strength = e.RATE_L_MG_MIN * e.layer_mg_g(e.surface_m2_g(filter_.pore_nm)) * filter_.carbon_g / e.FLOW_L_MIN
    bare = 1 / (1 + e.AFFINITY_L_MG * filter_.dye_mg_l)
    step = strength / cells
    steps = max(300, math.ceil(strength * filled / step))
    tick = strength * filled / steps

    def water(y: list[float]) -> list[float]:
        u = [1.0]
        for above, under in itertools.pairwise(y):
            y_mean = (above + under) / 2
            loss, gain = 1 - y_mean + bare * y_mean, bare * y_mean
            u.append((u[-1] * (1 - loss * step / 2) + gain * step) / (1 + loss * step / 2))
        return u

    def rate(u: list[float], y: list[float]) -> list[float]:
        return [a * (1 - b) - bare * b * (1 - a) for a, b in zip(u, y, strict=True)]

    y = [0.0] * (cells + 1)
    for _ in range(steps):
        first = rate(water(y), y)
        ahead = [b + tick * f for b, f in zip(y, first, strict=True)]
        second = rate(water(ahead), ahead)
        y = [b + tick / 2 * (f + s) for b, f, s in zip(y, first, second, strict=True)]
    return water(y), y


@pytest.mark.parametrize(
    ("filter_", "filled"),
    [(e.Filter(), 0.75), (e.Filter(10.0), 0.5), (e.Filter(dye_mg_l=1.0), 1.0), (e.Filter(2.0, 6.0, 100.0), 1.3)],
)
def test_the_filter_is_thomas_equations_solved(filter_: e.Filter, filled: float):
    water, taken = _march(filter_, filled)
    for cell in (0, 100, 200):
        assert e.moment(filter_, filled, cell / 200) == pytest.approx((water[cell], taken[cell]), abs=6e-4)


def test_the_dye_that_ran_in_is_on_the_charcoal_or_ran_out():
    filter_, n = e.Filter(3.0), 400
    held = sum(e.moment(filter_, 1.2, (i + 0.5) / n)[1] for i in range(n)) / n
    out = sum(e.moment(filter_, 1.2 * (i + 0.5) / n, 1.0)[0] for i in range(n)) * 1.2 / n
    assert held + out == pytest.approx(1.2, rel=1e-4)


def test_the_water_is_clean_up_to_a_twentieth():
    shown = _shown()
    assert e.moment(e.Filter(), shown.clean_l / shown.full_l, 1.0)[0] == pytest.approx(e.CLEAN_SHARE, rel=1e-9)
    assert e.moment(e.Filter(), 0.0, 1.0)[0] == pytest.approx(shown.leak)
    assert e.moment(e.Filter(), 0.0, 0.0) == pytest.approx((1.0, 0.0))


def test_every_corner_of_the_sliders_gives_shares():
    lows_highs = list(e.BOUNDS.values())
    for pore in lows_highs[0]:
        for carbon in lows_highs[1]:
            for dye in lows_highs[2]:
                filter_ = e.Filter(pore, carbon, dye)
                last = -1.0
                for i in range(17):
                    out, taken = e.moment(filter_, i / 10, 1.0)
                    assert last - 1e-12 <= out <= 1 + 1e-9 and -1e-12 <= taken <= 1 + 1e-9
                    last = out
                assert 0 <= e.figures(filter_).clean_l < e.figures(filter_).full_l


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"pore_nm": 0.8}, "pore_nm is 0.9 to 300"),
        ({"carbon_g": 21.0}, "carbon_g is 1 to 20"),
        ({"dye_mg_l": math.nan}, "dye_mg_l is 1 to 100"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Filter(**change)


def test_it_refuses_a_moment_outside_the_run_or_the_bed():
    with pytest.raises(ValueError, match=r"filled is 0 to 1\.6"):
        e.moment(e.Filter(), 1.7, 1.0)
    with pytest.raises(ValueError, match="depth is 0 to 1"):
        e.moment(e.Filter(), 1.0, -0.1)


def test_every_check_holds_and_says_what_its_words_say():
    found = {result.key: result for result in results("activecarbon")}
    assert list(found) == [case.key for case in checks.CASES]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert [key for key, result in found.items() if result.derived] == ["surface", "half", "front"]
    assert f"{found['surface'].measured:.0f}" == "1140"
    assert [f"{found[key].measured:.0f}" for key in ("layer_a1", "layer_a3", "layer_a5")] == ["471", "577", "643"]
    assert [f"{100 * found[key].deviation:.0f}" for key in ("layer_a1", "layer_a3", "layer_a5")] == ["3", "11", "10"]
    assert f"{found['front'].expected:.1f}" == "148.9" and f"{found['front'].measured:.1f}" == "150.1"
