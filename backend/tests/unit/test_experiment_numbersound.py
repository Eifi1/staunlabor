"""Steps that turn into music (the page ``numbersound``): the figures its texts state, the ladder against its formula and against a
circuit solved another way, the tone against its rounding error, the status line's cases, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import resistor_ladder as engine
from staunlabor.domain.experiments.resistor_ladder import Setup, figures, levels_v, tone_number

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/numbersound"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()


def _nodes(number: int, rungs: list[float], reference_v: float = 5.0) -> list[float]:
    """The ladder's nodes by Kirchhoff's current law, from the far end on, by elimination along the chain; ``rungs`` from the
    lowest digit up, in units of ``R``."""
    n = len(rungs)
    # Own conductance, and the current each switch would drive into its node were it at naught.
    own = [1 / r + (k > 0) + (k < n - 1) for k, r in enumerate(rungs)]
    own[0] += 0.5
    drive = [reference_v * (number >> k & 1) / r for k, r in enumerate(rungs)]
    for k in range(1, n):
        own[k] -= 1 / own[k - 1]
        drive[k] += drive[k - 1] / own[k - 1]
    volts = [0.0] * n
    volts[-1] = drive[-1] / own[-1]
    for k in reversed(range(n - 1)):
        volts[k] = (drive[k] + volts[k + 1]) / own[k]
    return volts


def test_the_page_starts_with_200_at_3906_millivolts() -> None:
    assert (PAGE.number, PAGE.bits, PAGE.reference_v, PAGE.off_pct) == (200, 8, 5.0, 0.0)
    assert 128 + 64 + 8 == PAGE.number == 0b11001000
    shown = figures(PAGE)
    assert f"{shown.voltage_v:.3f} {shown.levels} {1000 * shown.step_v:.1f}" == "3.906 256 19.5"
    assert shown.jump_v == pytest.approx(shown.step_v)


@pytest.mark.parametrize("bits", range(1, 9))
def test_right_resistors_give_every_number_its_share_of_the_voltage(bits: int) -> None:
    for number, volts in enumerate(levels_v(Setup(0, bits, 3.3))):
        assert volts == pytest.approx(3.3 * number / 2**bits, rel=1e-12)


@pytest.mark.parametrize("off_pct", [-5.0, 0.0, 1.0, 5.0])
def test_the_folded_ladder_is_the_one_kirchhoff_gives(off_pct: float) -> None:
    rungs = [2.0] * 7 + [2 * (1 + off_pct / 100)]
    volts = levels_v(replace(PAGE, off_pct=off_pct))
    for number in (0, 1, 100, 127, 128, 200, 255):
        assert volts[number] == pytest.approx(_nodes(number, rungs)[-1], rel=1e-12)


def test_each_switch_brings_half_of_the_one_to_its_left() -> None:
    volts = levels_v(PAGE)
    assert [volts[worth] for worth in (128, 64, 32)] == pytest.approx([2.5, 1.25, 0.625])
    # Seen from a node: the switch's 2R beside the rest's 2R, and the R to the next.
    assert 2 * 2 / (2 + 2) + 1 == 2
    # The highest of four switches is one step more than the other three.
    assert 8 == 4 + 2 + 1 + 1
    assert (128 - 127) / 128 < 0.01


def test_the_tone_is_as_far_above_its_error_as_the_texts_say() -> None:
    lead = {bits: figures(Setup(0, bits)).tone_db for bits in range(1, 9)}
    assert [f"{lead[bits]:.1f}" for bits in (8, 6, 4, 1)] == ["49.8", "37.7", "25.6", "6.3"]
    # Some 6 dB a digit, and close to the approximation from the start of the many digits on.
    assert all(5.9 < b - a < 7.1 for a, b in pairwise(lead.values()))
    assert all(abs(lead[bits] - 1.761 - 6.02 * bits) < 0.3 for bits in range(4, 9))


def test_a_top_resistor_one_per_cent_too_large_makes_128_lower_than_127() -> None:
    assert f"{1000 * figures(replace(PAGE, off_pct=1.0)).jump_v:.1f}" == "-5.2"
    # The limit, 1/127, lies just under 0.8 %.
    assert f"{100 / 127:.2f}" == "0.79"
    at_limit = replace(PAGE, off_pct=100 / 127)
    assert figures(at_limit).jump_v == pytest.approx(0, abs=1e-12)
    assert figures(replace(PAGE, off_pct=0.7)).jump_v > 0 > figures(replace(PAGE, off_pct=0.8)).jump_v


@pytest.mark.parametrize(("bits", "off_pct"), [(8, 1.0), (8, -5.0), (5, 5.0), (1, 2.0)])
def test_the_step_to_the_highest_digit_follows_the_pages_formula(bits: int, off_pct: float) -> None:
    off = off_pct / 100
    expected = 5 * (1 - (1 + off) * (1 - 2 ** (1 - bits))) / (2 + off)
    assert figures(Setup(0, bits, 5.0, off_pct)).jump_v == pytest.approx(expected, rel=1e-9)


def test_eight_digits_with_a_wrong_resistor_are_worth_less_than_six_right_ones() -> None:
    wrong = figures(replace(PAGE, off_pct=5.0)).tone_db
    assert f"{wrong:.1f}" == "36.3"
    assert wrong < figures(Setup(0, 6)).tone_db


def test_the_lowest_resistor_hardly_matters() -> None:
    rungs = [2.02] + [2.0] * 7
    for number in range(256):
        # Less than a hundredth of a step.
        assert abs(_nodes(number, rungs)[-1] - 5 * number / 256) < 0.01 * figures(PAGE).step_v


def test_the_numbers_repeat_after_88_cycles_and_none_before() -> None:
    assert engine.REPEAT == engine.RATE_HZ // math.gcd(engine.TONE_HZ, engine.RATE_HZ) == 2205
    assert engine.TONE_HZ * engine.REPEAT / engine.RATE_HZ == 88
    assert [tone_number(8, k) for k in range(5)] == [128, 159, 189, 215, 235]
    assert tone_number(8, engine.REPEAT + 3) == tone_number(8, 3)
    assert {tone_number(1, k) for k in range(200)} == {0, 1}
    assert {tone_number(8, k) for k in range(engine.REPEAT)} <= set(range(256))
    # What holding each value adds, above all: the rate less the tone. And fifty numbers, the chart's width.
    assert engine.RATE_HZ - engine.TONE_HZ == 10_585
    assert f"{50_000 / engine.RATE_HZ:.1f}" == "4.5"


def test_the_status_line_never_says_naught_for_the_step() -> None:
    for bits in range(1, 9):
        for tenths in range(-50, 51):
            shown = figures_of_jump(Setup(0, bits, 1.0, tenths / 10))
            assert f"{1000 * abs(shown):.1f}" != "0.0"


def figures_of_jump(s: Setup) -> float:
    """The step alone, without the tone's 2205 numbers."""
    volts = levels_v(s)
    half = 2 ** (s.bits - 1)
    return volts[half] - volts[half - 1]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"bits": 0, "number": 0}, "bits must be 1 to 8"),
        ({"bits": 9}, "bits must be 1 to 8"),
        ({"bits": True}, "bits must be a whole number"),
        ({"number": 256}, "below 2 to the power"),
        ({"number": -1}, "below 2 to the power"),
        ({"number": 1.5}, "number must be a whole number"),
        ({"reference_v": 0.9}, "1 to 5"),
        ({"reference_v": math.nan}, "1 to 5"),
        ({"off_pct": 5.1}, "-5 to 5"),
        ({"off_pct": math.nan}, "-5 to 5"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("numbersound")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["one_digit", "crossing"]
    assert {key: f"{r.measured:.3f}" for key, r in held.items()} == {
        "highest": "3.197",
        "step": "0.103",
        "rule": "49.810",
        "per_digit": "6.050",
        "one_digit": "6.313",
        "crossing": "-5.247",
    }


#: What the page tells of the plug beside the check cases: Wikipedia, "Covox Speech Thing", and US patent 4,812,847, verbatim.
TOLD = (
    "The Speech Thing was introduced on December 18, 1987 by Covox, Inc.",
    "People soon started to build their own (DIY) variants",
    "Nominal resistor values are 200K ohms each for resistors R 1 through R 8 , 100K ohms for R 9 through R 15",
    "in ratios as 1, 2, 4, 8, 16, 32, 64, and 128 without requiring precision resistors",
)


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    raw = (LOCALES / f"{code}.json").read_text(encoding="utf8")
    words = json.loads(raw)["experiments"]["numbersound"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    thousands = "," if code in ("en", "zh") else "\u00a0"
    has(words["model"]["numbers"], "11001000", "3.906", "256", "19.5")
    has(words["model"]["decibels"], "49.8", "25.6", "6.3")
    has(words["model"]["off"], "5.2", "19.5", "0.8", "36.3", "37.7")
    has(words["model"]["covox"], "1987", "200", "100")
    has(words["sweet"]["halves"], "2.5", "1.25", "0.625")
    has(words["computed"]["tone"], "2205", "88")
    assert f"11{thousands}025" in words["model"]["rounding"]
    assert f"10{thousands}585" in words["computed"]["sound"]
    assert "1987" in TOLD[0] and "200K" in TOLD[2]
