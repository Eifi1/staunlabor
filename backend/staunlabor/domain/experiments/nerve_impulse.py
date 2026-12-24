"""The spark in the nerve: a stimulus at one end of a nerve fibre, and the
pulse that runs along it, all or nothing, faster in a thicker fibre and
faster still where the fibre is wrapped in myelin.

**The membrane** (:func:`rates`, :func:`advance`). Hodgkin and Huxley's model
of the squid's giant axon, "A quantitative description of membrane current
and its application to conduction and excitation in nerve", *J. Physiol.*
117 (1952) 500–544 (read from PubMed Central's scans of its pages): eqn.
(26), ``I = C_M·dV/dt + ḡ_K·n⁴·(V − V_K) + ḡ_Na·m³·h·(V − V_Na) + ḡ_l·(V − V_l)``,
the gates' eqns. (7), (15), (16) and their rates (12)–(24) at 6.3 °C, the
constants of their Table 3: ``C_M`` 1.0 µF/cm², ``V_Na`` −115, ``V_K`` +12,
``V_l`` −10.613 mV, ``ḡ_Na`` 120, ``ḡ_K`` 36, ``ḡ_l`` 0.3 m.mho/cm². Their ``V`` is
the displacement from rest with depolarization negative; here ``u = −V``, the
depolarization, as their figures plot it upwards. Their rates hold at 6.3 °C,
"for other temperatures they must be scaled with a Q₁₀ of 3",
``φ = 3^((T − 6.3)/10)``; the page keeps their propagated impulse's 18.5 °C.

**The fibre** (:func:`advance`). A chain of compartments, each a patch of
that membrane, sealed at both ends, ``du_k/dt = κ·(u_{k−1} − 2u_k + u_{k+1}) −
I_ion,k/C``. **Without myelin** it is their eqn. (29), ``(a/2R₂)·∂²V/∂x² =
C_M·∂V/∂t + I_ion``, on a grid of a tenth of the space unit
``ℓ = √(a/(2R₂C_M)·1 ms)``, so ``κ = 100`` a millisecond whatever the fibre's
radius ``a``: the radius only stretches the length, and the speed is
``θ = √(K·a/(2R₂C_M))`` (their eqn. (34), with ``K`` the membrane's own; Rushton
1951, eqn. (7): ``θ²/D`` constant). **With myelin** each compartment is a node
of Ranvier, a ring of the same membrane ``w`` wide round the axon ``d`` across,
and between two nodes an internode ``L`` long whose myelin is taken as a
perfect insulator: the axoplasm's resistance ``4R₂L/(πd²)`` joins the nodes'
capacities ``C_M·π·d·w``, ``κ = d/(4R₂·L·w·C_M)``. With ``L = 100·D`` and
``d = 0.6·D`` for a fibre ``D`` across (Rushton 1951, *J. Physiol.* 115,
101–122: "the ratio axon diameter/fibre diameter is found to lie close to
0.6"; Ford et al. 2015, *Nat. Commun.* 6, 8073: ``L/D`` "empirically measured as
∼100 for the peripheral nervous system") and nodes 1 µm wide (Wikipedia,
"Myelin": "around one micrometre long"), ``κ`` is the same for every ``D``:
"all fibres conducting from one node to the next in the same time"
(Rushton), so the speed grows with ``D``. The axoplasm is the squid's,
35.4 Ω·cm, in every fibre; derived, and the page says so.

**The step.** Every 5 µs the gates move as they would with ``u`` held (the
exact exponential of eqn. (7)), then ``u`` by backward Euler with the
membrane's conductance taken at the new ``u`` (one tridiagonal solve), which
stays stable however tightly the nodes are coupled. A stimulus lifts the
fibre's first half space unit (five compartments, or ten nodes, about as
long in their unit) by a few millivolts at once, as Hodgkin and Huxley's
"sudden displacement of membrane potential"; a second stimulus as strong may
follow. The pulse's time is where it passes half its height, 50 mV, placed
between two steps; the speed is taken between the thirtieth and seventieth
compartment, the electrode stands at the sixtieth.

**What checking found** (``checks/nerve.py``). Their fibre, ``a`` = 238 µm,
``R₂`` = 35.4 Ω·cm, at 18.5 °C: 18.61 m/s against their 18.8 computed ("The
velocity found experimentally in this fibre was 21.2 m/sec"), a spike of
90.3 mV against their 90.5 and its steepest rise against their 431 V/s
(their Table 4). A touch fibre 10 µm across with myelin: 66 m/s, against the
5.6 m/s per µm Boyd and Kalu (1979) measured in the cat's skin nerves.

**What it leaves out.** Every fibre has the squid's membrane at 18.5 °C: a
human nerve is warmer and its channels are other (their density at a node
far higher); the myelin's own small capacity and leak; the stretch of the
axon under the paranodes; the outside fluid's resistance (their ``r₁``,
"negligible" in a large bath); the pumps that restore the ions over minutes.
Whether a stimulus fires depends on how much of the fibre it lifts; the
page's threshold is the model's for its half space unit, not a measured one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

#: Hodgkin & Huxley's Table 3, "Value chosen": µF/cm², m.mho/cm² (mS/cm²).
CAPACITY_UF = 1.0
G_NA = 120.0
G_K = 36.0
G_LEAK = 0.3
#: Their V_Na −115, V_K +12 and V_l −10.613 mV as depolarizations from rest.
E_NA = 115.0
E_K = -12.0
E_LEAK = 10.613
#: Their rates hold at 6.3 °C, scaled with a Q₁₀ of 3; the page's 18.5 °C,
#: their propagated impulse's.
RATES_C = 6.3
Q10 = 3.0
TEMPERATURE_C = 18.5
PHI = Q10 ** ((TEMPERATURE_C - RATES_C) / 10)

#: Their fibre (p. 528): 238 µm in radius, axoplasm 35.4 Ω·cm; their K, the
#: speed they computed from it and the speed measured in it.
SQUID_UM = 476.0
AXOPLASM_OHM_CM = 35.4
HH_K_PER_MS = 10.47
HH_COMPUTED_M_S = 18.8
SQUID_MEASURED_M_S = 21.2
#: Their Table 4, the propagated impulse at 18.5 °C: spike height and the
#: steepest rise.
HH_SPIKE_MV = 90.5
HH_RISE_V_S = 431.0

#: A myelinated fibre's build: internodes 100 fibre diameters long, the axon
#: 0.6 of the fibre, nodes 1 µm wide.
INTERNODE_PER_D = 100.0
AXON_PER_D = 0.6
NODE_UM = 1.0
#: Boyd & Kalu (1979): m/s per µm of the whole fibre, the skin's large fibres.
BOYD_KALU_M_S_PER_UM = 5.6
#: The page's fibres: a touch fibre with myelin, a pain fibre without.
TOUCH_UM = 10.0
PAIN_UM = 1.0
#: From the fingertip to the brain, about a metre.
PATH_M = 1.0

#: The numerics: a step of 5 µs; a hundred compartments, a tenth of a space
#: unit apart without myelin, a node apart with it.
STEP_MS = 0.005
GRID = 0.1
COMPARTMENTS = 100
#: The stimulated stretch: half a space unit.
STIMULATED = 5
STIMULATED_NODES = 10
#: Where the speed is taken, and the electrode.
NEAR = 30
FAR = 70
ELECTRODE = 60
#: Half the spike: where a pulse counts as passing.
LEVEL_MV = 50.0
#: A profile of the whole fibre every so many steps.
PROFILE_EVERY = 5
#: How long a run goes on after its last stimulus; a threshold's trial, and
#: where a trial's lift counts as died away.
AFTER_MS = 6.0
TRIAL_MS = 5.0
DIED_MV = 1.0
#: The reference stimulus the fibre's figures are taken with, the threshold's
#: bracket up to it halved so often (to some 0.02 mV), and the strongest.
REFERENCE_MV = 40.0
HALVINGS = 11
MOST_MV = 100.0

#: The bounds of what the engine computes.
LEAST_UM = 0.1
MOST_UM = 1000.0
MOST_MYELIN_UM = 30.0
LEAST_SECOND_MS = 0.2
MOST_SECOND_MS = 20.0


@dataclass(frozen=True)
class Fibre:
    #: The whole fibre's diameter, µm: with myelin, sheath and all.
    diameter_um: float = TOUCH_UM
    myelin: bool = True

    def __post_init__(self) -> None:
        most = MOST_MYELIN_UM if self.myelin else MOST_UM
        if not (math.isfinite(self.diameter_um) and LEAST_UM <= self.diameter_um <= most):
            raise ValueError(f"a fibre is {LEAST_UM:g} to {most:g} µm across")


@dataclass(frozen=True)
class Stimulus:
    #: How far the fibre's first stretch is lifted at once, mV.
    strength_mv: float = REFERENCE_MV
    #: A second stimulus as strong this many ms after the first; None for none.
    second_ms: float | None = None

    def __post_init__(self) -> None:
        if not (math.isfinite(self.strength_mv) and 0 <= self.strength_mv <= MOST_MV):
            raise ValueError(f"a stimulus is 0 to {MOST_MV:g} mV")
        s = self.second_ms
        if s is not None and not (math.isfinite(s) and LEAST_SECOND_MS <= s <= MOST_SECOND_MS):
            raise ValueError(f"a second stimulus follows {LEAST_SECOND_MS:g} to {MOST_SECOND_MS:g} ms later")


def _x_over_expm1(x: float) -> float:
    """``x/(eˣ − 1)``, its limit 1 at naught (eqns. (12) and (20) at 10 and 25 mV)."""
    return 1 - x / 2 if abs(x) < 1e-6 else x / math.expm1(x)


def rates(u: float) -> tuple[float, float, float, float, float, float]:
    """``α_n, β_n, α_m, β_m, α_h, β_h`` a millisecond at 6.3 °C for a
    depolarization ``u`` (their eqns. (12), (13), (20), (21), (23), (24) with
    ``V = −u``)."""
    return (
        0.1 * _x_over_expm1((10 - u) / 10),
        0.125 * math.exp(-u / 80),
        _x_over_expm1((25 - u) / 10),
        4 * math.exp(-u / 18),
        0.07 * math.exp(-u / 20),
        1 / (math.exp((30 - u) / 10) + 1),
    )


def resting() -> tuple[float, float, float]:
    """``m, h, n`` at rest: each gate's ``α/(α + β)`` at ``u = 0``."""
    an, bn, am, bm, ah, bh = rates(0.0)
    return am / (am + bm), ah / (ah + bh), an / (an + bn)


