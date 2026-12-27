"""The finger made of points: the drawn fingers, their scatter against the paper's 97.5 %, the comparison, the two mistakes,
and every figure the page's texts state."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks.fingerprint_points import CASES
from staunlabor.domain.experiments import ridge_matching as ridges

PAGE = ridges.Setup()

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fingerprint"
COMMA = ("es", "fr", "it", "hu")


def _words(code: str) -> dict:
    """The page's words with plain spaces and decimal points, whatever the language writes."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    if code in COMMA:
        text = re.sub(r"(?<=\d),(?=\d)", ".", text)
    return json.loads(text)["experiments"]


#: The words' figures that are a source's. Apple, support page 105095: a stranger's finger taken for a stored one, a four-digit code
#: guessed, one in so many.
APPLE_FINGER, APPLE_CODE = 50_000, 10_000
#: Pankanti, Prabhakar and Jain (2002): of a hundred pairs of different fingers, how many had ten or more points in common, with prints
#: of so many points on average.
STUDY_POINTS, STUDY_PAIRS = 26, 3
#: England and Wales asked for 16 points until 11 June 2001 (Hansard, written answers, 24 October 2001 and, in the Lords, 25 February
#: 2002); France asks for 12 (Wikipedia, "Fingerprint").
ENGLAND_POINTS, ENGLAND_UNTIL, FRANCE_POINTS = 16, 2001, 12


@pytest.fixture(scope="module")
def owner() -> tuple[int, ...]:
    return ridges.scores(PAGE, False, 100)


@pytest.fixture(scope="module")
def strangers() -> tuple[int, ...]:
    return ridges.scores(PAGE, True, 100)


def test_the_draws_are_mulberry32s() -> None:
    # Mulberry32's published first draw from seed 1.
    assert ridges._draw(1, 0) == pytest.approx(0.6270739405881613, rel=1e-15)


@pytest.mark.parametrize("number", range(12))
def test_a_finger_has_36_points_inside_its_oval_none_close_to_another(number: int) -> None:
    finger = ridges.make_finger(PAGE.seed, number)
    assert len(finger.points) == ridges.POINTS == 36
    for k, p in enumerate(finger.points):
        assert math.hypot(p.x_mm / ridges.HALF_WIDTH_MM, p.y_mm / ridges.HALF_HEIGHT_MM) <= ridges.EDGE_SHARE
        for other in finger.points[:k]:
            assert math.hypot(p.x_mm - other.x_mm, p.y_mm - other.y_mm) >= 1


def test_at_an_end_a_line_begins_on_the_points_way_and_at_a_fork_a_groove() -> None:
    finger = ridges.make_finger(PAGE.seed, 0)
    for p in finger.points:
        way = math.radians(p.deg)
        ahead, behind = (
            math.cos(ridges.phase(finger, p.x_mm + s * math.cos(way), p.y_mm + s * math.sin(way)))
            for s in (0.01, -0.01)
        )
        assert (ahead < 0) == p.fork
        assert (behind > 0) == p.fork
    assert sum(p.fork for p in finger.points) == 15


def test_the_owners_finger_is_a_whorl_and_two_in_three_are_loops() -> None:
    assert ridges.make_finger(PAGE.seed, 0).core_mm < 2
    loops = sum(ridges.make_finger(PAGE.seed, k).core_mm == 30 for k in range(1, 101))
    assert 55 <= loops <= 78


def test_the_same_fingers_points_scatter_as_the_paper_measured() -> None:
    assert pytest.approx(0.762) == ridges.REACH_MM
    # Two of the normal distribution's: 97.5 % within the reach, in place and in direction.
    assert 1 - math.exp(-(ridges.REACH_MM**2) / (2 * ridges.SCATTER_MM**2)) == pytest.approx(0.975)
    assert math.erf(ridges.REACH_DEG / ridges.SCATTER_DEG / math.sqrt(2)) == pytest.approx(0.975)
    # And the draws do so.
    finger, near, alike, every = ridges.make_finger(PAGE.seed, 0), 0, 0, 0
    for number in range(60):
        placed = ridges.place(finger, replace(PAGE, read=1.0), number)
        assert abs(placed.turn_deg) <= 20 and max(abs(placed.x_mm), abs(placed.y_mm)) <= 1
        cos, sin = math.cos(math.radians(placed.turn_deg)), math.sin(math.radians(placed.turn_deg))
        for k, (x, y, deg) in zip(placed.which, placed.seen, strict=True):
            p = finger.points[k]
            at = p.x_mm * cos - p.y_mm * sin + placed.x_mm, p.x_mm * sin + p.y_mm * cos + placed.y_mm
            near += math.hypot(x - at[0], y - at[1]) <= ridges.REACH_MM
            alike += abs(ridges._between_deg(deg, p.deg + placed.turn_deg)) <= ridges.REACH_DEG
            every += 1
    assert every == 60 * 36
    assert near / every == pytest.approx(0.975, abs=0.012)
    assert alike / every == pytest.approx(0.975, abs=0.012)


