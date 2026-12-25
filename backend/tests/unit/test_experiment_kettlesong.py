"""Loud before it boils (``kettlesong``): every figure its page states, the size of the bubbles that cancels, and what the
engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import simmering_kettle as e

pytestmark = pytest.mark.unit


def _figures(water_c: float, power_w: float = 2000.0, bubble_mm: float = 1.0) -> e.KettleFigures:
    return e.figures(e.Setup(power_w, bubble_mm, water_c))


def _near(value: float | None, stated: float, digits: int) -> None:
    """The page prints ``stated`` with so many digits after the point."""
    assert value is not None
    assert round(value, digits) == stated


def test_the_page_starts_with_cold_water_and_no_bubble() -> None:
    cold = e.figures(e.Setup())
    assert cold.share == cold.bubbles_s == 0 and not cold.surface
    assert cold.level_db is cold.life_ms is cold.pitch_hz is cold.rise_mm is None


def test_it_is_loudest_well_before_the_boil() -> None:
    shown = _figures(57.0)
    _near(shown.starts_c, 43.0, 0)
    _near(shown.loudest_c, 57.0, 0)
    # A minute and a half.
    _near(shown.before_s, 90.0, 0)
    _near(shown.life_ms, 1.4, 1)
    _near(shown.rise_mm, 0.3, 1)
    _near(shown.share, 0.28, 2)
    late = _figures(95.0)
    _near(late.life_ms, 12.0, 0)
    _near(late.level_db, -23.0, 0)
    _near(late.share, 0.89, 2)


@pytest.mark.parametrize("power_w", [500.0, 1000.0, 2000.0, 3000.0])
def test_no_other_water_is_louder(power_w: float) -> None:
    shown = _figures(20.0, power_w)
    levels = [e.level_db(power_w, 20 + k / 10) for k in range(801)]
    assert max(level for level in levels if level is not None) <= shown.loudest_db + 1e-12
    assert e.level_db(power_w, shown.loudest_c) == pytest.approx(shown.loudest_db, abs=1e-12)
    # A stronger kettle starts earlier, but the loudest moment stays some one and a half minutes before the boil.
    assert e.START_C < shown.starts_c < shown.loudest_c < e.BOILS_C
    assert 84 < shown.before_s < 99


def test_a_stronger_kettle_roars_earlier_and_louder() -> None:
    weak, strong = _figures(20.0, 1000.0), _figures(20.0, 3000.0)
    assert strong.starts_c < weak.starts_c and strong.loudest_c < weak.loudest_c
    assert strong.loudest_db > 0 > weak.loudest_db
    _near(weak.loudest_c, 76.0, 0)
    _near(strong.loudest_c, 40.0, 0)


def test_the_bubbles_width_cancels_in_the_loudness_but_not_in_the_pitch() -> None:
    small, big = _figures(57.0, bubble_mm=1.0), _figures(57.0, bubble_mm=2.0)
    assert small.level_db == big.level_db
    assert small.bubbles_s == pytest.approx(8 * big.bubbles_s, rel=1e-12)
    assert small.pitch_hz == pytest.approx(2 * (big.pitch_hz or 0), rel=1e-12)
    # As the page's drawing says it, with two digits.
    assert float(f"{small.bubbles_s:.1e}") == 790_000 and float(f"{big.bubbles_s:.1e}") == 99_000

    def energy(width: float) -> float:
        """The volume's second derivative, squared and summed over an evenly shrinking bubble's life."""
        life, steps = e.lifetime_s(width, 57.0), 2000
        dt = life / steps
        sizes = [math.pi / 6 * (width * (1 - k / steps)) ** 3 for k in range(steps + 1)]
        return sum(((sizes[k + 1] - 2 * sizes[k] + sizes[k - 1]) / dt**2) ** 2 * dt for k in range(1, steps))

    assert energy(2.0) == pytest.approx(8 * energy(1.0), rel=1e-9)


def test_the_roar_gets_deeper_as_the_water_warms() -> None:
    pitches = [_figures(water).pitch_hz or 0 for water in (45.0, 57.0, 75.0, 95.0)]
    assert pitches == sorted(pitches, reverse=True)


def test_bubbles_come_up_whole_only_just_before_the_boil() -> None:
    assert not _figures(99.7).surface and _figures(99.8).surface
    assert _figures(99.8).rise_mm == pytest.approx(1000 * e.DEPTH_M)
    boiling = _figures(100.0)
    assert boiling.surface and boiling.level_db is None and boiling.life_ms is None
    # The broader ones a little sooner.
    assert _figures(99.0, bubble_mm=4.0).surface


def test_the_kettle_and_the_measured_bubble_are_as_the_page_says() -> None:
    _near(100 * e.DEPTH_M, 5.7, 1)
    assert round(e.SKIN, -2) == 11_300
    _near(e.CONVECTS, 442.0, 0)
    assert (e.PLATE_C, e.BOILS_C, e.WATER_KG, e.PLATE_M, e.RISE_M_S) == (107.0, 100.0, 1.0, 0.15, 0.25)
    assert (1000 * e.SEEN_M, e.SEEN_K, 1000 * e.SEEN_S) == (1.008, 25.0, 3.0)
    # The plate loses all 2000 W to water 64 degrees cooler.
    _near(e.PLATE_C - _figures(20.0).starts_c, 64.0, 0)
    # McAdams's formula holds up to a Rayleigh number of 3e10; the length is the plate's area over its rim.
    length = e.PLATE_M / 4
    for difference in (7.0, 87.0):
        rayleigh = 9.80665 * e.EXPANDS * difference * length**3 / (e.VISCOSITY * e.DIFFUSES)
        assert 2e7 < rayleigh < 3e10


def test_the_model_misses_the_measured_loudest_moment_by_a_little() -> None:
    # Measured between 60 and 70 °C, and at some 95 °C more than 10 dB(A) quieter (the model's dB are unweighted).
    shown = _figures(95.0)
    assert 50 < shown.loudest_c < 60
    assert shown.loudest_db - (shown.level_db or 0) > 10


def test_the_checks_hold_as_their_words_say() -> None:
    worked = {result.key: result for result in results("kettlesong")}
    assert all(abs(result.deviation) <= result.tolerance for result in worked.values())
    stated = {"starts": (43, 0), "life": (2.4, 1), "quieter": (23, 0), "crowd": (240_000, -4), "boil": (335, 0)}
    for key, (value, digits) in stated.items():
        assert round(worked[key].expected, digits) == value
    assert worked["loudest"].expected == 65 and round(worked["loudest"].measured) == 57


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"power_w": 499.0}, "500 to 3000 W"),
        ({"power_w": 3001.0}, "500 to 3000 W"),
        ({"power_w": math.nan}, "500 to 3000 W"),
        ({"bubble_mm": 0.9}, "1 to 4 mm"),
        ({"bubble_mm": 4.1}, "1 to 4 mm"),
        ({"bubble_mm": math.nan}, "1 to 4 mm"),
        ({"water_c": 19.9}, "20 to 100 °C"),
        ({"water_c": 100.1}, "20 to 100 °C"),
        ({"water_c": math.nan}, "20 to 100 °C"),
    ],
)
def test_the_engine_refuses_what_no_kettle_has(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)
