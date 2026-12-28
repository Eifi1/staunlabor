"""Head-on counts for more (the page ``collider``): the figures its texts state, energy and momentum kept through the collision, the
fragments' directions against a boost worked out by hand, the status line's cases, the refusals and the checks."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import collider as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import collision_energy as engine
from staunlabor.domain.experiments.collision_energy import Setup, beam_for, figures, free_gev, tracks

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/collider"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
M = engine.REST_GEV
LHC = 6800.0
#: Wikipedia, "Bevatron": running from 1954, the antiproton found in 1955. CERN's page on the LHC: 1.6·10^11 protons a bunch.
BEVATRON_FROM, ANTIPROTON_FOUND, BUNCH = 1954, 1955, 1.6e11


def _words(code: str) -> str:
    return (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")


def test_the_page_starts_with_the_lhcs_beam_onto_a_proton_at_rest() -> None:
    shown = figures(Setup())
    assert (Setup().way, Setup().beam_gev) == ("resting", LHC)
    assert f"{shown.free_gev:.0f} {shown.share_pct:.1f}" == "111 1.6"
    assert shown.free_gev + shown.onward_gev == pytest.approx(shown.given_gev) == LHC
    assert f"{M:.3f}" == "0.938"


def test_head_on_all_of_it_is_free_122_times_as_much() -> None:
    shown = figures(Setup("headon", LHC))
    assert (shown.free_gev, shown.onward_gev, shown.share_pct) == (13_600, 0, 100)
    assert f"{shown.headon_gev / shown.resting_gev:.0f}" == "122"


def test_a_single_beam_would_need_14500_times_the_energy() -> None:
    rival = figures(Setup("headon", LHC)).rival_gev
    assert f"{rival / 1e6:.1f}" == "98.6"
    assert round(rival / LHC, -2) == 14_500


@pytest.mark.parametrize("beam", [0.1, 0.28, 6.2, 980.0, LHC, 10_000.0])
def test_the_free_energy_is_what_is_left_beyond_the_two_masses(beam: float) -> None:
    """From the energy and the momentum before: ``E_cm² = E² − p²``."""
    energy = beam + 2 * M
    momentum = math.sqrt((beam + M) ** 2 - M**2)
    assert free_gev("resting", beam) == pytest.approx(math.sqrt(energy**2 - momentum**2) - 2 * M, rel=1e-9)
    # Seen from one of the two protons that meet head-on, the other has the rival's energy.
    gamma = 1 + beam / M
    assert figures(Setup("headon", beam)).rival_gev == pytest.approx((2 * gamma**2 - 2) * M, rel=1e-9)


@pytest.mark.parametrize("way", engine.WAYS)
def test_the_beam_for_an_energy_leaves_that_energy_free(way: str) -> None:
    for wanted in engine.MADE_GEV.values():
        assert free_gev(way, beam_for(way, wanted)) == pytest.approx(wanted)


def test_for_slow_protons_head_on_is_four_times_as_much() -> None:
    assert free_gev("headon", 1e-6) / free_gev("resting", 1e-6) == pytest.approx(4, rel=1e-5)
    ratios = [free_gev("headon", t) / free_gev("resting", t) for t in (0.1, 1, 10, 100, 1000)]
    assert ratios == sorted(ratios)


def test_at_high_energy_twice_the_beam_onto_a_resting_proton_brings_some_1_4_times() -> None:
    assert f"{free_gev('resting', LHC) / free_gev('resting', LHC / 2):.1f}" == "1.4"
    assert free_gev("resting", 10_000) / free_gev("resting", 5000) > math.sqrt(2)


def test_the_bevatron_could_make_an_antiproton() -> None:
    needed = beam_for("resting", engine.MADE_GEV["antiproton"])
    assert needed == pytest.approx(6 * M)
    assert f"{needed:.2f}" == "5.63"
    assert f"{beam_for('headon', engine.MADE_GEV['antiproton']):.2f}" == "0.94"
    assert figures(Setup("resting", 6.2)).made == 2


def test_the_lhcs_beam_onto_a_resting_proton_is_not_enough_for_a_higgs() -> None:
    needed = beam_for("resting", engine.MADE_GEV["higgs"])
    assert math.ceil(needed) == 8604 > LHC
    assert beam_for("headon", engine.MADE_GEV["higgs"]) == 62.6
    assert (figures(Setup("resting", LHC)).made, figures(Setup("headon", LHC)).made) == (4, 5)
    # The page's button: enough both ways.
    assert figures(Setup("resting", 8604)).made == figures(Setup("headon", 62.6)).made == 5


def test_every_sentence_of_the_status_line_has_its_setting() -> None:
    assert list(engine.MADE_GEV.values()) == sorted(engine.MADE_GEV.values())
    assert [figures(Setup("resting", t)).made for t in (0.1, 0.28, 6.2, 28, LHC, 10_000)] == [0, 1, 2, 3, 4, 5]


def test_half_the_tracks_lie_within_the_half_angle() -> None:
    assert f"{figures(Setup()).half_deg:.2f}" == "0.95"
    assert figures(Setup("headon", LHC)).half_deg == 90
    for beam in (0.1, 6.2, LHC):
        setup = Setup("resting", beam)
        assert sum(abs(t) < figures(setup).half_deg for t in tracks(setup)) == engine.TRACKS / 2


@pytest.mark.parametrize("beam", [0.1, 6.2, LHC])
def test_the_tracks_are_an_even_star_seen_from_outside(beam: float) -> None:
    beta = math.sqrt((beam + M) ** 2 - M**2) / (beam + 2 * M)
    gamma = 1 / math.sqrt(1 - beta**2)
    for i, seen in enumerate(tracks(Setup("resting", beam))):
        own = math.radians(15 + 30 * i)
        ahead, across = gamma * (math.cos(own) + beta), math.sin(own)
        # As fast as light in both frames: the energy grows by γ(1 + β·cos θ').
        assert math.hypot(ahead, across) == pytest.approx(gamma * (1 + beta * math.cos(own)))
        assert math.radians(seen) == pytest.approx(math.atan2(across, ahead), abs=1e-9)
    star = [(15 + 30 * i + 180) % 360 - 180 for i in range(12)]
    assert tracks(Setup("headon", beam)) == pytest.approx(star)


def test_two_bunches_of_160_billion_make_some_57_collisions() -> None:
    per_s, per_crossing = engine.lhc_meetings()
    assert f"{per_s / 1e9:.2f} {per_s / 1e9:.1f} {per_crossing:.0f}" == "1.56 1.6 57"
    assert engine.BUNCHES * engine.ROUNDS_S > 2.5e7
    assert f"{engine.CROSS_CM2:.2e}" == "7.81e-26"


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures(code: str) -> None:
    text = _words(code)
    comma = code in ("es", "fr", "it", "hu")
    for figure in ("0.938", "98.6", "13.6 TeV", "5.63", "0.94", "125.2", "62.6", "84.8"):
        assert (figure.replace(".", ",") if comma else figure) in text, figure
    for figure in ("111 GeV", "122", "57"):
        assert figure in text, figure
    assert {"zh": "15.6 亿", "de-CH": "1.56", "en": "1.56"}.get(code, "1,56") in text
    assert {"en": "14,500", "zh": "14500"}.get(code, "14 500") in text
    assert ("8,604" if code == "en" else "8604") in text
    words = json.loads(text)["experiments"]["collider"]
    for year in (BEVATRON_FROM, ANTIPROTON_FOUND):
        assert str(year) in words["model"]["slow"], year
    bunch = f"{BUNCH / 1e8:.0f} 亿" if code == "zh" else f"{BUNCH / 1e9:.0f} "
    assert bunch in words["model"]["rare"]
    enough = words["play"]["enough"]
    assert set(enough) == {"none", *engine.MADE_GEV}


def test_it_refuses_what_is_no_collision() -> None:
    with pytest.raises(ValueError, match="rests or comes head-on"):
        Setup("sideways", 1)
    for beam in (0.09, 10_001, math.nan):
        with pytest.raises(ValueError, match=r"0\.1 to 10000"):
            Setup("resting", beam)
    with pytest.raises(ValueError, match="above naught"):
        beam_for("headon", 0)


def test_the_checks_hold() -> None:
    shown = results("collider")
    assert [r.key for r in shown] == [c.key for c in checks.CASES]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in shown}
    assert f"{by_key['pion'].measured:.3f} {by_key['ninety'].measured:.0f}" == "0.280 94"
    assert f"{free_gev('resting', 4000):.1f}" == "84.8"
    assert [r.key for r in shown if r.derived] == ["match"]
