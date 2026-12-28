"""The falling apple (the page ``fallingapple``): the figures its texts state, the hit at every speed that gets there, what a late apple, one
that stays and the air do to it, the touch, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import fallingapple as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.falling_target import (
    AIR_KG_M3,
    APPLE_CD,
    APPLE_KG,
    APPLE_RADIUS_M,
    BALL_CD,
    BALL_KG,
    BALL_RADIUS_M,
    HAND_M,
    PAST_M,
    STEP_S,
    Moment,
    Throw,
    apple_at,
    figures,
    moment,
    shot,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fallingapple"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Throw()
WINDY = replace(PAGE, air="with")
STAYS = replace(PAGE, apple="stays")


def at_speed(kmh: float, **change: object) -> Throw:
    return replace(PAGE, speed_m_s=kmh / 3.6, **change)  # type: ignore[arg-type]


def passing(throw: Throw) -> Moment:
    """Ball and apple as the ball crosses the vertical under the branch."""
    thrown = shot(throw)
    assert thrown.pass_s is not None
    return moment(throw, thrown.path, thrown.pass_s)


def gap(throw: Throw) -> float:
    found = shot(throw).gap_m
    assert found is not None
    return found


def test_the_pages_throw_hits() -> None:
    assert (PAGE.apart_m, PAGE.up_m, HAND_M, f"{PAGE.speed_m_s * 3.6:.0f}") == (9, 4, 1.5, "54")
    thrown = shot(PAGE)
    assert thrown.hit
    assert thrown.pass_s is not None
    end = moment(PAGE, thrown.path, thrown.end_s)
    assert f"{thrown.pass_s:.2f} {thrown.end_s:.2f} {end.apple_m + HAND_M:.1f}" == "0.66 0.65 3.4"
    # They touch: the middles stand apart by the two radii.
    apart = math.hypot(end.x_m - PAGE.apart_m, end.y_m - end.apple_m)
    assert apart == pytest.approx(BALL_RADIUS_M + APPLE_RADIUS_M, abs=1e-9)


@pytest.mark.parametrize(("kmh", "fallen"), [(36, "4.76"), (54, "2.11"), (108, "0.53")])
def test_both_fall_alike_and_every_speed_hits(kmh: float, fallen: str) -> None:
    throw = at_speed(kmh)
    now = passing(throw)
    assert shot(throw).hit
    assert f"{now.under_m:.2f} {now.fallen_m:.2f}" == f"{fallen} {fallen}"


@pytest.mark.parametrize(("apart", "up"), [(4.0, 1.0), (4.0, 8.0), (20.0, 1.0), (20.0, 8.0), (12.0, 5.0)])
def test_the_slowest_direct_hit_parts_hits_from_misses(apart: float, up: float) -> None:
    here = replace(PAGE, apart_m=apart, up_m=up)
    least = figures(here).least_m_s
    # Just under it ball and apple, being balls, may still touch on the ground: two per cent off is clear of that.
    for speed in (1.001 * least, 1.3 * least, 30.0):
        if speed <= 30:
            assert shot(replace(here, speed_m_s=speed)).hit
    slow = shot(replace(here, speed_m_s=0.98 * least))
    assert (slow.hit, slow.pass_s, slow.gap_m) == (False, None, None)


def test_the_slowest_hit_of_the_page() -> None:
    assert f"{figures(PAGE).least_m_s * 3.6:.1f}" == "33.5"


def test_from_the_falling_apple_the_ball_flies_straight_and_steadily() -> None:
    thrown = shot(PAGE)
    for share in (0.1, 0.5, 0.9):
        now = moment(PAGE, thrown.path, share * thrown.end_s)
        flown = PAGE.speed_m_s * share * thrown.end_s
        line = math.hypot(PAGE.apart_m, PAGE.up_m)
        assert now.x_m - PAGE.apart_m == pytest.approx((flown / line - 1) * PAGE.apart_m)
        assert now.y_m - now.apple_m == pytest.approx((flown / line - 1) * PAGE.up_m)


def test_a_late_apple_is_missed() -> None:
    late = replace(PAGE, late_s=0.2)
    assert not shot(late).hit
    assert f"{gap(late):.2f}" == "-1.09"
    hardly = replace(PAGE, late_s=0.02)
    assert not shot(hardly).hit
    assert f"{100 * gap(hardly):.0f}" == "-13"
    # The formula the page prints, and that it needs an apple that lets go before the ball is there.
    passed = shot(PAGE).pass_s or 0.0
    for tau in (0.02, 0.2, 0.5):
        assert gap(replace(PAGE, late_s=tau)) == pytest.approx(-G * tau * (passed - tau / 2))
    fast = at_speed(108, late_s=0.5)
    assert gap(fast) == pytest.approx(gap(replace(fast, apple="stays")))


def test_an_apple_that_stays() -> None:
    assert f"{gap(STAYS):.2f}" == "-2.11"
    above = figures(PAGE).still_above_m
    assert above is not None
    assert f"{above:.2f}" == "2.76"
    assert shot(replace(STAYS, above_m=above)).hit
    assert gap(replace(STAYS, above_m=above)) == pytest.approx(0, abs=1e-12)
    # Aimed so at the apple that falls, the ball is as far over it as it was aimed.
    assert gap(replace(PAGE, above_m=above)) == pytest.approx(above)
    assert figures(at_speed(28)).still_above_m is None


def test_the_air_lifts_the_ball_over_the_apple() -> None:
    assert not shot(WINDY).hit
    assert f"{100 * gap(WINDY):.0f} {shot(WINDY).pass_s:.2f}" == "13 0.72"
    now = passing(WINDY)
    # The ball has dropped less from its line than the apple from its branch.
    assert now.under_m < now.fallen_m
    assert f"{now.fallen_m:.2f}" == "2.54"
    assert shot(at_speed(108, air="with")).hit


def test_the_chart_of_the_trick() -> None:
    """From 36 to 108 km/h, on its scale from -5 to 1 m: at once nought, in air a little above, late lower, staying lowest."""
    for kmh in range(36, 109, 4):
        once, air = gap(at_speed(kmh)), gap(at_speed(kmh, air="with"))
        late, stays = gap(at_speed(kmh, late_s=0.2)), gap(at_speed(kmh, apple="stays"))
        assert once == pytest.approx(0, abs=1e-9)
        assert -5 < stays < late < once < air < 1


def test_the_step_is_fine_enough() -> None:
    """The ball in air with a hundredth of the step, by Euler's midpoint: the same to a tenth of a millimetre."""
    k = AIR_KG_M3 * BALL_CD * math.pi * BALL_RADIUS_M**2 / (2 * BALL_KG)
    thrown, h = shot(WINDY), STEP_S / 100
    x, y, u, w = thrown.path[0]
    for _ in range(5000):
        speed = math.hypot(u, w)
        um, wm = u - h / 2 * k * speed * u, w - h / 2 * (G + k * speed * w)
        x, y, speed = x + h * um, y + h * wm, math.hypot(um, wm)
        u, w = u - h * k * speed * um, w - h * (G + k * speed * wm)
    now = moment(WINDY, thrown.path, 0.5)
    assert (now.x_m, now.y_m) == (pytest.approx(x, abs=1e-4), pytest.approx(y, abs=1e-4))


