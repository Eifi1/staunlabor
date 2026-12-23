"""The salted ice's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: five grams of salt
on ice at 0 °C, −21.1 °C, 14.4 g melted for 4.8 kJ and 4.4 g dissolved for 0.2, the
5.0 kJ the cooling gives; the textbook's line 0.64 against 0.58 K for a gram, up to
10 % too much below about 18 % and 19.3 instead of 21.1 at the curve's end; 3.3, 6.1
and 11.7 g of ice a gram of salt; the road's 0.19 mm; Clarke and Glew's values 0.21 K
off at most; the balance of heat kept in every state; the winter services' chart; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    freezing_point,
    saltice_figures,
    saltice_freezing_c,
    saltice_ice_per_salt,
    saltice_line_c,
)

pytestmark = pytest.mark.unit

#: The page's words, English.
LOCALE = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
SAID = json.loads(LOCALE.read_text(encoding="utf-8"))["experiments"]["saltice"]["sweet"]
#: Tiefbauamt Graubünden, TBA-Info 67 (2006): "10 bis 15 Gramm Salz pro Quadratmeter Strasse".
GRISONS_G_M2 = (10, 15)
#: Wisconsin–Green Bay's chart: the pavement, °F, and how long the melting takes there.
SERVICE_TIMES = {30.0: "five minutes", 15.0: "an hour"}
#: The Minnesota Stormwater Manual's lowest practical melting temperature of calcium chloride, °F.
CALCIUM_CHLORIDE_F = -20.0

#: Clarke and Glew's table 16 B: % of salt by weight, and where that brine freezes, °C.
CLARKE_GLEW = (
    (1.0, -0.592594),
    (2.0, -1.184507),
    (3.0, -1.78782),
    (4.0, -2.40608),
    (5.0, -3.04197),
    (6.0, -3.69802),
    (7.0, -4.37676),
    (8.0, -5.08076),
    (9.0, -5.81271),
    (10.0, -6.57538),
    (11.0, -7.3717),
    (12.0, -8.2046),
    (13.0, -9.0774),
    (14.0, -9.9933),
    (15.0, -10.9559),
    (16.0, -11.969),
    (17.0, -13.0366),
    (18.0, -14.163),
    (19.0, -15.3529),
    (20.0, -16.611),
    (21.0, -17.9448),
    (22.0, -19.3589),
    (23.0, -20.862),
)


def glass(ice_c: float = 0.0, salt_g: float = 0.0, heat_kj: float = 0.0) -> freezing_point.SaltIceFigures:
    return saltice_figures(freezing_point.Mix(ice_c, salt_g, heat_kj))


def test_five_grams_of_salt_take_the_glass_to_its_coldest():
    f = glass(salt_g=5)
    assert (f.stage, f.celsius) == ("plateau", -21.1)
    assert [f"{v:.1f}" for v in (f.melted_g, f.dissolved_g, f.melting_kj, f.dissolving_kj)] == [
        "14.4",
        "4.4",
        "4.8",
        "0.2",
    ]
    assert f"{f.melting_kj + f.dissolving_kj:.1f}" == "5.0"
    # The page's C: what the contents give for every degree.
    assert 1000 * (f.melting_kj + f.dissolving_kj) / 21.1 == pytest.approx(237, abs=1)
    # Ten grams, and forty, take it no further.
    assert {glass(salt_g=s).celsius for s in (5, 10, 40)} == {-21.1}
    assert f"{glass(salt_g=40).melted_g:.1f}" == "16.5"


def test_less_salt_stops_sooner():
    assert [f"{glass(salt_g=s).celsius:.1f}" for s in (1, 3)] == ["-9.8", "-17.3"]
    assert glass(salt_g=1).stage == glass(salt_g=4.3).stage == "climbing"
    assert glass(salt_g=4.5).stage == "plateau"
    # "More salt makes it colder", as long as it is all dissolved.
    cold = [glass(salt_g=s / 10).celsius for s in range(1, 44)]
    assert all(b < a for a, b in itertools.pairwise(cold))


def test_the_heat_in_the_glass_is_what_it_was_and_what_came_in():
    """The balance written out again: contents counted from ice, salt and water at 0 °C."""
    for ice_c, salt, heat in itertools.product(
        (-25.0, -10.0, 0.0), (0.0, 1.0, 5.0, 25.0, 40.0), (0.0, 2.0, 12.0, 24.0)
    ):
        f = glass(ice_c, salt, heat)
        percent = f.percent or 0.0
        brine = f.melted_g + f.dissolved_g
        kept = (100 - f.melted_g) * 2.05 + (salt - f.dissolved_g) * 0.853 + brine * (4.2195 - 0.04147 * percent)
        now = kept * f.celsius / 1000 + f.melting_kj + f.dissolving_kj
        start = (100 * 2.05 + salt * 0.853) * ice_c / 1000
        assert now == pytest.approx(start + f.heat_kj, abs=1e-9), (ice_c, salt, heat)
        if f.stage in ("plateau", "climbing"):
            assert saltice_freezing_c(min(23.3, percent)) == pytest.approx(f.celsius, abs=1e-6)


def test_heat_never_cools_the_glass_nor_freezes_the_ice_again():
    for ice_c, salt in itertools.product((-25.0, -21.1, -5.0, 0.0), (0.0, 0.5, 4.0, 10.0, 40.0)):
        course = [glass(ice_c, salt, kj / 2) for kj in range(0, 91)]
        assert all(b.celsius >= a.celsius - 1e-9 for a, b in itertools.pairwise(course))
        assert all(b.melted_g >= a.melted_g - 1e-9 for a, b in itertools.pairwise(course))
        assert course[0].celsius <= ice_c + 1e-9
        assert course[-1].stage == "gone" and course[-1].melted_g == 100


def test_ice_colder_than_the_brine_s_end_does_not_melt():
    for salt in (0.5, 30.0, 40.0):
        assert glass(-25, salt).stage == glass(-21.2, salt).stage == "frozen"
        assert glass(-25, salt).melted_g == 0 and glass(-25, salt).percent is None
    assert glass(-21.0, 30).melted_g > 0
    # Warmed by the room to −21.1 °C, it does.
    assert glass(-25, 30, 3).stage == "plateau"


def test_without_salt_the_ice_melts_at_zero():
    assert (glass().celsius, glass().melted_g) == (0, 0)
    assert (glass(-5).stage, glass(-5).celsius) == ("ice", pytest.approx(-5))
    assert glass(heat_kj=10).celsius == 0 and glass(heat_kj=10).melted_g > 0
    assert f"{glass(heat_kj=45).heat_end_kj:.1f}" == "33.4"


def test_the_textbook_s_line_is_a_tenth_off_and_then_too_short():
    for_a_gram = 100 / 101
    assert f"{-saltice_line_c(for_a_gram):.2f}" == "0.64"
    assert f"{-saltice_freezing_c(for_a_gram):.2f}" == "0.58"
    assert f"{-saltice_line_c(23.3):.1f}" == "19.3" and saltice_freezing_c(23.3) == -21.1
    ratios = {p / 10: saltice_line_c(p / 10) / saltice_freezing_c(p / 10) for p in range(5, 234)}
    assert f"{100 * (max(ratios.values()) - 1):.0f}" == "10"
    assert all(r > 1 for p, r in ratios.items() if p <= 17) and all(r < 1 for p, r in ratios.items() if p >= 18)
    # The 1.86 is the melting's own: M·R·T²/ΔH.
    assert f"{0.0180153 * 8.31446 * 273.15**2 / (333.55 * 18.0153):.2f}" == "1.86"


def test_the_curve_lies_near_clarke_and_glew_s():
    assert len(freezing_point.FREEZING) == 19
    assert max(abs(saltice_freezing_c(p) - t) for p, t in CLARKE_GLEW) < 0.21
    assert [f"{saltice_freezing_c(p):.2f}" for p in (20.0,)] == ["-16.46"]


def test_a_gram_of_salt_melts_less_the_colder_the_ground():
    assert [f"{saltice_ice_per_salt(t):.1f}" for t in (-21.1, -10, -5)] == ["3.3", "6.1", "11.7"]
    assert f"{glass(salt_g=30).melted_per_salt:.2f}" == "3.29"
    # 15 g on a square metre at −5 °C, ice of 0.917 g/cm³: the layer's thickness.
    assert f"{15 * saltice_ice_per_salt(-5) / 917:.2f}" == "0.19"


def test_the_winter_services_chart_lies_on_the_curve():
    in_celsius = {f: (f - 32) / 1.8 for f, _ in freezing_point.SERVICE_CHART}
    assert [f"{in_celsius[f]:.0f}" for f in (30.0, 15.0, 10.0)] == ["-1", "-9", "-12"]
    assert f"{in_celsius[-6.0]:.1f}" == "-21.1" and f"{(freezing_point.SERVICE_LEAST_F - 32) / 1.8:.1f}" == "-9.4"
    # 30 °F, where the curve is steepest, is 13 % off; the others 5.4 % at most (5 °F).
    off = {f: saltice_ice_per_salt(max(-21.1, in_celsius[f])) / g - 1 for f, g in freezing_point.SERVICE_CHART}
    assert off.pop(30.0) == pytest.approx(0.13, abs=0.005)
    assert max(abs(share) for share in off.values()) == pytest.approx(0.054, abs=5e-4)


def test_the_road_s_figures_are_the_sources_own():
    assert "{} to {} g".format(*GRISONS_G_M2) in SAID["road"]
    assert f"{GRISONS_G_M2[1]} g of it melt a layer" in SAID["road"]
    for fahrenheit, time in SERVICE_TIMES.items():
        assert f"{time} at −{abs((fahrenheit - 32) / 1.8):.0f} °C" in SAID["practice"]
    assert f"down to −{abs((CALCIUM_CHLORIDE_F - 32) / 1.8):.0f} °C" in SAID["practice"]


def test_the_cold_store_and_the_illinois_sixth():
    f = glass(-21.1, 31, 45)
    assert f"{1000 * f.heat_end_kj / (100 + f.dissolved_g):.0f}" == "234"
    # Enough salt for −18 °C: about an eighth of the ice melts.
    low, high = 1.0, 4.0
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if glass(salt_g=middle).celsius > -18 else (low, middle)
    assert 100 / glass(salt_g=low).melted_g == pytest.approx(8, abs=0.5)


def test_what_no_glass_holds_is_refused():
    for mix in ((-25.1, 0, 0), (0.1, 0, 0), (0, -1, 0), (0, 40.1, 0), (0, 0, -1), (0, 0, 46), (math.nan, 0, 0)):
        with pytest.raises(ValueError):
            freezing_point.Mix(*mix)
    for call, value in (
        (saltice_freezing_c, 23.4),
        (saltice_freezing_c, -0.1),
        (saltice_line_c, 100.0),
        (saltice_ice_per_salt, -21.2),
        (saltice_ice_per_salt, 0.0),
    ):
        with pytest.raises(ValueError):
            call(value)


def test_the_checks_say_what_their_words_say():
    found = {r.key: r for r in results("saltice")}
    assert list(found) == ["coldest", "twenty", "line", "gram", "store", "closed"]
    assert found["twenty"].measured == pytest.approx(-16.46)
    assert found["line"].expected == pytest.approx(-0.637, abs=5e-4)
    assert found["line"].measured == pytest.approx(-0.584, abs=5e-4)
    assert found["gram"].measured == pytest.approx(3.29, abs=5e-3)
    # The step's numbers: the salt a gram of ice goes with, its heat of solution, and what the brine gives more.
    share = 23.3 / 76.7
    brine = (1 + share) * (3.2656 - 0.3 * 0.0415)
    assert [f"{share:.3f}", f"{share * 2474.9 / 58.44:.1f}"] == ["0.304", "12.9"]
    assert f"{(brine - 2.05 - share * 0.853) * 21.1:.1f}" == "40.8"
