"""The spark in the nerve, checked: the speed of Hodgkin and Huxley's own fibre
against the 18.8 m/s they computed from their eqn. (34), and against the
21.2 m/s measured in it; the spike's height and its steepest rise against
their Table 4; a touch fibre with myelin against the 5.6 m/s per µm Boyd and
Kalu measured in the cat's skin nerves; and a pain fibre without myelin
against the 0.5 to 2 m/s English Wikipedia gives C fibres.

The task's references were written from memory. Hodgkin and Huxley (1952)
hold and were read from PubMed Central's scans of the pages (its PDF asks for
a browser check). Hursh (1939) was not read: the publisher refuses automated
readers; his cat fibres are known here from Rushton's (1951) reproduction,
whose words on fibre size are quoted. The row's "about 6 m/s per µm" is
replaced by Boyd and Kalu's 5.6 for the skin's large fibres (their abstract,
as Europe PMC serves it). The internodes' 100 fibre diameters are Ford et al.'s
(2015) account of Rushton's, read in Europe PMC's full text.

What is measured is the engine's :func:`~staunlabor.domain.experiments.nerve_impulse.figures`
and its reference run, the numbers the page shows through its port
(``simulate/nerve.ts``, held to the engine by ``engine-cases.json``). The
expected values are the sources' numbers and formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import nerve_impulse as engine

_URL_HH = "https://pmc.ncbi.nlm.nih.gov/articles/PMC1392413/"
_CITE_HH = (
    "A. L. Hodgkin, A. F. Huxley, “A quantitative description of membrane current and its application to "
    "conduction and excitation in nerve”, J. Physiol. 117 (1952) 500–544, read from PubMed Central's scans"
)
_URL_RUSHTON = "https://pmc.ncbi.nlm.nih.gov/articles/PMC1392008/"
_CITE_RUSHTON = (
    "W. A. H. Rushton, “A theory of the effects of fibre size in medullated nerve”, J. Physiol. 115 (1951) "
    "101–122, read from PubMed Central's scans"
)

_CABLE = Source(
    cite=_CITE_HH + ", p. 522, eqn. (29)",
    url=_URL_HH,
    quote="a/2R₂ ∂²V/∂x² = C_M ∂V/∂t + ḡ_K n⁴ (V − V_K) + ḡ_Na m³h (V − V_Na) + ḡ_l (V − V_l), (29) the "
    "subsidiary equations being unchanged.",
)
_VELOCITY = Source(
    cite=_CITE_HH + ", p. 528, §Velocity of conduction",
    url=_URL_HH,
    quote="The value of the constant K that was found to be needed in the equation for the propagated action "
    "potential (eqn. 31) was 10·47 msec⁻¹. … θ = √(Ka/2R₂C_M), (34) where θ = conduction velocity, a = radius of "
    "axis cylinder, R₂ = specific resistance of axoplasm, and C_M = capacity per unit area of membrane. … The values "
    "of a and R₂ were 238 μ and 35·4 Ω.cm respectively. Hence the calculated conduction velocity is (10470 × "
    "0·0238/2 × 35·4 × 10⁻⁶)^½ cm/sec = 18·8 m/sec. The velocity found experimentally in this fibre was 21·2 m/sec.",
)
_TEMPERATURE = Source(
    cite=_CITE_HH + ", p. 519 and p. 523",
    url=_URL_HH,
    quote="The expressions for the α's and β's are appropriate to a temperature of 6·3° C; for other temperatures "
    "they must be scaled with a Q₁₀ of 3. … To obtain the action potential at some other temperature T′ °C the "
    "direct method would be to multiply all α's and β's by a factor φ = 3^((T′−6·3)/10), this being correct for a "
    "Q₁₀ of 3.",
)
_TABLE_4 = Source(
    cite=_CITE_HH + ", p. 527, Table 4",
    url=_URL_HH,
    quote="TABLE 4. Characteristics of calculated action potentials … Type of action potential: Propagated; "
    "Temperature (° C): 18·5; Stimulus: —; Spike height (mV): 90·5; Amplitude of positive phase (mV): 9·7; "
    "Peak conductance (m.mho/cm²): 32·6; Duration of rising phase, 20 mV to peak (msec): 0·252; Duration of falling "
    "phase, peak to V = 0 (msec): 0·67; Duration of positive phase (msec): 5·20; Max. rate of rise (V/sec): 431",
)
_BOYD_KALU = Source(
    cite="I. A. Boyd, K. U. Kalu, “Scaling factor relating conduction velocity and diameter for myelinated afferent "
    "nerve fibres in the cat hind limb”, J. Physiol. 289 (1979) 277–297, abstract, as Europe PMC serves it",
    url="https://doi.org/10.1113/jphysiol.1979.sp012737",
    quote="3. The scaling factor (ratio of conduction velocity in m/sec to total diameter in micrometer) was not "
    "constant for all sizes of fibre nor did it increase progressively with fibre size. … 5. In cutaneous nerves "
    "the scaling factor was 5.6 for large fibres (group I or Abeta) and 4.6 for small fibres (group III or Adelta).",
)
_RUSHTON = Source(
    cite=_CITE_RUSHTON + ", p. 120, Summary",
    url=_URL_RUSHTON,
    quote="In particular the ratio axon diameter/fibre diameter is found to lie close to 0·6 (= e^−½) which is "
    "optimal for the spread of current from one node to the next. … Conduction velocity, space constant and the "
    "wave length of the nerve impulse, all of which are proportional to fibre size D. This is contrasted with the "
    "case of non-medullated nerve, where velocity is proportional to √D.",
)
_FORD = Source(
    cite="M. C. Ford et al., “Tuning of Ranvier node and internode properties in myelinated axons to adjust action "
    "potential timing”, Nat. Commun. 6 (2015) 8073, introduction, read in Europe PMC's full text",
    url="https://doi.org/10.1038/ncomms9073",
    quote="These concepts came from a theoretical analysis (tested against experimental data), which assumed that the "
    "physical size of all parts of myelinated axons should scale together, so that L / D should be constant "
    "(empirically measured as ∼100 for the peripheral nervous system), as should g = d / D",
)
_NODE = Source(
    cite="Wikipedia, “Myelin”, introduction",
    url="https://en.wikipedia.org/wiki/Myelin",
    quote="The ensheathed segments are separated at regular short unmyelinated intervals, called nodes of Ranvier. "
    "Each node of Ranvier is around one micrometre long.",
)
_FIBRES = Source(
    cite="Wikipedia, “Nerve conduction velocity”, §Normal conduction velocities, table “Sensory fiber types”",
    url="https://en.wikipedia.org/wiki/Nerve_conduction_velocity",
    quote="IV | C | 0.2–1.5 μm | No | 0.5–2.0 m/s | Nociceptors of paleospinothalamic tract, Warmth receptors",
)

#: Their fibre and their numbers, written out again by hand.
_RADIUS_CM = 0.0238
_R2_OHM_CM = 35.4
_C_UF = 1.0
_K_PER_MS = 10.47
_MEASURED_M_S = 21.2
_SPIKE_MV = 90.5
_RISE_V_S = 431.0
#: Boyd & Kalu's factor and the page's touch fibre; the C fibres' range.
_FACTOR = 5.6
_TOUCH_UM = 10.0
_PAIN_UM = 1.0
_C_LOW, _C_HIGH = 0.5, 2.0

_SQUID = engine.Fibre(diameter_um=2e4 * _RADIUS_CM, myelin=False)


def _setting(diameter_um: float, myelin: bool) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the fibre, the page's stimulus, no second."""
    return {"diameter_um": diameter_um, "myelin": "on" if myelin else "off", "strength_mv": 40.0}


