"""The elephants' bass: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import cmath
import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import infrasound_elephant as engine
from staunlabor.domain.experiments.bat_echolocation import air_db_per_m

NOON = engine.Call()
EVEN = replace(NOON, warmer_k=0.0)
NIGHT = replace(NOON, warmer_k=3.0)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/elephantcall"


def _km(call: engine.Call) -> str:
    return f"{engine.range_m(call) / 1000:.1f}"


def test_the_page_starts_at_noon_with_the_loudest_measured_call_of_15_hz():
    assert (NOON.warmer_k, NOON.needs_db, NOON.pitch_hz) == (-1.0, 47.0, 15.0)
    assert (engine.CALL_DB, engine.LAYER_M, engine.GROUND_K) == (117.0, 100.0, 288.15)


def test_the_call_reaches_2_5_km_at_noon_and_10_km_at_night_four_times_as_far_over_17_times_the_area():
    assert (_km(NOON), _km(EVEN), _km(NIGHT)) == ("2.5", "3.2", "10.0")
    noon, night = engine.figures(NOON), engine.figures(NIGHT)
    assert f"{night.times_noon:.1f}" == "4.1" and noon.times_noon == 1.0
    assert f"{noon.area_km2:.0f} {night.area_km2:.0f} {night.area_km2 / noon.area_km2:.0f}" == "19 316 17"
    assert f"{night.travel_s:.0f}" == "29"


def test_a_doubling_costs_6_db_in_even_air_and_3_db_under_the_lid():
    def step(call: engine.Call, metres: float) -> float:
        return engine.level_db(call, metres) - engine.level_db(call, 2 * metres)

    for metres in (100.0, 1000.0, 5000.0):
        assert step(EVEN, metres) == pytest.approx(6.0, abs=0.05)
    for metres in (1000.0, 5000.0):
        assert step(NIGHT, metres) == pytest.approx(3.0, abs=0.05)
    # At noon it is more than in even air, and more the further out.
    assert 6.1 < step(NOON, 1000.0) < step(NOON, 5000.0)


def test_three_decibels_of_noise_halve_the_night_and_shorten_noon_far_less():
    assert (_km(replace(NIGHT, needs_db=50.0)), _km(replace(NOON, needs_db=50.0))) == ("5.1", "1.9")
    assert f"{engine.figures(replace(NIGHT, needs_db=50.0)).times_noon:.1f}" == "2.7"
    # The card's "more than twice as far" holds for both.
    assert engine.figures(NIGHT).times_noon > engine.figures(replace(NIGHT, needs_db=50.0)).times_noon > 2


def test_a_call_of_500_hz_would_come_less_far_by_night_and_by_day():
    assert (_km(replace(NIGHT, pitch_hz=500.0)), _km(replace(NOON, pitch_hz=500.0))) == ("2.5", "1.3")


def test_the_air_takes_next_to_nothing_of_a_deep_tone():
    assert f"{1000 * air_db_per_m(0.015):.3f} {1000 * air_db_per_m(0.5):.1f}" == "0.005 2.4"
    assert engine.level_db(EVEN, 3156) == pytest.approx(47, abs=0.01)


def test_the_lid_holds_a_tenth_of_the_sound_and_its_steepest_ray_leaps_3_9_km():
    f = engine.figures(NIGHT)
    assert f.limit_deg is not None and f"{f.limit_deg:.1f} {f.limit_deg:.2f}" == "5.8 5.83"
    sine = math.sin(math.radians(f.limit_deg))
    assert f"{sine:.4f}" == "0.1015"
    radius = engine.radius_m(3.0)
    assert radius is not None and f"{radius:.0f}" == "19260"
    leap = 2 * radius * math.tan(math.radians(f.limit_deg))
    assert f"{leap / 1000:.1f} {leap / 2000:.2f}" == "3.9 1.97"
    assert f"{engine.held_times(3.0, 10_000):.2f}" == "10.15"
    assert f"{10 * math.log10(engine.held_times(3.0, 10_000)):.1f}" == "10.1"


def test_close_by_the_lid_does_not_help_yet():
    assert engine.held_times(3.0, 950.0) == 1.0 < engine.held_times(3.0, 1000.0)
    weak = engine.figures(replace(NOON, warmer_k=0.2))
    assert weak.held == 1.0 and weak.range_m == engine.range_m(EVEN)
    # The status line speaks of the lid only where it carries further than at noon.
    for tenths in range(1, 51):
        for needs in (45.0, 47.0, 55.0, 65.0):
            f = engine.figures(engine.Call(tenths / 10, needs, 15.0))
            assert f.held == 1.0 or f"{f.times_noon:.1f}" >= "1.1"


def test_far_into_the_shadow_every_kilometre_costs_the_same():
    f = engine.figures(NOON)
    assert f.fade_db_km is not None and f"{f.fade_db_km:.1f}" == "2.7"

    def beyond(metres: float) -> float:
        """What is lost against even air, without the creeping wave's spreading along the ground."""
        lost = engine.level_db(EVEN, metres) - engine.level_db(NOON, metres)
        return lost + 10 * math.log10(metres)

    assert (beyond(31_000) - beyond(30_000)) == pytest.approx(f.fade_db_km, rel=1e-6)
    assert engine.fade_db_per_km(replace(NOON, pitch_hz=120.0)) == pytest.approx(2 * f.fade_db_km)
    assert engine.fade_db_per_km(EVEN) is None and engine.fade_db_per_km(NIGHT) is None


