"""The ski jump (the page ``skijump``): the figures its texts state, the hill against its certificate, the flight's equations, what the air and
the ground do to the landing, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import skijump as checks
from staunlabor.domain.experiments.ski_jump_landing import (
    DRAG,
    FLYERS,
    GROUND_DEG,
    K_DEG,
    K_M,
    L_DEG,
    LIFT,
    LOWEST_M,
    P_DEG,
    PUSH_M_S,
    RADIUS_M,
    SPEED_M_S,
    STEP_S,
    TABLE_M,
    Flyer,
    Jump,
    JumpFigures,
    figures,
    ground,
    hill,
    length_m,
    track,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Jump()
SPEEDS = [20 + 0.2 * k for k in range(43)]
#: From the sources, not of the model: the rules' heights at K and L, m; the study's take-off, m/s, landing speed, m/s, and height, m;
#: what legs can take up by N. Petrone and others, who cite Minetti, m.
RULE_K, RULE_L = 0.90, 1.60
STUDY_START, STUDY_LANDING, STUDY_HEIGHT = 24.91, 29.25, 0.91
LEGS_M = 1.5


def reaching(length: float, flyer: Flyer) -> tuple[float, JumpFigures]:
    """The take-off that comes down at ``length``, and its landing."""
    low, high = SPEED_M_S
    for _ in range(45):
        middle = (low + high) / 2
        if figures(Jump(middle, flyer)).length_m < length:
            low = middle
        else:
            high = middle
    return high, figures(Jump(high, flyer))


def test_the_pages_jump() -> None:
    shown = figures(PAGE)
    assert f"{PAGE.speed_m_s * 3.6:.1f} {shown.length_m:.0f} {shown.flight_s:.1f}" == "97.2 123 4.3"
    assert f"{shown.speed_m_s:.1f} {shown.speed_m_s * 3.6:.0f}" == "31.4 113"
    assert f"{shown.path_deg:.1f} {shown.slope_deg:.1f}" == "41.5 33.9"
    assert f"{shown.into_m_s:.1f} {shown.along_m_s:.1f} {shown.height_m:.2f}" == "4.1 31.1 0.87"
    assert (f"{shown.highest_m:.1f}", shown.zone) == ("3.4", "area")
    # Some 60 m lower than the table.
    assert track(PAGE)[-1].z_m == pytest.approx(-60, abs=0.5)


def test_the_same_landing_on_other_ground() -> None:
    level = figures(replace(PAGE, surface="own"))
    assert f"{level.into_m_s:.1f} {level.height_m:.1f}" == "20.8 22.0"
    steep = figures(replace(PAGE, surface="own", ground_deg=30.0))
    assert f"{steep.into_m_s:.1f} {steep.height_m:.2f}" == "6.2 1.98"
    own = figures(PAGE)
    for other in (level, steep):
        assert (other.length_m, other.speed_m_s, other.zone) == (own.length_m, own.speed_m_s, own.zone)
        assert other.into_m_s**2 + other.along_m_s**2 == pytest.approx(own.speed_m_s**2)
    # A set slope counts only where the ground is the reader's own.
    assert figures(replace(PAGE, ground_deg=12.0)) == own


def test_the_air_makes_the_distance_the_slope_the_soft_landing() -> None:
    bare = figures(replace(PAGE, flyer="none"))
    assert f"{bare.length_m:.0f} {bare.height_m:.2f}" == "44 0.80"
    # The slope is about as close to the path there as in the page's jump.
    assert bare.path_deg - bare.slope_deg == pytest.approx(7, abs=0.1)


def test_the_rules_heights_at_k_and_l() -> None:
    to_k, to_l = length_m(*K_M), length_m(*hill().l_m)
    second = [reaching(length, "second")[1].height_m for length in (to_k, to_l)]
    first = [reaching(length, "first")[1].height_m for length in (to_k, to_l)]
    assert [f"{h:.2f}" for h in second] == ["0.90", "1.60"] == [f"{h:.2f}" for h in (RULE_K, RULE_L)]
    assert [f"{h:.2f}" for h in first] == ["0.70", "1.29"]


def test_the_study_of_2025() -> None:
    start, landing = reaching(130.0, "first")
    assert f"{start:.1f} {landing.height_m:.2f}" == "27.3 0.95"
    assert f"{STUDY_START:.1f}" == "24.9"
    assert f"{100 * (1 - STUDY_LANDING / landing.speed_m_s):.0f}" == "6"
    assert f"{reaching(130.0, 'second')[1].height_m:.2f}" == "1.20"
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in (str(STUDY_LANDING), str(STUDY_HEIGHT), "0.90 m", "4.2 m/s", "1.60 m", "5.6 m/s", "0.68*v0 + 12.44"):
        assert figure in quotes


def test_the_softest_landing_is_near_the_steepest_slope() -> None:
    landings = [figures(Jump(speed)) for speed in SPEEDS]
    softest = min(landings, key=lambda f: f.height_m)
    at_p = length_m(*hill().p_m)
    assert f"{at_p:.0f} {softest.height_m:.2f}" == "104 0.18"
    assert softest.length_m == pytest.approx(at_p, abs=6)
    # From P on every farther jump lands harder, up to the slider's end at 102 km/h.
    past = [f.height_m for f in landings if f.length_m > at_p]
    assert past == sorted(past)
    fastest = figures(Jump(102 / 3.6))
    assert (f"{fastest.length_m:.0f} {fastest.height_m:.1f}", fastest.zone) == ("145 3.1", "beyond")
    # The slope flattens, the path hardly.
    assert ground(K_M[0])[1] - fastest.slope_deg > 6
    assert abs(fastest.path_deg - figures(PAGE).path_deg) < 0.2


def test_the_hill_is_the_certificates() -> None:
    shape = hill()
    assert f"{length_m(*K_M):.0f}" == "124"
    # The certificate has P at 104.50 m, L at 138.00 m, and 19.50 and 14.00 m along the slope between the three.
    assert length_m(*shape.p_m) == pytest.approx(104.5, abs=0.2)
    assert length_m(*shape.l_m) == pytest.approx(138.0, abs=0.7)
    assert RADIUS_M * math.radians(P_DEG - K_DEG) == pytest.approx(19.5, abs=0.05)
    assert RADIUS_M * math.radians(K_DEG - L_DEG) == pytest.approx(14.0, abs=0.6)
    assert ground(0.0) == (-TABLE_M, pytest.approx(P_DEG / 6))
    assert ground(K_M[0]) == (pytest.approx(K_M[1]), pytest.approx(K_DEG))
    assert ground(shape.end_m) == (pytest.approx(LOWEST_M), pytest.approx(0, abs=1e-6))
    assert ground(shape.end_m + 50) == (pytest.approx(LOWEST_M), 0)
    # The last circle's radius lies between the two the certificate gives for the parabola there, 98 and 125.5 m.
    assert 98 < shape.run_out_m < 125.5


def test_the_hill_has_no_step_and_no_corner() -> None:
    shape, h = hill(), 1e-6
    for x in (shape.p_m[0], shape.l_m[0]):
        (before, slope), (after, turned) = ground(x - h), ground(x + h)
        assert before == pytest.approx(after, abs=1e-5)
        assert slope == pytest.approx(turned, abs=1e-4)
    for x in (10.0, 60.0, 100.0, 130.0):
        fall = (ground(x - h)[0] - ground(x + h)[0]) / (2 * h)
        assert math.degrees(math.atan(fall)) == pytest.approx(ground(x)[1], abs=1e-5)
    # P is the steepest place.
    assert max(ground(0.5 * k)[1] for k in range(380)) <= P_DEG


def test_the_flight_starts_with_the_push_and_ends_on_the_hill() -> None:
    way = track(PAGE)
    first, second, last = way[0], way[1], way[-1]
    assert (first.t_s, first.x_m, first.z_m, first.over_m) == (0, 0, 0, TABLE_M)
    assert first.speed_m_s == pytest.approx(math.hypot(27.0, PUSH_M_S))
    assert first.path_deg == pytest.approx(11.5 - math.degrees(math.atan(PUSH_M_S / 27.0)))
    assert (second.t_s, STEP_S, PUSH_M_S) == (0.02, 0.02, 2.2)
    assert last.over_m == pytest.approx(0, abs=1e-9)
    assert all(moment.over_m > 0 for moment in way[:-1])


@pytest.mark.parametrize("flyer", ["first", "second", "third"])
def test_the_air_table_drives_the_flight(flyer: Flyer) -> None:
    """Gasser's equations from the track's own differences, where the table has a line of its own: at 20° and 40°."""
    way = track(Jump(27.5, flyer))
    for deg in (20, 40):
        k = min(range(1, len(way) - 2), key=lambda i: abs(way[i].path_deg - deg))
        before, now, after = way[k - 1], way[k], way[k + 1]
        path, v = math.radians(now.path_deg), now.speed_m_s
        faster = (after.speed_m_s - before.speed_m_s) / (2 * STEP_S)
        steeper = math.radians(after.path_deg - before.path_deg) / (2 * STEP_S)
        assert (9.81 * math.sin(path) - faster) / v**2 == pytest.approx(DRAG[flyer][deg // 2] * 1e-5, rel=0.02)
        assert (9.81 * math.cos(path) - v * steeper) / v**2 == pytest.approx(LIFT[flyer][deg // 2] * 1e-5, rel=0.02)
    assert len(DRAG[flyer]) == len(LIFT[flyer]) == 23


def test_every_ground_on_offer_lies_flatter_than_the_path() -> None:
    lowest = min(track(Jump(speed, flyer))[-1].path_deg for speed in SPEEDS for flyer in FLYERS)
    assert lowest > GROUND_DEG[1] + 1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": 19.9}, "speed_m_s must be 20 to 28.4"),
        ({"speed_m_s": math.nan}, "speed_m_s must be 20 to 28.4"),
        ({"ground_deg": 30.1}, "ground_deg must be 0 to 30"),
        ({"ground_deg": -1.0}, "ground_deg must be 0 to 30"),
        ({"flyer": "fourth"}, "first, second, third, none"),
        ({"surface": "ice"}, "hill, own"),
    ],
)
def test_it_refuses_what_the_page_does_not_give(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("skijump")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["bare", "steps"]
    assert {key: f"{r.measured:.2f}" for key, r in held.items()} == {
        "at_k": "4.18",
        "at_l": "1.59",
        "landing_speed": "30.83",
        "study": "0.95",
        "bare": "32.41",
        "steps": "123.06",
    }
    assert f"{figures(Jump(97.3 / 3.6, 'first')).into_m_s:.1f}" == "3.7"
    for speed, flyer, length in ((97.3, "second", 124), (100.0, "second", 137), (98.3, "first", 130)):
        assert figures(Jump(speed / 3.6, flyer)).length_m == pytest.approx(length, abs=0.5)  # type: ignore[arg-type]


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    own = json.loads((LOCALES / f"exhibits/skijump/{code}.json").read_text(encoding="utf8"))["experiments"]
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["exhibits"]["skijump"]
    words, cases = own["skijump"], own["checks"]["cases"]["skijump"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, computed, sweet = words["model"], words["computed"], words["sweet"]
    has(card["summary"], "113", "0.87", "22")
    has(words["at"]["hill"], "100", "60")
    has(model["numbers"], "41.5", "33.9", "31.4", "4.1", "31.1", "0.87", "20.8", "22.0")
    has(model["air"], "44", "0.80")
    has(model["rules"], f"{RULE_K:.2f}", f"{RULE_L:.2f}", "0.70", "1.29")
    has(model["source"], "2006", "2025", "130", "24.9", "27.3", str(STUDY_HEIGHT), "0.95")
    has(computed["steps"], "0.02", "2.2")
    has(computed["hill"], "37.27", "320", "3")
    has(sweet["curve"], "104", "0.18", "145", "3.1")
    has(sweet["legs"], str(LEGS_M), f"{RULE_L:.2f}")
    has(words["play"]["caption"], "124", "138")
    has(cases["study"]["why"], "6", "10", "1.20")
    has(cases["at_l"]["why"], "1.29")
    has(cases["at_k"]["why"], "3.7")