def _theta_by_hand() -> float:
    """``θ = √(K·a/(2R₂C_M))``, eqn. (34): ``K`` a second, ``a`` in cm, cm/s → m/s."""
    return math.sqrt(_K_PER_MS * 1000 * _RADIUS_CM / (2 * _R2_OHM_CM * _C_UF * 1e-6)) / 100


CASES: tuple[Case, ...] = (
    Case(
        key="velocity",
        unit="m/s",
        # (10470 × 0.0238/(2 × 35.4 × 10⁻⁶))^½ cm/s = 18.76 m/s; the chain's 18.61.
        expected=_theta_by_hand,
        measured=lambda: engine.figures(_SQUID).speed_m_s,
        # A tenth of a space unit and steps of 5 µs run the pulse 0.6 % slow
        # (a grid twice as fine and steps half as long: 18.69), their K another
        # 0.2 %: some 0.8 % in all, allowed 2 %.
        tolerance=0.02,
        sources=(_VELOCITY, _CABLE, _TEMPERATURE),
        setting=_setting(2e4 * _RADIUS_CM, myelin=False),
    ),
    Case(
        key="measured",
        unit="m/s",
        # 21.2 m/s measured in the fibre; the model's 18.61, 12 % slower.
        expected=lambda: _MEASURED_M_S,
        measured=lambda: engine.figures(_SQUID).speed_m_s,
        # Their own calculation is 11 % under the measurement; the model's
        # 12 %: allowed 15 %.
        tolerance=0.15,
        sources=(_VELOCITY,),
        setting=_setting(2e4 * _RADIUS_CM, myelin=False),
    ),
    Case(
        key="spike",
        unit="mV",
        # 90.5 mV over rest in their propagated impulse; the electrode's 90.29.
        expected=lambda: _SPIKE_MV,
        measured=lambda: engine.figures(_SQUID).peak_mv,
        # The steps' 5 µs clip the top by some 0.2 %: allowed 2 %.
        tolerance=0.02,
        sources=(_TABLE_4, _CABLE),
        setting=_setting(2e4 * _RADIUS_CM, myelin=False),
    ),
    Case(
        key="rise",
        unit="V/s",
        # 431 V/s at the steepest; the electrode's 420.7.
        expected=lambda: _RISE_V_S,
        measured=lambda: engine.figures(_SQUID).rise_v_s,
        # A rise taken over steps of 5 µs is an average over each: 2.4 % under
        # (steps of 1.25 µs: 427), allowed 5 %.
        tolerance=0.05,
        sources=(_TABLE_4, _CABLE),
        setting=_setting(2e4 * _RADIUS_CM, myelin=False),
    ),
    Case(
        key="myelin",
        unit="m/s",
        # 5.6 × 10 = 56 m/s in the cat's skin; the model's node chain 66.2.
        expected=lambda: _FACTOR * _TOUCH_UM,
        measured=lambda: engine.figures(engine.Fibre(diameter_um=_TOUCH_UM, myelin=True)).speed_m_s,
        # The squid's membrane at 18.5 °C at a cat's nodes at 37 °C, myelin as a
        # perfect insulator: 18 % fast, allowed a quarter.
        tolerance=0.25,
        sources=(_BOYD_KALU, _RUSHTON, _FORD, _NODE),
        setting=_setting(_TOUCH_UM, myelin=True),
    ),
    Case(
        key="pain",
        unit="m/s",
        # The middle of 0.5 to 2.0 m/s, 1.25; the model's 1 µm fibre 0.853.
        expected=lambda: (_C_LOW + _C_HIGH) / 2,
        measured=lambda: engine.figures(engine.Fibre(diameter_um=_PAIN_UM, myelin=False)).speed_m_s,
        # Anywhere in the range passes: its half-width over its middle, 0.6.
        tolerance=(_C_HIGH - _C_LOW) / (_C_HIGH + _C_LOW),
        sources=(_FIBRES, _RUSHTON, _CABLE),
        setting=_setting(_PAIN_UM, myelin=False),
    ),
)
