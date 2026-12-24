"""The shower's engine against the physics its page states.

Every figure of the page's sentences is asserted here: 1.33 litres and 8.0 s in
ten metres of pipe; 50.8 °C, then 32.5, and 83 s until it is right; the patient
hand's 47 s and the remembering one's 36; the two limits; a saving shower head
that makes the same hand swing ever wider; the refusals.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import delayed_control as shower
from staunlabor.domain.experiments import shower_figures

pytestmark = pytest.mark.unit

PAGE = shower.Shower()
PATIENT = replace(PAGE, eager=0.046)
#: EnergieSchweiz, "Betriebsoptimierung Warmwasser: Wassermenge einstellen" (11.2021), litres a minute: "Das Duschen
#: mit herkömmlichen Brausen spült bis zu 18 Liter warmes Wasser pro Minute in den Abfluss"; class A is "< 6 Liter/Minute".
CONVENTIONAL, CLASS_A = 18.0, 6.0


def test_the_page_s_pipe_holds_the_water_of_eight_seconds():
    f = shower_figures(PAGE)
    assert (PAGE.pipe_m, PAGE.flow_l_min, PAGE.hand, PAGE.eager, PAGE.own_c) == (10.0, 10.0, "reacts", 0.12, 10.0)
    assert (shower.COLD_C, shower.HOT_C, shower.WANTED_C, shower.COMFORT_C) == (10.0, 60.0, 38.0, 1.0)
    assert f"{f.litres:.2f}" == "1.33" and f"{f.delay_s:.1f}" == "8.0"
    assert f"{f.litres / 10:.2f}" == "0.13"


def test_the_eager_hand_gets_it_cold_too_hot_and_too_cold_again():
    f = shower_figures(PAGE)
    assert f"{f.product:.2f}" == "0.96" and f.regime == "swings"
    assert f"{f.hottest_c:.1f}" == "50.8" and f"{f.coldest_c:.1f}" == "32.5" and f"{f.settled_s:.0f}" == "83"
    assert f"{f.period_s:.0f}" == "38" and f"{100 * f.next_swing:.0f}" == "19"
    felt = shower.felt_c(PAGE, 60.0)
    assert f"{felt.index(max(felt)) * shower.STEP_S:.0f}" == "24"


def test_when_the_first_warm_water_comes_the_tap_is_already_at_37_and_when_it_is_right_at_51():
    taps, felt = [shower.COLD_C], shower.felt_c(PAGE, 30.0)
    for _ in range(600):
        taps.append(shower.turned(PAGE, taps))
    warm = next(n for n, c in enumerate(felt) if c > shower.COLD_C)
    right = next(n for n, c in enumerate(felt) if c >= shower.WANTED_C)
    assert f"{taps[warm]:.0f}" == "37" and f"{warm * shower.STEP_S:.0f}" == "8"
    assert f"{taps[right]:.0f}" == "51" and f"{right * shower.STEP_S:.0f}" == "16"
    assert taps[right] == pytest.approx(max(taps), abs=0.05)
    # The first seconds: 28 °C are missing, 12 % of them a second are 3.4 °C.
    assert f"{taps[20] - taps[0]:.1f}" == "3.4"


def test_when_the_water_swings_back_the_tap_is_already_further_off():
    """The status lines "colder" and "hotter": the head first too hot, then too cold, and worse at the tap."""
    taps = [shower.COLD_C]
    tau, seen = shower.delay_s(PAGE), {}
    for _ in range(1200):
        taps.append(shower.turned(PAGE, taps))
        head = shower.mixed_at(taps, tau)
        if len(taps) * shower.STEP_S > 10 and abs(head - shower.WANTED_C) > shower.COMFORT_C:
            side = "hot" if head > shower.WANTED_C else "cold"
            if side == "hot" or "hot" in seen:
                seen.setdefault(side, (head, taps[-1]))
    assert seen["hot"][1] > seen["hot"][0] + 10 and seen["cold"][1] < seen["cold"][0] - 4


def test_the_patient_hand_never_passes_and_the_remembering_one_is_sooner_still():
    patient = shower_figures(PATIENT)
    assert f"{100 * shower_figures(PAGE).patient:.1f}" == "4.6"
    assert patient.regime == "creeps" and patient.hottest_c < shower.WANTED_C and patient.coldest_c is None
    assert f"{patient.settled_s:.0f}" == "47"
    remembers = shower_figures(replace(PAGE, hand="remembers"))
    assert f"{remembers.settled_s:.0f}" == "36" and remembers.hottest_c < shower.WANTED_C
    # However eager: it never passes, it only waits.
    hasty = shower_figures(replace(PAGE, hand="remembers", eager=0.5))
    assert hasty.hottest_c <= shower.WANTED_C + 1e-9 and hasty.settled_s < 15


def test_from_a_product_of_pi_halves_on_it_never_calms_down():
    assert f"{100 * math.pi / 2 / shower.delay_s(PAGE):.1f}" == "19.7"
    calm, wild = (shower_figures(replace(PAGE, eager=k)) for k in (0.19, 0.25))
    assert calm.regime == "swings" and calm.settled_s is None
    assert wild.regime == "grows" and wild.settled_s is None
    # Until the tap is at its stops: all hot, all cold, and again.
    assert (wild.hottest_c, wild.coldest_c) == (shower.HOT_C, shower.COLD_C)
    assert wild.next_swing > 1 > calm.next_swing


def test_a_saving_shower_head_upsets_the_same_hand_and_a_short_pipe_calms_it():
    saving = shower_figures(replace(PAGE, flow_l_min=CLASS_A))
    assert shower_figures(replace(PAGE, flow_l_min=CONVENTIONAL)).delay_s < saving.delay_s
    assert f"{saving.delay_s:.1f}" == "13.3" and f"{saving.product:.2f}" == "1.59" and saving.regime == "grows"
    short = shower_figures(replace(PAGE, pipe_m=2.0))
    assert f"{short.delay_s:.1f}" == "1.6" and f"{short.product:.2f}" == "0.19" and short.regime == "creeps"


def test_the_swing_s_length_and_growth_match_the_time_loop():
    assert shower.swing(1 / math.e) is None
    for product in (0.8, 1.2, math.pi / 2):
        tau = shower.delay_s(PAGE)
        s = replace(PAGE, eager=product / tau)
        off = [c - shower.WANTED_C for c in shower.later(s, [37.0], 3000)]
        period, growth = shower.swing(product)
        back = round(period * tau / shower.STEP_S)
        near = max(range(2000, 2000 + back), key=lambda n: off[n])
        assert off[near] / off[near - back] == pytest.approx(growth, rel=0.02)


def test_the_visitor_s_own_hand_sets_the_tap_and_feels_it_a_delay_later():
    s = replace(PAGE, hand="own", own_c=40.0)
    taps = shower.later(s, [shower.COLD_C], 200)
    assert taps[-1] == 40.0
    assert shower.mixed_at(taps, 7.9) == 40.0 and shower.mixed_at(taps, 10.0) == shower.COLD_C
    f = shower_figures(s)
    assert (f.product, f.regime, f.hottest_c, f.settled_s, f.period_s) == (None, None, None, None, None)


def test_the_past_is_kept_long_enough_for_the_page_and_no_longer():
    longest = shower.delay_s(shower.Shower(pipe_m=30.0, flow_l_min=4.0))
    assert longest + 90 < shower.KEEP_S
    assert len(shower.later(PAGE, [shower.COLD_C], 5000)) == round(shower.KEEP_S / shower.STEP_S) + 1


@pytest.mark.parametrize(
    ("values", "words"),
    [
        ({"pipe_m": 0.5}, "the pipe is"),
        ({"flow_l_min": 30.0}, "litres flow"),
        ({"hand": "left"}, "the hand is one of"),
        ({"eager": 0.0}, "the hand turns"),
        ({"own_c": float("nan")}, "the tap mixes"),
    ],
)
def test_what_is_no_shower_is_refused(values: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        shower.Shower(**values)  # type: ignore[arg-type]


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("shower")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {key: f"{r.measured:.4g}" for key, r in found.items()}
    assert said == {
        "under_way": "7.964",
        "creeps": "0.3695",
        "grows": "1.571",
        "period": "4",
        "half": "52",
        "remembers": "27.7",
    }