def test_the_comparison_finds_a_known_turn_and_shift() -> None:
    finger = ridges.make_finger(5, 0)
    cos, sin = math.cos(math.radians(17)), math.sin(math.radians(17))
    seen = tuple(
        (p.x_mm * cos - p.y_mm * sin + 0.8, p.x_mm * sin + p.y_mm * cos - 0.5, (p.deg + 17) % 360)
        for p in finger.points[::-1]
    )
    found = ridges.match(finger.points, seen)
    assert sorted(found.pairs) == [(k, 35 - k) for k in range(36)]
    assert (found.turn_deg, found.x_mm, found.y_mm) == pytest.approx((17, 0.8, -0.5))
    # A turn beyond what it tries is not found.
    turned = tuple((-x, -y, (deg + 180) % 360) for x, y, deg in seen)
    assert len(ridges.match(finger.points, turned).pairs) < 12
    assert ridges.match(finger.points, ()).pairs == ()


def test_no_point_is_paired_twice() -> None:
    for stranger in (False, True):
        tried = ridges.attempt(PAGE, stranger, 5)
        stored, read = zip(*tried.match.pairs, strict=True)
        assert len(set(stored)) == len(stored) and len(set(read)) == len(read)
        assert len(tried.placed.seen) <= 36


def test_the_first_draw_lets_four_strangers_in_at_twelve(owner: tuple[int, ...], strangers: tuple[int, ...]) -> None:
    assert ridges.errors(12, owner, strangers) == (4, 0)
    # The sixth stranger is the first of them.
    assert strangers[:6] == (6, 7, 10, 7, 6, 12)
    # On average 7.9 points of a stranger's agree.
    assert round(sum(strangers) / 100, 1) == 7.9


def test_fourteen_to_twenty_one_points_tell_all_apart_when_80_percent_are_read(
    owner: tuple[int, ...], strangers: tuple[int, ...]
) -> None:
    right = [n for n in range(4, 31) if ridges.errors(n, owner, strangers) == (0, 0)]
    assert right == list(range(14, 22))


def test_no_number_tells_all_apart_when_half_are_read() -> None:
    half = replace(PAGE, read=0.5)
    owner, strangers = ridges.scores(half, False, 100), ridges.scores(half, True, 100)
    assert all(ridges.errors(n, owner, strangers) != (0, 0) for n in range(4, 31))
    assert ridges.errors(12, owner, strangers) == (0, 2)
    assert ridges.errors(10, owner, strangers) == (2, 0)


def test_one_fixed_position_would_almost_never_give_twelve() -> None:
    chances = ridges.fixed_chances(PAGE.read)
    assert len(chances) == 30
    assert sum(chances) == pytest.approx(1)
    assert round(ridges.cells(ridges.AREA_MM2)) == 208
    assert round(sum(q * p for q, p in enumerate(chances)), 1) == 1.3
    # Twelve or more: once in two thousand million.
    assert round(1 / sum(chances[12:]), -8) == 2.0e9


def test_a_small_sensors_pixels_in_square_millimetres() -> None:
    assert round(28_383 * (25.4 / 500) ** 2, 1) == 73.2


def test_the_oval_and_its_points() -> None:
    assert (2 * ridges.HALF_WIDTH_MM, 2 * ridges.HALF_HEIGHT_MM) == (12.2, 15.3)
    assert round(ridges.AREA_MM2) == 147
    assert pytest.approx(36, abs=0.1) == 0.246 * ridges.AREA_MM2


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_the_sources_figures_in_every_language(code: str) -> None:
    words = _words(code)["fingerprint"]["model"]
    chances = re.sub(r"(?<=\d)[ ,](?=\d{3})", "", words["phone"])
    for number, chinese in ((APPLE_FINGER, "五万分之一"), (APPLE_CODE, "一万分之一")):
        assert (chinese if code == "zh" else str(number)) in chances
    figures = [int(n) for n in re.findall(r"(?<![\d.])\d+(?![\d.]*\d)", words["study"])]
    assert {STUDY_POINTS, STUDY_PAIRS, 100} <= set(figures)
    assert [int(n) for n in re.findall(r"\d+", words["police"])] in (
        [ENGLAND_UNTIL, ENGLAND_POINTS, FRANCE_POINTS],
        [ENGLAND_POINTS, ENGLAND_UNTIL, FRANCE_POINTS],
    )


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "change",
    [
        {"needed": 3},
        {"needed": 31},
        {"needed": 12.5},
        {"read": 0.2},
        {"read": 1.1},
        {"read": math.nan},
        {"seed": -1},
        {"seed": 1.5},
    ],
)
def test_it_refuses_what_it_cannot_compare(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


@pytest.mark.parametrize("number", [-1, 100, 1.5])
def test_it_refuses_a_try_beyond_the_hundred(number: float) -> None:
    with pytest.raises(ValueError):
        ridges.attempt(PAGE, True, number)
