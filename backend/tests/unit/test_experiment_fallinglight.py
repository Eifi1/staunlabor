"""Falling light (the page ``fallinglight``): the figures its texts state, the speed that undoes the shift, the two counters and chance,
every status line, the refusals and the check cases."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import fallinglight as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gravitational_redshift as engine
from staunlabor.domain.experiments.gravitational_redshift import Setup, figures, imbalance, taken

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fallinglight"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
#: Pound and Rebka's own numbers of 1960, parts in 10¹⁵, as Wikipedia's "Pound–Rebka experiment" has them.
MEASURED, ERROR = 2.56, 0.25
SOURCE_BELOW, SOURCE_ABOVE = -19.7, -15.5


def test_the_harvard_tower_shifts_by_2_46_parts_in_1e15_and_its_upper_clock_gains_77_ns_a_year() -> None:
    shown = figures(PAGE)
    assert f"{1e15 * shown.shift:.2f}" == "2.46"
    assert f"{shown.undo_um_s:.2f}" == "0.74"
    assert f"{shown.undo_um_s * 3600 / 1000:.1f}" == "2.6"
    assert f"{shown.ahead_ns_a:.0f}" == "77"
    assert f"{1e12 * shown.gain_ev:.1f}" == "35.4"
    # The light is under way for 75 billionths of a second.
    assert f"{22.5 / engine.C * 1e9:.0f}" == "75"


def test_the_floor_that_comes_to_meet_the_light_gives_the_same_shift() -> None:
    # The rocket's floor gains g·t while the light is under way; the Doppler effect of that is z.
    gained = engine.G0 * (22.5 / engine.C)
    assert gained / engine.C == pytest.approx(figures(PAGE).shift, rel=1e-12)


def test_climbing_light_is_as_much_too_red() -> None:
    down, up = figures(PAGE), figures(replace(PAGE, light="climbs"))
    assert (up.shift, up.undo_um_s, up.gain_ev, up.more_ppm) == (
        -down.shift,
        -down.undo_um_s,
        -down.gain_ev,
        -down.more_ppm,
    )
    assert up.ahead_ns_a == down.ahead_ns_a


def test_the_measurement_agrees_within_its_error_of_a_tenth_and_would_not_with_twice_the_shift() -> None:
    shift = 1e15 * figures(PAGE).shift
    assert abs(MEASURED - shift) < ERROR
    assert f"{ERROR / MEASURED:.1f}" == "0.1"
    assert abs(MEASURED - 2 * shift) > 5 * ERROR
    # The first four days: half the difference belongs to the height.
    assert f"{(SOURCE_ABOVE - SOURCE_BELOW) / 2:.1f}" == "2.1"


def test_gravity_changes_by_less_than_a_five_thousandth_over_500_m() -> None:
    assert (1 + 500 / 6.371e6) ** 2 - 1 < 1 / 5000


def test_the_line_is_460_times_as_wide_as_the_shift_and_wikipedias_shaking_fits_its_full_width() -> None:
    assert f"{engine.WIDTH / figures(PAGE).shift:.0f}" == "460"
    assert taken(0) == 0.3
    assert taken(engine.WIDTH / 2) == pytest.approx(0.15)
    # The steepest place of a line of that full width: 0.098 mm/s, Wikipedia's "around 0.10"; as a half width it would be twice that.
    steepest = max(range(1, 400), key=lambda k: taken((k - 1) * 1e-6 / engine.C) - taken((k + 1) * 1e-6 / engine.C))
    assert steepest * 1e-6 == pytest.approx(engine.SHAKE_M_S, rel=0.03)


def test_the_flanks_tell_a_thousandth_where_the_bottom_tells_two_hundred_thousandths() -> None:
    shift = figures(PAGE).shift
    bottom = 1 - taken(shift) / taken(0)
    assert 1.8e-5 < bottom < 2e-5
    assert f"{figures(PAGE).more_ppm:.0f}" == "1089"


def test_the_difference_is_that_of_what_gets_through_on_either_flank() -> None:
    shake = engine.SHAKE_M_S / engine.C
    for offset in (5e-14, -3e-13):
        near, far = 1 - taken(shake + offset), 1 - taken(shake - offset)
        assert imbalance(offset) == pytest.approx((near - far) / (near + far), rel=1e-9)
    assert imbalance(0) == 0


def test_ten_billion_rays_would_do_for_a_hundredth_in_this_model() -> None:
    shown = figures(replace(PAGE, rays_m=10_000))
    assert f"{shown.chance_ppm / 2 / shown.more_ppm:.2f}" == "0.01"
    # Four times as many rays halve chance; it is twice 1/√N.
    assert figures(replace(PAGE, rays_m=40_000)).chance_ppm == pytest.approx(shown.chance_ppm / 2)
    assert shown.chance_ppm == pytest.approx(2e6 / math.sqrt(1e10))


@pytest.mark.parametrize(
    ("change", "state"),
    [
        ({}, "bluer"),
        ({"light": "climbs"}, "redder"),
        ({"speed_um_s": 2.0}, "redder"),
        ({"light": "climbs", "speed_um_s": -2.0}, "bluer"),
        ({"rays_m": 1.0}, "hidden"),
        ({"height_m": 0.33}, "hidden"),
        ({"height_m": 0.33, "rays_m": 100_000.0}, "bluer"),
        ({"speed_um_s": 0.74}, "matched"),
        ({"light": "climbs", "speed_um_s": -0.74}, "matched"),
    ],
)
def test_every_status_the_page_words_has_a_setting(change: dict[str, object], state: str) -> None:
    assert figures(replace(PAGE, **change)).state == state  # type: ignore[arg-type]


def test_the_speed_that_undoes_it_is_within_the_sliders_and_leaves_the_counters_equal() -> None:
    for height in engine.HEIGHT_M:
        for light in engine.WAYS:
            setup = Setup(light, height)
            still = replace(setup, speed_um_s=figures(setup).undo_um_s)
            assert (figures(still).state, figures(still).more_ppm) == ("matched", 0)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"light": "rests"}, "falls or climbs"),
        ({"height_m": 0.29}, "0.3 to 500 m"),
        ({"height_m": math.nan}, "0.3 to 500 m"),
        ({"speed_um_s": 25.1}, "25 µm/s at most"),
        ({"speed_um_s": math.nan}, "25 µm/s at most"),
        ({"rays_m": 0.0}, "1 million to 100 billion"),
        ({"rays_m": math.inf}, "1 million to 100 billion"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_page_states() -> None:
    held = {r.key: r for r in results("fallinglight")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["flanks"]
    said = {
        "tower": "2.46e-15",
        "both": "4.93e-15",
        "metre": "3.27e-02",
        "step": "8.98e+01",
        "skytree": "2.11e+01",
        "flanks": "1.09e+03",
    }
    assert {key: f"{r.measured:.2e}" for key, r in held.items()} == said
    assert f"{held['skytree'].measured:.2f}" == "21.06"


def test_the_sources_have_the_numbers_the_page_tells() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for told in (
        "22.5 meters",
        "2.5×10−15",
        "22.6 meters",
        "4.92",
        "3.3×10−8",
        "33 centimeters",
        "79-year",
        "450 m",
        "429 THz",
        "21.18 Hz",
    ):
        assert told in quotes, told
    for told in ("1.13×10−12", "0.10 mm/s", "about 0.3"):
        assert told in quotes, told


def test_the_words_have_the_figures_in_every_language() -> None:
    for code in CODES:
        raw = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["fallinglight"]
        words = {
            part: " ".join(raw[part].values()).replace("\u00a0", " ") for part in ("at", "sweet", "model", "computed")
        }
        point = "." if code in ("de-CH", "en", "zh") else ","
        for told in ("2.46·10⁻¹⁵", "0.74", "2.6 ", "2.56 ± 0.25", "−19.7", "−15.5", "2.1·", "1.13·10⁻¹²"):
            assert told.replace(".", point) in words["model"], (code, told)
        for told in ("75", "77", "33", "460", "47", "1960", "1964"):
            assert told in words["model"], (code, told)
        assert "460" in words["sweet"], code
        assert f"0{point}1 mm/s" in words["sweet"], code
        assert f"9{point}80665 m/s²" in words["computed"], code
        assert re.search("30 ?(%|Prozent|per cent|por ciento|pour cent|per cento|százalék)", words["computed"]), code
