"""The sensor that noticed nothing: every figure the page's words state, the chain against the sources' closed formulas, the
photons drawn against their shares, the bounds."""

import json
import math
from collections import Counter
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.bombtest import CASES
from staunlabor.domain.experiments import quantum_bomb as engine
from staunlabor.domain.experiments.quantum_bomb import Setup

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/bombtest"
CHAINS = range(engine.SPLITTERS[0], engine.SPLITTERS[1] + 1)
FIRST_SEED = 284


def shown(splitters: int, loss_pct: float = 0.0, way: str = "sensor") -> engine.Figures:
    return engine.figures(Setup(way, splitters, loss_pct))


def efficiency(splitters: int, loss_pct: float = 0.0) -> float:
    share = shown(splitters, loss_pct).efficiency
    assert share is not None
    return share


def percent(share: float, digits: int = 0) -> float:
    return round(100 * share, digits)


@pytest.mark.parametrize("splitters", [2, 3, 6, 17, 32, 50])
@pytest.mark.parametrize("loss_pct", [0.0, 0.5, 5.0, 10.0])
def test_the_way_stepped_splitter_by_splitter_is_the_pages_formulas(splitters: int, loss_pct: float) -> None:
    figures = shown(splitters, loss_pct)
    kept = 1 - loss_pct / 100
    crossing = math.sin(math.radians(90 / splitters)) ** 2
    stay = 1 - crossing
    assert figures.crossing == pytest.approx(crossing, rel=1e-12)
    assert figures.dark == pytest.approx(kept ** (splitters - 1) * stay**splitters, rel=1e-12)
    swallowed = crossing * sum((kept * stay) ** (k - 1) for k in range(1, splitters))
    assert figures.swallowed == pytest.approx(swallowed, rel=1e-12)
    assert figures.efficiency == pytest.approx(figures.dark / (figures.dark + swallowed), rel=1e-12)


@pytest.mark.parametrize("way", engine.WAYS)
@pytest.mark.parametrize("splitters", [2, 7, 50])
@pytest.mark.parametrize("loss_pct", [0.0, 2.5, 10.0])
def test_every_photon_ends_somewhere(way: str, splitters: int, loss_pct: float) -> None:
    figures = shown(splitters, loss_pct, way)
    assert figures.dark + figures.bright + figures.swallowed + figures.lost == pytest.approx(1, abs=1e-12)


@pytest.mark.parametrize("splitters", CHAINS)
def test_with_nothing_in_the_way_the_dark_detector_never_clicks(splitters: int) -> None:
    assert shown(splitters, 0.0, "empty").bright == pytest.approx(1, abs=1e-12)
    for loss_pct in (0.0, 10.0):
        figures = shown(splitters, loss_pct, "empty")
        assert figures.dark < engine.ROUNDING
        assert figures.swallowed == 0
        assert figures.efficiency is None
        assert all(fate.end != "dark" for fate in engine.fates(Setup("empty", splitters, loss_pct), 1))


def test_the_photon_turns_step_by_step_into_the_lower_track() -> None:
    way = engine.course(Setup("empty", 6))
    for k, passage in enumerate(way.passages, start=1):
        assert passage.lower == pytest.approx(math.sin(math.radians(15 * k)) ** 2, abs=1e-12)
        assert passage.upper + passage.lower == pytest.approx(1, abs=1e-12)


def test_the_words_on_two_splitters() -> None:
    two = shown(2)
    assert (two.dark, two.bright, two.swallowed) == pytest.approx((1 / 4, 1 / 4, 1 / 2))
    assert two.crossing == pytest.approx(1 / 2)
    assert efficiency(2) == pytest.approx(1 / 3)


def test_two_unequal_splitters_reach_almost_a_half() -> None:
    """Elitzur and Vaidman's equation 12: the dark click has a²b², the sensor b², with a² + b² = 1."""
    shares = [stay * (1 - stay) / (stay * (1 - stay) + (1 - stay)) for stay in (0.5, 0.9, 0.99, 0.9999)]
    assert shares == sorted(shares)
    assert shares[0] == pytest.approx(1 / 3)
    assert 0.4999 < shares[-1] < 0.5


