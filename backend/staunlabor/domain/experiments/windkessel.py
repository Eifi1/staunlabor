"""The pulse in the artery: the heart pushes blood in bursts, a third of a
second of every beat, yet the pressure in the arteries never drops to naught
between two beats. The aorta is elastic: it stores part of each stroke and
lets it out while the heart refills.

**The model** (:func:`windkessel`). Frank's two-element Windkessel (1899), as
English Wikipedia's "Windkessel effect" writes it, ``I(t) = P(t)/R + C·dP/dt``:
the heart's inflow ``Q(t)`` either fills the elastic arteries, compliance ``C``
(the volume they take up per mmHg), or flows on through the body's small
vessels, the peripheral resistance ``R``. In diastole no blood flows in and
``P(t) = P(t_d)·e^{−(t − t_d)/(R·C)}``; Westerhof, Lankhaar and Westerhof,
"The arterial Windkessel" (Med. Biol. Eng. Comput. 47 (2009) 131): "pressure
will decay exponentially with a characteristic decay time RC". The veins are
taken at naught pressure.

**The heart** (:func:`inflow`). Wikipedia's example input, a half sine over
the ejection and nothing after it, ``Q(t) = Q₀·sin(π·t/T_s)`` for
``t ≤ T_s``; its stroke ``SV = 2·Q₀·T_s/π``. The ejection lasts 0.3 s at every
rate, English Wikipedia's "Diastole" at 75 a minute ("0.3 sec in ventricular
systole ... and 0.5 sec in diastole"); the page's 70 mL a stroke are English
Wikipedia's "Cardiac output" (about 5 L/min at rest, "assuming a heart rate
of 70 beats/min, the stroke volume would be approximately 70 mL").

**Three elements** (``three``). Westerhof et al.: the two-element Windkessel
"explained aortic pressure decay in diastole, but fell short in systole", so
a third element was added, the aorta's characteristic impedance ``Z_c``, "in
the systemic circulation of all mammals, about 5–7% of peripheral
resistance". Here it is 6 % of the peripheral resistance, the total ``R``
kept: the Windkessel behind it drains through ``R/1.06``, and the pressure at
the heart is ``P = P_c + Z_c·Q``, which Wikipedia's three-element equation
``(1 + R₁/R₂)·I + C·R₁·dI/dt = P/R₂ + C·dP/dt`` is.

**Solved in closed form**, beat by beat (:func:`windkessel`): the equation is
linear and of first order, and with the half sine its solution through the
ejection is a sum of a sine, a cosine and the decay; after it the decay
alone. Each beat maps the pressure at its start onto the next linearly, so the
steady beat is that map's fixed point (:func:`steady_start`), and from an
empty aorta the starts approach it by ``e^{−T/τ}`` a beat
(:func:`settle_beats`). The lowest and the highest pressure are where
``dP/dt`` changes sign, found on a grid over the ejection and halved
(:func:`extremes`); the mean is Simpson's rule over the curve
(:func:`mean_pressure`), not ``CO·R``, so the page's mean checks the source's
``MAP ≈ CO × SVR`` rather than repeating it.

**The page's numbers.** ``R`` 1.08 mmHg·s/mL, English Wikipedia's
"Vascular resistance" worked example (120/80 mmHg, 3 mmHg in the right
atrium and 5 L/min give 18 Wood units, 1440 dyn·s/cm⁵), taken here as the
resistance to naught. ``C`` 1.1 mL/mmHg, chosen so the pulse pressure is
about English Wikipedia's healthy 40 mmHg ("Pulse pressure"); it lies within
the 0.47 to 1.86 mL/mmHg Shi, Lawford and Hose list from Liu et al. (1986)
and the Asklepios cohort's 1.4 ± 0.5 mL/mmHg (Bikia et al., Sci. Rep. 14
(2024) 5913). **Stiffer with age**: Westerhof et al., "with age resistance may
increase 10–20% while compliance may decrease with a factor 2–4"; the page's
stiff arteries take 15 % more and half, the milder factor.

**What it leaves out.** The pulse as a wave: the pressure travels down the
arteries at metres a second and is reflected where they branch, which shapes
a real pulse (its notch after the valve closes), and which Wikipedia says
has "largely superseded" the Windkessel; the blood's inertia (the
four-element Windkessel); a compliance that falls as the pressure rises; the
veins' few mmHg; an ejection that shortens as the heart beats faster, and one
that peaks early rather than in its middle; the heart's own response, as the
body's control of rate, stroke and resistance. It describes, it does not
diagnose.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: T_s: the ejection, seconds, at every rate (English Wikipedia, "Diastole").
EJECTION_S = 0.3
#: Z_c over the peripheral resistance (Westerhof et al.: "about 5–7%").
CHARACTERISTIC_SHARE = 0.06

#: The page's heart: 75 beats a minute ("Diastole") and 70 mL a stroke
#: ("Cardiac output").
RATE_BPM = 75.0
STROKE_ML = 70.0
#: R: 18 Wood units, mmHg·s/mL ("Vascular resistance"); C, mL/mmHg.
RESISTANCE = 1.08
COMPLIANCE = 1.1
#: Stiff arteries in age: R up by 15 %, C halved (Westerhof et al.).
AGE_RESISTANCE = 1.15
AGE_COMPLIANCE = 2.0
#: Bikia et al.'s k′ in ``τ ≈ k′·T·MBP/cPP``, fitted to the Asklepios cohort's
#: 2263 people of all ages (their Table 3).
DECAY_K = 0.64
#: A textbook's blood pressure, mmHg ("Blood pressure": normal "under 120/80").
TEXTBOOK_SYSTOLIC = 120.0
TEXTBOOK_DIASTOLIC = 80.0

#: The bounds of what the engine computes.
LEAST_RATE = 40.0
MOST_RATE = 150.0
LEAST_STROKE = 10.0
MOST_STROKE = 150.0
LEAST_COMPLIANCE = 0.1
MOST_COMPLIANCE = 5.0
LEAST_RESISTANCE = 0.3
MOST_RESISTANCE = 3.0
#: A pressure at a beat's start, mmHg: naught to this.
MOST_PRESSURE = 10000.0

#: The grid over the ejection on which dP/dt's sign changes are sought, and
#: the halvings of the bracket found: past a double's last digit.
SCAN = 600
HALVINGS = 60
#: Simpson's slices over the ejection and over the rest of the beat (even).
SLICES = 1000
#: "Settled": the beat's start within this share of the steady one's.
SETTLED = 0.01


@dataclass(frozen=True)
class Heart:
    #: Beats a minute.
    rate: float = RATE_BPM
    #: SV: mL a stroke.
    stroke: float = STROKE_ML
    #: C: the elastic arteries' compliance, mL/mmHg.
    compliance: float = COMPLIANCE
    #: R: the whole resistance from the aorta to the veins, mmHg·s/mL.
    resistance: float = RESISTANCE
    #: The three-element Windkessel: 6 % of it at the aorta's entrance.
    three: bool = False

    def __post_init__(self) -> None:
        if not (math.isfinite(self.rate) and LEAST_RATE <= self.rate <= MOST_RATE):
            raise ValueError(f"the heart beats {LEAST_RATE:g} to {MOST_RATE:g} times a minute")
        if not (math.isfinite(self.stroke) and LEAST_STROKE <= self.stroke <= MOST_STROKE):
            raise ValueError(f"a stroke is {LEAST_STROKE:g} to {MOST_STROKE:g} mL")
        if not (math.isfinite(self.compliance) and LEAST_COMPLIANCE <= self.compliance <= MOST_COMPLIANCE):
            raise ValueError(f"the compliance is {LEAST_COMPLIANCE:g} to {MOST_COMPLIANCE:g} mL/mmHg")
        if not (math.isfinite(self.resistance) and LEAST_RESISTANCE <= self.resistance <= MOST_RESISTANCE):
            raise ValueError(f"the resistance is {LEAST_RESISTANCE:g} to {MOST_RESISTANCE:g} mmHg·s/mL")
        if not isinstance(self.three, bool):
            raise ValueError("the Windkessel has three elements or two")


def period_s(h: Heart) -> float:
    """``T = 60/rate``: one beat, seconds."""
    return 60 / h.rate


def peak_flow(h: Heart) -> float:
    """``Q₀ = π·SV/(2·T_s)``: the inflow at the ejection's middle, mL/s."""
    return math.pi * h.stroke / (2 * EJECTION_S)