def coupling_per_ms(myelin: bool) -> float:
    """``κ``: ``1/Δx²`` in space units without myelin; ``d/(4R₂·L·w·C_M)``
    between two nodes with it, the same for every fibre."""
    if not myelin:
        return 1 / (GRID * GRID)
    per_d = AXON_PER_D / (4 * AXOPLASM_OHM_CM * NODE_UM * 1e-4 * INTERNODE_PER_D * CAPACITY_UF * 1e-6)
    return per_d / 1000


def space_unit_mm(diameter_um: float) -> float:
    """``ℓ = √(a/(2R₂C_M)·1 ms)`` of a fibre without myelin, mm."""
    radius_cm = diameter_um * 1e-4 / 2
    return 10 * math.sqrt(radius_cm * 1e3 / (2 * AXOPLASM_OHM_CM * CAPACITY_UF))


def spacing_mm(fibre: Fibre) -> float:
    """From one compartment to the next: a tenth of ``ℓ``, or an internode."""
    if fibre.myelin:
        return INTERNODE_PER_D * fibre.diameter_um / 1000
    return GRID * space_unit_mm(fibre.diameter_um)


def advance(
    u: list[float], m: list[float], h: list[float], n: list[float], kappa: float
) -> tuple[list[float], list[float], list[float], list[float]]:
    """One step of :data:`STEP_MS` over the chain: the gates as with ``u``
    held, then ``u`` by backward Euler, the conductance at the new ``u``."""
    size = len(u)
    dt = STEP_MS
    nm, nh, nn = [0.0] * size, [0.0] * size, [0.0] * size
    diag, rhs = [0.0] * size, [0.0] * size
    for k in range(size):
        an, bn, am, bm, ah, bh = rates(u[k])
        sm, sh, sn = am + bm, ah + bh, an + bn
        nm[k] = am / sm + (m[k] - am / sm) * math.exp(-dt * PHI * sm)
        nh[k] = ah / sh + (h[k] - ah / sh) * math.exp(-dt * PHI * sh)
        nn[k] = an / sn + (n[k] - an / sn) * math.exp(-dt * PHI * sn)
        g_na = G_NA * nm[k] * nm[k] * nm[k] * nh[k]
        n2 = nn[k] * nn[k]
        g_k = G_K * n2 * n2
        sides = (k > 0) + (k < size - 1)
        diag[k] = 1 + dt * kappa * sides + dt * (g_na + g_k + G_LEAK) / CAPACITY_UF
        rhs[k] = u[k] + dt * (g_na * E_NA + g_k * E_K + G_LEAK * E_LEAK) / CAPACITY_UF
    off = -dt * kappa
    # Thomas's sweep: the chain's tridiagonal system, every off-diagonal ``off``.
    for k in range(1, size):
        w = off / diag[k - 1]
        diag[k] -= w * off
        rhs[k] -= w * rhs[k - 1]
    nu = [0.0] * size
    nu[-1] = rhs[-1] / diag[-1]
    for k in range(size - 2, -1, -1):
        nu[k] = (rhs[k] - off * nu[k + 1]) / diag[k]
    return nu, nm, nh, nn


