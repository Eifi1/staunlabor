"""The flu in the boarding school, checked: the most ill at once against German
Wikipedia's ``I_max`` from the first integral; the immune share at the top
against the herd immunity threshold ``1 − 1/R₀``; the boys never ill with half
the school vaccinated against English Wikipedia's final size in Lambert's
``W``; the first doubling against the early growth rate ``A = α·γ`` (German
Wikipedia, for the start only); the boys in bed on 27 January against the 298
counted; and the boys ever ill against the "close to 730" that M. Y. Li gives
the textbooks' fits.

The task's references were written from memory. Kermack and McKendrick (1927)
were not read: the Royal Society's server refuses automated readers, and
Crossref gave only the citation. The *British Medical Journal*'s note was not
read either (the BMJ refuses, both PubMed Centrals ask for a browser check):
its numbers come through Grinsztajn et al.'s Stan case study, which prints the
first six days, and the R package *outbreaks*. Murray's *Mathematical Biology*
was not reachable; the page names no fit of his.

What is measured is the engine's :func:`~staunlabor.domain.experiments.epidemic_sir.run`
and :func:`~staunlabor.domain.experiments.epidemic_sir.figures`, the numbers
the page shows through its port (``simulate/epidemic.ts``, held to the engine
by ``engine-cases.json``). The expected values are the sources' formulas worked
by hand, the school's numbers written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import epidemic_sir as engine

_URL_EN = "https://en.wikipedia.org/wiki/Compartmental_models_(epidemiology)"
_URL_DE = "https://de.wikipedia.org/wiki/SIR-Modell"
_URL_STAN = "https://mc-stan.org/learn-stan/case-studies/boarding_school_case_study.html"
_CITE_STAN = (
    "L. Grinsztajn, E. Semenova, C. C. Margossian, J. Riou, “Bayesian workflow for disease transmission modeling in "
    "Stan”, Statistics in Medicine 40 (2021) 6209–6234 (doi:10.1002/sim.9164), as the Stan case study"
)

_SIR = Source(
    cite="Wikipedia, “Compartmental models (epidemiology)”, §The SIR model without birth and death",
    url=_URL_EN,
    quote="dS/dt = −(β/N) I S, dI/dt = (β/N) I S − γ I, dR/dt = γ I, where S is the stock of susceptible population "
    "in unit number of people, I is the stock of infected in unit number of people, R is the stock of removed "
    "population (either by death or recovery) in unit number of people, and N is the sum of these three in unit "
    "number of people. … R₀ = β/γ, the so-called basic reproduction number",
)
_FIRST_INTEGRAL = Source(
    cite="Wikipedia (de), “SIR-Modell”, §Maximale Zahl der Infizierten",
    url=_URL_DE,
    quote="I(t) + S(t) − ρ ln S(t) = I₀ + S₀ − ρ ln S₀ = const. … Die maximale Zahl der Infizierten ergibt sich "
    "offensichtlich für S₀ ≥ ρ und bei S(t) = ρ. Mit der obigen Gleichung ergibt sich unter Annahme von R(0) = 0: "
    "I_max = −ρ + ρ ln(ρ) + I₀ + S₀ − ρ ln S₀ = N − ρ + ρ ln(ρ/S₀)",
)
_RHO = Source(
    cite="Wikipedia (de), “SIR-Modell”, §Basisreproduktionszahl und Verlauf einer Epidemie",
    url=_URL_DE,
    quote="Das Wachstum der Infizierten nimmt ab (Abflauen bzw. Ende der Epidemie), falls S den Wert ρ = N/R₀ "
    "unterschreitet.",
)
_HERD = Source(
    cite="Wikipedia, “Herd immunity”, §Theoretical basis",
    url="https://en.wikipedia.org/wiki/Herd_immunity",
    quote="p_c = 1 − 1/R₀. With p being by itself on the left side of the equation, it can be renamed as p_c, "
    "representing the critical proportion of the population needed to be immune to stop the transmission of "
    "disease, which is the same as the HIT.",
)
_FINAL = Source(
    cite="Wikipedia, “Compartmental models (epidemiology)”, §The SIR model without birth and death",
    url=_URL_EN,
    quote="s∞ = 1 − r∞ = s₀ e^{−R₀(r∞ − r₀)} (note that the infectious compartment empties in this limit). This "
    "transcendental equation has a solution in terms of the Lambert W function, namely s∞ = 1 − r∞ = "
    "−R₀⁻¹ W(−s₀ R₀ e^{−R₀(1−r₀)}). … The epidemic does not typically end because of a complete lack of "
    "susceptible individuals.",
)
_GROWTH = Source(
    cite="Wikipedia (de), “SIR-Modell”, §Näherungen: Reduziere Zahl der Parameter",
    url=_URL_DE,
    quote="Diese drei Parameter sind also A = αγ (bei dem anfänglich exponentiellen Wachstum entspricht A = ln 2/t_d "
    "mit t_d der Verdopplungszeit) … Setzt man I₀ = 0 und S₀ > ρ erhält man α = S₀/ρ − 1",
)
_SCHOOL = Source(
    cite=_CITE_STAN + ", §1 Simple SIR, Data",
    url=_URL_STAN,
    quote="There were 763 male students who were mostly full boarders and 512 of them became ill. The outbreak lasted "
    "from the 22nd of January to the 4th of February. It is reported that one infected boy started the epidemic, "
    "which spread rapidly in the relatively closed community of the boarding school. … ##         date in_bed "
    "convalescent … ## 6 1978-01-27    298           17",
)
_SET_UP = Source(
    cite=_CITE_STAN + ", §Fitting the model in R",
    url=_URL_STAN,
    quote="t0 = 0 … #initial conditions i0 <- 1 s0 <- N - i0 r0 <- 0",
)
_LI = Source(
    cite="M. Y. Li, “An Epidemic Enigma: Challenges in Modeling the Influenza Epidemic in a Boarding School”, "
    "abstract, Canadian Mathematical Society Summer Meeting, Ottawa, June 2023",
    url="https://www2.cms.math.ca/Reunions/ete23/abs/pdf/mmi-ml.pdf",
    quote="What the modeling examples failed to check is that the final size, which is the total number or "
    "percentage of infected people during the epidemic, predicted by the calibrated models (close to 730 students "
    "or 96%) hugely overestimated the final size given in the BMJ paper (512 students or 67%).",
)
_AVILOV = Source(
    cite="K. K. Avilov, Q. Li, L. Lin, H. Demirhan, L. Stone, D. He, “The 1978 English boarding school influenza "
    "outbreak: where the classic SEIR model fails”, J. R. Soc. Interface 21 (2024) 20240394, read from the accepted "
    "version at the Hong Kong Polytechnic University",
    url="https://doi.org/10.1098/rsif.2024.0394",
    quote="SIR and SEIR models with a completely naïve starting population (R_{t=0} = 0, the typical approach) fail "
    "to approximate the attack rate: they converge to a nearly-100% attack rate",
)

#: The school and the page's fit, written out again by hand.
_N = 763
_S0 = 762
_I0 = 1
_R0 = 3.77
_DAYS = 2.26
#: The case with half the other boys vaccinated.
_HALF = 0.5
#: The day the boys in bed are compared, 27 January (day 0 is 21 January), and their count.
_DAY = 6
_BED = 298

_PAGE = engine.Outbreak()
_VACCINATED = engine.Outbreak(vaccinated=_HALF)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the school's fit, nobody vaccinated, and
    what the case changes."""
    out: dict[str, float | str] = {"r0": _R0, "days_ill": _DAYS, "vaccinated": 0.0}
    out.update(values)
    return out