def peripheral(h: Heart) -> float:
    """The resistance the Windkessel drains through, mmHg·s/mL: all of ``R``
    with two elements, ``R/1.06`` with three."""
    return h.resistance / (1 + CHARACTERISTIC_SHARE) if h.three else h.resistance


def characteristic(h: Heart) -> float:
    """``Z_c``: the aorta's characteristic impedance, 6 % of the peripheral
    resistance with three elements, none with two, mmHg·s/mL."""
    return h.resistance * CHARACTERISTIC_SHARE / (1 + CHARACTERISTIC_SHARE) if h.three else 0.0


def tau_s(h: Heart) -> float:
    """``τ = R·C``: the Windkessel's decay time, seconds."""
    return peripheral(h) * h.compliance


def _check_time(h: Heart, t: float) -> None:
    if not (math.isfinite(t) and 0 <= t <= period_s(h)):
        raise ValueError("a moment lies within its beat")


def _check_start(p0: float) -> None:
    if not (math.isfinite(p0) and 0 <= p0 <= MOST_PRESSURE):
        raise ValueError(f"a beat starts at naught to {MOST_PRESSURE:g} mmHg")


def inflow(h: Heart, t: float, skipped: bool = False) -> float:
    """``Q(t) = Q₀·sin(π·t/T_s)`` while the valve is open, mL/s; naught after
    it and through a skipped beat."""
    _check_time(h, t)
    if skipped or t >= EJECTION_S:
        return 0.0
    return peak_flow(h) * math.sin(math.pi * t / EJECTION_S)


