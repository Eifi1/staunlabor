"""The stripe across a filmed screen (``rollingshutter``): the light each line gathers, held against a sum over a thousand moments; the
stripes counted in the picture; their way from picture to picture followed in the pictures themselves; and the film's slowing.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import rollingshutter as checks
from staunlabor.domain.experiments import rolling_shutter as engine
from staunlabor.domain.experiments import rollingshutter_figures, rollingshutter_phase, rollingshutter_picture

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
LAMP = engine.Setup("lamp", 100.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/rollingshutter"
#: Wikipedia, "Flicker (screen)": backlights switch "at rates from several kHz to as little as 180 Hz".
SLOWEST_BACKLIGHT_HZ = 180
#: Miller and others 2022: a filament lamp's light on 50 Hz mains, its modulation depth.
FILAMENT = 0.15
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
SETUPS = [
    PAGE,
    LAMP,
    replace(PAGE, light_hz=179.5, exposure_ms=13.7),
    replace(PAGE, light_hz=247.3, duty=0.2, exposure_ms=0.7),
    replace(PAGE, duty=0.85, exposure_ms=5.0),
    replace(LAMP, light_hz=120.0, fps=25, exposure_ms=31.0),
]


def _words(code: str) -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]


def _light(s: engine.Setup, at: float) -> float:
    """The light at a moment, seconds after the first picture began."""
    if s.light == "lamp":
        return math.sin(math.pi * s.light_hz * at) ** 2
    return 1.0 if (s.light_hz * at) % 1 < s.duty else 0.0


def _summed(s: engine.Setup, frame: int, y: float, steps: int = 4000) -> float:
    opens = frame / s.fps + y * s.readout_ms / 1000
    return sum(_light(s, opens + (i + 0.5) / steps * s.exposure_ms / 1000) for i in range(steps)) / steps


def _middle(s: engine.Setup, frame: int) -> float:
    """Where in the light's period the picture's pattern lies: the angle of its first wave, in periods."""
    lines = 2000
    light = engine.picture(s, frame, lines)
    periods = engine.figures(s).stripes
    # A whole number of stripes, so that the wave closes.
    kept = round(lines * math.floor(periods) / periods)
    turn = [2 * math.pi * periods * (i + 0.5) / lines for i in range(kept)]
    return math.atan2(
        sum(v * math.sin(a) for v, a in zip(light, turn, strict=False)),
        sum(v * math.cos(a) for v, a in zip(light, turn, strict=False)),
    ) / (2 * math.pi)


def test_the_page_calls_the_engine() -> None:
    assert (rollingshutter_figures, rollingshutter_phase, rollingshutter_picture) == (
        engine.figures,
        engine.phase,
        engine.picture,
    )


@pytest.mark.parametrize("setup", SETUPS)
@pytest.mark.parametrize("frame", [0, 1, 7])
def test_every_line_gathers_the_light_summed_over_its_exposure(setup: engine.Setup, frame: int) -> None:
    light = engine.picture(setup, frame, 20)
    for line, share in enumerate(light):
        assert share == pytest.approx(_summed(setup, frame, (line + 0.5) / 20), abs=2e-3)


@pytest.mark.parametrize("setup", SETUPS)
def test_the_brightest_and_the_darkest_line_are_those_of_a_fine_picture(setup: engine.Setup) -> None:
    f = engine.figures(setup)
    light = engine.picture(setup, 0, 2000)
    assert max(light) == pytest.approx(f.brightest, abs=5e-3)
    assert min(light) == pytest.approx(f.darkest, abs=5e-3)
    assert f.lacking == pytest.approx(1 - f.darkest / f.brightest)


@pytest.mark.parametrize(("light_hz", "sign"), [(180.5, 1), (179.5, -1), (187.0, 1), (173.0, -1)])
def test_the_stripes_climb_above_a_multiple_of_the_frame_rate_and_sink_below_it(light_hz: float, sign: int) -> None:
    setup = replace(PAGE, light_hz=light_hz)
    f = engine.figures(setup)
    step = _middle(setup, 1) - _middle(setup, 0)
    # The stripe's middle moves by this many stripes down the picture from one picture to the next.
    down = (step + 0.5) % 1 - 0.5
    assert down * setup.fps / f.stripes == pytest.approx(f.speed, abs=5e-3 * abs(f.speed) + 2e-3)
    assert math.copysign(1, f.passes_hz) == sign == -math.copysign(1, f.speed)


def test_the_page_begins_with_three_and_a_half_stripes_that_climb() -> None:
    f = engine.figures(PAGE)
    assert f.stripes == pytest.approx(3.61)
    assert f.passes_hz == pytest.approx(0.5)
    assert round(100 * f.lacking) == 56
    assert round(1 / abs(f.speed), 1) == 7.2
    assert f.slower == 1
    # Nothing about the stripes' number or way depends on the exposure.
    other = engine.figures(replace(PAGE, exposure_ms=11.0))
    assert (other.stripes, other.speed) == (f.stripes, f.speed)


@pytest.mark.parametrize("light", engine.LIGHTS)
@pytest.mark.parametrize("fps", engine.FPS)
def test_an_exposure_of_whole_periods_ends_the_stripes_at_every_frame_rate(light: str, fps: int) -> None:
    clean = engine.figures(replace(PAGE, light=light, readout_ms=16.0, fps=fps)).clean_ms
    assert clean == pytest.approx(1000 / 180.5)
    for periods in (1, 2, 3):
        f = engine.figures(
            replace(PAGE, light=light, readout_ms=16.0, fps=fps, exposure_ms=min(periods * clean, 16.62))
        )
        assert f.lacking == pytest.approx(0, abs=1e-3)


def test_the_chart_says_what_it_shows() -> None:
    for light, at_15 in (("screen", 50), ("lamp", 35)):
        for exposure in (10.0, 20.0, 30.0):
            f = engine.figures(replace(LAMP, light=light, exposure_ms=exposure))
            assert f.lacking == pytest.approx(0, abs=1e-12)
        peaks = [100 * engine.figures(replace(LAMP, light=light, exposure_ms=e)).lacking for e in (5.0, 15.0, 25.0)]
        assert round(peaks[1]) == at_15
        assert peaks == sorted(peaks, reverse=True)
    # A hundredth and a fiftieth of a second, in ms, on 50 Hz mains, whose light comes twice a cycle.
    assert engine.figures(LAMP).clean_ms == pytest.approx(1000 / 100)
    assert 2 * engine.figures(LAMP).clean_ms == pytest.approx(1000 / 50)


def test_the_lamp_goes_fully_dark_and_a_filament_lamps_stripes_are_far_paler() -> None:
    assert min(_light(LAMP, i / 100_000) for i in range(1000)) == 0
    # The same swell about a mean that never sinks to naught: the light gathered swings by the modulation's share.
    f = engine.figures(LAMP)
    swing = FILAMENT * (f.brightest / 0.5 - 1)
    assert 1 - (1 - swing) / (1 + swing) < f.lacking / 3


def test_a_fitting_frame_rate_halts_the_stripes_and_leaves_them_there() -> None:
    f = engine.figures(replace(LAMP, fps=25))
    assert f.passes_hz == 0
    assert f.lacking > 0.8
    assert engine.picture(replace(LAMP, fps=25), 0, 50) == pytest.approx(engine.picture(replace(LAMP, fps=25), 9, 50))


def test_half_a_period_a_picture_leaves_the_way_open() -> None:
    setup = replace(PAGE, light_hz=180.0, fps=24)
    assert abs(engine.figures(setup).passes_hz) == 12
    assert engine.phase(setup, 0) == engine.phase(setup, 2) == 0
    assert engine.phase(setup, 1) == 0.5


@pytest.mark.parametrize("fps", engine.FPS)
def test_the_film_shown_never_flashes_more_than_two_and_a_half_times_a_second(fps: int) -> None:
    for tenths in range(900, 4001, 7):
        f = engine.figures(replace(PAGE, light_hz=tenths / 10, fps=fps, readout_ms=16.0))
        assert abs(f.passes_hz) / f.slower <= engine.FLASHES_HZ + 1e-6 < 3
        assert f.slower == 1 or abs(f.passes_hz) / (f.slower - 1) > engine.FLASHES_HZ
        assert abs(f.passes_hz) <= fps / 2 + 1e-9


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"light": "candle"}, "a screen or a lamp"),
        ({"light_hz": 89.0}, "90 to 400 times"),
        ({"light_hz": math.nan}, "90 to 400 times"),
        ({"duty": 0.96}, "5 to 95 %"),
        ({"fps": 29}, "24, 25, 30, 50 or 60"),
        ({"readout_ms": 1.0}, "read-out"),
        ({"readout_ms": 33.4}, "read-out"),
        ({"exposure_ms": 0.0}, "exposure"),
        ({"exposure_ms": 33.4}, "exposure"),
    ],
)
def test_it_refuses_what_no_camera_or_light_here_does(change: dict, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_picture_before_the_first_and_one_without_lines() -> None:
    with pytest.raises(ValueError, match="counted from 0"):
        engine.phase(PAGE, -1)
    for lines in (0, 2001):
        with pytest.raises(ValueError, match="1 to 2000 lines"):
            engine.picture(PAGE, 0, lines)


def test_the_checks_hold() -> None:
    found = {result.key: result for result in results("rollingshutter")}
    assert list(found) == ["vga", "cycle", "still", "passes", "lamp", "climb"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert [found[key].expected for key in found] == pytest.approx([4.4, 0, 0, 10, 0.8615838, 0.1385042])
    assert found["cycle"].setting["exposure_ms"] == 10


def test_the_patents_camera_has_a_stripe_of_109_lines() -> None:
    """The patent's own sum, 523·25/60, gives 218; with the 120 Hz of the light it gives the 109 it prints."""
    f = engine.figures(checks._VGA)
    assert round(480 / f.stripes) == 109
    assert round(523 * 25 / 60) == 218


