"""The didgeridoo's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the start's drone of 78 Hz on a tube whose second resonance is 2.62
times the first; the cheeks' 40 ml, some three tablespoons, the nose's 2.3 l/s and the little over 2 s of blowing they allow; the long blow that
empties the lungs; the slow sniff's gap; the mouth's 3.0 and 0.4 MPa·s/m³ at 870 and 1500 Hz and the bright band between; the paper's
eq. 5 for a cone against the engine's two-port; the breath's books against a clock that runs in small steps; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import cmath
import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import didgeridoo_tube as engine

pytestmark = pytest.mark.unit

PAGE = engine.Player()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/didgeridoo"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: J. Smith and others, J. Acoust. Soc. Am. 121 (2007), 547: the instruments ranked, and the region, kHz, where the better ones'
#: resonances are weak (as Wolfe and Smith's review of 2024 reports it).
RANKED, WEAK_KHZ = 38, (1, 2)
#: O. Ozkul and others, J. Craniofac. Surg. 24 (2013), 900: the people behind the mean peak flow through the nose.
NOSES = 219


@pytest.mark.parametrize("code", CODES)
def test_the_texts_give_the_studies_numbers_as_the_studies_do(code: str):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    model = json.loads(text)["experiments"]["didgeridoo"]["model"]
    assert str(RANKED) in model["pipe"] and f"{WEAK_KHZ[1]} kHz" in model["pipe"]
    assert str(NOSES) in model["numbers"]


def test_the_start_is_a_tube_of_1_3_m_that_sounds_at_78_hz():
    f = engine.figures(PAGE)
    assert f"{f.drone_hz:.0f}" == "78" and f"{f.ratio:.2f}" == "2.62"
    # "Some eighty times a second"; and the pitch the paper gives for the instrument, 55 to 80 Hz.
    assert 75 < f.drone_hz < 85 and 55 < f.drone_hz < 80
    assert f.drone_hz == pytest.approx(1.03 * f.first_hz, rel=1e-12)
    # Longer means lower, wider at the end higher.
    assert engine.drone_hz(replace(PAGE, length_m=2.0)) < f.drone_hz < engine.drone_hz(replace(PAGE, bell_mm=120.0))


def test_the_resonances_lie_between_the_cylinder_s_and_the_cone_s():
    straight = engine.figures(replace(PAGE, bell_mm=40.0))
    assert straight.first_hz == pytest.approx(343 / (4 * (1.3 + 0.3 * 0.04)), rel=1e-12)
    assert straight.ratio == pytest.approx(3.0, rel=1e-12)
    ratios = [engine.figures(replace(PAGE, bell_mm=float(b))).ratio for b in range(40, 121, 10)]
    assert all(a > b > 2 for a, b in itertools.pairwise(ratios))


def test_the_tube_s_first_resonance_is_where_its_two_port_has_its_first_peak():
    """The engine solves eq. 1; the partials come of the two-port. Without losses the open cone's input impedance, from the
    paper's eq. 5 (with the angles' signs turned, see :func:`_by_hand`), is largest at eq. 1's frequency for the tube lengthened by its end correction."""
    length = 1.3 + 0.3 * 0.06
    # The cone of eq. 1 is as wide at its lengthened end as the tube at its own.
    x1 = 0.04 * length / 0.02
    x2 = x1 + length

    def impedance(hz: float) -> float:
        k = math.tau * hz / 343
        t1, t2 = math.atan(k * x1), math.atan(k * x2)
        # Z11 - Z12²/Z22: the far end open, its pressure naught.
        below = math.sin(k * length + t1 - t2)
        z11 = math.sin(k * length - t2) * math.sin(t1) / below / 0.04**2
        z22 = -math.sin(k * length + t1) * math.sin(t2) / below / 0.06**2
        z12 = -math.sin(t1) * math.sin(t2) / below / (0.04 * 0.06)
        return abs(z11 - z12**2 / z22)

    first = engine.figures(PAGE).first_hz
    assert max((impedance(60 + 0.01 * i), 60 + 0.01 * i) for i in range(4000))[1] == pytest.approx(first, abs=0.02)


