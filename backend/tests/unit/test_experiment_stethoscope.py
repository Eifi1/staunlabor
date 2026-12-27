"""The heart in a tube (the page ``stethoscope``): the figures its texts state, that the tube always brings more than open air, what
pressing costs, the refusals and the check cases."""

import math
from dataclasses import replace
from itertools import pairwise, product

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import stethoscope as checks
from staunlabor.domain.experiments import stethoscope as engine
from staunlabor.domain.experiments.stethoscope import (
    LOOSE_N_M,
    PRESSED_N_M,
    Listening,
    ear_db,
    figures,
    open_db,
)

PAGE = Listening()
PRESSED = replace(PAGE, tension_n_m=PRESSED_N_M)
#: Nowak and Nowak 2018, their acoustic stethoscope: bell and disc differ by at most this in the lowest range, dB, and hardly above
#: this pitch, Hz.
MEASURED_LOWS_DB, MEASURED_ALIKE_HZ = 8.0, 200.0
#: Flynn, Taberner and Nielsen 2011: the largest tension in the arm's skin at three places, N/m.
ARM_N_M = (5.6, 6.2, 11.4)
#: Wikipedia's Laennec: the year, and his first instrument, cm.
YEAR, FIRST_CM = 1816, (25.0, 2.5)


#: Weiss and others 2019, table 2: where normal heart sounds lie, Hz.
HEART_HZ = (20.0, 200.0)


def octaves(low: float, high: float, steps: int) -> list[float]:
    return [low * (high / low) ** (k / steps) for k in range(steps)] + [high]


def peak_hz(s: Listening, low: float, high: float) -> float:
    return max(octaves(low, high, 4000), key=lambda hz: ear_db(replace(s, hz=hz)))


def test_the_page_starts_at_a_heart_s_pitch_with_the_bell_laid_on_loosely() -> None:
    assert Listening(50.0, 10.0, 60.0, 30.0) == PAGE
    assert HEART_HZ[0] < PAGE.hz < HEART_HZ[1]
    assert PAGE.tension_n_m == LOOSE_N_M
    assert min(ARM_N_M) < LOOSE_N_M < max(ARM_N_M)
    shown = figures(PAGE)
    assert f"{shown.wave_m:.1f}" == "6.9"
    assert f"{shown.air_ml:.0f}" == "16"
    assert f"{shown.skin_hz:.0f}" == "57"


def test_the_tube_brings_85_db_more_than_open_air() -> None:
    shown = figures(PAGE)
    assert f"{shown.ear_db:.1f}" == "1.5"
    assert f"{shown.open_db:.1f}" == "-83.2"
    assert round(shown.lead_db) == 85
    # In pressure some 17 000 times.
    assert round(10 ** (shown.lead_db / 20), -3) == 17_000
    # At the tube's two ends the pressure differs by less than 2 dB.
    assert f"{shown.along_db:.1f}" == "1.6"


def test_in_open_air_twice_the_distance_costs_6_db_and_in_the_tube_nearly_nothing() -> None:
    for near, far in pairwise((15.0, 30.0, 60.0, 120.0)):
        lost = open_db(replace(PAGE, length_cm=near)) - open_db(replace(PAGE, length_cm=far))
        assert f"{lost:.1f}" == "6.0"
    # At 50 Hz a longer tube is even a little louder, as its length nears a quarter wave.
    levels = [ear_db(replace(PAGE, length_cm=cm)) for cm in (10.0, 30.0, 60.0, 120.0)]
    assert levels == sorted(levels)
    assert [f"{level:.1f}" for level in levels] == ["-0.0", "0.3", "1.5", "7.6"]
    assert f"{figures(replace(PAGE, length_cm=120.0)).wave_m / 4:.1f}" == "1.7"


def test_the_tube_wins_at_every_setting() -> None:
    least = min(
        figures(Listening(hz, tension, cm, mm)).lead_db
        for hz in octaves(20.0, 1000.0, 60)
        for tension, cm, mm in product((5.0, 10.0, 200.0, 500.0), (10.0, 20.0, 60.0, 120.0), (20.0, 30.0, 50.0))
    )
    assert least > 50


