"""Why the night is black (``nightdark``): every figure the page states, and the engine against its sources.

A line of sight in the page's wood goes 67 m, among the stars 6.9·10²⁴ light years, 500 million million times farther
than light has come; the shares covered at the depths the page names; the shells that all offer the same; the whole
sky's room for 185 000 suns; the drawn pictures against the law; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.nightdark import CASES
from staunlabor.domain.experiments import nightdark_figures
from staunlabor.domain.experiments import olbers_paradox as e

pytestmark = pytest.mark.unit

WOOD = e.Setup()
SKY = e.Setup("sky")

#: How long a sun burns, years (Wikipedia, "Sun": "approximately 10 to 11 billion years as a main-sequence star").
SUN_BURNS_YR = (10e9, 11e9)
#: How much fainter the expansion makes the far starlight at 510 nm in most models (Wesson, ApJ 367, 399, 1991).
WESSON_FACTOR = (3, 4)
#: The microwave background's temperature, K (Wikipedia, "Cosmic microwave background").
BACKGROUND_K = 2.72548


def test_in_the_page_s_wood_one_sees_67_m_on_average():
    f = nightdark_figures(WOOD)
    assert (WOOD.trees_ha, WOOD.trunk_cm, WOOD.depth_m) == (500.0, 30.0, 40.0)
    assert f"{f.free:.0f}" == "67" and f.ages == f.suns == 0
    # Twice as many trunks, or trunks twice as thick, halve the view.
    assert e.free_view(e.Setup(trees_ha=1000.0)) == e.free_view(e.Setup(trunk_cm=60.0)) == f.free / 2
    shares = {depth: f"{100 * nightdark_figures(e.Setup(depth_m=depth)).covered:.0f}" for depth in (40.0, 100.0, 200.0)}
    assert shares == {40.0: "45", 100.0: "78", 200.0: "95"}
    assert f"{100 * e.covered(1):.0f}" == "63"
    assert e.covered(f.closed / f.free) == pytest.approx(0.99)


def test_among_the_stars_one_would_have_to_see_500_million_million_times_farther_than_light_has_come():
    f = nightdark_figures(SKY)
    assert f"{f.free:.1e}" == "6.9e+24" and len(str(int(f.free))) == 25
    assert f"{f.ages:.1e}" == "5.0e+14" and f"{f.reach / 1e9:.1f}" == "13.8"
    assert f"{f.covered:.1e}" == "2.0e-15"
    # 297 million suns to a cube whose side is a good 3 million light years.
    assert e.MEAN_PER_MPC3 == 297e6 and 3.2 < e.PARSEC_M / e.LIGHT_YEAR_M < 3.3


def test_stars_as_thick_as_near_us_would_not_do_either():
    f = nightdark_figures(e.Setup("sky", stars="near"))
    assert e.NEAR_PER_PC3 == 0.14
    assert f"{f.free:.1e}" == "1.5e+16" and 1.0e6 < f.ages < 1.1e6 and f.covered < 1e-6
    # Yet such a sky would not be black today: a sixth of the sun's light, and Kelvin's more still.
    assert f"{f.suns:.2f}" == "0.17" and f.suns == pytest.approx(1 / 6, rel=0.05)
    assert f"{nightdark_figures(e.Setup('sky', stars='kelvin')).suns:.3f}" == "0.297"
    # The real mean's is: under a thousandth of the millionth of a sun below which the page says "black".
    assert nightdark_figures(SKY).suns < 1e-9


def test_waiting_would_not_help_and_the_expansion_is_the_smaller_part():
    free = nightdark_figures(SKY).free
    # The near suns would be out long before the light of the far ones came.
    assert [years / 1e9 for years in SUN_BURNS_YR] == [10, 11] and max(SUN_BURNS_YR) < free / 1e14
    # Three to four times fainter, against a sky that is 5·10¹⁴ times too young.
    assert WESSON_FACTOR == (3, 4) and max(WESSON_FACTOR) < free / e.AGE_YR / 1e14
    assert f"{BACKGROUND_K:.1f}" == "2.7"


def test_kelvin_s_suns_cover_3_87_per_cent_by_his_own_radius_of_the_sun():
    # Three quarters of N·(a/r)², his equation (10), and light's way in his 3¼·10¹⁴ years.
    his = 0.75 * e.KELVIN_SUNS * (7e5 / e.KELVIN_KM) ** 2
    assert 100 * his * 1e11 == pytest.approx(3.87, rel=0.01)
    ours = nightdark_figures(e.Setup("sky", stars="kelvin", years=3.27e14))
    # All discs added up, and what is covered once those behind others are left out.
    assert f"{100 * ours.lengths:.2f}" == "3.81" and f"{100 * ours.covered:.1f}" == "3.7"
    years = e.KELVIN_KM * 1e11 * 1000 / e.LIGHT_YEAR_M
    assert years == pytest.approx(3.27e14, rel=2e-3)


def test_a_covered_sky_would_be_as_bright_as_185_000_suns():
    f = nightdark_figures(e.Setup("sky", years=1e26))
    assert round(f.suns, -3) == 185_000 and f.covered > 0.999_999 and f.drawn == 1


def test_every_shell_offers_the_same_and_hides_what_is_behind():
    parts = e.shells(8, 0.5)
    assert {offered for offered, _ in parts} == {0.5}
    kept = [new for _, new in parts]
    assert all(near > far > 0 for near, far in itertools.pairwise(kept))
    assert sum(kept) == pytest.approx(e.covered(4)) and f"{100 * sum(kept):.0f}" == "98"
    # By hand: at twice the distance four times the stars, each a quarter as large in the sky.
    for r in (1.0, 2.0):
        assert (4 * math.pi * r**2) * (1 / (4 * math.pi * r**2)) == pytest.approx(1)


def test_a_drawn_wood_keeps_what_is_seen_from_the_front():
    s = e.Setup(depth_m=100.0)
    seen = e.trunks(s)
    ends = sorted((a, b) for a, b, _ in seen)
    assert all(0 <= a < b <= e.VIEW_RAD for a, b in ends)
    assert all(b <= c + 1e-12 for (_, b), (c, _) in itertools.pairwise(ends))
    far = [r for *_, r in seen]
    assert far == sorted(far) and far[-1] <= 100
    # A deeper wood keeps every trunk that was there.
    assert e.trunks(e.Setup(depth_m=200.0))[: len(seen)] == seen


def test_the_pictures_cover_on_average_what_the_law_says():
    woods = [nightdark_figures(e.Setup(depth_m=1e6 / 15_000, seed=k)).drawn for k in range(200)]
    assert sum(woods) / len(woods) == pytest.approx(e.covered(1), abs=0.015)
    skies = [sum(far <= 1 for far in e.patch_ends(k)) / len(e.patch_ends(k)) for k in range(60)]
    assert sum(skies) / len(skies) == pytest.approx(e.covered(1), abs=0.04)


def test_the_page_s_own_pictures_lie_near_the_law():
    for depth in (40.0, 100.0, 200.0):
        f = nightdark_figures(e.Setup(depth_m=depth))
        assert f.drawn == pytest.approx(f.covered, abs=0.02)
    for lengths in (0.5, 1.0, 2.0, 3.0):
        f = nightdark_figures(e.Setup("sky", years=lengths * e.free_view(SKY)))
        assert f.drawn == pytest.approx(f.covered, abs=0.03)


def test_past_five_free_views_the_sky_is_drawn_full():
    assert e.PATCH_REACH == 5 and f"{100 * (1 - e.covered(5)):.1f}" == "0.7"
    assert nightdark_figures(e.Setup("sky", years=5.01 * e.free_view(SKY))).drawn == 1
    assert nightdark_figures(SKY).drawn == 0


def test_the_generator_is_mulberry32():
    # The first two numbers of the seed 0, by the generator's own definition worked out in 32-bit steps.
    def word(state: int) -> float:
        t = ((state ^ (state >> 15)) * (1 | state)) % 2**32
        t = (t + ((t ^ (t >> 7)) * (61 | t)) % 2**32) % 2**32 ^ t
        return ((t ^ (t >> 14)) % 2**32) / 2**32

    draws = e._draws(0)
    assert [next(draws), next(draws)] == [word(0x6D2B79F5), word(2 * 0x6D2B79F5 % 2**32)]


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"place": "sea"}, "the forest or into the sky"),
        ({"stars": "none"}, "as Kelvin had them"),
        ({"trees_ha": 99.0}, "100 to 1500 trees"),
        ({"trees_ha": math.nan}, "100 to 1500 trees"),
        ({"trunk_cm": 81.0}, "10 to 80 cm"),
        ({"depth_m": 4.0}, "5 to 300 m"),
        ({"years": 1e27}, "10⁹ to 10²⁶ years"),
        ({"seed": -1}, "below 2³²"),
        ({"seed": 1.5}, "below 2³²"),
        ({"seed": True}, "below 2³²"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        e.Setup(**change)


def test_the_checks_hold_and_have_the_figures_their_words_state():
    found = {r.key: r for r in results("nightdark")}
    assert {key: f"{r.expected:.2f}" for key, r in found.items()} == {
        "kelvin": "3.87",
        "free": "6.88",
        "wood": "77.69",
        "bright": "184979.65",
        "drawn": "77.69",
    }
    assert f"{found['drawn'].measured:.1f}" == "77.6" and f"{found['free'].measured:.3f}" == "6.877"
    assert f"{e.suns_per_m3('mean'):.3e}" == "1.011e-59" and f"{math.pi * e.SUN_M**2:.4g}" == "1.521e+18"
    assert all(r.deviation <= r.tolerance for r in found.values()) and len(CASES) == 5
