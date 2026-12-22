"""The flu in the boarding school: one boy brings it, most of the school falls
ill within a week, then it stops, and some never catch it at all.

**The school.** In January 1978 influenza A/H1N1 went through a boys' boarding
school in the north of England: 763 boys, 512 of them confined to bed at some
time, the outbreak counted from 22 January to 4 February and started, as is
reported, by one boy (the *British Medical Journal*'s anonymous note
"Influenza in a boarding school", 4 March 1978, p. 587, in its "News and
Notes", 1 (6112), 586–590; read here through its reproductions: Grinsztajn,
Semenova, Margossian and Riou, "Bayesian workflow for disease transmission
modeling in Stan", *Statistics in Medicine* 40 (2021) 6209, as the Stan case
study; the R package *outbreaks*, ``influenza_england_1978_school``, its daily
numbers in bed digitised from the note's figure, after De Vries et al. 2006;
the R package *epimdr*'s ``flu``; and Avilov et al., *J. R. Soc. Interface* 21
(2024) 20240394). The note itself was not read: the BMJ and both PubMed
Centrals refuse automated readers.

**The model** (:func:`slopes`). Kermack and McKendrick's (1927) special case,
as English Wikipedia's "Compartmental models (epidemiology)" writes it: the
susceptible ``S``, the infectious ``I`` and the removed ``R``, ``N = S + I + R``,
``dS/dt = −β·S·I/N``, ``dI/dt = β·S·I/N − γ·I``, ``dR/dt = γ·I``, with
``R₀ = β/γ`` and ``γ = 1/D`` for a boy infectious for ``D`` days on average.
The visitor sets ``R₀`` and ``D``; ``β = R₀/D``. One boy is ill at the start;
a share of the other 762 may be vaccinated, immune from the start (in ``R``).
The boys in bed are taken as ``I``, as the case study and the textbooks take
them.

**The run** (:func:`run`). Classical Runge–Kutta every hundredth of a day
over ``S`` and ``I`` (``R`` is what is left of ``N``), a sample every tenth of a
day, until a millionth of a boy is ill but at least the school's fortnight;
never past a year. The peak is the vertex of a parabola through the three
steps around the largest ``I``, its ``S`` read off the same three steps; the
first doubling is placed between two steps on the logarithm of ``I``.

**What the run shows** (Wikipedia, "Compartmental models (epidemiology)"; German
Wikipedia, "SIR-Modell"; "Herd immunity"). ``dI/dt = (R₀·S/N − 1)·γ·I``: the
ill grow while more than ``N/R₀`` can still catch it, and the wave turns
where the immune share reaches ``1 − 1/R₀``, the herd immunity threshold.
Past it each ill boy passes it on to fewer than one, and the wave dies out
while some are still susceptible, ``s∞ = s₀·e^{−R₀·(r∞ − r₀)}``
(:func:`final_share`, halved in its bracket): "es [mangelt] am Ende einer
Epidemie weniger an Suszeptiblen als eher an Infizierten".

**The school's fit** (:data:`SCHOOL_R0`, :data:`SCHOOL_DAYS`). One boy ill on
21 January (day 0) and the counts in bed from day 1, as the case study sets
it up; ``R₀`` and ``D`` on a grid of hundredths, the least squares of the
fourteen counts against ``I``: 3.77 and 2.26 days, 17.2 boys off on average.
The case study's Bayesian fit of the same counts (negative binomial errors)
has ``R₀`` 3.23, 2.75 to 3.84.

**What it leaves out.** Who meets whom: every boy meets every other alike
(the school had a junior house and ten houses of about sixty); the days a boy
carries the flu before he is infectious; a time in bed that is not an
exponential spread; that the boys in bed were taken out of the school's life
and the ones still about passed it on; boys immune before, or ill without
being put to bed. The model, fitted to the beds, has nearly all the school
fall ill, 744 of 763; the school counted 512 (M. Y. Li's "epidemic enigma",
2023; Avilov et al. 2024 fit both with a model of six stages and some 249
boys immune from the start). Chance: one boy may recover before he passes it
on, which the deterministic model cannot.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: N: the school's boys, and the one who brings the flu.
BOYS = 763
FIRST_ILL = 1.0
#: The boys the school counted as ill, confined to bed at some time.
COUNTED_ILL = 512
#: The boys in bed each day from 22 January to 4 February 1978 (days 1 to 14),
#: as the R package *outbreaks* has them from the note's figure.
IN_BED = (3, 8, 26, 76, 225, 298, 258, 233, 189, 128, 68, 29, 14, 4)

#: The least-squares fit of the counts in bed, on a grid of hundredths.
SCHOOL_R0 = 3.77
SCHOOL_DAYS = 2.26

#: The step and the samples: a hundredth of a day, a sample every tenth.
STEP_D = 0.01
SAMPLE_EVERY = 10
#: The run ends where fewer than a millionth of a boy is ill, not before the
#: school's fortnight, never after a year.
END_ILL = 1e-6
SCHOOL_D = 14
MOST_D = 365
#: "Over": fewer than half a boy ill, after the peak.
OVER_ILL = 0.5

#: The bounds of what the engine computes.
LEAST_R0 = 0.1
MOST_R0 = 20.0
LEAST_DAYS = 0.5
MOST_DAYS = 30.0
#: Halvings of the final size's bracket: past a double's last digit.
HALVINGS = 80


@dataclass(frozen=True)
class Outbreak:
    #: R₀: how many a boy infects while all can catch it.
    r0: float = SCHOOL_R0
    #: D: how many days a boy is infectious, on average; γ = 1/D.
    days_ill: float = SCHOOL_DAYS
    #: The share of the other 762 boys vaccinated, immune from the start.
    vaccinated: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.r0) and LEAST_R0 <= self.r0 <= MOST_R0):
            raise ValueError(f"R₀ is {LEAST_R0:g} to {MOST_R0:g}")
        if not (math.isfinite(self.days_ill) and LEAST_DAYS <= self.days_ill <= MOST_DAYS):
            raise ValueError(f"a boy is infectious for {LEAST_DAYS:g} to {MOST_DAYS:g} days")
        if not (math.isfinite(self.vaccinated) and 0 <= self.vaccinated <= 1):
            raise ValueError("the vaccinated share is naught to one")


def beta_per_day(o: Outbreak) -> float:
    """``β = R₀/D``: the infectious contacts a boy makes a day."""
    return o.r0 / o.days_ill


def gamma_per_day(o: Outbreak) -> float:
    """``γ = 1/D``: the share of the ill who recover a day."""
    return 1 / o.days_ill


def start(o: Outbreak) -> tuple[float, float, float]:
    """``S₀, I₀, R₀``: one boy ill, the others susceptible but the vaccinated."""
    others = BOYS - FIRST_ILL
    return others * (1 - o.vaccinated), FIRST_ILL, others * o.vaccinated


def slopes(o: Outbreak, s: float, i: float) -> tuple[float, float]:
    """``dS/dt = −β·S·I/N``, ``dI/dt = β·S·I/N − γ·I``."""
    infections = beta_per_day(o) * s * i / BOYS
    return -infections, infections - gamma_per_day(o) * i


def advance(o: Outbreak, s: float, i: float, h: float = STEP_D) -> tuple[float, float]:
    """One classical Runge–Kutta step of ``h`` days over ``S`` and ``I``."""
    if not (math.isfinite(h) and 0 < h <= 0.1):
        raise ValueError("a step is more than naught and at most a tenth of a day")
    a1, b1 = slopes(o, s, i)
    a2, b2 = slopes(o, s + h / 2 * a1, i + h / 2 * b1)
    a3, b3 = slopes(o, s + h / 2 * a2, i + h / 2 * b2)
    a4, b4 = slopes(o, s + h * a3, i + h * b3)
    return s + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4), i + h / 6 * (b1 + 2 * b2 + 2 * b3 + b4)


@dataclass(frozen=True)
class Peak:
    #: When most are ill at once, how many, and how many can still catch it then.
    day: float
    ill: float
    susceptible: float


def vertex(step: int, before: tuple[float, float], at: tuple[float, float], after: tuple[float, float]) -> Peak:
    """The peak between three steps ``(S, I)``, the middle one the ``step``-th
    with the largest ``I``: the vertex of the parabola through their ``I``, and
    ``S`` on the parabola through theirs at the same moment."""
    curve = before[1] - 2 * at[1] + after[1]
    # A flat top (no curvature) is the middle step itself.
    shift = (before[1] - after[1]) / (2 * curve) if curve < 0 else 0.0
    ill = at[1] - (before[1] - after[1]) * shift / 4
    s = at[0] + shift * (after[0] - before[0]) / 2 + shift**2 * (before[0] - 2 * at[0] + after[0]) / 2
    return Peak(day=(step + shift) * STEP_D, ill=ill, susceptible=s)


@dataclass(frozen=True)
class EpidemicRun:
    #: The samples, every tenth of a day, and the run's last step.
    day: tuple[float, ...]
    susceptible: tuple[float, ...]
    ill: tuple[float, ...]
    immune: tuple[float, ...]
    peak: Peak
    #: When twice as many are ill as at the start; None where the ill never grow.
    doubled_d: float | None
    #: The first step after the peak with fewer than half a boy ill; None where
    #: it is not over within the run.
    over_d: float | None
    #: Where the run ended, and the susceptible left then: those who never caught it.
    end_d: float
    never: float


def _doubled(step: int, before: float, after: float) -> float:
    """Where ``I`` passes twice the start between the ``step``-th step and the
    next, on its logarithm: exact for a growth that is exponential."""
    return (step + math.log(2 * FIRST_ILL / before) / math.log(after / before)) * STEP_D


def run(o: Outbreak) -> EpidemicRun:
    """The outbreak stepped from one ill boy until it is over (:data:`END_ILL`),
    not before the school's fortnight, at most a year."""
    s, i, _ = start(o)
    days, sus, ill, imm = [0.0], [s], [i], [BOYS - s - i]
    peak: Peak | None = None
    doubled: float | None = None
    over: float | None = None
    before: tuple[float, float] | None = None
    n = 0
    most = round(MOST_D / STEP_D)
    while True:
        ns, ni = advance(o, s, i)
        if peak is None and ni <= i:
            # The step before the ill first fall: the top, or the start if they never grow.
            peak = Peak(day=0.0, ill=i, susceptible=s) if before is None else vertex(n, before, (s, i), (ns, ni))
        if doubled is None and i < 2 * FIRST_ILL <= ni:
            doubled = _doubled(n, i, ni)
        before, s, i = (s, i), ns, ni
        n += 1
        last = (n * STEP_D >= SCHOOL_D and i < END_ILL) or n >= most
        if n % SAMPLE_EVERY == 0 or last:
            days.append(n * STEP_D)
            sus.append(s)
            ill.append(i)
            imm.append(BOYS - s - i)
        if over is None and peak is not None and i < OVER_ILL:
            over = n * STEP_D
        if last:
            break
    if peak is None:
        # Still growing after a year (R₀·S₀/N just over one, a long illness): the largest so far.
        peak = Peak(day=n * STEP_D, ill=i, susceptible=s)
    return EpidemicRun(
        day=tuple(days),
        susceptible=tuple(sus),
        ill=tuple(ill),
        immune=tuple(imm),
        peak=peak,
        doubled_d=doubled,
        over_d=over,
        end_d=n * STEP_D,
        never=s,
    )


