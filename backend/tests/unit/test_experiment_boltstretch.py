"""The bolt's engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the three torques of the window are
held to a bolt loaded step by step.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bolt_preload as bolt
from staunlabor.domain.experiments import boltstretch_figures as figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/boltstretch"
PAGE = bolt.Setup()
F = figures(PAGE)

#: From the sources: how far the preload is off with a torque wrench, dry and oiled, % (Sandia's report, told by Wikipedia's "Bolted joint");
#: how much of a load the bolt of a well-designed joint carries, % (the same article); how much of the torque friction eats, % (Bolt Science);
#: the range of friction coefficients in NASA's manual; and stress areas, mm², in The Engineering ToolBox's table.
DRY, OILED, CARRIES, EATS, RANGE = 35, 25, (10, 20), (85, 95), (0.04, 1.10)
STRESS_AREA = {6: 20.1, 8: 36.6, 10: 58.0, 12: 84.3}


def test_a_hand_on_a_short_spanner_presses_with_nearly_two_tonnes() -> None:
    assert F.torque_nm == 22.5
    assert f"{F.clamp_kn:.1f}" == "17.3" and f"{F.clamp_t:.1f}" == "1.8"
    assert f"{1000 * F.clamp_kn / PAGE.hand_n:.0f}" == "115"
    assert f"{F.stretch_mm:.2f}" == "0.09"
    # The hand pulls with what 15 kg weigh; the number between torque and clamping force.
    assert f"{PAGE.hand_n / bolt.GRAVITY:.0f}" == "15"
    assert f"{F.torque_nm / (F.clamp_kn * PAGE.size):.2f}" == "0.16"
    # The load of the start weighs as much as a tonne.
    assert f"{1000 * PAGE.load_kn / bolt.GRAVITY:.0f}" == "1019"


def test_friction_eats_most_of_the_torque() -> None:
    assert f"{100 * F.share:.0f}" == "15"
    assert f"{100 * (1 - F.share):.0f}" == "85"
    assert EATS[0] <= round(100 * (1 - F.share)) <= EATS[1]


def test_the_page_s_bolt_has_a_window_from_eleven_to_twenty_five() -> None:
    assert (f"{F.least_nm:.1f}", f"{F.give_nm:.1f}", f"{F.snap_nm:.1f}") == ("10.9", "25.2", "31.9")
    assert F.verdict == "holds" and f"{100 * F.used:.0f}" == "90"


def test_a_few_centimetres_more_spanner_ruin_the_bolt() -> None:
    fates = {cm: figures(replace(PAGE, spanner_cm=float(cm))).verdict for cm in range(10, 101)}
    assert [cm for cm, fate in fates.items() if fate == "holds"] == list(range(10, 17))
    assert [cm for cm, fate in fates.items() if fate == "gives"] == list(range(17, 22))
    assert fates[22] == "snaps" and fates[100] == "snaps"
    torn = figures(replace(PAGE, spanner_cm=30.0))
    assert (torn.clamp_kn, torn.bolt_kn, torn.joint_kn, torn.open_kn, torn.stretch_mm) == (0, 0, 0, 0, 0)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_sentence_on_the_spanner_names_the_load_and_the_friction_it_holds_for(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ").replace("0,12", "0.12")
    said = json.loads(text)["experiments"]["boltstretch"]["sweet"]["lever"]
    assert (PAGE.load_kn, PAGE.friction) == (10, 0.12)
    assert [figure for figure in ("10 kN", "0.12", "17 cm", "22 cm") if figure not in said] == []


def test_the_same_torque_ruins_an_oiled_bolt_and_leaves_a_dry_one_too_loose() -> None:
    at = {mu: figures(replace(PAGE, friction=mu)) for mu in (0.08, 0.12, 0.16, 0.2, 0.25, 0.3)}
    assert [f.verdict for f in at.values()] == ["gives", "holds", "holds", "holds", "holds", "opens"]
    assert f"{at[0.08].clamp_kn:.1f}" == "24.1" and f"{at[0.3].clamp_kn:.1f}" == "7.6"
    assert f"{at[0.08].clamp_kn / at[0.3].clamp_kn:.1f}" == "3.2"
    assert RANGE[0] < bolt.FRICTION[0] and bolt.FRICTION[1] < RANGE[1]
    assert OILED < DRY


def test_the_bolt_carries_a_sixth_of_the_load_until_the_joint_opens() -> None:
    assert f"{F.bolt_kn:.1f}" == "18.9" and f"{F.joint_kn:.1f}" == "8.9"
    assert f"{F.bolt_kn - F.clamp_kn:.1f}" == "1.7"
    extra = 100 * (F.bolt_kn - F.clamp_kn) / PAGE.load_kn
    assert f"{extra:.0f}" == "17" and CARRIES[0] < extra < CARRIES[1]
    assert f"{F.open_kn:.1f}" == "20.7" and F.open_kn == pytest.approx(1.2 * F.clamp_kn, rel=1e-12)
    # Pull and push balance the load while it is closed; open, the bolt has it all.
    assert F.bolt_kn - F.joint_kn == pytest.approx(PAGE.load_kn, rel=1e-12)
    loose = figures(replace(PAGE, hand_n=60.0))
    assert loose.verdict == "opens" and loose.bolt_kn == PAGE.load_kn and loose.joint_kn == 0


def test_every_fate_can_be_set() -> None:
    assert figures(replace(PAGE, load_kn=22.0)).verdict == "gives"
    none = figures(replace(PAGE, load_kn=22.0, hand_n=100.0))
    assert none.verdict == "none" and none.least_nm > none.give_nm > none.torque_nm
    weak = figures(replace(PAGE, size=6, load_kn=20.0))
    assert weak.verdict == "weak" and weak.give_nm == weak.snap_nm == 0
    soft = figures(replace(PAGE, grade="4.6", hand_n=60.0))
    assert soft.verdict == "weak" and soft.give_nm == 0 < soft.torque_nm < soft.snap_nm
    assert figures(replace(PAGE, grade="4.6")).verdict == "snaps"
    # Without a load nothing opens the joint, however little it is tightened.
    assert figures(replace(PAGE, load_kn=0.0, hand_n=10.0, spanner_cm=10.0)).verdict == "holds"


def test_the_stress_areas_are_the_standard_s() -> None:
    for size, area in STRESS_AREA.items():
        # The stretch gives the area back.
        f = figures(replace(PAGE, size=size, grade="10.9", hand_n=50.0, load_kn=0.0))
        ours = 1000 * f.clamp_kn * bolt.GRIP_MM / (bolt.STEEL_MPA * f.stretch_mm)
        assert ours == pytest.approx(area, rel=2e-3)


def _by_hand(setup: bolt.Setup, torque: float) -> tuple[float, bool]:
    """The joined stress, MPa, and whether the joint is open, for a torque: the thread's forces one by one, the springs side by side."""
    pitch = bolt.PITCH_MM[setup.size]
    middle, core = setup.size - 0.6495190528 * pitch, setup.size - 0.9382 * pitch
    ramp, rough = pitch / (math.pi * middle), setup.friction / math.cos(math.pi / 6)
    slope = (ramp + rough) / (1 - ramp * rough)
    force = 1000 * torque / (middle / 2 * slope + 0.625 * setup.friction * setup.size)
    load = 1000 * setup.load_kn
    is_open = force * 6 / 5 < load
    pull = load if is_open else force + load / 6
    # A round bar, twisted until it yields all through, bears π·d³/12 of torque for each unit of shear.
    shear = force * middle / 2 * slope / (math.pi * core**3 / 12)
    return math.sqrt((pull / (math.pi / 4 * core**2)) ** 2 + 3 * shear**2), is_open