def _start() -> tuple[list[float], list[float], list[float], list[float]]:
    """The chain at rest."""
    m0, h0, n0 = resting()
    return [0.0] * COMPARTMENTS, [m0] * COMPARTMENTS, [h0] * COMPARTMENTS, [n0] * COMPARTMENTS


def _lift(u: list[float], myelin: bool, strength_mv: float) -> None:
    for k in range(STIMULATED_NODES if myelin else STIMULATED):
        u[k] += strength_mv


def _passed(before: float, after: float, step: int) -> float | None:
    """When ``u`` rose through :data:`LEVEL_MV` in the ``step``-th step, placed
    on the straight line between its two ends; None if it did not."""
    if before < LEVEL_MV <= after:
        return (step + (LEVEL_MV - before) / (after - before)) * STEP_MS
    return None


@dataclass(frozen=True)
class NerveRun:
    myelin: bool
    stimulus: Stimulus
    #: The run's steps and its end, ms.
    steps: int
    end_ms: float
    #: The electrode's depolarization every step, mV.
    trace: tuple[float, ...]
    #: Every compartment's depolarization every :data:`PROFILE_EVERY` steps.
    profiles: tuple[tuple[float, ...], ...]
    #: Every time a pulse passed the near mark, the far mark and the electrode.
    near_ms: tuple[float, ...]
    far_ms: tuple[float, ...]
    electrode_ms: tuple[float, ...]
    #: The electrode's highest depolarization, mV, and steepest rise, V/s.
    peak_mv: float
    rise_v_s: float