@dataclass(frozen=True)
class Moment:
    susceptible: float
    ill: float
    immune: float


def moment(r: EpidemicRun, day: float) -> Moment:
    """The school ``day`` days in, straight between the two samples around it;
    the run's end after it."""
    if not math.isfinite(day):
        raise ValueError("a moment is a finite day")
    if day <= 0:
        return Moment(r.susceptible[0], r.ill[0], r.immune[0])
    if day >= r.end_d:
        return Moment(r.susceptible[-1], r.ill[-1], r.immune[-1])
    k = min(math.floor(day / (STEP_D * SAMPLE_EVERY)), len(r.day) - 2)
    w = (day - r.day[k]) / (r.day[k + 1] - r.day[k])

    def between(values: tuple[float, ...]) -> float:
        return values[k] + w * (values[k + 1] - values[k])

    return Moment(between(r.susceptible), between(r.ill), between(r.immune))


def bed_rmse(r: EpidemicRun) -> float:
    """How far ``I`` lies from the boys in bed on the school's fourteen days:
    the root of the mean square, in boys."""
    squares = [(r.ill[day * SAMPLE_EVERY] - bed) ** 2 for day, bed in enumerate(IN_BED, start=1)]
    return math.sqrt(sum(squares) / len(squares))


def final_share(r0: float, susceptible: float, immune: float) -> float:
    """``s∞ = s₀·e^{−R₀·(1 − s∞ − r₀)}``: the share never ill, for shares
    ``susceptible`` and ``immune`` at the start (the rest ill), the root below
    where ``s − s₀·e^{−R₀·(1 − r₀ − s)}`` is largest, its bracket halved."""
    if not (math.isfinite(r0) and r0 > 0):
        raise ValueError("R₀ is more than naught")
    if not (susceptible >= 0 and immune >= 0 and susceptible + immune <= 1):
        raise ValueError("the shares at the start are naught to one in all")
    if susceptible == 0:
        return 0.0
    gap = immune - 1

    def excess(s: float) -> float:
        return s - susceptible * math.exp(r0 * (gap + s))

    # Where the excess is largest: past it the root is the start's own when none is ill.
    top = min(susceptible, 1 - immune - math.log(r0 * susceptible) / r0) if r0 * susceptible > 1 else susceptible
    lo, hi = 0.0, top
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if excess(mid) < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