def _by_hand(player: engine.Player, n: int) -> float:
    """What partial ``n`` radiates on the cone, by the paper's eqs. 5, 23, 26 and 27 with complex sines.

    Eq. 5 as printed has both angles with the wrong sign for a tube that widens: the impedance it gives is not the wave
    equation's (4.5 % off at 300 Hz for 40 to 80 mm on 1.3 m), with ``θ`` turned to ``-θ`` it is."""
    lips, bell, length = 0.04, player.bell_mm / 1000, player.length_m
    omega = math.tau * n * engine.drone_hz(player)
    k = omega / 343 - 1j * 1e-5 * 12 * math.sqrt(omega) / ((lips + bell) / 2)
    x1 = lips * length / (bell - lips)
    t1, t2 = cmath.atan(k * x1), cmath.atan(k * (x1 + length))
    below = cmath.sin(k * length + t1 - t2)
    wave = 4j * 1.2 * 343 / math.pi
    z11 = wave / lips**2 * cmath.sin(k * length - t2) * cmath.sin(t1) / below
    z22 = -wave / bell**2 * cmath.sin(k * length + t1) * cmath.sin(t2) / below
    z21 = -wave / (lips * bell) * cmath.sin(t1) * cmath.sin(t2) / below
    end = 1 / (1 / (0.5j * omega / bell) + bell**2 / 500)
    # The far end's flow runs out of the tube: p1 = Z11·U1 - Z21·U2, Z21·U1 = (Z22 + ZR)·U2.
    tube = z11 - z21**2 / (z22 + end)
    hz = omega / math.tau
    size = 4e6 * (10 / player.passage_mm) ** 2
    ways = [2e6 + 1j * omega * 1.2 * 5e-3 / 20e-6]
    ways += [size * (0.1 + 1j * (hz / f - f / hz)) for f in (player.formant_hz, 5 / 3 * player.formant_hz)]
    mouth = 1 / sum(1 / z for z in ways)
    flow = 2 * 1000 * 50e-6 / n**2 / abs(math.sqrt(2400) + 50e-6 * (mouth + tube))
    return end.real * (flow * abs(z21 / (z22 + end))) ** 2


def test_the_partials_follow_the_paper_s_cone():
    for player in (PAGE, engine.Player(length_m=1.8, bell_mm=110.0, passage_mm=15.0, formant_hz=1800.0)):
        levels = engine.partials_db(player, sniffing=False)
        assert len(levels) == math.floor(3000 / engine.drone_hz(player))
        assert levels[0] == 0.0
        for n in (2, 5, 11, 20):
            assert levels[n - 1] == pytest.approx(10 * math.log10(_by_hand(player, n) / _by_hand(player, 1)), abs=1e-9)


def test_the_two_limits_of_the_open_end_are_the_paper_s():
    """Eq. 6: about ``7e-4·ω²`` far below, ``500/d²`` far above. The joined one has ``5e-4·ω²`` below: 1.5 dB less, the same for
    all low partials."""
    d = 0.06
    for omega, low in ((10.0, True), (1e7, False)):
        end = 1 / (1 / (0.5j * omega / d) + d**2 / 500)
        assert end.real == pytest.approx(5e-4 * omega**2 if low else 500 / d**2, rel=1e-3)
    assert 10 * math.log10(7 / 5) < 1.5


def test_the_mouth_blocks_870_hz_and_gives_way_at_1500():
    def mega(hz: float, player: engine.Player = PAGE) -> float:
        return abs(engine.mouth_pa_s_m3(player, hz, sniffing=False)) / 1e6

    assert f"{mega(870):.1f}" == "3.0" and f"{mega(1500):.1f}" == "0.4"
    f = engine.figures(PAGE)
    assert f"{f.peak_hz:.0f}" == "1500" and f.partial == 19 and f"{f.rise_db:.1f}" == "8.2" and f.clear
    assert f"{f.valley_hz:.0f}" == "870" and f"{f.swing_db:.1f}" == "9.9"
    # The largest resistances lie at some 900 and 2000 Hz: there the band would be if a sign were wrong.
    places = range(600, 2500, 5)
    low = max((mega(hz), hz) for hz in places if hz < 1500)[1]
    high = max((mega(hz), hz) for hz in places if hz > 1500)[1]
    assert abs(low - 900) < 60 and abs(high - 2000) < 100
    # The tongue down: the differences between 600 and 2500 Hz are much smaller, and no clear band stands out.
    down = replace(PAGE, passage_mm=20.0)
    spread = [max(mega(hz, p) for hz in places) - min(mega(hz, p) for hz in places) for p in (PAGE, down)]
    assert spread[1] < 0.5 * spread[0]
    faint = engine.figures(down)
    assert not faint.clear and f"{faint.rise_db:.1f}" == "3.6" and f"{faint.peak_hz:.0f}" == "1440"
    assert engine.CLEAR_DB == 6.0