def test_the_series_joins_its_beginning_and_the_shadow_only_deepens():
    edge = engine.SERIES_FROM
    assert engine.shadow_share(edge) == pytest.approx(engine.shadow_share(edge * (1 - 1e-12)), abs=5e-4)
    shares = [engine.shadow_share(k / 50) for k in range(1, 400)]
    # The seam itself is a step of four ten-thousandths.
    assert all(b < a + 5e-4 for a, b in itertools.pairwise(shares))
    assert engine.shadow_share(1e-9) == pytest.approx(1)


def _airy_slope(z: complex) -> complex:
    """The Airy function's derivative by its power series, good for the small arguments here."""
    a, b = 1 / (3 ** (2 / 3) * math.gamma(2 / 3)), 1 / (3 ** (1 / 3) * math.gamma(1 / 3))
    f, g, up, down = 0j, 1 + 0j, 1 + 0j, z
    for k in range(1, 60):
        up *= z**3 / ((3 * k - 1) * 3 * k)
        down *= z**3 / (3 * k * (3 * k + 1))
        f += 3 * k * up / z
        g += (3 * k + 1) * down / z
    return a * f - b * g


def test_the_roots_are_those_of_the_airy_functions_derivative():
    assert abs(_airy_slope(-engine.FIRST_ROOT + 0j)) < 1e-9
    f = engine.figures(NOON)
    assert f.wave_m == pytest.approx(340.275 / 15, rel=1e-5)
    # The first three by the tables, summed here, against the engine's eighty.
    x = 2.0
    roots = (1.01879297, 3.24819758, 4.82009921, 6.16330736, 7.37217726)
    waves = sum(cmath.exp(1j * x * z * cmath.exp(1j * math.pi / 3)) / z for z in roots)
    assert engine.shadow_share(x) == pytest.approx(math.sqrt(math.pi * x) * abs(waves), rel=1e-5)


def test_the_noon_checks_steps_are_as_told():
    radius = -(engine.radius_m(-1.0) or 0.0)
    x = (math.pi * 15 * radius / engine.speed(engine.GROUND_K)) ** (1 / 3) * 10_000 / radius
    share = engine.shadow_share(x)
    root = math.sqrt(math.pi * x)
    assert f"{radius:.0f} {x:.2f} {root:.2f} {share / root:.3f} {share:.3f}" == "57580 3.47 3.30 0.046 0.152"
    assert f"{-20 * math.log10(share):.1f}" == "16.4"
    assert f"{engine.speed(engine.GROUND_K):.2f} {engine.speed(engine.GROUND_K + 3):.2f}" == "340.28 342.04"


def test_a_measured_hearing_threshold_leaves_the_deepest_tone_400_m():
    assert engine.range_m(engine.Call(0.0, 65.0, 16.0)) == pytest.approx(398, abs=0.5)


def test_the_lid_is_a_good_four_waves_high():
    f = engine.figures(NIGHT)
    assert f"{f.wave_m:.1f}" == "22.7" and 4 < engine.LAYER_M / f.wave_m < 4.5