@dataclass(frozen=True)
class EpidemicFigures:
    #: β and γ, a day.
    beta_per_day: float
    gamma_per_day: float
    #: S₀ and the vaccinated at the start.
    susceptible_start: float
    vaccinated: float
    #: R₀·S₀/N: how many the first boy infects; a wave only above one.
    start_reproduction: float
    wave: bool
    #: N/R₀: the susceptible at which the wave turns; 1 − 1/R₀: the immune share then.
    threshold: float
    herd_share: float
    #: The vaccinated share of the other boys from which one ill boy starts no wave.
    herd_vaccinated: float
    peak: Peak
    doubled_d: float | None
    over_d: float | None
    #: Never ill, ever ill (the first boy too), and their shares of the school.
    never: float
    caught: float
    never_share: float
    caught_share: float
    #: How far the run lies from the school's boys in bed, in boys.
    bed_rmse: float
    #: The share never ill as the final-size relation has it, the trick's mark.
    relation_never_share: float


def figures(o: Outbreak) -> EpidemicFigures:
    """The page's numbers for the outbreak ``o``."""
    r = run(o)
    s0, i0, vaccinated = start(o)
    caught = s0 + i0 - r.never
    return EpidemicFigures(
        beta_per_day=beta_per_day(o),
        gamma_per_day=gamma_per_day(o),
        susceptible_start=s0,
        vaccinated=vaccinated,
        start_reproduction=o.r0 * s0 / BOYS,
        wave=o.r0 * s0 > BOYS,
        threshold=BOYS / o.r0,
        herd_share=max(0.0, 1 - 1 / o.r0),
        herd_vaccinated=max(0.0, 1 - BOYS / (o.r0 * (BOYS - FIRST_ILL))),
        peak=r.peak,
        doubled_d=r.doubled_d,
        over_d=r.over_d,
        never=r.never,
        caught=caught,
        never_share=r.never / BOYS,
        caught_share=caught / BOYS,
        bed_rmse=bed_rmse(r),
        relation_never_share=final_share(o.r0, s0 / BOYS, vaccinated / BOYS),
    )
