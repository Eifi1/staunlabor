"""The joint that jerks (the page ``cardanjoint``): the turning against the cross in space and against numerical derivatives, the figures the
page's texts state, two joints as one, the limits, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.universal_joint import Setup, figures, hardest_rad_s2, moment, spread

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cardanjoint"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
SINGLE = Setup(second_deg=0)
CROSSED = Setup(twist_deg=90)
MIXED = Setup(12, 33, 37, 1700)
SETUPS = (PAGE, SINGLE, CROSSED, Setup(second_deg=30), Setup(0, 45), Setup(45, 45, 90), MIXED)
#: Mills 2007 and Wikipedia: when Hooke proposed the double joint; the century he measured in; the year of Mills's paper.
PROPOSED, CENTURY, PAPER = 1683, 17, 2007
#: A latitude in the north of Switzerland, as the text's sundial has it, degrees.
LATITUDE = 47.5

Vec = tuple[float, float, float]


def dot(p: Vec, q: Vec) -> float:
    return sum(a * b for a, b in zip(p, q, strict=True))


def arm(angle: float, down: float) -> Vec:
    """A fork's arm ``angle`` from the plane of the bends, on a shaft that falls by ``down``."""
    return (math.cos(angle) * math.sin(down), math.sin(angle), math.cos(angle) * math.cos(down))


def test_the_page_starts_with_two_joints_of_40_degrees() -> None:
    assert (PAGE.first_deg, PAGE.second_deg, PAGE.twist_deg, PAGE.rpm) == (40, 40, 0, 1000)


@pytest.mark.parametrize("bend_back", [1, -1])
@pytest.mark.parametrize("s", SETUPS)
def test_the_arms_of_both_crosses_stay_at_right_angles_in_space(s: Setup, bend_back: int) -> None:
    """Also when the second joint bends on in the same plane instead of back."""
    first, second, twist = (math.radians(v) for v in (s.first_deg, s.second_deg, s.twist_deg))
    for k in range(48):
        now = moment(s, k / 48)
        drive = 2 * math.pi * k / 48
        middle = drive + math.radians(now.middle_lead_deg)
        last = drive + math.radians(now.last_lead_deg) + twist + math.pi / 2
        out = first - bend_back * second
        assert dot(arm(drive, 0), arm(middle + math.pi / 2, first)) == pytest.approx(0, abs=1e-12)
        fork = middle + twist + math.pi / 2
        assert dot(arm(fork, first), arm(last + math.pi / 2, out)) == pytest.approx(0, abs=1e-12)


@pytest.mark.parametrize("s", SETUPS)
def test_the_speeds_are_the_leads_slopes_and_the_figures_their_extremes(s: Setup) -> None:
    shown, step = figures(s), 1e-5
    moments = [moment(s, k / 3600) for k in range(3600)]
    for k in range(0, 3600, 75):
        before, after = moment(s, k / 3600 - step), moment(s, k / 3600 + step)
        for lead, ratio in (("middle_lead_deg", "middle_ratio"), ("last_lead_deg", "last_ratio")):
            slope = (getattr(after, lead) - getattr(before, lead)) / (720 * step)
            assert 1 + slope == pytest.approx(getattr(moments[k], ratio), abs=1e-6)
    for name in ("middle", "last"):
        speeds = [s.rpm * getattr(m, f"{name}_ratio") for m in moments]
        leads = [getattr(m, f"{name}_lead_deg") for m in moments]
        assert min(speeds) == pytest.approx(getattr(shown, f"{name}_low"), rel=1e-5)
        assert max(speeds) == pytest.approx(getattr(shown, f"{name}_high"), rel=1e-5)
        assert (max(leads) - min(leads)) / 2 == pytest.approx(getattr(shown, f"{name}_lead_deg"), abs=1e-4)


def test_the_greatest_acceleration_is_the_slopes_greatest() -> None:
    for bend, rpm in ((40, 1000), (20, 1500), (45, 3000), (3, 100)):
        omega = 2 * math.pi * rpm / 60
        s, step = Setup(bend, 0, 0, rpm), 1e-5
        slopes = [
            omega**2
            * (moment(s, k / 7200 + step).middle_ratio - moment(s, k / 7200 - step).middle_ratio)
            / (4 * math.pi * step)
            for k in range(3600)
        ]
        shown = hardest_rad_s2(math.radians(bend), rpm)
        assert max(slopes) == pytest.approx(shown, rel=1e-5)
        # It slows down as hard as it speeds up.
        assert min(slopes) == pytest.approx(-shown, rel=1e-5)
    assert hardest_rad_s2(0, 1000) == 0


@pytest.mark.parametrize("s", SETUPS)
def test_two_joints_turn_the_last_shaft_as_one_would(s: Setup) -> None:
    """Not only its extremes: the whole course, from another start of the turn."""
    shown = figures(s)
    if shown.like_deg < 45:
        one = figures(Setup(shown.like_deg, 0, 0, s.rpm))
        assert (one.middle_low, one.middle_high) == pytest.approx((shown.last_low, shown.last_high))
        assert one.middle_lead_deg == pytest.approx(shown.last_lead_deg)
    c = math.cos(math.radians(shown.like_deg))
    k = 1 - c * c
    for i in range(24):
        ratio = moment(s, i / 24).last_ratio
        # The angle at which the single joint has this speed exists: cos² of it lies between naught and one.
        if k > 1e-9:
            assert -1e-9 <= (1 - c / ratio) / k <= 1 + 1e-9