def _inflow_slope(h: Heart, t: float) -> float:
    """``dQ/dt`` within the ejection, its left end's at ``T_s``."""
    w = math.pi / EJECTION_S
    return peak_flow(h) * w * math.cos(w * t)


def windkessel(h: Heart, p0: float, t: float, skipped: bool = False) -> float:
    """``P_c``: the pressure in the elastic arteries ``t`` seconds into a beat
    that starts at ``p0`` mmHg; through the ejection
    ``p0·e^{−t/τ} + (Q₀/C)·((1/τ)·sin ωt − ω·cos ωt + ω·e^{−t/τ})/(1/τ² + ω²)``,
    ``ω = π/T_s``, after it the decay from the valve's closing."""
    _check_start(p0)
    _check_time(h, t)
    tau = tau_s(h)
    if skipped:
        return p0 * math.exp(-t / tau)
    w = math.pi / EJECTION_S
    gain = peak_flow(h) / h.compliance / (1 / tau**2 + w**2)

    def ejecting(s: float) -> float:
        decay = math.exp(-s / tau)
        return p0 * decay + gain * (math.sin(w * s) / tau - w * math.cos(w * s) + w * decay)

    if t <= EJECTION_S:
        return ejecting(t)
    return ejecting(EJECTION_S) * math.exp(-(t - EJECTION_S) / tau)


def pressure(h: Heart, p0: float, t: float, skipped: bool = False) -> float:
    """``P = P_c + Z_c·Q``: the pressure where the heart ejects, mmHg."""
    return windkessel(h, p0, t, skipped) + characteristic(h) * inflow(h, t, skipped)


def outflow(h: Heart, p0: float, t: float, skipped: bool = False) -> float:
    """``P_c/R``: what flows on into the body's small vessels, mL/s."""
    return windkessel(h, p0, t, skipped) / peripheral(h)