def test_the_mouth_changes_the_colour_and_not_the_tone():
    for change in ({"passage_mm": 20.0}, {"formant_hz": 1900.0}, {"cheeks_ml": 100.0}):
        assert engine.drone_hz(replace(PAGE, **change)) == engine.drone_hz(PAGE)
    # Around the valley the sniff's partials are stronger than the blow's, around the band about the same.
    blown, sniffed = engine.partials_db(PAGE, sniffing=False), engine.partials_db(PAGE, sniffing=True)
    assert sniffed[10] - blown[10] > 6 and abs(sniffed[18] - blown[18]) < 3
    # More air in the cheeks is a softer spring.
    big = replace(PAGE, cheeks_ml=120.0)
    ratio = abs(engine.mouth_pa_s_m3(PAGE, 700, sniffing=True) / engine.mouth_pa_s_m3(big, 700, sniffing=True))
    assert ratio == pytest.approx(2.0, rel=1e-12)


def test_the_start_s_breath_lasts_40_ml_from_the_cheeks_and_a_little_over_2_s_a_blow():
    f = engine.figures(PAGE)
    assert f.breath == "steady" and f.gap_s == 0.0 and f.lasts_s is None
    assert f.cheeks_need_ml == pytest.approx(40.0) and round(40 / 15) == 3
    assert f"{f.nose_l_s:.1f}" == "1.7" and 2 < f.longest_s < 2.1
    assert f"{engine.NOSE_L_S:.1f}" == "2.3" and f"{60 * engine.NOSE_L_S:.0f}" == "138"
    # A blow as long as the longest is just made good, a longer one is not.
    assert engine.figures(replace(PAGE, blow_s=f.longest_s - 1e-6)).breath == "steady"
    assert engine.figures(replace(PAGE, blow_s=f.longest_s + 1e-3)).breath == "drains"


def test_a_blow_of_2_1_s_is_not_quite_made_good_and_empties_the_lungs_only_after_hours():
    """The slider's step beside the limit of 2.097 s: less than a millilitre short, so the page tells the time in minutes."""
    almost = engine.figures(replace(PAGE, blow_s=2.1))
    assert almost.breath == "drains" and almost.lasts_s is not None
    assert 0 < 1000 * almost.short_l < 1 and f"{almost.lasts_s / 60:.0f}" == "146"
    assert engine.figures(replace(PAGE, blow_s=2.0)).breath == "steady"


def test_the_buttons_give_what_their_words_say():
    slow = engine.figures(replace(PAGE, sniff_s=0.5))
    assert slow.breath == "gap" and f"{slow.gap_s:.2f}" == "0.20" and slow.lasts_s is None
    long = engine.figures(replace(PAGE, blow_s=4.0))
    assert long.breath == "drains" and long.lasts_s is not None
    assert f"{long.lasts_s:.0f}" == "29" and f"{1000 * long.short_l:.0f}" == "381"
    # The page's clock runs for 30 s: it sees the lungs run empty.
    assert long.lasts_s < 30
    both = engine.figures(engine.Player(flow_l_s=0.3, cheeks_ml=10.0, sniff_s=0.1, blow_s=6.0))
    assert both.breath == "gap" and both.lasts_s is not None


def test_the_same_30_ml_reckoned_two_ways_leave_no_gap():
    player = replace(PAGE, flow_l_s=0.3, sniff_s=0.1, cheeks_ml=30.0)
    assert engine.figures(player).gap_s == 0.0
    assert engine.moment(player, 1.5999999).phase == "sniff"