def test_the_words_on_many_splitters() -> None:
    assert percent(shown(50).crossing, 1) == 0.1
    assert percent(shown(20).dark) == 88
    assert percent(shown(6).dark, 1) == 66.0
    assert percent(efficiency(20)) == 89
    assert percent(efficiency(50)) == 95
    lossless = [efficiency(n) for n in CHAINS]
    assert lossless == sorted(lossless)


def test_a_loss_gives_the_number_of_splitters_a_best_value() -> None:
    assert max(CHAINS, key=lambda n: efficiency(n, 5.0)) == 32
    assert percent(efficiency(32, 5.0), 1) == 83.5
    assert efficiency(50, 5.0) < efficiency(32, 5.0)


def test_the_limit_of_two_splitters_is_passed_from_four_on() -> None:
    assert efficiency(3) < 0.5 < efficiency(4)


def test_what_was_measured_stands_in_the_source_and_in_all_seven_languages() -> None:
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    for value in ("74.4 ± 1.2%", "62.9 ± 1.3%"):
        assert value in quotes
        for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
            words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["bombtest"]
            real = words["sweet"]["real"].replace("\u00a0", " ").replace(",", ".")
            assert value.removesuffix("%") in real, code


@pytest.mark.parametrize("setup", [Setup(), Setup("sensor", 6, 5.0), Setup("sensor", 50, 1.0), Setup("empty", 6, 5.0)])
def test_the_photons_drawn_end_as_often_as_the_model_says(setup: Setup) -> None:
    counts = Counter(fate.end for seed in range(10) for fate in engine.fates(setup, seed))
    sent = 10 * engine.PHOTONS
    figures = engine.figures(setup)
    for end in ("dark", "bright", "swallowed", "lost"):
        share = getattr(figures, end)
        # Four standard deviations, and one photon.
        assert abs(counts[end] - sent * share) <= 4 * math.sqrt(sent * share * (1 - share)) + 1


def test_a_photon_ends_on_a_passage_or_behind_the_last_splitter() -> None:
    for fate in engine.fates(Setup("sensor", 6, 5.0), 3):
        if fate.end in ("dark", "bright"):
            assert fate.splitter == 6
        else:
            assert 1 <= fate.splitter <= 5


def test_the_pages_first_photons() -> None:
    first = [fate.end for fate in engine.fates(Setup(), FIRST_SEED)]
    assert first[:3] == ["swallowed", "dark", "bright"]
    assert Counter(first[:100]) == {"dark": 26, "bright": 25, "swallowed": 49}


@pytest.mark.parametrize(
    "change",
    [{"way": "bomb"}, {"splitters": 1}, {"splitters": 51}, {"splitters": 2.5}, {"loss_pct": -0.1}, {"loss_pct": 10.1}],
)
def test_a_setup_out_of_bounds_is_refused(change: dict[str, object]) -> None:
    with pytest.raises(ValueError, match=r"one of|whole number|percent"):
        Setup(**change)  # type: ignore[arg-type]


def test_a_loss_or_a_seed_that_is_no_number_is_refused() -> None:
    with pytest.raises(ValueError, match="percent"):
        Setup(loss_pct=math.nan)
    for seed in (-1, 2**32, 0.5):
        with pytest.raises(ValueError, match="32 bits"):
            engine.fates(Setup(), seed)  # type: ignore[arg-type]


def test_the_checks_hold() -> None:
    found = {result.key: result for result in results("bombtest")}
    assert list(found) == ["quarter", "half", "third", "six", "empty", "loss"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert found["loss"].expected == pytest.approx(0.835, abs=5e-4)
    assert found["six"].expected == pytest.approx(0.660, abs=5e-4)