def drained_ml(h: Heart, p0: float, t: float, skipped: bool = False) -> float:
    """What has flowed on since the beat began, mL: what came in less what the
    arteries hold more than at the start, ``∫Q − C·(P_c(t) − p0)``."""
    came = 0.0
    if not skipped:
        came = h.stroke if t >= EJECTION_S else h.stroke * (1 - math.cos(math.pi * t / EJECTION_S)) / 2
    return came - h.compliance * (windkessel(h, p0, t, skipped) - p0)


def end_of_beat(h: Heart, p0: float, skipped: bool = False) -> float:
    """``P_c`` at the beat's end, where the next begins, mmHg."""
    return windkessel(h, p0, period_s(h), skipped)


def steady_start(h: Heart) -> float:
    """``P*``: the start the beat comes back to, the beat map's fixed point,
    ``K·(1 + e^{−T_s/τ})·e^{−(T − T_s)/τ}/(1 − e^{−T/τ})``, ``K = Q₀·ω/(C·(1/τ² + ω²))``."""
    tau = tau_s(h)
    w = math.pi / EJECTION_S
    gain = peak_flow(h) * w / h.compliance / (1 / tau**2 + w**2)
    rest = period_s(h) - EJECTION_S
    return gain * (1 + math.exp(-EJECTION_S / tau)) * math.exp(-rest / tau) / -math.expm1(-period_s(h) / tau)


def starts(h: Heart, p0: float, beats: int, skipped: tuple[int, ...] = ()) -> tuple[float, ...]:
    """The pressure at the start of each of ``beats`` beats from ``p0``, and at
    the end of the last; the beats numbered in ``skipped`` (from naught) without
    a stroke."""
    if not (isinstance(beats, int) and 0 <= beats <= 1000):
        raise ValueError("naught to 1000 beats")
    out = [p0]
    for n in range(beats):
        out.append(end_of_beat(h, out[-1], n in skipped))
    return tuple(out)


def settle_beats(h: Heart) -> int:
    """The beats from an empty aorta until a beat starts within 1 % of the
    steady start: each leaves ``e^{−T/τ}`` of what is missing."""
    left = 1.0
    shrink = math.exp(-period_s(h) / tau_s(h))
    n = 0
    while left > SETTLED:
        left *= shrink
        n += 1
    return n


def _slope(h: Heart, p0: float, t: float) -> float:
    """``dP/dt`` within the ejection: ``(Q − P_c/R)/C + Z_c·dQ/dt``, mmHg/s."""
    q = peak_flow(h) * math.sin(math.pi * t / EJECTION_S)
    return (q - windkessel(h, p0, t) / peripheral(h)) / h.compliance + characteristic(h) * _inflow_slope(h, t)


def _turn(h: Heart, p0: float, lo: float, hi: float, low: bool) -> float:
    """Where ``dP/dt`` changes sign between ``lo`` and ``hi``, halved: from
    falling to rising at the ``low``, from rising to falling at the high."""
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if (_slope(h, p0, mid) < 0) == low:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


@dataclass(frozen=True)
class Extremes:
    #: The lowest pressure in the beat and when, seconds into it; the highest.
    low_s: float
    low: float
    high_s: float
    high: float


def extremes(h: Heart) -> Extremes:
    """The steady beat's diastolic and systolic pressure: where ``dP/dt``
    turns from falling to rising (or the beat's start, if it rises at once)
    and back, sought on :data:`SCAN` steps over the ejection."""
    p0 = steady_start(h)
    grid = [EJECTION_S * k / SCAN for k in range(SCAN + 1)]
    low_s = 0.0
    k = 0
    if _slope(h, p0, 0.0) < 0:
        k = next(i for i in range(1, SCAN + 1) if _slope(h, p0, grid[i]) >= 0)
        low_s = _turn(h, p0, grid[k - 1], grid[k], low=True)
    k = next(i for i in range(max(k, 1), SCAN + 1) if _slope(h, p0, grid[i]) < 0)
    high_s = _turn(h, p0, grid[k - 1], grid[k], low=False)
    return Extremes(low_s=low_s, low=pressure(h, p0, low_s), high_s=high_s, high=pressure(h, p0, high_s))


