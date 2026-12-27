"""One ball in, a much faster one out (``gaussgun``): the energies of one shot worked by hand, the second ball that does nothing, the
row of steel alone, ten cannons in a row, the film held to a finer sum, the refusals, and every figure the page's words state.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gauss_rifle as engine
from staunlabor.domain.experiments import gaussgun_figures

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/gaussgun"
PAGE = engine.Setup()


def _every_row() -> list[tuple[int, int]]:
    return [(n, m) for n in range(engine.MOST_BALLS) for m in range(1, engine.MOST_BALLS + 1 - n)]


def test_the_page_s_shot_sends_the_last_ball_off_16_times_as_fast():
    assert (PAGE.front, PAGE.behind, PAGE.push_m_s, PAGE.middle) == (0, 3, 0.1, "magnet")
    f = gaussgun_figures(PAGE)
    assert f"{f.impact_m_s:.2f}" == "2.27" and f"{f.pull_n:.1f}" == "22.7"
    assert [f"{e:.1f}" for e in (f.pulled_mj, f.lost_mj, f.leave_mj, f.out_mj)] == ["72.0", "35.1", "1.4", "35.7"]
    assert f"{100 * f.share:.0f}" == "51" and f"{f.passed_mj:.1f}" == "37.1"
    assert f.fires and f"{f.exit_m_s:.2f}" == "1.60" and f"{f.times:.0f}" == "16"
    # Nothing is lost sight of: what comes in is what is lost, what breaking away costs and what flies off.
    assert f.push_mj + f.pulled_mj == pytest.approx(f.lost_mj + f.leave_mj + f.out_mj, rel=1e-12)


def test_the_ball_is_28_grams_of_steel_and_the_hand_s_work_would_lift_it_26_cm():
    # A steel ball of 9.5 mm radius weighs 28 g.
    assert 7800 * 4 / 3 * math.pi * engine.RADIUS_M**3 == pytest.approx(engine.BALL_KG, rel=0.01)
    work = gaussgun_figures(PAGE).reset_mj
    assert f"{work:.1f}" == "70.6" and f"{100 * work / 1000 / (engine.BALL_KG * 9.80665):.0f}" == "26"


def test_a_second_ball_without_a_reset_gets_7_2_mj_and_nothing_flies():
    f = gaussgun_figures(engine.Setup(front=1, behind=2))
    assert f.pulled_mj == f.leave_mj == 7.2
    assert not f.fires and f.exit_m_s == 0 and f"{f.passed_mj:.1f}" == "3.8"
    # Whoever pushes hard gets a ball out, but a slower one than was sent in.
    pushed = gaussgun_figures(engine.Setup(front=1, behind=2, push_m_s=1.0))
    assert pushed.fires and pushed.times < 1


def test_as_many_balls_between_on_either_side_never_gains():
    for push in (0.05, 0.3, 1.0):
        for front in range(4):
            assert gaussgun_figures(engine.Setup(front, front + 1, push)).times < 1


def test_three_balls_behind_the_magnet_are_the_best():
    speeds = {m: gaussgun_figures(engine.Setup(behind=m)).exit_m_s for m in range(1, 10)}
    assert speeds[1] == 0 and max(speeds, key=lambda m: speeds[m]) == 3


def test_a_shot_always_leaves_a_ball_behind_the_magnet():
    """The page sends ball after ball: the row it goes on with has to be one the engine takes."""
    assert not any(gaussgun_figures(engine.Setup(n, 1, 1.0)).fires for n in range(engine.MOST_BALLS))


def test_every_further_ball_between_takes_the_energy_down_by_the_same_factor():
    pulled = [gaussgun_figures(engine.Setup(n, 1)).pulled_mj for n in range(5)]
    assert tuple(pulled[:3]) == engine.WELL_MJ == (72.0, 7.2, 1.4)
    assert pulled[3] / pulled[2] == pytest.approx(pulled[2] / pulled[1]) == pytest.approx(pulled[4] / pulled[3])


def test_a_row_of_steel_alone_hands_on_a_little_less_than_it_got():
    f = gaussgun_figures(engine.Setup(middle="steel"))
    assert f.pulled_mj == f.leave_mj == f.pull_n == f.settles_m_s == 0
    assert f.fires and f.times == pytest.approx(math.sqrt(0.95 - 0.024 * 4))
    # The paper: "for a chain of five balls, the experimental yield is only about 0.83".
    assert gaussgun_figures(engine.Setup(behind=4, middle="steel")).share == pytest.approx(0.83)
    assert (engine.YIELD_STEEL, engine.YIELD_MAGNET, 100 * engine.YIELD_A_BALL) == (0.95, 0.61, 2.4)


def test_ten_cannons_settle_at_2_29_m_s_98_percent_of_it_after_five():
    f = gaussgun_figures(PAGE)
    assert f"{f.settles_m_s:.2f}" == "2.29" and len(f.stages_m_s) == 10
    assert f.stages_m_s[0] == pytest.approx(f.exit_m_s)
    assert f"{100 * f.stages_m_s[4] / f.settles_m_s:.0f}" == "98"
    energy = f.push_mj
    for _ in range(400):
        energy = 0.514 * (energy + 72) - 1.4
    assert math.sqrt(2 * energy / 1000 / 0.028) == pytest.approx(f.settles_m_s, rel=1e-9)
    # A cannon whose ball stays ends the line for good, also where the push alone carried it through the first.
    line = gaussgun_figures(engine.Setup(front=1, behind=2, push_m_s=1.0)).stages_m_s
    assert line[0] > 0 and set(line[1:]) == {0.0}


def test_the_film_keeps_the_energy_and_its_time_is_that_of_a_finer_sum():
    shot = engine.film(PAGE)
    f = gaussgun_figures(PAGE)
    assert shot.coming[0][0] == 0 and shot.coming[-1][1] == 0 and shot.leaving[0][:2] == (0.0, 0.0)
    assert shot.coming[-1][2] == pytest.approx(f.impact_m_s) and shot.leaving[-1][2] == pytest.approx(
        f.exit_m_s, rel=1e-4
    )
    assert shot.leaving[-1][1] == pytest.approx(engine.AWAY_M) and shot.coming[0][1] == pytest.approx(engine.RUN_M)
    assert 1000 * engine.STEP_M == 2
    steps, fine = 20_000, 0.0
    for k in range(steps):
        gap = (k + 0.5) * engine.RUN_M / steps
        energy = f.push_mj + 72 * (0.019 / (0.019 + gap)) ** 6
        fine += engine.RUN_M / steps / math.sqrt(2 * energy / 1000 / 0.028)
    assert shot.coming[-1][0] == pytest.approx(fine, rel=2e-3)
    assert engine.film(engine.Setup(front=1, behind=2)).leaving == ()


def test_the_pull_is_the_energy_s_slope():
    for front in range(3):
        f = gaussgun_figures(engine.Setup(front=front))
        touching = 0.019 * (front + 1)
        nudge = 1e-6
        slope = f.pulled_mj / 1000 * (1 - (touching / (touching + nudge)) ** 6) / nudge
        assert f.pull_n == pytest.approx(slope, rel=1e-3)


def test_no_row_and_no_push_makes_or_loses_energy_from_nowhere():
    for front, behind in _every_row():
        for push in engine.PUSH_M_S:
            for middle in ("magnet", "steel"):
                f = gaussgun_figures(engine.Setup(front, behind, push, middle))
                assert 0 < f.share < 1 and f.lost_mj > 0
                assert f.fires == (f.exit_m_s > 0)


def test_the_engine_refuses_what_no_row_can_be():
    for front, behind in ((-1, 3), (0, 0), (1.5, 3), (True, 3)):
        with pytest.raises(ValueError, match="whole balls"):
            engine.Setup(front=front, behind=behind)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="at most 9"):
        engine.Setup(front=5, behind=5)
    for push in (0.04, 1.1, math.nan):
        with pytest.raises(ValueError, match=r"0\.05 to 1 m/s"):
            engine.Setup(push_m_s=push)
    with pytest.raises(ValueError, match="a magnet or a steel ball"):
        engine.Setup(middle="copper")


def test_the_six_checks_hold():
    found = {r.key: r for r in results("gaussgun")}
    assert list(found) == ["impact", "pull", "seven", "out", "many", "hand"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert f"{found['pull'].measured:.1f}" == "22.7" and f"{100 * found['seven'].measured:.1f}" == "44.2"
    assert [f"{found[k].expected:.2f}" for k in ("impact", "many")] == ["2.27", "2.29"]
    assert [f"{found[k].expected:.1f}" for k in ("out", "hand")] == ["35.7", "70.6"]
    assert f"{(0.514 * 72 - 1.4) / 0.486:.1f}" == "73.3" and f"{0.514 * 72.14:.1f}" == "37.1"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_state_the_engine_s_figures(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["gaussgun"]
    comma = code in ("es", "fr", "it", "hu")

    def said(section: str, key: str, *figures: str) -> None:
        text = words[section][key].replace("\u00a0", " ")
        for figure in figures:
            assert (figure.replace(".", ",") if comma else figure) in text, (code, key, figure)

    said("model", "wells", "28 g", "72 mJ", "7.2 mJ", "1.4 mJ", "2.27 m/s")
    said("model", "through", "2.4", "0.95", "0.61", "51")
    said("model", "numbers", "0.10 m/s", "72.0 mJ", "35.1 mJ", "1.4 mJ", "35.7 mJ", "1.60 m/s", "16")
    said("model", "hand", "70.6 mJ", "26 cm")
    said("computed", "sum", "2 mm")
    said("computed", "stages", "2.29 m/s", "98")
    said("sweet", "second", "7.2 mJ")
    said("play", "behind_hint", str(engine.MOST_BALLS))