@pytest.mark.parametrize("size", [6, 8, 12])
@pytest.mark.parametrize("grade", ["4.6", "8.8", "10.9"])
@pytest.mark.parametrize("friction", [0.08, 0.3])
@pytest.mark.parametrize("load", [0.0, 7.0, 30.0])
def test_the_window_is_that_of_a_bolt_tightened_step_by_step(
    size: int, grade: bolt.Grade, friction: float, load: float
) -> None:
    setup = bolt.Setup(size, grade, friction, load_kn=load)
    f = figures(setup)
    for stress, found in zip(bolt.GRADES[grade], (f.give_nm, f.snap_nm), strict=True):
        if found == 0:
            assert _by_hand(setup, 0.0)[0] >= stress
            continue
        assert _by_hand(setup, found)[0] == pytest.approx(stress, rel=1e-8)
        assert _by_hand(setup, 0.99 * found)[0] < stress < _by_hand(setup, 1.01 * found)[0]
    if load:
        assert _by_hand(setup, 0.999 * f.least_nm)[1] and not _by_hand(setup, 1.001 * f.least_nm)[1]
    assert f.used * bolt.GRADES[grade][0] == pytest.approx(_by_hand(setup, f.torque_nm)[0], rel=1e-8)
    assert _by_hand(replace(setup, load_kn=0.0), f.bare_snap_nm)[0] == pytest.approx(bolt.GRADES[grade][1], rel=1e-8)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"size": 5}, "M6, M8, M10 or M12"),
        ({"grade": "5.8"}, "4.6, 8.8 or 10.9"),
        ({"friction": 0.07}, "0.08 to 0.3"),
        ({"friction": math.nan}, "0.08 to 0.3"),
        ({"hand_n": 401.0}, "10 to 400 N"),
        ({"spanner_cm": 9.0}, "10 to 100 cm"),
        ({"load_kn": -1.0}, "0 to 30 kN"),
    ],
)
def test_the_engine_refuses_what_it_cannot_answer(change: dict[str, float | str], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_page_s_checks_hold() -> None:
    found = {r.key: r for r in results("boltstretch")}
    assert list(found) == ["table", "twelve", "ninety", "stretch", "opens", "snaps"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    digits = {"table": 1, "twelve": 1, "ninety": 2, "stretch": 4, "opens": 2, "snaps": 2}
    shown = {key: f"{r.measured:.{digits[key]}f}" for key, r in found.items()}
    assert shown == {
        "table": "19.3",
        "twelve": "42.0",
        "ninety": "0.91",
        "stretch": "0.0899",
        "opens": "20.73",
        "snaps": "33.64",
    }
    assert [r.key for r in found.values() if r.derived] == ["stretch", "opens", "snaps"]
