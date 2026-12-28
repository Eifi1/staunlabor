"""The glass that hot water cracks: the engine against the numbers its page states, against another way of reckoning the same wall, and against
what others give.

Every figure in the page's sentences is asserted here: the greatest pull in thin and thick walls and when it comes, which wall holds and which
cracks, the two glasses, cold water in a hot glass, the spoon, the warmed glass; that the series solves the heat equation (against small steps
in time); that the wall's stresses balance; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crackedglass_by_thickness as by_thickness
from staunlabor.domain.experiments import crackedglass_figures as figures
from staunlabor.domain.experiments import crackedglass_moment as moment
from staunlabor.domain.experiments.thermal_shock import (
    DEGREES,
    GLASSFUL_KG,
    KINDS,
    PLACES,
    SPOON_KG,
    STRENGTH,
    TERMS,
    TRANSFER,
    WALL,
    GlassFigures,
    Setup,
    mixed_c,
    shock,
    tension_mpa,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
THIN = Setup(wall_mm=2.0)
#: Cold water in a hot glass, as the page's text has it.
ICY = Setup(glass_c=100.0, water_c=20.0)
#: The first splash on the spoon in the page's text, kg.
SPLASH_KG = 0.02
#: Bradt and Martens's two jumps, °F (Scientific American, 12 September 2012).
JUMPS_F = {"soda": 100, "boro": 330}
#: Wikipedia, "Heat transfer coefficient": water's typical range, W/(m²·K).
TYPICAL_WATER = (500, 10_000)
#: The drawing's shades are at their fullest there (``FULL_MPA`` in ``crackedglass-views.tsx``), and a pour lasts so long on the page
#: (``POUR_S`` in ``crackedglass-page.tsx``).
FULL_MPA, POUR_S = (18, 36), 8
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/crackedglass"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def shown(s: Setup) -> GlassFigures:
    return figures(s, shock(s))


def stepped(s: Setup, seconds: float, cells: int = 200, steps: int = 4000) -> list[float]:
    """The same wall by implicit steps in time over thin slices, from the water to the air: no series, no roots."""
    kind = KINDS[s.kind]
    kappa = kind.conductivity / (kind.density * kind.heat_capacity)
    dx, dt = s.wall_mm / 1000 / cells, seconds / steps
    r = kappa * dt / dx**2
    # The water's film and half a slice of glass, one behind the other.
    into = dt / (kind.density * kind.heat_capacity * dx) / (1 / s.transfer + dx / 2 / kind.conductivity)
    temps = [s.glass_c] * cells
    for _ in range(steps):
        upper: list[float] = []
        right: list[float] = []
        for i in range(cells):
            before = r if i else 0.0
            after = r if i < cells - 1 else 0.0
            film = into if i == 0 else 0.0
            pivot = 1 + before + after + film - (before * upper[-1] if i else 0.0)
            upper.append(after / pivot)
            right.append((temps[i] + film * s.water_c + (before * right[-1] if i else 0.0)) / pivot)
        for i in range(cells - 2, -1, -1):
            right[i] += upper[i] * right[i + 1]
        temps = right
    return temps


@pytest.mark.parametrize("s", [PAGE, ICY, Setup(wall_mm=12.0, transfer=3000.0, kind="boro")])
def test_the_series_gives_the_wall_that_small_steps_in_time_give(s: Setup):
    k = shock(s)
    temps = stepped(s, k.peak_s)
    now = moment(s, k, k.peak_s)
    assert now.temps_c[-1] == pytest.approx(temps[-1], abs=0.05)
    assert now.temps_c[PLACES // 2] == pytest.approx((temps[99] + temps[100]) / 2, abs=0.05)
    kind = KINDS[s.kind]
    mean = sum(temps) / len(temps)
    pulled = temps[-1] if s.water_c > s.glass_c else temps[0]
    pull = kind.young_mpa * kind.expansion / (1 - kind.poisson) * (mean - pulled)
    # The coldest slice's middle lies half a slice behind the face.
    assert pull == pytest.approx(tension_mpa(k, k.peak_s), rel=0.01)


@pytest.mark.parametrize("s", [PAGE, THIN, ICY])
def test_the_walls_stresses_balance_and_the_greatest_pull_is_at_the_side_that_lags(s: Setup):
    k = shock(s)
    for share in (0.1, 1.0, 3.0):
        now = moment(s, k, share * k.peak_s)
        stress = now.stress_mpa
        # The trapezium rule over forty strips; near the hot face the curve is steep.
        whole = sum((a + b) / 2 for a, b in itertools.pairwise(stress)) / (PLACES - 1)
        assert abs(whole) < 0.01 * max(abs(mpa) for mpa in stress)
        face = stress[-1] if s.water_c > s.glass_c else stress[0]
        assert max(stress) == face == pytest.approx(tension_mpa(k, share * k.peak_s))
    start = moment(s, k, 0.0)
    assert start.temps_c == pytest.approx([s.glass_c] * PLACES)
    assert start.stress_mpa == pytest.approx([0.0] * PLACES, abs=1e-9)


def test_boiling_water_cracks_the_thick_glass_and_spares_the_thin():
    thick, thin = shown(PAGE), shown(THIN)
    assert (PAGE.wall_mm, PAGE.glass_c, PAGE.water_c, PAGE.strength_mpa, PAGE.transfer) == (8, 20, 100, 13, 1000)
    assert (round(thick.peak_mpa, 1), round(thin.peak_mpa, 1)) == (15.5, 9.6)
    assert (round(thick.peak_s, 1), round(thin.peak_s, 1)) == (17.5, 1.6)
    assert thick.crack_s == pytest.approx(8.9, abs=0.05) and thin.crack_s is None
    assert shown(Setup(wall_mm=4.0)).crack_s is None
    assert shown(Setup(wall_mm=5.0)).crack_s is not None
    assert (round(thick.biot, 1), round(thin.biot, 1)) == (8.0, 2.0)
    assert thick.end_s == pytest.approx(3 * thick.peak_s)


def test_the_thicker_the_wall_the_stronger_the_pull():
    walls = tuple(1 + i / 2 for i in range(23))
    for s in (PAGE, ICY, replace(PAGE, kind="boro")):
        pulls = by_thickness(s, walls)
        assert all(a < b for a, b in itertools.pairwise(pulls))
        assert by_thickness(s, (s.wall_mm,))[0] == shown(s).peak_mpa


def test_thick_means_more_easily_and_not_earlier():
    weak = {wall: shown(Setup(wall_mm=wall, strength_mpa=8.0)).crack_s for wall in (2.0, 8.0)}
    assert weak[2.0] == pytest.approx(0.8, abs=0.05)
    assert weak[8.0] == pytest.approx(4.1, abs=0.05)


def test_a_degree_makes_so_much_pull_and_not_a_third_of_the_whole_arrives():
    soda = KINDS["soda"]
    per_degree = soda.young_mpa * soda.expansion / (1 - soda.poisson)
    assert round(per_degree, 2) == 0.79
    assert per_degree * 80 == pytest.approx(63)
    # Lu and Fleck's limit for heat that enters without hindrance, which no wall here reaches.
    shares = [shown(Setup(wall_mm=wall, transfer=h)).peak_mpa / 63 for wall in WALL for h in TRANSFER]
    assert max(shares) < 0.3085 < 0.31
    assert TERMS == 120
    assert soda.conductivity / soda.density / soda.heat_capacity == pytest.approx(5.6e-7, abs=5e-9)


def test_borosilicate_glass_bears_three_times_the_jump():
    boro = Setup(kind="boro")
    assert round(shown(boro).peak_mpa, 1) == 4.9 and shown(boro).crack_s is None
    assert 1 / 3 < KINDS["boro"].expansion / KINDS["soda"].expansion < 0.4
    bears = {kind: shown(Setup(kind=kind)).bears_k for kind in KINDS}
    assert {kind: round(k) for kind, k in bears.items()} == {"soda": 67, "boro": 212}
    assert round(bears["boro"] / bears["soda"], 1) == 3.2
    assert {kind: round(f / 1.8) for kind, f in JUMPS_F.items()} == {"soda": 56, "boro": 183}
    # The ratio does not hang on the assumed strength, the two values do.
    strong = {kind: shown(Setup(kind=kind, strength_mpa=26.0)).bears_k for kind in KINDS}
    assert strong["boro"] / strong["soda"] == pytest.approx(bears["boro"] / bears["soda"])
    assert strong["soda"] == pytest.approx(2 * bears["soda"])


def test_the_jump_a_wall_bears_is_the_one_at_which_it_begins_to_crack():
    jump = shown(replace(PAGE, glass_c=0.0)).bears_k
    assert shown(replace(PAGE, glass_c=0.0, water_c=jump - 0.01)).crack_s is None
    assert shown(replace(PAGE, glass_c=0.0, water_c=jump + 0.01)).crack_s is not None


def test_cold_water_in_a_hot_glass_is_worse():
    cold = shown(ICY)
    assert round(cold.peak_mpa) == 35
    assert 2 < cold.peak_mpa / shown(PAGE).peak_mpa < 2.5
    assert cold.crack_s is not None and cold.crack_s < 0.1
    assert shown(replace(ICY, wall_mm=2.0)).crack_s is not None


def test_the_spoon_takes_little_and_the_glass_cracks_all_the_same():
    spoon = shown(replace(PAGE, spoon=True))
    assert (SPOON_KG, GLASSFUL_KG) == (0.03, 0.2)
    assert round(spoon.spoon_k, 1) == 1.3
    assert round(spoon.peak_mpa, 1) == 15.2 and spoon.crack_s is not None
    splashed = mixed_c(100.0, SPLASH_KG)
    assert round(100 - splashed, 1) == 11.5
    after = shown(replace(PAGE, water_c=splashed))
    assert round(after.peak_mpa, 1) == 13.2 and after.crack_s is not None


def test_a_warmed_glass_and_a_gentler_heat_transfer_hold():
    warmed = shown(replace(PAGE, glass_c=40.0))
    assert round(warmed.peak_mpa, 1) == 11.6 and warmed.crack_s is None
    gentle = shown(replace(PAGE, transfer=500.0))
    assert round(gentle.peak_mpa, 1) == 12.8 and gentle.crack_s is None


def test_water_as_warm_as_the_glass_does_nothing():
    same = shown(Setup(glass_c=50.0, water_c=50.0))
    assert same.peak_mpa == 0 and same.crack_s is None


@pytest.mark.parametrize(
    "corner", list(itertools.product(WALL, ((0.0, 100.0), (100.0, 0.0)), TRANSFER, STRENGTH, KINDS))
)
def test_at_the_sliders_ends_the_wall_stays_between_glass_and_water(corner: tuple):
    wall, (glass, water), h, bears, kind = corner
    s = Setup(wall, glass, water, h, bears, kind)
    k = shock(s)
    f = figures(s, k)
    assert 0 < f.peak_mpa < 65 and 0 < f.peak_s < f.end_s < 200
    # The greatest it is: a hair earlier and later the pull is less.
    assert tension_mpa(k, 0.9 * f.peak_s) < f.peak_mpa > tension_mpa(k, 1.1 * f.peak_s)
    if f.crack_s is not None:
        assert tension_mpa(k, f.crack_s) == pytest.approx(bears)
    for seconds in (0.0, f.peak_s / 100, f.peak_s, f.end_s):
        assert all(-1e-6 <= celsius <= 100 + 1e-6 for celsius in moment(s, k, seconds).temps_c)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"wall_mm": 0.5}, "1 to 12"),
        ({"glass_c": math.nan}, "0 to 100"),
        ({"water_c": 101.0}, "0 to 100"),
        ({"transfer": 200.0}, "300 to 3000"),
        ({"strength_mpa": 4.0}, "5 to 50"),
        ({"kind": "lead"}, "soda or boro"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)
    assert DEGREES == (0, 100)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_numbers(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["crackedglass"]
    comma = code in ("es", "fr", "it", "hu")

    def numbers(part: str, key: str) -> list[float]:
        # A hard space parts the thousands (in Chinese a plain one stands there); only three digits join.
        text = re.sub(r"(?<=\d)[\u00a0\u202f ](?=\d{3}\b)", "", words[part][key])
        found = re.findall(r"\d+(?:,\d+)?" if comma else r"\d+(?:\.\d+)?", text)
        return [float(number.replace(",", ".")) for number in found]

    assert numbers("play", "transfer_hint") == list(TYPICAL_WATER)
    assert numbers("play", "caption") == [*FULL_MPA, POUR_S]
    assert numbers("model", "stress") == [0.79]
    assert numbers("model", "thick") == [20, 2, 9.6, 8, 15.5, 13, 4, 5]
    assert sorted(numbers("model", "biot")) == [1, 2, 2, 8, 8]
    assert sorted(numbers("model", "cold")) == [2, 20, 35, 100]
    assert {67, 212, 56, 183, 3.3, 3.2, 13, 8} == set(numbers("computed", "measured"))
    assert numbers("computed", "assumed")[:3] == [1000, 13, 500] and numbers("computed", "assumed")[3:] == [8, 12.8]
    assert sorted(numbers("sweet", "sooner")) == [0.8, 2, 4.1, 8, 8]
    assert [n for n in numbers("sweet", "spoon") if n != 100] == [30, 200, 1.3, 15.5, 15.2]
    assert numbers("sweet", "splash") == [20, 11.5, 13.2]
    assert set(numbers("sweet", "warm")) == {40, 20, 11.6, 8}


def test_every_check_case_holds():
    held = {r.key: r for r in results("crackedglass")}
    assert set(held) == {"hot", "cold", "when", "ratio", "spoon"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert {key for key, r in held.items() if r.derived} == {"spoon"}
    assert f"{held['hot'].expected:.1f} {held['hot'].measured:.1f}" == "15.5 15.5"
    assert 0.0055 < held["hot"].deviation < 0.0065
    assert f"{held['cold'].expected:.0f} {held['cold'].measured:.0f}" == "34 35"
    assert f"{held['when'].expected:.0f} {held['when'].measured:.1f}" == "16 17.5"
    assert 0.09 < held["when"].deviation < 0.11
    assert f"{held['ratio'].expected:.1f} {held['ratio'].measured:.1f}" == "3.3 3.2"
    assert f"{held['spoon'].expected:.1f}" == "1.3"
    # The step's numbers: 14.0 and 836 J a degree, 850 together.
    assert f"{30 * 0.466:.1f} {200 * 4.181:.0f} {30 * 0.466 + 200 * 4.181:.0f}" == "14.0 836 850"
