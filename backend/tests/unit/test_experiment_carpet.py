"""The carpet that gets faster and faster (the page ``carpet``): the figures its texts state, the closed form of the time, a plain
stepping of the way, the energy, the least nudge, the roll that stops or stays, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import unrolling_carpet as engine
from staunlabor.domain.experiments.unrolling_carpet import Setup, at_share, figures, moment, time_at

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/carpet"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
BRAKED = Setup(resist=0.05)
HARDER = Setup(resist=0.05, nudge_m_s=0.5)
CARPETS = [
    PAGE,
    BRAKED,
    HARDER,
    Setup(nudge_m_s=0),
    Setup(resist=0.02),
    Setup(length_m=10, thick_mm=4, nudge_m_s=2),
    Setup(length_m=2, thick_mm=20, nudge_m_s=0.01, resist=0.1),
]


def test_the_page_starts_with_five_metres_a_centimetre_thick() -> None:
    assert astuple(PAGE) == (5, 10, 0.3, 0)
    shown = figures(PAGE)
    assert f"{100 * shown.radius_m:.1f} {shown.layers:.1f}" == "12.6 12.6"
    assert math.pi * shown.radius_m**2 == pytest.approx(5 * 0.01)


def test_the_smaller_the_roll_the_faster_it_runs() -> None:
    shown = figures(PAGE)
    assert f"{shown.half_m_s:.2f} {shown.last.speed_m_s:.1f} {shown.time_s:.1f}" == "2.48 16.6 4.1"
    speeds = [at_share(PAGE, 1 - 0.09 * i).speed_m_s for i in range(11)]
    assert speeds == sorted(speeds)
    half = time_at(PAGE, 0.5)
    assert f"{half:.1f} {shown.time_s - half:.1f}" == "3.8 0.3"
    # The end is where the radius is the thickness.
    assert shown.through
    assert shown.last.radius_m == pytest.approx(0.01)


def test_at_half_the_radius_a_quarter_carries_most_of_the_energy() -> None:
    half = at_share(PAGE, 0.5)
    assert half.rolled == 0.25
    assert half.laid_m == pytest.approx(3.75)
    assert f"{100 * half.motion:.0f}" == "88"


@pytest.mark.parametrize(
    "carpet", [PAGE, Setup(nudge_m_s=0), Setup(length_m=2, thick_mm=4, nudge_m_s=0.01), Setup(length_m=10)]
)
def test_without_resistance_the_time_has_a_closed_form(carpet: Setup) -> None:
    for share in (0.99, 0.7, 0.3):
        now = at_share(carpet, share)
        closed = carpet.length_m / (engine.G * engine.radius_m(carpet)) * (share * now.speed_m_s - carpet.nudge_m_s)
        assert time_at(carpet, share) == pytest.approx(closed, rel=1e-6)


@pytest.mark.parametrize("carpet", [PAGE, HARDER, Setup(resist=0.02)])
def test_the_way_agrees_with_small_steps(carpet: Setup) -> None:
    # dx/dt = v, by Runge and Kutta's midpoint, to four fifths of the time.
    def speed(laid: float) -> float:
        return at_share(carpet, math.sqrt(1 - laid / carpet.length_m)).speed_m_s

    steps, laid = 4000, 0.0
    dt = 0.8 * figures(carpet).time_s / steps
    for _ in range(steps):
        laid += dt * speed(laid + dt / 2 * speed(laid))
    assert moment(carpet, steps * dt).laid_m == pytest.approx(laid, rel=1e-5)


@pytest.mark.parametrize("carpet", CARPETS)
def test_no_energy_goes_missing(carpet: Setup) -> None:
    end = figures(carpet)
    for part in (0, 0.3, 0.8, 1, 1.5):
        now = moment(carpet, part * end.time_s)
        assert now.height + now.motion + now.lost == pytest.approx(1)
        assert now.motion >= 0
        # The motion is three quarters of the rolling mass times the speed squared.
        whole = engine.G * end.radius_m + 0.75 * carpet.nudge_m_s**2
        assert now.motion * whole == pytest.approx(0.75 * now.rolled * now.speed_m_s**2, abs=1e-12)


def test_the_time_and_the_share_are_each_others_inverse() -> None:
    for carpet in (PAGE, BRAKED, HARDER):
        when = 0.6 * figures(carpet).time_s
        assert time_at(carpet, moment(carpet, when).share) == pytest.approx(when)


def test_against_a_resistance_a_small_nudge_stops_and_a_larger_one_gets_through() -> None:
    stopped = figures(BRAKED)
    assert not stopped.through and stopped.half_m_s is None
    assert f"{stopped.time_s:.1f} {stopped.last.laid_m:.1f}" == "4.7 0.7"
    assert stopped.last.speed_m_s == 0
    # Rounded up, as the page shows it, the least nudge is enough; a hundredth less is not.
    assert math.ceil(100 * stopped.least_m_s) == 41
    assert figures(replace(BRAKED, nudge_m_s=0.41)).through
    assert not figures(replace(BRAKED, nudge_m_s=0.40)).through
    through = figures(HARDER)
    assert through.through
    assert f"{through.time_s:.1f} {through.last.speed_m_s:.1f}" == "9.3 6.5"


def test_every_carpet_the_page_offers_can_be_nudged_through() -> None:
    # The longest, thinnest carpet against the greatest resistance needs the most, and the slider reaches it.
    most = figures(Setup(length_m=10, thick_mm=4, resist=0.1)).least_m_s
    assert most < 2.5
    assert figures(Setup(length_m=10, thick_mm=4, resist=0.1, nudge_m_s=2.5)).through


def test_below_a_radius_the_roll_always_gains() -> None:
    share = 3 * engine.radius_m(BRAKED) / (2 * 0.05 * 5)
    assert f"{100 * share * engine.radius_m(BRAKED):.1f}" == "9.5"
    # s·v, whose square is the energy of motion, falls down to there and grows below.
    pace = [s * at_share(HARDER, s).speed_m_s for s in (1, 0.9, share, 0.6, 0.3)]
    assert pace[0] > pace[1] > pace[2] < pace[3] < pace[4]


def test_without_a_nudge_the_roll_stays_against_a_resistance_and_starts_without() -> None:
    stays = figures(replace(BRAKED, nudge_m_s=0))
    assert (stays.time_s, stays.last.share, stays.through) == (0, 1, False)
    assert moment(replace(BRAKED, nudge_m_s=0), 5).laid_m == 0
    assert time_at(replace(BRAKED, nudge_m_s=0), 1) == 0
    free = figures(Setup(nudge_m_s=0))
    assert free.through and free.least_m_s == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"length_m": 1}, "length_m must be 2 to 10"),
        ({"thick_mm": 21}, "thick_mm must be 4 to 20"),
        ({"nudge_m_s": -0.1}, "nudge_m_s must be 0 to 2.5"),
        ({"resist": math.nan}, "resist must be 0 to 0.1"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)


def test_a_time_before_the_nudge_and_a_radius_never_reached_are_refused() -> None:
    with pytest.raises(ValueError, match="t_s must be naught or more"):
        moment(PAGE, -1)
    with pytest.raises(ValueError, match="does not come to this share"):
        at_share(BRAKED, 0.5)
    with pytest.raises(ValueError, match="does not come to this share"):
        time_at(PAGE, 1.1)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["carpet"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("at", "nudge"): ["5", "1"],
        ("model", "numbers"): ["12.6", "0.3", "2.48", "3.8"],
        ("model", "end"): ["16.6"],
        ("model", "braked"): ["0.05", "9.5", "0.3", "4.7", "0.7", "0.41", "0.5", "9.3", "6.5"],
        ("computed", "closed"): [str(engine.CELLS)],
        ("computed", "unmeasured"): ["0.05"],
        ("sweet", "half"): ["88"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert {number.replace(".", point) for number in numbers} <= found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("carpet")
    assert [r.key for r in shown] == ["half", "quarter", "radius", "time", "nudge"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["2.4", "0.25", "0.126", "4.86", "0.405"]