def _peak_by_hand() -> float:
    """``I_max = N − ρ + ρ·ln(ρ/S₀)``, ``ρ = N/R₀``."""
    rho = _N / _R0
    return _N - rho + rho * math.log(rho / _S0)


def _lambert_w(x: float) -> float:
    """The principal branch of Lambert's ``W`` for ``−1/e < x < 0``: ``w·e^w = x``
    by Newton's rule from ``w = x``, until it stands still."""
    w = x
    for _ in range(100):
        step = (w * math.exp(w) - x) / (math.exp(w) * (w + 1))
        w -= step
        if abs(step) < 1e-16:
            break
    return w


def _never_by_hand() -> float:
    """``s∞ = −W(−s₀·R₀·e^{−R₀·(1 − r₀)})/R₀`` with half the other boys vaccinated."""
    s0 = _S0 * (1 - _HALF) / _N
    r0 = _S0 * _HALF / _N
    return -_lambert_w(-s0 * _R0 * math.exp(-_R0 * (1 - r0))) / _R0


def _doubling_by_hand() -> float:
    """``t_d = ln 2/A``, ``A = α·γ``, ``α = S₀/ρ − 1``, ``γ = 1/D``."""
    alpha = _S0 / (_N / _R0) - 1
    return math.log(2) / (alpha / _DAYS)