@pytest.mark.parametrize(
    "player",
    [
        PAGE,
        replace(PAGE, blow_s=4.0),
        replace(PAGE, sniff_s=0.5),
        engine.Player(flow_l_s=0.3, cheeks_ml=10.0, sniff_s=0.1, blow_s=6.0),
    ],
)
def test_the_books_agree_with_a_clock_that_runs_in_small_steps(player: engine.Player):
    """Air in and out by Euler's steps of a tenth of a millisecond: the lungs give the tube's flow and the cheeks' filling, the nose
    brings in at most its peak, and no more than went out."""
    step, turn = 1e-4, player.blow_s + player.sniff_s
    from_cheeks = min(player.flow_l_s * player.sniff_s, player.cheeks_ml / 1000)
    out = player.flow_l_s * player.blow_s + from_cheeks
    in_l_s = min(out / player.sniff_s, 137.8 / 60)
    lungs, cheeks = 3.0, player.cheeks_ml / 1000 - from_cheeks
    ends = engine.figures(player).lasts_s
    for i in range(int(min(12.0, ends or 12.0) / step) - 1):
        if i * step % turn < player.blow_s:
            lungs -= (player.flow_l_s + from_cheeks / player.blow_s) * step
            cheeks += from_cheeks / player.blow_s * step
        else:
            lungs += in_l_s * step
            cheeks = max(0.0, cheeks - player.flow_l_s * step)
        if i % 1777 == 0:
            now = engine.moment(player, (i + 1) * step)
            assert now.lungs_l == pytest.approx(lungs, abs=2e-3)
            assert now.cheeks_ml == pytest.approx(1000 * cheeks, abs=0.5)


def test_the_lungs_are_empty_exactly_when_the_page_says():
    player = replace(PAGE, blow_s=4.0)
    ends = engine.figures(player).lasts_s
    assert ends is not None
    before, after = engine.moment(player, ends - 1e-6), engine.moment(player, ends + 1e-6)
    assert before.phase == "blow" and before.lungs_l == pytest.approx(0.0, abs=1e-6)
    assert after.phase == "empty" and after.lungs_l == 0.0
    assert after.cheeks_ml == pytest.approx(before.cheeks_ml, abs=1e-4)
    # The lungs never go below naught, whatever the sliders say.
    for flow, blow, sniff in itertools.product((0.1, 0.2, 0.3), (0.5, 3.0, 6.0), (0.1, 0.3, 0.6)):
        p = engine.Player(flow_l_s=flow, blow_s=blow, sniff_s=sniff)
        assert all(-1e-9 <= engine.moment(p, 0.13 * i).lungs_l <= 3 for i in range(230))


def test_the_phases_follow_one_another():
    phases = [engine.moment(replace(PAGE, sniff_s=0.5), t).phase for t in (0.0, 1.49, 1.51, 1.79, 1.81, 1.99, 2.01)]
    assert phases == ["blow", "blow", "sniff", "sniff", "gap", "gap", "blow"]


def test_the_lowest_drone_has_as_many_partials_as_the_page_has_voices():
    lowest = engine.Player(length_m=2.0, bell_mm=40.0)
    assert len(engine.partials_db(lowest, sniffing=False)) == 68
    assert engine.figures(lowest).partial < 68


def test_the_engine_refuses_what_no_player_does():
    wrong = {"length_m": 2.1, "bell_mm": 39.0, "passage_mm": 9.0, "formant_hz": 2001.0}
    wrong |= {"flow_l_s": 0.0, "cheeks_ml": 151.0, "sniff_s": math.nan, "blow_s": math.inf}
    for name, value in wrong.items():
        with pytest.raises(ValueError, match=f"{name} must be"):
            replace(PAGE, **{name: value})
    with pytest.raises(ValueError, match="hz must be more than naught"):
        engine.mask_db(PAGE, 0.0, sniffing=False)
    with pytest.raises(ValueError, match="t_s must be naught or more"):
        engine.moment(PAGE, -0.1)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("didgeridoo")}
    assert list(found) == ["cylinder", "flared", "formant", "by_hand", "cheeks", "longest"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert found["cylinder"].expected == 3.0
    assert f"{100 * found['flared'].deviation:.1f}" == "0.3"
    assert found["cheeks"].expected == pytest.approx(60.0)
    assert f"{found['longest'].expected:.3f}" == "2.097"
    assert f"{137.8 / 60:.3f}" == "2.297" and f"{137.8 / 60 * 0.2:.3f}" == "0.459"
    # Whoever forgets the flow during the sniff.
    assert f"{137.8 / 60 * 0.2 / 0.2:.1f}" == "2.3"
