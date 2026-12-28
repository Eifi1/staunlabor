"""Two mirrors in empty space (the page ``emptyforce``): the figures its texts state, the metals' integral against a sum of its own and
the source's laws, the status line's cases, the refusals and the check cases."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import emptyforce as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import casimir_force as e
from staunlabor.domain.experiments.casimir_force import Setup, figures, kept, perfect_pa

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/emptyforce"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def _summed(plasma_nm: float, gap_nm: float, steps_k: int = 1200, steps_u: int = 160) -> float:
    """Lambrecht and Reynaud's integral by the midpoint rule, their reflection written out with the permittivity."""
    w = 2 * math.pi * gap_nm / plasma_nm
    total = 0.0
    for i in range(steps_k):
        k = (i + 0.5) * 20 / steps_k
        r = math.sqrt(k * k + w * w)
        for j in range(steps_u):
            omega = k * (j + 0.5) / steps_u
            eps = 1 + w * w / omega**2
            for wave in ((r - k) / (r + k), (r - eps * k) / (r + eps * k)):
                total += k * k * wave**2 / (math.exp(2 * k) - wave**2) * (k / steps_u) * (20 / steps_k)
    return 120 / math.pi**4 * total


def test_the_page_starts_with_perfect_mirrors_at_a_micrometre() -> None:
    assert Setup() == Setup("perfect", 1000.0, 100.0)
    shown = figures(Setup())
    assert f"{1e3 * shown.pressure_pa:.2f} {1e6 * shown.force_n:.2f}" == "1.30 0.13"
    assert not shown.holds
    assert shown.longest_nm == 2000


def test_the_force_grows_with_the_fourth_power() -> None:
    at = {gap: figures(Setup(gap_nm=gap)) for gap in (10.0, 50.0, 100.0, 1000.0)}
    assert at[50.0].pressure_pa / at[100.0].pressure_pa == pytest.approx(16)
    assert at[100.0].pressure_pa / at[1000.0].pressure_pa == pytest.approx(10_000)
    assert f"{at[100.0].pressure_pa:.0f} {at[10.0].pressure_pa / 1000:.0f} {at[10.0].air_share:.2f}" == "13 130 1.28"
    # π²ħc/240, as the page writes it, is πhc/480, as the engine does.
    hbar = e.PLANCK_J_S / (2 * math.pi)
    assert math.pi**2 * hbar * e.LIGHT_M_S / 240 / 1e-6**4 == pytest.approx(perfect_pa(1000.0))


def test_gold_breaks_the_rule_of_sixteen() -> None:
    near, far = figures(Setup("gold", 50.0)), figures(Setup("gold", 100.0))
    assert f"{near.pressure_pa / far.pressure_pa:.1f}" == "10.3"
    closest = figures(Setup("gold", 10.0))
    assert f"{100 * closest.kept:.0f} {closest.air_share:.1f}" == "8 0.1"


@pytest.mark.parametrize(
    ("metal", "gap"), [("gold", 10.0), ("gold", 100.0), ("aluminium", 700.0), ("aluminium", 3000.0)]
)
def test_the_metals_share_is_the_sources_integral(metal: str, gap: float) -> None:
    assert kept(metal, gap) == pytest.approx(_summed(e.PLASMA_NM[metal], gap), rel=1e-4)


def test_twice_as_many_nodes_change_less_than_a_millionth(monkeypatch: pytest.MonkeyPatch) -> None:
    places = [(metal, gap) for metal in e.PLASMA_NM for gap in (10.0, 30.0, 100.0, 300.0, 1000.0, 3000.0)]
    before = [kept(*place) for place in places]
    monkeypatch.setattr(e, "NODES_K", 48)
    monkeypatch.setattr(e, "NODES_U", 24)
    assert [kept(*place) for place in places] == pytest.approx(before, rel=1e-6)


def test_the_share_rises_with_the_gap_and_aluminium_keeps_more() -> None:
    gaps = [10 * 300 ** (i / 30) for i in range(31)]
    for metal in e.PLASMA_NM:
        shares = [kept(metal, gap) for gap in gaps]
        assert shares == sorted(shares) and shares[0] > 0 and shares[-1] < 1
    assert all(kept("aluminium", gap) > kept("gold", gap) for gap in gaps)