def test_the_two_special_cases_of_the_formula() -> None:
    def cosine(deg: float) -> float:
        return math.cos(math.radians(deg))

    for a, b in ((40, 30), (45, 0), (25, 25), (33, 12)):
        assert cosine(figures(Setup(a, b)).like_deg) == pytest.approx(cosine(a) / cosine(b))
        assert cosine(figures(Setup(a, b, 90)).like_deg) == pytest.approx(cosine(a) * cosine(b))
        # Which of the two bends is the larger makes no difference to the output.
        assert figures(Setup(a, b)).like_deg == pytest.approx(figures(Setup(b, a)).like_deg)


def test_equal_bends_and_forks_in_line_turn_the_output_evenly_to_the_last_digit() -> None:
    for bend in range(0, 46):
        s = Setup(bend, bend)
        assert spread(s) == 0
        assert figures(s).last_low == figures(s).last_high == s.rpm
        assert moment(s, 0.13).last_lead_deg == pytest.approx(0, abs=1e-12)


def test_what_the_texts_say_of_the_middle_shaft() -> None:
    shown = figures(PAGE)
    assert f"{shown.middle_low:.0f} {shown.middle_high:.0f} {shown.middle_lead_deg:.1f}" == "766 1305 7.6"
    assert (
        f"{shown.middle_rad_s2:.0f} {figures(replace(PAGE, rpm=3000)).middle_rad_s2 / shown.middle_rad_s2:.6f}"
        == "6319 9.000000"
    )
    assert f"{2 * PAGE.rpm / 60:.0f}" == "33"
    slight = figures(Setup(10, 10))
    assert f"{slight.middle_low:.0f} {slight.middle_high:.0f}" == "985 1015"
    # Twice a turn, fastest with the driving fork in the plane of the bend, slowest a quarter turn later.
    ratios = [moment(PAGE, k / 360).middle_ratio for k in range(360)]
    assert [k for k in range(360) if ratios[k] == pytest.approx(max(ratios), abs=1e-9)] == [0, 180]
    assert [k for k in range(360) if ratios[k] == pytest.approx(min(ratios), abs=1e-9)] == [90, 270]


def test_what_the_texts_say_of_joints_set_wrongly() -> None:
    crossed, unequal = figures(CROSSED), figures(Setup(second_deg=30))
    assert f"{crossed.last_low:.0f} {crossed.last_high:.0f}" == "587 1704"
    assert f"{unequal.like_deg:.1f}" == "27.8"


def test_the_chart_and_the_trick_hold_every_curve() -> None:
    """The speeds between 0.4 and 2.1 times the drive's, the start's leads within 11 degrees."""
    steepest = figures(Setup(45, 45, 90, 1000))
    assert (steepest.last_low, steepest.last_high) == pytest.approx((500, 2000))
    assert figures(PAGE).middle_lead_deg < 11


def test_the_joint_that_follows_the_sundial() -> None:
    """A flat sundial's hour line lies at ``tan h' = sin(latitude)·tan h``: a joint seen from its other shaft, bent by 90° less the latitude."""
    bend = 90 - LATITUDE
    assert bend == 42.5
    s = Setup(bend, 0)
    for hours in range(-5, 6):
        # The joint divides by its cosine; counted from the quarter turn on, that is the dial's multiplying.
        hour = hours / 24
        line = math.degrees(math.atan(math.sin(math.radians(LATITUDE)) * math.tan(2 * math.pi * hour)))
        assert 360 * hour + moment(s, hour + 0.25).middle_lead_deg == pytest.approx(line)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"first_deg": 45.1}, "first_deg must be 0 to 45"),
        ({"second_deg": -1}, "second_deg must be 0 to 45"),
        ({"twist_deg": 91}, "twist_deg must be 0 to 90"),
        ({"rpm": 99}, "rpm must be 100 to 3000"),
        ({"rpm": math.nan}, "rpm must be 100 to 3000"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_a_turn_that_is_no_number_is_refused() -> None:
    with pytest.raises(ValueError, match="turns must be a number"):
        moment(PAGE, math.inf)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["cardanjoint"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    century = [] if code in ("es", "fr", "it") else [str(CENTURY)]
    stated = {
        ("sweet", "answer"): ["40", "7.6"],
        ("sweet", "set"): ["90", "40", "587", "1704", "1", "1000", "30", "10", "27.8"],
        ("sweet", "still"): ["40", "1000", "1", "6319"],
        ("sweet", "to_sundial"): ["47.5", "42.5"],
        ("model", "numbers"): ["40", "1000", "1", "766", "1305", "33", "10", "985", "1015"],
        ("model", "together"): ["90"],
        ("model", "history"): [*century, str(PAPER), str(PROPOSED)],
        ("trick", "caption"): ["40"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(r"\d+(?:[.,]\d+)?", words[part][key], flags=re.ASCII))
        assert found == {number.replace(".", point) for number in numbers}, (part, key)


def test_the_checks_hold() -> None:
    shown = results("cardanjoint")
    assert [r.key for r in shown] == ["faster", "permitted", "flywheel", "double", "crossed", "lead"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert f"{shown[-1].expected:.1f}" == "7.6"
