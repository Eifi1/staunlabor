"""The half moon's light: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, most of them read out of the German sentence itself: the half moon's twelfth, the
chalk ball's third, the night of half the light, the surge, the lux; the phase curve falls all the way on both sides; the heap of grains
hides its shadows at full moon and only then, and a lone grain's shade is worked out by hand; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.halfmoon import CASES
from staunlabor.domain.experiments import halfmoon_figures as figures
from staunlabor.domain.experiments import moon_brightness as engine
from staunlabor.domain.experiments.moon_phases import synodic_month_d

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
MONTH = synodic_month_d()
HALF = figures(engine.Night())
FULL = figures(engine.Night(0.0))


def _words(*path: str) -> str:
    """A German sentence of the page, its hard spaces made plain."""
    at = json.loads((LOCALES / "exhibits/halfmoon/de-CH.json").read_text(encoding="utf-8"))["experiments"]["halfmoon"]
    for key in path:
        at = at[key]
    return at.replace("\u00a0", " ")


def _says(sentence: str, *figures_told: str) -> None:
    for told in figures_told:
        assert told in sentence, told


def test_the_half_moon_is_half_lit_and_gives_a_twelfth_of_the_light():
    assert engine.Night().day == pytest.approx(-7.38, abs=0.005)
    assert HALF.phase_deg == pytest.approx(-90)
    assert (HALF.lit, HALF.moon) == (pytest.approx(0.5), pytest.approx(0.082, abs=5e-4))
    assert HALF.moons == pytest.approx(12.2, abs=0.05)
    assert engine.dimming_mag(-90) == pytest.approx(2.71, abs=0.005)
    assert HALF.patch == pytest.approx(0.16, abs=0.005)
    _says(_words("model", "numbers"), "2.71 Grössenklassen", "8.2 %", "etwa ein Zwölftel", "16 %")
    # Against the full moon with its surge it is a sixteenth; the card's "less than a tenth" holds either way and by the older curve.
    assert FULL.surge / HALF.moon == pytest.approx(16.4, abs=0.05)
    _says(_words("model", "numbers"), "ohne seinen kurzen Zuschlag", "rund ein Sechzehntel")
    card = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["halfmoon"]
    _says(card["summary"], "weniger als ein Zehntel")
    assert HALF.moon < 0.1 and next(r for r in results("halfmoon") if r.key == "second_curve").expected < 0.1
    _says(_words("model", "lit"), "50 %")
    # A magnitude is a factor of about 2.5.
    assert pytest.approx(2.5, abs=0.02) == 10**0.4
    _says(_words("model", "moon"), "2.5-mal")


def test_the_waning_half_moon_is_a_little_darker():
    assert figures(engine.Night(MONTH / 4)).moon == pytest.approx(0.081, abs=5e-4)
    _says(_words("computed", "two_curves"), "8.1 statt 8.2 %")


def test_a_ball_of_chalk_gives_a_third_and_the_moon_a_quarter_of_that():
    assert HALF.chalk == pytest.approx(1 / math.pi)
    assert HALF.moon / HALF.chalk == pytest.approx(0.25, abs=0.01)
    _says(_words("model", "chalk_numbers"), "32 %", "rund ein Viertel")
    # The lit crescent of a ball that scatters evenly, summed by hand strip by strip along the longitudes at 60°.
    n, a = 20_000, math.radians(60)
    strips = (a - math.pi / 2 + (math.pi - a) * (k + 0.5) / n for k in range(n))
    light = sum(math.cos(lon) * math.cos(lon - a) for lon in strips) * (math.pi - a) / n
    assert engine.chalk_share(60) == pytest.approx(light / (math.pi / 2), rel=1e-6)


def test_half_the_light_comes_two_days_before_full_moon_with_nearly_the_whole_disc_lit():
    night = figures(engine.Night(-FULL.half_day))
    assert FULL.half_day == pytest.approx(2.2, abs=0.05)
    assert night.moon == pytest.approx(0.5)
    assert night.lit == pytest.approx(0.94, abs=0.005)
    _says(_words("model", "numbers"), "2.2 Tage vorher", "94 %", "9.1 %")


def test_the_light_falls_all_the_way_on_both_sides_of_full_moon():
    for side in (-1, 1):
        shares = [engine.moon_share(side * tenth / 10) for tenth in range(1501)]
        assert all(near > far > 0 for near, far in pairwise(shares))
        assert shares[0] == 1
    # The moon stays under the chalk ball, and the ball under what is lit.
    for day in (-12.0, -7.0, -3.0, -0.5, 0.5, 3.0, 7.0, 12.0):
        f = figures(engine.Night(day))
        assert f.moon < f.chalk < f.lit < 1


def test_the_surge_comes_only_within_seven_degrees():
    assert FULL.surge == pytest.approx(1.35)
    assert engine.surge(7) == engine.surge(-7) == engine.surge(90) == 1
    assert engine.surge(-3.5) == pytest.approx(1.175)
    assert pytest.approx(13.8, abs=0.05) == 7 / 360 * MONTH * 24
    _says(_words("model", "surge_intro"), "7 Grad", "knapp 14 Stunden")
    _says(_words("model", "surge"), "1.35", "ab 7 Grad")
    # The check's words: four degrees are about eight hours.
    assert pytest.approx(8, abs=0.2) == 4 / 360 * MONTH * 24


def test_the_probe_and_the_distance_are_told_as_the_sources_have_them():
    sources = {case.key: " ".join(source.quote for source in case.sources) for case in CASES}
    assert "more than 40% between solar phase angles of 4 deg and 0 deg" in sources["last_degrees"]
    _says(_words("model", "causes"), "1994", "zwischen 4 und 0 Grad", "mehr als 40 %")
    # Krisciunas and Schaefer: the changing distance moves the magnitude "by as much as ± 0.12".
    _says(_words("model", "left_out"), "0.12 Grössenklassen", "einem halben Grad")


def test_the_full_moon_gives_a_third_of_a_lux_above_the_air():
    assert FULL.lux == pytest.approx(0.31, abs=0.005)
    assert HALF.lux == pytest.approx(0.026, abs=5e-4)
    # Kyba, Mohar and Posch 2017, doi 10.1093/astrogeo/atx025: "typical lunar illuminance is around 0.05 to 0.1 lux at temperate
    # latitudes during the summer".
    _says(_words("computed", "lux_numbers"), "0.31 Lux", "0.026 Lux", "0.05 bis 0.1 Lux")


def test_the_heap_hides_its_shadows_at_full_moon_and_only_there():
    assert FULL.shade == 0
    assert HALF.shade == pytest.approx(0.49, abs=0.005)
    _says(_words("sweet", "half"), "49 %")
    before = [engine.shade_share(-phase) for phase in range(0, 150, 10)]
    assert all(near < far for near, far in pairwise(before))
    assert engine.RAYS == 240
    _says(_words("computed", "grains"), "240 Sehstrahlen")
    # Under half a tenth of a day the status line says that the shadows are gone.
    assert engine.shade_share(360 * 0.05 / MONTH) == 0


def test_a_lone_grain_and_its_shadow_are_as_reckoned_by_hand(monkeypatch: pytest.MonkeyPatch):
    # One grain of radius 1 on the floor, sun and earth 30° to either side of the vertical. Across the earth's line of sight the grain is
    # 2 wide, of which (1 − cos 60°)/2·2 = 0.5 lies on its own night side. Its shadow on the floor is 2/cos 30° long, from
    # −tan 30° − 1/cos 30° to −tan 30° + 1/cos 30° round its foot; the grain hides from the earth the mirrored stretch.
    monkeypatch.setattr(engine, "GRAINS", ((6.0, 1.0, 1.0),))
    monkeypatch.setattr(engine, "RAYS", 24_000)
    slope, reach = math.tan(math.radians(30)), 1 / math.cos(math.radians(30))
    shadow_left, shadow_right = -slope - reach, -slope + reach
    hidden_left, hidden_right = slope - reach, slope + reach
    open_shadow = (shadow_right - shadow_left) - (min(shadow_right, hidden_right) - max(shadow_left, hidden_left))
    own = 0.5 / math.cos(math.radians(30))
    assert engine.shade_share(60) == pytest.approx((open_shadow + own) / engine.PERIOD, abs=2e-4)
    assert engine.shade_share(-60) == pytest.approx(engine.shade_share(60), abs=2e-4)


def test_no_grain_reaches_the_line_the_rays_start_from():
    assert max(height + r for _, height, r in engine.GRAINS) < engine.TOP
    assert min(height - r for _, height, r in engine.GRAINS) >= 0


@pytest.mark.parametrize("day", [-12.01, 12.01, math.nan, math.inf])
def test_a_night_too_far_from_full_moon_is_refused(day: float):
    with pytest.raises(ValueError, match="at most 12 days"):
        engine.Night(day)


@pytest.mark.parametrize("phase", [150.1, -150.1, math.nan])
def test_the_phase_curve_is_not_stretched_past_its_end(phase: float):
    with pytest.raises(ValueError, match="up to 150 degrees"):
        engine.moon_share(phase)
    # The page's last nights stay inside.
    assert 360 * engine.MOST_DAY / MONTH < engine.MOST_DEG


def test_every_check_holds_and_its_words_have_its_value():
    found = {result.key: result for result in results("halfmoon")}
    assert set(found) == {"quarter", "chalk", "second_curve", "half_light", "last_degrees", "lux"}
    assert all(result.deviation <= result.tolerance for result in found.values())
    words = json.loads((LOCALES / "exhibits/halfmoon/de-CH.json").read_text(encoding="utf-8"))
    titles = {
        key: case["title"].replace("\u00a0", " ")
        for key, case in words["experiments"]["checks"]["cases"]["halfmoon"].items()
    }
    told = {"quarter": 2.71, "second_curve": 9.1, "half_light": 2.37, "last_degrees": 1.4, "lux": 0.313, "chalk": 32}
    percents = {"second_curve", "chalk"}
    for key, figure in told.items():
        assert str(figure) in titles[key]
        assert found[key].expected * (100 if key in percents else 1) == pytest.approx(figure, rel=0.006)
    assert found["half_light"].measured == pytest.approx(2.24, abs=0.005)
    assert found["last_degrees"].measured == pytest.approx(1.31, abs=0.005)
    # The derived case's step: half the light is 0.753 magnitudes, reached at 28.8°.
    assert 2.5 * math.log10(2) == pytest.approx(0.753, abs=5e-4)
    assert found["half_light"].expected * 360 / MONTH == pytest.approx(28.8, abs=0.05)
    assert pytest.approx(0.753, abs=2e-3) == 0.026 * 28.8 + 4e-9 * 28.8**4
