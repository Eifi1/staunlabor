"""The wedge that holds the lift (the page ``liftsafety``): the figures its texts state, the closed forms against a stepped fall, the ways it
fails, and California's table."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import liftsafety as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import safety_brake as e

PAGE = e.Setup()
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/liftsafety"

#: The energy case's two parts of the way and their sum, cm.
ENERGY_CM = ["14.35", "22.28", "36.63"]


def cm(metres: float) -> str:
    return f"{100 * metres:.1f}"


def test_the_page_s_fall() -> None:
    shown = e.figures(PAGE)
    assert (cm(shown.drop_m), cm(shown.touch_m), cm(shown.total_m), cm(shown.slide_m)) == (
        "10.3",
        "12.7",
        "36.6",
        "23.9",
    )
    assert (cm(shown.least_m), cm(shown.most_m)) == ("10.3", "55.0")
    assert shown.stops and shown.grips and shown.least_m < shown.slide_m < shown.most_m
    assert f"{shown.end_s:.2f}" == "0.45"
    assert f"{shown.weight_kn:.1f}" == "17.7" and shown.brake_kn == pytest.approx(28) and shown.press_kn == 35
    assert f"{shown.felt:.1f}" == "1.6"
    assert f"{e.figures(replace(PAGE, load_kg=0)).felt:.1f}" == "2.9"
    assert f"{shown.grip_deg:.1f}" == "11.3"
    # The energy case's words: until the spring is loaded, and the rest.
    assert [f"{100 * m:.2f}" for m in (shown.full_m, shown.total_m - shown.full_m, shown.total_m)] == ENERGY_CM


def test_a_steep_wedge_an_oily_rail_and_a_weak_spring_let_it_fall() -> None:
    steep = e.figures(replace(PAGE, angle_deg=15))
    assert f"{steep.press_kn:.1f}" == "3.7" and 0.095 < steep.press_kn / PAGE.spring_kn < 0.11
    oily = e.figures(replace(PAGE, mu=0.1))
    assert f"{oily.grip_deg:.1f}" == "5.7" and not oily.grips
    weak = e.figures(replace(PAGE, spring_kn=20))
    assert weak.grips and weak.press_kn == 20
    assert [f"{f.end_m_s:.2f}" for f in (steep, oily, weak)] == ["7.03", "6.70", "2.81"]
    assert not any(f.stops for f in (steep, oily, weak))
    assert all(f.total_m == e.SHAFT_M == 3 for f in (steep, oily, weak))


def test_just_past_the_limit_the_governor_s_rope_still_holds_the_wedge() -> None:
    shown = e.figures(replace(PAGE, angle_deg=11.4))
    assert not shown.grips and shown.stops and shown.press_kn == 35
    assert (cm(shown.total_m), f"{shown.end_s:.2f}") == ("33.2", "0.43")


def test_a_slimmer_wedge_touches_later() -> None:
    ways = [e.figures(replace(PAGE, angle_deg=angle)) for angle in (3, 7)]
    assert [cm(f.touch_m - f.drop_m) for f in ways] == ["5.7", "2.4"]


def test_the_shortest_way_is_a_stop_at_one_g() -> None:
    assert 1.42**2 / (2 * e.least_m(1.42)) == pytest.approx(e.G, rel=1e-3)


@pytest.mark.parametrize(
    ("feet_a_minute", "least_in", "most_in"),
    [(175, 1, 15), (210, 2, 16), (280, 4, 22), (337, 6, 27), (452, 10, 40), (568, 17, 58), (625, 20, 68)],
)
def test_california_s_table_is_its_formulas_to_the_inch(feet_a_minute: int, least_in: int, most_in: int) -> None:
    speed = feet_a_minute * e.FOOT_M / 60
    assert abs(e.least_m(speed) / 0.0254 - least_in) < 1
    assert abs(e.most_m(speed) / 0.0254 - most_in) < 1


def test_the_governor_s_speed_is_the_latest_for_200_feet_a_minute() -> None:
    assert f"{280 * e.FOOT_M / 60:.2f}" == "1.42"
    assert round(200 * e.FOOT_M / 60, 1) == 1.0
    assert PAGE.trip_m_s > 1.15 * 200 * e.FOOT_M / 60


CORNERS = [
    e.Setup(*c) for c in itertools.product((0.9, 3.2), (3.0, 7.0, 20.0), (0.05, 0.2, 0.4), (10.0, 80.0), (0.0, 800.0))
]


def test_the_closed_forms_are_the_stepped_fall_everywhere() -> None:
    step = 1e-4
    for s in CORNERS:
        shown = e.figures(s)
        reach = e.SQUEEZE_M / math.tan(math.radians(s.angle_deg))
        mass = e.CAR_KG + s.load_kg

        def pull(
            x: float, touch: float = shown.touch_m, brake: float = shown.brake_kn, r: float = reach, m: float = mass
        ) -> float:
            return e.G - 1000 * brake * min(1.0, max(0.0, x - touch) / r) / m

        x = v = t = 0.0
        while x < e.SHAFT_M and v >= 0:
            half = v + pull(x) * step / 2
            x += half * step
            v = half + pull(x) * step / 2
            t += step
        assert min(x, e.SHAFT_M) == pytest.approx(shown.total_m, abs=1e-3), s
        assert t == pytest.approx(shown.end_s, abs=2e-3), s


def test_the_moments_join_without_a_jump() -> None:
    for s in [PAGE, *CORNERS]:
        shown = e.figures(s)
        run = [e.moment(s, shown.end_s * i / 400) for i in range(401)]
        most = max(m.speed_m_s for m in run) * shown.end_s / 400
        assert all(-1e-9 <= b.depth_m - a.depth_m <= 1.01 * most for a, b in itertools.pairwise(run)), s
        assert all(0 <= m.closed <= 1 and -1e-9 <= m.squeezed <= 1 + 1e-9 and m.felt >= -1e-9 for m in run), s
        end = e.moment(s, shown.end_s)
        assert end.depth_m == shown.total_m and end.speed_m_s == shown.end_m_s
    assert e.moment(PAGE, 0.1).felt == 0 and e.moment(PAGE, 9).felt == 1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"trip_m_s": 0.8}, "trip_m_s must be 0.9 to 3.2"),
        ({"angle_deg": 21}, "angle_deg must be 3 to 20"),
        ({"mu": math.nan}, "mu must be 0.05 to 0.4"),
        ({"spring_kn": 9}, "spring_kn must be 10 to 80"),
        ({"load_kg": 801}, "load_kg must be 0 to 800"),
    ],
)
def test_it_refuses_what_no_slider_gives(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_time_before_the_ropes_break() -> None:
    for t in (-1.0, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            e.moment(PAGE, t)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("liftsafety")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["steep", "energy"]
    said = {
        "drop": "0.1028",
        "bind": "11.3099",
        "steep": "3.6792",
        "longest": "1.7233",
        "shortest": "0.5136",
        "energy": "0.3663",
    }
    assert {key: f"{r.measured:.4f}" for key, r in held.items()} == said
    assert f"{held['longest'].expected:.3f}" == "1.727" and f"{held['shortest'].expected:.3f}" == "0.508"
    assert round(3.175 * 60 / e.FOOT_M) == 625
    assert any("self-locking" in s.quote for s in checks.CASES[1].sources)


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    every = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]
    words = every["liftsafety"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, sweet, chosen = words["model"], words["sweet"], words["computed"]["chosen"]
    has(model["numbers"], "12.7", "36.6", "0.45", "17.7", "28", "1.6", "2.9")
    has(model["rule"], "23.9", "10.3", "55.0")
    has(model["drop"], "1.42", "10.3")
    has(model["bind"], "0.2", "11.3")
    has(model["steep"], "15", f"{e.PULL_N:.0f}", "3.7")
    has(sweet["answer"], "10.3", "36.6")
    has(sweet["limit"], "5.7", "2.4", "0.1")
    has(
        chosen,
        f"{1000 * e.GAP_M:.0f}",
        f"{1000 * e.SQUEEZE_M:.0f}",
        "250",
        f"{e.CAR_KG:.0f}",
        "800",
        f"{e.SHAFT_M:.0f}",
    )
    has(words["symbols"]["g"], "9.81")
    has(every["checks"]["cases"]["liftsafety"]["energy"]["step"], *ENERGY_CM)
