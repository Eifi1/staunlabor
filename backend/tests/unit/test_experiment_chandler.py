"""The pole's walk, against the IERS path and the words of the page ``chandler``.

Every figure in the page's words is asserted here: 303.6 days for a rigid Earth, 434 at 30 %, the beat of 6.3 years, 7.5 and 2.9 m; the
measured path's 8.4 m in September 1990 and 1.1 m in March 2000; that the constants fitted to that path are its least-squares fit; and
that the words carry the sources' figures.
"""

from __future__ import annotations

import cmath
import json
import math
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.chandler import CASES
from staunlabor.domain.experiments import chandler_wobble as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/chandler"


def at(yielding_pct: float = 30.0, chandler_m: float = 5.2, yearly_m: float = 2.3) -> e.ChandlerFigures:
    return e.figures(e.Setup(yielding_pct, chandler_m, yearly_m))


def solved(rows: list[list[complex]], right: list[complex]) -> list[complex]:
    """The solution of a small set of linear equations."""
    m = [[*row, value] for row, value in zip(rows, right, strict=True)]
    for i in range(len(m)):
        pivot = max(range(i, len(m)), key=lambda k: abs(m[k][i]))
        m[i], m[pivot] = m[pivot], m[i]
        for k in range(len(m)):
            if k != i:
                share = m[k][i] / m[i][i]
                m[k] = [a - share * b for a, b in zip(m[k], m[i], strict=True)]
    return [m[i][-1] / m[i][i] for i in range(len(m))]


def fit(period_d: float) -> tuple[list[complex], float]:
    """Middle, drift, free wobble and yearly swing of the measured path, in mas, least squares, and what is left over, m. A place is
    towards Greenwich plus i times towards 90 degrees east."""
    places = [(k / 10, complex(x, -y)) for k, (x, y) in enumerate(zip(e.PATH_MAS[::2], e.PATH_MAS[1::2], strict=True))]

    def basis(t: float) -> list[complex]:
        return [1, t - 10, cmath.exp(2j * math.pi * t * e.YEAR_D / period_d), cmath.exp(2j * math.pi * t)]

    rows = [
        [complex(sum(basis(t)[i].conjugate() * basis(t)[j] for t, _ in places)) for j in range(4)] for i in range(4)
    ]
    found = solved(rows, [complex(sum(basis(t)[i].conjugate() * z for t, z in places)) for i in range(4)])
    left = sum(abs(z - sum(c * b for c, b in zip(found, basis(t), strict=True))) ** 2 for t, z in places)
    return found, math.sqrt(left / len(places)) * e.MAS_M


def test_a_rigid_earth_has_303_6_days_and_a_yielding_one_434():
    f = at()
    assert (f"{f.rigid_d:.1f}", f"{f.period_d:.0f}", f"{f.period_d:.1f}") == ("303.6", "434", "433.8")
    assert f"{f.period_months:.1f}" == "14.3"
    assert at(0).period_d == f.rigid_d
    assert f"{e.SIDEREAL_D:.3f}" == "0.997"


def test_the_circle_swells_every_6_3_years_between_2_9_and_7_5_metres():
    f = at()
    assert (f"{f.beat_y:.1f}", f"{f.widest_m:.1f}", f"{f.narrowest_m:.1f}") == ("6.3", "7.5", "2.9")
    distances = [e.pole(e.Setup(), 1985 + k / 100).distance_m for k in range(2001)]
    assert max(distances) == pytest.approx(f.widest_m, abs=0.01)
    assert min(distances) == pytest.approx(f.narrowest_m, abs=0.01)
    # The widest circles, one beat after the other, the first of them where the page opens.
    tops = [1985 + k / 100 for k in range(1, 2000) if distances[k] > max(distances[k - 1], distances[k + 1])]
    assert tops[0] == pytest.approx(1990.5, abs=0.05)
    assert tops[1] - tops[0] == pytest.approx(f.beat_y, abs=0.02)


def test_two_circles_of_almost_one_year_do_not_swell():
    assert at(17).beat_y is None
    assert f"{at(17).period_d:.0f}" == "366"
    assert at(16.5).beat_y is None or at(16.5).beat_y <= e.LONGEST_BEAT_Y
    assert at(0).beat_y == pytest.approx(4.93, abs=0.01)


def test_the_pole_goes_round_as_the_earth_turns():
    here, soon = e.pole(e.Setup(), 1990.0), e.pole(e.Setup(), 1990.01)
    assert here.greenwich_m * soon.east_m - here.east_m * soon.greenwich_m > 0
    seen = e.measured()
    turning = [a.greenwich_m * b.east_m - a.east_m * b.greenwich_m for a, b in pairwise(seen)]
    assert sum(t > 0 for t in turning) > 0.9 * len(turning)


