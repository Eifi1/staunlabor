"""The thrown baton (the page ``baton``): the figures its texts state, the point that flies like a ball and the others that circle it, when
it is the middle and what does not move it, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import baton as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments.thrown_baton import (
    G0,
    Throw,
    balance_m,
    extra_m_s2,
    figures,
    flight_s,
    inertia_kg_m2,
    mass_kg,
    point_at,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/baton"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Throw()


def _ball(throw: Throw, t: float) -> tuple[float, float]:
    """A ball thrown from the balance point with its speed."""
    return throw.along_m_s * t, throw.up_m_s * t - G0 * t**2 / 2


def test_the_pages_stick_and_throw() -> None:
    assert (PAGE.ball_kg, PAGE.rod_kg, PAGE.tip_kg, PAGE.length_m) == (0.12, 0.1, 0.03, 0.7)
    shown = figures(PAGE)
    assert f"{100 * shown.balance_m:.1f} {100 * PAGE.length_m / 2:.1f} {100 * shown.off_m:.1f}" == "22.4 35.0 12.6"
    assert f"{shown.peak_m:.2f} {shown.flight_s:.2f} {shown.turns:.2f}" == "1.27 1.02 2.04"
    assert f"{shown.extra_m_s2:.1f} {extra_m_s2(PAGE, 0.7):.1f}" == "19.9 75.2"
    assert extra_m_s2(PAGE, 0.7) / G0 > 7
    assert f"{shown.momentum_kg_m2_s:.3f}" == "0.232"
    assert mass_kg(PAGE) == pytest.approx(0.25)
    assert f"{G0:.2f}" == "9.81"


@pytest.mark.parametrize(
    "throw", [PAGE, Throw(1.0, 0.3, 0.01, 0.3, 8.0, 4.0, 4.0), Throw(0.3, 0.0, 0.3, 0.1, 1.0, 0.0, 0.7, 0.1)]
)
def test_only_the_balance_point_stays_with_the_ball(throw: Throw) -> None:
    for k in range(21):
        t = flight_s(throw) * k / 20
        x, y = _ball(throw, t)
        assert point_at(throw, balance_m(throw), t) == pytest.approx((x, y))
        for s in (0.0, throw.length_m / 3, throw.length_m):
            px, py = point_at(throw, s, t)
            assert math.hypot(px - x, py - y) == pytest.approx(abs(s - balance_m(throw)))


def test_a_point_needs_the_pull_the_page_names_besides_gravity() -> None:
    """From the places alone: the second difference in time, less gravity."""
    h, t = 1e-4, 0.3
    for s in (0.0, 0.35, 0.7):
        before, now, after = (point_at(PAGE, s, t + dt) for dt in (-h, 0.0, h))
        ax, ay = ((a - 2 * n + b) / h**2 for a, n, b in zip(after, now, before, strict=True))
        assert math.hypot(ax, ay + G0) == pytest.approx(extra_m_s2(PAGE, s), rel=1e-4)
    assert extra_m_s2(PAGE, balance_m(PAGE)) == 0


def test_the_middle_only_with_equal_ends_and_the_throw_does_not_move_it() -> None:
    even = replace(PAGE, ball_kg=0.075, tip_kg=0.075)
    assert mass_kg(even) == pytest.approx(mass_kg(PAGE))
    assert balance_m(even) == pytest.approx(0.35)
    assert balance_m(replace(PAGE, ball_kg=0.3)) < balance_m(PAGE) < balance_m(replace(PAGE, ball_kg=0.05))
    for change in ({"up_m_s": 8.0}, {"along_m_s": 4.0}, {"turns_s": 4.0}):
        assert balance_m(replace(PAGE, **change)) == balance_m(PAGE)


def test_without_turning_every_point_flies_the_same_arc() -> None:
    still = replace(PAGE, turns_s=0.0)
    for t in (0.2, 0.7, 1.0):
        x, y = _ball(still, t)
        for s in (0.0, 0.35, 0.7):
            assert point_at(still, s, t) == pytest.approx((x + s - balance_m(still), y))
    assert figures(still).extra_m_s2 == figures(still).momentum_kg_m2_s == 0


def test_the_top_and_the_time_depend_on_the_upward_speed_alone() -> None:
    other = figures(replace(PAGE, ball_kg=0.3, turns_s=0.5, along_m_s=3.0))
    assert (other.peak_m, other.flight_s) == pytest.approx((figures(PAGE).peak_m, figures(PAGE).flight_s))
    assert point_at(PAGE, balance_m(PAGE), flight_s(PAGE))[1] == pytest.approx(0, abs=1e-12)


def test_the_moment_of_inertia_is_the_sum_over_thin_slices() -> None:
    n, a = 20_000, balance_m(PAGE)
    slices = sum((PAGE.length_m * (k + 0.5) / n - a) ** 2 for k in range(n)) * PAGE.rod_kg / n
    ends = PAGE.ball_kg * a**2 + PAGE.tip_kg * (PAGE.length_m - a) ** 2
    assert inertia_kg_m2(PAGE) == pytest.approx(slices + ends, rel=1e-7)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"length_m": 0.2}, "length_m must be 0.3 to 1"),
        ({"rod_kg": -0.1}, "rod_kg must be 0 to 0.3"),
        ({"ball_kg": 0.31}, "ball_kg must be 0 to 0.3"),
        ({"tip_kg": math.nan}, "tip_kg must be 0 to 0.3"),
        ({"up_m_s": 0.9}, "up_m_s must be 1 to 8"),
        ({"along_m_s": 4.1}, "along_m_s must be 0 to 4"),
        ({"turns_s": math.inf}, "turns_s must be 0 to 4"),
        ({"mark_m": 0.71}, "on the stick"),
        ({"mark_m": math.nan}, "on the stick"),
        ({"rod_kg": 0.004, "ball_kg": 0.0, "tip_kg": 0.005}, "at least 0.01 kg"),
    ],
)
def test_it_refuses_what_no_slider_gives(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("baton")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["mean"]
    said = {
        "peak": "1.2746",
        "balance": "0.2000",
        "bare": "0.0090",
        "pair": "0.0240",
        "circle": "75.1669",
        "mean": "1.2155",
    }
    assert {key: f"{r.measured:.4f}" for key, r in held.items()} == said
    # The tip of the page's stick, as the case's words have it.
    assert f"{100 * (0.7 - balance_m(PAGE)):.1f}" == "47.6"
    assert f"{held['mean'].measured:.3f}" == "1.215"
    # The three parts really stand at different heights then.
    heights = [point_at(PAGE, s, 0.4)[1] for s in (0.0, 0.35, 0.7)]
    assert len({f"{h:.2f}" for h in heights}) == 3


def test_the_bat_flies_like_a_ball_in_kagans_words() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    assert "exactly the same as the motion of a ball thrown with the same initial speed and direction" in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["baton"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    has(words["model"]["numbers"], "120", "100", "30", "22.4", "12.6", "1.27", "1.02", "2.04")
    has(words["model"]["extra"], "19.9", "75.2")
    has(words["computed"]["spin"], "0.232")
    has(words["sweet"]["answer"], "22.4", "35.0")
    has(words["symbols"]["g"], "9.81")