def run(myelin: bool, stimulus: Stimulus) -> NerveRun:
    """The chain from rest, lifted at once at its start (and again after
    ``second_ms``), until :data:`AFTER_MS` after the last stimulus."""
    u, m, h, n = _start()
    kappa = coupling_per_ms(myelin)
    second = None if stimulus.second_ms is None else round(stimulus.second_ms / STEP_MS)
    steps = round(((stimulus.second_ms or 0.0) + AFTER_MS) / STEP_MS)
    _lift(u, myelin, stimulus.strength_mv)
    trace, profiles = [u[ELECTRODE]], [tuple(u)]
    marks: dict[int, list[float]] = {NEAR: [], FAR: [], ELECTRODE: []}
    rise = 0.0
    for step in range(steps):
        if step == second:
            _lift(u, myelin, stimulus.strength_mv)
        nu, m, h, n = advance(u, m, h, n, kappa)
        for k, times in marks.items():
            at = _passed(u[k], nu[k], step)
            if at is not None:
                times.append(at)
        rise = max(rise, (nu[ELECTRODE] - u[ELECTRODE]) / STEP_MS)
        u = nu
        trace.append(u[ELECTRODE])
        if (step + 1) % PROFILE_EVERY == 0:
            profiles.append(tuple(u))
    return NerveRun(
        myelin=myelin,
        stimulus=stimulus,
        steps=steps,
        end_ms=steps * STEP_MS,
        trace=tuple(trace),
        profiles=tuple(profiles),
        near_ms=tuple(marks[NEAR]),
        far_ms=tuple(marks[FAR]),
        electrode_ms=tuple(marks[ELECTRODE]),
        peak_mv=max(trace),
        # mV/ms is V/s.
        rise_v_s=rise,
    )