CASES: tuple[Case, ...] = (
    Case(
        key="peak",
        unit="",
        # ρ = 763/3.77 = 202.39; 763 − 202.39 + 202.39·ln(202.39/762) = 292.3 boys at once.
        expected=_peak_by_hand,
        measured=lambda: engine.run(_PAGE).peak.ill,
        # Runge–Kutta every hundredth of a day and a parabola through three steps: some 10⁻⁹.
        tolerance=1e-7,
        sources=(_FIRST_INTEGRAL, _SIR),
        setting=_setting(),
    ),
    Case(
        key="threshold",
        unit="",
        # 1 − 1/3.77 = 0.7347: the wave turns where 73.5 % can no longer catch it.
        expected=lambda: 1 - 1 / _R0,
        measured=lambda: 1 - engine.run(_PAGE).peak.susceptible / engine.BOYS,
        # The top placed between steps a hundredth of a day apart, where S falls
        # by more than a boy a step: its S some 10⁻⁶ off.
        tolerance=1e-5,
        sources=(_RHO, _HERD, _SIR),
        setting=_setting(),
    ),
    Case(
        key="final",
        unit="",
        # Half the other boys vaccinated: 11.8 % of the school never ill, 90 boys.
        expected=_never_by_hand,
        measured=lambda: engine.run(_VACCINATED).never / engine.BOYS,
        # The run stops where a millionth of a boy is still ill: some 10⁻⁸.
        tolerance=1e-6,
        sources=(_FINAL, _SIR),
        setting=_setting(vaccinated=_HALF),
    ),
    Case(
        key="doubling",
        unit="d",
        # ln 2/((762/202.39 − 1)/2.26) = 0.567 days for the first boy to become two.
        expected=_doubling_by_hand,
        measured=lambda: engine.figures(_PAGE).doubled_d or 0.0,
        # The source's rate holds while nobody but the first is immune; his own
        # infections thin the susceptible a little before he is two: 0.1 % off.
        tolerance=0.01,
        sources=(_GROWTH, _SIR),
        setting=_setting(),
    ),
    Case(
        key="school",
        unit="",
        # 298 in bed on 27 January; the fit's 286.9.
        expected=lambda: float(_BED),
        measured=lambda: engine.run(_PAGE).ill[_DAY * engine.SAMPLE_EVERY],
        # The fit misses the fourteen counts by 17.2 boys on average, 6 % of 298.
        tolerance=0.06,
        sources=(_SCHOOL, _SET_UP),
        setting=_setting(),
    ),
    Case(
        key="textbook",
        unit="",
        # The fit has 744 of the 763 ill in the end: "close to 730".
        expected=lambda: 730.0,
        measured=lambda: engine.figures(_PAGE).caught,
        # "Close to" is no figure, and the textbooks fit other copies of the
        # counts from other starts: 1.9 % off, allowed 3 %.
        tolerance=0.03,
        sources=(_LI, _AVILOV),
        setting=_setting(),
    ),
)