def test_the_model_against_the_sources_optical_data() -> None:
    off = {(metal, gap): kept(metal, gap) / share - 1 for metal, row in e.OPTICAL.items() for gap, share in row}
    assert f"{100 * kept('gold', 100.0):.0f} {100 * dict(e.OPTICAL['gold'])[100.0]:.0f}" == "45 48"
    assert f"{100 * off['gold', 100.0]:.0f}" == "-7"
    # The model is furthest off at the closest gap, and good to about a per cent beyond.
    assert all(abs(value) < (0.08 if gap == 100 else 0.012) for (_, gap), value in off.items())


def test_a_slab_hangs_up_to_these_gaps() -> None:
    hold = {(m, t): figures(Setup(m, 1000.0, t)).hold_nm for m in ("perfect", "gold") for t in (100.0, 1000.0)}
    assert {key: f"{gap:.0f}" for key, gap in hold.items()} == {
        ("perfect", 100.0): "154",
        ("perfect", 1000.0): "87",
        ("gold", 100.0): "131",
        ("gold", 1000.0): "67",
    }
    assert f"{figures(Setup(thick_um=1000.0)).weight_pa:.2f}" == "22.84"


@pytest.mark.parametrize("mirror", e.MIRRORS)
@pytest.mark.parametrize("thick", [1.0, 100.0, 10_000.0])
def test_the_balance_is_found_within_the_page_and_tips_either_way(mirror: str, thick: float) -> None:
    gap = figures(Setup(mirror, 1000.0, thick)).hold_nm
    assert e.GAP_NM[0] < gap < e.GAP_NM[1]
    at = figures(Setup(mirror, gap, thick))
    assert at.holds and at.times == pytest.approx(1)
    assert figures(Setup(mirror, gap * 0.99, thick)).times > 1 > figures(Setup(mirror, gap * 1.01, thick)).times
    # To a tenth of a nanometre, as the slider writes it, it still counts as equal (half a per cent).
    assert figures(Setup(mirror, round(gap, 1), thick)).times == pytest.approx(1, abs=0.005)


def test_what_the_measurements_say() -> None:
    assert "(1.22 ± 0.18)" in checks._MEASURED.quote
    assert f"{checks._KC_MEASURED / 1e-6**4 * 1000:.2f}" == "1.22"
    assert abs(perfect_pa(1000.0) * 1000 - 1.22) < 0.18
    # Gold plates differ from perfect ones by less than the measurement can tell.
    assert 1 - kept("gold", 1000.0) < 0.18 / 1.22


def test_the_sources_droplet_is_too_heavy() -> None:
    droplet = math.pi / 6 * 0.5e-3**3 * 1000 * e.G0
    assert droplet / figures(Setup()).force_n == pytest.approx(5, abs=0.1)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"mirror": "wood"}, "no such mirror"),
        ({"gap_nm": 9.0}, "10 to 3000"),
        ({"gap_nm": 3001.0}, "10 to 3000"),
        ({"gap_nm": math.nan}, "10 to 3000"),
        ({"thick_um": 0.5}, "1 to 10000"),
        ({"thick_um": 10_001.0}, "1 to 10000"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Setup(**change)


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("emptyforce")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["hanging"]
    assert f"{1e6 * held['micron'].measured:.2f}" == "0.13"
    assert f"{held['atmosphere'].measured / e.AIR_PA:.2f}" == "1.28"
    assert f"{1000 * held['measured'].measured:.2f} {100 * held['measured'].tolerance:.0f}" == "1.30 15"
    assert (
        f"{100 * held['gold'].measured:.0f} {held['far'].measured:.3f} {held['hanging'].measured:.1f}"
        == "81 0.970 86.9"
    )


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " "))
    page = words["experiments"]["emptyforce"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    has(page["model"]["intro"], "1948")
    has(page["model"]["numbers"], "1.30 mPa", "0.13 µN", "13 Pa", "130 kPa", "1.28")
    has(page["model"]["hanging_numbers"], "0.1 mm", "154 nm", "87 nm", "131 nm", "67 nm")
    has(page["model"]["measured"], "1997", "5", "2002", "0.5", "3 µm", "1.22 mPa", "0.18", "1.30")
    has(page["model"]["two_ways"], "2005")
    has(page["computed"]["metal"], "107 nm", "136 nm")
    has(page["computed"]["nodes"], str(e.NODES_K), str(e.NODES_U), str(e.HALVINGS))
    has(page["sweet"]["answer"], "16")
    has(page["sweet"]["metals"], "10.3", "8", "10 nm")
    has(page["trick"]["caption"], "45", "48", "100 nm")