def mean_pressure(h: Heart, p0: float) -> float:
    """The beat's mean pressure by Simpson's rule, over the ejection and the
    rest of the beat apart (the inflow has a kink at the valve's closing)."""

    def simpson(a: float, b: float) -> float:
        step = (b - a) / SLICES
        total = pressure(h, p0, a) + pressure(h, p0, b)
        for i in range(1, SLICES):
            total += (4 if i % 2 else 2) * pressure(h, p0, a + i * step)
        return total * step / 3

    return (simpson(0.0, EJECTION_S) + simpson(EJECTION_S, period_s(h))) / period_s(h)


@dataclass(frozen=True)
class HeartFigures:
    #: The beat, seconds; the peak inflow, mL/s; the output, L/min.
    period_s: float
    peak_flow: float
    output_l_min: float
    #: The peripheral resistance and Z_c, mmHg·s/mL; τ and its halving, s.
    peripheral: float
    characteristic: float
    tau_s: float
    half_s: float
    #: The steady beat: its start, diastolic, systolic, pulse and mean pressure, mmHg.
    start: float
    diastolic: float
    systolic: float
    pulse: float
    mean: float
    #: CO·R, mmHg; where the mean lies between diastolic and systolic, naught to one.
    mean_by_resistance: float
    mean_position: float
    #: What the arteries hold at the valve's closing over the beat's start, mL,
    #: and its share of the stroke: what flows on after the valve has closed;
    #: what flows on while it is open, mL; and still flows just before the next
    #: beat, mL/s.
    stored_ml: float
    stored_share: float
    during_ejection_ml: float
    last_outflow: float
    #: A rigid pipe's peak, ``R·Q₀``, mmHg.
    rigid_peak: float
    #: SV/PP, mL/mmHg, and how much more than C it is.
    sv_over_pp: float
    overestimate: float
    #: Bikia et al.'s estimate of τ, ``0.64·T·MBP/cPP``, s.
    tau_estimate_s: float
    #: Where the first beat from an empty aorta leaves the pressure, mmHg; the
    #: beats to within 1 % of the steady start; where a skipped beat leaves it
    #: as the next begins, mmHg.
    first_start: float
    settle_beats: int
    skip_low: float


def figures(h: Heart) -> HeartFigures:
    """The page's numbers for the heart ``h``."""
    p0 = steady_start(h)
    ext = extremes(h)
    mean = mean_pressure(h, p0)
    pulse = ext.high - ext.low
    output = h.rate * h.stroke
    stored = h.compliance * (windkessel(h, p0, EJECTION_S) - p0)
    sv_over_pp = h.stroke / pulse
    return HeartFigures(
        period_s=period_s(h),
        peak_flow=peak_flow(h),
        output_l_min=output / 1000,
        peripheral=peripheral(h),
        characteristic=characteristic(h),
        tau_s=tau_s(h),
        half_s=tau_s(h) * math.log(2),
        start=p0,
        diastolic=ext.low,
        systolic=ext.high,
        pulse=pulse,
        mean=mean,
        mean_by_resistance=output / 60 * h.resistance,
        mean_position=(mean - ext.low) / pulse,
        stored_ml=stored,
        stored_share=stored / h.stroke,
        during_ejection_ml=drained_ml(h, p0, EJECTION_S),
        last_outflow=outflow(h, p0, period_s(h)),
        rigid_peak=h.resistance * peak_flow(h),
        sv_over_pp=sv_over_pp,
        overestimate=sv_over_pp / h.compliance - 1,
        tau_estimate_s=DECAY_K * period_s(h) * mean / pulse,
        first_start=starts(h, 0.0, 1)[-1],
        settle_beats=settle_beats(h),
        skip_low=end_of_beat(h, p0, skipped=True),
    )