def test_where_a_throw_ends() -> None:
    # On the ground before the tree; past the tree; and an apple on the ground stays there.
    short = shot(at_speed(18))
    assert not short.hit
    assert moment(at_speed(18), short.path, short.end_s).y_m == pytest.approx(-HAND_M)
    past = shot(STAYS)
    assert moment(STAYS, past.path, past.end_s).x_m == pytest.approx(PAGE.apart_m + PAST_M)
    assert apple_at(PAGE, 3.0) == -HAND_M
    assert apple_at(replace(PAGE, late_s=0.3), 0.3) == PAGE.up_m
    assert apple_at(STAYS, 3.0) == PAGE.up_m


def test_the_air_brakes_with_the_square_of_the_speed() -> None:
    """The first step's braking of the page's ball and the apple's greatest falling speed, from the numbers the page names."""
    assert (BALL_KG, BALL_RADIUS_M, BALL_CD, APPLE_CD, AIR_KG_M3) == (0.057, 0.033, 0.55, 0.47, 1.21)
    assert (f"{1000 * APPLE_KG:.0f}", f"{200 * APPLE_RADIUS_M:.1f}", f"{2000 * APPLE_RADIUS_M:.2f}") == (
        "118",
        "6.3",
        "63.38",
    )
    area = math.pi * APPLE_RADIUS_M**2
    fastest = math.sqrt(2 * APPLE_KG * G / (AIR_KG_M3 * APPLE_CD * area))
    fallen = apple_at(replace(WINDY, up_m=8.0), 0.0) - apple_at(replace(WINDY, up_m=8.0), 1.0)
    assert fallen == pytest.approx(fastest**2 / G * math.log(math.cosh(G / fastest)))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"apart_m": 3.9}, "apart_m must be 4 to 20"),
        ({"up_m": math.nan}, "up_m must be 1 to 8"),
        ({"speed_m_s": 31.0}, "speed_m_s must be 5 to 30"),
        ({"above_m": -1.1}, "above_m must be -1 to 6"),
        ({"late_s": 0.6}, "late_s must be 0 to 0.5"),
        ({"apple": "flies"}, "falls, stays"),
        ({"air": "windy"}, "without, with"),
    ],
)
def test_it_refuses_what_the_page_does_not_give(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("fallingapple")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["late", "air"]
    said = {"time": "0.657", "meeting": "1.886", "angle": "36.917", "fall": "2.541", "late": "-1.092", "air": "0.133"}
    assert {key: f"{r.measured:.3f}" for key, r in held.items()} == said
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in ("63.38±3.89", "118.43±20.97", "0.47", "0.55", "3.3 cm", "1.21"):
        assert figure in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    said = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]
    words, cases = said["fallingapple"], said["checks"]["cases"]["fallingapple"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, computed = words["model"], words["computed"]
    has(model["numbers"], "4", "9", "54", "0.66", "2.11", "36", "4.76", "108", "0.53")
    has(model["late_numbers"], "0.2", "1.09", "0.02", "13", "2.11", "2.76")
    has(model["air"], "54", "13", "108")
    has(computed["solved"], f"{STEP_S:g}")
    has(computed["least"], "33.5")
    has(computed["chosen"], "57", "3.3", "0.55", "118", "6.3", "0.47", "1.5")
    has(words["symbols"]["g"], "9.81")
    has(words["symbols"]["rho"], "1.21")
    has(cases["fall"]["title"] + cases["fall"]["setting"], "2.54", "0.72")
    has(cases["late"]["step"], f"{(shot(PAGE).pass_s or 0) - 0.1:.3f}")