@pytest.mark.parametrize("code", CODES)
def test_the_words_state_the_figures(code: str) -> None:
    words = _words(code)
    page, cases = words["rollingshutter"], words["checks"]["cases"]["rollingshutter"]
    point = (lambda text: text.replace(".", ",")) if code in ("es", "fr", "it", "hu") else (lambda text: text)
    f, lamp = engine.figures(PAGE), engine.figures(replace(LAMP, fps=30))
    assert point(f"{1 / abs(f.speed):.1f}") in page["model"]["speed"]
    assert point(f"{f.passes_hz:.1f}") in page["model"]["passes"]
    assert point("180.5") in page["model"]["passes"]
    assert point(f"{engine.FLASHES_HZ}") in page["computed"]["film"]
    assert f"{PAGE.readout_ms:.0f} ms" in page["play"]["readout_hint"]
    assert "35" in page["trick"]["caption"]
    assert str(SLOWEST_BACKLIGHT_HZ) in page["model"]["light"]
    assert engine.LIGHT_HZ[0] < SLOWEST_BACKLIGHT_HZ < PAGE.light_hz
    # A lamp's light comes twice in each cycle of the mains.
    assert all(str(2 * mains) in page["play"]["light_hz_hint"] for mains in (50, 60))
    assert point(f"{engine.figures(checks._VGA).stripes:.1f}") in cases["vga"]["title"]
    assert point(f"{checks._VGA.readout_ms:.1f}") in cases["vga"]["setting"]
    assert f"{lamp.passes_hz:.0f}" in cases["passes"]["why"]
    assert point(f"{lamp.lacking:.3f}") in cases["lamp"]["why"]
    assert f"{100 * lamp.lacking:.0f}" in cases["lamp"]["why"]
    assert point(f"{abs(f.speed):.3f}") in cases["climb"]["why"]
    assert point(f"{f.stripes:.2f}") in cases["climb"]["step"]
    for case in checks.CASES:
        assert {"title", "setting", "reads", "why"} <= cases[case.key].keys()
        assert ("step" in cases[case.key]) == case.derived