def _bound_waves(hz: float, warmer: float, steps: int = 400) -> list[tuple[float, float]]:
    """The waves the lid holds over hard ground, by stepping the wave equation up through it: each one's number along the ground
    and its strength there, squared, for one unit of energy."""
    low, high = engine.speed(engine.GROUND_K), engine.speed(engine.GROUND_K + warmer)
    w, h = 2 * math.pi * hz, engine.LAYER_M / steps

    def shoot(q: float) -> tuple[float, float]:
        def pull(k: float, y: float) -> float:
            return (q - (w / (low + (high - low) * k / steps)) ** 2) * y

        y, slope, energy = 1.0, 0.0, 0.0
        for k in range(steps):
            a = pull(k, y)
            b = pull(k + 0.5, y + h / 2 * slope)
            c = pull(k + 0.5, y + h / 2 * (slope + h / 2 * a))
            d = pull(k + 1, y + h * (slope + h / 2 * b))
            after = y + h * slope + h * h / 6 * (a + b + c)
            slope += h / 6 * (a + 2 * b + 2 * c + d)
            energy += h * (y * y + after * after) / 2
            y = after
        fall = math.sqrt(max(0.0, q - (w / high) ** 2))
        return slope + fall * y, energy + (y * y / (2 * fall) if fall > 0 else 0.0)

    first, last = (w / high) ** 2 * (1 + 1e-12), (w / low) ** 2
    tried = [first + (last - first) * k / 100 for k in range(101)]
    signs = [shoot(q)[0] > 0 for q in tried]
    found = []
    for k in range(100):
        if signs[k] == signs[k + 1]:
            continue
        near, far = tried[k], tried[k + 1]
        for _ in range(40):
            middle = (near + far) / 2
            near, far = (middle, far) if (shoot(middle)[0] > 0) == signs[k] else (near, middle)
        found.append((math.sqrt(near), 1 / shoot(near)[1]))
    return found


def test_waves_instead_of_rays_give_one_pattern_and_3_db_more_at_10_km():
    waves = _bound_waves(15.0, 3.0)
    assert len(waves) == 1
    # A call at hard ground in even air has 2/D of its pressure at a metre, a bound wave √(2π/D)·ψ²/√k.
    against_even = 2 * math.pi / 10_000 * sum(at_ground**2 / k for k, at_ground in waves) / (2 / 10_000) ** 2
    more = 10 * math.log10(against_even) - 10 * math.log10(engine.held_times(3.0, 10_000))
    assert f"{more:.0f}" == "3"


def test_the_rays_obey_snell_stay_or_leave_and_never_dive():
    c0 = engine.speed(engine.GROUND_K)
    for warmer, angle in ((3.0, 3.0), (3.0, 7.0), (-1.0, 0.0), (-1.0, 4.0), (0.0, 5.0)):
        grown = (engine.speed(engine.GROUND_K + warmer) - c0) / engine.LAYER_M
        for metres in (10.0, 200.0, 600.0, 2000.0):
            height = engine.ray_height_m(warmer, angle, metres)
            assert height >= 0
            slope = (engine.ray_height_m(warmer, angle, metres + 0.01) - height) / 0.01
            speed = c0 + grown * min(height, engine.LAYER_M)
            assert math.cos(math.atan(slope)) / speed == pytest.approx(math.cos(math.radians(angle)) / c0, rel=2e-6)
    assert engine.ray_height_m(3.0, 0.0, 5000.0) == 0.0
    assert max(engine.ray_height_m(3.0, 5.0, 10.0 * k) for k in range(2000)) < engine.LAYER_M
    assert engine.ray_height_m(3.0, 6.5, 20_000.0) > engine.LAYER_M


def test_the_drawing_holds_every_reach_of_the_sliders():
    # 21 km are drawn: the scene is 512 units long from 40 on, 22.4 a kilometre.
    longest = engine.range_m(engine.Call(5.0, 45.0, 10.0))
    assert longest / 1000 * 22.4 + 40 < 512
    assert longest / 1000 * 6.4 < 138
    assert f"{1.12 / 0.0224:.0f}" == "50"


def test_the_engine_refuses_what_the_sliders_do_not_have():
    for change in ({"warmer_k": -3.1}, {"warmer_k": math.nan}, {"needs_db": 44.0}, {"pitch_hz": 501.0}):
        with pytest.raises(ValueError):
            replace(NOON, **change)


def test_every_check_holds():
    found = {r.key: r for r in results("elephantcall")}
    assert set(found) == {"ear", "fade", "top", "night", "noon"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    told = [f"{found[k].expected:.{d}f}" for k, d in (("ear", 0), ("fade", 1), ("top", 0), ("night", 1), ("noon", 1))]
    assert told == ["398", "11.9", "100", "47.1", "20.6"]


def test_the_german_words_carry_these_figures():
    text = json.dumps(json.loads((WORDS / "de-CH.json").read_text("utf-8")), ensure_ascii=False).replace("\u00a0", " ")
    for figure in (
        "2.5 km am Mittag 10 km in der Nacht",
        "17-fachen",
        "Mit 50 statt 47 dB wäre es noch 2.7-mal so weit",
        "5.1 km",
        "1.9 km",
        "1.3 km",
        "3.2 km",
        "5.8°",
        "3.9 km",
    ):
        assert figure in text
