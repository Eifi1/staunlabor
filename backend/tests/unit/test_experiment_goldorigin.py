"""The way from iron to gold against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: that 197 nucleons end as gold in any density, and what one
neutron more makes of it; the times of the slow and the fast way and the waits; where the fast way stands when its neutrons
are gone, and how many of its nuclei had been seen; the share of gold that came slowly and what others find; the table's own
facts; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import element_origin as origin
from staunlabor.domain.experiments import origin_figures as figures

pytestmark = pytest.mark.unit

POWERS = [float(p) for p in range(6, 25)]
#: The share of the Sun's gold from the slow process in table 3 of Prantzos and others (arXiv 1911.02545): Sneden and
#: others 2008, Goriely 1999, Bisterzo and others 2014, their own.
OTHERS = (0.054, 0.021, 0.061, 0.058)


#: Mercury-198's share from the slow process, in the same table's column of Bisterzo and others (their table 1: 82.8 %).
MERCURY_SLOW = 0.828
#: The uncertainties of mercury-198's cross-section, 173 ± 15 mb (KADoNiS), and of Bisterzo's 6.1 ± 0.7 %.
MERCURY_ERROR_MB, BISTERZO_ERROR = 15, 0.7


def at(power: float = 7, caught: int = 141) -> origin.ShowerFigures:
    return figures(origin.Shower(power, caught))


def element(z: int) -> origin.Element:
    return origin.ELEMENTS[z - origin.IRON_Z]


def ends(power: float, caught: int) -> dict[str, float]:
    return {f"{element(e.z).symbol}-{e.z + e.n}": e.share for e in at(power, caught).ends}


def test_the_page_starts_in_an_old_star_and_ends_as_gold():
    assert origin.Shower() == origin.Shower(7, 141)
    f = at()
    assert f"{f.wait_s / origin.YEAR_S:.0f} {f.seconds / origin.YEAR_S:.0f}" == "132 18650"
    assert ends(7, 141) == pytest.approx({"Au-197": 1})
    # Platinum-197, one decay away from gold.
    assert (f.last_z, f.last_n, f.decays, f.unseen) == (78, 119, 1, 0)
    assert f"{f.last_half_life_s / 3600:.1f}" == "19.9"


def test_141_neutrons_make_gold_in_every_density():
    assert (origin.IRON_A + 141, 79 - origin.IRON_Z) == (197, 53)
    assert all(ends(p, 141) == pytest.approx({"Au-197": 1}) for p in POWERS)


def test_one_neutron_more_makes_mercury_slowly_and_platinum_fast():
    assert ends(7, 142)["Hg-198"] > 0.9999
    assert ends(24, 142) == pytest.approx({"Pt-198": 1})
    assert [f"{100 * ends(p, 142)['Hg-198']:.0f}" for p in (9, 10, 11, 12, 13)] == ["100", "98", "80", "29", "4"]
    shares = [ends(p, 142).get("Hg-198", 0) for p in POWERS]
    assert shares == sorted(shares, reverse=True)


def test_the_fast_way_takes_seconds_and_no_more_neutrons_make_it_faster():
    f = at(24)
    assert f"{f.wait_s * 1e9:.0f} {f.seconds:.1f}" == "42 4.4"
    # Lutetium-197 with 126 neutrons, eight decays from gold; 88 of the 195 places on the way unseen by 2020.
    assert (element(f.last_z).symbol, f.last_z, f.last_n, f.decays) == ("Lu", 71, 126, 8)
    assert f"{f.last_half_life_s:.1f}" == "0.1"
    assert (f.unseen, len(origin.track(origin.Shower(24, 141)).z)) == (88, 195)
    assert at(20).seconds / f.seconds == pytest.approx(1, abs=0.01)
    assert at(7).seconds / at(8).seconds == pytest.approx(10, rel=1e-3)


def test_nothing_is_lost_on_the_way():
    for power in (6, 11, 13.5, 24):
        for caught in range(0, 154, 9):
            shower = origin.Shower(power, caught)
            flow, track = origin.flow(shower), origin.track(shower)
            assert sum(e.share for e in flow.ends) == pytest.approx(1, abs=1e-8)
            assert all(e.z + e.n == 56 + caught for e in flow.ends)
            assert track.z[-1] == flow.ends[0].z
            assert track.z[track.last] + track.n[track.last] == 56 + caught
    assert origin.flow(origin.Shower(7, 0)).seconds == 0 and at(7, 0).last_half_life_s is None


def test_the_drawing_holds_every_place():
    cells = [c for p in POWERS for k in (0, 60, 141, 153) for c in origin.flow(origin.Shower(p, k)).cells]
    assert (min(c.z for c in cells), max(c.z for c in cells)) == (26, 83)
    assert (min(c.n for c in cells), max(c.n for c in cells)) == (30, 134)
    assert max(len(origin.track(origin.Shower(p, 153)).z) for p in POWERS) < 230


def test_the_table_has_its_nuclei():
    assert len(origin.ELEMENTS) == 58
    assert [element(z).symbol for z in (26, 79, 83)] == ["Fe", "Au", "Bi"]
    gold = element(79)
    # The only lasting gold has 118 neutrons; the next lives 2.7 days.
    assert [gold.first + i for i, t in enumerate(gold.half_lives_s) if math.isinf(t)] == [118]
    assert f"{gold.half_lives_s[1] / 86_400:.1f}" == "2.7"
    # Nickel holds 50 neutrons, tin 84, lutetium 126.
    assert [element(z).holds for z in (28, 50, 71)] == [50, 84, 126]


def test_about_one_atom_of_gold_in_fourteen_came_slowly():
    share = origin.slow_share()
    assert f"{100 * share:.1f} {1 / share:.0f}" == "7.0 14"
    assert f"{origin.MERCURY_MB * origin.MERCURY_ATOMS:.2f} {origin.GOLD_MB * origin.GOLD_ATOMS:.0f}" == "7.96 113"
    assert f"{origin.GOLD_MB / origin.MERCURY_MB:.1f}" == "3.4"
    assert f"{100 * min(OTHERS):.0f} {100 * max(OTHERS):.0f}" == "2 6"
    assert max(OTHERS) < share
    assert f"{100 * MERCURY_SLOW:.0f}" == "83"
    assert f"{100 * MERCURY_ERROR_MB / origin.MERCURY_MB:.0f} {100 * BISTERZO_ERROR / 6.1:.0f}" == "9 11"
    # Newer evaluations of gold on KADoNiS' page (611.6 and 614.1 mb) lower the estimate a little.
    assert [f"{100 * share * origin.GOLD_MB / mb:.1f}" for mb in (611.6, 614.1)] == ["6.7", "6.6"]


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"power": 5.9}, "per cm³ is 6 to 24"),
        ({"power": 24.1}, "per cm³ is 6 to 24"),
        ({"power": math.nan}, "per cm³ is 6 to 24"),
        ({"caught": -1}, "caught is 0 to 153"),
        ({"caught": 154}, "caught is 0 to 153"),
        ({"caught": 1.5}, "a whole one"),
    ],
)
def test_what_is_no_shower_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        origin.Shower(**change)


def test_the_checks_give_what_their_words_say():
    rows = {r.key: r for r in results("goldorigin")}
    assert all(r.deviation <= r.tolerance for r in rows.values())
    said = {key: f"{r.expected:.4g} {r.measured:.4g}" for key, r in rows.items()}
    assert said == {
        "gold": "100 100",
        "shadow": "100 100",
        "shell": "126 126",
        "slow_gold": "6.1 7.012",
        "wait": "132.3 132.3",
        "fork": "80.16 80.16",
    }
    assert f"{100 * (rows['slow_gold'].measured / 6.1 - 1):.0f}" == "15"
    # The steps: a neutron's speed, the captures a second, and at the fork the decays and captures a second.
    speed = 2.9979e10 * math.sqrt(60 / 939_565)
    assert f"{speed:.3g} {1e7 * 1e-25 * speed:.3g}" == "2.4e+08 2.4e-10"
    assert f"{math.log(2) / (19.8915 * 3600):.3g} {1e11 * 1e-25 * speed:.3g}" == "9.68e-06 2.4e-06"
