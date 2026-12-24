"""The blood buffer's engine against the chemistry its page states.

Every figure in the page's catalogue sentences is asserted here: water from 6.81 to 4.30
with one drop; the bicarbonate buffer from 7.40, neutral at drop 59 under a lid and 357
with a lung, spent at 480; one mmol/L of acid, 3.00, 7.12 and 7.38; the acid a step of pH
takes, 2.6 against 55 and at most 14.5 at 6.1, equal at 6.65; the breath, 7.70 at half the
carbon dioxide and 7.10 at twice it; the sprint, 7.14 with 273 drops and 7.04 without the
faster breath, 7.01 with all its lactate, below the usual 7.35 and above neutral; the balance of charges; what is left out; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import blood_buffer, buffer_capacity, buffer_figures

pytestmark = pytest.mark.unit


def phs(drops: int, pco2: float = 40.0) -> tuple[str, str, str]:
    f = buffer_figures(blood_buffer.Drip(drops, pco2))
    return f"{f.water.ph:.2f}", f"{f.lid.ph:.2f}", f"{f.lungs.ph:.2f}"


def test_the_glasses_start_at_blood_s_ph_and_neutral_water():
    assert phs(0) == ("6.81", "7.40", "7.40")
    f = buffer_figures(blood_buffer.Drip())
    assert f.neutral_ph == pytest.approx(6.81) and f.water.ph == pytest.approx(f.neutral_ph)
    assert f.lungs.bicarbonate_mmol_l == pytest.approx(24, abs=0.002)
    assert f.lungs.dioxide_mmol_l == pytest.approx(1.2)
    assert f.lungs.bicarbonate_mmol_l / f.lungs.dioxide_mmol_l == pytest.approx(20, rel=1e-4)


def test_water_s_neutral_point_lies_on_the_line_between_30_and_40_degrees():
    # Wikipedia, "Self-ionization of water": 13.830 at 30 °C, 13.535 at 40 °C.
    assert f"{13.830 + 0.7 * (13.535 - 13.830):.2f}" == f"{blood_buffer.PKW:.2f}" == "13.62"


def test_a_drop_is_a_twentieth_of_a_millimole_and_600_bring_3_percent_of_water():
    # 0.05 mL of 1 mol/L in a litre.
    assert pytest.approx(0.05 * 1.0) == blood_buffer.DROP_MMOL_L
    assert pytest.approx(0.03) == blood_buffer.MOST_DROPS * 0.05 / 1000


def test_one_drop_sours_water_and_not_the_buffer():
    assert phs(1) == ("4.30", "7.38", "7.40")


def test_a_millimole_takes_a_24th_of_the_bicarbonate_and_nearly_doubles_the_dioxide():
    assert phs(20) == ("3.00", "7.12", "7.38")
    f = buffer_figures(blood_buffer.Drip(20))
    assert f"{f.lid.bicarbonate_mmol_l:.1f}" == f"{f.lungs.bicarbonate_mmol_l:.1f}" == "23.0"
    assert f"{f.lid.dioxide_mmol_l:.1f}" == "2.2" and f"{f.lungs.dioxide_mmol_l:.1f}" == "1.2"


def test_drops_to_the_neutral_point():
    f = buffer_figures(blood_buffer.Drip())
    assert (f.lid_neutral_drop, f.lungs_neutral_drop) == (59, 357)
    for vessel, first in (("lid", 59), ("lungs", 357)):
        before = getattr(buffer_figures(blood_buffer.Drip(first - 1)), vessel).ph
        after = getattr(buffer_figures(blood_buffer.Drip(first)), vessel).ph
        assert before > f.neutral_ph >= after


@pytest.mark.parametrize("pco2", [20.0, 31.4, 55.0, 80.0])
def test_the_neutral_drop_is_the_first_one_whatever_the_breath(pco2: float):
    first = buffer_figures(blood_buffer.Drip(0, pco2)).lungs_neutral_drop
    before, after = (buffer_figures(blood_buffer.Drip(n, pco2)) for n in (first - 1, first))
    assert before.lungs.ph > before.neutral_ph >= after.lungs.ph


def test_after_480_drops_the_bicarbonate_is_spent():
    assert pytest.approx(blood_buffer.BICARBONATE) == 480 * blood_buffer.DROP_MMOL_L
    f = buffer_figures(blood_buffer.Drip(480))
    assert f.lungs.bicarbonate_mmol_l < 0.05 and f.lid.bicarbonate_mmol_l < 0.2
    # And at the last drop the three stand within a pH of each other.
    assert phs(600) == ("1.52", "2.22", "2.22")


def test_with_the_lung_a_step_of_ph_takes_21_times_the_acid():
    f = buffer_figures(blood_buffer.Drip())
    assert f"{f.lid.capacity_mmol_l:.1f}" == "2.6" and f"{f.lungs.capacity_mmol_l:.0f}" == "55"
    assert f"{f.lungs.capacity_mmol_l / f.lid.capacity_mmol_l:.0f}" == "21"
    assert pytest.approx(21) == (24 + 1.2) / 1.2


def test_the_capacity_is_the_slope_of_the_acid_over_the_ph():
    for vessel, drops in itertools.product(("lid", "lungs"), (10, 100, 300, 470, 500)):
        acid = drops * 0.05
        low, high = (-math.log10(blood_buffer.hydrogen_mol_l(vessel, acid + d)) for d in (0.001, -0.001))
        ph = getattr(buffer_figures(blood_buffer.Drip(drops)), vessel).ph
        assert buffer_capacity(vessel, ph) == pytest.approx(0.002 / (high - low), rel=1e-3)


def test_the_lid_s_buffer_is_strongest_at_its_pk_and_1_3_steps_off_at_blood_s():
    grid = [5 + i / 100 for i in range(301)]
    best = max(grid, key=lambda ph: buffer_capacity("lid", ph))
    assert best == pytest.approx(6.1, abs=0.011) and f"{buffer_capacity('lid', 6.1):.1f}" == "14.5"
    assert f"{7.4 - blood_buffer.PK:.1f}" == "1.3"
    # Below 6.65 the lid holds the better buffer, above it the lung.
    assert buffer_capacity("lid", 6.64) > buffer_capacity("lungs", 6.64)
    assert buffer_capacity("lid", 6.66) < buffer_capacity("lungs", 6.66)
    # What bicarbonate the lung's glass has there: 4 of its 24 mmol/L.
    assert f"{1.2 * 10 ** (6.65 - 6.1):.0f}" == "4"


def test_whole_blood_in_a_sample_lies_between_the_two():
    # Bellelli 2025: "whole blood 31–38 mEq/L", measured in vitro; the bicarbonate's part 2.5.
    f = buffer_figures(blood_buffer.Drip())
    assert f.lid.capacity_mmol_l < 31 and f.lungs.capacity_mmol_l > 38


def test_the_breath_moves_the_ph_without_any_acid():
    assert phs(0, 20)[2] == "7.70" and phs(0, 80)[2] == "7.10"
    # The lid's glass was closed at 40 mmHg and does not feel the breath.
    assert phs(0, 20)[1] == phs(0, 80)[1] == "7.40"


def test_the_sprint():
    b = blood_buffer
    assert (b.SPRINT_MMHG, b.SPRINT_PH, b.SPRINT_LACTATE) == (31.4, 7.14, 16.4)
    assert phs(b.SPRINT_DROPS, b.SPRINT_MMHG) == ("1.86", "5.94", "7.14")
    assert b.SPRINT_DROPS == 273 and f"{273 * b.DROP_MMOL_L:.1f}" == "13.7"
    # Without the faster breath.
    assert phs(273)[2] == "7.04"
    # All the lactate measured taken as acid.
    assert pytest.approx(b.SPRINT_LACTATE) == 328 * b.DROP_MMOL_L and phs(328, 31.4)[2] == "7.01"


def test_after_the_sprint_blood_is_sourer_than_usual_and_still_above_neutral():
    # Wikipedia, "Blood": "the narrow range of 7.35 to 7.45". Merrells et al. 2019: 13 men, a
    # 60 s sprint, the lowest pH and pressure at 10 min of recovery.
    usual, men = (7.35, 7.45), 13
    f = buffer_figures(blood_buffer.Drip())
    assert usual[0] < f.lungs.ph < usual[1]
    assert f.neutral_ph < blood_buffer.SPRINT_PH < usual[0]
    # The mean's own error, from the men's spread of 0.08, changes neither side.
    error = 0.08 / math.sqrt(men)
    assert blood_buffer.SPRINT_PH - 3 * error > f.neutral_ph and blood_buffer.SPRINT_PH + 3 * error < usual[0]
    assert f"{blood_buffer.SPRINT_MMHG:.0f}" == "31"


def test_the_lid_s_glass_is_solved_by_halving_56_times():
    assert blood_buffer._HALVINGS == 56


def test_no_charge_is_left_over():
    k, kw = 10**-6.1, 10**-13.62
    for acid, pco2 in itertools.product((0.0, 0.05, 5.0, 23.9, 24.0, 24.1, 30.0), (20.0, 40.0, 80.0)):
        charge = 0.024 - acid / 1000
        h = blood_buffer.hydrogen_mol_l("lungs", acid, pco2)
        assert charge + h == pytest.approx(kw / h + k * 0.03 * pco2 / 1000 / h, rel=1e-9, abs=1e-15)
        h = blood_buffer.hydrogen_mol_l("lid", acid, pco2)
        assert charge + h == pytest.approx(kw / h + 0.0252 * k / (k + h), rel=1e-9, abs=1e-12)
        h = blood_buffer.hydrogen_mol_l("water", acid)
        assert h - acid / 1000 == pytest.approx(kw / h, rel=1e-6, abs=1e-15)


def test_every_drop_lowers_every_ph():
    for pco2 in (20.0, 40.0, 80.0):
        rows = [buffer_figures(blood_buffer.Drip(n, pco2)) for n in range(0, 601, 5)]
        for vessel in ("water", "lid", "lungs"):
            assert all(getattr(b, vessel).ph < getattr(a, vessel).ph for a, b in itertools.pairwise(rows))


def test_the_lung_s_glass_never_turns_sour_before_the_lid_s():
    # The status line's order of cases rests on it, at every breath the slider has.
    for tenths in range(200, 801, 2):
        f = buffer_figures(blood_buffer.Drip(0, tenths / 10))
        assert f.lid_neutral_drop < f.lungs_neutral_drop < 480


def test_carbonate_is_under_a_hundredth():
    # The second step's pK, 10.33 at 25 °C (4.7e-11 in OpenStax, Chemistry 2e, appendix H), at the highest pH the page reaches.
    assert 10 ** (7.70 - 10.33) < 0.01


@pytest.mark.parametrize(
    ("drops", "pco2", "words"),
    [
        (-1, 40.0, "the drops are whole"),
        (601, 40.0, "the drops are whole"),
        (1.5, 40.0, "the drops are whole"),
        (True, 40.0, "the drops are whole"),
        (0, 19.0, "the lung keeps"),
        (0, 81.0, "the lung keeps"),
        (0, math.nan, "the lung keeps"),
    ],
)
def test_what_no_glass_holds_gets_refused(drops: int, pco2: float, words: str):
    with pytest.raises(ValueError, match=words):
        blood_buffer.Drip(drops, pco2)


def test_a_ph_that_is_none_gets_refused():
    with pytest.raises(ValueError, match="a pH is a number"):
        buffer_capacity("lid", math.inf)


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("buffer")}
    assert list(by_key) == ["blood", "lid", "lungs", "capacity_lid", "capacity_lungs", "sprint"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert f"{by_key['blood'].measured:.2f}" == "7.40"
    # The water's own ions, left out by the formula: the fifth decimal place.
    assert 1e-5 <= abs(by_key["blood"].measured - by_key["blood"].expected) < 1e-4
    assert f"{by_key['lid'].measured:.2f}" == "6.59"
    assert f"{by_key['lungs'].measured:.2f}" == "7.17"
    assert f"{by_key['capacity_lid'].measured:.2f}" == "2.63"
    lid = by_key["capacity_lid"]
    assert abs(lid.measured / lid.expected - 1) == pytest.approx(1e-3, rel=0.05)
    assert f"{by_key['capacity_lungs'].measured:.1f}" == "55.3"
    sprint = by_key["sprint"]
    assert f"{sprint.expected:.0f}" == "74" and f"{sprint.measured:.0f}" == "98"
    # "A third more", and the measured ions' own spread, "about a sixth".
    assert 1.32 < sprint.measured / sprint.expected < 1.34
    assert "7.40 (1.27) × 10−8" in sprint.sources[0].quote
    assert pytest.approx(1 / 6, abs=0.01) == 1.27 / 7.40
