"""Which one is Bouba?, checked against Wikipedia's worked coin (14 heads or more in 20 throws), the survey's own words on what two guesses
apart give and on its lowest share (all sourced); by hand, from how many heads on twenty throws are beyond guessing, seven or more of eight
rounds, and three people who guess both words apart (derived).
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bouba_kiki as engine

_SURVEY_URL = "https://doi.org/10.1098/rstb.2020.0390"
_COIN = Source(
    cite="Wikipedia, “p-value”, §Testing the fairness of a coin",
    url="https://en.wikipedia.org/wiki/P-value",
    quote="the p-value of this result is the chance of a fair coin landing on heads at least 14 times out of 20 flips. […] "
    "1/2²⁰ [(20 over 14) + (20 over 15) + ⋯ + (20 over 20)] = 60 460 / 1 048 576 ≈ 0.058.",
)
_BINOMIAL = Source(
    cite="Wikipedia, “Binomial test”, §Usage",
    url="https://en.wikipedia.org/wiki/Binomial_test",
    quote="The formula of the binomial distribution gives the probability of those n samples instead producing k successes: "
    "Pr(X=k) = (n over k) π₀ᵏ (1−π₀)ⁿ⁻ᵏ",
)
_BASELINE = Source(
    cite="A. Ćwiek and others, “The bouba/kiki effect is robust across cultures and writing systems”, Phil. Trans. R. Soc. B 377 (2022), "
    "§3(d)",
    url=_SURVEY_URL,
    quote="This proportion was compared to a conservative baseline of one-half = 50%, assuming complete dependence of the two trials (even "
    "though chance-level would be one-quarter = 25% if the two trials were treated as independent).",
)
_LOWEST = Source(
    cite="A. Ćwiek and others, “The bouba/kiki effect is robust across cultures and writing systems”, Phil. Trans. R. Soc. B 377 (2022), "
    "§4(a)",
    url=_SURVEY_URL,
    quote="When analysed by individual languages, the descriptive percentages ranged from 100% (Swedish) to 36% (Romanian).",
)

_FOURTEEN = engine.Setup(people=20, matches=14)
_BOTH = engine.Setup(people=2, matches=2)
_ROMANIAN = engine.Setup(people=33, matches=12)
_FIFTEEN = engine.Setup(people=20, matches=15)
_SEVEN = engine.Setup(people=8, matches=7)
_THREE = engine.Setup(people=3, matches=3, chance=0.25)


def _lowest_share() -> float:
    return min(language.share_pct for language in engine.survey(0.5).languages)


CASES: tuple[Case, ...] = (
    Case(
        key="coin",
        unit="%",
        expected=lambda: 100 * 60_460 / 1_048_576,
        measured=lambda: engine.figures(_FOURTEEN).guessing_pct,
        tolerance=1e-9,
        sources=(_COIN,),
        setting=dict(asdict(_FOURTEEN)),
    ),
    Case(
        key="apart",
        unit="%",
        expected=lambda: 25.0,
        measured=lambda: engine.figures(_BOTH).guessing_pct,
        tolerance=1e-9,
        sources=(_BASELINE,),
        setting=dict(asdict(_BOTH)),
    ),
    Case(
        key="lowest",
        unit="%",
        expected=lambda: 36.0,
        measured=_lowest_share,
        # The paper gives whole per cent: half of one on 36.
        tolerance=0.014,
        sources=(_LOWEST,),
        setting=dict(asdict(_ROMANIAN)),
    ),
    Case(
        key="limit",
        unit="",
        expected=lambda: 15.0,
        measured=lambda: float(engine.figures(_FIFTEEN).needed),
        tolerance=1e-9,
        sources=(_COIN,),
        setting=dict(asdict(_FIFTEEN)),
        derived=True,
    ),
    Case(
        key="seven",
        unit="%",
        expected=lambda: 100 * 9 / 256,
        measured=lambda: engine.figures(_SEVEN).guessing_pct,
        tolerance=1e-9,
        sources=(_BINOMIAL,),
        setting=dict(asdict(_SEVEN)),
        derived=True,
    ),
    Case(
        key="three",
        unit="%",
        expected=lambda: 100 / 64,
        measured=lambda: engine.figures(_THREE).guessing_pct,
        tolerance=1e-9,
        sources=(_BASELINE, _BINOMIAL),
        setting=dict(asdict(_THREE)),
        derived=True,
    ),
)