def test_the_tube_has_pitches_of_its_own() -> None:
    # The first lies a little under the one whose quarter wave is the tube's length, since the cup's air lengthens it.
    quarter = 343.2 / (4 * 0.6)
    assert round(quarter) == 143
    first = peak_hz(PAGE, 80.0, 200.0)
    assert round(first) == 125
    assert first < quarter
    assert round(ear_db(replace(PAGE, hz=first))) == 17
    # Twice the length: the first at about half the pitch.
    assert round(peak_hz(replace(PAGE, length_cm=120.0), 40.0, 120.0)) == 65


def test_pressing_costs_the_lows_and_brings_no_highs() -> None:
    shown = figures(PRESSED)
    assert f"{shown.lows_db:.1f}" == "-7.4"
    assert f"{shown.highs_db:.1f}" == "-1.6"
    assert f"{shown.skin_hz:.0f}" == "255"
    # In the order of what Nowak and Nowak measured between bell and disc.
    assert shown.lows_db > -MEASURED_LOWS_DB
    assert MEASURED_ALIKE_HZ < 500
    assert figures(PAGE).lows_db == figures(PAGE).highs_db == 0
    for mm, cm in product((20.0, 30.0, 50.0), (10.0, 60.0, 120.0)):
        at = [figures(Listening(50.0, tension, cm, mm)) for tension in (20.0, 50.0, 200.0, 500.0)]
        assert all(before.lows_db > after.lows_db for before, after in pairwise(at))
        assert all(one.highs_db < 0.5 for one in at)


def test_a_wider_bell_brings_more_of_the_lows_when_pressed() -> None:
    lost = [figures(replace(PRESSED, bell_mm=mm)).lows_db for mm in (20.0, 30.0, 50.0)]
    assert [f"{db:.1f}" for db in lost] == ["-15.5", "-7.4", "-2.0"]


def test_laennec_s_cylinder_was_wider_and_shorter() -> None:
    assert YEAR == 1816
    assert FIRST_CM[0] < PAGE.length_cm
    assert FIRST_CM[1] * 10 > 5


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"hz": 19.0}, "20 to 1000 Hz"),
        ({"hz": math.nan}, "20 to 1000 Hz"),
        ({"tension_n_m": 501.0}, "5 to 500 N/m"),
        ({"length_cm": 9.0}, "10 to 120 cm"),
        ({"bell_mm": 51.0}, "20 to 50 mm"),
    ],
)
def test_it_refuses_what_the_sliders_do_not_have(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_examples_say_what_their_words_have(monkeypatch: pytest.MonkeyPatch) -> None:
    case = {one.key: one for one in results("stethoscope")}
    assert f"{case['spring'].expected:.3f}" == "0.113"
    assert f"{100 * case['spring'].deviation:.1f}" == "0.4"
    assert f"{case['skin'].expected:.1f}" == "57.1"
    assert f"{case['wall'].expected:.2f}" == "0.43"
    assert f"{case['open'].expected:.2f}" == "-83.24"
    assert f"{case['quarter'].expected:.1f}" == "18.5"
    assert (f"{case['springs'].expected:.1f}", f"{case['springs'].measured:.1f}") == ("-6.5", "-6.7")
    assert round(100 * case["springs"].deviation) == 3
    # It is the narrow wall that makes the difference: air that neither rubs nor swaps heat leaves the two springs alone.
    monkeypatch.setattr(engine, "VISCOSITY_M2_S", 0.0)
    assert ear_db(Listening(20.0, 500.0, 10.0, 30.0)) == pytest.approx(case["springs"].expected, rel=0.004)


def test_the_check_cases_agree() -> None:
    assert [case.key for case in checks.CASES] == ["spring", "skin", "wall", "open", "quarter", "springs"]
    for case in results("stethoscope"):
        assert case.deviation <= case.tolerance, case.key