def test_the_measured_path_was_widest_in_september_1990_and_narrowest_in_march_2000():
    distances = [p.distance_m for p in e.measured()]
    assert len(distances) == 201
    widest, narrowest = max(distances), min(distances)
    assert (f"{widest:.1f}", distances.index(widest)) == ("8.4", 57)
    assert (f"{narrowest:.1f}", distances.index(narrowest)) == ("1.1", 152)
    # 0.7 of a year is mid-September, 0.2 mid-March; a latitude is off by at most this angle, under a third of an arcsecond.
    assert widest / e.MAS_M / 1000 < 1 / 3


def test_the_fitted_constants_are_the_least_squares_fit():
    (middle, drift, free, yearly), left = fit(at().period_d)
    assert (round(middle.real, 1), round(middle.imag, 1)) == e.MIDDLE_MAS
    assert (round(drift.real, 2), round(drift.imag, 2)) == e.DRIFT_MAS
    assert (f"{abs(free) * e.MAS_M:.1f}", f"{abs(yearly) * e.MAS_M:.1f}") == ("5.2", "2.3")
    assert round(math.degrees(cmath.phase(free)), 1) == pytest.approx(e.CHANDLER_DEG)
    assert round(math.degrees(cmath.phase(yearly)), 1) == pytest.approx(e.YEARLY_DEG)
    assert at().miss_m == pytest.approx(left, abs=0.001)
    # Everything fitted anew for each period: the best whole day is 434.
    assert min(range(300, 500), key=lambda days: fit(days)[1]) == 434


def test_the_period_shows_sharply_and_a_rigid_earth_misses():
    assert (f"{at().miss_m:.1f}", f"{at(0).miss_m:.1f}") == ("1.2", "7.3")
    # With everything else fitted anew, the period next to it still misses about twice as far.
    best = fit(at().period_d)[1]
    assert [round(fit(at(pct).period_d)[1] / best, 1) for pct in (29, 31)] == [2.2, 2.0]
    assert min(range(101), key=lambda step: at(step / 2).miss_m) == 60


def test_the_angle_and_the_drift_on_the_ground():
    assert f"{100 * e.MAS_M:.1f}" == "3.1"
    assert f"{e.POLAR_RADIUS_M / 1000:.0f}" == "6357"
    assert f"{at(yearly_m=0).widest_arcsec:.2f}" == "0.17"
    assert f"{100 * math.hypot(*e.DRIFT_MAS) * e.MAS_M:.0f}" == "9"
    assert f"{-math.degrees(math.atan2(e.DRIFT_MAS[1], e.DRIFT_MAS[0])):.1f}" == "81.5"


def test_without_one_swing_the_circle_keeps_its_size():
    for setup in (e.Setup(chandler_m=0.0), e.Setup(yearly_m=0.0)):
        distances = [e.pole(setup, 1985 + k / 7).distance_m for k in range(140)]
        assert max(distances) - min(distances) < 1e-9
    assert e.pole(e.Setup(30.0, 0.0, 0.0), 2005).distance_m == 0


@pytest.mark.parametrize(
    "change",
    [
        {"yielding_pct": -1},
        {"yielding_pct": 51},
        {"yielding_pct": float("nan")},
        {"chandler_m": 8.1},
        {"yearly_m": 4.1},
    ],
)
def test_refuses_what_is_beyond_the_sliders(change):
    with pytest.raises(ValueError):
        e.Setup(**change)


@pytest.mark.parametrize("year", [1984.9, 2005.1, float("nan")])
def test_refuses_a_year_without_a_measured_path(year):
    with pytest.raises(ValueError):
        e.pole(e.Setup(), year)


def test_the_checks_hold():
    found = {r.key: r for r in results("chandler")}
    assert len(found) == len(CASES) == 6
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['closest'].measured:.1f}" == "433.8"
    assert f"{found['beat'].measured:.2f}" == "6.39"
    assert f"{found['beat'].setting['yielding_pct']:.1f}" == "29.9"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_these_figures(code):
    words = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    page = json.dumps(json.loads(words)["experiments"]["chandler"], ensure_ascii=False)
    point = "." if code in ("de-CH", "en", "zh") else ","
    for figure in ("303.6", "8.4", "1.1", "6.3", "5.2", "2.3", "1.2", "7.3", "0.997", "3.1"):
        assert figure.replace(".", point) in page, figure
    # What is a source's alone: Euler's 305 days, Chandler's 433 in 1891, 68 years, absent after 2015 (Wikipedia).
    assert all(figure in page for figure in ("1765", "305", "1891", "433", "68", "2015", "1996"))