def profile_at(r: NerveRun, t_ms: float) -> tuple[float, ...]:
    """The fibre ``t_ms`` into the run, straight between the two profiles
    around it; the first before the run, the last after it."""
    if not math.isfinite(t_ms):
        raise ValueError("a moment is a finite time")
    every = PROFILE_EVERY * STEP_MS
    last = len(r.profiles) - 1
    if t_ms <= 0:
        return r.profiles[0]
    if t_ms >= last * every:
        return r.profiles[last]
    k = math.floor(t_ms / every)
    w = (t_ms - k * every) / every
    a, b = r.profiles[k], r.profiles[k + 1]
    return tuple(a[i] + w * (b[i] - a[i]) for i in range(len(a)))


def fires(myelin: bool, strength_mv: float) -> bool:
    """Whether a stimulus of ``strength_mv`` sends a pulse past the far mark
    within :data:`TRIAL_MS`. The trial stops once it has, or once the whole
    fibre has sunk below :data:`DIED_MV`: the membrane at rest is stable, and
    a lift that has died away starts nothing later."""
    u, m, h, n = _start()
    kappa = coupling_per_ms(myelin)
    _lift(u, myelin, strength_mv)
    for _ in range(round(TRIAL_MS / STEP_MS)):
        u, m, h, n = advance(u, m, h, n, kappa)
        if u[FAR] >= LEVEL_MV:
            return True
        if max(u) < DIED_MV:
            return False
    return False


@cache
def threshold_mv(myelin: bool) -> float:
    """The weakest stimulus that fires, its bracket from naught to the
    reference's :data:`REFERENCE_MV` halved :data:`HALVINGS` times: the middle
    of the last."""
    lo, hi = 0.0, REFERENCE_MV
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if fires(myelin, mid):
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


@cache
def reference(myelin: bool) -> NerveRun:
    """The run the fibre's figures are taken from: :data:`REFERENCE_MV`, once."""
    return run(myelin, Stimulus())


def pace_per_ms(myelin: bool) -> float:
    """Compartments a millisecond between the near and the far mark."""
    r = reference(myelin)
    return (FAR - NEAR) / (r.far_ms[0] - r.near_ms[0])


@dataclass(frozen=True)
class NerveFigures:
    #: From one compartment to the next, and the drawn stretch, mm.
    spacing_mm: float
    length_mm: float
    #: The speed, m/s, and the time for :data:`PATH_M` at it, ms.
    speed_m_s: float
    path_ms: float
    #: With myelin, from one node to the next, µs; None without.
    node_us: float | None
    #: Without myelin, the space unit ℓ, mm, and the membrane's K, 1/ms; None with.
    space_mm: float | None
    k_per_ms: float | None
    #: The weakest stimulus that fires, mV.
    threshold_mv: float
    #: The pulse at the electrode: its height, mV, its steepest rise, V/s.
    peak_mv: float
    rise_v_s: float


def figures(fibre: Fibre) -> NerveFigures:
    """The page's numbers for ``fibre``: its speed scales the one chain run."""
    pace = pace_per_ms(fibre.myelin)
    spacing = spacing_mm(fibre)
    speed = pace * spacing
    r = reference(fibre.myelin)
    return NerveFigures(
        spacing_mm=spacing,
        length_mm=(COMPARTMENTS - 1) * spacing,
        speed_m_s=speed,
        path_ms=PATH_M * 1000 / speed,
        node_us=1000 / pace if fibre.myelin else None,
        space_mm=None if fibre.myelin else space_unit_mm(fibre.diameter_um),
        k_per_ms=None if fibre.myelin else (pace * GRID) ** 2,
        threshold_mv=threshold_mv(fibre.myelin),
        peak_mv=r.peak_mv,
        rise_v_s=r.rise_v_s,
    )
