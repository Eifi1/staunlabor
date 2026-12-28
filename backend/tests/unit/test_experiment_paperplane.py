"""The paper plane and its nose weight (the page ``paperplane``): the figures its texts state, the plane's flights in the order the
experiment found them, the air's coefficients written out, the balance against the flight's end, and what it refuses."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import paperplane as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import paper_plane as engine
from staunlabor.domain.experiments.paper_plane import Throw, air, balance, figures, flight, mass_ahead

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Throw()
#: Li and others, near their end, on Alsomitra's winged seeds: they "were shown to have centres of mass near the quarter-chord point and glide ratios of 3 to 4
#: (Azuma & Okuno 1987)".
SEED_GLIDE = (3, 4)


def behind_pct(clip_g: float) -> float:
    return 100 * (0.5 - mass_ahead(clip_g))


def clip_for(ahead: float) -> float:
    """The clip that puts the centre of mass there, g."""
    return 1000 * engine.PAPER_KG * 2 * ahead / (1 - 2 * ahead)


def test_the_page_starts_with_a_plane_that_glides() -> None:
    f = figures(PAGE)
    assert f.kind == "glide"
    assert f"{behind_pct(0.5):.0f}" == "27"
    assert (f"{f.wind_deg:.1f}", f"{f.ratio:.1f}", f"{f.steady_m_s:.1f}") == ("7.8", "3.8", "1.8")
    assert (f"{f.time_s:.1f}", f"{f.reach_m:.1f}") == ("4.3", "7.7")


def test_the_three_noses_tumble_glide_and_dive() -> None:
    assert [figures(Throw(clip)).kind for clip in (0.0, 0.5, 1.0)] == ["tumble", "glide", "dive"]
    assert figures(Throw(0.0)).turns == 11


def test_a_light_clip_bucks_or_turns_over_and_a_heavy_one_dives() -> None:
    kinds = [figures(Throw(clip / 100)).kind for clip in range(0, 125, 5)]
    assert kinds == ["tumble"] * 4 + ["over"] * 3 + ["stall"] + ["glide"] * 8 + ["dive"] * 9


def test_the_modes_come_in_the_experiment_s_order() -> None:
    """Li and others, figure 1: 0 tumbles, 0.14 flies unsteadily, 0.24 glides, 0.31 dives."""
    assert [f"{100 * (0.5 - ahead):.0f}" for ahead in (0.14, 0.24, 0.31)] == ["36", "26", "19"]
    assert [figures(Throw(clip_for(ahead))).kind for ahead in (0.0, 0.14, 0.24, 0.31)] == [
        "tumble",
        "over",
        "glide",
        "dive",
    ]


def test_where_the_experiment_bounds_the_model_goes_on_its_back_or_tumbles() -> None:
    """Li and others, figure 1c: at 0.14 "unsteady motions such as bounding". The page says that its model does not do that."""
    kinds = {
        figures(Throw(clip_for(0.14), speed / 2, launch)).kind
        for speed in range(2, 11)
        for launch in (-20.0, 0.0, 20.0)
    }
    assert kinds == {"over", "tumble"}


def test_from_0_88_g_on_the_lift_never_catches_up() -> None:
    assert balance(0.87).wind_deg > 0
    assert (balance(0.88).wind_deg, balance(0.88).ratio) == (0.0, 0.0)


def test_without_a_clip_the_balance_is_a_flat_fall() -> None:
    assert balance(0.0).wind_deg == pytest.approx(90, abs=1e-3)
    assert balance(0.0).ratio == pytest.approx(0, abs=1e-6)


def test_the_best_clip_is_0_46_g() -> None:
    best = max(range(1, 88), key=lambda clip: balance(clip / 100).ratio)
    assert best == 46
    assert f"{balance(0.46).ratio:.1f}" == "3.8"


def test_thrown_hard_the_glider_loops_once() -> None:
    f = figures(Throw(0.5, 5.0))
    assert (f.kind, f.turns) == ("tumble", 1)
    # After the loop it glides: farther forward than thrown gently.
    assert f.reach_m > figures(PAGE).reach_m


def test_thrown_a_little_harder_it_waves_and_at_3_m_s_it_flies_back_upside_down() -> None:
    assert [figures(Throw(0.5, speed)).kind for speed in (2.2, 2.4, 2.6)] == ["glide"] * 3
    back = figures(Throw(0.5, 3.0))
    assert (back.kind, f"{back.reach_m:.1f}") == ("over", "-5.6")
    # On its back it glides as fast and at as steep an angle as the right way up.
    end, steady = flight(Throw(0.5, 3.0))[-1], balance(0.5)
    assert math.cos(math.radians(end.pitch_deg)) < -0.95
    assert abs(end.wind_deg) == pytest.approx(steady.wind_deg, rel=0.03)
    assert end.speed_m_s == pytest.approx(steady.speed_m_s, rel=0.03)


def test_a_wave_takes_0_7_s_and_the_formula_says_0_8() -> None:
    way = flight(Throw(0.5, 2.5))
    peaks = [b.t for a, b, c in zip(way, way[1:], way[2:], strict=False) if a.speed_m_s < b.speed_m_s >= c.speed_m_s]
    gaps = [later - sooner for sooner, later in itertools.pairwise(peaks)]
    assert len(gaps) >= 3
    assert {f"{gap:.1f}" for gap in gaps[1:]} == {"0.7"}
    assert f"{engine.wave_s(balance(0.5).speed_m_s):.1f}" == "0.8"


def test_the_flight_ends_in_the_balance() -> None:
    """The time loop and the closed balance are two ways to the same glide."""
    for clip in (0.45, 0.5, 0.55):
        end, steady = (
            flight(Throw(clip, balance(clip).speed_m_s, -engine.slope_deg(balance(clip).ratio)))[-1],
            balance(clip),
        )
        assert end.wind_deg == pytest.approx(steady.wind_deg, rel=0.03)
        assert end.speed_m_s == pytest.approx(steady.speed_m_s, rel=0.02)


def test_the_balance_carries_the_weight() -> None:
    for clip in (0.2, 0.5, 0.8, 1.2):
        steady = balance(clip)
        lift, drag, ahead = air(math.radians(steady.wind_deg))
        push = 0.5 * 1.2 * 0.0508 * 0.1524 * steady.speed_m_s**2
        assert math.hypot(push * lift, push * drag) == pytest.approx((0.59 + clip) * 1e-3 * 9.81)
        if steady.wind_deg > 0:
            assert ahead == pytest.approx(mass_ahead(clip), abs=1e-9)


def test_the_air_is_the_paper_s_formulas() -> None:
    a = math.radians(9)
    f = (1 - math.tanh((9 - 14) / 6)) / 2
    lift = f * 5.2 * math.sin(a) + (1 - f) * 0.95 * math.sin(2 * a)
    drag = f * (0.1 + 5 * math.sin(a) ** 2) + (1 - f) * 1.9 * math.sin(a) ** 2
    ahead = f * (0.3 - 3.5 * a * a) + (1 - f) * 0.2 * (1 - 9 / 90)
    assert air(a) == pytest.approx((lift, drag, ahead))


def test_a_flat_plate_is_the_same_from_every_side() -> None:
    lift, drag, ahead = air(0.3)
    assert air(-0.3) == pytest.approx((-lift, drag, ahead))
    assert air(math.pi - 0.3) == pytest.approx((-lift, drag, -ahead))
    assert air(0.3 - math.pi) == pytest.approx((lift, drag, -ahead))


def test_the_lift_slips_back_as_the_angle_grows_until_the_flow_tears_off() -> None:
    places = [air(math.radians(deg))[2] for deg in range(0, 17)]
    assert places == sorted(places, reverse=True)
    # About a quarter behind the front edge, over the gliders' angles.
    assert all(20 < 100 * (0.5 - air(math.radians(balance(clip / 100).wind_deg))[2]) < 31 for clip in range(40, 88))


def test_half_the_step_changes_no_figure(monkeypatch: pytest.MonkeyPatch) -> None:
    usual = figures(PAGE)
    monkeypatch.setattr(engine, "STEP_S", 0.001)
    finer = figures(PAGE)
    assert finer.reach_m == pytest.approx(usual.reach_m, abs=2e-3)
    assert finer.time_s == pytest.approx(usual.time_s, abs=1e-3)


def test_every_throw_lands_and_the_last_moment_lies_on_the_ground() -> None:
    for clip in (0.0, 0.3, 0.46, 1.2):
        for speed in (1.0, 5.0):
            for launch in (-20.0, 20.0):
                way = flight(Throw(clip, speed, launch))
                assert way[-1].y == pytest.approx(0, abs=1e-9)
                assert way[-1].t < engine.MOST_S
                assert max(m.y for m in way) < 3


def test_the_dive_s_final_speed_is_not_reached_from_the_hand() -> None:
    assert flight(Throw(1.0))[-1].speed_m_s < 0.9 * balance(1.0).speed_m_s


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"clip_g": -0.1}, "0 to 1.5"),
        ({"clip_g": math.nan}, "0 to 1.5"),
        ({"speed_m_s": 0.9}, "1 to 5"),
        ({"speed_m_s": 5.1}, "1 to 5"),
        ({"launch_deg": 31.0}, "-30 to 30"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("bad", [0.0, -1.0, math.nan])
def test_the_checks_formulas_refuse_what_has_no_answer(bad: float) -> None:
    with pytest.raises(ValueError, match="above 0"):
        engine.slope_deg(bad)
    with pytest.raises(ValueError, match="above 0"):
        engine.wave_s(bad)


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("paperplane")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["quarter", "dive"]
    said = {"best": "3.77", "edge": "0.30", "quarter": "0.25", "dive": "5.82", "slope": "10.89", "wave": "1.68"}
    assert {key: f"{r.measured:.2f}" for key, r in held.items()} == said
    assert (f"{held['edge'].measured:.3f}", f"{held['dive'].expected:.2f}") == ("0.299", "5.79")
    assert f"{mass_ahead(0.88):.2f}" == "0.30"


def test_the_sources_have_the_numbers_the_page_tells() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for said in (
        "0.24",
        "0.31",
        "between 3 and 4",
        "0.59 g",
        "5.1 cm",
        "15 cm",
        "9.3 deg",
        "(5.2)",
        "-11 deg",
        "3.7 m/s",
        "1.7 sec",
        "= 0.1 is taken from the experiments of Andersen",
    ):
        assert said in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"exhibits/paperplane/{code}.json").read_text(encoding="utf8"))["experiments"][
        "paperplane"
    ]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *said: str) -> None:
        for figure in said:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    has(words["model"]["numbers"], "0.5", "27", "7.8", "3.8", "1.8", "4.3", "7.7", "0.88")
    has(words["model"]["modes"], "36", "26", "19", "90")
    has(words["model"]["wave"], "0.8", "0.7")
    has(words["model"]["waves"], "3", "0.5", "5.6", "5")
    has(words["computed"]["fitted"], "0.1", "14")
    has(words["sweet"]["folded"], *map(str, SEED_GLIDE))
    has(words["computed"]["kinds"], "150", "1.3", "14")
    assert (engine.OVER_DEG, engine.DIVE_S, engine.STALL_DEG, engine.STEP_S) == (150, 1.3, 14, 0.002)
