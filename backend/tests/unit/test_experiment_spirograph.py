"""The flower drawn by a cogwheel (the page ``spirograph``): the petals counted on the line itself, the wheel that rolls without slipping, the
figures the page's texts state, the limits, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.spirograph import Setup, figures, place

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spirograph"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
SETUPS = (
    PAGE,
    Setup(96, 59),
    Setup(96, 48, 40),
    Setup(96, 64, 20),
    Setup(97, 60),
    Setup(120, 20, 100),
    Setup(90, 84, 3),
    Setup(105, 45, 85),
)
WHEELS = range(20, 85)
#: Wikipedia "Spirograph": Desvignes's "Speiragraph"; the toy first sold; the wheels of XXIIVV's table with their petals in both rings.
SPEIRAGRAPH, SOLD = 1827, 1965
TABLE = {
    24: (4, 35),
    32: (3, 105),
    40: (12, 21),
    42: (16, 5),
    45: (32, 7),
    52: (24, 105),
    56: (12, 15),
    60: (8, 7),
    63: (32, 5),
    72: (4, 35),
    75: (32, 7),
    80: (6, 21),
    84: (8, 5),
}


def petals(ring: int, wheel: int) -> int:
    return figures(Setup(ring, wheel)).petals


def distance(s: Setup, rounds: float) -> float:
    now = place(s, rounds)
    return math.hypot(now.pen_x, now.pen_y)


def test_the_page_starts_with_a_wheel_of_60_teeth_in_a_ring_of_96() -> None:
    assert (PAGE.ring_teeth, PAGE.wheel_teeth, PAGE.hole_pct) == (96, 60, 70)


@pytest.mark.parametrize("s", SETUPS)
def test_the_petals_are_those_counted_on_the_line(s: Setup) -> None:
    shown = figures(s)
    # Forty steps from tip to tip; a tip is farther out than the steps before and after it.
    steps = 40 * shown.petals
    far = [distance(s, shown.rounds * k / steps) for k in range(steps)]
    tips = [k for k in range(steps) if far[k] > far[k - 1] and far[k] > far[(k + 1) % steps]]
    assert len(tips) == shown.petals
    assert max(far) * 100 == pytest.approx(shown.far_pct)
    assert min(far) * 100 == pytest.approx(shown.near_pct, abs=1e-9)


@pytest.mark.parametrize("s", SETUPS)
def test_the_line_closes_after_its_rounds_and_not_before(s: Setup) -> None:
    shown, first = figures(s), place(s, 0)
    for rounds in range(1, shown.rounds + 1):
        now = place(s, rounds)
        # Back at the start with the wheel turned as at the start: the line would go over itself from here on.
        away = min(-now.turned_deg, 360 + now.turned_deg)
        assert (away < 1e-6) == (rounds == shown.rounds)
    last = place(s, shown.rounds)
    assert (last.pen_x, last.pen_y) == pytest.approx((first.pen_x, first.pen_y), abs=1e-9)


@pytest.mark.parametrize("s", SETUPS)
def test_the_flower_is_the_same_turned_by_one_petal(s: Setup) -> None:
    shown, step = figures(s), s.wheel_teeth / s.ring_teeth
    turn = math.radians(shown.step_deg)
    for k in range(17):
        now, later = place(s, k / 23), place(s, k / 23 + step)
        x = now.pen_x * math.cos(turn) - now.pen_y * math.sin(turn)
        y = now.pen_x * math.sin(turn) + now.pen_y * math.cos(turn)
        assert (later.pen_x, later.pen_y) == pytest.approx((x, y), abs=1e-9)


def test_the_wheel_rolls_without_slipping() -> None:
    """The wheel's point at the ring stands still: its centre's speed and its own turning cancel there."""
    step = 1e-6
    for s in SETUPS:
        before, after = place(s, 0.01 - step), place(s, 0.01 + step)
        centre = math.hypot(after.centre_x - before.centre_x, after.centre_y - before.centre_y)
        turned = math.radians(before.turned_deg - after.turned_deg)
        assert centre == pytest.approx(turned * s.wheel_teeth / s.ring_teeth, rel=1e-6)


def test_the_table_of_the_real_rings_and_wheels() -> None:
    assert {wheel: (petals(96, wheel), petals(105, wheel)) for wheel in TABLE} == TABLE


def test_what_the_texts_say_of_one_tooth_less() -> None:
    page, less = figures(PAGE), figures(replace(PAGE, wheel_teeth=59))
    assert (page.petals, page.rounds, page.shared, page.teeth, page.own_turns) == (8, 5, 12, 480, 3)
    assert (less.petals, less.rounds, less.shared, less.teeth) == (96, 59, 1, 5664)
    assert page.step_deg == 225
    # The eight tips all lie an eighth of the ring apart, in this order.
    assert [round(k * page.step_deg % 360 / 45) for k in range(8)] == [0, 5, 2, 7, 4, 1, 6, 3]


def test_what_the_texts_say_of_all_the_wheels() -> None:
    counts = [petals(96, wheel) for wheel in WHEELS]
    assert (len(counts), counts.count(96)) == (65, 21)
    # Two wheels, three petals each: once round the ring and twice.
    assert [wheel for wheel in WHEELS if petals(96, wheel) == 3] == [32, 64]
    assert (figures(Setup(96, 32)).rounds, figures(Setup(96, 64)).rounds) == (1, 2)
    # A prime ring has all its petals whatever the wheel.
    assert all(97 % k for k in range(2, 97))
    assert {petals(97, wheel) for wheel in WHEELS} == {97}


def test_euclid_as_the_text_goes_through_it() -> None:
    chain = [96, 60]
    while chain[-2] % chain[-1]:
        chain.append(chain[-2] % chain[-1])
    assert chain == [96, 60, 36, 24, 12]


def test_the_hole_changes_the_shape_and_not_the_petals() -> None:
    assert {figures(Setup(96, 60, hole)).petals for hole in (1, 25, 70, 100)} == {8}
    circle = figures(Setup(96, 60, 0))
    assert (circle.petals, circle.rounds, circle.far_pct) == (0, 1, circle.near_pct)
    assert [distance(Setup(96, 60, 0), k / 9) for k in range(9)] == pytest.approx([0.375] * 9)


def test_a_wheel_half_as_large_draws_an_ellipse_and_from_its_rim_a_line() -> None:
    s = Setup(96, 48, 40)
    a, b = figures(s).far_pct / 100, figures(s).near_pct / 100
    for k in range(50):
        now = place(s, k / 50)
        assert (now.pen_x / a) ** 2 + (now.pen_y / b) ** 2 == pytest.approx(1)
        assert place(replace(s, hole_pct=100), k / 50).pen_y == pytest.approx(0, abs=1e-12)
    assert (figures(s).petals, figures(s).rounds) == (2, 1)


def test_the_page_can_draw_and_number_every_flower() -> None:
    """The slowest flower's rounds, the chart's upper end, and that no line leaves the ring."""
    everything = [figures(Setup(ring, wheel, 100)) for ring in range(90, 121) for wheel in WHEELS]
    assert max(f.rounds for f in everything) == 84
    assert max(f.petals for f in everything) == 120
    assert max(f.far_pct for f in everything) == pytest.approx(100)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"ring_teeth": 89}, "ring_teeth must be 90 to 120"),
        ({"wheel_teeth": 85}, "wheel_teeth must be 20 to 84"),
        ({"wheel_teeth": 60.5}, "teeth must be whole numbers"),
        ({"hole_pct": 101}, "hole_pct must be 0 to 100"),
        ({"hole_pct": math.nan}, "hole_pct must be 0 to 100"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


@pytest.mark.parametrize("rounds", [-0.1, math.inf, math.nan])
def test_rounds_that_are_no_number_are_refused(rounds: float) -> None:
    with pytest.raises(ValueError, match="rounds must be a number from 0"):
        place(PAGE, rounds)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["spirograph"]
    stated = {
        ("sweet", "answer"): ["96", "60", "12", "8"],
        ("sweet", "why"): ["60", "5", "8", "480", "96"],
        ("sweet", "less"): ["59", "60", "96", "1"],
        ("sweet", "prime"): ["97"],
        ("sweet", "trick"): ["96", "65", "20", "84", "21"],
        ("trick", "caption"): [],
        ("model", "same"): ["96", "32", "64"],
        ("model", "history"): [str(SPEIRAGRAPH), str(SOLD)],
        ("computed", "euclid"): ["96", "60", "36", "24", "12"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(r"\d+(?:[.,]\d+)?", words[part][key], flags=re.ASCII))
        assert found == set(numbers), (part, key)


def test_the_checks_hold() -> None:
    shown = results("spirograph")
    assert [r.key for r in shown] == ["eight", "dense", "twice", "own_turns", "ellipse", "farthest"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [round(r.expected, 4) for r in shown] == [8, 105, 2, 3, 0.8, 81.25]
    # The table's 105 petals take 52 rounds of the ring, and 30 teeth in 105 are seven halves.
    assert (figures(Setup(105, 52)).rounds, 105 / 30, figures(Setup(105, 30)).petals) == (52, 3.5, 7)
