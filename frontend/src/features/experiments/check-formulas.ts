/**
 * The formula of every check case, as the case's source states it (or as the
 * case's step derives it), with the legend of its symbols: no formula stands
 * alone. The symbols' words are `experiments.checks.symbols.<key>`.
 */

export interface CheckSymbol {
  tex: string;
  key: string;
  unit?: string;
}

export interface CheckFormula {
  tex: string;
  symbols: CheckSymbol[];
}

const F0: CheckSymbol = { tex: "f_0", key: "f0", unit: "Hz" };
const G: CheckSymbol = { tex: "g", key: "g", unit: "m/s²" };
const K_BALL: CheckSymbol = { tex: "k", key: "k" };
const RHO: CheckSymbol = { tex: String.raw`\rho`, key: "rho", unit: "m" };
const THETA: CheckSymbol = { tex: String.raw`\theta`, key: "theta", unit: "°" };
const THETA0: CheckSymbol = { tex: String.raw`\theta_0`, key: "theta0", unit: "°" };
const G_SHARE: CheckSymbol = { tex: "g'", key: "gprime", unit: "m/s²" };
const OMEGA: CheckSymbol = { tex: String.raw`\Omega`, key: "Omega", unit: "1/s" };
const R_COIL: CheckSymbol = { tex: "R", key: "R", unit: "Ω" };
const L_COIL: CheckSymbol = { tex: "L", key: "L", unit: "H" };
const PSI: CheckSymbol = { tex: String.raw`\Psi`, key: "Psi", unit: "Wb" };
const D12: CheckSymbol = { tex: "d_1, d_2", key: "d12", unit: "m" };
const PHI: CheckSymbol = { tex: String.raw`\varphi`, key: "phi", unit: "°" };
const V_IN: CheckSymbol = { tex: "v", key: "v_in", unit: "m/s" };
const L_STRING: CheckSymbol = { tex: "L", key: "L_string", unit: "m" };
const K_HERTZ: CheckSymbol = { tex: "K", key: "K_hertz", unit: "N/m¹·⁵" };
const MU_RED: CheckSymbol = { tex: String.raw`\mu`, key: "mu_red", unit: "kg" };
const WHEEL_K: CheckSymbol = { tex: "K", key: "wheel_leak", unit: "1/s" };
const WHEEL_SIGMA: CheckSymbol = { tex: String.raw`\sigma`, key: "wheel_sigma" };
const WHEEL_RHO: CheckSymbol = { tex: String.raw`\rho`, key: "wheel_rho" };
const WHEEL_B: CheckSymbol = { tex: "b", key: "wheel_b" };
const LENGTH: CheckSymbol = { tex: "L", key: "length", unit: "m" };
const CYCLE: CheckSymbol = { tex: String.raw`\Gamma`, key: "cycle", unit: "s" };
const SWINGS: CheckSymbol = { tex: "N", key: "swings" };
const INDEX: CheckSymbol = { tex: "n", key: "index" };
const K_INTEGRAL: CheckSymbol = { tex: "K", key: "K" };
const MISS: CheckSymbol = { tex: String.raw`\Delta`, key: "miss", unit: "°" };
const SPIN: CheckSymbol = { tex: String.raw`\Omega`, key: "platform_rate", unit: "rad/s" };
const THROW: CheckSymbol = { tex: "u", key: "throw", unit: "m/s" };
const BETA: CheckSymbol = { tex: String.raw`\beta`, key: "beta", unit: "1/m" };
const AIR_MASS: CheckSymbol = { tex: "m", key: "air_mass" };
const ZENITH: CheckSymbol = { tex: "z", key: "z_zenith", unit: "°" };
const HEIGHT: CheckSymbol = { tex: "h", key: "h_sun", unit: "°" };
const PLATE_LAMBDA: CheckSymbol = { tex: String.raw`\lambda`, key: "plate_lambda" };
const R_SMALL: CheckSymbol = { tex: "r", key: "r_small", unit: "m" };
const H_START: CheckSymbol = { tex: "h", key: "h_start", unit: "m" };
const Z_BOB: CheckSymbol = { tex: "z", key: "h", unit: "m" };
const PHI_PEG: CheckSymbol = { tex: String.raw`\varphi`, key: "phi_peg", unit: "°" };
const V: CheckSymbol = { tex: "v", key: "v", unit: "m/s" };
const PLANE_RATE: CheckSymbol = { tex: String.raw`\omega_F`, key: "plane_rate", unit: "°/h" };
const EARTH_RATE: CheckSymbol = { tex: String.raw`\Omega`, key: "earth_rate", unit: "rad/s" };
const LATITUDE: CheckSymbol = { tex: String.raw`\varphi`, key: "latitude", unit: "°" };
const STELLAR_DAY: CheckSymbol = { tex: String.raw`T_\star`, key: "stellar_day", unit: "h" };
const TIME: CheckSymbol = { tex: "t", key: "t", unit: "s" };
const DROP: CheckSymbol = { tex: "s", key: "drop", unit: "m" };
const V_E: CheckSymbol = { tex: "v_E", key: "vE", unit: "m/s" };
const C_BAR: CheckSymbol = { tex: String.raw`\bar c`, key: "cbar", unit: "N·s/m" };
const TAU: CheckSymbol = { tex: String.raw`\tau`, key: "tau", unit: "s" };
const MASS: CheckSymbol = { tex: "m", key: "m", unit: "kg" };
const SIGMA: CheckSymbol = { tex: String.raw`\sigma`, key: "sigma", unit: "S/m" };
const SHARE: CheckSymbol = { tex: String.raw`\eta`, key: "sheet_share" };
const MASS_WHEEL: CheckSymbol = { tex: "M", key: "m", unit: "kg" };
const AXLE: CheckSymbol = { tex: "r", key: "r_axle", unit: "m" };
const WHEEL: CheckSymbol = { tex: "R", key: "R_wheel", unit: "m" };
const BANDS: CheckSymbol = { tex: "L", key: "L_band", unit: "m" };
const INERTIA: CheckSymbol = { tex: "I", key: "inertia", unit: "kg·m²" };
const STIFF: CheckSymbol = { tex: "s", key: "s_band", unit: "N/m" };
const V_BOTTOM: CheckSymbol = { tex: "v", key: "v_bottom", unit: "m/s" };
const THICKNESS: CheckSymbol = { tex: "t", key: "arch_thickness", unit: "m" };
const ARCH_RADIUS: CheckSymbol = { tex: "R", key: "arch_radius", unit: "m" };
const ROD_EI: CheckSymbol = { tex: "EI", key: "rod_EI", unit: "N·m²" };
const ROD_B: CheckSymbol = { tex: "B", key: "rod_B" };
const ROD_OMEGA: CheckSymbol = { tex: String.raw`\omega`, key: "rod_omega", unit: "1/s" };
const ROD_ZETA: CheckSymbol = { tex: String.raw`\zeta`, key: "rod_zeta" };
const R_WELL: CheckSymbol = { tex: "r", key: "r_well", unit: "m" };
const K_FUNNEL: CheckSymbol = { tex: "k", key: "k_funnel", unit: "m²" };
const LAMBDA: CheckSymbol = { tex: String.raw`\lambda`, key: "lambda", unit: "nm" };
const D_WALL: CheckSymbol = { tex: "D", key: "D_wall", unit: "m" };
const D_SLITS: CheckSymbol = { tex: "d", key: "d_slits", unit: "m" };
const A_SLIT: CheckSymbol = { tex: "a", key: "a_slit", unit: "m" };
const POL_I: CheckSymbol = { tex: "I", key: "pol_I", unit: "W/m²" };
const POL_I0: CheckSymbol = { tex: "I_0", key: "pol_I0", unit: "W/m²" };
const POL_I1: CheckSymbol = { tex: "I_1", key: "pol_I1", unit: "W/m²" };
const POL_I3: CheckSymbol = { tex: "I_3", key: "pol_I3", unit: "W/m²" };
const POL_IL: CheckSymbol = { tex: "I_L", key: "pol_IL", unit: "W/m²" };
const POL_THETA: CheckSymbol = { tex: String.raw`\theta`, key: "pol_theta", unit: "°" };
const POL_K1: CheckSymbol = { tex: "k_1", key: "pol_k1" };
const POL_K2: CheckSymbol = { tex: "k_2", key: "pol_k2" };
const THETA_BEAM: CheckSymbol = { tex: String.raw`\theta`, key: "theta_beam", unit: "°" };
const ORDER: CheckSymbol = { tex: "m", key: "m_order" };
const D_RHO: CheckSymbol = { tex: String.raw`\rho`, key: "diver_rho", unit: "kg/m³" };
const D_VG: CheckSymbol = { tex: "V_g", key: "diver_Vg", unit: "m³" };
const D_V0: CheckSymbol = { tex: "V_0", key: "diver_V0", unit: "m³" };
const D_M: CheckSymbol = { tex: "m", key: "diver_m", unit: "kg" };
const D_P0: CheckSymbol = { tex: "p_0", key: "diver_p0", unit: "Pa" };
const D_DP: CheckSymbol = { tex: String.raw`\Delta p`, key: "diver_dp", unit: "Pa" };
const D_VSTAR: CheckSymbol = { tex: "V^*", key: "diver_Vstar", unit: "m³" };
const DELTA: CheckSymbol = { tex: String.raw`\delta`, key: "delta_cone", unit: "°" };
const ALPHA_CONE: CheckSymbol = { tex: String.raw`\alpha`, key: "alpha_cone", unit: "°" };
const BETA_RAIL: CheckSymbol = { tex: String.raw`\beta`, key: "beta_rail", unit: "°" };
const GAMMA_RAIL: CheckSymbol = { tex: String.raw`\gamma`, key: "gamma_rail", unit: "°" };
const DZ_AXIS: CheckSymbol = { tex: String.raw`\Delta z`, key: "dz_axis", unit: "m" };
const F_FORK: CheckSymbol = { tex: "f_0", key: "f_fork", unit: "Hz" };
const F_RIDER: CheckSymbol = { tex: "f", key: "f_rider", unit: "Hz" };
const M_FELT: CheckSymbol = { tex: "M^*", key: "m_felt", unit: "kg" };
const M_PRONG: CheckSymbol = { tex: "M", key: "m_prong", unit: "kg" };
const M_RIDER: CheckSymbol = { tex: "m", key: "m_rider", unit: "kg" };
const MODE: CheckSymbol = { tex: String.raw`\varphi`, key: "mode" };
const S_RIDER: CheckSymbol = { tex: "s", key: "s_rider" };
const XI: CheckSymbol = { tex: String.raw`\xi`, key: "xi" };
const FILL: CheckSymbol = { tex: "h", key: "fill_depth", unit: "m" };
const VESSEL_R: CheckSymbol = { tex: "R", key: "vessel_radius", unit: "m" };
const RATE: CheckSymbol = { tex: String.raw`\omega`, key: "vessel_rate", unit: "1/s" };
const ALPHA: CheckSymbol = { tex: String.raw`\alpha`, key: "steepness", unit: "1/m" };
const MU_TOP: CheckSymbol = { tex: String.raw`\mu`, key: "mu_top", unit: "A·m²" };
const B_AXIS: CheckSymbol = { tex: "B", key: "B_axis", unit: "T" };
const B1: CheckSymbol = { tex: "B'", key: "B1", unit: "T/m" };
const B2: CheckSymbol = { tex: "B''", key: "B2", unit: "T/m²" };
const FREQ: CheckSymbol = { tex: "f", key: "f", unit: "Hz" };
const T_PERIOD: CheckSymbol = { tex: "T", key: "T", unit: "s" };
const LC_C: CheckSymbol = { tex: "C", key: "lc_C", unit: "F" };
const LC_R: CheckSymbol = { tex: "R", key: "lc_R", unit: "Ω" };
const LC_Q: CheckSymbol = { tex: "q", key: "lc_q", unit: "C" };
const LC_I: CheckSymbol = { tex: "i", key: "current", unit: "A" };
const LC_U0: CheckSymbol = { tex: "U_0", key: "U", unit: "V" };
const T_RACE: CheckSymbol = { tex: "T", key: "T_race", unit: "s" };
const T_BOTTOM: CheckSymbol = { tex: "T", key: "T_bottom", unit: "s" };
const D_RUN: CheckSymbol = { tex: "D", key: "D_run", unit: "m" };
const H_DROP: CheckSymbol = { tex: "H", key: "H_drop", unit: "m" };
const R_CYCLOID: CheckSymbol = { tex: "r", key: "r_cycloid", unit: "m" };
const OMEGA_SLOW: CheckSymbol = { tex: String.raw`\omega_1`, key: "omega_slow", unit: "1/s" };
const THETA12: CheckSymbol = { tex: String.raw`\theta_1, \theta_2`, key: "theta12", unit: "rad" };
const V_INF: CheckSymbol = { tex: String.raw`v_\infty`, key: "v_inf", unit: "m/s" };
const E_REST: CheckSymbol = { tex: "e", key: "e_rest" };
const U_UP: CheckSymbol = { tex: "u", key: "u_up", unit: "m/s" };
const Y_PEAK: CheckSymbol = { tex: String.raw`y_{\mathrm{peak}}`, key: "y_peak", unit: "m" };
const H_DROP_BOUNCE: CheckSymbol = { tex: "h", key: "h_drop", unit: "m" };
const SPIN_D: CheckSymbol = { tex: "d", key: "spin_d", unit: "m" };
const SPIN_MT: CheckSymbol = { tex: "m_t", key: "spin_mt", unit: "kg" };
const SPIN_MA: CheckSymbol = { tex: "m_a", key: "spin_ma", unit: "kg" };
const SPIN_OMEGA: CheckSymbol = { tex: String.raw`\omega`, key: "spin_omega", unit: "1/s" };
const KAPPA: CheckSymbol = { tex: String.raw`\kappa`, key: "kappa", unit: "1/s²" };
const K_SPRING: CheckSymbol = { tex: "k", key: "k_spring", unit: "N/m" };
const A_SPRING: CheckSymbol = { tex: "a", key: "a_spring", unit: "m" };
const A_EFF: CheckSymbol = { tex: String.raw`A_{\mathrm{eff}}`, key: "a_eff", unit: "m²" };
const A_HOLE: CheckSymbol = { tex: String.raw`A_{\mathrm{hole}}`, key: "a_hole", unit: "m²" };
const HOLE_D: CheckSymbol = { tex: "D", key: "hole_d", unit: "m" };
const RING: CheckSymbol = { tex: String.raw`2\varphi`, key: "ring_angle", unit: "°" };
const BETA_RAINBOW: CheckSymbol = { tex: String.raw`\beta`, key: "refraction_angle", unit: "°" };
const INCIDENCE: CheckSymbol = { tex: "i", key: "incidence_angle", unit: "°" };
const INDEX_RAINBOW: CheckSymbol = { tex: "n", key: "rainbow_index" };
const V_IMPACT: CheckSymbol = { tex: "v", key: "v_impact", unit: "m/s" };
const V_INF_CANNON: CheckSymbol = { tex: String.raw`v_\infty`, key: "cannon_v_inf", unit: "m/s" };
const K_FLOOR: CheckSymbol = { tex: "K", key: "K_floor", unit: "N/m¹·⁵" };
const TAU_CANNON: CheckSymbol = { tex: String.raw`\tau`, key: "tau_contact", unit: "s" };
const H_L: CheckSymbol = { tex: "L", key: "harm_L", unit: "m" };
const D_OVER: CheckSymbol = { tex: "d", key: "d_over", unit: "m" };
const N_BLOCKS: CheckSymbol = { tex: "n", key: "n_blocks" };
const L_BLOCK: CheckSymbol = { tex: String.raw`\ell`, key: "l_block", unit: "m" };
const RHO_AIR: CheckSymbol = { tex: String.raw`\rho`, key: "elephant_rho_air", unit: "kg/m³" };
const U0_JET: CheckSymbol = { tex: "U_0", key: "U0_jet", unit: "m/s" };
const OPENING: CheckSymbol = { tex: "D", key: "opening_d", unit: "m" };
const UC_JET: CheckSymbol = { tex: "u_c", key: "uc_jet", unit: "m/s" };
const B_JET: CheckSymbol = { tex: "b", key: "b_jet", unit: "m" };
const CD: CheckSymbol = { tex: "c_d", key: "cd" };
const A_BALL: CheckSymbol = { tex: "A", key: "A_ball", unit: "m²" };
const M_BALL: CheckSymbol = { tex: "m", key: "m_ball", unit: "kg" };
const V_BALL: CheckSymbol = { tex: "V", key: "V_ball", unit: "m³" };
const AXLE_GYROSCOPE: CheckSymbol = { tex: "d", key: "axle_length", unit: "m" };
const HOOP_R: CheckSymbol = { tex: "r", key: "hoop_radius", unit: "m" };
const L3: CheckSymbol = { tex: "L_3", key: "spin_momentum", unit: "kg·m²/s" };
const SPIN_GYROSCOPE: CheckSymbol = { tex: String.raw`\omega_3`, key: "spin_rate", unit: "1/s" };
const I1: CheckSymbol = { tex: "I_1", key: "i1_pivot", unit: "kg·m²" };
const ALPHA_GYROSCOPE: CheckSymbol = { tex: String.raw`\alpha`, key: "tilt_start", unit: "°" };

const ROD_STEADY: CheckFormula = {
  tex: String.raw`w = \frac{\Gamma\,\Omega^2 Y}{\sqrt{(\omega^2 - \Omega^2)^2 + (2\zeta\omega\Omega)^2}}, \qquad \Gamma = \frac{\int_0^1 \varphi\,d\xi}{\int_0^1 \varphi^2\,d\xi}`,
  symbols: [
    { tex: "w", key: "rod_w", unit: "m" },
    { tex: String.raw`\Gamma`, key: "rod_Gamma" },
    { tex: String.raw`\Omega`, key: "rod_Omega", unit: "1/s" },
    { tex: "Y", key: "rod_Y", unit: "m" },
    ROD_OMEGA,
    ROD_ZETA,
    { tex: String.raw`\varphi`, key: "rod_phi" },
    { tex: String.raw`\xi`, key: "rod_xi" },
  ],
};

/** The Galton board's: a bin's share, the rows, the bin, the share to the right, the middle. */
const GALTON_SHARE: CheckSymbol = { tex: "P(k)", key: "galton_share" };
const GALTON_ROWS: CheckSymbol = { tex: "n", key: "galton_rows" };
const GALTON_BIN: CheckSymbol = { tex: "k", key: "galton_bin" };
const GALTON_P: CheckSymbol = { tex: "p", key: "galton_p" };
const GALTON_MEAN: CheckSymbol = { tex: String.raw`\mu`, key: "galton_mean" };

/** Buffon's needle's: the chance of a crossing, the needle, the lines' spacing, the needles. */
const NEEDLE_P: CheckSymbol = { tex: "p", key: "needle_p" };
const NEEDLE_L: CheckSymbol = { tex: "l", key: "needle_l", unit: "m" };
const NEEDLE_D: CheckSymbol = { tex: "d", key: "needle_d", unit: "m" };
const NEEDLE_N: CheckSymbol = { tex: "N", key: "needle_N" };

/** The Stirling engine's: Schmidt's work (Urieli's alpha engine), Carnot's
 *  efficiency, the ideal cycle, and the flywheel's settled speed. */
const STIRLING_W: CheckSymbol = { tex: "W", key: "stirling_W", unit: "J" };
const STIRLING_TH: CheckSymbol = { tex: "T_H", key: "stirling_TH", unit: "K" };
const STIRLING_TC: CheckSymbol = { tex: "T_C", key: "stirling_TC", unit: "K" };
const STIRLING_OMEGA: CheckSymbol = { tex: String.raw`\omega`, key: "stirling_omega", unit: "rad/s" };
const STIRLING_TAU_R: CheckSymbol = { tex: String.raw`\tau_R`, key: "stirling_tau_R", unit: "N·m" };
const STIRLING_BRAKE: CheckSymbol = { tex: "b", key: "stirling_brake", unit: "N·m·s" };
const STIRLING_SETTLED: CheckFormula = {
  tex: String.raw`W = \int_{\theta_1}^{\theta_2} \tau\,d\theta, \qquad \oint (\tau_R + b\,\omega)\,d\theta = W \;\Rightarrow\; \omega = \frac{W/2\pi - \tau_R}{b}`,
  symbols: [
    STIRLING_W,
    { tex: String.raw`\tau`, key: "stirling_tau", unit: "N·m" },
    { tex: String.raw`\theta`, key: "stirling_theta", unit: "rad" },
    STIRLING_TAU_R,
    STIRLING_BRAKE,
    STIRLING_OMEGA,
  ],
};

/** Steininger and Yurkevich's Nieuwland number of a passage, for each solid's published one. */
const RUPERT_PASSAGE: CheckFormula = {
  tex: String.raw`\mu^* = \max\bigl\{\mu : \bigl(T_{x,y}\circ R_\alpha \circ M_{\theta_1,\varphi_1}\bigr)(\mu P) \subset M_{\theta_2,\varphi_2}(P)^\circ\bigr\}, \qquad M_{\theta,\varphi} = \begin{pmatrix}-\sin\theta & \cos\theta & 0\\ -\cos\theta\cos\varphi & -\sin\theta\cos\varphi & \sin\varphi\end{pmatrix}`,
  symbols: [
    { tex: String.raw`\mu^*`, key: "rup_mu" },
    { tex: "P", key: "rup_P" },
    { tex: "x, y", key: "rup_shift" },
    { tex: String.raw`\alpha`, key: "rup_alpha", unit: "rad" },
    { tex: String.raw`\theta_1, \varphi_1`, key: "rup_copy", unit: "rad" },
    { tex: String.raw`\theta_2, \varphi_2`, key: "rup_tunnel", unit: "rad" },
    { tex: String.raw`(\ldots)^\circ`, key: "rup_interior" },
  ],
};

/** Water's boiling point by the pressure on it. */
const GEYSER_BOILS: CheckSymbol[] = [
  { tex: "T_s", key: "geyser_Ts", unit: "K" },
  { tex: "T_{100}, p_{100}", key: "geyser_hundred", unit: "K, Pa" },
  { tex: "R", key: "geyser_R", unit: "J/(mol K)" },
  { tex: "M", key: "geyser_M", unit: "kg/mol" },
  { tex: "L", key: "geyser_L", unit: "J/kg" },
];
/** The wait from one eruption to the next: filling, heating up, emptying. */
const GEYSER_WAIT: CheckSymbol[] = [
  { tex: String.raw`\Delta t`, key: "geyser_dt", unit: "s" },
  { tex: "V", key: "geyser_V", unit: "m³" },
  { tex: "q", key: "geyser_q", unit: "m³/s" },
  { tex: "t_h", key: "geyser_th", unit: "s" },
  { tex: "Q", key: "geyser_Q", unit: "m³/s" },
];
/** The depth over which the year's (or the day's) swing falls to 1/e. */
const CELLAR_SKIN: CheckSymbol[] = [
  { tex: "d", key: "cellar_d", unit: "m" },
  { tex: String.raw`\kappa`, key: "cellar_kappa", unit: "m²/s" },
  { tex: "P", key: "cellar_P", unit: "s" },
];
/** The line of age over distance through a chain's volcanoes. */
const HAWAII_SLOPE = String.raw`v = \frac{\sum (d_i - \bar d)^2}{\sum (d_i - \bar d)(a_i - \bar a)}`;
const HAWAII_LINE: CheckSymbol[] = [
  { tex: "v", key: "hawaii_v", unit: "mm/a" },
  { tex: "d_i", key: "hawaii_di", unit: "km" },
  { tex: "a_i", key: "hawaii_ai", unit: "Ma" },
  { tex: String.raw`\bar d,\, \bar a`, key: "hawaii_mean" },
];
/** How long a wave takes through the earth's layers, and how far away it comes up. */
const CORE_TIME: CheckSymbol[] = [
  { tex: "T", key: "core_T", unit: "s" },
  { tex: "r", key: "core_r", unit: "km" },
  { tex: "R", key: "core_R", unit: "km" },
  { tex: "r_t", key: "core_rt", unit: "km" },
  { tex: "u", key: "core_u", unit: "s" },
  { tex: "p", key: "core_p", unit: "s" },
];
const CORE_D: CheckSymbol = { tex: String.raw`\Delta`, key: "core_D", unit: "°" };
/** How long an upright flash's thunder lasts, and the air that bends its sound. */
const THUNDER_LASTS: CheckSymbol[] = [
  { tex: String.raw`\Delta t`, key: "thunder_dt", unit: "s" },
  { tex: "D", key: "thunder_D", unit: "m" },
  { tex: "H", key: "thunder_H", unit: "m" },
  { tex: "c", key: "thunder_c", unit: "m/s" },
];
const THUNDER_AIR: CheckSymbol[] = [
  { tex: "T_0", key: "thunder_T0", unit: "K" },
  { tex: String.raw`\Gamma`, key: "thunder_Gamma", unit: "K/m" },
];

/** The wind round a low: what sets the Coriolis parameter, and the low's own shape. */
const LOWS_F: CheckSymbol = { tex: "f", key: "lows_f", unit: "1/s" };
const LOWS_LOW: CheckSymbol[] = [
  { tex: "R", key: "lows_R", unit: "m" },
  { tex: String.raw`\Delta p_0`, key: "lows_dp", unit: "Pa" },
  { tex: String.raw`\rho`, key: "lows_rho", unit: "kg/m³" },
  { tex: "a", key: "lows_a", unit: "m" },
];

/** When a slope lets go: the slope, the cracked layer's friction, the slab, and what Voellmy's end speed is made of. */
const AVALANCHE_PSI: CheckSymbol = { tex: String.raw`\psi`, key: "avalanche_psi", unit: "°" };
const AVALANCHE_MU: CheckSymbol = { tex: String.raw`\mu`, key: "avalanche_mu" };
const AVALANCHE_G: CheckSymbol = { tex: "g", key: "avalanche_g", unit: "m/s²" };
const AVALANCHE_H: CheckSymbol = { tex: "h", key: "avalanche_h", unit: "m" };
const AVALANCHE_FLOW: CheckSymbol[] = [
  { tex: String.raw`v_{\text{end}}`, key: "avalanche_vend", unit: "m/s" },
  { tex: String.raw`\xi`, key: "avalanche_xi", unit: "m/s²" },
  AVALANCHE_H,
  AVALANCHE_PSI,
  { tex: String.raw`\mu_f`, key: "avalanche_muf" },
];
/** Van Boxel's drag on a raindrop: its two factors' symbols and Stokes's. */
const RAINDROP_DRAG: CheckSymbol[] = [
  { tex: "V", key: "raindrop_V", unit: "m/s" },
  { tex: "d", key: "raindrop_d", unit: "m" },
  { tex: String.raw`\mu`, key: "raindrop_mu", unit: "Pa·s" },
  { tex: String.raw`\rho_w`, key: "raindrop_rhow", unit: "kg/m³" },
  { tex: "C_t", key: "raindrop_Ct" },
  { tex: "C_d", key: "raindrop_Cd" },
];
/** A drop's weight and its drag, equal at the end speed, for one diameter in mm. */
const raindropBalance = (mm: string): CheckFormula => ({
  tex: String.raw`\rho_w\,\frac{\pi d^3}{6}\,g = 3\pi\,d\,\mu\,V\,C_t\,C_d, \qquad d = ${mm}\ \text{mm}`,
  symbols: [...RAINDROP_DRAG, G],
});

/** The jump in the sink's ring by Bush and Aristoff's eq. (2.11), with the
 *  curvature force in Bo and without it (Watson's, Bo → ∞). */
const JUMP_RADIUS: CheckFormula = {
  tex: String.raw`\frac{R_j g H^2 a^2}{Q^2}\left(1 + \frac{2}{Bo}\right) + \frac{a^2}{2\pi^2 R_j H} = 0.01676\left[\left(\frac{R_j}{a}\right)^3 Re^{-1} + 0.1826\right]^{-1},\quad Re = \frac{Q}{a\,\nu},\quad Bo = \frac{\rho g R_j H}{\sigma}`,
  symbols: [
    { tex: "R_j", key: "jump_Rj", unit: "m" },
    { tex: "H", key: "jump_H", unit: "m" },
    { tex: "a", key: "jump_Rjet", unit: "m" },
    { tex: "Q", key: "jump_Q", unit: "m³/s" },
    { tex: "Re", key: "jump_Re" },
    { tex: "Bo", key: "jump_Bo" },
    { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
    { tex: String.raw`\rho`, key: "jump_rho", unit: "kg/m³" },
    { tex: String.raw`\sigma`, key: "jump_sigma", unit: "N/m" },
    G,
  ],
};

const AFTERIMAGE_HUE: CheckSymbol[] = [
  { tex: "h", key: "afterimage_h", unit: "°" },
  { tex: "a_L, a_M, a_S", key: "afterimage_a" },
];

const WATERFALL_LASTS: CheckSymbol[] = [
  { tex: "D", key: "waterfall_D", unit: "s" },
  { tex: String.raw`\tau`, key: "waterfall_tau", unit: "s" },
  { tex: "T", key: "waterfall_T", unit: "s" },
  { tex: "s", key: "waterfall_s" },
];

const PHI_LIMIT: CheckSymbol[] = [
  { tex: "S", key: "phi_S", unit: "ms" },
  { tex: "s", key: "phi_s", unit: "ms" },
  { tex: "s^*", key: "phi_best", unit: "ms" },
];
const PHI_STEPS: CheckSymbol[] = [
  { tex: "y_1,\\ y_2", key: "phi_y" },
  { tex: "z_1,\\ z_2", key: "phi_z" },
  { tex: "t", key: "phi_t", unit: "ms" },
];

/** Two lines of sight cut with the picture's plane: the gap ten degrees off and from near by. */
const IMPOSSIBLE_RAYS: CheckFormula = {
  tex: String.raw`\begin{gathered} g = |S_Q - S_P|, \quad S = E + k\,(X - E) \\ (S - M)\cdot(E - M) = 0 \end{gathered}`,
  symbols: [
    { tex: "g", key: "impossible_g", unit: "cm" },
    { tex: "S", key: "impossible_S" },
    { tex: "E", key: "impossible_E" },
    { tex: "X", key: "impossible_X" },
    { tex: "M", key: "impossible_M" },
    { tex: "k", key: "impossible_k" },
  ],
};

export const CHECK_FORMULAS: Record<string, Record<string, CheckFormula>> = {
  reaction: {
    rates: {
      tex: String.raw`\frac{d[X]}{dt} = k_1 A Y - k_2 X Y + k_3 A X - 2 k_4 X^2, \qquad Y = \frac{\tfrac12 f k_c B Z}{k_1 A + k_2 X}`,
      symbols: [
        { tex: "X", key: "reaction_X", unit: "mol/l" },
        { tex: "Y", key: "reaction_Y", unit: "mol/l" },
        { tex: "Z", key: "reaction_Z", unit: "mol/l" },
        { tex: "A, B", key: "reaction_AB", unit: "mol/l" },
        { tex: String.raw`k_1 \ldots k_4,\ k_c`, key: "reaction_k", unit: "l/(mol·s)" },
        { tex: "f", key: "reaction_f" },
        { tex: "t", key: "reaction_t", unit: "s" },
      ],
    },
    resting: {
      tex: String.raw`x^2 + (f + q - 1)\,x - q\,(1 + f) = 0, \qquad z = x`,
      symbols: [
        { tex: "x", key: "reaction_x" },
        { tex: "z", key: "reaction_z" },
        { tex: "f", key: "reaction_f" },
        { tex: "q", key: "reaction_q" },
      ],
    },
    growth: {
      tex: String.raw`\lambda = \frac{T \pm \sqrt{T^2 - 4D}}{2}, \qquad \operatorname{Re}\lambda = \frac{T}{2} \quad (T^2 < 4D)`,
      symbols: [
        { tex: String.raw`\lambda`, key: "reaction_lambda", unit: "1/τ" },
        { tex: "T, D", key: "reaction_TD" },
      ],
    },
    edge: {
      tex: String.raw`2x^3 - (1 - \varepsilon + 2q)\,x^2 + 2q\,(1 - q)\,x + (1 - \varepsilon)\,q^2 = 0, \qquad f = \frac{(1 - x)(x + q)}{x - q}`,
      symbols: [
        { tex: "x", key: "reaction_x" },
        { tex: "f", key: "reaction_f" },
        { tex: String.raw`\varepsilon`, key: "reaction_eps" },
        { tex: "q", key: "reaction_q" },
      ],
    },
    limit: {
      tex: String.raw`0.5 < f < 1 + \sqrt{2} \qquad (k_c \to 0)`,
      symbols: [
        { tex: "f", key: "reaction_f" },
        { tex: "k_c", key: "reaction_kc", unit: "l/(mol·s)" },
      ],
    },
    period: {
      tex: String.raw`T_p \approx 2\,T_p(h/2) - T_p(h), \qquad \tau = k_c B\, t`,
      symbols: [
        { tex: "T_p", key: "reaction_period", unit: "min" },
        { tex: "h", key: "reaction_h", unit: "τ" },
        { tex: String.raw`\tau`, key: "reaction_tau" },
        { tex: "k_c", key: "reaction_kc", unit: "l/(mol·s)" },
        { tex: "B", key: "reaction_AB", unit: "mol/l" },
        { tex: "t", key: "reaction_t", unit: "s" },
      ],
    },
  },
  stirling: {
    work: {
      tex: String.raw`W = W_c + W_e, \quad W_c = \pi V_{swc}\,p_\text{mean}\sin\beta\,\frac{\sqrt{1 - b^2} - 1}{b}, \quad W_e = \pi V_{swe}\,p_\text{mean}\sin(\beta - \alpha)\,\frac{\sqrt{1 - b^2} - 1}{b}`,
      symbols: [
        STIRLING_W,
        { tex: "W_c, W_e", key: "stirling_WcWe", unit: "J" },
        { tex: "V_{swc}, V_{swe}", key: "stirling_Vsw", unit: "m³" },
        { tex: String.raw`p_\text{mean}`, key: "stirling_p_mean", unit: "Pa" },
        { tex: String.raw`\alpha`, key: "stirling_alpha", unit: "rad" },
        { tex: String.raw`\beta`, key: "stirling_beta", unit: "rad" },
        { tex: "b", key: "stirling_b" },
      ],
    },
    carnot: {
      tex: String.raw`\eta = \frac{W}{Q_H} = 1 - \frac{T_C}{T_H}`,
      symbols: [
        { tex: String.raw`\eta`, key: "stirling_eta" },
        STIRLING_W,
        { tex: "Q_H", key: "stirling_QH", unit: "J" },
        STIRLING_TC,
        STIRLING_TH,
      ],
    },
    ideal: {
      tex: String.raw`W = nR\,(T_H - T_C)\,\ln\frac{V_2}{V_1}`,
      symbols: [
        STIRLING_W,
        { tex: "nR", key: "stirling_nR", unit: "J/K" },
        STIRLING_TH,
        STIRLING_TC,
        { tex: "V_1, V_2", key: "stirling_V12", unit: "m³" },
      ],
    },
    speed: STIRLING_SETTLED,
    ice: {
      tex: String.raw`\omega = -\frac{|W|/2\pi - \tau_R}{b}`,
      symbols: [STIRLING_OMEGA, STIRLING_W, STIRLING_TAU_R, STIRLING_BRAKE],
    },
  },
  sphere: {
    small_swing: {
      tex: String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{g}{(1+k)\,\rho}}, \qquad k = \tfrac{2}{5}`,
      symbols: [F0, G, K_BALL, RHO],
    },
    hollow_ball: {
      tex: String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{g}{(1+k)\,\rho}}, \qquad k = \tfrac{2}{3}`,
      symbols: [F0, G, K_BALL, RHO],
    },
    wide_swing: {
      tex: String.raw`f = f_0\,\frac{\pi}{2K\!\left(\sin\frac{\theta_0}{2}\right)}, \qquad K(k) = \int_0^{\pi/2} \frac{d\varphi}{\sqrt{1 - k^2 \sin^2\varphi}}`,
      symbols: [FREQ, F0, THETA0, K_INTEGRAL],
    },
    circle_any_size: {
      tex: String.raw`\rho\cos\theta = \frac{g'}{\Omega^2}, \qquad g' = \frac{g}{1+k}`,
      symbols: [RHO, THETA, G_SHARE, OMEGA, G, K_BALL],
    },
    wobble: {
      tex: String.raw`\omega = \Omega\sqrt{1 + 3\cos^2\theta}, \qquad \Omega^2 = \frac{g'}{\rho\cos\theta}`,
      symbols: [{ tex: String.raw`\omega`, key: "omega", unit: "1/s" }, OMEGA, THETA, G_SHARE, RHO],
    },
    energy: {
      tex: String.raw`E = \tfrac12\,(1+k)\,v^2 + g\,h`,
      symbols: [{ tex: "E", key: "E", unit: "J/kg" }, K_BALL, V, G, { tex: "h", key: "h", unit: "m" }],
    },
    grip: {
      tex: String.raw`\mu \ge \frac{\tan\theta}{1 + m r^2 / I} = \tfrac{2}{7}\tan\theta`,
      symbols: [{ tex: String.raw`\mu`, key: "mu" }, THETA, MASS, { tex: "r", key: "r", unit: "m" }, INERTIA],
    },
    leaves_wall: {
      tex: String.raw`\frac{N}{m} = g\cos\theta + 2g'(\cos\theta - \cos\theta_0) = 0 \;\Rightarrow\; \cos\theta = \frac{2\cos\theta_0}{3+k}`,
      symbols: [{ tex: "N", key: "N", unit: "N" }, MASS, G, THETA, G_SHARE, THETA0, K_BALL],
    },
  },
  coil: {
    rl_rise: {
      tex: String.raw`I(t) = \frac{U}{R}\left(1 - e^{-t/\tau}\right), \qquad \tau = \frac{L}{R}`,
      symbols: [{ tex: "I", key: "current", unit: "A" }, { tex: "U", key: "U", unit: "V" }, R_COIL, TIME, TAU, L_COIL],
    },
    wheeler: {
      tex: String.raw`L = \frac{a^2 n^2}{9a + 10b}\ \mu\mathrm{H}`,
      symbols: [
        { tex: "L", key: "L", unit: "µH" },
        { tex: "a", key: "a_in", unit: "in" },
        { tex: "b", key: "b_in", unit: "in" },
        { tex: "n", key: "n" },
      ],
    },
    flux_centre: {
      tex: String.raw`\Psi = \sum_{j=1}^{n} \frac{\mu_0\, m\, a^2}{2\,(a^2 + z_j^2)^{3/2}}, \qquad m = \frac{B_r V}{\mu_0}`,
      symbols: [
        PSI,
        { tex: "n", key: "n" },
        { tex: String.raw`\mu_0`, key: "mu0", unit: "H/m" },
        { tex: "m", key: "dipole", unit: "A·m²" },
        { tex: "a", key: "a", unit: "m" },
        { tex: "z_j", key: "z", unit: "m" },
        { tex: "B_r", key: "Br", unit: "T" },
        { tex: "V", key: "V", unit: "m³" },
      ],
    },
    charge: {
      tex: String.raw`Q = \frac{\Delta\Psi}{R}`,
      symbols: [{ tex: "Q", key: "Q", unit: "C" }, PSI, R_COIL],
    },
    period: {
      tex: String.raw`T = 4\sqrt{\frac{R}{g}}\,K\!\left(\sin\frac{\theta_0}{2}\right) + \frac{2\,l}{v_0}, \qquad v_0 = \sqrt{2gR\,(1 - \cos\theta_0)}`,
      symbols: [
        T_PERIOD,
        { tex: "R", key: "R_arc", unit: "m" },
        G,
        K_INTEGRAL,
        THETA0,
        { tex: "l", key: "l", unit: "m" },
        { tex: "v_0", key: "v0", unit: "m/s" },
      ],
    },
    brake: {
      tex: String.raw`\Delta E = \frac{1}{R}\int k(x)^2\,v(x)\,dx, \qquad v(x) = \sqrt{2g\,\bigl(h_0 - h(x)\bigr)}, \qquad k = \frac{d\Psi}{dx}`,
      symbols: [
        { tex: String.raw`\Delta E`, key: "dE", unit: "J" },
        R_COIL,
        { tex: "k", key: "coupling", unit: "V·s/m" },
        V,
        { tex: "x", key: "x", unit: "m" },
        G,
        { tex: "h_0", key: "h0", unit: "m" },
        { tex: "h(x)", key: "hx", unit: "m" },
        PSI,
      ],
    },
    energy_account: {
      tex: String.raw`\int U\,i\,dt = \int R\,i^2\,dt + W + \Delta E_{\mathrm{mech}} + \Delta\!\left(\tfrac12 L\, i^2\right)`,
      symbols: [
        { tex: "U", key: "U", unit: "V" },
        LC_I,
        R_COIL,
        { tex: "W", key: "W", unit: "J" },
        { tex: String.raw`E_{\mathrm{mech}}`, key: "Emech", unit: "J" },
        L_COIL,
      ],
    },
  },
  chair: {
    one_picture: {
      tex: String.raw`(x,\ y) = \left(\frac{f X}{Z},\ \frac{f Y}{Z}\right)`,
      symbols: [
        { tex: "x, y", key: "xy", unit: "m" },
        { tex: "X, Y, Z", key: "XYZ", unit: "m" },
        { tex: "f", key: "focal", unit: "m" },
      ],
    },
    straight_rods: {
      tex: String.raw`P' = E + \frac{P - E}{1 + w\cdot(P - E)}`,
      symbols: [
        { tex: "P", key: "P", unit: "m" },
        { tex: "E", key: "eye", unit: "m" },
        { tex: "w", key: "w", unit: "1/m" },
      ],
    },
    parallax: {
      tex: String.raw`\delta = \frac{\alpha}{\sin\varphi\,\left|\frac{1}{d_1} - \frac{1}{d_2}\right|}, \qquad \alpha = 1'`,
      symbols: [
        { tex: String.raw`\delta`, key: "delta", unit: "m" },
        { tex: String.raw`\alpha`, key: "alpha", unit: "rad" },
        PHI,
        D12,
      ],
    },
    second_eye: {
      tex: String.raw`\eta \approx b\,\sin\varphi\,\left|\frac{1}{d_1} - \frac{1}{d_2}\right|`,
      symbols: [{ tex: String.raw`\eta`, key: "eta", unit: "rad" }, { tex: "b", key: "b", unit: "m" }, PHI, D12],
    },
  },
  cradle: {
    one_out: {
      tex: String.raw`v_5' = v = \sqrt{2gL\,(1 - \cos\theta_0)}`,
      symbols: [{ tex: "v_5'", key: "v_last", unit: "m/s" }, V_IN, G, L_STRING, THETA0],
    },
    momentum: {
      tex: String.raw`\sum_{i=1}^{5} v_i' = v = \sqrt{2gL\,(1 - \cos\theta_0)}`,
      symbols: [{ tex: "v_i'", key: "v_after", unit: "m/s" }, V_IN, G, L_STRING, THETA0],
    },
    energy: {
      tex: String.raw`E = \sum_{i=1}^{5} \left(\tfrac12\,v_i^2 + gL\,(1 - \cos\theta_i)\right) = gL\,(1 - \cos\theta_0)`,
      symbols: [
        { tex: "E", key: "E", unit: "J/kg" },
        { tex: "v_i", key: "v_i", unit: "m/s" },
        G,
        L_STRING,
        { tex: String.raw`\theta_i`, key: "theta_i", unit: "°" },
        THETA0,
      ],
    },
    peak: {
      tex: String.raw`F_{\max} = K\,h_M^{3/2}, \qquad h_M = \left(\frac{5\mu}{4K}\right)^{2/5} v^{4/5}, \qquad K = \tfrac43\,E^*\sqrt{R}`,
      symbols: [
        { tex: String.raw`F_{\max}`, key: "F_peak", unit: "N" },
        K_HERTZ,
        { tex: "h_M", key: "hM", unit: "m" },
        MU_RED,
        V_IN,
        { tex: "E^*", key: "E_star", unit: "Pa" },
        { tex: "R", key: "R_eff", unit: "m" },
      ],
    },
    duration: {
      tex: String.raw`T = 3\left(\frac{\tau}{2} + \frac{s}{v}\right) + \tau, \qquad \tau = 2\left(\frac{25\,\mu^2}{16\,K^2 v}\right)^{1/5} \int_0^1 \frac{dx}{\sqrt{1 - x^{5/2}}}`,
      symbols: [
        { tex: "T", key: "T_impact", unit: "s" },
        TAU_CANNON,
        { tex: "s", key: "gap", unit: "m" },
        V_IN,
        MU_RED,
        K_HERTZ,
      ],
    },
  },
  waterwheel: {
    start: {
      tex: String.raw`\lambda = \frac{K}{2}\left(-1 - \sigma + \sqrt{(1 - \sigma)^2 + 4\rho\sigma}\right)`,
      symbols: [{ tex: String.raw`\lambda`, key: "wheel_growth", unit: "1/s" }, WHEEL_K, WHEEL_SIGMA, WHEEL_RHO],
    },
    steady: {
      tex: String.raw`n = \frac{60}{2\pi}\,K\sqrt{b\,(\rho - 1)}, \qquad b = 1`,
      symbols: [{ tex: "n", key: "wheel_rpm", unit: "1/min" }, WHEEL_K, WHEEL_B, WHEEL_RHO],
    },
    threshold: {
      tex: String.raw`\rho_H = \frac{\sigma\,(\sigma + b + 3)}{\sigma - b - 1}, \qquad b = 1`,
      symbols: [{ tex: String.raw`\rho_H`, key: "wheel_rhoH" }, WHEEL_SIGMA, WHEEL_B],
    },
    volume: {
      tex: String.raw`\frac{V(t)}{V(0)} = e^{-(\sigma + 1 + b)\,K t}, \qquad b = 1`,
      symbols: [{ tex: "V", key: "wheel_volume" }, TIME, WHEEL_SIGMA, WHEEL_B, WHEEL_K],
    },
    wheel: {
      tex: String.raw`\dot A = \Omega B - K A, \quad \dot B = -\Omega A + q - K B, \quad I\,\dot\Omega = -\nu\,\Omega + \pi g r A`,
      symbols: [
        { tex: "A, B", key: "wheel_ab", unit: "kg/rad" },
        { tex: String.raw`\Omega`, key: "wheel_rate", unit: "1/s" },
        WHEEL_K,
        { tex: "q", key: "wheel_inflow", unit: "kg/(rad·s)" },
        INERTIA,
        { tex: String.raw`\nu`, key: "wheel_nu", unit: "N·m·s" },
        G,
        { tex: "r", key: "wheel_radius", unit: "m" },
      ],
    },
  },
  wave: {
    textbook_lengths: {
      tex: String.raw`L = g\left(\frac{\Gamma}{2\pi\,(N + n)}\right)^2`,
      symbols: [LENGTH, G, CYCLE, SWINGS, INDEX],
    },
    tuned_lengths: {
      tex: String.raw`L = g\left(\frac{T_0}{2\pi}\right)^2, \qquad T_0 = \frac{\Gamma}{N + n}\cdot\frac{\pi}{2K\!\left(\sin\frac{\theta_0}{2}\right)}, \qquad K(k) = \int_0^{\pi/2} \frac{d\varphi}{\sqrt{1 - k^2 \sin^2\varphi}}`,
      symbols: [LENGTH, G, { tex: "T_0", key: "T0", unit: "s" }, CYCLE, SWINGS, INDEX, K_INTEGRAL, THETA0],
    },
    together: {
      tex: String.raw`\theta_n(\Gamma) = \theta_0, \qquad \Gamma = (N + n)\cdot 4K\!\left(\sin\frac{\theta_0}{2}\right)\sqrt{\frac{L}{g}}`,
      symbols: [
        { tex: String.raw`\theta_n`, key: "theta_n", unit: "°" },
        CYCLE,
        THETA0,
        SWINGS,
        INDEX,
        K_INTEGRAL,
        LENGTH,
        G,
      ],
    },
    third: {
      tex: String.raw`\sin\frac{\theta}{2} = \sin\frac{\theta_0}{2}\;\mathrm{sn}\!\left(\omega_0 t + K,\ \sin\frac{\theta_0}{2}\right), \qquad \omega_0 t = (N + n)\,\frac{4K}{3} \ \text{at}\ t = \frac{\Gamma}{3}`,
      symbols: [
        THETA,
        THETA0,
        { tex: String.raw`\mathrm{sn}`, key: "sn" },
        { tex: String.raw`\omega_0`, key: "omega0", unit: "1/s" },
        TIME,
        K_INTEGRAL,
        SWINGS,
        INDEX,
        CYCLE,
      ],
    },
    textbook_skew: {
      tex: String.raw`\Delta = 360^\circ\cdot(c - 1)\left(1 - \frac{\pi}{2K\!\left(\sin\frac{\theta_0}{2}\right)}\right)`,
      symbols: [{ tex: String.raw`\Delta`, key: "skew", unit: "°" }, { tex: "c", key: "count" }, K_INTEGRAL, THETA0],
    },
  },
  coriolis: {
    at_rest: {
      tex: String.raw`\Delta = 2\,\alpha`,
      symbols: [MISS, { tex: String.raw`\alpha`, key: "aim", unit: "°" }],
    },
    straight_puck: {
      tex: String.raw`\Delta = -\left(2\delta + \Omega\,t\right), \qquad \tan\delta = \frac{\Omega R}{u}, \qquad t = \frac{2R\cos\delta}{\sqrt{u^2 + \Omega^2 R^2}}`,
      symbols: [
        MISS,
        { tex: String.raw`\delta`, key: "lean", unit: "°" },
        SPIN,
        { tex: "t", key: "flight", unit: "s" },
        { tex: "R", key: "platform_radius", unit: "m" },
        THROW,
      ],
    },
    coriolis_push: {
      tex: String.raw`\vec a' = 2\,\vec v' \times \vec\Omega + \left(\vec\Omega \times \vec r'\right) \times \vec\Omega, \qquad a'_\perp = 2\,\Omega\,u`,
      symbols: [
        { tex: String.raw`\vec a', \vec v', \vec r'`, key: "primed" },
        { tex: String.raw`\vec\Omega`, key: "platform_rate", unit: "rad/s" },
        { tex: String.raw`a'_\perp`, key: "a_across", unit: "m/s²" },
        THROW,
      ],
    },
    ball_turn: {
      tex: String.raw`\frac{d\vec v}{dt} = \frac{\Omega}{1 + m r^2 / I}\;\hat n \times \vec v, \qquad \omega_v = \frac{\Omega}{1 + m r^2 / I} = \tfrac{2}{7}\,\Omega`,
      symbols: [
        { tex: String.raw`\vec v`, key: "v", unit: "m/s" },
        TIME,
        { tex: String.raw`\Omega`, key: "platform_rate", unit: "°/s" },
        MASS,
        { tex: "r", key: "r", unit: "m" },
        INERTIA,
        { tex: String.raw`\hat n`, key: "n_up" },
        { tex: String.raw`\omega_v`, key: "heading_rate", unit: "°/s" },
      ],
    },
    spiral: {
      tex: String.raw`t = \frac{2R\,u\cos\alpha}{|\vec v_0|^2}, \qquad |\vec v_0|^2 = u^2 - 2u\,\Omega R\sin\alpha + \Omega^2 R^2, \qquad N = \frac{\Omega\,t}{2\pi}`,
      symbols: [
        { tex: "t", key: "flight", unit: "s" },
        { tex: "R", key: "platform_radius", unit: "m" },
        THROW,
        { tex: String.raw`\alpha`, key: "aim", unit: "°" },
        { tex: String.raw`|\vec v_0|`, key: "speed_outside", unit: "m/s" },
        SPIN,
        { tex: "N", key: "platform_turns" },
      ],
    },
  },
  sky: {
    rayleigh: {
      tex: String.raw`\frac{\beta(450\,\mathrm{nm})}{\beta(650\,\mathrm{nm})} = \left(\frac{650}{450}\right)^4, \qquad \beta(\lambda) = \beta_{550}\left(\frac{550\,\mathrm{nm}}{\lambda}\right)^4`,
      symbols: [BETA, LAMBDA, { tex: String.raw`\beta_{550}`, key: "beta550", unit: "1/m" }],
    },
    light_kept: {
      tex: String.raw`\int_0^L \beta\,e^{-\beta x}\,dx + e^{-\beta L} = 1`,
      symbols: [BETA, { tex: "x", key: "x_tube", unit: "m" }, { tex: "L", key: "L_tube", unit: "m" }],
    },
    high_sun: {
      tex: String.raw`m = \sec z = \frac{1}{\sin h}, \qquad z = 90^\circ - h`,
      symbols: [AIR_MASS, ZENITH, HEIGHT],
    },
    sky_noon: {
      tex: String.raw`\frac{e^{-\tau} - e^{-m\tau}}{m - 1} \;\longrightarrow\; \tau\,e^{-\tau} \quad (m \to 1)`,
      symbols: [{ tex: String.raw`\tau`, key: "tau_air" }, AIR_MASS],
    },
    ozone_horizon: {
      tex: String.raw`m_3 = \frac{R + H}{\sqrt{R^2 \cos^2 z + 2RH + H^2}}, \qquad z = 90^\circ - h`,
      symbols: [
        { tex: "m_3", key: "m3" },
        { tex: "R", key: "R_earth", unit: "km" },
        { tex: "H", key: "H_ozone", unit: "km" },
        ZENITH,
        HEIGHT,
      ],
    },
  },
  chladni: {
    lowest_tone: {
      tex: String.raw`f = \frac{\lambda}{2\pi a^2}\sqrt{\frac{D}{\rho h}}, \qquad D = \frac{E h^3}{12\,(1 - \nu^2)}, \qquad \lambda = 24.2702`,
      symbols: [
        FREQ,
        PLATE_LAMBDA,
        { tex: "a", key: "plate_side", unit: "m" },
        { tex: "D", key: "plate_D", unit: "N·m" },
        { tex: String.raw`\rho`, key: "plate_rho", unit: "kg/m³" },
        { tex: "h", key: "plate_h", unit: "m" },
        { tex: "E", key: "plate_E", unit: "Pa" },
        { tex: String.raw`\nu`, key: "plate_nu" },
      ],
    },
    second_tone: {
      tex: String.raw`\frac{f_2}{f_1} = \frac{\lambda_2}{\lambda_1} = \frac{63.6870}{24.2702}`,
      symbols: [{ tex: "f_1, f_2", key: "plate_f12", unit: "Hz" }, PLATE_LAMBDA],
    },
    sharpness: {
      tex: String.raw`Q = \frac{f_1}{\Delta f} = \frac{1}{2\zeta}`,
      symbols: [
        { tex: "Q", key: "plate_Q" },
        { tex: "f_1", key: "plate_f1", unit: "Hz" },
        { tex: String.raw`\Delta f`, key: "plate_df", unit: "Hz" },
        { tex: String.raw`\zeta`, key: "plate_zeta" },
      ],
    },
    fourth_tone: {
      tex: String.raw`\frac{w_4(0)}{w_1(0)} = \frac{\varphi_4(0)^2 / (\mu_4\,\omega_4^2)}{\varphi_1(0)^2 / (\mu_1\,\omega_1^2)}, \qquad \mu_k = \iint \varphi_k^2\,d\xi\,d\eta`,
      symbols: [
        { tex: "w_k(0)", key: "plate_w0" },
        { tex: String.raw`\varphi_k(0)`, key: "plate_phi0" },
        { tex: String.raw`\mu_k`, key: "plate_mu" },
        { tex: String.raw`\omega_k`, key: "plate_omega", unit: "1/s" },
        { tex: String.raw`\xi, \eta`, key: "plate_xi" },
      ],
    },
  },
  peg: {
    same_height: {
      tex: String.raw`\tfrac12 v^2 = g\,L\,(\cos\theta - \cos\theta_0) \;\Rightarrow\; h = L\,(1 - \cos\theta_0)`,
      symbols: [V, G, LENGTH, THETA, THETA0, H_START],
    },
    period: {
      tex: String.raw`T = 2\sqrt{\frac{L}{g}}\,K\!\left(\sin\frac{\theta_0}{2}\right) + 2\sqrt{\frac{r}{g}}\,K\!\left(\sin\frac{\varphi_0}{2}\right), \qquad r\,(1 - \cos\varphi_0) = L\,(1 - \cos\theta_0)`,
      symbols: [
        T_PERIOD,
        LENGTH,
        G,
        K_INTEGRAL,
        THETA0,
        R_SMALL,
        { tex: String.raw`\varphi_0`, key: "phi0_peg", unit: "°" },
      ],
    },
    loop: {
      tex: String.raw`\frac{F}{m} = \frac{v^2}{r} + g\cos\varphi, \quad v^2 = 2g\,(h - z) \;\xrightarrow{\ \varphi = \pi,\ z = 2r\ }\; \frac{F}{m} = g\left(\frac{2h}{r} - 5\right) \ge 0, \qquad d = L - \tfrac25\,h`,
      symbols: [
        { tex: "F", key: "pull", unit: "N" },
        MASS,
        V,
        R_SMALL,
        G,
        PHI_PEG,
        H_START,
        Z_BOB,
        { tex: "d", key: "depth", unit: "m" },
        LENGTH,
      ],
    },
    slack: {
      tex: String.raw`\frac{v^2}{r} + g\cos\varphi = 0, \quad v^2 = 2g\,(h - z), \quad z = r\,(1 - \cos\varphi) \;\Rightarrow\; z = \frac{r + 2h}{3}`,
      symbols: [V, R_SMALL, G, PHI_PEG, H_START, Z_BOB],
    },
  },
  foucault: {
    winterthur: {
      tex: String.raw`\omega_F = \Omega\,\sin\varphi = \frac{360^\circ\,\sin\varphi}{T_\star}`,
      symbols: [PLANE_RATE, EARTH_RATE, LATITUDE, STELLAR_DAY],
    },
    pole: {
      tex: String.raw`T_{360} = \frac{2\pi}{\Omega\,\sin 90^\circ} = T_\star`,
      symbols: [{ tex: String.raw`T_{360}`, key: "full_turn", unit: "h" }, EARTH_RATE, STELLAR_DAY],
    },
    south: {
      tex: String.raw`\omega_F = \frac{360^\circ\,\sin\varphi}{T_\star} < 0 \quad \text{for} \quad \varphi < 0`,
      symbols: [PLANE_RATE, LATITUDE, STELLAR_DAY],
    },
    period: {
      tex: String.raw`T = 2\pi\sqrt{\frac{L}{g}}`,
      symbols: [T_PERIOD, { tex: "L", key: "foucault_length", unit: "m" }, G],
    },
  },
  plates: {
    free_fall: {
      tex: String.raw`s = \tfrac12\,g\,t^2 \;\Rightarrow\; t = \sqrt{\frac{2s}{g}}`,
      symbols: [DROP, G, TIME],
    },
    late_start: {
      tex: String.raw`t = \frac{s}{v_E} + \tau, \qquad v_E = \frac{m\,g}{\bar c}, \qquad \tau = \frac{m}{\bar c}`,
      symbols: [TIME, DROP, V_E, TAU, MASS, G, C_BAR],
    },
    thickness: {
      tex: String.raw`v_E = \frac{m\,g}{\bar c} = \frac{\varrho\,d\,A\,g}{\sigma\,d\,A\,\frac{B_0^2}{2}\,\eta}, \qquad \tau = \frac{m}{\bar c}`,
      symbols: [
        V_E,
        MASS,
        G,
        C_BAR,
        { tex: String.raw`\varrho`, key: "density", unit: "kg/m³" },
        { tex: "d", key: "thickness", unit: "m" },
        { tex: "A", key: "area", unit: "m²" },
        SIGMA,
        { tex: "B_0", key: "B0", unit: "T" },
        SHARE,
        TAU,
      ],
    },
    metals: {
      tex: String.raw`\frac{v_{E,\mathrm{Al}}}{v_{E,\mathrm{Cu}}} = \frac{\rho_\mathrm{Al}\,\varrho_\mathrm{Al}}{\rho_\mathrm{Cu}\,\varrho_\mathrm{Cu}}, \qquad \rho = \frac{1}{\sigma}`,
      symbols: [
        V_E,
        { tex: String.raw`\rho`, key: "resistivity", unit: "nΩ·m" },
        { tex: String.raw`\varrho`, key: "density", unit: "g/cm³" },
        SIGMA,
      ],
    },
    strip: {
      tex: String.raw`\eta = 1 - \left(\frac{\sin(k h/2)}{k h/2}\right)^2, \qquad k = \frac{2\pi}{\lambda}`,
      symbols: [
        SHARE,
        { tex: "k", key: "field_k", unit: "1/m" },
        { tex: "h", key: "tooth", unit: "m" },
        { tex: String.raw`\lambda`, key: "field_period", unit: "m" },
      ],
    },
  },
  maxwell: {
    fall_time: {
      tex: String.raw`t = \frac{1}{r}\sqrt{\frac{L\,(2r^2 + R^2)}{g}}`,
      symbols: [TIME, AXLE, BANDS, WHEEL, G],
    },
    pull: {
      tex: String.raw`T = \frac{I\,M g}{M r^2 + I}, \qquad I = \tfrac12 M R^2`,
      symbols: [{ tex: "T", key: "T_pull", unit: "N" }, INERTIA, MASS_WHEEL, G, AXLE, WHEEL],
    },
    back_up: {
      tex: String.raw`M g L = \tfrac12 M v^2 + \tfrac12 I \omega^2 \;\Rightarrow\; h_{\max} = L`,
      symbols: [
        MASS_WHEEL,
        G,
        BANDS,
        V_BOTTOM,
        INERTIA,
        { tex: String.raw`\omega`, key: "omega_spin", unit: "1/s" },
        { tex: String.raw`h_{\max}`, key: "h_top", unit: "m" },
      ],
    },
    jerk_time: {
      tex: String.raw`\Delta t = \frac{T}{2} = \pi\sqrt{\frac{M}{s}}`,
      symbols: [{ tex: String.raw`\Delta t`, key: "dt_jerk", unit: "s" }, MASS_WHEEL, STIFF],
    },
    peak: {
      tex: String.raw`F = M g + s A, \qquad \tfrac12 s A^2 = \tfrac12 M v^2, \qquad v = \sqrt{\frac{2 g L}{1 + I/(M r^2)}}`,
      symbols: [
        { tex: "F", key: "F_band", unit: "N" },
        MASS_WHEEL,
        G,
        STIFF,
        { tex: "A", key: "A_stretch", unit: "m" },
        V_BOTTOM,
        BANDS,
        INERTIA,
        AXLE,
      ],
    },
  },
  arch: {
    milankovitch: {
      tex: String.raw`\frac{t}{R} \ge 0.1075`,
      symbols: [THICKNESS, ARCH_RADIUS],
    },
    chain_push: {
      tex: String.raw`\frac{H}{W} = \frac{T_0}{2\,w\,a\sinh(c/a)} = \frac{1}{2\sinh(c/a)}, \qquad T_0 = w\,a, \qquad a\left(\cosh\frac{c}{a} - 1\right) = h`,
      symbols: [
        { tex: "H", key: "push", unit: "N" },
        { tex: "W", key: "arch_weight", unit: "N" },
        { tex: "T_0", key: "arch_T0", unit: "N" },
        { tex: "w", key: "w_length", unit: "N/m" },
        { tex: "a", key: "a_chain", unit: "m" },
        { tex: "c", key: "half_span", unit: "m" },
        { tex: "h", key: "rise", unit: "m" },
      ],
    },
    weight: {
      tex: String.raw`m = \rho\,d\,N\cdot\tfrac12\left(R_+^2 - R_-^2\right)\sin\frac{\pi}{N}, \qquad R_\pm = R \pm \frac{t}{2}`,
      symbols: [
        MASS,
        { tex: String.raw`\rho`, key: "arch_density", unit: "kg/m³" },
        { tex: "d", key: "arch_depth", unit: "m" },
        { tex: "N", key: "stones" },
        { tex: String.raw`R_\pm`, key: "R_pm", unit: "m" },
        ARCH_RADIUS,
        THICKNESS,
      ],
    },
  },
  resonance: {
    tone: {
      tex: String.raw`f = \frac{1}{2\pi}\,\frac{(\beta_1 L)^2}{L^2}\sqrt{\frac{EI}{\mu}}\,\sqrt{1 - \frac{q}{q_c}}, \qquad q = \frac{\mu g L^3}{EI}, \qquad q_c = \frac{9B^2}{4}`,
      symbols: [
        FREQ,
        { tex: String.raw`\beta_1 L`, key: "rod_beta" },
        { tex: "L", key: "rod_L", unit: "m" },
        ROD_EI,
        { tex: String.raw`\mu`, key: "rod_mu", unit: "kg/m" },
        { tex: "q", key: "rod_load" },
        G,
        { tex: "q_c", key: "rod_qc" },
        ROD_B,
      ],
    },
    buckling: {
      tex: String.raw`h_c = \left(\frac{9B^2}{4}\,\frac{EI}{\rho g A}\right)^{1/3}`,
      symbols: [
        { tex: "h_c", key: "rod_hc", unit: "m" },
        ROD_B,
        ROD_EI,
        { tex: String.raw`\rho`, key: "rod_rho", unit: "kg/m³" },
        G,
        { tex: "A", key: "rod_A", unit: "m²" },
      ],
    },
    in_step: ROD_STEADY,
    neighbour: ROD_STEADY,
    growth: {
      tex: String.raw`q = X\left[-\cos\omega t + e^{-\zeta\omega t}\left(\cos\omega_1 t + \frac{\zeta\omega}{\omega_1}\sin\omega_1 t\right)\right], \qquad \omega_1 = \omega\sqrt{1 - \zeta^2}, \qquad \sqrt{q^2 + (\dot q/\omega)^2} = \left(1 - e^{-1}\right) X`,
      symbols: [
        { tex: "q", key: "rod_tip", unit: "m" },
        { tex: "X", key: "rod_X", unit: "m" },
        ROD_OMEGA,
        TIME,
        ROD_ZETA,
        { tex: String.raw`\omega_1`, key: "rod_omega1", unit: "1/s" },
      ],
    },
  },
  well: {
    kepler_period: {
      tex: String.raw`T^2 = \frac{4\pi^2}{GM}\,r^3, \qquad GM \;\to\; \tfrac57\,g\,k`,
      symbols: [{ tex: "T", key: "T_lap", unit: "s" }, { tex: "GM", key: "GM", unit: "m³/s²" }, R_WELL, G, K_FUNNEL],
    },
    equal_areas: {
      tex: String.raw`r^2\,\dot\varphi = r_0\,v_0`,
      symbols: [
        R_WELL,
        { tex: String.raw`\dot\varphi`, key: "phidot", unit: "1/s" },
        { tex: "r_0", key: "r0_well", unit: "m" },
        { tex: "v_0", key: "v0_push", unit: "m/s" },
      ],
    },
    energy: {
      tex: String.raw`E = \tfrac12\left(1 + \tfrac25\right)v^2 - \frac{g\,k}{r}`,
      symbols: [{ tex: "E", key: "E", unit: "J/kg" }, V, G, K_FUNNEL, R_WELL],
    },
    brake: {
      tex: String.raw`P = C\,N\,v, \qquad \frac{N}{m} = g\cos\alpha + \frac{v^2}{r}\sin\alpha, \qquad \tan\alpha = \frac{k}{r^2}`,
      symbols: [
        { tex: "P", key: "P_loss", unit: "W" },
        { tex: "C", key: "C_rr" },
        { tex: "N", key: "N", unit: "N" },
        V,
        MASS,
        G,
        { tex: String.raw`\alpha`, key: "alpha_wall", unit: "°" },
        R_WELL,
        K_FUNNEL,
      ],
    },
  },
  slits: {
    spacing: {
      tex: String.raw`\Delta y = \frac{\lambda D}{d}, \qquad d \sin\theta = \left(m + \tfrac12\right)\lambda`,
      symbols: [
        { tex: String.raw`\Delta y`, key: "dy_stripes", unit: "m" },
        LAMBDA,
        D_WALL,
        D_SLITS,
        THETA_BEAM,
        ORDER,
      ],
    },
    one_slit_dark: {
      tex: String.raw`a \sin\theta = \lambda, \qquad y = D \tan\theta`,
      symbols: [A_SLIT, THETA_BEAM, LAMBDA, { tex: "y", key: "y_wall", unit: "m" }, D_WALL],
    },
    quarter: {
      tex: String.raw`\frac{I_1}{I_2} = \frac{E^2}{(2E)^2} = \frac14`,
      symbols: [
        { tex: "I_1", key: "I_one" },
        { tex: "I_2", key: "I_two" },
        { tex: "E", key: "E_amp" },
      ],
    },
    first_bright: {
      tex: String.raw`\frac{I}{I_0} = \left(\frac{\sin\beta}{\beta}\right)^2, \qquad \beta = \frac{m \pi a}{d}, \quad m = 1`,
      symbols: [
        { tex: String.raw`I/I_0`, key: "I_rel" },
        { tex: String.raw`\beta`, key: "beta_slit", unit: "rad" },
        ORDER,
        A_SLIT,
        D_SLITS,
      ],
    },
    missing: {
      tex: String.raw`d \sin\theta = 5\lambda \quad\text{and}\quad a \sin\theta = \lambda \qquad (d = 5a)`,
      symbols: [D_SLITS, A_SLIT, THETA_BEAM, LAMBDA],
    },
  },
  contact: {
    contact: {
      tex: String.raw`T_m = \frac{e_1 T_1 + e_2 T_2}{e_1 + e_2}, \qquad e = \sqrt{k\,\rho\,c}`,
      symbols: [
        { tex: "T_m", key: "contact_Tm", unit: "°C" },
        { tex: "T_1, T_2", key: "contact_T12", unit: "°C" },
        { tex: "e_1, e_2", key: "contact_e12", unit: "W·s½/(m²·K)" },
        { tex: "k", key: "contact_k", unit: "W/(m·K)" },
        { tex: String.raw`\rho`, key: "contact_rho", unit: "kg/m³" },
        { tex: "c", key: "contact_c", unit: "J/(kg·K)" },
      ],
    },
    aluminium: {
      tex: String.raw`e = \sqrt{\lambda\,\rho\,c_p}`,
      symbols: [
        { tex: "e", key: "contact_e", unit: "W·s½/(m²·K)" },
        { tex: String.raw`\lambda`, key: "contact_k", unit: "W/(m·K)" },
        { tex: String.raw`\rho`, key: "contact_rho", unit: "kg/m³" },
        { tex: "c_p", key: "contact_c", unit: "J/(kg·K)" },
      ],
    },
    plastic: {
      tex: String.raw`e = \sqrt{\lambda\,\rho\,c_p}`,
      symbols: [
        { tex: "e", key: "contact_e", unit: "W·s½/(m²·K)" },
        { tex: String.raw`\lambda`, key: "contact_k", unit: "W/(m·K)" },
        { tex: String.raw`\rho`, key: "contact_rho", unit: "kg/m³" },
        { tex: "c_p", key: "contact_c", unit: "J/(kg·K)" },
      ],
    },
    melted: {
      tex: String.raw`s = \frac{\bar q\,t_1}{\rho_E\,L}, \qquad \bar q = \frac{2}{\sqrt{\pi}}\,\frac{k\,(T_i - T_0)}{\sqrt{\alpha\,t_1}}`,
      symbols: [
        { tex: "s", key: "contact_s", unit: "m" },
        { tex: String.raw`\bar q`, key: "contact_qbar", unit: "W/m²" },
        { tex: "t_1", key: "contact_t", unit: "s" },
        { tex: String.raw`\rho_E`, key: "contact_rho_ice", unit: "kg/m³" },
        { tex: "L", key: "contact_L", unit: "J/kg" },
        { tex: "k", key: "contact_k", unit: "W/(m·K)" },
        { tex: "T_i", key: "contact_Ti", unit: "°C" },
        { tex: "T_0", key: "contact_T0", unit: "°C" },
        { tex: String.raw`\alpha`, key: "contact_alpha", unit: "m²/s" },
      ],
    },
    ratio: {
      tex: String.raw`\frac{t_2}{t_1} = \left(\frac{e_1}{e_2}\right)^2`,
      symbols: [
        { tex: "t_1, t_2", key: "contact_t12", unit: "s" },
        { tex: "e_1, e_2", key: "contact_e12", unit: "W·s½/(m²·K)" },
      ],
    },
    depth: {
      tex: String.raw`\delta \approx 2\sqrt{a\,t}`,
      symbols: [
        { tex: String.raw`\delta`, key: "contact_delta", unit: "m" },
        { tex: "a", key: "contact_alpha", unit: "m²/s" },
        { tex: "t", key: "contact_t", unit: "s" },
      ],
    },
  },
  coffee: {
    black: {
      tex: String.raw`T(t) = T_\text{env} + \left(T(0) - T_\text{env}\right) e^{-rt}, \qquad r = \frac{hA}{m\,c}`,
      symbols: [
        { tex: "T(t)", key: "coffee_T", unit: "°C" },
        { tex: String.raw`T_\text{env}`, key: "coffee_Tenv", unit: "°C" },
        { tex: "T(0)", key: "coffee_T0", unit: "°C" },
        { tex: "r", key: "coffee_r", unit: "1/s" },
        { tex: "t", key: "coffee_t", unit: "s" },
        { tex: "hA", key: "coffee_hA", unit: "W/K" },
        { tex: "m", key: "coffee_m", unit: "kg" },
        { tex: "c", key: "coffee_c", unit: "J/(kg·K)" },
      ],
    },
    mix: {
      tex: String.raw`T_m = \frac{m_1 c_1 T_1 + m_2 c_2 T_2}{m_1 c_1 + m_2 c_2}`,
      symbols: [
        { tex: "T_m", key: "coffee_Tm", unit: "°C" },
        { tex: "m_1, m_2", key: "coffee_m12", unit: "kg" },
        { tex: "c_1, c_2", key: "coffee_c12", unit: "J/(kg·K)" },
        { tex: "T_1, T_2", key: "coffee_T12", unit: "°C" },
      ],
    },
    now: {
      tex: String.raw`T(t) = T_R + \left(T_m - T_R\right) e^{-r_{KM} t}, \qquad r_{KM} = \frac{hA}{m_K c_K + m_M c_M}`,
      symbols: [
        { tex: "T(t)", key: "coffee_T", unit: "°C" },
        { tex: "T_R", key: "coffee_TR", unit: "°C" },
        { tex: "T_m", key: "coffee_Tm", unit: "°C" },
        { tex: "r_{KM}", key: "coffee_rKM", unit: "1/s" },
        { tex: "t", key: "coffee_t", unit: "s" },
        { tex: "hA", key: "coffee_hA", unit: "W/K" },
        { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
        { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
      ],
    },
    later: {
      tex: String.raw`T(t_1^-) = T_R + \left(T_K - T_R\right) e^{-r_K t_1}, \qquad T(t_1^+) = \frac{m_K c_K\,T(t_1^-) + m_M c_M\,T_M}{m_K c_K + m_M c_M}, \qquad r_K = \frac{hA}{m_K c_K}`,
      symbols: [
        { tex: "T", key: "coffee_T", unit: "°C" },
        { tex: "T_R", key: "coffee_TR", unit: "°C" },
        { tex: "T_K", key: "coffee_TK", unit: "°C" },
        { tex: "T_M", key: "coffee_TM", unit: "°C" },
        { tex: "t_1", key: "coffee_t1", unit: "s" },
        { tex: "r_K", key: "coffee_rK", unit: "1/s" },
        { tex: "hA", key: "coffee_hA", unit: "W/K" },
        { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
        { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
      ],
    },
    room: {
      tex: String.raw`\Delta T = \frac{m_K c_K\,(T_K - T_R)}{m_K c_K + m_M c_M}\left(e^{-r_{KM} t} - e^{-r_K t}\right) \quad (T_M = T_R)`,
      symbols: [
        { tex: String.raw`\Delta T`, key: "coffee_dT", unit: "K" },
        { tex: "T_K", key: "coffee_TK", unit: "°C" },
        { tex: "T_R", key: "coffee_TR", unit: "°C" },
        { tex: "T_M", key: "coffee_TM", unit: "°C" },
        { tex: "r_K", key: "coffee_rK", unit: "1/s" },
        { tex: "r_{KM}", key: "coffee_rKM", unit: "1/s" },
        { tex: "t", key: "coffee_t", unit: "s" },
        { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
        { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
      ],
    },
    turn: {
      tex: String.raw`e^{-\ln 2\; t/t_{1/2}} = e^{-r_{KM} t} - \frac{m_K c_K\,(T_K - T_R)\left(e^{-r_{KM} t} - e^{-r_K t}\right)}{m_M c_M\,(T_R - T_M)}`,
      symbols: [
        { tex: "t_{1/2}", key: "coffee_half", unit: "s" },
        { tex: "t", key: "coffee_t", unit: "s" },
        { tex: "r_K", key: "coffee_rK", unit: "1/s" },
        { tex: "r_{KM}", key: "coffee_rKM", unit: "1/s" },
        { tex: "T_K", key: "coffee_TK", unit: "°C" },
        { tex: "T_R", key: "coffee_TR", unit: "°C" },
        { tex: "T_M", key: "coffee_TM", unit: "°C" },
        { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
        { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
      ],
    },
  },
  leidenfrost: {
    point: {
      tex: String.raw`T_L \approx 193\,^\circ\mathrm{C}, \qquad \tau(T_L) = \max_{T_w} \tau(T_w)`,
      symbols: [
        { tex: "T_L", key: "leidenfrost_TL", unit: "°C" },
        { tex: String.raw`\tau`, key: "leidenfrost_tau", unit: "s" },
        { tex: "T_w", key: "leidenfrost_Tw", unit: "°C" },
      ],
    },
    number: {
      tex: String.raw`E = \frac{\lambda_v\,\mu_v\,\Delta T}{\gamma\,\rho_v\,\ell_c\,L}`,
      symbols: [
        { tex: "E", key: "leidenfrost_E" },
        { tex: String.raw`\lambda_v`, key: "leidenfrost_k", unit: "W/(m·K)" },
        { tex: String.raw`\mu_v`, key: "leidenfrost_mu", unit: "Pa·s" },
        { tex: String.raw`\Delta T`, key: "leidenfrost_dT", unit: "K" },
        { tex: String.raw`\gamma`, key: "leidenfrost_gamma", unit: "N/m" },
        { tex: String.raw`\rho_v`, key: "leidenfrost_rho_v", unit: "kg/m³" },
        { tex: String.raw`\ell_c`, key: "leidenfrost_lc", unit: "m" },
        { tex: "L", key: "leidenfrost_L", unit: "J/kg" },
      ],
    },
    film: {
      tex: String.raw`q = -\frac{e^3}{12\,\mu_v}\,\nabla P, \quad J = \frac{\lambda_v\,\Delta T}{L\,e}, \quad e^4 = \frac{9\,\mu_v\,\lambda_v\,\Delta T\,r}{8\,\rho_v\,L\,\rho_w\,g}`,
      symbols: [
        { tex: "q", key: "leidenfrost_q", unit: "m²/s" },
        { tex: "e", key: "leidenfrost_e", unit: "m" },
        { tex: String.raw`\mu_v`, key: "leidenfrost_mu", unit: "Pa·s" },
        { tex: "P", key: "leidenfrost_P", unit: "Pa" },
        { tex: "J", key: "leidenfrost_J", unit: "kg/(m²·s)" },
        { tex: String.raw`\lambda_v`, key: "leidenfrost_k", unit: "W/(m·K)" },
        { tex: String.raw`\Delta T`, key: "leidenfrost_dT", unit: "K" },
        { tex: "L", key: "leidenfrost_L", unit: "J/kg" },
        { tex: "r", key: "leidenfrost_r", unit: "m" },
        { tex: String.raw`\rho_v`, key: "leidenfrost_rho_v", unit: "kg/m³" },
        { tex: String.raw`\rho_w`, key: "leidenfrost_rho_w", unit: "kg/m³" },
        { tex: "g", key: "leidenfrost_g", unit: "m/s²" },
      ],
    },
    scaling: {
      tex: String.raw`\frac{e(T_2)}{e(T_1)} = \left(\frac{E(T_2)}{E(T_1)}\right)^{1/4}`,
      symbols: [
        { tex: "e", key: "leidenfrost_e", unit: "m" },
        { tex: "E", key: "leidenfrost_E" },
        { tex: "T_1, T_2", key: "leidenfrost_T12", unit: "°C" },
      ],
    },
    lifetime: {
      tex: String.raw`\tau = \int_0^{r_0} \frac{dr}{\left|\dot r\right|}, \quad \dot r = -\frac{\lambda_v\,\Delta T}{\rho_w\,L}\left(\frac{1}{4e} + \frac{1}{r}\right)`,
      symbols: [
        { tex: String.raw`\tau`, key: "leidenfrost_tau", unit: "s" },
        { tex: "r_0", key: "leidenfrost_r0", unit: "m" },
        { tex: "r", key: "leidenfrost_r", unit: "m" },
        { tex: String.raw`\lambda_v`, key: "leidenfrost_k", unit: "W/(m·K)" },
        { tex: String.raw`\Delta T`, key: "leidenfrost_dT", unit: "K" },
        { tex: String.raw`\rho_w`, key: "leidenfrost_rho_w", unit: "kg/m³" },
        { tex: "L", key: "leidenfrost_L", unit: "J/kg" },
        { tex: "e", key: "leidenfrost_e", unit: "m" },
      ],
    },
  },
  moire: {
    rotated: {
      tex: String.raw`D = \frac{p/2}{\sin(\alpha/2)}`,
      symbols: [
        { tex: "D", key: "moire_D", unit: "mm" },
        { tex: "p", key: "moire_p", unit: "mm" },
        { tex: String.raw`\alpha`, key: "moire_alpha", unit: "°" },
      ],
    },
    parallel: {
      tex: String.raw`2d = \frac{p^2}{\delta p} + p`,
      symbols: [
        { tex: "2d", key: "moire_2d", unit: "mm" },
        { tex: "p", key: "moire_p", unit: "mm" },
        { tex: String.raw`\delta p`, key: "moire_dp", unit: "mm" },
      ],
    },
    speedup: {
      tex: String.raw`\frac{v_m}{v_r} = \frac{p_m}{p_r} = \frac{p_b}{p_b - p_r}`,
      symbols: [
        { tex: "v_m", key: "moire_vm", unit: "mm/s" },
        { tex: "v_r", key: "moire_vr", unit: "mm/s" },
        { tex: "p_m", key: "moire_pm", unit: "mm" },
        { tex: "p_b", key: "moire_pb", unit: "mm" },
        { tex: "p_r", key: "moire_pr", unit: "mm" },
      ],
    },
    inclined: {
      tex: String.raw`T_m = \frac{T_b T_r}{\sqrt{T_b^2 + T_r^2 - 2 T_b T_r \cos(\alpha_r - \alpha_b)}}, \qquad \alpha_m = \arctan\frac{T_b \sin\alpha_r - T_r \sin\alpha_b}{T_b \cos\alpha_r - T_r \cos\alpha_b}`,
      symbols: [
        { tex: "T_m", key: "moire_Tm", unit: "mm" },
        { tex: "T_b", key: "moire_Tb", unit: "mm" },
        { tex: "T_r", key: "moire_Tr", unit: "mm" },
        { tex: String.raw`\alpha_b`, key: "moire_ab", unit: "°" },
        { tex: String.raw`\alpha_r`, key: "moire_ar", unit: "°" },
        { tex: String.raw`\alpha_m`, key: "moire_am", unit: "°" },
      ],
    },
    beat: {
      tex: String.raw`f_3 = \frac{1 + \sin(Ax)\cos(Bx)}{2},\quad B = \frac{k_1 - k_2}{2}; \qquad f_{\mathrm{beat}} = f_1 - f_2 \;\Rightarrow\; \frac{1}{D} = \left|\frac{1}{a_1} - \frac{1}{a_2}\right|`,
      symbols: [
        { tex: "f_3", key: "moire_f3" },
        { tex: "k_1, k_2", key: "moire_k12", unit: "1/m" },
        { tex: "A, B", key: "moire_AB", unit: "1/m" },
        { tex: "x", key: "moire_x", unit: "m" },
        { tex: "f_1, f_2", key: "moire_f12", unit: "Hz" },
        { tex: String.raw`f_{\mathrm{beat}}`, key: "f_beat", unit: "Hz" },
        { tex: "D", key: "moire_D", unit: "mm" },
        { tex: "a_1, a_2", key: "moire_a12", unit: "mm" },
      ],
    },
  },
  strobe: {
    still: {
      tex: String.raw`f' = f - n\,f_s = 60 - 1 \cdot 60 = 0`,
      symbols: [
        { tex: "f'", key: "strobe_fseen", unit: "1/s" },
        { tex: "f", key: "strobe_f", unit: "1/s" },
        { tex: "n", key: "strobe_n" },
        { tex: "f_s", key: "strobe_fs", unit: "Hz" },
      ],
    },
    backwards: {
      tex: String.raw`f' = f - n\,f_s = 60 - 1 \cdot 61 = -1\ \mathrm{s^{-1}}`,
      symbols: [
        { tex: "f'", key: "strobe_fseen", unit: "1/s" },
        { tex: "f", key: "strobe_f", unit: "1/s" },
        { tex: "n", key: "strobe_n" },
        { tex: "f_s", key: "strobe_fs", unit: "Hz" },
      ],
    },
    twelve_spokes: {
      tex: String.raw`f' = \frac{k f - n f_s}{k} = \frac{12 \cdot 2 - 1 \cdot 24}{12} = 0`,
      symbols: [
        { tex: "f'", key: "strobe_fseen", unit: "1/s" },
        { tex: "k", key: "strobe_k" },
        { tex: "f", key: "strobe_f", unit: "1/s" },
        { tex: "n", key: "strobe_n" },
        { tex: "f_s", key: "strobe_fs", unit: "Hz" },
      ],
    },
    four_spokes: {
      tex: String.raw`\Delta\varphi' = \Delta\varphi - \frac{360^\circ}{k} = 2.5 \cdot 30^\circ - \frac{360^\circ}{4} = 75^\circ - 90^\circ = -15^\circ`,
      symbols: [
        { tex: String.raw`\Delta\varphi'`, key: "strobe_dphi_seen", unit: "°" },
        { tex: String.raw`\Delta\varphi`, key: "strobe_dphi", unit: "°" },
        { tex: "k", key: "strobe_k" },
      ],
    },
    marked: {
      tex: String.raw`f'_M = \frac{1}{k}\,f_s = \frac{24}{12} = 2\ \mathrm{s^{-1}}`,
      symbols: [
        { tex: "f'_M", key: "strobe_fmark", unit: "1/s" },
        { tex: "k", key: "strobe_k" },
        { tex: "f_s", key: "strobe_fs", unit: "Hz" },
      ],
    },
    alias: {
      tex: String.raw`f_N(k f) = k f + N f_s, \quad N = -1:\ 30 - 30.5 = -0.5\ \mathrm{Hz}, \qquad f' = \frac{-0.5\ \mathrm{Hz}}{6}`,
      symbols: [
        { tex: "f_N", key: "strobe_falias", unit: "Hz" },
        { tex: "k f", key: "strobe_kf", unit: "1/s" },
        { tex: "N", key: "strobe_N" },
        { tex: "f_s", key: "strobe_fs", unit: "Hz" },
        { tex: "f'", key: "strobe_fseen", unit: "1/s" },
      ],
    },
  },
  blindspot: {
    position: {
      tex: String.raw`\theta = \arctan\frac{s}{d_0} = \theta_0 = 15.5^\circ`,
      symbols: [
        { tex: String.raw`\theta`, key: "blindspot_theta", unit: "°" },
        { tex: "s", key: "blindspot_s", unit: "mm" },
        { tex: "d_0", key: "blindspot_d0", unit: "mm" },
        { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
      ],
    },
    distance: {
      tex: String.raw`d_0 = s\,\frac{\cos\theta_0}{\sin\theta_0}, \qquad \theta_0 = 15.5^\circ, \ s = 80\ \text{mm}`,
      symbols: [
        { tex: "d_0", key: "blindspot_d0", unit: "mm" },
        { tex: "s", key: "blindspot_s", unit: "mm" },
        { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
      ],
    },
    width: {
      tex: String.raw`2c = 2a\sqrt{1 - \left(\frac{\varphi_0}{b}\right)^2}, \qquad a = 2.75^\circ, \ b = 3.75^\circ, \ \varphi_0 = 1.5^\circ`,
      symbols: [
        { tex: "c", key: "blindspot_c", unit: "°" },
        { tex: "a", key: "blindspot_a", unit: "°" },
        { tex: "b", key: "blindspot_b", unit: "°" },
        { tex: String.raw`\varphi_0`, key: "blindspot_phi0", unit: "°" },
      ],
    },
    near: {
      tex: String.raw`d_\text{near} = \frac{s + r}{\tan(\theta_0 + c)}`,
      symbols: [
        { tex: String.raw`d_\text{near}`, key: "blindspot_near", unit: "mm" },
        { tex: "s", key: "blindspot_s", unit: "mm" },
        { tex: "r", key: "blindspot_r", unit: "mm" },
        { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
        { tex: "c", key: "blindspot_c", unit: "°" },
      ],
    },
    far: {
      tex: String.raw`d_\text{far} = \frac{s - r}{\tan(\theta_0 - c)}`,
      symbols: [
        { tex: String.raw`d_\text{far}`, key: "blindspot_far", unit: "mm" },
        { tex: "s", key: "blindspot_s", unit: "mm" },
        { tex: "r", key: "blindspot_r", unit: "mm" },
        { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
        { tex: "c", key: "blindspot_c", unit: "°" },
      ],
    },
    card: {
      tex: String.raw`w = 85.60\ \text{mm} \cdot \frac{96\ \text{px}}{25.4\ \text{mm}}, \qquad h = 53.98\ \text{mm} \cdot \frac{96\ \text{px}}{25.4\ \text{mm}}`,
      symbols: [
        { tex: "w", key: "blindspot_w", unit: "px" },
        { tex: "h", key: "blindspot_h", unit: "px" },
      ],
    },
  },
  pulfrich: {
    clockwise: {
      tex: String.raw`S = \operatorname{sgn} \tfrac{1}{2} \oint \left( x\,\mathrm{d}z - z\,\mathrm{d}x \right) = -1`,
      symbols: [
        { tex: "S", key: "pulfrich_S" },
        { tex: "x", key: "pulfrich_x", unit: "m" },
        { tex: "z", key: "pulfrich_z", unit: "m" },
      ],
    },
    anticlockwise: {
      tex: String.raw`S = \operatorname{sgn} \tfrac{1}{2} \oint \left( x\,\mathrm{d}z - z\,\mathrm{d}x \right) = +1`,
      symbols: [
        { tex: "S", key: "pulfrich_S" },
        { tex: "x", key: "pulfrich_x", unit: "m" },
        { tex: "z", key: "pulfrich_z", unit: "m" },
      ],
    },
    delay: {
      tex: String.raw`\frac{I}{I_0} = 10^{-d} = \frac{1}{10} \ \Rightarrow\ d = 1, \qquad \Delta t = 15\ \mathrm{ms} \cdot d = 15\ \mathrm{ms}`,
      symbols: [
        { tex: String.raw`I/I_0`, key: "pulfrich_light" },
        { tex: "d", key: "pulfrich_d" },
        { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "ms" },
      ],
    },
    middle: {
      tex: String.raw`s = \frac{\begin{vmatrix} b & -(x_R - \frac{b}{2}) \\ 0 & -D \end{vmatrix}}{\begin{vmatrix} x_L + \frac{b}{2} & -(x_R - \frac{b}{2}) \\ D & -D \end{vmatrix}}, \quad z = s\,D, \quad x_L = A \sin(-\omega\,\Delta t), \ x_R = 0, \ \omega = \sqrt{g/L}`,
      symbols: [
        { tex: "s", key: "pulfrich_s" },
        { tex: "b", key: "pulfrich_b", unit: "m" },
        { tex: "x_L, x_R", key: "pulfrich_xlr", unit: "m" },
        { tex: "D", key: "pulfrich_D", unit: "m" },
        { tex: "z", key: "pulfrich_z", unit: "m" },
        { tex: "A", key: "pulfrich_A", unit: "m" },
        { tex: String.raw`\omega`, key: "pulfrich_omega", unit: "1/s" },
        { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "s" },
        G,
        LENGTH,
      ],
    },
    small_delay: {
      tex: String.raw`\frac{z_{\max} - z_{\min}}{2} \approx \frac{D\,v\,\Delta t}{b}, \qquad v = A\sqrt{g/L}`,
      symbols: [
        { tex: "z", key: "pulfrich_z", unit: "m" },
        { tex: "D", key: "pulfrich_D", unit: "m" },
        { tex: "v", key: "pulfrich_v", unit: "m/s" },
        { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "s" },
        { tex: "b", key: "pulfrich_b", unit: "m" },
        { tex: "A", key: "pulfrich_A", unit: "m" },
        G,
        LENGTH,
      ],
    },
    ends: {
      tex: String.raw`t = \frac{T}{4} + \frac{\Delta t}{2}: \quad x(t) = x(t - \Delta t), \qquad T = 2\pi\sqrt{L/g}`,
      symbols: [
        { tex: "x", key: "pulfrich_x", unit: "m" },
        { tex: "t", key: "pulfrich_t", unit: "s" },
        { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "s" },
        { tex: "T", key: "pulfrich_T", unit: "s" },
        LENGTH,
        G,
      ],
    },
  },
  wheels: {
    road: {
      tex: String.raw`y = -a\cosh\frac{x}{a}, \quad |x| \le a\,\sinh^{-1}1, \qquad L_B = 2a\,\sinh^{-1}1 = 2a\ln\bigl(1 + \sqrt2\bigr)`,
      symbols: [
        { tex: "y", key: "wheels_y", unit: "m" },
        { tex: "x", key: "wheels_x", unit: "m" },
        { tex: "a", key: "wheels_a", unit: "m" },
        { tex: "L_B", key: "wheels_bump", unit: "m" },
      ],
    },
    arc: {
      tex: String.raw`s_B = \ell = 2a`,
      symbols: [
        { tex: "s_B", key: "wheels_arc", unit: "m" },
        { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
        { tex: "a", key: "wheels_a", unit: "m" },
      ],
    },
    level: {
      tex: String.raw`h_A = R = \frac{\ell}{\sqrt2}`,
      symbols: [
        { tex: "h_A", key: "wheels_axle", unit: "m" },
        { tex: "R", key: "wheels_R", unit: "m" },
        { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
      ],
    },
    flat: {
      tex: String.raw`\Delta h = R - r = \frac{\ell}{\sqrt2} - \frac{\ell}{2}`,
      symbols: [
        { tex: String.raw`\Delta h`, key: "wheels_bob", unit: "m" },
        { tex: "R", key: "wheels_R", unit: "m" },
        { tex: "r", key: "wheels_r", unit: "m" },
        { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
      ],
    },
    hexagon: {
      tex: String.raw`a\,\sinh\frac{x_1}{a} = \frac{\ell}{2} = a\tan 30^\circ \quad\Rightarrow\quad L_B = 2x_1 = a\ln 3`,
      symbols: [
        { tex: "x_1", key: "wheels_x1", unit: "m" },
        { tex: "a", key: "wheels_a", unit: "m" },
        { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
        { tex: "L_B", key: "wheels_bump", unit: "m" },
      ],
    },
    triangle: {
      tex: String.raw`d = \max_{0 \le x \le x_1}\Bigl[2a - a\cosh\frac{x_C - 2x_1}{a} - y_C\Bigr], \quad (x_C,\,y_C) = (x,\,2a) + 2a\,\bigl(\cos(-30^\circ - \varphi),\,\sin(-30^\circ - \varphi)\bigr), \quad \tan\varphi = \sinh\frac{x}{a}`,
      symbols: [
        { tex: "d", key: "wheels_cut", unit: "m" },
        { tex: String.raw`x_C,\,y_C`, key: "wheels_corner_pos", unit: "m" },
        { tex: String.raw`\varphi`, key: "wheels_phi", unit: "°" },
        { tex: "x", key: "wheels_x", unit: "m" },
        { tex: "x_1", key: "wheels_x1", unit: "m" },
        { tex: "a", key: "wheels_a", unit: "m" },
      ],
    },
  },
  rollers: {
    perimeter: {
      tex: String.raw`U = \pi\,w`,
      symbols: [
        { tex: "U", key: "rollers_U", unit: "m" },
        { tex: "w", key: "rollers_w", unit: "m" },
      ],
    },
    area: {
      tex: String.raw`A = \tfrac12\,\bigl(\pi - \sqrt3\bigr)\,w^2`,
      symbols: [
        { tex: "A", key: "rollers_A", unit: "m²" },
        { tex: "w", key: "rollers_w", unit: "m" },
      ],
    },
    level: {
      tex: String.raw`b = h(\theta) + h(\theta + 180^\circ) = w`,
      symbols: [
        { tex: "b", key: "rollers_b", unit: "m" },
        { tex: "h", key: "rollers_h", unit: "m" },
        { tex: String.raw`\theta`, key: "rollers_theta", unit: "°" },
        { tex: "w", key: "rollers_w", unit: "m" },
      ],
    },
    turn: {
      tex: String.raw`x_M(X = 2\pi w) - x_M(0) = U = \pi\,w`,
      symbols: [
        { tex: "x_M", key: "rollers_xM", unit: "m" },
        { tex: "X", key: "rollers_X", unit: "m" },
        { tex: "U", key: "rollers_U", unit: "m" },
        { tex: "w", key: "rollers_w", unit: "m" },
      ],
    },
    centre: {
      tex: String.raw`\Delta y_M = \frac{w}{w_1}\Bigl(\max_\theta r(\theta) - \min_\theta r(\theta)\Bigr), \quad r(\theta) = \sqrt{w_1^2 - \sin^2\delta} - \cos\delta, \quad w_1 = 2\cos\frac{180^\circ}{2n}`,
      symbols: [
        { tex: String.raw`\Delta y_M`, key: "rollers_bob", unit: "m" },
        { tex: "r", key: "rollers_r" },
        { tex: String.raw`\delta`, key: "rollers_delta", unit: "°" },
        { tex: "w_1", key: "rollers_w1" },
        { tex: "n", key: "rollers_n" },
        { tex: "w", key: "rollers_w", unit: "m" },
      ],
    },
    pentagon: {
      tex: String.raw`\Delta y_M = \frac{w}{w_1}\Bigl(\max_\theta r(\theta) - \min_\theta r(\theta)\Bigr), \quad w_1 = 2\cos 18^\circ`,
      symbols: [
        { tex: String.raw`\Delta y_M`, key: "rollers_bob", unit: "m" },
        { tex: "r", key: "rollers_r" },
        { tex: "w_1", key: "rollers_w1" },
        { tex: "w", key: "rollers_w", unit: "m" },
      ],
    },
  },
  oloid: {
    area: {
      tex: String.raw`A = 4\pi r^2`,
      symbols: [
        { tex: "A", key: "oloid_A", unit: "m²" },
        { tex: "r", key: "oloid_r", unit: "m" },
      ],
    },
    volume: {
      tex: String.raw`V = \tfrac23\Bigl(2E\bigl(\tfrac34\bigr) + K\bigl(\tfrac34\bigr)\Bigr)\,r^3 \approx 3.0524184684\,r^3`,
      symbols: [
        { tex: "V", key: "oloid_V", unit: "m³" },
        { tex: "K, E", key: "oloid_KE" },
        { tex: "r", key: "oloid_r", unit: "m" },
      ],
    },
    line: {
      tex: String.raw`\ell = \sqrt3\,r`,
      symbols: [
        { tex: String.raw`\ell`, key: "oloid_l", unit: "m" },
        { tex: "r", key: "oloid_r", unit: "m" },
      ],
    },
    bob: {
      tex: String.raw`h = \frac{r\,(2 + \cos t)}{2\sqrt{2\,(1 + \cos t)}}, \qquad \Delta h = r\Bigl(\frac34 - \frac{\sqrt2}{2}\Bigr)`,
      symbols: [
        { tex: "h", key: "oloid_h", unit: "m" },
        { tex: "t", key: "oloid_t", unit: "rad" },
        { tex: String.raw`\Delta h`, key: "oloid_dh", unit: "m" },
        { tex: "r", key: "oloid_r", unit: "m" },
      ],
    },
    advance: {
      tex: String.raw`\Delta x = 4\,I_A\bigl(\tfrac{2\pi}{3}\bigr)\,r = \frac{8\pi\sqrt3}{9}\,r, \qquad I_A\bigl(\tfrac{2\pi}{3}\bigr) = \frac{2\pi\sqrt3}{9}`,
      symbols: [
        { tex: String.raw`\Delta x`, key: "oloid_dx", unit: "m" },
        { tex: "I_A", key: "oloid_I" },
        { tex: "r", key: "oloid_r", unit: "m" },
      ],
    },
    level: {
      tex: String.raw`d = \sqrt2\,r: \qquad \Delta h = 0`,
      symbols: [
        { tex: "d", key: "oloid_d", unit: "m" },
        { tex: String.raw`\Delta h`, key: "oloid_dh", unit: "m" },
        { tex: "r", key: "oloid_r", unit: "m" },
      ],
    },
  },
  slot: {
    ruled: {
      tex: String.raw`\rho(z) = a\,\sqrt{1 + \frac{z^2}{c^2}}, \qquad c = \frac{a}{\tan\varphi}`,
      symbols: [
        { tex: String.raw`\rho`, key: "slot_rho", unit: "m" },
        { tex: "a", key: "slot_a", unit: "m" },
        { tex: "z", key: "slot_z", unit: "m" },
        { tex: "c", key: "slot_c", unit: "m" },
        { tex: String.raw`\varphi`, key: "slot_phi", unit: "°" },
      ],
    },
    section: {
      tex: String.raw`x = a\cosh v, \quad z = c\sinh v; \qquad z = -c:\; x = \sqrt2\,a`,
      symbols: [
        { tex: "x", key: "slot_x", unit: "m" },
        { tex: "z", key: "slot_z", unit: "m" },
        { tex: "v", key: "slot_v" },
        { tex: "a", key: "slot_a", unit: "m" },
        { tex: "c", key: "slot_c", unit: "m" },
      ],
    },
    asymptote: {
      tex: String.raw`z = \pm\frac{c}{a}\,x, \qquad \arctan\frac{a}{c} = \varphi`,
      symbols: [
        { tex: "z", key: "slot_z", unit: "m" },
        { tex: "x", key: "slot_x", unit: "m" },
        { tex: "c", key: "slot_c", unit: "m" },
        { tex: "a", key: "slot_a", unit: "m" },
        { tex: String.raw`\varphi`, key: "slot_phi", unit: "°" },
      ],
    },
    bend: {
      tex: String.raw`R_T = \frac{c^2}{a}`,
      symbols: [
        { tex: "R_T", key: "slot_RT", unit: "m" },
        { tex: "c", key: "slot_c", unit: "m" },
        { tex: "a", key: "slot_a", unit: "m" },
      ],
    },
    waist: {
      tex: String.raw`\tfrac12\,\bigl(x_{\max} - x_{\min}\bigr)_{z = 0} = r`,
      symbols: [
        { tex: String.raw`x_{\max},\, x_{\min}`, key: "slot_xrange", unit: "m" },
        { tex: "r", key: "slot_r", unit: "m" },
      ],
    },
  },
  polarizer: {
    half: {
      tex: String.raw`\frac{I_1}{I_L} = \frac12`,
      symbols: [POL_I1, POL_IL],
    },
    malus: {
      tex: String.raw`I = I_0\,\cos^2\theta, \qquad \theta = 30^\circ`,
      symbols: [POL_I, POL_I0, POL_THETA],
    },
    crossed: {
      tex: String.raw`I = I_0\,\cos^2 90^\circ = 0`,
      symbols: [POL_I, POL_I0],
    },
    third: {
      tex: String.raw`I_3 = \tfrac12\cdot\tfrac12\cdot\tfrac12\,I_L = \tfrac18\,I_L`,
      symbols: [POL_I3, POL_IL],
    },
    slanted: {
      tex: String.raw`I_3 = \tfrac12\,I_L\,\cos^2 30^\circ\,\cos^2 60^\circ = \tfrac{3}{32}\,I_L`,
      symbols: [POL_I3, POL_IL],
    },
    many: {
      tex: String.raw`I = \tfrac12\,I_L\left(\cos^2\frac{90^\circ}{n+1}\right)^{n+1}, \qquad n = 10`,
      symbols: [POL_I, POL_IL, { tex: "n", key: "pol_n" }],
    },
    polaroid_one: {
      tex: String.raw`\frac{I_1}{I_L} = \tfrac12\,(k_1 + k_2) \approx 0.38, \qquad \frac{k_2}{k_1} = \frac{1}{500}`,
      symbols: [POL_I1, POL_IL, POL_K1, POL_K2],
    },
    polaroid_crossed: {
      tex: String.raw`\frac{I}{I_L} = \tfrac12\,(k_1 k_2 + k_2 k_1) = k_1^2\,\varepsilon, \qquad \varepsilon = \frac{k_2}{k_1} = \frac{1}{500}`,
      symbols: [POL_I, POL_IL, POL_K1, POL_K2, { tex: String.raw`\varepsilon`, key: "pol_eps" }],
    },
  },
  jet: {
    critical: {
      tex: String.raw`\theta_c = \arcsin\frac{n_2}{n_1}`,
      symbols: [
        { tex: String.raw`\theta_c`, key: "jet_critical", unit: "°" },
        { tex: "n_1", key: "jet_n1" },
        { tex: "n_2", key: "jet_n2" },
      ],
    },
    snell: {
      tex: String.raw`\frac{\sin\theta_1}{\sin\theta_2} = \frac{n_2}{n_1}`,
      symbols: [
        { tex: String.raw`\theta_1`, key: "jet_incidence", unit: "°" },
        { tex: String.raw`\theta_2`, key: "jet_refraction", unit: "°" },
        { tex: "n_1", key: "jet_n1" },
        { tex: "n_2", key: "jet_n2" },
      ],
    },
    fresnel: {
      tex: String.raw`T = 1 - \tfrac12\,(R_s + R_p), \qquad R_s = \left(\frac{n_1\cos\theta_1 - n_2\cos\theta_2}{n_1\cos\theta_1 + n_2\cos\theta_2}\right)^2, \qquad R_p = \left(\frac{n_1\cos\theta_2 - n_2\cos\theta_1}{n_1\cos\theta_2 + n_2\cos\theta_1}\right)^2`,
      symbols: [
        { tex: "T", key: "jet_let_out" },
        { tex: "R_s, R_p", key: "reflectance" },
        { tex: String.raw`\theta_1`, key: "jet_incidence", unit: "°" },
        { tex: String.raw`\theta_2`, key: "jet_refraction", unit: "°" },
        { tex: "n_1", key: "jet_n1" },
        { tex: "n_2", key: "jet_n2" },
      ],
    },
    landing: {
      tex: String.raw`x = v\,t, \qquad v = \sqrt{2 g h}, \qquad t = \sqrt{\frac{2H}{g}}`,
      symbols: [
        { tex: "x", key: "jet_landing", unit: "m" },
        { tex: "v", key: "jet_speed", unit: "m/s" },
        { tex: "t", key: "jet_fall", unit: "s" },
        G,
        { tex: "h", key: "jet_level", unit: "m" },
        { tex: "H", key: "jet_drop", unit: "m" },
      ],
    },
  },
  ship: {
    metacentric_height: {
      tex: String.raw`GM = KB + \frac{I_t}{\nabla} - KG, \qquad KB = \frac{d}{2}, \qquad I_t = \frac{L\,b^3}{12}, \qquad \nabla = L\,b\,d = \frac{m}{\rho}`,
      symbols: [
        { tex: "GM", key: "ship_GM", unit: "m" },
        { tex: "KB", key: "ship_KB", unit: "m" },
        { tex: "I_t", key: "ship_It", unit: "m⁴" },
        { tex: String.raw`\nabla`, key: "ship_volume", unit: "m³" },
        { tex: "KG", key: "ship_KG", unit: "m" },
        { tex: "d", key: "ship_d", unit: "m" },
        { tex: "L", key: "ship_L", unit: "m" },
        { tex: "b", key: "ship_b", unit: "m" },
        { tex: "m", key: "ship_m", unit: "kg" },
        { tex: String.raw`\rho`, key: "ship_rho", unit: "kg/m³" },
      ],
    },
    wall_sided: {
      tex: String.raw`GZ_\varphi = GN_\varphi\,\sin\varphi, \qquad GN_\varphi = KB + \frac{I_t}{\nabla}\left(1 + \tfrac12\tan^2\varphi\right) - KG`,
      symbols: [
        { tex: String.raw`GZ_\varphi`, key: "ship_GZ", unit: "m" },
        { tex: String.raw`GN_\varphi`, key: "ship_GN", unit: "m" },
        { tex: String.raw`\varphi`, key: "ship_phi", unit: "°" },
        { tex: "KB", key: "ship_KB", unit: "m" },
        { tex: "I_t", key: "ship_It", unit: "m⁴" },
        { tex: String.raw`\nabla`, key: "ship_volume", unit: "m³" },
        { tex: "KG", key: "ship_KG", unit: "m" },
      ],
    },
    on_its_side: {
      tex: String.raw`GZ(90^\circ) = KB_{90} - KG = \tfrac12\,H - KG`,
      symbols: [
        { tex: "GZ", key: "ship_GZ", unit: "m" },
        { tex: "KB_{90}", key: "ship_KB90", unit: "m" },
        { tex: "H", key: "ship_H", unit: "m" },
        { tex: "KG", key: "ship_KG", unit: "m" },
      ],
    },
    roll_period: {
      tex: String.raw`T = 2\pi\sqrt{\frac{a_{44}^2 + k^2}{g\,GM}}, \qquad a_{44} = 0, \qquad k^2 = \frac{I}{m}`,
      symbols: [
        T_PERIOD,
        { tex: "a_{44}", key: "ship_a44", unit: "m" },
        { tex: "k", key: "ship_k", unit: "m" },
        G,
        { tex: "GM", key: "ship_GM", unit: "m" },
        { tex: "I", key: "ship_I", unit: "kg·m²" },
        { tex: "m", key: "ship_m", unit: "kg" },
      ],
    },
  },
  diver: {
    reserve: {
      tex: String.raw`\Delta m = \rho\,(V_g + V_0) - m`,
      symbols: [{ tex: String.raw`\Delta m`, key: "diver_reserve", unit: "kg" }, D_RHO, D_VG, D_V0, D_M],
    },
    sinks_from_top: {
      tex: String.raw`p_0 V_0 = (p_0 + \Delta p)\,V^*, \qquad \rho\,(V_g + V^*) = m \;\Rightarrow\; \Delta p = \frac{p_0 V_0}{m/\rho - V_g} - p_0`,
      symbols: [D_P0, D_V0, D_DP, D_VSTAR, D_RHO, D_VG, D_M],
    },
    rises_from_bottom: {
      tex: String.raw`p_0 V_0 = (p_0 + \Delta p + \rho g H)\,V^* \;\Rightarrow\; \Delta p = \frac{p_0 V_0}{m/\rho - V_g} - p_0 - \rho g H`,
      symbols: [D_P0, D_V0, D_DP, D_RHO, G, { tex: "H", key: "diver_H", unit: "m" }, D_VSTAR, D_M, D_VG],
    },
    leaves_hover: {
      tex: String.raw`\delta z = \delta z_0 \cosh\!\left(\sqrt{k}\,t\right), \qquad k = \frac{\rho^2 g^2 V^*}{p^*\left(m + \tfrac12\rho\,(V_g + V^*)\right)}, \qquad p^* = p_0 + \Delta p + \rho g z^*`,
      symbols: [
        { tex: String.raw`\delta z`, key: "diver_dz", unit: "m" },
        TIME,
        { tex: "k", key: "diver_k", unit: "1/s²" },
        D_RHO,
        G,
        D_VSTAR,
        { tex: "p^*", key: "diver_pstar", unit: "Pa" },
        D_M,
        D_VG,
        D_P0,
        D_DP,
        { tex: "z^*", key: "diver_zstar", unit: "m" },
      ],
    },
  },
  cone: {
    axis_path: {
      tex: String.raw`\sin\delta = \tan\beta\,\cos\gamma\,\tan\alpha, \qquad \Delta z = l\,\tan(\delta - \gamma)`,
      symbols: [DELTA, BETA_RAIL, GAMMA_RAIL, ALPHA_CONE, DZ_AXIS, { tex: "l", key: "l_rails", unit: "m" }],
    },
    threshold: {
      tex: String.raw`\sin(\delta - \gamma) = 0 \;\Rightarrow\; \tan\gamma^* = \tan\alpha\,\tan\beta`,
      symbols: [DELTA, GAMMA_RAIL, { tex: String.raw`\gamma^*`, key: "gamma_star", unit: "°" }, ALPHA_CONE, BETA_RAIL],
    },
    speed: {
      tex: String.raw`\tfrac12\left(1 + \frac{I}{M a^2}\right)v^2 = g\,\Delta z, \qquad I = \tfrac{3}{10}\,M R^2`,
      symbols: [
        INERTIA,
        MASS_WHEEL,
        { tex: "a", key: "a_roll", unit: "m" },
        V,
        G,
        DZ_AXIS,
        { tex: "R", key: "radius_cone", unit: "m" },
      ],
    },
  },
  string: {
    fundamental: {
      tex: String.raw`f = \frac{v}{2L} = \frac{1}{2L}\sqrt{\frac{T}{\mu}}, \qquad v = \sqrt{\frac{T}{\mu}}`,
      symbols: [
        { tex: "f", key: "string_f", unit: "Hz" },
        { tex: "v", key: "string_v", unit: "m/s" },
        { tex: "L", key: "string_L", unit: "m" },
        { tex: "T", key: "string_T", unit: "N" },
        { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
      ],
    },
    third: {
      tex: String.raw`f_n = \frac{n}{2L}\sqrt{\frac{T}{\mu}}`,
      symbols: [
        { tex: "f_n", key: "string_fn", unit: "Hz" },
        { tex: "n", key: "string_n" },
        { tex: "L", key: "string_L", unit: "m" },
        { tex: "T", key: "string_T", unit: "N" },
        { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
      ],
    },
    pull: {
      tex: String.raw`T = \mu\left(\frac{2Lf}{n}\right)^2`,
      symbols: [
        { tex: "T", key: "string_T", unit: "N" },
        { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
        { tex: "L", key: "string_L", unit: "m" },
        { tex: "f", key: "string_drive", unit: "Hz" },
        { tex: "n", key: "string_n" },
      ],
    },
    loops: {
      tex: String.raw`N_{\text{nodes}} = n + 1, \qquad N_{\text{loops}} = n`,
      symbols: [
        { tex: String.raw`N_{\text{nodes}}`, key: "string_nodes" },
        { tex: String.raw`N_{\text{loops}}`, key: "string_loops" },
        { tex: "n", key: "string_n" },
      ],
    },
    speed: {
      tex: String.raw`v = \lambda f = 2\,d\,f, \qquad d = \frac{\lambda}{2}, \qquad v = \sqrt{\frac{T}{\mu}}`,
      symbols: [
        { tex: "v", key: "string_v", unit: "m/s" },
        { tex: String.raw`\lambda`, key: "string_lambda", unit: "m" },
        { tex: "f", key: "string_drive", unit: "Hz" },
        { tex: "d", key: "string_d", unit: "m" },
        { tex: "T", key: "string_T", unit: "N" },
        { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
      ],
    },
    settled: {
      tex: String.raw`Y(x) = A\,\frac{\sin\big(\kappa\,(L - x)\big)}{\sin(\kappa L)}, \qquad \kappa^2 = \left(\Omega^2 - i\gamma\Omega\right)\frac{\mu}{T}`,
      symbols: [
        { tex: "Y(x)", key: "string_Y", unit: "m" },
        { tex: "x", key: "string_x", unit: "m" },
        { tex: "A", key: "string_A", unit: "m" },
        { tex: String.raw`\kappa`, key: "string_kappa", unit: "1/m" },
        { tex: "L", key: "string_L", unit: "m" },
        { tex: String.raw`\Omega`, key: "string_Omega", unit: "1/s" },
        { tex: String.raw`\gamma`, key: "string_gamma", unit: "1/s" },
        { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
        { tex: "T", key: "string_T", unit: "N" },
      ],
    },
  },
  rubens: {
    fundamental: {
      tex: String.raw`\lambda = \frac{2L}{n}, \qquad f = \frac{v}{\lambda} = \frac{n\,v}{2L}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "rubens_lambda", unit: "m" },
        { tex: "L", key: "rubens_L", unit: "m" },
        { tex: "n", key: "rubens_n" },
        { tex: "f", key: "rubens_f", unit: "Hz" },
        { tex: "v", key: "rubens_v", unit: "m/s" },
      ],
    },
    air: {
      tex: String.raw`f = \frac{n\,v}{2L}, \qquad v_{\text{air}} = 343\ \mathrm{m/s}`,
      symbols: [
        { tex: "f", key: "rubens_f", unit: "Hz" },
        { tex: "n", key: "rubens_n" },
        { tex: String.raw`v, v_{\text{air}}`, key: "rubens_v_air", unit: "m/s" },
        { tex: "L", key: "rubens_L", unit: "m" },
      ],
    },
    spacing: {
      tex: String.raw`c = \lambda f, \qquad d = \frac{\lambda}{2} = \frac{c}{2f}`,
      symbols: [
        { tex: "c", key: "rubens_c", unit: "m/s" },
        { tex: String.raw`\lambda`, key: "rubens_lambda", unit: "m" },
        { tex: "f", key: "rubens_tone", unit: "Hz" },
        { tex: "d", key: "rubens_d", unit: "m" },
      ],
    },
    tall: {
      tex: String.raw`N_{\text{nodes}} = n, \qquad N_{\text{antinodes}} = n + 1`,
      symbols: [
        { tex: String.raw`N_{\text{nodes}}`, key: "rubens_nodes" },
        { tex: String.raw`N_{\text{antinodes}}`, key: "rubens_antinodes" },
        { tex: "n", key: "rubens_n" },
      ],
    },
    speed: {
      tex: String.raw`c = \lambda f = 2\,d\,f`,
      symbols: [
        { tex: "c", key: "rubens_c", unit: "m/s" },
        { tex: String.raw`\lambda`, key: "rubens_lambda", unit: "m" },
        { tex: "f", key: "rubens_tone", unit: "Hz" },
        { tex: "d", key: "rubens_d", unit: "m" },
      ],
    },
    flow: {
      tex: String.raw`\frac{h}{h_0} = \frac{\bar Q}{Q_0} = \Big\langle \sqrt{\max(0,\ 1 + r\sin\theta)} \Big\rangle_\theta, \qquad r = \frac{|\hat p|}{p_g}`,
      symbols: [
        { tex: String.raw`h, h_0`, key: "rubens_h", unit: "m" },
        { tex: String.raw`\bar Q, Q_0`, key: "rubens_q", unit: "m³/s" },
        { tex: "r", key: "rubens_r" },
        { tex: String.raw`\theta`, key: "rubens_theta", unit: "rad" },
        { tex: String.raw`|\hat p|`, key: "rubens_p", unit: "Pa" },
        { tex: "p_g", key: "rubens_pg", unit: "Pa" },
      ],
    },
  },
  shepard: {
    octaves: {
      tex: String.raw`\frac{f_{k+1}}{f_k} = 2`,
      symbols: [
        { tex: "f_k", key: "shepard_fk", unit: "Hz" },
        { tex: "f_{k+1}", key: "shepard_fk1", unit: "Hz" },
      ],
    },
    semitone: {
      tex: String.raw`\frac{f'}{f} = 2^{1/12} \approx 1.0595`,
      symbols: [
        { tex: "f", key: "shepard_f_c", unit: "Hz" },
        { tex: "f'", key: "shepard_f_cs", unit: "Hz" },
      ],
    },
    cycle: {
      tex: String.raw`\{(f_k, W_k)\}_{s + 12} = \{(f_k, W_k)\}_{s}`,
      symbols: [
        { tex: "f_k", key: "shepard_fk", unit: "Hz" },
        { tex: "W_k", key: "shepard_wk" },
        { tex: "s", key: "shepard_s" },
      ],
    },
    weights: {
      tex: String.raw`W = \tfrac12\left(1 + \cos\frac{\pi\,d}{D}\right), \qquad d = -12, \quad D = 36`,
      symbols: [
        { tex: "W", key: "shepard_W" },
        { tex: "d", key: "shepard_d" },
        { tex: "D", key: "shepard_D" },
      ],
    },
    middle: {
      tex: String.raw`W_{F\sharp 4} = W_{F\sharp 5} = \tfrac12\left(1 + \cos\frac{\pi \cdot 6}{12}\right) = \tfrac12`,
      symbols: [
        { tex: String.raw`W_{F\sharp 4}`, key: "shepard_W_fs4" },
        { tex: String.raw`W_{F\sharp 5}`, key: "shepard_W_fs5" },
      ],
    },
    half_octave: {
      tex: String.raw`\log_2 \bar f = \frac{\sum_k W_k \log_2 f_k}{\sum_k W_k}, \qquad \bar f_{F\sharp} = \bar f_{C} = f_p`,
      symbols: [
        { tex: String.raw`\bar f`, key: "shepard_fbar", unit: "Hz" },
        { tex: "W_k", key: "shepard_wk" },
        { tex: "f_k", key: "shepard_fk", unit: "Hz" },
        { tex: "f_p", key: "shepard_fp", unit: "Hz" },
      ],
    },
  },
  echo: {
    delay: {
      tex: String.raw`t_E = \frac{2L}{c}, \qquad c = 331.32\ \tfrac{\text{m}}{\text{s}}\,\sqrt{1 + \frac{\theta}{273.15\ ^\circ\text{C}}}`,
      symbols: [
        { tex: "t_E", key: "echo_tE", unit: "s" },
        { tex: "L", key: "echo_L", unit: "m" },
        { tex: "c", key: "echo_c", unit: "m/s" },
        { tex: String.raw`\theta`, key: "echo_theta", unit: "°C" },
      ],
    },
    wall: {
      tex: String.raw`\alpha = \frac{L_p}{2Ac}\,\sqrt{\pi f \nu}\,\left(1 + \frac{\gamma - 1}{\sqrt{\nu/a_T}}\right), \qquad \frac{L_p}{A} = \frac{2}{a}`,
      symbols: [
        { tex: String.raw`\alpha`, key: "echo_alpha", unit: "1/m" },
        { tex: "L_p", key: "echo_Lp", unit: "m" },
        { tex: "A", key: "echo_A", unit: "m²" },
        { tex: "c", key: "echo_c", unit: "m/s" },
        { tex: "f", key: "echo_f", unit: "Hz" },
        { tex: String.raw`\nu`, key: "echo_nu", unit: "m²/s" },
        { tex: String.raw`\gamma`, key: "echo_gamma" },
        { tex: "a_T", key: "echo_aT", unit: "m²/s" },
        { tex: "a", key: "echo_a", unit: "m" },
      ],
    },
    reflection: {
      tex: String.raw`1 - |R| = \beta\,(ka)^2 + o\big((ka)^2\big), \qquad \beta = \tfrac{1}{2}, \qquad k = \frac{2\pi f}{c}`,
      symbols: [
        { tex: "R", key: "echo_R" },
        { tex: String.raw`\beta`, key: "echo_beta" },
        { tex: "k", key: "echo_k", unit: "1/m" },
        { tex: "a", key: "echo_a", unit: "m" },
        { tex: "f", key: "echo_f", unit: "Hz" },
      ],
    },
    end: {
      tex: String.raw`\frac{\delta}{a} \to \eta = 0.6133 \qquad (ka \to 0)`,
      symbols: [
        { tex: String.raw`\delta`, key: "echo_delta", unit: "m" },
        { tex: String.raw`\eta`, key: "echo_eta" },
        { tex: "a", key: "echo_a", unit: "m" },
        { tex: "k", key: "echo_k", unit: "1/m" },
      ],
    },
    cutoff: {
      tex: String.raw`f_c = \frac{j'_{11}\,c}{2\pi a}, \qquad j'_{11} = 1.84118`,
      symbols: [
        { tex: "f_c", key: "echo_fc", unit: "Hz" },
        { tex: "j'_{11}", key: "echo_j11" },
        { tex: "c", key: "echo_c", unit: "m/s" },
        { tex: "a", key: "echo_a", unit: "m" },
      ],
    },
    damping: {
      tex: String.raw`\Delta = 20\log_{10}(e)\cdot 2L\alpha - 20\log_{10}|R|, \qquad |R| = \left|1 - i\,\frac{ka}{1.2266}\right|^{-1.504}`,
      symbols: [
        { tex: String.raw`\Delta`, key: "echo_loss", unit: "dB" },
        { tex: "L", key: "echo_L", unit: "m" },
        { tex: String.raw`\alpha`, key: "echo_alpha", unit: "1/m" },
        { tex: "R", key: "echo_R" },
        { tex: "k", key: "echo_k", unit: "1/m" },
        { tex: "a", key: "echo_a", unit: "m" },
      ],
    },
  },
  drum: {
    first_zero: {
      tex: String.raw`J_0(j_{01}) = \sum_{k=0}^{\infty} \frac{(-1)^k}{(k!)^2}\left(\frac{j_{01}}{2}\right)^{2k} = 0, \qquad j_{01} \approx 2.40483`,
      symbols: [
        { tex: "J_0", key: "drum_J0" },
        { tex: "j_{01}", key: "drum_j01" },
      ],
    },
    fundamental: {
      tex: String.raw`f_{01} = \frac{\omega_{01}}{2\pi} = \frac{\alpha_{01}\,c}{2\pi a}, \qquad c = \sqrt{\frac{T}{\sigma}} = \sqrt{\frac{400\ \text{N/m}}{0.25\ \text{kg/m}^2}} = 40\ \text{m/s}`,
      symbols: [
        { tex: "f_{01}", key: "drum_f01", unit: "Hz" },
        { tex: String.raw`\omega_{01}`, key: "drum_omega", unit: "1/s" },
        { tex: String.raw`\alpha_{01}`, key: "drum_alpha" },
        { tex: "c", key: "drum_c", unit: "m/s" },
        { tex: "a", key: "drum_a", unit: "m" },
        { tex: "T", key: "drum_T", unit: "N/m" },
        { tex: String.raw`\sigma`, key: "drum_sigma", unit: "kg/m²" },
      ],
    },
    ratio_11: {
      tex: String.raw`\frac{f_{11}}{f_{01}} = \frac{\alpha_{11}}{\alpha_{01}} = \frac{3.83171}{2.40483}`,
      symbols: [
        { tex: "f_{mn}", key: "drum_fmn", unit: "Hz" },
        { tex: String.raw`\alpha_{mn}`, key: "drum_alpha" },
      ],
    },
    ratio_02: {
      tex: String.raw`\frac{f_{02}}{f_{01}} = \frac{\alpha_{02}}{\alpha_{01}} = \frac{5.52008}{2.40483}`,
      symbols: [
        { tex: "f_{mn}", key: "drum_fmn", unit: "Hz" },
        { tex: String.raw`\alpha_{mn}`, key: "drum_alpha" },
      ],
    },
    nodal_ring: {
      tex: String.raw`J_0\!\left(\alpha_{02}\,\frac{r}{a}\right) = J_0(\alpha_{01}) = 0 \quad\Rightarrow\quad \frac{r}{a} = \frac{\alpha_{01}}{\alpha_{02}} = \frac{2.40483}{5.52008}`,
      symbols: [
        { tex: "J_0", key: "drum_J0" },
        { tex: String.raw`\alpha_{mn}`, key: "drum_alpha" },
        { tex: "r", key: "drum_r", unit: "m" },
        { tex: "a", key: "drum_a", unit: "m" },
      ],
    },
    strobe: {
      tex: String.raw`f' = \min_N \left|f_{21} + N f_s\right| = |217.9625 - 217|\ \text{Hz}, \qquad f_{21} = \frac{\alpha_{21}\,c}{2\pi a}`,
      symbols: [
        { tex: "f'", key: "drum_fseen", unit: "Hz" },
        { tex: "f_{21}", key: "drum_fmn", unit: "Hz" },
        { tex: "N", key: "drum_N" },
        { tex: "f_s", key: "drum_fs", unit: "Hz" },
        { tex: String.raw`\alpha_{21}`, key: "drum_alpha" },
      ],
    },
  },
  terrella: {
    gyroradius: {
      tex: String.raw`r_c = \frac{\gamma\,m\,v}{|q|\,B}, \qquad \gamma = 1 + \frac{E_K}{m c^2}, \qquad v = c\,\sqrt{1 - \frac{1}{\gamma^2}}`,
      symbols: [
        { tex: "r_c", key: "terrella_rc", unit: "mm" },
        { tex: String.raw`\gamma`, key: "terrella_gamma" },
        { tex: "m", key: "terrella_m", unit: "kg" },
        { tex: "v", key: "terrella_v", unit: "m/s" },
        { tex: "q", key: "terrella_q", unit: "C" },
        { tex: "B", key: "terrella_B", unit: "T" },
        { tex: "E_K", key: "terrella_EK", unit: "eV" },
        { tex: "c", key: "terrella_c", unit: "m/s" },
      ],
    },
    dipole: {
      tex: String.raw`|\vec B| = \frac{\mu_0\,M}{4\pi\,a^3}\,\sqrt{4\cos^2\theta + \sin^2\theta} = B_0\,\sqrt{4\cos^2 40^\circ + \sin^2 40^\circ}`,
      symbols: [
        { tex: String.raw`\vec B`, key: "terrella_B", unit: "mT" },
        { tex: String.raw`\mu_0`, key: "terrella_mu0", unit: "T·m/A" },
        { tex: "M", key: "terrella_M", unit: "A·m²" },
        { tex: "a", key: "terrella_a", unit: "m" },
        { tex: String.raw`\theta`, key: "terrella_theta", unit: "°" },
        { tex: "B_0", key: "terrella_B0", unit: "mT" },
      ],
    },
    stormer: {
      tex: String.raw`C_{st} = \sqrt{\frac{M\,q\,\mu_0}{4\pi\,\gamma\,m\,v}}, \qquad M = \frac{4\pi\,a^3 B_0}{\mu_0}`,
      symbols: [
        { tex: "C_{st}", key: "terrella_Cst", unit: "cm" },
        { tex: "M", key: "terrella_M", unit: "A·m²" },
        { tex: "q", key: "terrella_q", unit: "C" },
        { tex: String.raw`\mu_0`, key: "terrella_mu0", unit: "T·m/A" },
        { tex: String.raw`\gamma`, key: "terrella_gamma" },
        { tex: "m", key: "terrella_m", unit: "kg" },
        { tex: "v", key: "terrella_v", unit: "m/s" },
        { tex: "a", key: "terrella_a", unit: "m" },
        { tex: "B_0", key: "terrella_B0", unit: "T" },
      ],
    },
    ring: {
      tex: String.raw`C_{st}\,\frac{\cos^2\lambda}{1 + \sqrt{1 + \cos^3\lambda}} = a \quad\Rightarrow\quad \lambda = 42.28^\circ`,
      symbols: [
        { tex: "C_{st}", key: "terrella_Cst", unit: "cm" },
        { tex: String.raw`\lambda`, key: "terrella_lambda", unit: "°" },
        { tex: "a", key: "terrella_a", unit: "cm" },
      ],
    },
    speed: {
      tex: String.raw`\frac{\vec v_{k+1/2} - \vec v_{k-1/2}}{\Delta t} = \frac{q}{m}\,\frac{\vec v_{k+1/2} + \vec v_{k-1/2}}{2} \times \vec B \quad\Rightarrow\quad |\vec v_{k+1/2}| = |\vec v_{k-1/2}|`,
      symbols: [
        { tex: String.raw`\vec v_{k\pm1/2}`, key: "terrella_vk", unit: "m/s" },
        { tex: String.raw`\Delta t`, key: "terrella_dt", unit: "s" },
        { tex: "q", key: "terrella_q", unit: "C" },
        { tex: "m", key: "terrella_m", unit: "kg" },
        { tex: String.raw`\vec B`, key: "terrella_B", unit: "T" },
      ],
    },
  },
  pluck: {
    open: {
      tex: String.raw`f = \frac{v}{2L} = \frac{1}{2L}\sqrt{\frac{T}{\mu}} = \frac{1}{2\ \text{m}}\sqrt{\frac{121\ \text{N}}{0.0025\ \text{kg/m}}} = 110\ \text{Hz}`,
      symbols: [
        { tex: "f", key: "pluck_f", unit: "Hz" },
        { tex: "v", key: "pluck_v", unit: "m/s" },
        { tex: "L", key: "pluck_L", unit: "m" },
        { tex: "T", key: "pluck_T", unit: "N" },
        { tex: String.raw`\mu`, key: "pluck_mu", unit: "kg/m" },
      ],
    },
    fifth: {
      tex: String.raw`f_1 \propto \frac{1}{L}: \qquad \frac{f_1\!\left(\tfrac{2}{3}L\right)}{f_1(L)} = \frac{L}{\tfrac{2}{3}L} = \frac{3}{2}`,
      symbols: [
        { tex: "f_1", key: "pluck_f1", unit: "Hz" },
        { tex: "L", key: "pluck_L", unit: "m" },
      ],
    },
    swing: {
      tex: String.raw`A_n = \frac{2h}{n^2\pi^2}\,\frac{L^2}{d(L - d)}\,\sin\frac{dn\pi}{L}, \qquad n = 2,\ d = 0.2\ \text{m},\ h = 5\ \text{mm}`,
      symbols: [
        { tex: "A_n", key: "pluck_An", unit: "mm" },
        { tex: "h", key: "pluck_h", unit: "mm" },
        { tex: "n", key: "pluck_n" },
        { tex: "d", key: "pluck_d", unit: "m" },
        { tex: "L", key: "pluck_L", unit: "m" },
      ],
    },
    young: {
      tex: String.raw`d = \frac{L}{2}: \qquad A_n \propto \sin\frac{n\pi}{2} = 0 \quad (n = 2, 4, \ldots, 12)`,
      symbols: [
        { tex: "A_n", key: "pluck_An", unit: "mm" },
        { tex: "n", key: "pluck_n" },
        { tex: "d", key: "pluck_d", unit: "m" },
        { tex: "L", key: "pluck_L", unit: "m" },
      ],
    },
    mirror: {
      tex: String.raw`y\!\left(x, \tfrac{T_1}{2}\right) = -\,y_0(L - x), \qquad y\!\left(L - d, \tfrac{T_1}{2}\right) = -h`,
      symbols: [
        { tex: "y", key: "pluck_y", unit: "mm" },
        { tex: "y_0", key: "pluck_y0", unit: "mm" },
        { tex: "x", key: "pluck_x", unit: "m" },
        { tex: "T_1", key: "pluck_T1", unit: "s" },
        { tex: "d", key: "pluck_d", unit: "m" },
        { tex: "h", key: "pluck_h", unit: "mm" },
      ],
    },
    series: {
      tex: String.raw`y(x, t) = \sum_{n=1}^{10\,000} A_n \sin\frac{n\pi x}{L}\,\cos\!\left(2\pi\,\frac{nc}{2L}\,t\right), \qquad x = 0.35\ \text{m},\ t = 0.3\,\frac{2L}{c}`,
      symbols: [
        { tex: "y", key: "pluck_y", unit: "mm" },
        { tex: "A_n", key: "pluck_An", unit: "mm" },
        { tex: "x", key: "pluck_x", unit: "m" },
        { tex: "t", key: "pluck_t", unit: "s" },
        { tex: "c", key: "pluck_c", unit: "m/s" },
        { tex: "L", key: "pluck_L", unit: "m" },
      ],
    },
  },
  ramp: {
    quarter: {
      tex: String.raw`s = \tfrac{1}{2}\,a\,t^2: \qquad \frac{t(L/4)}{t(L)} = \sqrt{\frac{L/4}{L}} = \frac{1}{2}`,
      symbols: [
        { tex: "s", key: "ramp_s", unit: "m" },
        { tex: "a", key: "ramp_a", unit: "m/s²" },
        { tex: "t", key: "ramp_t", unit: "s" },
        { tex: "L", key: "ramp_L", unit: "m" },
      ],
    },
    odd: {
      tex: String.raw`\frac{s(4\,\Delta t) - s(3\,\Delta t)}{s(\Delta t)} = \frac{16 - 9}{1} = 7`,
      symbols: [
        { tex: "s", key: "ramp_s", unit: "m" },
        { tex: String.raw`\Delta t`, key: "ramp_dt", unit: "s" },
      ],
    },
    rolling: {
      tex: String.raw`a = \frac{g\,\sin\theta}{1 + (r_g/r)^2}, \quad r_g^2 = \frac{I}{m} = \tfrac{2}{5}\,r^2: \qquad a = \tfrac{5}{7} \cdot 9.80665\ \tfrac{\text{m}}{\text{s}^2} \cdot \sin 2^\circ = 0.24446\ \tfrac{\text{m}}{\text{s}^2}`,
      symbols: [
        { tex: "a", key: "ramp_a", unit: "m/s²" },
        G,
        { tex: String.raw`\theta`, key: "ramp_theta", unit: "°" },
        { tex: "r_g", key: "ramp_rg", unit: "m" },
        { tex: "r", key: "ramp_r", unit: "m" },
        { tex: "I", key: "ramp_I", unit: "kg·m²" },
        { tex: "m", key: "ramp_m", unit: "kg" },
      ],
    },
    groove: {
      tex: String.raw`r_c = \sqrt{r^2 - (w/2)^2} = \tfrac{\sqrt{3}}{2}\,r: \qquad a = \frac{g\,\sin\theta}{1 + \tfrac{2}{5}\,r^2/r_c^2} = \tfrac{15}{23}\,g\,\sin\theta = 0.22320\ \tfrac{\text{m}}{\text{s}^2}`,
      symbols: [
        { tex: "r_c", key: "ramp_rc", unit: "m" },
        { tex: "r", key: "ramp_r", unit: "m" },
        { tex: "w", key: "ramp_w", unit: "m" },
        { tex: "a", key: "ramp_a", unit: "m/s²" },
        G,
        { tex: String.raw`\theta`, key: "ramp_theta", unit: "°" },
      ],
    },
    beat: {
      tex: String.raw`s = ut + \tfrac{1}{2}\,a\,t^2,\ u = 0: \qquad T = \sqrt{\frac{2L}{a}} = 4.0451\ \text{s}, \qquad \Delta t = \frac{T}{6} = 0.6742\ \text{s}`,
      symbols: [
        { tex: "s", key: "ramp_s", unit: "m" },
        { tex: "u", key: "ramp_u", unit: "m/s" },
        { tex: "a", key: "ramp_a", unit: "m/s²" },
        { tex: "T", key: "ramp_T", unit: "s" },
        { tex: "L", key: "ramp_L", unit: "m" },
        { tex: String.raw`\Delta t`, key: "ramp_dt", unit: "s" },
      ],
    },
    push: {
      tex: String.raw`u = \sqrt{2aL}, \quad L - \tfrac{L}{36} = ut - \tfrac{1}{2}\,a\,t^2: \qquad t = \frac{u - \sqrt{u^2 - 2a\,(L - L/36)}}{a} = 3.3709\ \text{s}`,
      symbols: [
        { tex: "u", key: "ramp_u", unit: "m/s" },
        { tex: "a", key: "ramp_a", unit: "m/s²" },
        { tex: "L", key: "ramp_L", unit: "m" },
        { tex: "t", key: "ramp_t", unit: "s" },
      ],
    },
  },
  siren: {
    ports: {
      tex: String.raw`f = N\,n = 9 \cdot \frac{2800}{60\ \text{s}} = 420\ \text{Hz}`,
      symbols: [
        { tex: "f", key: "siren_f", unit: "Hz" },
        { tex: "N", key: "siren_N" },
        { tex: "n", key: "siren_n", unit: "1/s" },
      ],
    },
    tone: {
      tex: String.raw`f = N\,n = 24 \cdot 11\ \text{s}^{-1} = 264\ \text{Hz}`,
      symbols: [
        { tex: "f", key: "siren_f", unit: "Hz" },
        { tex: "N", key: "siren_N" },
        { tex: "n", key: "siren_n", unit: "1/s" },
      ],
    },
    chord: {
      tex: String.raw`\frac{f_{30}}{f_{24}} = \frac{30\,n}{24\,n} = \frac{5}{4}`,
      symbols: [
        { tex: "f_{30}", key: "siren_f30", unit: "Hz" },
        { tex: "f_{24}", key: "siren_f24", unit: "Hz" },
        { tex: "n", key: "siren_n", unit: "1/s" },
      ],
    },
    pulse: {
      tex: String.raw`A_n = \frac{2}{\pi}\,\frac{|\sin(\pi n d)|}{n}, \qquad d = 0.2, \quad n = 3`,
      symbols: [
        { tex: "A_n", key: "siren_An" },
        { tex: "n", key: "siren_line" },
        { tex: "d", key: "siren_d" },
      ],
    },
    triangle: {
      tex: String.raw`A_n \propto \frac{1}{n^2}\ (n \text{ odd}), \qquad \frac{A_3}{A_1} = \frac{1}{9}`,
      symbols: [
        { tex: "A_n", key: "siren_An" },
        { tex: "n", key: "siren_line" },
      ],
    },
    seebeck: {
      tex: String.raw`A_m = 2\,\left|\frac{1}{2}\int_0^2 g(x)\,e^{-i\pi m x}\,dx\right|, \qquad \frac{A_1}{A_2}`,
      symbols: [
        { tex: "A_m", key: "siren_Am" },
        { tex: "m", key: "siren_m" },
        { tex: "g(x)", key: "siren_g" },
        { tex: "x", key: "siren_x" },
      ],
    },
  },
  theremin: {
    fixed: {
      tex: String.raw`f_1 = \frac{1}{2\pi\sqrt{L\,(C_t + C_a)}}`,
      symbols: [
        { tex: "f_1", key: "theremin_f1", unit: "Hz" },
        { tex: "L", key: "theremin_L", unit: "H" },
        { tex: "C_t", key: "theremin_Ct", unit: "F" },
        { tex: "C_a", key: "theremin_Ca", unit: "F" },
      ],
    },
    etherwave: {
      tex: String.raw`f = f_1 - f_2 = 285\ \text{kHz} - 282\ \text{kHz}, \qquad C_h = \frac{1}{(2\pi f_2)^2\,L} - C`,
      symbols: [
        { tex: "f", key: "theremin_f", unit: "Hz" },
        { tex: "f_1", key: "theremin_f1", unit: "Hz" },
        { tex: "f_2", key: "theremin_f2", unit: "Hz" },
        { tex: "C_h", key: "theremin_Ch", unit: "F" },
        { tex: "L", key: "theremin_L", unit: "H" },
        { tex: "C", key: "theremin_C", unit: "F" },
      ],
    },
    hand: {
      tex: String.raw`C_h = 4\pi\varepsilon_0\,a\left(\sum_{n=1}^{\infty}\frac{\sinh\ln\big(D + \sqrt{D^2 - 1}\big)}{\sinh\big(n\ln(D + \sqrt{D^2 - 1})\big)} - 1\right), \qquad D = \frac{d}{a}`,
      symbols: [
        { tex: "C_h", key: "theremin_Ch", unit: "F" },
        { tex: String.raw`\varepsilon_0`, key: "theremin_eps0", unit: "F/m" },
        { tex: "a", key: "theremin_a", unit: "m" },
        { tex: "d", key: "theremin_d", unit: "m" },
        { tex: "D", key: "theremin_D" },
        { tex: "n", key: "theremin_n" },
      ],
    },
    far: {
      tex: String.raw`C_h = 4\pi\varepsilon_0\,a\left(\frac{1}{2D} + \frac{1}{4D^2} + \frac{1}{8D^3} + \frac{1}{8D^4} + \frac{3}{32D^5}\right), \qquad D = \frac{d}{a}`,
      symbols: [
        { tex: "C_h", key: "theremin_Ch", unit: "F" },
        { tex: String.raw`\varepsilon_0`, key: "theremin_eps0", unit: "F/m" },
        { tex: "a", key: "theremin_a", unit: "m" },
        { tex: "d", key: "theremin_d", unit: "m" },
        { tex: "D", key: "theremin_D" },
      ],
    },
  },
  pipes: {
    tone: {
      tex: String.raw`\begin{gathered} f = \frac{v}{2L'}, \quad L' = l + M + 0.6133\,r, \\ M = \frac{0.6\,d^2}{\sqrt{w\,h}}, \quad v = 343.2\ \text{m/s} \end{gathered}`,
      symbols: [
        { tex: "f", key: "pipes_f", unit: "Hz" },
        { tex: "v", key: "pipes_v", unit: "m/s" },
        { tex: "L'", key: "pipes_L", unit: "m" },
        { tex: "l", key: "pipes_l", unit: "m" },
        { tex: "M", key: "pipes_M", unit: "m" },
        { tex: "r", key: "pipes_r", unit: "m" },
        { tex: "d", key: "pipes_d", unit: "m" },
        { tex: "w", key: "pipes_w", unit: "m" },
        { tex: "h", key: "pipes_h", unit: "m" },
      ],
    },
    stopped: {
      tex: String.raw`f = \frac{v}{4L'}, \quad L' = l + M, \quad v = 343.2\ \text{m/s}`,
      symbols: [
        { tex: "f", key: "pipes_f", unit: "Hz" },
        { tex: "v", key: "pipes_v", unit: "m/s" },
        { tex: "L'", key: "pipes_L", unit: "m" },
        { tex: "l", key: "pipes_l", unit: "m" },
        { tex: "M", key: "pipes_M", unit: "m" },
      ],
    },
    twelfth: {
      tex: String.raw`\begin{gathered} f_n = n\,\frac{v}{4L'}, \quad n = 1, 3, 5, \ldots \\ \frac{f_3}{f_1} = 3 \end{gathered}`,
      symbols: [
        { tex: "f_n", key: "pipes_fn", unit: "Hz" },
        { tex: "n", key: "pipes_n" },
        { tex: "v", key: "pipes_v", unit: "m/s" },
        { tex: "L'", key: "pipes_L", unit: "m" },
      ],
    },
    jet: {
      tex: String.raw`\begin{gathered} U = \sqrt{\frac{2p}{\rho}}, \quad p = 980.665\ \text{Pa}, \quad \rho = 1.2041\ \text{kg/m}^3 \\ U \approx 13\,\sqrt{p_{\text{cm}}}\ \text{m/s} \end{gathered}`,
      symbols: [
        { tex: "U", key: "pipes_U", unit: "m/s" },
        { tex: "p", key: "pipes_p", unit: "Pa" },
        { tex: String.raw`\rho`, key: "pipes_rho", unit: "kg/m³" },
        { tex: String.raw`p_{\text{cm}}`, key: "pipes_pcm", unit: "cm" },
      ],
    },
    jump: {
      tex: String.raw`\begin{gathered} h = \frac{U/2}{4 f_1} \;\Rightarrow\; U = 8\,h\,f_1, \\ p = \frac{\rho\,U^2}{2} \end{gathered}`,
      symbols: [
        { tex: "h", key: "pipes_h", unit: "m" },
        { tex: "U", key: "pipes_U", unit: "m/s" },
        { tex: "f_1", key: "pipes_f1", unit: "Hz" },
        { tex: "p", key: "pipes_p", unit: "Pa" },
        { tex: String.raw`\rho`, key: "pipes_rho", unit: "kg/m³" },
      ],
    },
    range: {
      tex: String.raw`\frac{p^{\text{to}}}{p^{\text{from}}} = \left(\frac{3/4}{1/4}\right)^2 = 9`,
      symbols: [{ tex: String.raw`p^{\text{to}} / p^{\text{from}}`, key: "pipes_ratio" }],
    },
  },
  glass: {
    ring: {
      tex: String.raw`f_{(n,m)} = \frac{1}{12\pi}\left(\frac{3Y}{\rho_s}\right)^{1/2}\frac{a}{R^2}\left[\frac{(n^2 - 1)^2 + (mR/H_0)^4}{1 + 1/n^2}\right]^{1/2}, \qquad n = 2,\ m = 0`,
      symbols: [
        { tex: String.raw`f_{(n,m)}`, key: "glass_fnm", unit: "Hz" },
        { tex: "n", key: "glass_n" },
        { tex: "m", key: "glass_m" },
        { tex: "Y", key: "glass_Y", unit: "Pa" },
        { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
        { tex: "a", key: "glass_a", unit: "m" },
        { tex: "R", key: "glass_R", unit: "m" },
        { tex: "H_0", key: "glass_H0", unit: "m" },
      ],
    },
    empty: {
      tex: String.raw`f_0 = \frac{1}{2\pi}\left(\frac{3Y}{5\rho_s}\right)^{1/2}\frac{a}{R^2}\left[1 + \frac{4}{3}\left(\frac{R}{H_0}\right)^4\right]^{1/2}`,
      symbols: [
        { tex: "f_0", key: "glass_f0", unit: "Hz" },
        { tex: "Y", key: "glass_Y", unit: "Pa" },
        { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
        { tex: "a", key: "glass_a", unit: "m" },
        { tex: "R", key: "glass_R", unit: "m" },
        { tex: "H_0", key: "glass_H0", unit: "m" },
      ],
    },
    full: {
      tex: String.raw`\left(\frac{f_0}{f_H}\right)^2 = 1 + \frac{\alpha}{5}\,\frac{\rho_l R}{\rho_s a}\left(\frac{H}{H_0}\right)^4, \qquad \alpha = 1.25, \quad H = H_0`,
      symbols: [
        { tex: "f_0", key: "glass_f0", unit: "Hz" },
        { tex: "f_H", key: "glass_fH", unit: "Hz" },
        { tex: String.raw`\alpha`, key: "glass_alpha" },
        { tex: String.raw`\rho_l`, key: "glass_rho_l", unit: "kg/m³" },
        { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
        { tex: "R", key: "glass_R", unit: "m" },
        { tex: "a", key: "glass_a", unit: "m" },
        { tex: "H", key: "glass_H", unit: "m" },
        { tex: "H_0", key: "glass_H0", unit: "m" },
      ],
    },
    half: {
      tex: String.raw`\left(\frac{f_0}{f_H}\right)^2 = 1 + \frac{\alpha}{5}\,\frac{\rho_l R}{\rho_s a}\left(\frac{H}{H_0}\right)^4, \qquad \alpha = 1.25, \quad H = \frac{H_0}{2}`,
      symbols: [
        { tex: "f_0", key: "glass_f0", unit: "Hz" },
        { tex: "f_H", key: "glass_fH", unit: "Hz" },
        { tex: String.raw`\alpha`, key: "glass_alpha" },
        { tex: String.raw`\rho_l`, key: "glass_rho_l", unit: "kg/m³" },
        { tex: String.raw`\rho_s`, key: "glass_rho_s", unit: "kg/m³" },
        { tex: "R", key: "glass_R", unit: "m" },
        { tex: "a", key: "glass_a", unit: "m" },
        { tex: "H", key: "glass_H", unit: "m" },
        { tex: "H_0", key: "glass_H0", unit: "m" },
      ],
    },
    nodes: {
      tex: String.raw`N_{\text{nodes}} = N_{\text{antinodes}} = 2n = 4, \qquad n = 2`,
      symbols: [
        { tex: String.raw`N_{\text{nodes}}`, key: "glass_nodes" },
        { tex: String.raw`N_{\text{antinodes}}`, key: "glass_antinodes" },
        { tex: "n", key: "glass_n" },
      ],
    },
    liquids: {
      tex: String.raw`\frac{\alpha_{\text{iso}}}{\alpha_{\text{water}}} = \frac{0.59}{0.80} = 0.7375, \qquad \frac{(f_0/f_H)^2_{\text{iso}} - 1}{(f_0/f_H)^2_{\text{water}} - 1} = \frac{\rho_{\text{iso}}}{\rho_{\text{water}}}`,
      symbols: [
        { tex: String.raw`\alpha_{\text{iso}}, \alpha_{\text{water}}`, key: "glass_alpha_fit" },
        { tex: "f_0, f_H", key: "glass_f0_fH", unit: "Hz" },
        { tex: String.raw`\rho_{\text{iso}}, \rho_{\text{water}}`, key: "glass_rho_liquids", unit: "kg/m³" },
      ],
    },
  },
  rijke: {
    tone: {
      tex: String.raw`f = \frac{nv}{2L'}, \qquad L' = L + 2 \cdot 0.6133\,r, \qquad n = 1, \quad v = 343.2\ \text{m/s}`,
      symbols: [
        { tex: "f", key: "rijke_f", unit: "Hz" },
        { tex: "n", key: "rijke_n" },
        { tex: "v", key: "rijke_v", unit: "m/s" },
        { tex: "L", key: "rijke_L", unit: "m" },
        { tex: "L'", key: "rijke_Lp", unit: "m" },
        { tex: "r", key: "rijke_r", unit: "m" },
      ],
    },
    warm: {
      tex: String.raw`\frac{f(40\,^\circ\text{C})}{f(0\,^\circ\text{C})} = \frac{c_{\text{air}}(40\,^\circ\text{C})}{c_{\text{air}}(0\,^\circ\text{C})} = \sqrt{\frac{273.15 + 40}{273.15}}, \qquad c_{\text{air}} \approx 331.32\ \text{m/s} \times \sqrt{1 + \frac{\theta}{273.15}}`,
      symbols: [
        { tex: "f", key: "rijke_f", unit: "Hz" },
        { tex: String.raw`c_{\text{air}}`, key: "rijke_c", unit: "m/s" },
        { tex: String.raw`\theta`, key: "rijke_theta", unit: "°C" },
      ],
    },
    middle: {
      tex: String.raw`I = \frac{1}{T}\int_0^T p'\,q'\,dt, \qquad q'(t) \propto u'(t - \tau), \qquad u'\Big(\frac{L}{2}\Big) = 0 \;\Rightarrow\; I = 0`,
      symbols: [
        { tex: "I", key: "rijke_I", unit: "Pa·W" },
        { tex: "T", key: "rijke_T", unit: "s" },
        { tex: "p'", key: "rijke_p", unit: "Pa" },
        { tex: "q'", key: "rijke_q", unit: "W" },
        { tex: "u'", key: "rijke_u", unit: "m/s" },
        { tex: String.raw`\tau`, key: "rijke_tau", unit: "s" },
        { tex: "L", key: "rijke_L", unit: "m" },
      ],
    },
    quarter: {
      tex: String.raw`p' \propto \sin\frac{\pi x}{L}, \qquad u' \propto \cos\frac{\pi x}{L}, \qquad I \propto \sin\frac{\pi x}{L}\cos\frac{\pi x}{L} = \frac{1}{2}\sin\frac{2\pi x}{L}, \quad \text{greatest at } x = \frac{L}{4}`,
      symbols: [
        { tex: "p'", key: "rijke_p", unit: "Pa" },
        { tex: "u'", key: "rijke_u", unit: "m/s" },
        { tex: "I", key: "rijke_I", unit: "Pa·W" },
        { tex: "x", key: "rijke_x", unit: "m" },
        { tex: "L", key: "rijke_L", unit: "m" },
      ],
    },
    upper: {
      tex: String.raw`\frac{L}{2} < x < L: \quad \sin\frac{2\pi x}{L} < 0 \;\Rightarrow\; I < 0, \qquad N_{\text{sounding}} = 0`,
      symbols: [
        { tex: "x", key: "rijke_x", unit: "m" },
        { tex: "L", key: "rijke_L", unit: "m" },
        { tex: "I", key: "rijke_I", unit: "Pa·W" },
        { tex: String.raw`N_{\text{sounding}}`, key: "rijke_count" },
      ],
    },
    rijke: {
      tex: String.raw`L \approx 0.8\ \text{m}, \quad 2r \approx 3.5\ \text{cm}, \quad x \approx 0.2\ \text{m}, \quad P \approx 1\ \text{kW} \;\Rightarrow\; g > 0`,
      symbols: [
        { tex: "L", key: "rijke_L", unit: "m" },
        { tex: "r", key: "rijke_r", unit: "m" },
        { tex: "x", key: "rijke_x", unit: "m" },
        { tex: "P", key: "rijke_P", unit: "W" },
        { tex: "g", key: "rijke_g", unit: "1/s" },
      ],
    },
  },
  beats: {
    beat_rate: {
      tex: String.raw`y(t) = 2A\cos(2\pi f_{\mathrm{avg}}\,t)\,\cos\!\left(2\pi\,\frac{|f_2 - f_1|}{2}\,t\right), \qquad f_{\mathrm{beat}} = |f_2 - f_1|`,
      symbols: [
        { tex: "y", key: "y_sum" },
        { tex: "A", key: "amp" },
        { tex: String.raw`f_{\mathrm{avg}}`, key: "f_avg", unit: "Hz" },
        { tex: "f_1, f_2", key: "f12", unit: "Hz" },
        TIME,
        { tex: String.raw`f_{\mathrm{beat}}`, key: "f_beat", unit: "Hz" },
      ],
    },
    tip_rider: {
      tex: String.raw`f = f_0\sqrt{\frac{M^*}{M^* + m\,\varphi(s)^2}}, \qquad M^* = M\int_0^1 \varphi(\xi)^2\,d\xi = \tfrac14\,M, \qquad \varphi(1) = 1`,
      symbols: [F_RIDER, F_FORK, M_FELT, M_RIDER, MODE, S_RIDER, M_PRONG, XI],
    },
    rider_on_prong: {
      tex: String.raw`f = f_0\sqrt{\frac{M^*}{M^* + m\,\varphi(s)^2}}, \qquad \varphi(\xi) \propto (\cosh\beta\xi - \cos\beta\xi) + \frac{\cos\beta + \cosh\beta}{\sin\beta + \sinh\beta}\,(\sin\beta\xi - \sinh\beta\xi), \qquad \cosh\beta\cos\beta + 1 = 0`,
      symbols: [F_RIDER, F_FORK, M_FELT, M_RIDER, MODE, S_RIDER, XI, { tex: String.raw`\beta`, key: "beta_L" }],
    },
  },
  doppler: {
    approach: {
      tex: String.raw`f = \frac{v_m + 0}{v_m - v_s}\,f_0, \qquad v_s = 0.7\,v_m \;\Rightarrow\; f = \frac{f_0}{0.3} = 3.33\,f_0`,
      symbols: [
        { tex: "f", key: "doppler_f", unit: "Hz" },
        { tex: "v_m", key: "doppler_vm", unit: "m/s" },
        { tex: "v_s", key: "doppler_vs", unit: "m/s" },
        { tex: "f_0", key: "doppler_f0", unit: "Hz" },
      ],
    },
    recede: {
      tex: String.raw`f = \frac{v_m - 0}{v_m + v_s}\,f_0, \qquad v_s = 0.7\,v_m \;\Rightarrow\; f = \frac{f_0}{1.7} = 0.59\,f_0`,
      symbols: [
        { tex: "f", key: "doppler_f", unit: "Hz" },
        { tex: "v_m", key: "doppler_vm", unit: "m/s" },
        { tex: "v_s", key: "doppler_vs", unit: "m/s" },
        { tex: "f_0", key: "doppler_f0", unit: "Hz" },
      ],
    },
    ratio: {
      tex: String.raw`\frac{f_+}{f_-} = \frac{f_0\,c/(c - v)}{f_0\,c/(c + v)} = \frac{c + v}{c - v}`,
      symbols: [
        { tex: "f_+", key: "doppler_f_coming", unit: "Hz" },
        { tex: "f_-", key: "doppler_f_going", unit: "Hz" },
        { tex: "f_0", key: "doppler_f0", unit: "Hz" },
        { tex: "c", key: "doppler_c", unit: "m/s" },
        { tex: "v", key: "doppler_v", unit: "m/s" },
      ],
    },
    perpendicular: {
      tex: String.raw`f = \frac{c}{c - v_{\mathrm{radial}}}\,f_0, \qquad v_{\mathrm{radial}} = v_s\cos\theta = v_s\cos 90^\circ = 0 \;\Rightarrow\; f = f_0`,
      symbols: [
        { tex: "f", key: "doppler_f", unit: "Hz" },
        { tex: "c", key: "doppler_c", unit: "m/s" },
        { tex: String.raw`v_{\mathrm{radial}}`, key: "doppler_v_radial", unit: "m/s" },
        { tex: "v_s", key: "doppler_vs", unit: "m/s" },
        { tex: String.raw`\theta`, key: "doppler_theta", unit: "°" },
        { tex: "f_0", key: "doppler_f0", unit: "Hz" },
      ],
    },
    cone: {
      tex: String.raw`\sin\alpha = \frac{c}{v} = \frac{1}{M}, \qquad M = 1.5 \;\Rightarrow\; \alpha = \arcsin\tfrac{1}{1.5}`,
      symbols: [
        { tex: String.raw`\alpha`, key: "doppler_alpha", unit: "°" },
        { tex: "c", key: "doppler_c", unit: "m/s" },
        { tex: "v", key: "doppler_v", unit: "m/s" },
        { tex: "M", key: "doppler_M" },
      ],
    },
    boom: {
      tex: String.raw`t = \frac{d}{v\,\tan\alpha}, \qquad \sin\alpha = \frac{c}{v}`,
      symbols: [
        { tex: "t", key: "doppler_t", unit: "s" },
        { tex: "d", key: "doppler_d", unit: "m" },
        { tex: "v", key: "doppler_v", unit: "m/s" },
        { tex: String.raw`\alpha`, key: "doppler_alpha", unit: "°" },
        { tex: "c", key: "doppler_c", unit: "m/s" },
      ],
    },
  },
  parabola: {
    centre: {
      tex: String.raw`z(r) = \alpha\,r^2 + d, \qquad \alpha = \frac{\omega^2}{2g}, \qquad d = h - \frac{\omega^2 R^2}{4g}`,
      symbols: [
        { tex: "z(r)", key: "surface_height", unit: "m" },
        { tex: "r", key: "axis_distance", unit: "m" },
        ALPHA,
        { tex: "d", key: "centre_depth", unit: "m" },
        RATE,
        G,
        FILL,
        VESSEL_R,
      ],
    },
    dry_rate: {
      tex: String.raw`\omega_1 = \frac{2}{R}\sqrt{h\,g}`,
      symbols: [{ tex: String.raw`\omega_1`, key: "dry_rate", unit: "1/s" }, VESSEL_R, FILL, G],
    },
    dry_rim: {
      tex: String.raw`z(R) = \alpha\,\left(R^2 - \delta^2\right), \qquad \delta = R\sqrt{1 - \frac{2\sqrt{h\,g}}{R\,\omega}}, \qquad \alpha = \frac{\omega^2}{2g}`,
      symbols: [
        { tex: "z(R)", key: "rim_height", unit: "m" },
        ALPHA,
        VESSEL_R,
        { tex: String.raw`\delta`, key: "dry_radius", unit: "m" },
        FILL,
        G,
        RATE,
      ],
    },
    mirror: {
      tex: String.raw`f = \frac{r^2}{4D} = \frac{1}{4\alpha} = \frac{g}{2\,\omega^2}, \qquad D = \alpha\,r^2`,
      symbols: [
        { tex: "f", key: "focus", unit: "m" },
        { tex: "r", key: "axis_distance", unit: "m" },
        { tex: "D", key: "dish_depth", unit: "m" },
        ALPHA,
        G,
        RATE,
      ],
    },
    spin_up: {
      tex: String.raw`\frac{\omega(t)}{\omega_v} = 1 - e^{-t/\tau}, \qquad \tau = \frac{h}{\sqrt{\nu\,\omega_v}}`,
      symbols: [
        { tex: String.raw`\omega(t)`, key: "water_rate", unit: "1/s" },
        { tex: String.raw`\omega_v`, key: "vessel_rate", unit: "1/s" },
        TIME,
        TAU,
        FILL,
        { tex: String.raw`\nu`, key: "nu", unit: "m²/s" },
      ],
    },
  },
  levitation: {
    lift: {
      tex: String.raw`m_{\mathrm{L}} = -\frac{\mu\,B'(z)}{g}, \qquad B(z) = \frac{\mu_0 M}{2}\int_0^t \left[\frac{R_2^2}{\left((z+s)^2 + R_2^2\right)^{3/2}} - \frac{R_1^2}{\left((z+s)^2 + R_1^2\right)^{3/2}}\right] ds`,
      symbols: [
        { tex: String.raw`m_{\mathrm{L}}`, key: "m_lift", unit: "kg" },
        MU_TOP,
        B1,
        G,
        B_AXIS,
        { tex: String.raw`\mu_0`, key: "mu0", unit: "H/m" },
        { tex: "M", key: "M_mag", unit: "A/m" },
        { tex: "t", key: "t_ring", unit: "m" },
        { tex: "z", key: "z_height", unit: "m" },
        { tex: "s", key: "s_depth", unit: "m" },
        { tex: "R_1", key: "R1_hole", unit: "m" },
        { tex: "R_2", key: "R2_ring", unit: "m" },
      ],
    },
    window_foot: {
      tex: String.raw`B''(z_i) = 0`,
      symbols: [B2, { tex: "z_i", key: "z_foot", unit: "m" }],
    },
    window_head: {
      tex: String.raw`B'(z_2)^2 = 2\,B(z_2)\,B''(z_2)`,
      symbols: [B_AXIS, B1, B2, { tex: "z_2", key: "z_head", unit: "m" }],
    },
    bob: {
      tex: String.raw`f = \frac{1}{2\pi}\sqrt{\frac{\mu\,B''}{m}}, \qquad m g = -\mu\,B'`,
      symbols: [FREQ, MU_TOP, B2, MASS, G, B1],
    },
    drift: {
      tex: String.raw`f = \frac{1}{2\pi}\sqrt{\frac{\mu\,(B'^2 - 2BB'')}{4Bm}}, \qquad |B|(r) \approx B + \frac{r^2\,(B'^2 - 2BB'')}{8B}`,
      symbols: [FREQ, MU_TOP, B_AXIS, B1, B2, MASS, { tex: "r", key: "r_axis", unit: "m" }],
    },
  },
  circuit: {
    period: {
      tex: String.raw`T = \frac{2\pi}{\omega'}, \qquad \omega' = \sqrt{\frac{1}{LC} - \left(\frac{R}{2L}\right)^2}`,
      symbols: [T_PERIOD, { tex: String.raw`\omega'`, key: "lc_omega", unit: "1/s" }, L_COIL, LC_C, LC_R],
    },
    energy_kept: {
      tex: String.raw`\frac{E(T)}{E(0)} = e^{-RT/L}, \qquad E = \frac{q^2}{2C} + \frac{L\,i^2}{2}`,
      symbols: [{ tex: "E", key: "lc_E", unit: "J" }, T_PERIOD, LC_R, L_COIL, LC_Q, LC_C, LC_I],
    },
    energy_account: {
      tex: String.raw`\frac{q^2}{2C} + \frac{L\,i^2}{2} + \int_0^t R\,i^2\,dt' = \frac{C\,U_0^2}{2}`,
      symbols: [LC_Q, LC_C, L_COIL, LC_I, LC_R, TIME, LC_U0],
    },
    edge: {
      tex: String.raw`R = 2\sqrt{\frac{L}{C}}: \qquad i = q_0\,\omega_0^2\,t\,e^{-\omega_0 t}, \qquad i_{\max} = \frac{q_0\,\omega_0}{e}\ \text{at}\ t = \frac{1}{\omega_0}, \qquad q_0 = C\,U_0`,
      symbols: [
        LC_R,
        L_COIL,
        LC_C,
        LC_I,
        { tex: "q_0", key: "lc_q0", unit: "C" },
        { tex: String.raw`\omega_0`, key: "lc_omega0", unit: "1/s" },
        TIME,
        LC_U0,
      ],
    },
  },
  rocket: {
    flight: {
      tex: String.raw`h_{mes} \approx h_{\max} = y\,\big|_{v = 0}`,
      symbols: [
        { tex: "h_{mes}", key: "rocket_hmes", unit: "m" },
        { tex: String.raw`h_{\max}`, key: "rocket_hmax", unit: "m" },
        { tex: "y", key: "rocket_y", unit: "m" },
        { tex: "v", key: "rocket_v", unit: "m/s" },
      ],
    },
    burn: {
      tex: String.raw`p(V) = p_0\left(\frac{V_0}{V}\right)^n, \qquad t_b = \frac{1}{A}\sqrt{\frac{\rho}{2}}\int_{V_0}^{V_b}\frac{dV}{\sqrt{p_0 V_0^n V^{-n} - p_a}}`,
      symbols: [
        { tex: "t_b", key: "rocket_tb", unit: "s" },
        { tex: "A", key: "rocket_Ae", unit: "m²" },
        { tex: String.raw`\rho`, key: "rocket_rho", unit: "kg/m³" },
        { tex: "V", key: "rocket_V", unit: "m³" },
        { tex: "V_0", key: "rocket_V0", unit: "m³" },
        { tex: "V_b", key: "rocket_Vb", unit: "m³" },
        { tex: "p_0", key: "rocket_p0", unit: "Pa" },
        { tex: "n", key: "rocket_n" },
        { tex: "p_a", key: "rocket_Pa", unit: "Pa" },
      ],
    },
    reference: {
      tex: String.raw`\frac{dv}{dt} = \frac{2A\,(p_0 V_0^n V^{-n} - p_a) - D\,v^2}{M + m_{air} + \rho V_b - \rho V} - g`,
      symbols: [
        { tex: "v", key: "rocket_v", unit: "m/s" },
        TIME,
        { tex: "A", key: "rocket_Ae", unit: "m²" },
        { tex: "p_0", key: "rocket_p0", unit: "Pa" },
        { tex: "V_0, V", key: "rocket_V", unit: "m³" },
        { tex: "n", key: "rocket_n" },
        { tex: "p_a", key: "rocket_Pa", unit: "Pa" },
        { tex: "D", key: "rocket_D", unit: "kg/m" },
        { tex: "M", key: "rocket_M", unit: "kg" },
        { tex: "m_{air}", key: "rocket_mair", unit: "kg" },
        { tex: String.raw`\rho`, key: "rocket_rho", unit: "kg/m³" },
        { tex: "V_b", key: "rocket_Vb", unit: "m³" },
        G,
      ],
    },
    tsiolkovsky: {
      tex: String.raw`\Delta v = v_e \ln\frac{m_0}{m_f} \quad\longrightarrow\quad \Delta v = \int_{m_f}^{m_0} u\,\frac{dm}{m}`,
      symbols: [
        { tex: String.raw`\Delta v`, key: "rocket_dv", unit: "m/s" },
        { tex: "v_e", key: "rocket_ve", unit: "m/s" },
        { tex: "m_0", key: "rocket_m0", unit: "kg" },
        { tex: "m_f", key: "rocket_mf", unit: "kg" },
        { tex: "u", key: "rocket_u", unit: "m/s" },
        { tex: "m", key: "rocket_m", unit: "kg" },
      ],
    },
    coast: {
      tex: String.raw`h_c = \frac{1}{2\psi}\ln\left(1 + \frac{\psi}{g}\,v_{\max}^2\right), \qquad \psi = \frac{\rho_{air}\,c_D\,A_R}{2M}`,
      symbols: [
        { tex: "h_c", key: "rocket_hc", unit: "m" },
        { tex: String.raw`\psi`, key: "rocket_psi", unit: "1/m" },
        G,
        { tex: String.raw`v_{\max}`, key: "rocket_vmax", unit: "m/s" },
        { tex: String.raw`\rho_{air}`, key: "rocket_rhoair", unit: "kg/m³" },
        { tex: "c_D", key: "rocket_cd" },
        { tex: "A_R", key: "rocket_AR", unit: "m²" },
        { tex: "M", key: "rocket_M", unit: "kg" },
      ],
    },
    best: {
      tex: String.raw`f \approx \tfrac13`,
      symbols: [{ tex: "f", key: "rocket_fill" }],
    },
  },
  vessel: {
    flow: {
      tex: String.raw`\dot V = \mu\,A_A\,v_A, \qquad v_A = \sqrt{2\,g\,H}`,
      symbols: [
        { tex: String.raw`\dot V`, key: "vessel_flow", unit: "l/min" },
        { tex: String.raw`\mu`, key: "vessel_mu" },
        { tex: "A_A", key: "vessel_hole", unit: "m²" },
        { tex: "v_A", key: "vessel_speed", unit: "m/s" },
        G,
        { tex: "H", key: "vessel_head", unit: "m" },
      ],
    },
    drain_time: {
      tex: String.raw`T = \frac{A}{\mu\,A_A}\,\sqrt{\frac{2H}{g}}`,
      symbols: [
        { tex: "T", key: "vessel_T", unit: "s" },
        { tex: "A", key: "vessel_area", unit: "m²" },
        { tex: String.raw`\mu`, key: "vessel_mu" },
        { tex: "A_A", key: "vessel_hole", unit: "m²" },
        { tex: "H", key: "vessel_head", unit: "m" },
        G,
      ],
    },
    half: {
      tex: String.raw`h(t) = H\left(1 - \frac{t}{T}\right)^2 = \frac{H}{2} \quad\Longleftrightarrow\quad t = \left(1 - \frac{1}{\sqrt{2}}\right) T`,
      symbols: [
        { tex: "h", key: "vessel_depth", unit: "m" },
        { tex: "H", key: "vessel_head", unit: "m" },
        TIME,
        { tex: "T", key: "vessel_T", unit: "s" },
      ],
    },
    farthest: {
      tex: String.raw`D = 2\sqrt{h\,(H - h)}, \qquad h^* = \frac{H}{2}, \qquad D_{\max} = H`,
      symbols: [
        { tex: "D", key: "vessel_D", unit: "m" },
        { tex: "h", key: "vessel_orifice", unit: "m" },
        { tex: "H", key: "vessel_surface", unit: "m" },
      ],
    },
  },
  race: {
    line: {
      tex: String.raw`T = \sqrt{\frac{2\,(D^2 + H^2)}{g'\,H}}, \qquad g' = \tfrac57\,g`,
      symbols: [T_RACE, D_RUN, H_DROP, G_SHARE, G],
    },
    cycloid: {
      tex: String.raw`T = \varphi_B\sqrt{\frac{r}{g'}}, \qquad \frac{\varphi_B - \sin\varphi_B}{1 - \cos\varphi_B} = \frac{D}{H}, \qquad r = \frac{H}{1 - \cos\varphi_B}`,
      symbols: [T_RACE, { tex: String.raw`\varphi_B`, key: "phi_B" }, R_CYCLOID, G_SHARE, D_RUN, H_DROP],
    },
    tautochrone: {
      tex: String.raw`T = \pi\sqrt{\frac{r}{g'}}`,
      symbols: [T_BOTTOM, R_CYCLOID, G_SHARE],
    },
    bowl: {
      tex: String.raw`T = \sqrt{\frac{R}{g'}}\;K\!\left(\sin\frac{\varphi_0}{2}\right), \qquad R = 4r, \qquad \cos\varphi_0 = 1 - \frac{h}{R}`,
      symbols: [
        T_BOTTOM,
        { tex: "R", key: "R_bowl", unit: "m" },
        G_SHARE,
        K_INTEGRAL,
        { tex: String.raw`\varphi_0`, key: "phi0_bowl", unit: "°" },
        R_CYCLOID,
        H_START,
      ],
    },
  },
  hose: {
    root: {
      tex: String.raw`\cosh\lambda\,\cos\lambda + 1 = 0, \qquad \lambda_1 = 0.596864\,\pi`,
      symbols: [{ tex: String.raw`\lambda`, key: "hose_lambda" }],
    },
    second: {
      tex: String.raw`\cosh\lambda\,\cos\lambda + 1 = 0, \qquad \lambda_2 = 1.49418\,\pi`,
      symbols: [{ tex: String.raw`\lambda`, key: "hose_lambda" }],
    },
    frequency: {
      tex: String.raw`\omega_1 = \frac{3.5160}{L^2}\sqrt{\frac{EI}{\mu}} \;\Rightarrow\; \omega_1\,L^2\sqrt{\frac{\mu}{EI}} = \lambda_1^2 = 3.5160`,
      symbols: [
        { tex: String.raw`\omega_1`, key: "hose_omega1", unit: "1/s" },
        { tex: "L", key: "hose_L", unit: "m" },
        { tex: "EI", key: "hose_EI", unit: "N·m²" },
        { tex: String.raw`\mu`, key: "hose_mu", unit: "kg/m" },
        { tex: String.raw`\lambda_1`, key: "hose_lambda" },
      ],
    },
    beck: {
      tex: String.raw`\beta = 0: \quad \eta'''' + u^2\,\eta'' + \ddot\eta = 0, \qquad p = \frac{P L^2}{EI} = u_\mathrm{cr}^2 \approx 20.05`,
      symbols: [
        { tex: String.raw`\beta`, key: "hose_beta" },
        { tex: String.raw`\eta`, key: "hose_eta" },
        { tex: "u", key: "hose_u" },
        { tex: "p", key: "hose_p" },
        { tex: "P", key: "hose_P", unit: "N" },
        { tex: "L", key: "hose_L", unit: "m" },
        { tex: "EI", key: "hose_EI", unit: "N·m²" },
        { tex: String.raw`u_\mathrm{cr}`, key: "hose_ucr" },
      ],
    },
    hanging: {
      tex: String.raw`\eta'''' + \left[u^2 - \gamma\,(1 - \xi)\right]\eta'' + 2\sqrt{\beta}\,u\,\dot\eta' + \gamma\,\eta' + \ddot\eta = 0, \qquad \beta = 0.142, \ \gamma = 18.9: \ u_\mathrm{cr}`,
      symbols: [
        { tex: String.raw`\eta`, key: "hose_eta" },
        { tex: String.raw`\xi`, key: "hose_xi" },
        { tex: "u", key: "hose_u" },
        { tex: String.raw`\beta`, key: "hose_beta" },
        { tex: String.raw`\gamma`, key: "hose_gamma" },
        { tex: String.raw`u_\mathrm{cr}`, key: "hose_ucr" },
      ],
    },
    thrust: {
      tex: String.raw`T = v\,\frac{dm}{dt}, \qquad v = U = \frac{Q}{A}, \quad \frac{dm}{dt} = \rho\,Q \;\Rightarrow\; T = \rho\,A\,U^2`,
      symbols: [
        { tex: "T", key: "hose_T", unit: "N" },
        { tex: "v", key: "hose_v", unit: "m/s" },
        { tex: String.raw`\frac{dm}{dt}`, key: "hose_dmdt", unit: "kg/s" },
        { tex: "U", key: "hose_U", unit: "m/s" },
        { tex: "Q", key: "hose_Q", unit: "m³/s" },
        { tex: "A", key: "hose_A", unit: "m²" },
        { tex: String.raw`\rho`, key: "hose_rho", unit: "kg/m³" },
      ],
    },
  },
  cartpole: {
    pole: {
      tex: String.raw`\ddot\theta = \frac{g}{l}\sin\theta \approx \frac{g}{l}\,\theta \;\Rightarrow\; \theta \propto e^{\lambda t}, \quad \lambda = \sqrt{g/l}`,
      symbols: [
        { tex: String.raw`\theta`, key: "cp_theta", unit: "rad" },
        G,
        { tex: "l", key: "cp_l", unit: "m" },
        { tex: String.raw`\lambda`, key: "cp_lambda", unit: "1/s" },
      ],
    },
    double: {
      tex: String.raw`\omega_{1,2} = \omega_0\sqrt{2 \mp \sqrt 2}, \quad \omega_0^2 = \frac{g}{L} \;\Rightarrow\; g \to -g:\ \lambda = \omega_0\sqrt{2 + \sqrt 2}`,
      symbols: [
        { tex: String.raw`\omega_{1,2}`, key: "cp_omega", unit: "1/s" },
        { tex: String.raw`\omega_0`, key: "cp_omega0", unit: "1/s" },
        G,
        { tex: "L", key: "cp_l", unit: "m" },
        { tex: String.raw`\lambda`, key: "cp_lambda", unit: "1/s" },
      ],
    },
    hold: {
      tex: String.raw`\mathbf A_d = e^{\mathbf A T}: \quad A_{d,\theta\theta} = \cosh\!\left(\sqrt{g/l}\;T\right)`,
      symbols: [
        { tex: String.raw`\mathbf A_d`, key: "cp_ad" },
        { tex: String.raw`\mathbf A`, key: "cp_a", unit: "1/s, 1/s²" },
        { tex: "T", key: "cp_t", unit: "s" },
        G,
        { tex: "l", key: "cp_l", unit: "m" },
      ],
    },
    riccati: {
      tex: String.raw`\mathbf P = \mathbf A^{\mathsf T}\mathbf P\mathbf A - \mathbf A^{\mathsf T}\mathbf P\mathbf B\left(R + \mathbf B^{\mathsf T}\mathbf P\mathbf B\right)^{-1}\mathbf B^{\mathsf T}\mathbf P\mathbf A + \mathbf Q, \quad \mathbf F = \left(R + \mathbf B^{\mathsf T}\mathbf P\mathbf B\right)^{-1}\mathbf B^{\mathsf T}\mathbf P\mathbf A`,
      symbols: [
        { tex: String.raw`\mathbf A, \mathbf B`, key: "cp_ab" },
        { tex: String.raw`\mathbf Q, R`, key: "cp_qr" },
        { tex: String.raw`\mathbf P`, key: "cp_p" },
        { tex: String.raw`\mathbf F`, key: "cp_f", unit: "m/s²/rad" },
      ],
    },
    energy: {
      tex: String.raw`\frac{dE}{dt} = -m\,u\,l\,\dot\theta\cos\theta, \qquad u = \operatorname{sat}_{ng}\!\big(k\,(E - E_0)\big)\operatorname{sign}\!\big(\dot\theta\cos\theta\big)`,
      symbols: [
        { tex: "E, E_0", key: "cp_e", unit: "J" },
        { tex: "u", key: "cp_u", unit: "m/s²" },
        { tex: "m", key: "cp_m", unit: "kg" },
        { tex: "l", key: "cp_l", unit: "m" },
        { tex: String.raw`\theta, \dot\theta`, key: "cp_theta_rate", unit: "rad, rad/s" },
        { tex: "k", key: "cp_k" },
      ],
    },
    swing: {
      tex: String.raw`\boldsymbol\eta(0) = [\pi\ \pi\ \pi],\ \dot{\boldsymbol\eta}(0) = 0 \;\longrightarrow\; \boldsymbol\eta(T) = [0\ 0\ 0],\ \dot{\boldsymbol\eta}(T) = 0,\quad y(T) = \dot y(T) = 0`,
      symbols: [
        { tex: String.raw`\boldsymbol\eta`, key: "cp_eta", unit: "rad" },
        { tex: "y", key: "cp_y", unit: "m" },
        { tex: "T", key: "cp_transition", unit: "s" },
      ],
    },
  },
  bicycle: {
    weave: {
      tex: String.raw`\det\!\left(\mathbf M\lambda^2 + v\,\mathbf C_1\lambda + g\,\mathbf K_0 + v^2\,\mathbf K_2\right) = 0, \qquad \operatorname{Re}\lambda_w(v_w) = 0`,
      symbols: [
        { tex: String.raw`\mathbf M, \mathbf C_1, \mathbf K_0, \mathbf K_2`, key: "bike_matrices" },
        { tex: String.raw`\lambda`, key: "bike_lambda", unit: "1/s" },
        { tex: "v", key: "bike_v", unit: "m/s" },
        { tex: "g", key: "bike_g", unit: "m/s²" },
        { tex: String.raw`\lambda_w`, key: "bike_lw", unit: "1/s" },
        { tex: "v_w", key: "bike_vw", unit: "m/s" },
      ],
    },
    capsize: {
      tex: String.raw`\det\!\left(\mathbf M\lambda^2 + v\,\mathbf C_1\lambda + g\,\mathbf K_0 + v^2\,\mathbf K_2\right) = 0, \qquad \lambda_c(v_c) = 0`,
      symbols: [
        { tex: String.raw`\mathbf M, \mathbf C_1, \mathbf K_0, \mathbf K_2`, key: "bike_matrices" },
        { tex: String.raw`\lambda`, key: "bike_lambda", unit: "1/s" },
        { tex: "v", key: "bike_v", unit: "m/s" },
        { tex: "g", key: "bike_g", unit: "m/s²" },
        { tex: String.raw`\lambda_c`, key: "bike_lc", unit: "1/s" },
        { tex: "v_c", key: "bike_vc", unit: "m/s" },
      ],
    },
    slowest: {
      tex: String.raw`\det\!\left(\mathbf M\lambda^2 + v\,\mathbf C_1\lambda + g\,\mathbf K_0 + v^2\,\mathbf K_2\right) = 0, \qquad v = 5\ \text{m/s}: \quad \lambda_c, \qquad \tau = \frac{1}{\lvert\lambda_c\rvert}`,
      symbols: [
        { tex: String.raw`\mathbf M, \mathbf C_1, \mathbf K_0, \mathbf K_2`, key: "bike_matrices" },
        { tex: String.raw`\lambda`, key: "bike_lambda", unit: "1/s" },
        { tex: "v", key: "bike_v", unit: "m/s" },
        { tex: "g", key: "bike_g", unit: "m/s²" },
        { tex: String.raw`\lambda_c`, key: "bike_lc", unit: "1/s" },
        { tex: String.raw`\tau`, key: "bike_tau", unit: "s" },
      ],
    },
    matrix: {
      tex: String.raw`K_{2\varphi\delta} = \frac{S_T - m_T z_T}{w}\,\cos\lambda, \quad S_T = \frac{I_{Ryy}}{r_R} + \frac{I_{Fyy}}{r_F}, \quad m_T z_T = -r_R m_R + z_B m_B + z_H m_H - r_F m_F`,
      symbols: [
        { tex: String.raw`K_{2\varphi\delta}`, key: "bike_k2", unit: "kg" },
        { tex: "S_T", key: "bike_st", unit: "kg·m" },
        { tex: "m_T z_T", key: "bike_mz", unit: "kg·m" },
        { tex: "w", key: "bike_w", unit: "m" },
        { tex: String.raw`\lambda`, key: "bike_tilt", unit: "rad" },
        { tex: "I_{Ryy}, I_{Fyy}", key: "bike_iyy", unit: "kg·m²" },
        { tex: "r_R, r_F", key: "bike_r", unit: "m" },
        { tex: "m_R, m_B, m_H, m_F", key: "bike_m", unit: "kg" },
        { tex: "z_B, z_H", key: "bike_z", unit: "m" },
      ],
    },
    no_spin: {
      tex: String.raw`I_{Ryy} = I_{Fyy} = 0 \;\Rightarrow\; S_R = S_F = 0: \qquad \max_i \operatorname{Re}\lambda_i(v) > 0 \quad (0 \le v \le 10\ \text{m/s})`,
      symbols: [
        { tex: "I_{Ryy}, I_{Fyy}", key: "bike_iyy", unit: "kg·m²" },
        { tex: "S_R, S_F", key: "bike_s", unit: "kg·m" },
        { tex: String.raw`\lambda_i`, key: "bike_lambda", unit: "1/s" },
        { tex: "v", key: "bike_v", unit: "m/s" },
      ],
    },
    skate: {
      tex: String.raw`\max_i \operatorname{Re}\lambda_i(v) < 0 \iff v > v_\text{min}`,
      symbols: [
        { tex: String.raw`\lambda_i`, key: "bike_lambda", unit: "1/s" },
        { tex: "v", key: "bike_v", unit: "m/s" },
        { tex: String.raw`v_\text{min}`, key: "bike_vmin", unit: "m/s" },
      ],
    },
  },
  kapitza: {
    bound: {
      tex: String.raw`a\,\omega > \sqrt{2\,g\,l} \;\Rightarrow\; f = \frac{\omega}{2\pi} = \frac{\sqrt{2\,g\,l}}{2\pi\,a}`,
      symbols: [
        { tex: "a", key: "kap_a", unit: "m" },
        { tex: String.raw`\omega`, key: "kap_omega", unit: "1/s" },
        G,
        { tex: "l", key: "kap_l", unit: "m" },
        { tex: "f", key: "kap_f", unit: "Hz" },
      ],
    },
    mathieu: {
      tex: String.raw`w'' + (\lambda - 2q\cos 2z)\,w = 0, \quad \lambda = a_0(q) = -\tfrac12 q^2 + \tfrac{7}{128}q^4 - \tfrac{29}{2304}q^6 + \tfrac{68687}{18874368}q^8, \quad \lambda = -\frac{4g}{l\,\omega^2}, \quad q = \frac{2a}{l}`,
      symbols: [
        { tex: "w", key: "kap_w", unit: "rad" },
        { tex: String.raw`\lambda`, key: "kap_lambda" },
        { tex: "q", key: "kap_q" },
        { tex: "z", key: "kap_z", unit: "rad" },
        { tex: "a_0", key: "kap_a0" },
        G,
        { tex: "l", key: "kap_l", unit: "m" },
        { tex: String.raw`\omega`, key: "kap_omega", unit: "1/s" },
        { tex: "a", key: "kap_a", unit: "m" },
      ],
    },
    wobble: {
      tex: String.raw`T = \frac{2\pi}{\Omega}, \qquad \Omega^2 = \frac{a^2\omega^2}{2\,l^2} - \frac{g}{l}`,
      symbols: [
        { tex: "T", key: "kap_period", unit: "s" },
        { tex: String.raw`\Omega`, key: "kap_Omega", unit: "1/s" },
        { tex: "a", key: "kap_a", unit: "m" },
        { tex: String.raw`\omega`, key: "kap_omega", unit: "1/s" },
        { tex: "l", key: "kap_l", unit: "m" },
        G,
      ],
    },
    swing_up: {
      tex: String.raw`\Delta f = \frac{1}{2\pi}\left(\sqrt{\frac{4g}{l\,b_1(q)}} - \sqrt{\frac{4g}{l\,a_1(q)}}\right), \quad a_1, b_1 = 1 \pm q - \tfrac18 q^2 \mp \tfrac{1}{64}q^3 - \tfrac{1}{1536}q^4 \pm \dots, \quad q = \frac{2a}{l}`,
      symbols: [
        { tex: String.raw`\Delta f`, key: "kap_band", unit: "Hz" },
        G,
        { tex: "l", key: "kap_l", unit: "m" },
        { tex: "a_1, b_1", key: "kap_a1b1" },
        { tex: "q", key: "kap_q" },
        { tex: "a", key: "kap_a", unit: "m" },
      ],
    },
  },
  chaos: {
    slow_mode: {
      tex: String.raw`T = \frac{2\pi}{\omega_1}, \qquad \omega_1 = \omega_0\sqrt{2 - \sqrt{2}}, \qquad \omega_0^2 = \frac{g}{L}, \qquad \theta_2 : \theta_1 = \sqrt{2}`,
      symbols: [
        T_PERIOD,
        OMEGA_SLOW,
        { tex: String.raw`\omega_0`, key: "omega0_pend", unit: "1/s" },
        G,
        { tex: "L", key: "length_rod", unit: "m" },
        THETA12,
      ],
    },
    energy: {
      tex: String.raw`E = \tfrac12 m_1 v_1^2 + \tfrac12 m_2 v_2^2 + m_1 g\,y_1 + m_2 g\,y_2, \qquad y_1 = -L_1\cos\theta_1, \quad y_2 = y_1 - L_2\cos\theta_2`,
      symbols: [
        { tex: "E", key: "E_pend", unit: "J" },
        { tex: "m_1, m_2", key: "m12", unit: "kg" },
        { tex: "v_1, v_2", key: "v12", unit: "m/s" },
        G,
        { tex: "y_1, y_2", key: "y12", unit: "m" },
        { tex: "L_1, L_2", key: "L12", unit: "m" },
        THETA12,
      ],
    },
    damping: {
      tex: String.raw`\ddot\theta + c\,\dot\theta + \omega_1^2\,\theta = 0 \;\Rightarrow\; \theta(t) = \theta_0\,e^{-ct/2}\cos(\omega t), \qquad \alpha = \frac{c}{2}`,
      symbols: [
        { tex: String.raw`\theta`, key: "theta_mode", unit: "rad" },
        { tex: "c", key: "c_damp", unit: "1/s" },
        OMEGA_SLOW,
        { tex: String.raw`\theta_0`, key: "theta0", unit: "rad" },
        { tex: String.raw`\omega`, key: "omega_d", unit: "1/s" },
        { tex: String.raw`\alpha`, key: "alpha_decay", unit: "1/s" },
      ],
    },
  },
  bounce: {
    landing: {
      tex: String.raw`t = \frac{v_\infty}{g}\,\operatorname{arcosh}\!\left(e^{g h / v_\infty^2}\right), \qquad v_\infty = \sqrt{\frac{2 m g}{\rho\, C_D A}}`,
      symbols: [
        TIME,
        V_INF,
        G,
        H_DROP_BOUNCE,
        MASS,
        { tex: String.raw`\rho`, key: "rho_air", unit: "kg/m³" },
        { tex: "C_D", key: "c_drag" },
        { tex: "A", key: "A_cross", unit: "m²" },
      ],
    },
    apex: {
      tex: String.raw`y_{\mathrm{peak}} = \frac{v_\infty^2}{2g}\,\ln\!\left(1 + \frac{u^2}{v_\infty^2}\right), \qquad u = e\,v_\infty \tanh\frac{g\,t_1}{v_\infty}`,
      symbols: [Y_PEAK, V_INF, G, U_UP, E_REST, { tex: "t_1", key: "t_land", unit: "s" }],
    },
    flight: {
      tex: String.raw`T = t_f \arctan\frac{u}{v_\infty} + t_f \operatorname{arcosh}\!\left(e^{g\,y_{\mathrm{peak}}/v_\infty^2}\right), \qquad t_f = \frac{v_\infty}{g}`,
      symbols: [
        { tex: "T", key: "T_flight", unit: "s" },
        { tex: "t_f", key: "t_f", unit: "s" },
        U_UP,
        V_INF,
        Y_PEAK,
        G,
      ],
    },
    still: {
      tex: String.raw`T_{\mathrm{still}} = \sqrt{\frac{2h}{g}} \cdot \frac{1 + e}{1 - e}`,
      symbols: [{ tex: String.raw`T_{\mathrm{still}}`, key: "T_still", unit: "s" }, H_DROP_BOUNCE, G, E_REST],
    },
  },
  platform: {
    leaning_inertia: {
      tex: String.raw`I = \tfrac12 M R^2 + m_l k_l^2 + m_t\,(k_t^2 + d^2) + 2\,m_a\left(\tfrac{1}{12}\,d^2 + s^2 + \tfrac14\,d^2\right)`,
      symbols: [
        INERTIA,
        { tex: "M", key: "spin_M", unit: "kg" },
        { tex: "R", key: "spin_R", unit: "m" },
        { tex: "m_l", key: "spin_ml", unit: "kg" },
        { tex: "k_l", key: "spin_kl", unit: "m" },
        SPIN_MT,
        { tex: "k_t", key: "spin_kt", unit: "m" },
        SPIN_D,
        SPIN_MA,
        { tex: "s", key: "spin_s", unit: "m" },
      ],
    },
    faster_upright: {
      tex: String.raw`I_\text{up}\,\omega_\text{up} = I_\text{lean}\,\omega_\text{lean} \;\Rightarrow\; \frac{\omega_\text{up}}{\omega_\text{lean}} = \frac{I_\text{lean}}{I_\text{up}}`,
      symbols: [INERTIA, SPIN_OMEGA],
    },
    pull: {
      tex: String.raw`F = \omega^2\left(m_t\,d + 2\,m_a\,\frac{d}{2}\right), \qquad \omega = \pi\ \mathrm{s^{-1}}`,
      symbols: [{ tex: "F", key: "spin_F", unit: "N" }, SPIN_OMEGA, SPIN_MT, SPIN_D, SPIN_MA],
    },
    bearing_stops: {
      tex: String.raw`\frac{dL}{dt} = -\tau_f \;\Rightarrow\; t = \frac{L_0}{\tau_f}`,
      symbols: [
        { tex: "L, L_0", key: "spin_L", unit: "kg·m²/s" },
        TIME,
        { tex: String.raw`\tau_f`, key: "spin_tau", unit: "N·m" },
      ],
    },
  },
  coupled: {
    together: {
      tex: String.raw`T = 4\sqrt{\frac{L}{g}}\;K\!\left(\sin\frac{\theta_0}{2}\right)`,
      symbols: [T_PERIOD, LENGTH, G, K_INTEGRAL, THETA0],
    },
    against: {
      tex: String.raw`T = 4\int_0^{\theta_0}\frac{d\theta}{\sqrt{2\,\bigl(V(\theta_0) - V(\theta)\bigr)}}, \qquad V(\theta) = -\frac{g}{L}\cos\theta + \kappa\sin^2\theta, \qquad \kappa = \frac{k\,a^2}{m\,L^2}`,
      symbols: [
        T_PERIOD,
        THETA0,
        THETA,
        { tex: "V", key: "V_pot", unit: "1/s²" },
        G,
        LENGTH,
        KAPPA,
        K_SPRING,
        A_SPRING,
        MASS,
      ],
    },
    beat: {
      tex: String.raw`T_{\text{beat}} = \frac{2\pi}{\omega_+ - \omega_-}, \qquad \omega_-^2 = \frac{g}{L}, \qquad \omega_+^2 = \frac{g}{L} + 2\kappa`,
      symbols: [
        { tex: String.raw`T_{\text{beat}}`, key: "T_beat", unit: "s" },
        { tex: String.raw`\omega_-`, key: "omega_minus", unit: "1/s" },
        { tex: String.raw`\omega_+`, key: "omega_plus", unit: "1/s" },
        G,
        LENGTH,
        KAPPA,
      ],
    },
    energy: {
      tex: String.raw`E = \sum_{i=1,2}\Bigl(\tfrac12\,m L^2\dot\theta_i^2 + m g L\,(1 - \cos\theta_i)\Bigr) + \tfrac12\,k\,a^2\,(\sin\theta_2 - \sin\theta_1)^2`,
      symbols: [
        { tex: "E", key: "E_pair", unit: "J" },
        MASS,
        LENGTH,
        { tex: String.raw`\dot\theta_i`, key: "thetadot_i", unit: "1/s" },
        G,
        { tex: String.raw`\theta_i`, key: "coupled_theta_i", unit: "°" },
        K_SPRING,
        A_SPRING,
      ],
    },
  },
  smoke: {
    membrane_area: {
      tex: String.raw`A_{\mathrm{eff}} = \pi\left(a^2 - r_h^2\right) + \int_a^R 2\pi r\,\frac{\ln(R/r)}{\ln(R/a)}\,dr, \qquad \frac{\partial^2 u}{\partial r^2} + \frac{1}{r}\frac{\partial u}{\partial r} = 0 \;\Rightarrow\; u = A + B\ln r`,
      symbols: [
        A_EFF,
        { tex: "a", key: "ring_radius", unit: "m" },
        { tex: "r_h", key: "hole_radius", unit: "m" },
        { tex: "R", key: "drum_radius", unit: "m" },
        { tex: "r", key: "r_skin", unit: "m" },
        { tex: "u", key: "u_skin", unit: "m" },
        { tex: "A, B", key: "AB_const" },
      ],
    },
    slug_length: {
      tex: String.raw`\frac{L}{D} = \left(\frac{A_{\mathrm{eff}}}{A_{\mathrm{hole}}} + 1\right)\frac{d}{D}`,
      symbols: [
        { tex: "L", key: "slug", unit: "m" },
        HOLE_D,
        A_EFF,
        A_HOLE,
        { tex: "d", key: "press_depth", unit: "m" },
      ],
    },
    ring_speed: {
      tex: String.raw`U = \frac{\Gamma}{4\pi R}\left(\ln\frac{8R}{a} - \frac14\right), \qquad R = 0.6\,D, \quad a = 0.35\,R`,
      symbols: [
        { tex: "U", key: "ring_u", unit: "m/s" },
        { tex: String.raw`\Gamma`, key: "circulation", unit: "m²/s" },
        { tex: "R", key: "ring_r", unit: "m" },
        { tex: "a", key: "core_a", unit: "m" },
        HOLE_D,
      ],
    },
  },
  rainbow: {
    water: {
      tex: String.raw`\varphi = 2\beta - \arcsin(n\sin\beta), \qquad \beta_{\max} = \arccos\frac{2\sqrt{n^2 - 1}}{\sqrt{3}\,n}`,
      symbols: [RING, BETA_RAINBOW, INDEX_RAINBOW],
    },
    colours: {
      tex: String.raw`\Delta = 2\varphi_{\max}\bigl(n(700\,\mathrm{nm})\bigr) - 2\varphi_{\max}\bigl(n(400\,\mathrm{nm})\bigr), \qquad n(\lambda) = A + \frac{B}{\lambda^2}, \qquad A = n_D - \frac{B}{\lambda_D^2}`,
      symbols: [
        { tex: String.raw`\Delta`, key: "ring_width", unit: "°" },
        RING,
        INDEX_RAINBOW,
        { tex: String.raw`\lambda`, key: "wavelength", unit: "nm" },
        { tex: "A", key: "cauchy_a" },
        { tex: "B", key: "cauchy_b", unit: "nm²" },
        { tex: "n_D", key: "index_d" },
        { tex: String.raw`\lambda_D`, key: "sodium", unit: "nm" },
      ],
    },
    drawn_ray: {
      tex: String.raw`\theta = 2\varphi = 2\,(2\beta - i), \qquad \sin i = b, \qquad \sin\beta = \frac{b}{n}`,
      symbols: [
        { tex: String.raw`\theta`, key: "exit_angle", unit: "°" },
        BETA_RAINBOW,
        INCIDENCE,
        { tex: "b", key: "impact" },
        INDEX_RAINBOW,
      ],
    },
    reflected: {
      tex: String.raw`S = \int_0^1 \tfrac12\left[(1 - R_s)^2 R_s + (1 - R_p)^2 R_p\right] 2b\,db, \qquad R_s = \left(\frac{\cos i - n\cos\beta}{\cos i + n\cos\beta}\right)^2, \qquad R_p = \left(\frac{\cos\beta - n\cos i}{\cos\beta + n\cos i}\right)^2`,
      symbols: [
        { tex: "S", key: "back_share" },
        { tex: "R_s, R_p", key: "reflectance" },
        { tex: "b", key: "impact" },
        INCIDENCE,
        BETA_RAINBOW,
        INDEX_RAINBOW,
      ],
    },
  },
  cannon: {
    impact: {
      tex: String.raw`v = v_\infty \tanh\frac{g t}{v_\infty}, \qquad h = \frac{v_\infty^2}{g}\,\ln\cosh\frac{g t}{v_\infty}, \qquad v_\infty = \sqrt{\frac{2 m g}{\rho\, C_D A}}`,
      symbols: [
        V_IMPACT,
        V_INF_CANNON,
        G,
        TIME,
        { tex: "h", key: "cannon_h_drop", unit: "m" },
        MASS,
        { tex: String.raw`\rho`, key: "cannon_rho_air", unit: "kg/m³" },
        { tex: "C_D", key: "cannon_c_drag" },
        { tex: "A", key: "cannon_A_cross", unit: "m²" },
      ],
    },
    floor_peak: {
      tex: String.raw`F_{\max} = K\,\delta^{3/2}, \qquad \tfrac25\,K\,\delta^{5/2} = \tfrac12\,m v^2 + m g\,\delta, \qquad K = \tfrac43\,\frac{E}{1 - \nu^2}\sqrt{R}`,
      symbols: [
        { tex: String.raw`F_{\max}`, key: "F_floor", unit: "N" },
        K_FLOOR,
        { tex: String.raw`\delta`, key: "hM", unit: "m" },
        MASS,
        V_IMPACT,
        G,
        { tex: "E", key: "youngs", unit: "Pa" },
        { tex: String.raw`\nu`, key: "nu_poisson" },
        { tex: "R", key: "r", unit: "m" },
      ],
    },
    floor_time: {
      tex: String.raw`\tau = 2\left(\frac{25\,m^2}{16\,K^2 v}\right)^{1/5} \int_0^1 \frac{dx}{\sqrt{1 - x^{5/2}}}`,
      symbols: [TAU_CANNON, MASS, K_FLOOR, V_IMPACT],
    },
    floor_impulse: {
      tex: String.raw`J = 2\,m v + m g\,\tau`,
      symbols: [{ tex: "J", key: "J_impulse", unit: "N·s" }, MASS, V_IMPACT, G, TAU_CANNON],
    },
    five_ideal: {
      tex: String.raw`u_1 = v, \qquad u_k = \frac{2\,m_{k-1}\,u_{k-1} + (m_{k-1} - m_k)\,v}{m_{k-1} + m_k}, \quad k = 2 \ldots 5`,
      symbols: [
        { tex: "u_k", key: "cannon_u_k", unit: "m/s" },
        { tex: "m_k", key: "cannon_m_k", unit: "kg" },
        V_IMPACT,
      ],
    },
  },
  harmonograph: {
    wide_slower: {
      tex: String.raw`T = 4\sqrt{\frac{L}{g}}\;K\!\left(\sin\frac{\theta_0}{2}\right), \qquad K(k) = \int_0^{\pi/2} \frac{d\varphi}{\sqrt{1 - k^2 \sin^2\varphi}}`,
      symbols: [T_PERIOD, H_L, G, K_INTEGRAL, THETA0],
    },
    closes: {
      tex: String.raw`\frac{T_1}{T_2} = \sqrt{\frac{L_1}{L_2}} = \frac{3}{2} \;\Rightarrow\; (x, y)(2T_1) = (x, y)(0)`,
      symbols: [
        { tex: "T_1, T_2", key: "harm_T12", unit: "s" },
        { tex: "L_1, L_2", key: "harm_L12", unit: "m" },
        { tex: "x, y", key: "harm_xy", unit: "m" },
      ],
    },
    turns: {
      tex: String.raw`t_\text{turn} = \frac{1}{\lvert 3 f_1 - 2 f_2 \rvert}, \qquad f = \frac{1}{T(L, \theta_0)}`,
      symbols: [
        { tex: String.raw`t_\text{turn}`, key: "harm_turn", unit: "s" },
        { tex: "f_1, f_2", key: "harm_f12", unit: "Hz" },
        T_PERIOD,
        H_L,
        THETA0,
      ],
    },
    fades: {
      tex: String.raw`\theta_\text{max}(t) = \theta_0\,e^{-ct/2} \;\Rightarrow\; t_{1/10} = \frac{2 \ln 10}{c}`,
      symbols: [
        { tex: String.raw`\theta_\text{max}`, key: "harm_thetamax", unit: "°" },
        THETA0,
        { tex: "c", key: "harm_c", unit: "1/s" },
        TIME,
      ],
    },
  },
  overhang: {
    nine: {
      tex: String.raw`d = \ell\sum_{i=1}^{n}\frac{1}{2i} = \frac{H_n}{2}\,\ell`,
      symbols: [D_OVER, L_BLOCK, N_BLOCKS, { tex: "H_n", key: "H_n" }],
    },
    knife_edge: {
      tex: String.raw`\bar x_k = r_{k+1} \quad (k = 1, \ldots, n), \qquad r_{n+1} = 0`,
      symbols: [
        { tex: String.raw`\bar x_k`, key: "xbar_k", unit: "m" },
        { tex: String.raw`r_{k+1}`, key: "r_edge", unit: "m" },
        N_BLOCKS,
      ],
    },
    even: {
      tex: String.raw`s = \frac{1}{n + 1}, \qquad d = n\,s\,\ell = \frac{n}{n + 1}\,\ell`,
      symbols: [{ tex: "s", key: "s_step" }, N_BLOCKS, D_OVER, L_BLOCK],
    },
    four_lengths: {
      tex: String.raw`N = \min\Bigl\{\,n : \sum_{i=1}^{n}\frac{1}{2i} \ge 4\Bigr\}`,
      symbols: [{ tex: "N", key: "N_blocks" }, N_BLOCKS],
    },
  },
  cage: {
    shell_inside: {
      tex: String.raw`\vec E = 0 \quad (r < R)`,
      symbols: [
        { tex: String.raw`\vec E`, key: "cage_E", unit: "V/m" },
        { tex: "R", key: "cage_R", unit: "m" },
      ],
    },
    shell_surface: {
      tex: String.raw`E(R, 0) = 2E_0`,
      symbols: [
        { tex: "E", key: "cage_E", unit: "V/m" },
        { tex: "E_0", key: "cage_E0", unit: "V/m" },
        { tex: "R", key: "cage_R", unit: "m" },
      ],
    },
    cage_centre: {
      tex: String.raw`\frac{E}{E_0} = \frac{1}{1 + \dfrac{n}{2\ln\frac{1}{r n}}}, \qquad r = \frac{e^{-\gamma}}{\sqrt 8}\,h`,
      symbols: [
        { tex: "E/E_0", key: "cage_share" },
        { tex: "n", key: "cage_n" },
        { tex: "r", key: "cage_r" },
        { tex: String.raw`\gamma`, key: "cage_gamma" },
        { tex: "h", key: "cage_h", unit: "rad" },
      ],
    },
    doubling: {
      tex: String.raw`\frac{E_{24}}{E_{12}} = \frac{1 + 12/\left(2\ln\frac{1}{12 r}\right)}{1 + 24/\left(2\ln\frac{1}{24 r}\right)}`,
      symbols: [
        { tex: "E_{12}, E_{24}", key: "cage_E", unit: "V/m" },
        { tex: "r", key: "cage_r" },
      ],
    },
    ripple: {
      tex: String.raw`\frac{c_3(r_2)}{c_3(r_1)} = \left(\frac{r_2}{r_1}\right)^{N-1}, \qquad N = 4`,
      symbols: [
        { tex: "c_3", key: "cage_c", unit: "V" },
        { tex: "r_1, r_2", key: "cage_r12", unit: "m" },
        { tex: "N", key: "cage_n" },
      ],
    },
    settled: {
      tex: String.raw`\varphi_k = A\left(\lambda^k - \lambda^{-k}\right)\cos\theta, \qquad \cosh\ln\lambda = 2 - \cos h`,
      symbols: [
        { tex: String.raw`\varphi_k`, key: "cage_phi", unit: "kV" },
        { tex: String.raw`\lambda`, key: "cage_lambda" },
        { tex: "k", key: "cage_k" },
        { tex: "h", key: "cage_h", unit: "rad" },
      ],
    },
  },
  buckling: {
    clamped_free: {
      tex: String.raw`F_c = \frac{\pi^2 E I}{(K L)^2}, \qquad K = 2.0, \qquad I = \frac{b\,h^3}{12}`,
      symbols: [
        { tex: "F_c", key: "buckling_force", unit: "N" },
        { tex: "E", key: "buckling_youngs", unit: "Pa" },
        { tex: "I", key: "buckling_moment", unit: "m⁴" },
        { tex: "K", key: "buckling_factor" },
        { tex: "L", key: "buckling_length", unit: "m" },
        { tex: "b", key: "buckling_width", unit: "m" },
        { tex: "h", key: "buckling_thickness", unit: "m" },
      ],
    },
    pinned_pinned: {
      tex: String.raw`F_c = \frac{\pi^2 E I}{(K L)^2}, \qquad K = 1.0, \qquad I = \frac{b\,h^3}{12}`,
      symbols: [
        { tex: "F_c", key: "buckling_force", unit: "N" },
        { tex: "E", key: "buckling_youngs", unit: "Pa" },
        { tex: "I", key: "buckling_moment", unit: "m⁴" },
        { tex: "K", key: "buckling_factor" },
        { tex: "L", key: "buckling_length", unit: "m" },
        { tex: "b", key: "buckling_width", unit: "m" },
        { tex: "h", key: "buckling_thickness", unit: "m" },
      ],
    },
    clamped_clamped: {
      tex: String.raw`F_c = \frac{\pi^2 E I}{(K L)^2}, \qquad K = 0.50, \qquad I = \frac{b\,h^3}{12}`,
      symbols: [
        { tex: "F_c", key: "buckling_force", unit: "N" },
        { tex: "E", key: "buckling_youngs", unit: "Pa" },
        { tex: "I", key: "buckling_moment", unit: "m⁴" },
        { tex: "K", key: "buckling_factor" },
        { tex: "L", key: "buckling_length", unit: "m" },
        { tex: "b", key: "buckling_width", unit: "m" },
        { tex: "h", key: "buckling_thickness", unit: "m" },
      ],
    },
    grid: {
      tex: String.raw`P_N = -E I\,\lambda_1, \qquad \lambda_1 = -\frac{4}{h^2}\sin^2\frac{\pi}{2(n + 1)}, \qquad h = \frac{L}{N}, \quad n = N - 1`,
      symbols: [
        { tex: "P_N", key: "buckling_grid_load", unit: "N" },
        { tex: String.raw`\lambda_1`, key: "buckling_eigen", unit: "1/m²" },
        { tex: "h", key: "buckling_spacing", unit: "m" },
        { tex: "n", key: "buckling_nodes" },
        { tex: "N", key: "buckling_pieces" },
        { tex: "E I", key: "buckling_stiffness", unit: "N·m²" },
        { tex: "L", key: "buckling_length", unit: "m" },
      ],
    },
    second_mode: {
      tex: String.raw`P_j = E I\,\frac{(2j - 1)^2\,\pi^2}{4 L^2}, \qquad \frac{P_2}{P_1} = \frac{3^2}{1^2} = 9`,
      symbols: [
        { tex: "P_j", key: "buckling_mode_load", unit: "N" },
        { tex: "j", key: "buckling_mode" },
        { tex: "E I", key: "buckling_stiffness", unit: "N·m²" },
        { tex: "L", key: "buckling_length", unit: "m" },
      ],
    },
    elastica: {
      tex: String.raw`L\sqrt{\frac{P}{E I}} = K(m), \qquad y = 2\sqrt{m}\,\frac{L}{K(m)}, \qquad m = \sin^2\frac{\theta}{2} = \frac{1}{2}`,
      symbols: [
        { tex: "P", key: "buckling_load", unit: "N" },
        { tex: "K(m)", key: "buckling_integral" },
        { tex: "m", key: "buckling_parameter" },
        { tex: "y", key: "buckling_reach", unit: "m" },
        { tex: String.raw`\theta`, key: "buckling_angle", unit: "°" },
        { tex: "E I", key: "buckling_stiffness", unit: "N·m²" },
        { tex: "L", key: "buckling_length", unit: "m" },
      ],
    },
  },
  decay: {
    half_life: {
      tex: String.raw`\left(\tfrac{5}{6}\right)^{\tau} N_0 = \tfrac{1}{2} N_0, \quad \tau = \frac{\ln 2}{\ln(6/5)}`,
      symbols: [
        { tex: String.raw`\tau`, key: "decay_tau" },
        { tex: "N_0", key: "decay_n0" },
      ],
    },
    four_throws: {
      tex: String.raw`N = \left(\tfrac{5}{6}\right)^{t} N_0, \quad \left(\tfrac{5}{6}\right)^{4} \cdot 100 = 48.2`,
      symbols: [
        { tex: "N", key: "decay_left" },
        { tex: "t", key: "decay_throws" },
        { tex: "N_0", key: "decay_n0" },
      ],
    },
    three_half_lives: {
      tex: String.raw`N(t) = N_0\,2^{-t/t_{1/2}}, \qquad N(3\,t_{1/2}) = \frac{N_0}{8}`,
      symbols: [
        { tex: "N(t)", key: "decay_curve" },
        { tex: "t_{1/2}", key: "decay_half" },
        { tex: "t", key: "decay_throws" },
        { tex: "N_0", key: "decay_n0" },
      ],
    },
    spread: {
      tex: String.raw`\begin{aligned} \sigma_k^2 &= N_0\,q^k\,(1-q^k) \\ &= q^2\,\sigma_{k-1}^2 + p\,q\,N_0\,q^{k-1} \end{aligned}`,
      symbols: [
        { tex: String.raw`\sigma_k`, key: "decay_spread" },
        { tex: "N_0", key: "decay_n0" },
        { tex: "k", key: "decay_k" },
        { tex: "p", key: "decay_p" },
        { tex: "q", key: "decay_q" },
      ],
    },
    stay: {
      tex: String.raw`\operatorname{E}(X) = \frac{1}{p} = 6, \quad \sigma_{\bar X} = \frac{\sqrt{1-p}\,/\,p}{\sqrt{N}}`,
      symbols: [
        { tex: "X", key: "decay_life" },
        { tex: String.raw`\bar X`, key: "decay_stay" },
        { tex: "N", key: "decay_dice" },
        { tex: String.raw`\sigma_{\bar X}`, key: "decay_standard_error" },
        { tex: "p", key: "decay_p" },
      ],
    },
    six_or_one: {
      tex: String.raw`p = \tfrac{2}{6}, \quad \left(\tfrac{2}{3}\right)^{\tau} = \tfrac{1}{2}, \quad \tau = \frac{\ln 2}{\ln(3/2)}`,
      symbols: [
        { tex: "p", key: "decay_p" },
        { tex: String.raw`\tau`, key: "decay_tau" },
      ],
    },
  },
  dice: {
    a_beats_b: {
      tex: String.raw`P(A > B) = P(A = 4) = \tfrac{4}{6} = \tfrac{2}{3}`,
      symbols: [
        { tex: "P(X > Y)", key: "dice_chance" },
        { tex: "P(X = x)", key: "dice_face" },
      ],
    },
    d_beats_a: {
      tex: String.raw`P(D > A) = P(D = 5) + P(D = 1)\,P(A = 0) = \tfrac{3}{6} + \tfrac{3}{6} \cdot \tfrac{2}{6} = \tfrac{2}{3}`,
      symbols: [
        { tex: "P(X > Y)", key: "dice_chance" },
        { tex: "P(X = x)", key: "dice_face" },
      ],
    },
    c_beats_a: {
      tex: String.raw`P(C > A) = P(C = 6) + P(C = 2)\,P(A = 0) = \tfrac{2}{6} + \tfrac{4}{6} \cdot \tfrac{2}{6} = \tfrac{5}{9}`,
      symbols: [
        { tex: "P(X > Y)", key: "dice_chance" },
        { tex: "P(X = x)", key: "dice_face" },
      ],
    },
    b_against_d: {
      tex: String.raw`P(B > D) = P(D = 1) = \tfrac{3}{6} = \tfrac{1}{2}`,
      symbols: [
        { tex: "P(X > Y)", key: "dice_chance" },
        { tex: "P(X = x)", key: "dice_face" },
      ],
    },
    two_dice: {
      tex: String.raw`P(B_1 + B_2 > A_1 + A_2) = 1 - P(A = 4)^2 = 1 - \tfrac{4}{9} = \tfrac{5}{9}`,
      symbols: [
        { tex: "B_1 + B_2", key: "dice_two_b" },
        { tex: "A_1 + A_2", key: "dice_two_a" },
        { tex: "P(X = x)", key: "dice_face" },
      ],
    },
    seeded_run: {
      tex: String.raw`\hat p = \frac{w}{N}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{N}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
      symbols: [
        { tex: String.raw`\hat p`, key: "dice_share" },
        { tex: "w", key: "dice_wins" },
        { tex: "N", key: "dice_games" },
        { tex: "p", key: "dice_p" },
        { tex: String.raw`\sigma_{\hat p}`, key: "dice_error" },
      ],
    },
  },
  ink: {
    dimension: {
      tex: String.raw`N \propto R_g^{\,D}, \qquad D \approx 1.71, \qquad \sigma_D = 0.081`,
      symbols: [
        { tex: "N", key: "ink_N" },
        { tex: "R_g", key: "ink_Rg" },
        { tex: "D", key: "ink_D" },
        { tex: String.raw`\sigma_D`, key: "ink_sigma_D" },
      ],
    },
    sticking: {
      tex: String.raw`\frac{N - 1}{T} \approx s = \tfrac{1}{2}, \qquad \sigma = \sqrt{\frac{s\,(1 - s)}{T}}`,
      symbols: [
        { tex: "N", key: "ink_N" },
        { tex: "T", key: "ink_tries" },
        { tex: "s", key: "ink_s" },
        { tex: String.raw`\sigma`, key: "ink_error" },
      ],
    },
    fastest: {
      tex: String.raw`\frac{d}{dk}\left(k V - \frac{\sigma b^2}{12\mu}\,k^3\right) = 0 \;\Rightarrow\; \lambda_c = \frac{2\pi}{k} = \pi b \sqrt{\frac{\sigma}{\mu V}}`,
      symbols: [
        { tex: "k", key: "ink_k", unit: "1/m" },
        { tex: "V", key: "ink_V", unit: "m/s" },
        { tex: String.raw`\sigma`, key: "ink_sigma", unit: "N/m" },
        { tex: "b", key: "ink_b", unit: "m" },
        { tex: String.raw`\mu`, key: "ink_mu", unit: "Pa·s" },
        { tex: String.raw`\lambda_c`, key: "ink_lambda_c", unit: "m" },
      ],
    },
    fjord: {
      tex: String.raw`W_0 \approx \tfrac{1}{2}\,\lambda_c = \frac{\pi b}{2} \sqrt{\frac{\sigma}{\mu V}}`,
      symbols: [
        { tex: "W_0", key: "ink_W0", unit: "m" },
        { tex: String.raw`\lambda_c`, key: "ink_lambda_c", unit: "m" },
        { tex: "b", key: "ink_b", unit: "m" },
        { tex: String.raw`\sigma`, key: "ink_sigma", unit: "N/m" },
        { tex: String.raw`\mu`, key: "ink_mu", unit: "Pa·s" },
        { tex: "V", key: "ink_V", unit: "m/s" },
      ],
    },
    finger: {
      tex: String.raw`x = \frac{2(1-\lambda)}{\pi}\,\ln\cos\frac{\pi y}{2\lambda} \;\Rightarrow\; y \to \lambda \;\; (x \to -\infty), \qquad \lambda = \tfrac{1}{2}`,
      symbols: [
        { tex: "x", key: "ink_x" },
        { tex: "y", key: "ink_y" },
        { tex: String.raw`\lambda`, key: "ink_lambda" },
      ],
    },
  },
  forest: {
    square: {
      tex: String.raw`\tilde p = \operatorname{median}_k\, p^*_k \approx p_c = 0.59274621, \qquad \sigma_{\tilde p} = \sqrt{\frac{\pi}{2}}\,\frac{\sigma}{\sqrt{N}}`,
      symbols: [
        { tex: String.raw`\tilde p`, key: "forest_middle" },
        { tex: "p_c", key: "forest_pc" },
        { tex: String.raw`\sigma`, key: "forest_sigma" },
        { tex: "N", key: "forest_N" },
        { tex: String.raw`\sigma_{\tilde p}`, key: "forest_error" },
      ],
    },
    cardy: {
      tex: String.raw`\pi_h = \frac{3\,\Gamma(\frac{2}{3})}{\Gamma(\frac{1}{3})^2}\,\eta^{1/3}\,{}_2F_1\!\left(\tfrac{1}{3}, \tfrac{2}{3}; \tfrac{4}{3}; \eta\right), \quad \eta = \left(\frac{1-k}{1+k}\right)^2, \quad r = \frac{K(1-k^2)}{2K(k^2)} = 1 \;\Rightarrow\; \pi_h = \tfrac{1}{2}`,
      symbols: [
        { tex: String.raw`\pi_h`, key: "forest_pi" },
        { tex: String.raw`\eta`, key: "forest_eta" },
        { tex: "k", key: "forest_k" },
        { tex: "r", key: "forest_r" },
        { tex: "K", key: "forest_K" },
      ],
    },
    triangular: {
      tex: String.raw`\tilde p = \operatorname{median}_k\, p^*_k \approx p_c = \tfrac{1}{2}, \qquad \sigma_{\tilde p} = \sqrt{\frac{\pi}{2}}\,\frac{\sigma}{\sqrt{N}}`,
      symbols: [
        { tex: String.raw`\tilde p`, key: "forest_middle" },
        { tex: "p_c", key: "forest_pc" },
        { tex: String.raw`\sigma`, key: "forest_sigma" },
        { tex: "N", key: "forest_N" },
        { tex: String.raw`\sigma_{\tilde p}`, key: "forest_error" },
      ],
    },
    hex: {
      tex: String.raw`P_L(p) + P_L(1-p) = 1 \;\Rightarrow\; P_4\!\left(\tfrac{1}{2}\right) = \frac{32\,768}{65\,536} = \tfrac{1}{2}`,
      symbols: [
        { tex: "P_L", key: "forest_PL" },
        { tex: "p", key: "forest_p" },
      ],
    },
    two_by_two: {
      tex: String.raw`P = \sum_{x \in A} p^{k}(1-p)^{4-k} = 1 - (1-p^2)^2 = 2p^2 - p^4`,
      symbols: [
        { tex: "P", key: "forest_P" },
        { tex: "A", key: "forest_A" },
        { tex: "k", key: "forest_trees" },
        { tex: "p", key: "forest_p" },
      ],
    },
  },
  wander: {
    line: {
      tex: String.raw`P(S_n = k) = 2^{-n}\binom{n}{(n+k)/2}, \qquad q_1(10) = 2^{-10}\binom{10}{5} = \frac{252}{1024}`,
      symbols: [
        { tex: "S_n", key: "wander_S" },
        { tex: "n", key: "wander_n" },
        { tex: "k", key: "wander_k" },
        { tex: "q_1", key: "wander_q1" },
      ],
    },
    grid: {
      tex: String.raw`\rho_2(2n) = 4^{-2n} \sum_{m=0}^{n} \frac{(2n)!}{m!\,m!\,(n-m)!\,(n-m)!} = \rho_1(2n)^2`,
      symbols: [
        { tex: String.raw`\rho_2, \rho_1`, key: "wander_rho" },
        { tex: "m", key: "wander_m" },
        { tex: "2n", key: "wander_n" },
      ],
    },
    space: {
      tex: String.raw`p(3) = 1 - \frac{1}{u(3)}, \qquad u(3) = \frac{\sqrt{6}}{32\pi^3}\,\Gamma\!\left(\tfrac{1}{24}\right)\Gamma\!\left(\tfrac{5}{24}\right)\Gamma\!\left(\tfrac{7}{24}\right)\Gamma\!\left(\tfrac{11}{24}\right) = 1.5164`,
      symbols: [
        { tex: "p(3)", key: "wander_p3" },
        { tex: "u(3)", key: "wander_u3" },
        { tex: String.raw`\Gamma`, key: "wander_gamma" },
      ],
    },
    town: {
      tex: String.raw`\ell_n = \sum_{k=1}^{n} r_k\,\ell_{n-k}, \qquad F(N) = \sum_{n=1}^{N} \frac{r_n}{(2d)^n}`,
      symbols: [
        { tex: String.raw`\ell_n`, key: "wander_loops" },
        { tex: "r_k", key: "wander_first_loops" },
        { tex: "F(N)", key: "wander_F" },
        { tex: "N", key: "wander_N" },
        { tex: "d", key: "wander_d" },
      ],
    },
    walkers: {
      tex: String.raw`\ell^{(3)}_{2n} = \sum_{k=0}^{n} \binom{2n}{2k}\,\ell^{(1)}_{2k}\,\ell^{(2)}_{2n-2k}, \qquad \hat F = \frac{h}{W} \approx F(N), \qquad \sigma_{\hat F} = \sqrt{\frac{F(1-F)}{W}}`,
      symbols: [
        { tex: String.raw`\ell^{(d)}_{2n}`, key: "wander_loops" },
        { tex: String.raw`\hat F`, key: "wander_share" },
        { tex: "h", key: "wander_home" },
        { tex: "W", key: "wander_walkers" },
        { tex: "F(N)", key: "wander_F" },
        { tex: String.raw`\sigma_{\hat F}`, key: "wander_error" },
      ],
    },
    distance: {
      tex: String.raw`\sqrt{\overline{|\vec X_N|^2}} \approx \sqrt{N}, \qquad \sigma_{|\vec X_N|^2} = \sqrt{\tfrac{2}{d}\,N(N-1)}`,
      symbols: [
        { tex: String.raw`\vec X_N`, key: "wander_X" },
        { tex: "N", key: "wander_N" },
        { tex: "d", key: "wander_d" },
        { tex: String.raw`\sigma_{|\vec X_N|^2}`, key: "wander_scatter" },
      ],
    },
  },
  doors: {
    three_doors: {
      tex: String.raw`P_\text{stay} = \tfrac{1}{3}, \quad P_\text{switch} = 1 - P_\text{stay} = \tfrac{2}{3}`,
      symbols: [
        { tex: String.raw`P_\text{stay}`, key: "doors_stay" },
        { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
      ],
    },
    ten_one: {
      tex: String.raw`P_\text{switch} = \frac{1}{N} \cdot \frac{N-1}{N-p-1} = \frac{1}{10} \cdot \frac{9}{8} = \frac{9}{80}`,
      symbols: [
        { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
        { tex: "N", key: "doors_N" },
        { tex: "p", key: "doors_p" },
      ],
    },
    ten_all_but_one: {
      tex: String.raw`p = N - 2: \quad P_\text{switch} = \frac{N-1}{N} = \frac{9}{10}`,
      symbols: [
        { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
        { tex: "N", key: "doors_N" },
        { tex: "p", key: "doors_p" },
      ],
    },
    monty_fall: {
      tex: String.raw`P(A_d \mid B) \propto P(B \mid A_d) = 1 : 1 : 0 \;\Rightarrow\; P_\text{switch} = \tfrac{1}{2}`,
      symbols: [
        { tex: "A_d", key: "doors_a_d" },
        { tex: "B", key: "doors_b" },
        { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
      ],
    },
    seeded_run: {
      tex: String.raw`\hat p = \frac{w}{N}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{N}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
      symbols: [
        { tex: String.raw`\hat p`, key: "doors_share" },
        { tex: "w", key: "doors_wins" },
        { tex: "N", key: "doors_games" },
        { tex: "p", key: "doors_chance" },
        { tex: String.raw`\sigma_{\hat p}`, key: "doors_error" },
      ],
    },
  },
  album: {
    fifty: {
      tex: String.raw`\begin{aligned} \mathrm{E}(T) &= n\,H_n \\ &= 50 \left(1 + \tfrac{1}{2} + \dots + \tfrac{1}{50}\right) = 224.9603 \end{aligned}`,
      symbols: [
        { tex: String.raw`\mathrm{E}(T)`, key: "album_ET" },
        { tex: "n", key: "album_n" },
        { tex: "H_n", key: "album_H" },
      ],
    },
    fifty_spread: {
      tex: String.raw`\sigma = \sqrt{n^2 H_n^{(2)} - n\,H_n}, \quad n = 50`,
      symbols: [
        { tex: String.raw`\sigma`, key: "album_sigma" },
        { tex: "n", key: "album_n" },
        { tex: "H_n", key: "album_H" },
        { tex: String.raw`H_n^{(2)}`, key: "album_H2" },
      ],
    },
    packets: {
      tex: String.raw`\begin{aligned} \mathrm{E}(P) = \binom{660}{5} &\sum_{j=1}^{660} (-1)^{j+1} \\ \cdot\, &\frac{\binom{660}{j}}{\binom{660}{5} - \binom{660-j}{5}} \\ \simeq\, &930.84 \end{aligned}`,
      symbols: [
        { tex: String.raw`\mathrm{E}(P)`, key: "album_EP" },
        { tex: "j", key: "album_j" },
      ],
    },
    table: {
      tex: String.raw`\begin{aligned} F_{233} &= 550, & F_{466} &= 640 \\ F_{699} &= 657, & F_{932} &= 660 \end{aligned}`,
      symbols: [
        { tex: "F_p", key: "album_F" },
        { tex: "p", key: "album_p" },
      ],
    },
    exhibit: {
      tex: String.raw`\begin{aligned} \mathrm{E}(P) = \binom{680}{5} &\sum_{j=1}^{680} (-1)^{j+1} \\ \cdot\, &\frac{\binom{680}{j}}{\binom{680}{5} - \binom{680-j}{5}} \end{aligned}`,
      symbols: [
        { tex: String.raw`\mathrm{E}(P)`, key: "album_EP" },
        { tex: "j", key: "album_j" },
      ],
    },
    twice: {
      tex: String.raw`\begin{aligned} P(T_P > t) &\le n \left(1 - \tfrac{k}{n}\right)^{t} \\ t &= \lfloor 2\,\mathrm{E}(P) \rfloor = 1926 \end{aligned}`,
      symbols: [
        { tex: String.raw`P(T_P > t)`, key: "album_short" },
        { tex: "n", key: "album_n" },
        { tex: "k", key: "album_k" },
        { tex: "t", key: "album_t" },
        { tex: String.raw`\mathrm{E}(P)`, key: "album_EP" },
      ],
    },
  },
  guess: {
    galton_ox: {
      tex: String.raw`e = \frac{\hat G - J}{J} = \frac{1207 - 1198}{1198} = \frac{9}{1198}`,
      symbols: [
        { tex: "e", key: "guess_e" },
        { tex: String.raw`\hat G`, key: "guess_estimate", unit: "lb" },
        { tex: "J", key: "guess_ox", unit: "lb" },
      ],
    },
    kao_median: {
      tex: String.raw`\tilde G = e^{\mu}, \qquad \mu = 0.87 \ln J + 0.68`,
      symbols: [
        { tex: String.raw`\tilde G`, key: "guess_median" },
        { tex: String.raw`\mu`, key: "guess_mu" },
        { tex: "J", key: "guess_J" },
      ],
    },
    kao_mean: {
      tex: String.raw`\bar G = e^{\mu + \sigma^2/2}, \qquad \sigma = 0.16 \ln J - 0.30, \qquad \sigma_{\bar G} = \frac{\bar G \sqrt{e^{\sigma^2} - 1}}{\sqrt{n}}`,
      symbols: [
        { tex: String.raw`\bar G`, key: "guess_mean" },
        { tex: String.raw`\mu`, key: "guess_mu" },
        { tex: String.raw`\sigma`, key: "guess_sigma" },
        { tex: "J", key: "guess_J" },
        { tex: "n", key: "guess_n" },
      ],
    },
    median_scatter: {
      tex: String.raw`\operatorname{Var}\!\left(\ln \tilde G_n\right) = \frac{1}{4n\,f(\mu)^2} = \frac{\pi\,\sigma^2}{2n}, \qquad f(\mu) = \frac{1}{\sigma \sqrt{2\pi}}`,
      symbols: [
        { tex: String.raw`\tilde G_n`, key: "guess_median_n" },
        { tex: "n", key: "guess_n" },
        { tex: String.raw`f(\mu)`, key: "guess_density" },
        { tex: String.raw`\sigma`, key: "guess_sigma" },
      ],
    },
    within_five: {
      tex: String.raw`P_{5\%} = \Phi\!\left(\frac{\ln 1.05 - b}{s}\right) - \Phi\!\left(\frac{\ln 0.95 - b}{s}\right), \qquad \Phi(x) = \tfrac12 \left[1 + \operatorname{erf}\frac{x}{\sqrt 2}\right]`,
      symbols: [
        { tex: String.raw`P_{5\%}`, key: "guess_P" },
        { tex: String.raw`\Phi`, key: "guess_Phi" },
        { tex: "b", key: "guess_b" },
        { tex: "s", key: "guess_s" },
      ],
    },
  },
  mozart: {
    seven: {
      tex: String.raw`P(S) = \frac{\min(S - 1,\, 13 - S)}{36}, \qquad P(7) = \tfrac{6}{36} = \tfrac{1}{6}`,
      symbols: [
        { tex: "P(S)", key: "mozart_p" },
        { tex: "S", key: "mozart_s" },
      ],
    },
    table_size: {
      tex: String.raw`R \cdot C = 11 \cdot 16 = 176`,
      symbols: [
        { tex: "R", key: "mozart_rows" },
        { tex: "C", key: "mozart_columns" },
      ],
    },
    different_waltzes: {
      tex: String.raw`N = \prod_{k=1}^{16} n_k = 11^{14} \cdot 1 \cdot 2 = 759\,499\,667\,166\,482`,
      symbols: [
        { tex: "N", key: "mozart_n" },
        { tex: "n_k", key: "mozart_nk" },
      ],
    },
    likeliest: {
      tex: String.raw`P_{\max} = P(7)^{14} \cdot 1 \cdot \bigl(1 - P(11)\bigr) = \left(\tfrac{6}{36}\right)^{14} \cdot \tfrac{34}{36}`,
      symbols: [
        { tex: String.raw`P_{\max}`, key: "mozart_pmax" },
        { tex: "P(S)", key: "mozart_p" },
      ],
    },
    same_waltz: {
      tex: String.raw`P_{=} = \Bigl(\sum_{S=2}^{12} P(S)^2\Bigr)^{14} \cdot 1 \cdot \Bigl(\bigl(1 - P(11)\bigr)^2 + P(11)^2\Bigr)`,
      symbols: [
        { tex: "P_{=}", key: "mozart_psame" },
        { tex: "P(S)", key: "mozart_p" },
      ],
    },
    seeded_tally: {
      tex: String.raw`\hat p = \frac{w}{N}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{N}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
      symbols: [
        { tex: String.raw`\hat p`, key: "mozart_share" },
        { tex: "w", key: "mozart_sevens" },
        { tex: "N", key: "mozart_throws" },
        { tex: "p", key: "mozart_p7" },
        { tex: String.raw`\sigma_{\hat p}`, key: "mozart_error" },
      ],
    },
  },
  pi: {
    feynman: {
      tex: String.raw`s_{999999} = 762`,
      symbols: [{ tex: "s", key: "pi_place" }],
    },
    counts: {
      tex: String.raw`\#\{\, d \in \{0, \dots, 9\} : O_d = O_d^{\ast} \,\} = 10`,
      symbols: [
        { tex: "O_d", key: "pi_count" },
        { tex: String.raw`O_d^{\ast}`, key: "pi_published" },
      ],
    },
    million: {
      tex: String.raw`P = 1 - \left(1 - 0.1^{d}\right)^{N}, \qquad d = 6,\ N = 10^6`,
      symbols: [
        { tex: "P", key: "pi_chance" },
        { tex: "d", key: "pi_digits" },
        { tex: "N", key: "pi_decimals" },
      ],
    },
    station: {
      tex: String.raw`P = 1 - \left(1 - 0.1^{d}\right)^{N}, \qquad d = 6,\ N = 10^7`,
      symbols: [
        { tex: "P", key: "pi_chance" },
        { tex: "d", key: "pi_digits" },
        { tex: "N", key: "pi_decimals" },
      ],
    },
    share: {
      tex: String.raw`\hat p = \frac{f}{M}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{M}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
      symbols: [
        { tex: String.raw`\hat p`, key: "pi_share" },
        { tex: "f", key: "pi_found" },
        { tex: "M", key: "pi_strings" },
        { tex: "p", key: "pi_p" },
        { tex: String.raw`\sigma_{\hat p}`, key: "pi_error" },
      ],
    },
    wait: {
      tex: String.raw`\operatorname{E}[T] = 10^6 + 10^5 + 10^4 + 10^3 + 10^2 + 10 = 1\,111\,110`,
      symbols: [{ tex: String.raw`\operatorname{E}[T]`, key: "pi_wait" }],
    },
  },
  snake: {
    landing: {
      tex: String.raw`\mu = \operatorname{E}[a] = \frac{1 + 2 + \dots + 6}{6} = 3.5, \qquad m(t+1) - m(t) \to \frac{1}{\mu} = \frac{2}{7}`,
      symbols: [
        { tex: String.raw`\mu`, key: "snake_mu" },
        { tex: "a", key: "snake_eyes" },
        { tex: "m(t)", key: "snake_renewal" },
        { tex: "t", key: "snake_die" },
      ],
    },
    cards: {
      tex: String.raw`P_{\text{miss}} = \frac{1}{10} \sum_{j=1}^{10} q_{52}(1, j) = 0.150944`,
      symbols: [
        { tex: String.raw`P_{\text{miss}}`, key: "snake_miss" },
        { tex: String.raw`q_{52}(1, j)`, key: "snake_q" },
        { tex: "j", key: "snake_start" },
      ],
    },
    rows: {
      tex: String.raw`\hat p = \frac{w}{R}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{R}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
      symbols: [
        { tex: String.raw`\hat p`, key: "snake_share" },
        { tex: "w", key: "snake_together" },
        { tex: "R", key: "snake_rows" },
        { tex: "p", key: "snake_p" },
        { tex: String.raw`\sigma_{\hat p}`, key: "snake_error" },
      ],
    },
    rate: {
      tex: String.raw`\sum_{i=1}^{5} e^{i\,\alpha^-/2} = 6, \quad \sum_{i=1}^{5} e^{(i+1)\,\alpha^+/2} = 6, \quad \alpha^+ \le \alpha \le \alpha^-`,
      symbols: [
        { tex: String.raw`\alpha`, key: "snake_alpha" },
        { tex: String.raw`\alpha^\pm`, key: "snake_bounds" },
      ],
    },
  },
  galton: {
    eight_rows: {
      tex: String.raw`P(k) = \binom{n}{k}\,p^k\,(1-p)^{n-k}, \qquad P(4) = \binom{8}{4}\,\frac{1}{2^8} = \frac{70}{256}`,
      symbols: [GALTON_SHARE, GALTON_ROWS, GALTON_BIN, GALTON_P],
    },
    paths: {
      tex: String.raw`\binom{n}{k} = \frac{n!}{k!\,(n-k)!}, \qquad \binom{12}{6} = 924`,
      symbols: [{ tex: String.raw`\binom{n}{k}`, key: "galton_paths" }, GALTON_ROWS, GALTON_BIN],
    },
    tilted_mean: {
      tex: String.raw`\mu = \sum_{k=0}^{n} k\,P(k) = n\,p`,
      symbols: [GALTON_MEAN, GALTON_BIN, GALTON_SHARE, GALTON_ROWS, GALTON_P],
    },
    tilted_spread: {
      tex: String.raw`\sigma^2 = \sum_{k=0}^{n} (k-\mu)^2\,P(k) = n\,p\,(1-p)`,
      symbols: [
        { tex: String.raw`\sigma^2`, key: "galton_variance" },
        GALTON_MEAN,
        GALTON_BIN,
        GALTON_SHARE,
        GALTON_ROWS,
        GALTON_P,
      ],
    },
    seeded_run: {
      tex: String.raw`\bar k = \frac{1}{N}\sum_{i=1}^{N} k_i \approx n\,p, \qquad \sigma_{\bar k} = \frac{\sqrt{n\,p\,(1-p)}}{\sqrt{N}}`,
      symbols: [
        { tex: String.raw`\bar k`, key: "galton_run_mean" },
        { tex: "N", key: "galton_balls" },
        { tex: "k_i", key: "galton_ball_bin" },
        { tex: String.raw`\sigma_{\bar k}`, key: "galton_standard_error" },
        GALTON_ROWS,
        GALTON_P,
      ],
    },
    de_moivre: {
      tex: String.raw`\binom{n}{k}\,p^k q^{n-k} \simeq \frac{1}{\sqrt{2\pi\,n p q}}\,e^{-\frac{(k-np)^2}{2npq}}, \qquad \frac{1}{4^m}\binom{2m}{m} = \frac{1}{\sqrt{\pi m}}\left(1 - \frac{1}{8m} + \frac{1}{128m^2} + \dots\right)`,
      symbols: [GALTON_ROWS, GALTON_BIN, GALTON_P, { tex: "q", key: "galton_q" }, { tex: "m", key: "galton_half" }],
    },
  },
  brownian: {
    viscosity: {
      tex: String.raw`\eta = A\,e^{B/(T - C)}`,
      symbols: [
        { tex: String.raw`\eta`, key: "brownian_eta", unit: "mPa·s" },
        { tex: "A", key: "brownian_a", unit: "mPa·s" },
        { tex: "B", key: "brownian_b", unit: "K" },
        { tex: "C", key: "brownian_c", unit: "K" },
        { tex: "T", key: "brownian_temperature", unit: "K" },
      ],
    },
    stokes_einstein: {
      tex: String.raw`D = \frac{k_\mathrm{B}\,T}{6\pi\,\eta\,r}`,
      symbols: [
        { tex: "D", key: "brownian_diffusion", unit: "µm²/s" },
        { tex: String.raw`k_\mathrm{B}`, key: "brownian_boltzmann", unit: "J/K" },
        { tex: "T", key: "brownian_temperature", unit: "K" },
        { tex: String.raw`\eta`, key: "brownian_eta", unit: "Pa·s" },
        { tex: "r", key: "brownian_radius", unit: "m" },
      ],
    },
    warm: {
      tex: String.raw`\frac{D_{70}}{D_{20}} = \frac{T_{70}}{T_{20}}\cdot\frac{\eta_{20}}{\eta_{70}}`,
      symbols: [
        { tex: String.raw`D_{70}, D_{20}`, key: "brownian_diffusion_at", unit: "µm²/s" },
        { tex: String.raw`T_{70}, T_{20}`, key: "brownian_temperature_at", unit: "K" },
        { tex: String.raw`\eta_{20}, \eta_{70}`, key: "brownian_eta_at", unit: "mPa·s" },
      ],
    },
    small: {
      tex: String.raw`\frac{D(r_1)}{D(r_2)} = \frac{r_2}{r_1} = 10`,
      symbols: [
        { tex: "D", key: "brownian_diffusion", unit: "µm²/s" },
        { tex: "r_1", key: "brownian_small", unit: "µm" },
        { tex: "r_2", key: "brownian_large", unit: "µm" },
      ],
    },
    run: {
      tex: String.raw`\overline{x^2} = \frac{1}{2N}\sum_{i=1}^{N}\left(x_i^2 + y_i^2\right) \approx 2\,D\,t, \qquad \sigma_{\overline{x^2}} = \frac{2\,D\,t}{\sqrt{N}}`,
      symbols: [
        { tex: String.raw`\overline{x^2}`, key: "brownian_measured", unit: "µm²" },
        { tex: "N", key: "brownian_droplets" },
        { tex: "x_i, y_i", key: "brownian_xy", unit: "µm" },
        { tex: "D", key: "brownian_diffusion", unit: "µm²/s" },
        { tex: "t", key: "brownian_time", unit: "s" },
        { tex: String.raw`\sigma_{\overline{x^2}}`, key: "brownian_error", unit: "µm²" },
      ],
    },
  },
  needle: {
    buffon: {
      tex: String.raw`p = \frac{2}{\pi}\cdot\frac{l}{d}, \qquad \sigma_p = \sqrt{\frac{p\,(1-p)}{N}}`,
      symbols: [NEEDLE_P, NEEDLE_L, NEEDLE_D, NEEDLE_N, { tex: String.raw`\sigma_p`, key: "needle_sigma_p" }],
    },
    long: {
      tex: String.raw`P = \frac{2}{\pi}\arccos\frac{d}{l} + \frac{2}{\pi}\cdot\frac{l}{d}\left(1 - \sqrt{1 - \left(\frac{d}{l}\right)^2}\,\right)`,
      symbols: [{ tex: "P", key: "needle_P" }, NEEDLE_L, NEEDLE_D],
    },
    noodle: {
      tex: String.raw`\mu = \frac{2\,l}{\pi\,d}, \qquad \sigma_\mu \le \frac{\sqrt{2\mu - \mu^2}}{\sqrt{N}}`,
      symbols: [
        { tex: String.raw`\mu`, key: "needle_mu" },
        NEEDLE_L,
        NEEDLE_D,
        NEEDLE_N,
        { tex: String.raw`\sigma_\mu`, key: "needle_sigma_mu" },
      ],
    },
    lazzarini: {
      tex: String.raw`\pi \approx \frac{5}{3}\cdot\frac{n}{x}, \qquad x = \frac{113\,n}{213}`,
      symbols: [
        { tex: "n", key: "needle_n" },
        { tex: "x", key: "needle_x" },
      ],
    },
    spread: {
      tex: String.raw`\operatorname{Var}\!\left(\frac{N_n}{2Ln}\right) = \frac{\pi - 2L}{2Ln\pi^2}, \qquad \sigma_\pi = \pi^2\,\sigma_{1/\pi}`,
      symbols: [
        { tex: "N_n", key: "needle_Nn" },
        { tex: "L", key: "needle_L" },
        { tex: "n", key: "needle_n" },
        { tex: String.raw`\sigma_\pi`, key: "needle_sigma_pi" },
        { tex: String.raw`\sigma_{1/\pi}`, key: "needle_sigma_inv" },
      ],
    },
    scatter: {
      tex: String.raw`\sigma^2 = n\,p\,q, \qquad \operatorname{Var}[S^2] = \frac{\sigma^4}{M}\left(\kappa - 1 + \frac{2}{M-1}\right), \qquad \kappa = 3 + \frac{1 - 6pq}{npq}`,
      symbols: [
        { tex: String.raw`\sigma^2`, key: "needle_sigma2" },
        { tex: "n", key: "needle_run" },
        NEEDLE_P,
        { tex: "q", key: "needle_q" },
        { tex: "S^2", key: "needle_S2" },
        { tex: "M", key: "needle_M" },
        { tex: String.raw`\kappa`, key: "needle_kappa" },
      ],
    },
  },
  film: {
    tear: {
      tex: String.raw`u = \coth u, \qquad \frac{h_\text{max}}{R} = \frac{2x_0}{y_0} = 2\,\operatorname{csch} u`,
      symbols: [
        { tex: "u", key: "film_u_tear" },
        { tex: String.raw`h_\text{max}`, key: "film_hmax", unit: "m" },
        { tex: "R", key: "film_R", unit: "m" },
        { tex: "x_0", key: "film_x0", unit: "m" },
        { tex: "y_0", key: "film_y0", unit: "m" },
      ],
    },
    critical_area: {
      tex: String.raw`\bar A = \frac{S}{2\pi R^2}, \qquad S = 2\pi a^2\left[\cosh^{-1}\frac{R}{a} + \tfrac12\sinh\!\left(2\cosh^{-1}\frac{R}{a}\right)\right], \qquad a = \frac{R}{\cosh u}`,
      symbols: [
        { tex: String.raw`\bar A`, key: "film_Abar" },
        { tex: "S", key: "film_S", unit: "m²" },
        { tex: "R", key: "film_R", unit: "m" },
        { tex: "a", key: "film_a", unit: "m" },
        { tex: "u", key: "film_u_tear" },
      ],
    },
    flat: {
      tex: String.raw`y_0 = a\cosh\frac{x_0}{a}, \qquad A = \pi a^2\left[\sinh\frac{2x_0}{a} + \frac{2x_0}{a}\right]`,
      symbols: [
        { tex: "y_0", key: "film_y0", unit: "m" },
        { tex: "a", key: "film_a", unit: "m" },
        { tex: "x_0", key: "film_x0", unit: "m" },
        { tex: "A", key: "film_A", unit: "m²" },
      ],
    },
    deep: {
      tex: String.raw`y_0 = a\cosh\frac{x_0}{a}, \qquad A = \pi a^2\left[\sinh\frac{2x_0}{a} + \frac{2x_0}{a}\right]`,
      symbols: [
        { tex: "y_0", key: "film_y0", unit: "m" },
        { tex: "a", key: "film_a", unit: "m" },
        { tex: "x_0", key: "film_x0", unit: "m" },
        { tex: "A", key: "film_A", unit: "m²" },
      ],
    },
    equal: {
      tex: String.raw`u\sqrt{u^2 - 1} + \cosh^{-1}u - u^2 = 0, \qquad \frac{h_0}{R} = \frac{2x_0}{y_0} = \frac{2\cosh^{-1}u}{u}`,
      symbols: [
        { tex: "u", key: "film_u_equal" },
        { tex: "h_0", key: "film_h0", unit: "m" },
        { tex: "R", key: "film_R", unit: "m" },
        { tex: "x_0", key: "film_x0", unit: "m" },
        { tex: "y_0", key: "film_y0", unit: "m" },
      ],
    },
  },
  elephant: {
    momentum_flux: {
      tex: String.raw`\dot M = \int_0^\infty 2\pi r\,\rho\,u^2\,dr = \rho\,U_0^2\,\frac{\pi D^2}{4}, \qquad u = u_c\,e^{-r^2/b^2}`,
      symbols: [
        { tex: String.raw`\dot M`, key: "m_flux", unit: "N" },
        { tex: "r", key: "r_jet", unit: "m" },
        RHO_AIR,
        { tex: "u", key: "u_jet", unit: "m/s" },
        U0_JET,
        OPENING,
        UC_JET,
        B_JET,
      ],
    },
    lift_off: {
      tex: String.raw`\tfrac12\rho\,c_d\,A\,\langle u^2\rangle = (m - \rho V)\,g, \qquad \langle u^2\rangle = u_c^2\,\frac{b^2}{2r^2}\left(1 - e^{-2r^2/b^2}\right), \qquad u_c = \frac{U_0 D}{\sqrt{2}\,b}, \qquad b = \frac{D}{\sqrt{2}} + \frac{s}{\sqrt{2}\,B}`,
      symbols: [
        RHO_AIR,
        CD,
        A_BALL,
        { tex: String.raw`\langle u^2\rangle`, key: "u2_mean", unit: "m²/s²" },
        M_BALL,
        V_BALL,
        G,
        UC_JET,
        B_JET,
        { tex: "r", key: "r", unit: "m" },
        U0_JET,
        OPENING,
        { tex: "s", key: "s_jet", unit: "m" },
        { tex: "B", key: "B_decay" },
      ],
    },
    float_balance: {
      tex: String.raw`\tfrac12\rho\,u^2\,c_d\,A = (m - \rho V)\,g \;\Rightarrow\; u = \sqrt{\frac{2\,(m - \rho V)\,g}{\rho\,c_d\,A}}`,
      symbols: [RHO_AIR, { tex: "u", key: "u_ball", unit: "m/s" }, CD, A_BALL, M_BALL, V_BALL, G],
    },
  },
  gyroscope: {
    steady_turn: {
      tex: String.raw`T = \frac{2\pi}{\Omega}, \qquad \Omega = \frac{m\,g\,d}{L_3}, \qquad L_3 = I_3\,\omega_3, \qquad I_3 = m\,r^2`,
      symbols: [
        { tex: "T", key: "round_time", unit: "s" },
        { tex: String.raw`\Omega`, key: "precession", unit: "1/s" },
        MASS,
        G,
        AXLE_GYROSCOPE,
        L3,
        { tex: "I_3", key: "i3_hoop", unit: "kg·m²" },
        SPIN_GYROSCOPE,
        HOOP_R,
      ],
    },
    dip: {
      tex: String.raw`\cos\alpha - \cos\beta = \frac{2\,m g d\,I_1}{L_3^2}\,\sin^2\beta, \qquad \alpha = 90^\circ, \qquad I_1 = \tfrac12\,m r^2 + m d^2`,
      symbols: [
        ALPHA_GYROSCOPE,
        { tex: String.raw`\beta`, key: "tilt_lowest", unit: "°" },
        MASS,
        G,
        AXLE_GYROSCOPE,
        I1,
        L3,
        HOOP_R,
      ],
    },
    nods: {
      tex: String.raw`\dot\theta^2 = B\,(\cos\alpha - \cos\theta) - \left[\frac{L_3\,(\cos\alpha - \cos\theta)}{I_1 \sin\theta}\right]^2 \approx B\,x - \left(\frac{L_3}{I_1}\right)^2 x^2, \qquad f = \frac{L_3}{2\pi\,I_1}`,
      symbols: [
        { tex: String.raw`\theta`, key: "axle_tilt", unit: "rad" },
        { tex: "B", key: "top_b", unit: "1/s²" },
        ALPHA_GYROSCOPE,
        L3,
        I1,
        { tex: "x", key: "below_level", unit: "rad" },
        { tex: "f", key: "f", unit: "1/s" },
      ],
    },
    suitcase: {
      tex: String.raw`\vec\tau = \vec\Omega \times \vec L, \qquad \tau = \Omega\,L_3, \qquad L_3 = m\,r^2\,\omega_3`,
      symbols: [
        { tex: String.raw`\tau`, key: "torque", unit: "N·m" },
        { tex: String.raw`\Omega`, key: "suitcase_turn", unit: "1/s" },
        L3,
        MASS,
        HOOP_R,
        SPIN_GYROSCOPE,
      ],
    },
  },
  spring: {
    fast_mode: {
      tex: String.raw`T_1 = \frac{2\pi}{\omega_1}, \qquad \omega_{1,2}^2 = \tfrac12\Bigl\{\omega_\theta^2 + \omega_z^2 \pm \bigl[(\omega_\theta^2 - \omega_z^2)^2 + \varepsilon^2/mI\bigr]^{1/2}\Bigr\}, \qquad z_0 = \frac{2I}{\varepsilon}\,(\omega_1^2 - \omega_\theta^2)\,\theta_0`,
      symbols: [
        { tex: "T_1", key: "spring_T1", unit: "s" },
        { tex: String.raw`\omega_1, \omega_2`, key: "spring_omega12", unit: "1/s" },
        { tex: String.raw`\omega_z^2 = k/m`, key: "spring_omega_z", unit: "1/s²" },
        { tex: String.raw`\omega_\theta^2 = \delta/I`, key: "spring_omega_theta", unit: "1/s²" },
        { tex: String.raw`\varepsilon`, key: "spring_epsilon", unit: "N" },
        MASS,
        INERTIA,
        { tex: "z_0", key: "spring_z0", unit: "m" },
        { tex: String.raw`\theta_0`, key: "spring_theta0", unit: "rad" },
      ],
    },
    slow_mode: {
      tex: String.raw`T_2 = \frac{2\pi}{\omega_2}, \qquad z_0 = \frac{2I}{\varepsilon}\,(\omega_2^2 - \omega_\theta^2)\,\theta_0`,
      symbols: [
        { tex: "T_2", key: "spring_T2", unit: "s" },
        { tex: String.raw`\omega_2`, key: "spring_omega2", unit: "1/s" },
        { tex: String.raw`\omega_\theta^2 = \delta/I`, key: "spring_omega_theta", unit: "1/s²" },
        { tex: String.raw`\varepsilon`, key: "spring_epsilon", unit: "N" },
        INERTIA,
        { tex: "z_0", key: "spring_z0", unit: "m" },
        { tex: String.raw`\theta_0`, key: "spring_theta0", unit: "rad" },
      ],
    },
    beat: {
      tex: String.raw`T_{\text{beat}} = \frac{2\pi}{\omega_B}, \qquad \omega_B = \omega_1 - \omega_2`,
      symbols: [
        { tex: String.raw`T_{\text{beat}}`, key: "spring_T_beat", unit: "s" },
        { tex: String.raw`\omega_B`, key: "spring_omega_B", unit: "1/s" },
        { tex: String.raw`\omega_1, \omega_2`, key: "spring_omega12", unit: "1/s" },
      ],
    },
    measured: {
      tex: String.raw`T_{\text{beat}} = \frac{2\pi}{\omega_B}, \qquad \omega_B = 0.232\ \text{rad/s}`,
      symbols: [
        { tex: String.raw`T_{\text{beat}}`, key: "spring_T_beat", unit: "s" },
        { tex: String.raw`\omega_B`, key: "spring_omega_B_measured", unit: "1/s" },
      ],
    },
    energy: {
      tex: String.raw`E = \tfrac12\,m\dot z^2 + \tfrac12\,I\dot\theta^2 + \tfrac12\,k z^2 + \tfrac12\,\delta\theta^2 + \tfrac12\,\varepsilon z\theta = \tfrac12\,k z_0^2`,
      symbols: [
        { tex: "E", key: "spring_E", unit: "J" },
        MASS,
        INERTIA,
        { tex: "z", key: "spring_z", unit: "m" },
        { tex: String.raw`\theta`, key: "spring_theta", unit: "rad" },
        { tex: "k", key: "spring_k", unit: "N/m" },
        { tex: String.raw`\delta`, key: "spring_delta", unit: "N·m" },
        { tex: String.raw`\varepsilon`, key: "spring_epsilon", unit: "N" },
        { tex: "z_0", key: "spring_pull", unit: "m" },
      ],
    },
  },
  kaleidoscope: {
    right: {
      tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{90^\circ} - 1`,
      symbols: [
        { tex: "N", key: "kaleidoscope_N" },
        { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
      ],
    },
    sixty: {
      tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{60^\circ} - 1`,
      symbols: [
        { tex: "N", key: "kaleidoscope_N" },
        { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
      ],
    },
    eighth: {
      tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{45^\circ} - 1`,
      symbols: [
        { tex: "N", key: "kaleidoscope_N" },
        { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
      ],
    },
    twelfth: {
      tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{30^\circ} - 1`,
      symbols: [
        { tex: "N", key: "kaleidoscope_N" },
        { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
      ],
    },
    odd: {
      tex: String.raw`N = \frac{360^\circ}{\alpha} = \frac{360^\circ}{72^\circ}`,
      symbols: [
        { tex: "N", key: "kaleidoscope_N" },
        { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
      ],
    },
    turned: {
      tex: String.raw`\varphi = \theta + 2\alpha`,
      symbols: [
        { tex: String.raw`\varphi`, key: "kaleidoscope_phi", unit: "°" },
        { tex: String.raw`\theta`, key: "kaleidoscope_theta", unit: "°" },
        { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
      ],
    },
  },
  caustic: {
    nephroid: {
      tex: String.raw`P = \bigl(3\cos\varphi + \cos 3\varphi,\ 3\sin\varphi + \sin 3\varphi\bigr), \qquad \frac{|P|}{4}`,
      symbols: [
        { tex: "P", key: "caustic_point" },
        { tex: String.raw`\varphi`, key: "caustic_phi", unit: "°" },
      ],
    },
    cusp: {
      tex: String.raw`f = \frac{R}{2}, \qquad m = R - f`,
      symbols: [
        { tex: "f", key: "caustic_f", unit: "m" },
        { tex: "R", key: "caustic_R", unit: "m" },
        { tex: "m", key: "caustic_meet", unit: "m" },
      ],
    },
    length: {
      tex: String.raw`L = 24a, \qquad a = \frac{R}{4}, \qquad \tfrac12\,L = 12a = 3R`,
      symbols: [
        { tex: "L", key: "caustic_L", unit: "m" },
        { tex: "a", key: "caustic_a", unit: "m" },
        { tex: "R", key: "caustic_R", unit: "m" },
      ],
    },
    cardioid: {
      tex: String.raw`r = 2\,(1 + \cos\varphi), \qquad r(\pi) = 0`,
      symbols: [
        { tex: "r", key: "caustic_r" },
        { tex: String.raw`\varphi`, key: "caustic_phi", unit: "°" },
      ],
    },
    twice: {
      tex: String.raw`\frac{1}{d_o} + \frac{1}{d_i} = \frac{1}{f}, \qquad f = \frac{R}{2}, \qquad d_o = 2R - f`,
      symbols: [
        { tex: "d_o", key: "caustic_do", unit: "m" },
        { tex: "d_i", key: "caustic_di", unit: "m" },
        { tex: "f", key: "caustic_f", unit: "m" },
        { tex: "R", key: "caustic_R", unit: "m" },
      ],
    },
  },
  mirage: {
    parallel: {
      tex: String.raw`y = a\,x^2, \qquad F = \left(0,\ \tfrac{1}{4a}\right) \;\Rightarrow\; \alpha = 0`,
      symbols: [
        { tex: "x, y", key: "mirage_xy", unit: "m" },
        { tex: "a", key: "mirage_a", unit: "1/m" },
        { tex: "F", key: "mirage_focus" },
        { tex: String.raw`\alpha`, key: "mirage_tilt", unit: "°" },
      ],
    },
    focus: {
      tex: String.raw`f = \frac{c^2}{16\,d}`,
      symbols: [
        { tex: "f", key: "mirage_f", unit: "m" },
        { tex: "c", key: "mirage_c", unit: "m" },
        { tex: "d", key: "mirage_depth", unit: "m" },
      ],
    },
    turned: {
      tex: String.raw`\begin{pmatrix} A & B \\ C & D \end{pmatrix} = S\,M\,S\,M\,S, \quad S = \begin{pmatrix} 1 & f \\ 0 & 1 \end{pmatrix}, \quad M = \begin{pmatrix} 1 & 0 \\ -\frac{2}{R} & 1 \end{pmatrix}, \quad R = 2f, \quad x' = A\,x`,
      symbols: [
        { tex: "A, B, C, D", key: "mirage_abcd" },
        { tex: "S", key: "mirage_drift" },
        { tex: "M", key: "mirage_mirror" },
        { tex: "R", key: "mirage_radius", unit: "m" },
        { tex: "f", key: "mirage_f", unit: "m" },
        { tex: "x", key: "mirage_x", unit: "m" },
        { tex: "x'", key: "mirage_x_image", unit: "m" },
      ],
    },
    lifted: {
      tex: String.raw`\frac{1}{d_o} + \frac{1}{d_i} = \frac{1}{f}, \qquad d_{o,1} = f + \ell, \qquad d_{o,2} = f + \ell - d_{i,1}, \qquad y' = d_{i,2}`,
      symbols: [
        { tex: "d_o", key: "mirage_do", unit: "m" },
        { tex: "d_i", key: "mirage_di", unit: "m" },
        { tex: "f", key: "mirage_f", unit: "m" },
        { tex: String.raw`\ell`, key: "mirage_lift", unit: "m" },
        { tex: "y'", key: "mirage_y_image", unit: "m" },
      ],
    },
  },
  whisper: {
    parallel: {
      tex: String.raw`y^2 = 4 f x, \qquad F = (f,\ 0) \;\Rightarrow\; \alpha = 0`,
      symbols: [
        { tex: "x, y", key: "whisper_xy", unit: "m" },
        { tex: "f", key: "whisper_f", unit: "m" },
        { tex: "F", key: "whisper_focus" },
        { tex: String.raw`\alpha`, key: "whisper_tilt", unit: "°" },
      ],
    },
    focus: {
      tex: String.raw`4FD = R^2 \;\Rightarrow\; F = \frac{R^2}{4D}`,
      symbols: [
        { tex: "F", key: "whisper_F", unit: "m" },
        { tex: "D", key: "whisper_depth", unit: "m" },
        { tex: "R", key: "whisper_R", unit: "m" },
      ],
    },
    gain: {
      tex: String.raw`G = \left(\frac{\pi d}{\lambda}\right)^2 e_A, \qquad \lambda = \frac{c}{\nu}, \qquad 10\,\log_{10} G`,
      symbols: [
        { tex: "G", key: "whisper_G" },
        { tex: "d", key: "whisper_d", unit: "m" },
        { tex: String.raw`\lambda`, key: "whisper_lambda", unit: "m" },
        { tex: "e_A", key: "whisper_eA" },
        { tex: "c", key: "whisper_c", unit: "m/s" },
        { tex: String.raw`\nu`, key: "whisper_nu", unit: "Hz" },
      ],
    },
    level: {
      tex: String.raw`\frac{P_r}{P_t} = G_t G_r \left(\frac{\lambda}{4\pi d}\right)^2, \qquad \Delta L = 10\,\log_{10}\frac{G\,G\,(\lambda/4\pi d)^2}{1\cdot 1\,(\lambda/4\pi d)^2} = 10\,\log_{10}(G\,G)`,
      symbols: [
        { tex: String.raw`P_r/P_t`, key: "whisper_share" },
        { tex: "G_t, G_r", key: "whisper_Gtr" },
        { tex: "G", key: "whisper_G" },
        { tex: String.raw`\lambda`, key: "whisper_lambda", unit: "m" },
        { tex: "d", key: "whisper_dist", unit: "m" },
        { tex: String.raw`\Delta L`, key: "whisper_dL", unit: "dB" },
      ],
    },
    open_air: {
      tex: String.raw`\Delta L = 10\,\log_{10}\frac{I(d)}{I(2d)} + a\,d = 10\,\log_{10} 4 + a\,d, \qquad a = 8.686\,f^2\left[1.84\cdot 10^{-11}\left(\frac{p_a}{p_r}\right)^{-1}\left(\frac{T}{T_0}\right)^{\frac12} + \left(\frac{T}{T_0}\right)^{-\frac52}\left(\frac{0.01275\,e^{-2239.1/T}}{f_{rO} + f^2/f_{rO}} + \frac{0.1068\,e^{-3352/T}}{f_{rN} + f^2/f_{rN}}\right)\right]`,
      symbols: [
        { tex: String.raw`\Delta L`, key: "whisper_dL", unit: "dB" },
        { tex: "I", key: "whisper_I", unit: "W/m²" },
        { tex: "d", key: "whisper_dist", unit: "m" },
        { tex: "a", key: "whisper_alpha", unit: "dB/m" },
        { tex: "f", key: "whisper_nu", unit: "Hz" },
        { tex: "p_a, p_r", key: "whisper_pressure", unit: "kPa" },
        { tex: "T, T_0", key: "whisper_temperature", unit: "K" },
        { tex: "f_{rO}, f_{rN}", key: "whisper_relax", unit: "Hz" },
      ],
    },
    practice: {
      tex: String.raw`G_{\text{real}} = 10\,\log_{10}\left[e_P\left(\frac{\pi D}{\lambda}\right)^2\eta_O\right] \approx 15\ \text{dB}, \qquad D = 1\ \text{m}, \quad \nu = 1\ \text{kHz}`,
      symbols: [
        { tex: String.raw`G_{\text{real}}`, key: "whisper_Greal", unit: "dB" },
        { tex: "e_P", key: "whisper_eP" },
        { tex: "D", key: "whisper_d", unit: "m" },
        { tex: String.raw`\lambda`, key: "whisper_lambda", unit: "m" },
        { tex: String.raw`\eta_O`, key: "whisper_etaO" },
        { tex: String.raw`\nu`, key: "whisper_nu", unit: "Hz" },
      ],
    },
  },
  metronomes: {
    lone: {
      tex: String.raw`\theta_{\max} = 2\,\theta_0`,
      symbols: [
        { tex: String.raw`\theta_{\max}`, key: "metronomes_amplitude", unit: "°" },
        { tex: String.raw`\theta_0`, key: "metronomes_theta0", unit: "rad" },
      ],
    },
    drift: {
      tex: String.raw`T = \frac{2\pi}{\omega\,\Delta\,\bigl(1 - \tfrac32\,\gamma\bigr)}, \qquad \gamma = \frac{\theta_0^2}{6}`,
      symbols: [
        { tex: "T", key: "metronomes_T_drift", unit: "s" },
        { tex: String.raw`\omega`, key: "metronomes_omega", unit: "1/s" },
        { tex: String.raw`\Delta`, key: "metronomes_delta" },
        { tex: String.raw`\gamma`, key: "metronomes_gamma" },
        { tex: String.raw`\theta_0`, key: "metronomes_theta0", unit: "rad" },
      ],
    },
    lag: {
      tex: String.raw`\psi^* = \arcsin\frac{\mu\,\Delta}{\beta\,(3\gamma + \beta)}, \qquad \beta = \frac{x_0\,\omega^2}{g}`,
      symbols: [
        { tex: String.raw`\psi^*`, key: "metronomes_psi", unit: "°" },
        { tex: String.raw`\mu`, key: "metronomes_mu" },
        { tex: String.raw`\Delta`, key: "metronomes_delta" },
        { tex: String.raw`\beta`, key: "metronomes_beta" },
        { tex: String.raw`\gamma`, key: "metronomes_gamma" },
        { tex: "x_0", key: "metronomes_x0", unit: "m" },
        { tex: String.raw`\omega`, key: "metronomes_omega", unit: "1/s" },
        G,
      ],
    },
    inphase: {
      tex: String.raw`\psi \to 0`,
      symbols: [{ tex: String.raw`\psi`, key: "metronomes_psi", unit: "°" }],
    },
    five: {
      tex: String.raw`R\,e^{i\psi} = \frac{1}{N}\sum_{j=1}^{N} e^{i\varphi_j} \;\to\; 1`,
      symbols: [
        { tex: "R", key: "metronomes_R" },
        { tex: String.raw`\varphi_j`, key: "metronomes_phi", unit: "rad" },
        { tex: "N", key: "metronomes_N" },
      ],
    },
  },
  dance: {
    charge: {
      tex: String.raw`q = \frac{2}{3}\,\pi^3 r^2 \sigma_0 = \frac{\pi^2}{6}\,4\pi r^2\,\sigma_0, \qquad \sigma_0 = \frac{Q}{A}`,
      symbols: [
        { tex: "q", key: "dance_q", unit: "C" },
        { tex: "r", key: "dance_r", unit: "m" },
        { tex: String.raw`\sigma_0`, key: "dance_sigma", unit: "C/m²" },
        { tex: "Q", key: "dance_Q", unit: "C" },
        { tex: "A", key: "dance_A", unit: "m²" },
      ],
    },
    lift: {
      tex: String.raw`c\,a^2 E_1^2\cdot 4\pi\varepsilon_0 = \tfrac43\,\pi\rho\,g\,a^3 \;\Longrightarrow\; E_1 = \sqrt{\frac{\rho\,g\,a}{3\,c\,\varepsilon_0}}, \qquad c = \zeta(3) + \tfrac16, \qquad Q_1 = \varepsilon_0 A\,E_1`,
      symbols: [
        { tex: "E_1", key: "dance_E1", unit: "V/m" },
        { tex: "c", key: "dance_c" },
        { tex: "a", key: "dance_r", unit: "m" },
        { tex: String.raw`\rho`, key: "dance_rho", unit: "kg/m³" },
        G,
        { tex: String.raw`\varepsilon_0`, key: "dance_eps0", unit: "F/m" },
        { tex: String.raw`\zeta(3)`, key: "dance_zeta" },
        { tex: "Q_1", key: "dance_Q1", unit: "C" },
        { tex: "A", key: "dance_A", unit: "m²" },
      ],
    },
    across: {
      tex: String.raw`s = \frac{v_\infty^2}{a}\,\ln\cosh\frac{a\,t}{v_\infty}, \qquad v_\infty = \sqrt{\frac{2\,m\,a}{\rho_L\,C_D\,\pi r^2}}, \qquad a = \frac{q\,E}{m} - g`,
      symbols: [
        { tex: "s", key: "dance_s", unit: "m" },
        { tex: "t", key: "dance_t", unit: "s" },
        { tex: String.raw`v_\infty`, key: "dance_vinf", unit: "m/s" },
        { tex: "a", key: "dance_accel", unit: "m/s²" },
        { tex: "m", key: "dance_m", unit: "kg" },
        { tex: String.raw`\rho_L`, key: "dance_rho_air", unit: "kg/m³" },
        { tex: "C_D", key: "dance_cd" },
        { tex: "q", key: "dance_q", unit: "C" },
        { tex: "E", key: "dance_E", unit: "V/m" },
        G,
      ],
    },
    current: {
      tex: String.raw`I = \frac{2q}{t_+ + t_-}, \quad t_\pm = \frac{v_{0\pm}}{a_\pm}\left(-1 + \sqrt{1 + \frac{2\,s\,a_\pm}{v_{0\pm}^2}}\right), \quad \tfrac12\,m\,v_{0+}^2 = \frac{\eta^2\left[(1 + \eta^2)\,q E s + (1 - \eta^2)\,m g s\right]}{1 - \eta^4}, \quad v_{0-} = \eta\,(v_{0+} + a_+ t_+), \quad a_\pm = \frac{q E}{m} \mp g`,
      symbols: [
        { tex: "I", key: "dance_I", unit: "A" },
        { tex: "q", key: "dance_q", unit: "C" },
        { tex: String.raw`t_\pm`, key: "dance_tpm", unit: "s" },
        { tex: String.raw`v_{0\pm}`, key: "dance_v0", unit: "m/s" },
        { tex: String.raw`a_\pm`, key: "dance_apm", unit: "m/s²" },
        { tex: "s", key: "dance_s", unit: "m" },
        { tex: String.raw`\eta`, key: "dance_eta" },
        { tex: "m", key: "dance_m", unit: "kg" },
        { tex: "E", key: "dance_E", unit: "V/m" },
        G,
      ],
    },
    stop: {
      tex: String.raw`q\,E_c\,s = \frac{1 - \eta^2}{1 + \eta^2}\,m\,g\,s, \qquad q = \frac23\,\pi^3 \varepsilon_0\,E_c\,r^2, \qquad Q_c = \varepsilon_0 A\,E_c`,
      symbols: [
        { tex: "E_c", key: "dance_Ec", unit: "V/m" },
        { tex: "q", key: "dance_q", unit: "C" },
        { tex: "s", key: "dance_s", unit: "m" },
        { tex: String.raw`\eta`, key: "dance_eta" },
        { tex: "m", key: "dance_m", unit: "kg" },
        G,
        { tex: "r", key: "dance_r", unit: "m" },
        { tex: String.raw`\varepsilon_0`, key: "dance_eps0", unit: "F/m" },
        { tex: "Q_c", key: "dance_Qc", unit: "C" },
        { tex: "A", key: "dance_A", unit: "m²" },
      ],
    },
  },
  kelvin: {
    growth: {
      tex: String.raw`U(t) = U_0\,e^{bt}, \qquad b = \frac{m\,n\,C_\mathrm{ind}}{C_L}, \quad m = \frac{R_g}{R_L + R_g} = 1`,
      symbols: [
        { tex: "U", key: "kelvin_between", unit: "V" },
        { tex: "U_0", key: "kelvin_start", unit: "V" },
        { tex: "b", key: "kelvin_b", unit: "1/s" },
        { tex: "n", key: "kelvin_n", unit: "1/s" },
        { tex: String.raw`C_\mathrm{ind}`, key: "kelvin_cind", unit: "F" },
        { tex: "C_L", key: "kelvin_cl", unit: "F" },
        { tex: "R_L, R_g", key: "kelvin_resistors", unit: "Ω" },
        { tex: "t", key: "kelvin_t", unit: "s" },
      ],
    },
    fades: {
      tex: String.raw`U_1 + U_2 = 2\,c_1\,e^{-bt}, \qquad c_1 = \tfrac{1}{2}\,(x_{0,1} + x_{0,2})`,
      symbols: [
        { tex: "U_1, U_2", key: "kelvin_cans", unit: "V" },
        { tex: "x_{0,1}, x_{0,2}", key: "kelvin_x0", unit: "V" },
        { tex: "b", key: "kelvin_b", unit: "1/s" },
        { tex: "t", key: "kelvin_t", unit: "s" },
      ],
    },
    breakdown: {
      tex: String.raw`V_b = E_b\,d, \qquad E_b \approx 3\ \mathrm{MV/m} = 3\ \mathrm{kV/mm}`,
      symbols: [
        { tex: "V_b", key: "kelvin_vb", unit: "V" },
        { tex: "E_b", key: "kelvin_eb", unit: "V/m" },
        { tex: "d", key: "kelvin_gap", unit: "m" },
      ],
    },
    interval: {
      tex: String.raw`V_r\,e^{bT} = V_b \quad\Longrightarrow\quad T = \frac{1}{b}\,\ln\frac{V_b}{V_r}`,
      symbols: [
        { tex: "T", key: "kelvin_interval", unit: "s" },
        { tex: "V_r", key: "kelvin_vr", unit: "V" },
        { tex: "V_b", key: "kelvin_vb", unit: "V" },
        { tex: "b", key: "kelvin_b", unit: "1/s" },
      ],
    },
    energy: {
      tex: String.raw`\frac{C}{2}\left(U_1^2 + U_2^2\right) - \frac{C}{2}\left(x_{0,1}^2 + x_{0,2}^2\right) = \int_0^t n\,\left(q_1 U_1 + q_2 U_2\right) dt'`,
      symbols: [
        { tex: "C", key: "kelvin_cl", unit: "F" },
        { tex: "U_1, U_2", key: "kelvin_cans", unit: "V" },
        { tex: "x_{0,1}, x_{0,2}", key: "kelvin_x0", unit: "V" },
        { tex: "q_1, q_2", key: "kelvin_q", unit: "C" },
        { tex: "n", key: "kelvin_n", unit: "1/s" },
        { tex: "t", key: "kelvin_t", unit: "s" },
      ],
    },
  },
  unstir: {
    profile: {
      tex: String.raw`v_\theta = A\,r + \frac{B}{r}, \qquad A = \Omega_1\,\frac{\mu - \eta^2}{1 - \eta^2}, \qquad B = \Omega_1 R_1^2\,\frac{1 - \mu}{1 - \eta^2}, \qquad \mu = \frac{\Omega_2}{\Omega_1}, \qquad \eta = \frac{R_1}{R_2}`,
      symbols: [
        { tex: String.raw`v_\theta`, key: "unstir_speed", unit: "m/s" },
        { tex: "r", key: "unstir_radius", unit: "m" },
        { tex: String.raw`\Omega_1, \Omega_2`, key: "unstir_rates", unit: "1/s" },
        { tex: "R_1, R_2", key: "unstir_walls", unit: "m" },
        { tex: String.raw`\mu`, key: "unstir_mu" },
        { tex: String.raw`\eta`, key: "unstir_eta" },
      ],
    },
    reversal: {
      tex: String.raw`\Delta\varphi(r) = s(r)\,\Delta\alpha, \qquad \sum \Delta\alpha = 0 \;\Rightarrow\; \sum \Delta\varphi(r) = 0`,
      symbols: [
        { tex: String.raw`\Delta\varphi(r)`, key: "unstir_ring_turn", unit: "rad" },
        { tex: "s(r)", key: "unstir_share" },
        { tex: String.raw`\Delta\alpha`, key: "unstir_cylinder_turn", unit: "rad" },
      ],
    },
    reynolds: {
      tex: String.raw`\mathrm{Re} = \frac{\rho\,u\,L}{\mu}, \qquad u = \Omega_1 R_1, \qquad L = R_2 - R_1`,
      symbols: [
        { tex: String.raw`\mathrm{Re}`, key: "unstir_reynolds" },
        { tex: String.raw`\rho`, key: "unstir_density", unit: "kg/m³" },
        { tex: "u", key: "unstir_wall_speed", unit: "m/s" },
        { tex: "L", key: "unstir_gap", unit: "m" },
        { tex: String.raw`\mu`, key: "unstir_viscosity", unit: "Pa·s" },
      ],
    },
    taylor: {
      tex: String.raw`\mathrm{Ta} = -\frac{2A\,\Omega_1 R_2^4}{\nu^2}\,(1 - \eta)^4\,(1 + \mu), \qquad \mathrm{Ta}_c = 1708`,
      symbols: [
        { tex: String.raw`\mathrm{Ta}`, key: "unstir_taylor" },
        { tex: "A", key: "unstir_a", unit: "1/s" },
        { tex: String.raw`\Omega_1`, key: "unstir_inner_rate", unit: "1/s" },
        { tex: "R_2", key: "unstir_outer", unit: "m" },
        { tex: String.raw`\nu`, key: "unstir_kinematic", unit: "m²/s" },
        { tex: String.raw`\eta`, key: "unstir_eta" },
        { tex: String.raw`\mu`, key: "unstir_mu" },
      ],
    },
    wander: {
      tex: String.raw`\left\langle (x(t) - x_0)^2 \right\rangle = 2\,D\,t, \qquad D = \frac{k_\mathrm{B}\,T}{6\pi\,\eta\,r}`,
      symbols: [
        { tex: "x(t) - x_0", key: "unstir_displacement", unit: "m" },
        { tex: "D", key: "unstir_diffusivity", unit: "m²/s" },
        { tex: "t", key: "unstir_time", unit: "s" },
        { tex: String.raw`k_\mathrm{B}`, key: "unstir_boltzmann", unit: "J/K" },
        { tex: "T", key: "unstir_temperature", unit: "K" },
        { tex: String.raw`\eta`, key: "unstir_dynamic", unit: "Pa·s" },
        { tex: "r", key: "unstir_stokes_radius", unit: "m" },
      ],
    },
  },
  convection: {
    onset: {
      tex: String.raw`\left(D^2 - a^2\right)^3 W = -a^2 R_a W, \quad W = DW = \left(D^2 - a^2\right)^2 W = 0 \ \text{at}\ z = \pm\tfrac12 \;\Rightarrow\; a_c = 3.117,\ R_c = 1707.762`,
      symbols: [
        { tex: "W", key: "convection_W" },
        { tex: "D = d/dz", key: "convection_D" },
        { tex: "a", key: "convection_a" },
        { tex: "R_a", key: "convection_Ra" },
        { tex: "z", key: "convection_z" },
        { tex: "a_c, R_c", key: "convection_Rc" },
      ],
    },
    width: {
      tex: String.raw`\lambda_c = \frac{2\pi}{q_c} = 2.016, \quad q_c = 3.117, \qquad \Lambda = \lambda_c\,d`,
      symbols: [
        { tex: String.raw`\lambda_c`, key: "convection_lambda" },
        { tex: "q_c", key: "convection_qc" },
        { tex: "d", key: "convection_d", unit: "mm" },
        { tex: String.raw`\Lambda`, key: "convection_pair", unit: "mm" },
      ],
    },
    open: {
      tex: String.raw`R_c = \frac{17610.39}{2^4} \approx 1100.65, \qquad a_c = \frac{5.365}{2} \approx 2.682`,
      symbols: [
        { tex: "a_c, R_c", key: "convection_Rc" },
        { tex: "a", key: "convection_a" },
      ],
    },
    settle: {
      tex: String.raw`\tau_0^{-1} = \frac{19.65\,\mathrm{Pr}}{\mathrm{Pr} + 0.5117}\,\frac{\kappa}{d^2}, \qquad \kappa = \frac{k}{\rho\,c_p}, \qquad \mathrm{Pr} = \frac{\nu}{\kappa}`,
      symbols: [
        { tex: String.raw`\tau_0`, key: "convection_tau0", unit: "s" },
        { tex: String.raw`\mathrm{Pr}`, key: "convection_Pr" },
        { tex: String.raw`\kappa`, key: "convection_kappa", unit: "m²/s" },
        { tex: "d", key: "convection_d", unit: "m" },
        { tex: "k", key: "convection_k", unit: "W/(m·K)" },
        { tex: String.raw`\rho`, key: "convection_rho", unit: "kg/m³" },
        { tex: "c_p", key: "convection_cp", unit: "J/(kg·K)" },
        { tex: String.raw`\nu`, key: "convection_nu", unit: "m²/s" },
      ],
    },
    curve: {
      tex: String.raw`\tau_0\,\partial_t A = \varepsilon A + \xi_0^2\,\partial_x^2 A - g|A|^2 A \;\Rightarrow\; \frac{\mathrm{Ra}(k)}{\mathrm{Ra}_c} - 1 = \xi_0^2\,(k - k_c)^2, \qquad \xi_0^2 = 0.148`,
      symbols: [
        { tex: String.raw`\tau_0`, key: "convection_tau0", unit: "s" },
        { tex: "A", key: "convection_A" },
        { tex: String.raw`\varepsilon`, key: "convection_eps" },
        { tex: String.raw`\xi_0^2`, key: "convection_xi" },
        { tex: "g", key: "convection_g" },
        { tex: "x", key: "convection_x" },
        { tex: "k, k_c", key: "convection_kk" },
        { tex: String.raw`\mathrm{Ra}, \mathrm{Ra}_c`, key: "convection_Ra" },
      ],
    },
    root: {
      tex: String.raw`|A|_{\max} = \left(\frac{2\sigma_r}{l_r}\right)^{1/2} \propto \sqrt{\varepsilon}, \qquad \frac{A(\varepsilon = 0.4)}{A(\varepsilon = 0.1)} = \sqrt{\frac{0.4}{0.1}} = 2`,
      symbols: [
        { tex: "A", key: "convection_A" },
        { tex: String.raw`\sigma_r`, key: "convection_sigma", unit: "1/s" },
        { tex: "l_r", key: "convection_l", unit: "1/s" },
        { tex: String.raw`\varepsilon`, key: "convection_eps" },
      ],
    },
  },
  slinky: {
    collapse: {
      tex: String.raw`t_c = \sqrt{\frac{m\,\xi_1^3}{3k}}, \qquad m\,g\,(1 - \xi_1) = f_1`,
      symbols: [
        { tex: "t_c", key: "slinky_tc", unit: "s" },
        { tex: "m", key: "slinky_m", unit: "kg" },
        { tex: String.raw`\xi_1`, key: "slinky_xi1" },
        { tex: "k", key: "slinky_k", unit: "N/m" },
        G,
        { tex: "f_1", key: "slinky_f1", unit: "N" },
      ],
    },
    measured: {
      tex: String.raw`t_c = 0.27\ \mathrm{s}`,
      symbols: [{ tex: "t_c", key: "slinky_tc", unit: "s" }],
    },
    still: {
      tex: String.raw`x_B(0.9\,t_c) = x_B(0), \qquad t_c = \sqrt{\frac{m\,\xi_1^3}{3k}}`,
      symbols: [
        { tex: "x_B", key: "slinky_xB", unit: "m" },
        { tex: "t_c", key: "slinky_tc", unit: "s" },
        { tex: "m", key: "slinky_m", unit: "kg" },
        { tex: String.raw`\xi_1`, key: "slinky_xi1" },
        { tex: "k", key: "slinky_k", unit: "N/m" },
      ],
    },
    centre: {
      tex: String.raw`x_\mathrm{com}(t) = X_\mathrm{com} + \tfrac12\,g\,t^2`,
      symbols: [
        { tex: String.raw`x_\mathrm{com}`, key: "slinky_xcom", unit: "m" },
        { tex: String.raw`X_\mathrm{com}`, key: "slinky_Xcom", unit: "m" },
        G,
        { tex: "t", key: "slinky_t", unit: "s" },
      ],
    },
    hanging: {
      tex: String.raw`X_B = \ell_1 + \frac{m\,g}{2k}\,\xi_1^2, \qquad m\,g\,(1 - \xi_1) = f_1`,
      symbols: [
        { tex: "X_B", key: "slinky_XB", unit: "m" },
        { tex: String.raw`\ell_1`, key: "slinky_l1", unit: "m" },
        { tex: "m", key: "slinky_m", unit: "kg" },
        G,
        { tex: "k", key: "slinky_k", unit: "N/m" },
        { tex: String.raw`\xi_1`, key: "slinky_xi1" },
        { tex: "f_1", key: "slinky_f1", unit: "N" },
      ],
    },
  },
  lasso: {
    pull: {
      tex: String.raw`T = \lambda\,v^2`,
      symbols: [
        { tex: "T", key: "lasso_T", unit: "N" },
        { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
        { tex: "v", key: "lasso_v", unit: "m/s" },
      ],
    },
    running: {
      tex: String.raw`w = v + \sqrt{T/\lambda}, \qquad T = \lambda\,v^2 \;\Rightarrow\; w = 2v`,
      symbols: [
        { tex: "w", key: "lasso_w", unit: "m/s" },
        { tex: "v", key: "lasso_v", unit: "m/s" },
        { tex: "T", key: "lasso_T", unit: "N" },
        { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
      ],
    },
    standing: {
      tex: String.raw`w = v - \sqrt{T/\lambda}, \qquad T = \lambda\,v^2 \;\Rightarrow\; w = 0`,
      symbols: [
        { tex: "w", key: "lasso_w", unit: "m/s" },
        { tex: "v", key: "lasso_v", unit: "m/s" },
        { tex: "T", key: "lasso_T", unit: "N" },
        { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
      ],
    },
    shape: {
      tex: String.raw`T = \lambda\,v^2 \;\Rightarrow\; \Delta = 0`,
      symbols: [
        { tex: "T", key: "lasso_T", unit: "N" },
        { tex: String.raw`\lambda`, key: "lasso_lambda", unit: "kg/m" },
        { tex: "v", key: "lasso_v", unit: "m/s" },
        { tex: String.raw`\Delta`, key: "lasso_delta", unit: "mm" },
      ],
    },
    travel: {
      tex: String.raw`x(t) = \frac{v_{x0}}{\mu}\,\bigl(1 - e^{-\mu t}\bigr)`,
      symbols: [
        { tex: "x", key: "lasso_x", unit: "m" },
        { tex: String.raw`v_{x0}`, key: "lasso_vx0", unit: "m/s" },
        { tex: String.raw`\mu`, key: "lasso_mu", unit: "1/s" },
        { tex: "t", key: "lasso_t", unit: "s" },
      ],
    },
  },
  beam: {
    charge_to_mass: {
      tex: String.raw`e\,U = \tfrac12\,m\,v^2, \quad e\,v\,B = \frac{m\,v^2}{r} \quad\Rightarrow\quad \frac{e}{m} = \frac{2\,U}{r^2 B^2}`,
      symbols: [
        { tex: "e/m", key: "beam_em", unit: "C/kg" },
        { tex: "U", key: "beam_U", unit: "V" },
        { tex: "r", key: "beam_r", unit: "m" },
        { tex: "B", key: "beam_B", unit: "T" },
        { tex: "v", key: "beam_v", unit: "m/s" },
      ],
    },
    helmholtz: {
      tex: String.raw`B = \left(\frac45\right)^{3/2} \frac{\mu_0\, n\, I}{R}, \qquad B_1(x) = \frac{\mu_0\, n\, I\, R^2}{2\,(R^2 + x^2)^{3/2}}`,
      symbols: [
        { tex: "B", key: "beam_B", unit: "T" },
        { tex: String.raw`\mu_0`, key: "beam_mu0", unit: "T·m/A" },
        { tex: "n", key: "beam_n" },
        { tex: "I", key: "beam_I", unit: "A" },
        { tex: "R", key: "beam_R", unit: "m" },
      ],
    },
    radius: {
      tex: String.raw`r = \frac{m\,v}{e\,B}, \qquad v = \sqrt{2\,\frac{e}{m}\,U}`,
      symbols: [
        { tex: "r", key: "beam_r", unit: "m" },
        { tex: "m", key: "beam_m", unit: "kg" },
        { tex: "v", key: "beam_v", unit: "m/s" },
        { tex: "e", key: "beam_e", unit: "C" },
        { tex: "B", key: "beam_B", unit: "T" },
        { tex: "U", key: "beam_U", unit: "V" },
      ],
    },
    pitch: {
      tex: String.raw`p = v \sin\beta \cdot T, \qquad T = \frac{2\pi\, m}{e\,B}`,
      symbols: [
        { tex: "p", key: "beam_p", unit: "m" },
        { tex: "v", key: "beam_v", unit: "m/s" },
        { tex: String.raw`\beta`, key: "beam_beta", unit: "°" },
        { tex: "T", key: "beam_T", unit: "s" },
        { tex: "e/m", key: "beam_em", unit: "C/kg" },
        { tex: "B", key: "beam_B", unit: "T" },
      ],
    },
    dipole: {
      tex: String.raw`\vec B = \frac{\mu_0}{4\pi}\left(\frac{3\,\vec r\,(\vec m\cdot\vec r)}{r^5} - \frac{\vec m}{r^3}\right)`,
      symbols: [
        { tex: String.raw`\vec B`, key: "beam_B", unit: "T" },
        { tex: String.raw`\mu_0`, key: "beam_mu0", unit: "T·m/A" },
        { tex: String.raw`\vec m`, key: "beam_moment", unit: "A·m²" },
        { tex: String.raw`\vec r`, key: "beam_rvec", unit: "m" },
      ],
    },
    no_work: {
      tex: String.raw`\vec v \cdot \vec F = -e\,\vec v \cdot (\vec v \times \vec B) = 0`,
      symbols: [
        { tex: String.raw`\vec v`, key: "beam_vvec", unit: "m/s" },
        { tex: String.raw`\vec F`, key: "beam_F", unit: "N" },
        { tex: "e", key: "beam_e", unit: "C" },
        { tex: String.raw`\vec B`, key: "beam_B", unit: "T" },
      ],
    },
  },
  inductor: {
    peak: {
      tex: String.raw`\varepsilon = N\,B\,A\,\omega\,\sin\omega t, \qquad \varepsilon_0 = N\,A\,B\,\omega`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "inductor_eps", unit: "V" },
        { tex: "N", key: "inductor_N" },
        { tex: "B", key: "inductor_B", unit: "T" },
        { tex: "A", key: "inductor_A", unit: "m²" },
        { tex: String.raw`\omega`, key: "inductor_omega", unit: "1/s" },
        { tex: "t", key: "inductor_t", unit: "s" },
        { tex: String.raw`\varepsilon_0`, key: "inductor_eps0", unit: "V" },
      ],
    },
    east_west: {
      tex: String.raw`B_\perp = \sqrt{X^2 + Z^2}, \qquad \varepsilon_0 = N\,A\,B_\perp\,\omega`,
      symbols: [
        { tex: String.raw`B_\perp`, key: "inductor_Bperp", unit: "T" },
        { tex: "X", key: "inductor_X", unit: "T" },
        { tex: "Z", key: "inductor_Z", unit: "T" },
        { tex: String.raw`\varepsilon_0`, key: "inductor_eps0", unit: "V" },
        { tex: "N", key: "inductor_N" },
        { tex: "A", key: "inductor_A", unit: "m²" },
        { tex: String.raw`\omega`, key: "inductor_omega", unit: "1/s" },
      ],
    },
    dip: {
      tex: String.raw`\varepsilon_0 = N\,A\,B\,\omega\,\lvert\sin(\delta - I)\rvert = 0 \iff \delta = I`,
      symbols: [
        { tex: String.raw`\varepsilon_0`, key: "inductor_eps0", unit: "V" },
        { tex: "B", key: "inductor_Btotal", unit: "T" },
        { tex: String.raw`\delta`, key: "inductor_delta", unit: "°" },
        { tex: "I", key: "inductor_incl", unit: "°" },
      ],
    },
    needle: {
      tex: String.raw`\hat s = \frac{\omega_0^2\, I_0/I_\mathrm{fs}}{Z_m\,\omega}, \qquad Z_m = \sqrt{(2\omega_0\zeta)^2 + \frac{(\omega_0^2 - \omega^2)^2}{\omega^2}}`,
      symbols: [
        { tex: String.raw`\hat s`, key: "inductor_s" },
        { tex: String.raw`\omega_0`, key: "inductor_omega0", unit: "1/s" },
        { tex: "I_0", key: "inductor_I0", unit: "A" },
        { tex: String.raw`I_\mathrm{fs}`, key: "inductor_Ifs", unit: "A" },
        { tex: "Z_m", key: "inductor_Zm", unit: "1/s" },
        { tex: String.raw`\omega`, key: "inductor_omega", unit: "1/s" },
        { tex: String.raw`\zeta`, key: "inductor_zeta" },
      ],
    },
    energy: {
      tex: String.raw`\vec\mu = N\,I\,A\,\hat n, \quad \vec\tau = \vec\mu \times \vec B, \qquad W = -\int \tau\,d\theta = \frac{U_0^2}{2R}\,T`,
      symbols: [
        { tex: String.raw`\vec\mu`, key: "inductor_mu", unit: "A·m²" },
        { tex: "I", key: "inductor_current", unit: "A" },
        { tex: String.raw`\hat n`, key: "inductor_n" },
        { tex: String.raw`\vec\tau`, key: "inductor_tau", unit: "N·m" },
        { tex: String.raw`\vec B`, key: "inductor_B", unit: "T" },
        { tex: "W", key: "inductor_W", unit: "J" },
        { tex: String.raw`\theta`, key: "inductor_theta", unit: "rad" },
        { tex: "U_0", key: "inductor_eps0", unit: "V" },
        { tex: "R", key: "inductor_R", unit: "Ω" },
        { tex: "T", key: "inductor_T", unit: "s" },
      ],
    },
  },
  ring: {
    lag: {
      tex: String.raw`\Delta\varphi = 90^\circ + \arctan\frac{\omega L_2}{R}`,
      symbols: [
        { tex: String.raw`\Delta\varphi`, key: "ring_lag", unit: "°" },
        { tex: String.raw`\omega`, key: "ring_omega", unit: "1/s" },
        { tex: "L_2", key: "ring_L2", unit: "H" },
        { tex: "R", key: "ring_R", unit: "Ω" },
      ],
    },
    push: {
      tex: String.raw`\langle F\rangle = I_1^2\,\frac{\omega^2 L_2\,M\,(-M')}{R^2 + \omega^2 L_2^2}, \qquad I_1 = \frac{U}{\left|Z_1 + \omega^2 M^2/Z_2\right|}`,
      symbols: [
        { tex: String.raw`\langle F\rangle`, key: "ring_F", unit: "N" },
        { tex: "I_1", key: "ring_I1", unit: "A" },
        { tex: String.raw`\omega`, key: "ring_omega", unit: "1/s" },
        { tex: "L_2", key: "ring_L2", unit: "H" },
        { tex: "M", key: "ring_M", unit: "H" },
        { tex: "M'", key: "ring_Mp", unit: "H/m" },
        { tex: "R", key: "ring_R", unit: "Ω" },
        { tex: "U", key: "ring_U", unit: "V" },
        { tex: "Z_1", key: "ring_Z1", unit: "Ω" },
        { tex: "Z_2", key: "ring_Z2", unit: "Ω" },
      ],
    },
    float: {
      tex: String.raw`\langle F\rangle(z_s) = m\,g, \qquad M(z) = k\sqrt{L_1 L_2}\;e^{-z/\ell}`,
      symbols: [
        { tex: "z_s", key: "ring_zs", unit: "cm" },
        { tex: "m", key: "ring_m", unit: "kg" },
        G,
        { tex: "k", key: "ring_k" },
        { tex: "L_1", key: "ring_L1", unit: "H" },
        { tex: String.raw`\ell`, key: "ring_ell", unit: "m" },
      ],
    },
    cold: {
      tex: String.raw`\frac{R_{293\,\mathrm{K}}}{R_{80\,\mathrm{K}}} = \frac{\rho_{293\,\mathrm{K}}}{\rho_{80\,\mathrm{K}}}`,
      symbols: [
        { tex: "R", key: "ring_R", unit: "Ω" },
        { tex: String.raw`\rho`, key: "ring_rho", unit: "Ω·m" },
      ],
    },
    slit: {
      tex: String.raw`I_2 = 0 \;\Rightarrow\; F = I_1\,I_2\,\frac{dM}{dz} = 0`,
      symbols: [
        { tex: "I_2", key: "ring_I2", unit: "A" },
        { tex: "F", key: "ring_Fi", unit: "N" },
      ],
    },
    energy: {
      tex: String.raw`\int U\,I_1\,dt = \int \left(R_1 I_1^2 + R\,I_2^2\right) dt + \Delta\!\left(\tfrac12 L_1 I_1^2 + M I_1 I_2 + \tfrac12 L_2 I_2^2\right) + \Delta\!\left(\tfrac12 m v^2 + m g z\right) + W`,
      symbols: [
        { tex: "U", key: "ring_mains", unit: "V" },
        { tex: "I_1, I_2", key: "ring_I12", unit: "A" },
        { tex: "t", key: "ring_t", unit: "s" },
        { tex: "R_1", key: "ring_R1", unit: "Ω" },
        { tex: "R", key: "ring_R", unit: "Ω" },
        { tex: "L_1, L_2", key: "ring_L12", unit: "H" },
        { tex: "M", key: "ring_M", unit: "H" },
        { tex: "m", key: "ring_m", unit: "kg" },
        { tex: "v", key: "ring_v", unit: "m/s" },
        G,
        { tex: "z", key: "ring_z", unit: "m" },
        { tex: "W", key: "ring_W", unit: "J" },
      ],
    },
  },
  orbit: {
    circle: {
      tex: String.raw`v = \sqrt{\frac{GM}{r}}`,
      symbols: [
        { tex: "v", key: "orbit_v", unit: "km/s" },
        { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
        { tex: "r", key: "orbit_r", unit: "m" },
      ],
    },
    low_lap: {
      tex: String.raw`T = 2\pi\sqrt{\frac{r^3}{GM}}`,
      symbols: [
        { tex: "T", key: "orbit_T", unit: "min" },
        { tex: "r", key: "orbit_r", unit: "m" },
        { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
      ],
    },
    escape: {
      tex: String.raw`v_e = \sqrt{2}\,\sqrt{\frac{GM}{r}} = \sqrt{\frac{2\,GM}{r}}`,
      symbols: [
        { tex: "v_e", key: "orbit_ve", unit: "km/s" },
        { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
        { tex: "r", key: "orbit_r", unit: "m" },
      ],
    },
    energy: {
      tex: String.raw`\varepsilon = \frac{v^2}{2} - \frac{GM}{r}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "orbit_eps", unit: "MJ/kg" },
        { tex: "v", key: "orbit_vball", unit: "m/s" },
        { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
        { tex: "r", key: "orbit_r", unit: "m" },
      ],
    },
    lands: {
      tex: String.raw`r = \frac{p}{1 + e\cos\theta}, \quad p = \frac{(r_0 v_0)^2}{GM}, \quad e = \sqrt{1 + \frac{2\,\varepsilon\,(r_0 v_0)^2}{(GM)^2}}, \quad s = R\,\psi, \ \cos\psi = \frac{1 - p/R}{e}`,
      symbols: [
        { tex: "r", key: "orbit_r", unit: "m" },
        { tex: "p", key: "orbit_p", unit: "m" },
        { tex: "e", key: "orbit_e" },
        { tex: String.raw`\theta`, key: "orbit_theta", unit: "rad" },
        { tex: "r_0", key: "orbit_r0", unit: "m" },
        { tex: "v_0", key: "orbit_v0", unit: "m/s" },
        { tex: String.raw`\varepsilon`, key: "orbit_eps", unit: "J/kg" },
        { tex: "GM", key: "orbit_gm", unit: "m³/s²" },
        { tex: "s", key: "orbit_s", unit: "km" },
        { tex: "R", key: "orbit_R", unit: "m" },
        { tex: String.raw`\psi`, key: "orbit_psi", unit: "rad" },
      ],
    },
  },
  bell: {
    taylor: {
      tex: String.raw`R_T = \frac{\rho\,Q\,u}{4\pi\sigma}, \qquad L = \frac{D_0\,\mathrm{We}}{16}, \quad \mathrm{We} = \frac{\rho\,U_0^2\,D_0}{\sigma}`,
      symbols: [
        { tex: "R_T", key: "bell_RT", unit: "m" },
        { tex: String.raw`\rho`, key: "bell_rho", unit: "kg/m³" },
        { tex: "Q", key: "bell_Q", unit: "m³/s" },
        { tex: "u", key: "bell_u", unit: "m/s" },
        { tex: String.raw`\sigma`, key: "bell_sigma", unit: "N/m" },
        { tex: "L", key: "bell_L", unit: "m" },
        { tex: "D_0", key: "bell_D0", unit: "m" },
        { tex: String.raw`\mathrm{We}`, key: "bell_We" },
        { tex: "U_0", key: "bell_U0", unit: "m/s" },
      ],
    },
    exit_bend: {
      tex: String.raw`\frac{2\sigma}{r_c} + \frac{2\sigma\cos\varphi}{r} - \Delta P + \rho g t\sin\varphi - \frac{\rho t u^2}{r_c} = 0, \qquad Q = 2\pi r t u`,
      symbols: [
        { tex: "r_c", key: "bell_rc", unit: "m" },
        { tex: String.raw`\sigma`, key: "bell_sigma", unit: "N/m" },
        { tex: String.raw`\varphi`, key: "bell_phi", unit: "°" },
        { tex: "r", key: "bell_r", unit: "m" },
        { tex: String.raw`\Delta P`, key: "bell_dP", unit: "Pa" },
        { tex: String.raw`\rho`, key: "bell_rho", unit: "kg/m³" },
        G,
        { tex: "t", key: "bell_t", unit: "m" },
        { tex: "u", key: "bell_u", unit: "m/s" },
        { tex: "Q", key: "bell_Q", unit: "m³/s" },
      ],
    },
    thickness: {
      tex: String.raw`h = \frac{Q}{2\pi r u}, \qquad u^2 = U_0^2 - 2 g z`,
      symbols: [
        { tex: "h", key: "bell_t", unit: "m" },
        { tex: "Q", key: "bell_Q", unit: "m³/s" },
        { tex: "r", key: "bell_r", unit: "m" },
        { tex: "u", key: "bell_u", unit: "m/s" },
        { tex: "U_0", key: "bell_U0", unit: "m/s" },
        G,
        { tex: "z", key: "bell_z", unit: "m" },
      ],
    },
    catenary_width: {
      tex: String.raw`L - r = a\cosh\frac{z - z_e}{a}, \quad a = (L - R)\sin\theta_0, \qquad r_{max} = L - a`,
      symbols: [
        { tex: "L", key: "bell_L", unit: "m" },
        { tex: "r", key: "bell_r", unit: "m" },
        { tex: "a", key: "bell_a", unit: "m" },
        { tex: "z", key: "bell_z", unit: "m" },
        { tex: "z_e", key: "bell_ze", unit: "m" },
        { tex: "R", key: "bell_R", unit: "m" },
        { tex: String.raw`\theta_0`, key: "bell_theta0", unit: "°" },
      ],
    },
    catenary_depth: {
      tex: String.raw`H = a\left(\operatorname{arcosh}\frac{L - R}{a} + \operatorname{arcosh}\frac{L - r_p}{a}\right)`,
      symbols: [
        { tex: "H", key: "bell_H", unit: "m" },
        { tex: "a", key: "bell_a", unit: "m" },
        { tex: "L", key: "bell_L", unit: "m" },
        { tex: "R", key: "bell_R", unit: "m" },
        { tex: "r_p", key: "bell_rp", unit: "m" },
      ],
    },
  },
  forks: {
    centre: {
      tex: String.raw`\vec R = \frac{\sum_i m_i\,\vec r_i}{\sum_i m_i}, \qquad d = \lvert\vec R\rvert`,
      symbols: [
        { tex: String.raw`\vec R`, key: "forks_R", unit: "m" },
        { tex: "m_i", key: "forks_mi", unit: "kg" },
        { tex: String.raw`\vec r_i`, key: "forks_ri", unit: "m" },
        { tex: "d", key: "forks_d", unit: "m" },
      ],
    },
    rest_tilt: {
      tex: String.raw`\tan\theta_0 = \frac{x_S}{-z_S}`,
      symbols: [
        { tex: String.raw`\theta_0`, key: "forks_theta0", unit: "°" },
        { tex: "x_S, z_S", key: "forks_xz", unit: "m" },
      ],
    },
    stable: {
      tex: String.raw`\begin{gathered} V(\theta) = m\,g\,h(\theta), \quad h = -d\cos(\theta - \theta_0) \\ V''(\theta_0) = m\,g\,d > 0 \end{gathered}`,
      symbols: [
        { tex: "V", key: "forks_V", unit: "J" },
        { tex: "m", key: "forks_m", unit: "kg" },
        G,
        { tex: "h", key: "forks_h", unit: "m" },
        { tex: "d", key: "forks_d", unit: "m" },
        { tex: String.raw`\theta`, key: "forks_theta", unit: "rad" },
        { tex: String.raw`\theta_0`, key: "forks_theta0", unit: "rad" },
      ],
    },
    period: {
      tex: String.raw`\begin{gathered} T = 2\pi\sqrt{\frac{I_O}{m\,g\,r_\oplus}}, \quad I = I_\mathrm{cm} + m\,a^2 \\ I_\mathrm{end} = \tfrac13\,m_f\,\ell^2, \quad I_\mathrm{center} = \tfrac1{12}\,m_t\,L^2 \end{gathered}`,
      symbols: [
        T_PERIOD,
        { tex: "I_O", key: "forks_IO", unit: "kg·m²" },
        { tex: "m", key: "forks_m", unit: "kg" },
        G,
        { tex: String.raw`r_\oplus`, key: "forks_d", unit: "m" },
        { tex: String.raw`I_\mathrm{cm}`, key: "forks_Icm", unit: "kg·m²" },
        { tex: "a", key: "forks_a", unit: "m" },
        { tex: String.raw`I_\mathrm{end}`, key: "forks_Iend", unit: "kg·m²" },
        { tex: "m_f", key: "forks_mf", unit: "kg" },
        { tex: String.raw`\ell`, key: "forks_l", unit: "m" },
        { tex: String.raw`I_\mathrm{center}`, key: "forks_Icenter", unit: "kg·m²" },
        { tex: "m_t", key: "forks_mt", unit: "kg" },
        { tex: "L", key: "forks_L", unit: "m" },
      ],
    },
    burnt: {
      tex: String.raw`\vec R' = \frac{m\,\vec R - m_\mathrm{in}\,\vec r_\mathrm{in}}{m - m_\mathrm{in}}`,
      symbols: [
        { tex: String.raw`\vec R'`, key: "forks_Rb", unit: "m" },
        { tex: "m", key: "forks_m", unit: "kg" },
        { tex: String.raw`\vec R`, key: "forks_R", unit: "m" },
        { tex: String.raw`m_\mathrm{in}`, key: "forks_min", unit: "kg" },
        { tex: String.raw`\vec r_\mathrm{in}`, key: "forks_rin", unit: "m" },
      ],
    },
  },
  swivel: {
    wheel: {
      tex: String.raw`L = I_w\,\omega, \qquad I_w = m\,r^2, \qquad \omega = 2\pi n`,
      symbols: [
        { tex: "L", key: "swivel_L", unit: "kg·m²/s" },
        { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
        { tex: "m", key: "swivel_m", unit: "kg" },
        { tex: "r", key: "swivel_r", unit: "m" },
        { tex: "n", key: "swivel_n", unit: "1/s" },
      ],
    },
    flip: {
      tex: String.raw`\begin{aligned} I_c\,\Omega &= 2\,I_w\,\omega, \qquad \ell^2 = s^2 + d^2, \\ I_c &= I_0 + 2\left(\tfrac{1}{12}\,m_a\,\ell^2 + m_a\,\frac{s^2 + d^2}{4}\right) + m\,d^2 \end{aligned}`,
      symbols: [
        { tex: "I_c", key: "swivel_Ic", unit: "kg·m²" },
        { tex: String.raw`\Omega`, key: "swivel_Omega", unit: "rad/s" },
        { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
        { tex: "I_0", key: "swivel_I0", unit: "kg·m²" },
        { tex: "m_a", key: "swivel_ma", unit: "kg" },
        { tex: String.raw`\ell`, key: "swivel_l", unit: "m" },
        { tex: "s", key: "swivel_s", unit: "m" },
        { tex: "d", key: "swivel_d", unit: "m" },
        { tex: "m", key: "swivel_m", unit: "kg" },
      ],
    },
    level: {
      tex: String.raw`\left(I_c + \tfrac12\,m\,r^2\right)\Omega = I_w\,\omega`,
      symbols: [
        { tex: "I_c", key: "swivel_Ic", unit: "kg·m²" },
        { tex: "m", key: "swivel_m", unit: "kg" },
        { tex: "r", key: "swivel_r", unit: "m" },
        { tex: String.raw`\Omega`, key: "swivel_Omega", unit: "rad/s" },
        { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
      ],
    },
    push: {
      tex: String.raw`\tau = \dot\theta\,L, \qquad L = I_w\,\omega, \qquad \dot\theta = \pi\ \mathrm{s^{-1}}`,
      symbols: [
        { tex: String.raw`\tau`, key: "swivel_tau", unit: "N·m" },
        { tex: String.raw`\dot\theta`, key: "swivel_theta_dot", unit: "rad/s" },
        { tex: "L", key: "swivel_L", unit: "kg·m²/s" },
        { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
      ],
    },
    bearing: {
      tex: String.raw`\frac{dL}{dt} = -\tau_f \;\Rightarrow\; I_c\,\Omega = 2\,I_w\,\omega - \tau_f\,t, \qquad t = 10\ \mathrm{s}`,
      symbols: [
        { tex: "I_c", key: "swivel_Ic", unit: "kg·m²" },
        { tex: String.raw`\Omega`, key: "swivel_Omega", unit: "rad/s" },
        { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
        { tex: String.raw`\tau_f`, key: "swivel_tauf", unit: "N·m" },
        { tex: "t", key: "swivel_t", unit: "s" },
      ],
    },
  },
  disk: {
    steady: {
      tex: String.raw`\Omega^2 = \frac{4g}{a\,\alpha}, \qquad f = \frac{\Omega}{2\pi}`,
      symbols: [
        { tex: String.raw`\Omega`, key: "disk_Omega", unit: "1/s" },
        G,
        { tex: "a", key: "disk_a", unit: "m" },
        { tex: String.raw`\alpha`, key: "disk_alpha", unit: "rad" },
        { tex: "f", key: "disk_f", unit: "Hz" },
      ],
    },
    energy: {
      tex: String.raw`E = \frac32\,M g a\,\alpha`,
      symbols: [
        { tex: "E", key: "disk_E", unit: "J" },
        { tex: "M", key: "disk_M", unit: "kg" },
        G,
        { tex: "a", key: "disk_a", unit: "m" },
        { tex: String.raw`\alpha`, key: "disk_alpha", unit: "rad" },
      ],
    },
    tilt_law: {
      tex: String.raw`\alpha = A\,(t_0 - t)^{1/3}, \qquad A = \Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/3}`,
      symbols: [
        { tex: String.raw`\alpha`, key: "disk_alpha", unit: "rad" },
        { tex: "A", key: "disk_A", unit: "rad/s^(1/3)" },
        { tex: "t_0", key: "disk_t0", unit: "s" },
        { tex: "t", key: "disk_t", unit: "s" },
        { tex: String.raw`\mu`, key: "disk_mu", unit: "Pa·s" },
        { tex: "a", key: "disk_a", unit: "m" },
        { tex: "M", key: "disk_M", unit: "kg" },
      ],
    },
    whirr_law: {
      tex: String.raw`\Omega \sim (t_0 - t)^{-1/6}`,
      symbols: [
        { tex: String.raw`\Omega`, key: "disk_Omega", unit: "1/s" },
        { tex: "t_0", key: "disk_t0", unit: "s" },
        { tex: "t", key: "disk_t", unit: "s" },
      ],
    },
    stop: {
      tex: String.raw`t_0 = \frac{\alpha_0^3\,M}{2\pi\mu a}, \qquad \mu = 2.791\cdot10^{-7}\,T^{0.7355}`,
      symbols: [
        { tex: "t_0", key: "disk_t0", unit: "s" },
        { tex: String.raw`\alpha_0`, key: "disk_alpha0", unit: "rad" },
        { tex: "M", key: "disk_M", unit: "kg" },
        { tex: String.raw`\mu`, key: "disk_mu", unit: "Pa·s" },
        { tex: "a", key: "disk_a", unit: "m" },
        { tex: "T", key: "disk_T", unit: "K" },
      ],
    },
    lift_off: {
      tex: String.raw`\tau = \Bigl(\frac{2a}{9g}\Bigr)^{3/5}\Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/5}, \qquad |a\,\ddot\alpha| = g`,
      symbols: [
        { tex: String.raw`\tau`, key: "disk_tau", unit: "s" },
        { tex: "a", key: "disk_a", unit: "m" },
        G,
        { tex: String.raw`\mu`, key: "disk_mu", unit: "Pa·s" },
        { tex: "M", key: "disk_M", unit: "kg" },
        { tex: String.raw`\ddot\alpha`, key: "disk_alpha_dd", unit: "rad/s²" },
      ],
    },
  },
  leonardo: {
    odd: {
      tex: String.raw`C_N = F\,\frac{N+1}{4}`,
      symbols: [
        { tex: "C_N", key: "leonardo_C", unit: "N" },
        { tex: "F", key: "leonardo_F", unit: "N" },
        { tex: "N", key: "leonardo_N" },
      ],
    },
    even: {
      tex: String.raw`B_N = F\,\frac{N}{4}`,
      symbols: [
        { tex: "B_N", key: "leonardo_B", unit: "N" },
        { tex: "F", key: "leonardo_F", unit: "N" },
        { tex: "N", key: "leonardo_N" },
      ],
    },
    lever: {
      tex: String.raw`\frac{F_B}{F_A} = \frac{a}{b}`,
      symbols: [
        { tex: "F_B", key: "leonardo_FB", unit: "N" },
        { tex: "F_A", key: "leonardo_FA", unit: "N" },
        { tex: "a", key: "leonardo_a", unit: "m" },
        { tex: "b", key: "leonardo_b", unit: "m" },
      ],
    },
    kit_span: {
      tex: String.raw`S = 2\,R\,\sin\frac{(N+1)\,\theta}{2}, \qquad R = \frac{\ell}{2\sin\theta}, \qquad \tan\frac{\theta}{2} = \frac{4\,d}{\ell}`,
      symbols: [
        { tex: "S", key: "leonardo_S", unit: "m" },
        { tex: "R", key: "leonardo_R", unit: "m" },
        { tex: "N", key: "leonardo_N" },
        { tex: String.raw`\theta`, key: "leonardo_theta", unit: "°" },
        { tex: String.raw`\ell`, key: "leonardo_ell", unit: "m" },
        { tex: "d", key: "leonardo_d", unit: "m" },
      ],
    },
    kit_height: {
      tex: String.raw`h \approx R\left(1 - \cos\frac{(N+1)\,\theta}{2}\right) + 2\,d`,
      symbols: [
        { tex: "h", key: "leonardo_h", unit: "m" },
        { tex: "R", key: "leonardo_R", unit: "m" },
        { tex: "N", key: "leonardo_N" },
        { tex: String.raw`\theta`, key: "leonardo_theta", unit: "°" },
        { tex: "d", key: "leonardo_d", unit: "m" },
      ],
    },
  },
  mill: {
    spin: {
      tex: String.raw`\omega = \frac{\Omega\,R}{a}`,
      symbols: [
        { tex: String.raw`\omega`, key: "mill_omega", unit: "1/s" },
        { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
        { tex: "R", key: "mill_R", unit: "m" },
        { tex: "a", key: "mill_a", unit: "m" },
      ],
    },
    magnus: {
      tex: String.raw`\frac{\Delta N}{m\,g} = \frac{a\,\Omega^2}{2\,g}`,
      symbols: [
        { tex: String.raw`\Delta N`, key: "mill_dN", unit: "N" },
        { tex: "m", key: "mill_m", unit: "kg" },
        G,
        { tex: "a", key: "mill_a", unit: "m" },
        { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
      ],
    },
    twice: {
      tex: String.raw`\Omega_2 = \sqrt{\frac{2\,g}{a}}`,
      symbols: [
        { tex: String.raw`\Omega_2`, key: "mill_Omega2", unit: "1/s" },
        G,
        { tex: "a", key: "mill_a", unit: "m" },
      ],
    },
    ring: {
      tex: String.raw`\Delta N = \frac{I_s\,\Omega^2}{a}, \qquad I_s = m\,a^2, \qquad \frac{\Delta N}{m\,g} = \frac{a\,\Omega^2}{g}`,
      symbols: [
        { tex: String.raw`\Delta N`, key: "mill_dN", unit: "N" },
        { tex: "I_s", key: "mill_Is_ring", unit: "kg·m²" },
        { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
        { tex: "a", key: "mill_a", unit: "m" },
        { tex: "m", key: "mill_m", unit: "kg" },
        G,
      ],
    },
    couple: {
      tex: String.raw`\Delta N\,R = \Omega\,L, \qquad L = I_s\,\omega, \qquad I_s = \tfrac12\,m\,a^2, \qquad \omega = \frac{\Omega\,R}{a}`,
      symbols: [
        { tex: String.raw`\Delta N`, key: "mill_hold", unit: "N" },
        { tex: "R", key: "mill_R", unit: "m" },
        { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
        { tex: "L", key: "mill_L", unit: "kg·m²/s" },
        { tex: "I_s", key: "mill_Is", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "mill_omega", unit: "1/s" },
        { tex: "m", key: "mill_m", unit: "kg" },
        { tex: "a", key: "mill_a", unit: "m" },
      ],
    },
    pull: {
      tex: String.raw`F_c = m\,R\,\Omega^2`,
      symbols: [
        { tex: "F_c", key: "mill_F", unit: "N" },
        { tex: "m", key: "mill_m", unit: "kg" },
        { tex: "R", key: "mill_R", unit: "m" },
        { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
      ],
    },
  },
  trapezoid: {
    farthest: {
      tex: String.raw`\frac{y_1}{y_2} = \frac{f\,h_1/(D + w/2)}{f\,h_2/(D - w/2)}`,
      symbols: [
        { tex: "y_1, y_2", key: "trapezoid_y12", unit: "m" },
        { tex: "f", key: "trapezoid_f", unit: "m" },
        { tex: "h_1", key: "trapezoid_h1", unit: "m" },
        { tex: "h_2", key: "trapezoid_h2", unit: "m" },
        { tex: "D", key: "trapezoid_D", unit: "m" },
        { tex: "w", key: "trapezoid_w", unit: "m" },
      ],
    },
    slant: {
      tex: String.raw`\begin{gathered} \tan\gamma = \frac{z_2' - z_1}{x_1 - x_2'}, \\ (x_1, z_1) = \left(\tfrac{w}{2}, D\right), \\ (x_2', z_2') = \tfrac{h_1}{h_2}\left(-\tfrac{w}{2}, D\right) \end{gathered}`,
      symbols: [
        { tex: String.raw`\gamma`, key: "trapezoid_gamma", unit: "°" },
        { tex: "x_1, z_1", key: "trapezoid_x1z1", unit: "m" },
        { tex: "x_2', z_2'", key: "trapezoid_x2z2", unit: "m" },
        { tex: "w", key: "trapezoid_w", unit: "m" },
        { tex: "D", key: "trapezoid_D", unit: "m" },
        { tex: "h_1", key: "trapezoid_h1", unit: "m" },
        { tex: "h_2", key: "trapezoid_h2", unit: "m" },
      ],
    },
    oscillates: {
      tex: String.raw`N = \frac{1}{360^\circ} \oint \mathrm{d}\beta = 0`,
      symbols: [
        { tex: "N", key: "trapezoid_N" },
        { tex: String.raw`\beta`, key: "trapezoid_beta", unit: "°" },
      ],
    },
    swing: {
      tex: String.raw`\begin{gathered} 2\beta_{\max} = 2\arcsin\frac{D_0}{D}, \\ D_0 = \frac{w}{2}\,\frac{h_1 + h_2}{h_1 - h_2} \end{gathered}`,
      symbols: [
        { tex: String.raw`\beta_{\max}`, key: "trapezoid_beta_max", unit: "°" },
        { tex: "D_0", key: "trapezoid_D0", unit: "m" },
        { tex: "D", key: "trapezoid_D", unit: "m" },
        { tex: "w", key: "trapezoid_w", unit: "m" },
        { tex: "h_1", key: "trapezoid_h1", unit: "m" },
        { tex: "h_2", key: "trapezoid_h2", unit: "m" },
      ],
    },
    reversal: {
      tex: String.raw`\cos\alpha_{\mathrm{u}} = -\frac{D_0}{D}`,
      symbols: [
        { tex: String.raw`\alpha_{\mathrm{u}}`, key: "trapezoid_alpha_u", unit: "°" },
        { tex: "D_0", key: "trapezoid_D0", unit: "m" },
        { tex: "D", key: "trapezoid_D", unit: "m" },
      ],
    },
  },
  bird: {
    wet_bulb: {
      tex: String.raw`\begin{gathered} T_w \approx T\,\mathrm{atan}\!\left[0.151977\,(RH\% + 8.313659)^{1/2}\right] + \mathrm{atan}(T + RH\%) \\ -\ \mathrm{atan}(RH\% - 1.676331) + 0.00391838\,(RH\%)^{3/2}\,\mathrm{atan}(0.023101\,RH\%) - 4.686035 \end{gathered}`,
      symbols: [
        { tex: "T_w", key: "bird_Tw", unit: "°C" },
        { tex: "T", key: "bird_T", unit: "°C" },
        { tex: String.raw`RH\%`, key: "bird_RH", unit: "%" },
      ],
    },
    vapour: {
      tex: String.raw`\log_{10} P = A - \frac{B}{T + C}`,
      symbols: [
        { tex: "P", key: "bird_P", unit: "bar" },
        { tex: "T", key: "bird_TK", unit: "K" },
        { tex: "A, B, C", key: "bird_ABC" },
      ],
    },
    column: {
      tex: String.raw`z = \frac{p(T) - p(T_w)}{\rho_I\,g}, \qquad r_w - \beta\,(T - T_w) = r`,
      symbols: [
        { tex: "z", key: "bird_z", unit: "m" },
        { tex: "p", key: "bird_p", unit: "Pa" },
        { tex: String.raw`\rho_I`, key: "bird_rhoI", unit: "kg/m³" },
        G,
        { tex: "r_w", key: "bird_rw", unit: "g/kg" },
        { tex: "r", key: "bird_r", unit: "g/kg" },
        { tex: String.raw`\beta`, key: "bird_beta", unit: "g/(kg·K)" },
        { tex: "T_w", key: "bird_Tw", unit: "°C" },
        { tex: "T", key: "bird_T", unit: "°C" },
      ],
    },
    carnot: {
      tex: String.raw`\eta = 1 - \frac{T_C}{T_H}, \qquad T_C = T_w, \quad T_H = T`,
      symbols: [
        { tex: String.raw`\eta`, key: "bird_eta" },
        { tex: "T_C", key: "bird_TC", unit: "K" },
        { tex: "T_H", key: "bird_TH", unit: "K" },
      ],
    },
    heat: {
      tex: String.raw`C\,\Delta T = -\Delta m_E\,\Delta h_v^E, \qquad \Delta T = T_1 - T_0`,
      symbols: [
        { tex: "C", key: "bird_C", unit: "J/K" },
        { tex: String.raw`\Delta T`, key: "bird_dT", unit: "K" },
        { tex: String.raw`\Delta m_E`, key: "bird_dm", unit: "kg" },
        { tex: String.raw`\Delta h_v^E`, key: "bird_dh", unit: "J/kg" },
        { tex: "T_0, T_1", key: "bird_T01", unit: "°C" },
      ],
    },
    interval: {
      tex: String.raw`\tau(H) = \kappa\,(100 - H)^{-\beta}, \qquad \ln\kappa = 9.44, \quad \beta = 1.82`,
      symbols: [
        { tex: String.raw`\tau`, key: "bird_tau", unit: "s" },
        { tex: "H", key: "bird_H", unit: "%" },
        { tex: String.raw`\kappa`, key: "bird_kappa", unit: "s" },
        { tex: String.raw`\beta`, key: "bird_beta_fit" },
      ],
    },
  },
  teacup: {
    floor: {
      tex: String.raw`u = \bar u\left[1 - e^{-z/d}\cos\frac{z}{d}\right] - \bar v\,e^{-z/d}\sin\frac{z}{d}, \quad v = \bar u\,e^{-z/d}\sin\frac{z}{d} + \bar v\left[1 - e^{-z/d}\cos\frac{z}{d}\right], \quad d = \sqrt{\frac{2\nu_E}{f}}`,
      symbols: [
        { tex: "u, v", key: "teacup_uv", unit: "m/s" },
        { tex: String.raw`\bar u, \bar v`, key: "teacup_uvbar", unit: "m/s" },
        { tex: "z", key: "teacup_z", unit: "m" },
        { tex: "d", key: "teacup_d", unit: "m" },
        { tex: String.raw`\nu_E`, key: "teacup_nuE", unit: "m²/s" },
        { tex: "f", key: "teacup_f", unit: "1/s" },
      ],
    },
    parallel: {
      tex: String.raw`z = \pi\,d, \qquad d = \delta_\Omega = \sqrt{\frac{\nu}{\Omega}}`,
      symbols: [
        { tex: "z", key: "teacup_z", unit: "m" },
        { tex: String.raw`d = \delta_\Omega`, key: "teacup_d", unit: "m" },
        { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
        { tex: String.raw`\Omega`, key: "teacup_Omega", unit: "1/s" },
      ],
    },
    catch_up: {
      tex: String.raw`T = \sqrt{\frac{L^2}{\nu\,\Omega}}, \qquad L = H`,
      symbols: [
        { tex: "T", key: "teacup_T", unit: "s" },
        { tex: "L", key: "teacup_L", unit: "m" },
        { tex: "H", key: "teacup_H", unit: "m" },
        { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
        { tex: String.raw`\Omega`, key: "teacup_Omega", unit: "1/s" },
      ],
    },
    spin_down: {
      tex: String.raw`\frac{\Omega}{\Omega_0} = \left(1 + \frac{t}{t_E}\right)^{-2}, \qquad \frac{1}{t_E} = \tfrac12\,\varepsilon_0\,\Omega_0, \qquad \varepsilon_0 = \sqrt{\frac{\nu}{\Omega_0 W^2}}`,
      symbols: [
        { tex: String.raw`\Omega`, key: "teacup_Omega_t", unit: "1/s" },
        { tex: String.raw`\Omega_0`, key: "teacup_Omega0", unit: "1/s" },
        { tex: "t", key: "teacup_t", unit: "s" },
        { tex: "t_E", key: "teacup_tE", unit: "s" },
        { tex: String.raw`\varepsilon_0`, key: "teacup_eps0" },
        { tex: "W", key: "teacup_W", unit: "m" },
      ],
    },
    bodewadt: {
      tex: String.raw`w_\infty = H_\infty\,\sqrt{\nu\,\Omega}, \qquad H_\infty = 1.349`,
      symbols: [
        { tex: String.raw`w_\infty`, key: "teacup_winf", unit: "m/s" },
        { tex: String.raw`H_\infty`, key: "teacup_Hinf" },
        { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
        { tex: String.raw`\Omega`, key: "teacup_Omega", unit: "1/s" },
      ],
    },
    arrival: {
      tex: String.raw`\frac{dr}{dt} = -e^{-\zeta}\sin\zeta\left(\omega r - \frac{u_s}{m(\zeta)}\right), \quad \zeta = z_f\sqrt{\frac{\omega}{\nu}}, \quad m(\zeta) = \left|1 - e^{-(1+i)\zeta}\right|`,
      symbols: [
        { tex: "r", key: "teacup_r", unit: "m" },
        { tex: "t", key: "teacup_t", unit: "s" },
        { tex: String.raw`\omega`, key: "teacup_omega", unit: "1/s" },
        { tex: String.raw`\zeta`, key: "teacup_zeta" },
        { tex: "z_f", key: "teacup_zf", unit: "m" },
        { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
        { tex: "u_s", key: "teacup_us", unit: "m/s" },
        { tex: String.raw`m(\zeta)`, key: "teacup_m" },
      ],
    },
  },
  rattleback: {
    pitch: {
      tex: String.raw`f_p = \frac{\omega_p}{2\pi} = \frac{1.44}{2\pi}\sqrt{\frac{g}{a}}, \qquad \omega_{p}^2 = \tfrac12\Bigl[H_{11} + H_{22} + \sqrt{(H_{11} - H_{22})^2 + 4H_{12}^2}\Bigr]`,
      symbols: [
        { tex: "f_p", key: "rattleback_fp", unit: "Hz" },
        { tex: String.raw`\omega_p`, key: "rattleback_omega_p", unit: "rad/s" },
        { tex: "g", key: "rattleback_g", unit: "m/s²" },
        { tex: "a", key: "rattleback_a", unit: "m" },
        { tex: "H", key: "rattleback_H", unit: "1/s²" },
      ],
    },
    roll: {
      tex: String.raw`f_r = \frac{\omega_r}{2\pi} = \frac{0.602}{2\pi}\sqrt{\frac{g}{a}}, \qquad \omega_{r}^2 = \tfrac12\Bigl[H_{11} + H_{22} - \sqrt{(H_{11} - H_{22})^2 + 4H_{12}^2}\Bigr]`,
      symbols: [
        { tex: "f_r", key: "rattleback_fr", unit: "Hz" },
        { tex: String.raw`\omega_r`, key: "rattleback_omega_r", unit: "rad/s" },
        { tex: "g", key: "rattleback_g", unit: "m/s²" },
        { tex: "a", key: "rattleback_a", unit: "m" },
        { tex: "H", key: "rattleback_H", unit: "1/s²" },
      ],
    },
    torque: {
      tex: String.raw`K_p = -\tfrac12\sin 2\xi\,\Bigl(\frac1\beta - \frac1\alpha\Bigr)\Bigl(\frac1\varphi - \frac1\theta\Bigr)\frac{\omega_p^2}{\omega_p^2 - \omega_r^2} = 0.553`,
      symbols: [
        { tex: "K_p", key: "rattleback_Kp" },
        { tex: String.raw`\xi`, key: "rattleback_xi", unit: "°" },
        { tex: String.raw`\alpha, \beta`, key: "rattleback_alpha_beta" },
        { tex: String.raw`\theta, \varphi`, key: "rattleback_theta_phi" },
        { tex: String.raw`\omega_p, \omega_r`, key: "rattleback_omega_pr", unit: "rad/s" },
      ],
    },
    wrong_way: {
      tex: String.raw`t_r = 112\,\tilde t, \qquad \tilde t = \sqrt{\frac{a}{g}} = \sqrt{\frac{0.01\ \text{m}}{9.80665\ \text{m/s}^2}} = 31.93\ \text{ms}`,
      symbols: [
        { tex: "t_r", key: "rattleback_tr", unit: "s" },
        { tex: String.raw`\tilde t`, key: "rattleback_t_unit", unit: "s" },
        { tex: "a", key: "rattleback_a", unit: "m" },
        { tex: "g", key: "rattleback_g", unit: "m/s²" },
      ],
    },
    right_way: {
      tex: String.raw`t_r = 810\,\tilde t, \qquad \tilde t = \sqrt{\frac{a}{g}} = 31.93\ \text{ms}`,
      symbols: [
        { tex: "t_r", key: "rattleback_tr", unit: "s" },
        { tex: String.raw`\tilde t`, key: "rattleback_t_unit", unit: "s" },
        { tex: "a", key: "rattleback_a", unit: "m" },
        { tex: "g", key: "rattleback_g", unit: "m/s²" },
      ],
    },
    energy: {
      tex: String.raw`\frac{E}{M g a} = \tfrac12\bigl(\alpha\,\omega_{x0}^2 + \beta\,\omega_{y0}^2 + \gamma\,\omega_{z0}^2\bigr), \qquad (\omega_{x0}, \omega_{y0}, \omega_{z0}) = (0.01\cos\psi_p,\ 0.01\sin\psi_p,\ -0.1)\sqrt{\frac ga}`,
      symbols: [
        { tex: "E", key: "rattleback_E", unit: "J" },
        { tex: "M", key: "rattleback_M", unit: "kg" },
        { tex: String.raw`\omega_{x0}, \omega_{y0}, \omega_{z0}`, key: "rattleback_omega0", unit: "rad/s" },
        { tex: String.raw`\alpha, \beta`, key: "rattleback_alpha_beta" },
        { tex: String.raw`\gamma`, key: "rattleback_gamma" },
        { tex: String.raw`\psi_p`, key: "rattleback_psi_p", unit: "°" },
      ],
    },
  },
  birthday: {
    even_odds: {
      tex: String.raw`P(23) = 1 - \frac{365!}{(365-23)!\,365^{23}} = 1 - \prod_{i=1}^{22}\left(1 - \frac{i}{365}\right)`,
      symbols: [
        { tex: "P(n)", key: "birthday_P" },
        { tex: "i", key: "birthday_i" },
      ],
    },
    mean_first: {
      tex: String.raw`\bar n = 1 + Q(M), \qquad Q(M) = \sum_{k=1}^{M} \frac{M!}{(M-k)!\,M^k}, \qquad M = 365`,
      symbols: [
        { tex: String.raw`\bar n`, key: "birthday_mean" },
        { tex: "Q(M)", key: "birthday_Q" },
        { tex: "M", key: "birthday_M" },
        { tex: "k", key: "birthday_k" },
      ],
    },
    yours: {
      tex: String.raw`q(n) = 1 - \left(\frac{364}{365}\right)^{n} > \frac{1}{2} \quad\Rightarrow\quad n \ge 253`,
      symbols: [
        { tex: "q(n)", key: "birthday_q" },
        { tex: "n", key: "birthday_others" },
      ],
    },
    three: {
      tex: String.raw`N_k = \min\left\{N : P_k(N) > \tfrac{1}{2}\right\}, \qquad N_3 = 88`,
      symbols: [
        { tex: "N_k", key: "birthday_Nk" },
        { tex: "P_k(N)", key: "birthday_Pk" },
        { tex: "k", key: "birthday_kshare" },
      ],
    },
    real_births: {
      tex: String.raw`P(n) = 1 - n!\,e_n(p_1, \dots, p_{366}), \qquad p_d = \frac{w_d}{\sum_{e} w_e}, \qquad \min\left\{n : P(n) > \tfrac{1}{2}\right\} = 23`,
      symbols: [
        { tex: "P(n)", key: "birthday_P" },
        { tex: "e_n", key: "birthday_en" },
        { tex: "p_d", key: "birthday_pd" },
        { tex: "w_d", key: "birthday_wd" },
      ],
    },
    rooms: {
      tex: String.raw`\bar n_R = \frac{1}{R}\sum_{r=1}^{R} n_r \approx 1 + Q(365), \qquad R = 1000`,
      symbols: [
        { tex: String.raw`\bar n_R`, key: "birthday_mean_rooms" },
        { tex: "n_r", key: "birthday_nr" },
        { tex: "R", key: "birthday_R" },
        { tex: "Q(M)", key: "birthday_Q" },
      ],
    },
  },
  caesar: {
    wheel: {
      tex: String.raw`E_n(x) = (x + n) \bmod 26, \qquad n = 23: \quad \mathtt{THE} \mapsto \mathtt{QEB}`,
      symbols: [
        { tex: "E_n(x)", key: "caesar_E" },
        { tex: "x", key: "caesar_x" },
        { tex: "n", key: "caesar_n" },
      ],
    },
    worked_key: {
      tex: String.raw`\chi^2(C, E) = \sum_{i=A}^{Z} \frac{(C_i - E_i)^2}{E_i}, \qquad \hat k = \operatorname{arg\,min}_k \chi^2 = 7`,
      symbols: [
        { tex: String.raw`\chi^2`, key: "caesar_chi" },
        { tex: "C_i", key: "caesar_Ci" },
        { tex: "E_i", key: "caesar_Ei" },
        { tex: String.raw`\hat k`, key: "caesar_khat" },
      ],
    },
    one_letter: {
      tex: String.raw`P(1) = p_E = \frac{17.40}{100.31 - 0.31 + 2 \cdot 0.31} = \frac{17.40}{100.62} = 0.17293`,
      symbols: [
        { tex: "P(n)", key: "caesar_P" },
        { tex: "p_E", key: "caesar_pE" },
      ],
    },
    three_letters: {
      tex: String.raw`P(3) = \sum_{C_A + \dots + C_Z = 3} \frac{3!}{\prod_i C_i!} \prod_i p_i^{C_i} \cdot \frac{[\,0 \in K\,]}{|K|} = 0.3575`,
      symbols: [
        { tex: "P(n)", key: "caesar_P" },
        { tex: "C_i", key: "caesar_Ci" },
        { tex: "p_i", key: "caesar_pi" },
        { tex: "K", key: "caesar_K" },
      ],
    },
    unicity: {
      tex: String.raw`U = \frac{H(k)}{D} = \frac{\log_2 26!}{3.2} = \frac{88.4}{3.2} = 27.6`,
      symbols: [
        { tex: "U", key: "caesar_U" },
        { tex: "H(k)", key: "caesar_H", unit: "bit" },
        { tex: "D", key: "caesar_D", unit: "bit" },
      ],
    },
  },
  vowels: {
    quarter: {
      tex: String.raw`f_1 = \frac{c}{4L}, \qquad c = 331.32\ \tfrac{\text{m}}{\text{s}}\cdot\sqrt{1 + \frac{\theta}{273.15}}, \qquad L = 0.175\ \text{m}, \quad \theta = 20`,
      symbols: [
        { tex: "f_1", key: "vowels_f1", unit: "Hz" },
        { tex: "c", key: "vowels_c", unit: "m/s" },
        { tex: "L", key: "vowels_L", unit: "m" },
        { tex: String.raw`\theta`, key: "vowels_theta", unit: "°C" },
      ],
    },
    end: {
      tex: String.raw`f_1 = \frac{c}{4\,(L + 0.6133\,r)}, \qquad L = 0.175\ \text{m}, \quad r = 0.01\ \text{m}`,
      symbols: [
        { tex: "f_1", key: "vowels_f1", unit: "Hz" },
        { tex: "c", key: "vowels_c", unit: "m/s" },
        { tex: "L", key: "vowels_L", unit: "m" },
        { tex: "r", key: "vowels_r", unit: "m" },
      ],
    },
    mri_i: {
      tex: String.raw`D(F_2;\,A_1, \dots, A_{44}) = 0, \quad 44\,\Delta = 16.90\ \text{cm}, \qquad F_2^{C} = 2139\ \text{Hz}`,
      symbols: [
        { tex: "D", key: "vowels_D" },
        { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
        { tex: "A_i", key: "vowels_Ai", unit: "cm²" },
        { tex: String.raw`\Delta`, key: "vowels_Delta", unit: "cm" },
        { tex: "F_n^{C}", key: "vowels_FnC", unit: "Hz" },
      ],
    },
    mri_a: {
      tex: String.raw`D(F_1;\,A_1, \dots, A_{44}) = 0, \quad 44\,\Delta = 17.09\ \text{cm}, \qquad F_1^{C} = 694\ \text{Hz}`,
      symbols: [
        { tex: "D", key: "vowels_D" },
        { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
        { tex: "A_i", key: "vowels_Ai", unit: "cm²" },
        { tex: String.raw`\Delta`, key: "vowels_Delta", unit: "cm" },
        { tex: "F_n^{C}", key: "vowels_FnC", unit: "Hz" },
      ],
    },
    vowel_i: {
      tex: String.raw`D(F_2;\,d_1, \dots, d_{16}) = 0, \qquad \bar F_2 \pm \sigma = (2322.778 \pm 136.311)\ \text{Hz}`,
      symbols: [
        { tex: "D", key: "vowels_D" },
        { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
        { tex: "d_i", key: "vowels_di", unit: "mm" },
        { tex: String.raw`\bar F_n`, key: "vowels_mean", unit: "Hz" },
        { tex: String.raw`\sigma`, key: "vowels_sd", unit: "Hz" },
      ],
    },
    vowel_a: {
      tex: String.raw`D(F_1;\,d_1, \dots, d_{16}) = 0, \qquad \bar F_1 \pm \sigma = (756.489 \pm 62.285)\ \text{Hz}`,
      symbols: [
        { tex: "D", key: "vowels_D" },
        { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
        { tex: "d_i", key: "vowels_di", unit: "mm" },
        { tex: String.raw`\bar F_n`, key: "vowels_mean", unit: "Hz" },
        { tex: String.raw`\sigma`, key: "vowels_sd", unit: "Hz" },
      ],
    },
  },
  tuningfork: {
    fundamental: {
      tex: String.raw`f_1 = \frac{(\beta_1 L)^2}{2\pi L^2}\sqrt{\frac{E\,I}{\rho\,A}}, \qquad \frac{I}{A} = \frac{b^2}{12}, \qquad \beta_1 L = 0.596864\,\pi`,
      symbols: [
        { tex: "f_1", key: "tuningfork_f1", unit: "Hz" },
        { tex: String.raw`\beta_n L`, key: "tuningfork_betaL" },
        { tex: "L", key: "tuningfork_L", unit: "m" },
        { tex: "E", key: "tuningfork_E", unit: "Pa" },
        { tex: "I", key: "tuningfork_I", unit: "m⁴" },
        { tex: String.raw`\rho`, key: "tuningfork_rho", unit: "kg/m³" },
        { tex: "A", key: "tuningfork_A", unit: "m²" },
        { tex: "b", key: "tuningfork_b", unit: "m" },
      ],
    },
    clang: {
      tex: String.raw`\frac{f_2}{f_1} = \left(\frac{\beta_2 L}{\beta_1 L}\right)^2 = \left(\frac{1.49418}{0.596864}\right)^2`,
      symbols: [
        { tex: "f_n", key: "tuningfork_fn", unit: "Hz" },
        { tex: String.raw`\beta_n L`, key: "tuningfork_betaL" },
      ],
    },
    node: {
      tex: String.raw`\hat w_2(x) = \cosh\beta_2 x - \cos\beta_2 x + \frac{\cos\beta_2 L + \cosh\beta_2 L}{\sin\beta_2 L + \sinh\beta_2 L}\,(\sin\beta_2 x - \sinh\beta_2 x) = 0, \quad 0 < x < L`,
      symbols: [
        { tex: String.raw`\hat w_2`, key: "tuningfork_w2" },
        { tex: String.raw`\beta_2`, key: "tuningfork_beta2", unit: "1/m" },
        { tex: "x", key: "tuningfork_x", unit: "m" },
        { tex: "L", key: "tuningfork_L", unit: "m" },
      ],
    },
    decay: {
      tex: String.raw`\tau = \frac{2Q}{\omega_N} = \frac{2Q}{2\pi f_1}, \qquad Q = 1000`,
      symbols: [
        { tex: String.raw`\tau`, key: "tuningfork_tau", unit: "s" },
        { tex: "Q", key: "tuningfork_Q" },
        { tex: String.raw`\omega_N`, key: "tuningfork_omega", unit: "1/s" },
        { tex: "f_1", key: "tuningfork_f1", unit: "Hz" },
      ],
    },
    quiet_near: {
      tex: String.raw`p(r,\theta) = \frac{A}{r}\left[(1 - 3\cos^2\theta)\left(\frac{ik}{r} - \frac{1}{r^2} + \frac{k^2}{3}\right) - \frac{k^2}{3}\right], \qquad |p(r,\theta^*)| = \min_\theta |p(r,\theta)|, \quad kr = 0.39`,
      symbols: [
        { tex: "p", key: "tuningfork_p", unit: "Pa" },
        { tex: "A", key: "tuningfork_Aq", unit: "Pa·m" },
        { tex: "r", key: "tuningfork_r", unit: "m" },
        { tex: String.raw`\theta`, key: "tuningfork_theta", unit: "°" },
        { tex: "k", key: "tuningfork_k", unit: "1/m" },
        { tex: String.raw`\theta^*`, key: "tuningfork_thetaq", unit: "°" },
      ],
    },
    across: {
      tex: String.raw`\Delta L = 20\,\log_{10}\frac{|p(r, 0^\circ)|}{|p(r, 90^\circ)|}, \qquad kr = 0.39`,
      symbols: [
        { tex: String.raw`\Delta L`, key: "tuningfork_dL", unit: "dB" },
        { tex: "p", key: "tuningfork_p", unit: "Pa" },
        { tex: "r", key: "tuningfork_r", unit: "m" },
        { tex: "k", key: "tuningfork_k", unit: "1/m" },
      ],
    },
  },
  xylophone: {
    fundamental: {
      tex: String.raw`f_1 = \frac{\omega_1}{2\pi} = \frac{22.3733}{2\pi L^2}\sqrt{\frac{E\,I}{\mu}}, \qquad I = \frac{b\,t^3}{12}, \quad \mu = \rho\,b\,t`,
      symbols: [
        { tex: "f_1", key: "xylophone_f1", unit: "Hz" },
        { tex: "L", key: "xylophone_L", unit: "m" },
        { tex: "E", key: "xylophone_E", unit: "Pa" },
        { tex: "I", key: "xylophone_I", unit: "m⁴" },
        { tex: String.raw`\mu`, key: "xylophone_mu", unit: "kg/m" },
        { tex: "b", key: "xylophone_b", unit: "m" },
        { tex: "t", key: "xylophone_t", unit: "m" },
        { tex: String.raw`\rho`, key: "density", unit: "kg/m³" },
      ],
    },
    second: {
      tex: String.raw`\frac{f_2}{f_1} = \left(\frac{\beta_2 L}{\beta_1 L}\right)^2 = \left(\frac{2.49975}{1.50562}\right)^2`,
      symbols: [
        { tex: "f_n", key: "xylophone_fn", unit: "Hz" },
        { tex: String.raw`\beta_n L`, key: "xylophone_betaL" },
      ],
    },
    third: {
      tex: String.raw`\frac{f_3}{f_1} = \left(\frac{\beta_3 L}{\beta_1 L}\right)^2 = \left(\frac{3.50001}{1.50562}\right)^2`,
      symbols: [
        { tex: "f_n", key: "xylophone_fn", unit: "Hz" },
        { tex: String.raw`\beta_n L`, key: "xylophone_betaL" },
      ],
    },
    node: {
      tex: String.raw`\frac{x_1}{L} = 0.224`,
      symbols: [
        { tex: "x_1", key: "xylophone_x1", unit: "m" },
        { tex: "L", key: "xylophone_L", unit: "m" },
      ],
    },
    cut: {
      tex: String.raw`\frac{f_{\text{arch}}}{f_{\text{rect}}} = \frac{481.6\ \text{Hz}}{925.2\ \text{Hz}}, \qquad c = \frac{2\sqrt{2 R\,d' - d'^2}}{L} = \frac{2\sqrt{2 \cdot 500 \cdot 10 - 10^2}\ \text{mm}}{300\ \text{mm}}`,
      symbols: [
        { tex: String.raw`f_{\text{arch}}`, key: "xylophone_farch", unit: "Hz" },
        { tex: String.raw`f_{\text{rect}}`, key: "xylophone_frect", unit: "Hz" },
        { tex: "c", key: "xylophone_c" },
        { tex: "R", key: "xylophone_R", unit: "m" },
        { tex: "d'", key: "xylophone_dd", unit: "m" },
        { tex: "L", key: "xylophone_L", unit: "m" },
      ],
    },
    rolling: {
      tex: String.raw`v = \sqrt{2\,a\,s}, \qquad a = \frac{g\,\sin\theta}{1 + (r_g/r)^2}, \qquad \left(\frac{r_g}{r}\right)^2 = \frac{2}{5}`,
      symbols: [
        { tex: "v", key: "xylophone_v", unit: "m/s" },
        { tex: "a", key: "xylophone_a", unit: "m/s²" },
        { tex: "s", key: "xylophone_s", unit: "m" },
        G,
        { tex: String.raw`\theta`, key: "xylophone_theta", unit: "°" },
        { tex: "r_g/r", key: "xylophone_rg" },
      ],
    },
  },
  cloud: {
    flux: {
      tex: String.raw`\bar N = I\,A\,t = 1\ \text{cm}^{-2}\,\text{min}^{-1} \cdot (20\ \text{cm})^2 \cdot 1\ \text{min}, \qquad \sigma_N = \sqrt{\bar N}`,
      symbols: [
        { tex: String.raw`\bar N`, key: "cloud_N" },
        { tex: "I", key: "cloud_I", unit: "1/(cm²·min)" },
        { tex: "A", key: "cloud_A", unit: "cm²" },
        { tex: "t", key: "cloud_t", unit: "min" },
        { tex: String.raw`\sigma_N`, key: "cloud_sigma" },
      ],
    },
    decay_length: {
      tex: String.raw`\lambda = \beta\gamma\,c\,\tau = \sqrt{\left(\frac{E}{mc^2}\right)^2 - 1}\; c\,\tau, \qquad E = 2.4\ \text{GeV}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "cloud_lambda", unit: "m" },
        { tex: "E", key: "cloud_E", unit: "MeV" },
        { tex: "mc^2", key: "cloud_m", unit: "MeV" },
        { tex: String.raw`\tau`, key: "cloud_tau", unit: "s" },
        { tex: "c", key: "cloud_c", unit: "m/s" },
      ],
    },
    dilation: {
      tex: String.raw`\frac{t}{\tau'} = \frac{\beta\gamma_0 - \beta\gamma_1}{\operatorname{arcosh}\gamma_0 - \operatorname{arcosh}\gamma_1}, \qquad \gamma = \frac{1}{\sqrt{1 - \beta^2}}, \quad \beta_0 = 0.9952,\ \beta_1 = 0.9889`,
      symbols: [
        { tex: "t", key: "cloud_lab", unit: "s" },
        { tex: String.raw`\tau'`, key: "cloud_proper", unit: "s" },
        { tex: String.raw`\gamma_0, \gamma_1`, key: "cloud_g01" },
        { tex: String.raw`\beta_0, \beta_1`, key: "cloud_b01" },
      ],
    },
    sea_level: {
      tex: String.raw`N_1 = N_0\,e^{-\tau'/\tau}, \qquad \tau' = \frac{L\,(\operatorname{arcosh}\gamma_0 - \operatorname{arcosh}\gamma_1)}{(\gamma_0 - \gamma_1)\,c}, \qquad N_0 = 563\ \text{h}^{-1},\ L = 1917\ \text{m}`,
      symbols: [
        { tex: "N_0, N_1", key: "cloud_N01", unit: "1/h" },
        { tex: String.raw`\tau'`, key: "cloud_proper", unit: "s" },
        { tex: String.raw`\tau`, key: "cloud_tau", unit: "s" },
        { tex: "L", key: "cloud_L", unit: "m" },
        { tex: String.raw`\gamma_0, \gamma_1`, key: "cloud_g01" },
      ],
    },
    alpha_range: {
      tex: String.raw`R_G = 0.325\ \text{cm}\cdot\left(\frac{E}{\text{MeV}}\right)^{3/2}, \qquad R_A = \frac{R_\rho}{\rho} = \frac{5.048\cdot 10^{-3}\ \text{g/cm}^2}{1.2250\cdot 10^{-3}\ \text{g/cm}^3}`,
      symbols: [
        { tex: "R_G", key: "cloud_RG", unit: "cm" },
        { tex: "R_A", key: "cloud_RA", unit: "cm" },
        { tex: "E", key: "cloud_Ea", unit: "MeV" },
        { tex: String.raw`R_\rho`, key: "cloud_Rrho", unit: "g/cm²" },
        { tex: String.raw`\rho`, key: "cloud_rho", unit: "g/cm³" },
      ],
    },
    latent_heat: {
      tex: String.raw`\frac{dp}{dT} = \frac{p\,L}{R\,T^2} \quad\Rightarrow\quad L = R\,T^2 \ln 10\,\frac{B}{(C + \vartheta)^2}, \qquad \vartheta = 25\ ^\circ\text{C}`,
      symbols: [
        { tex: "p", key: "cloud_p", unit: "Pa" },
        { tex: "T", key: "cloud_T", unit: "K" },
        { tex: "L", key: "cloud_Lv", unit: "J/mol" },
        { tex: "R", key: "cloud_gas", unit: "J/(mol·K)" },
        { tex: "B, C", key: "cloud_BC" },
        { tex: String.raw`\vartheta`, key: "cloud_theta", unit: "°C" },
      ],
    },
  },
  penrose: {
    sun_five: {
      tex: String.raw`\frac{k_5}{d_5} = \frac{10\,F_{11}}{10\,F_{10}} = \frac{890}{550} = \frac{89}{55}, \qquad \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}^{n} = \begin{pmatrix} F_{2n+1} & F_{2n} \\ F_{2n} & F_{2n-1} \end{pmatrix}`,
      symbols: [
        { tex: "k_n", key: "penrose_kn" },
        { tex: "d_n", key: "penrose_dn" },
        { tex: "F_j", key: "penrose_F" },
      ],
    },
    star_five: {
      tex: String.raw`\frac{k_5}{d_5} = \frac{10\,F_{10}}{10\,F_{9}} = \frac{550}{340} = \frac{55}{34}`,
      symbols: [
        { tex: "k_n", key: "penrose_kn" },
        { tex: "d_n", key: "penrose_dn" },
        { tex: "F_j", key: "penrose_F" },
      ],
    },
    golden: {
      tex: String.raw`\frac{k}{d} = \frac{N_T + N_t}{N_T} = 1 + \frac{1}{\tau} = \tau, \qquad \frac{N_T}{N_t} = \tau`,
      symbols: [
        { tex: "k", key: "penrose_k" },
        { tex: "d", key: "penrose_d" },
        { tex: "N_T", key: "penrose_thick" },
        { tex: "N_t", key: "penrose_thin" },
        { tex: String.raw`\tau`, key: "penrose_tau" },
      ],
    },
    area: {
      tex: String.raw`\frac{A_K}{A_D} = \varphi = \frac{1 + \sqrt{5}}{2}`,
      symbols: [
        { tex: "A_K", key: "penrose_AK" },
        { tex: "A_D", key: "penrose_AD" },
        { tex: String.raw`\varphi`, key: "penrose_phi" },
      ],
    },
    seven: {
      tex: String.raw`\sum_i \alpha_i = 360^\circ, \qquad N = 7`,
      symbols: [
        { tex: String.raw`\alpha_i`, key: "penrose_alpha", unit: "°" },
        { tex: "N", key: "penrose_ways" },
      ],
    },
    ace: {
      tex: String.raw`\frac{N_a}{N_k} = 1`,
      symbols: [
        { tex: "N_k", key: "penrose_notches" },
        { tex: "N_a", key: "penrose_filled" },
      ],
    },
  },
  conics: {
    circle: {
      tex: String.raw`r = p = s_z\tan\alpha, \qquad s_z = D\sin\beta = 1\ \text{m}\cdot\sin 90^\circ, \quad \alpha = 30^\circ`,
      symbols: [
        { tex: "r", key: "conics_r", unit: "m" },
        { tex: "p", key: "conics_p", unit: "m" },
        { tex: "s_z", key: "conics_sz", unit: "m" },
        { tex: "D", key: "conics_D", unit: "m" },
        { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
      ],
    },
    eccentricity: {
      tex: String.raw`\varepsilon = \frac{|PF|}{|Pl|} = \frac{\cos\beta}{\cos\alpha} = \frac{\cos 60^\circ}{\cos 30^\circ}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "conics_eps" },
        { tex: "|PF|", key: "conics_PF", unit: "m" },
        { tex: "|Pl|", key: "conics_Pl", unit: "m" },
        { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
      ],
    },
    focal_sum: {
      tex: String.raw`|PF_1| + |PF_2| = 2a = x_1 - x_2 = \frac{2\,s_z\cos\alpha\sin\alpha}{\cos^2\alpha - \cos^2\beta}, \qquad s_z = D\sin\beta`,
      symbols: [
        { tex: "|PF_1|, |PF_2|", key: "conics_PF", unit: "m" },
        { tex: "a", key: "conics_a", unit: "m" },
        { tex: "x_1, x_2", key: "conics_x12", unit: "m" },
        { tex: "s_z", key: "conics_sz", unit: "m" },
        { tex: "D", key: "conics_D", unit: "m" },
        { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
      ],
    },
    parabola_vertex: {
      tex: String.raw`x_S = \frac{s_z}{\tan 2\alpha}, \qquad u_S = x_S - D\cos\beta, \qquad s_z = D\sin\beta, \quad \beta = \alpha = 30^\circ`,
      symbols: [
        { tex: "x_S", key: "conics_xS", unit: "m" },
        { tex: "u_S", key: "conics_uS", unit: "m" },
        { tex: "s_z", key: "conics_sz", unit: "m" },
        { tex: "D", key: "conics_D", unit: "m" },
        { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
      ],
    },
    parabola_focus: {
      tex: String.raw`u_F - u_S = \frac{p}{2} = \frac{s_z\tan\alpha}{2}, \qquad s_z = D\sin 30^\circ`,
      symbols: [
        { tex: "u_F", key: "conics_uF", unit: "m" },
        { tex: "u_S", key: "conics_uS", unit: "m" },
        { tex: "p", key: "conics_p", unit: "m" },
        { tex: "s_z", key: "conics_sz", unit: "m" },
        { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
      ],
    },
    hyperbola: {
      tex: String.raw`\bigl|\,|PF_1| - |PF_2|\,\bigr| = 2a = |x_1 - x_2| = \frac{2\,s_z\cos\alpha\sin\alpha}{|\cos^2\alpha - \cos^2\beta|}, \qquad s_z = D\sin 20^\circ`,
      symbols: [
        { tex: "|PF_1|, |PF_2|", key: "conics_PF", unit: "m" },
        { tex: "a", key: "conics_a", unit: "m" },
        { tex: "x_1, x_2", key: "conics_x12", unit: "m" },
        { tex: "s_z", key: "conics_sz", unit: "m" },
        { tex: "D", key: "conics_D", unit: "m" },
        { tex: String.raw`\alpha`, key: "conics_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "conics_beta", unit: "°" },
      ],
    },
  },
  triangles: {
    parallel: {
      tex: String.raw`\frac{a'}{s} = \frac{d}{H}, \qquad a' = 0.40\ \text{m}\cdot\frac{1\ \text{m}}{2\ \text{m}}`,
      symbols: [
        { tex: "a'", key: "tri_cut", unit: "m" },
        { tex: "s", key: "tri_side", unit: "m" },
        { tex: "d", key: "tri_d", unit: "m" },
        { tex: "H", key: "tri_H", unit: "m" },
      ],
    },
    grunert: {
      tex: String.raw`A_4 v^4 + A_3 v^3 + A_2 v^2 + A_1 v + A_0 = 0, \quad u = \frac{(K - 1)\,v^2 - 2K\cos\beta\,v + 1 + K}{2\,(\cos\gamma - v\cos\alpha)}, \quad s_1^2 = \frac{b^2}{1 + v^2 - 2v\cos\beta}, \quad K = \frac{a^2 - c^2}{b^2}`,
      symbols: [
        { tex: "u, v", key: "tri_uv" },
        { tex: "A_0 \\ldots A_4", key: "tri_A" },
        { tex: "K", key: "tri_K" },
        { tex: "s_1", key: "tri_s1", unit: "m" },
        { tex: "a, b, c", key: "tri_abc", unit: "m" },
        { tex: String.raw`\alpha, \beta, \gamma`, key: "tri_angles", unit: "°" },
      ],
    },
    two_poses: {
      tex: String.raw`N = \#\bigl\{v > 0 : A_4 v^4 + A_3 v^3 + A_2 v^2 + A_1 v + A_0 = 0,\ 0 < s_1, s_2, s_3 \le \ell\bigr\}`,
      symbols: [
        { tex: "N", key: "tri_N" },
        { tex: "v", key: "tri_uv" },
        { tex: "A_0 \\ldots A_4", key: "tri_A" },
        { tex: "s_1, s_2, s_3", key: "tri_s", unit: "m" },
        { tex: String.raw`\ell`, key: "tri_ell", unit: "m" },
      ],
    },
    four_poses: {
      tex: String.raw`s_2 = s_3 = \ell: \quad s_1^2 - 2\ell\cos\theta\, s_1 - \ell^2\,(1 - 2\cos\theta) = 0 \;\Rightarrow\; s_1 = \ell \ \text{or}\ s_1 = (2\cos\theta - 1)\,\ell`,
      symbols: [
        { tex: "s_1, s_2, s_3", key: "tri_s", unit: "m" },
        { tex: String.raw`\ell`, key: "tri_ell", unit: "m" },
        { tex: String.raw`\theta`, key: "tri_theta", unit: "°" },
      ],
    },
    cross_ratio: {
      tex: String.raw`(A', B'; M', Q') = (A, B; M, Q) = \frac{\overline{AM}\cdot\overline{BQ}}{\overline{BM}\cdot\overline{AQ}} = \frac{\tfrac12\cdot(-\tfrac34)}{(-\tfrac12)\cdot\tfrac14} = 3`,
      symbols: [
        { tex: "A, B", key: "tri_AB" },
        { tex: "M, Q", key: "tri_MQ" },
        { tex: "A', B', M', Q'", key: "tri_primes" },
        { tex: String.raw`\overline{AM}, \ldots`, key: "tri_signed", unit: "m" },
      ],
    },
    midpoint: {
      tex: String.raw`t' = \frac{z_B}{z_A + z_B} = \frac{s_B}{s_A + s_B}, \qquad z = s\,\frac{H}{\ell}`,
      symbols: [
        { tex: "t'", key: "tri_t" },
        { tex: "z_A, z_B", key: "tri_z", unit: "m" },
        { tex: "s_A, s_B", key: "tri_sAB", unit: "m" },
        { tex: "H", key: "tri_H", unit: "m" },
        { tex: String.raw`\ell`, key: "tri_ell", unit: "m" },
      ],
    },
  },
  chain: {
    steady: {
      tex: String.raw`\frac{h_2}{h_1} = \frac{\alpha}{1 - \alpha - \beta}, \qquad h_1 = 1\ \text{m}, \quad \alpha = 0.12, \quad \beta = 0.11`,
      symbols: [
        { tex: "h_2", key: "chain_h2", unit: "m" },
        { tex: "h_1", key: "chain_h1", unit: "m" },
        { tex: String.raw`\alpha`, key: "chain_alpha" },
        { tex: String.raw`\beta`, key: "chain_beta" },
      ],
    },
    speed: {
      tex: String.raw`v^2 = \frac{h_1\,g}{1 - \alpha - \beta}, \qquad h_1 = 1.8\ \text{m}, \quad \alpha = 0.12, \quad \beta = 0.11`,
      symbols: [
        { tex: "v", key: "chain_v", unit: "m/s" },
        { tex: "h_1", key: "chain_h1", unit: "m" },
        G,
        { tex: String.raw`\alpha`, key: "chain_alpha" },
        { tex: String.raw`\beta`, key: "chain_beta" },
      ],
    },
    classical: {
      tex: String.raw`\frac{KE}{PE} = \frac{\tfrac12 v^2}{g\,h_1} = \frac{1}{2\,(1 - \alpha - \beta)}, \qquad \alpha = \beta = 0`,
      symbols: [
        { tex: String.raw`KE/PE`, key: "chain_energy" },
        { tex: "v", key: "chain_v", unit: "m/s" },
        G,
        { tex: "h_1", key: "chain_h1", unit: "m" },
        { tex: String.raw`\alpha`, key: "chain_alpha" },
        { tex: String.raw`\beta`, key: "chain_beta" },
      ],
    },
    three_beads: {
      tex: String.raw`\alpha = \tfrac12\left(1 - \frac{I}{\tfrac14\,m b^2}\right), \quad I = 2\cdot\frac{m}{3}\left(\frac{b}{2}\right)^2 = \frac{m b^2}{6}, \qquad h_2 = h_1\,\frac{\alpha}{1 - \alpha}`,
      symbols: [
        { tex: String.raw`\alpha`, key: "chain_alpha" },
        { tex: "I", key: "chain_I", unit: "kg·m²" },
        { tex: "m", key: "chain_mass", unit: "kg" },
        { tex: "b", key: "chain_b", unit: "m" },
        { tex: "h_2", key: "chain_h2", unit: "m" },
        { tex: "h_1", key: "chain_h1", unit: "m" },
      ],
    },
    linear_fit: {
      tex: String.raw`h_2 = 0.14\,h_1, \qquad h_1 = 1\ \text{m}`,
      symbols: [
        { tex: "h_2", key: "chain_h2", unit: "m" },
        { tex: "h_1", key: "chain_h1", unit: "m" },
      ],
    },
    measured_speed: {
      tex: String.raw`\frac{V}{V_\text{free-fall}} = 0.69 \pm 0.03, \qquad V_\text{free-fall} = \sqrt{2 g\,h_\text{below}}, \quad h_\text{below} = 2.35\ \text{m}, \quad \frac{h_\text{above}}{h_\text{below}} = 0.12`,
      symbols: [
        { tex: "V", key: "chain_V", unit: "m/s" },
        { tex: String.raw`V_\text{free-fall}`, key: "chain_free_fall", unit: "m/s" },
        G,
        { tex: String.raw`h_\text{below}`, key: "chain_h1", unit: "m" },
        { tex: String.raw`h_\text{above}`, key: "chain_h2", unit: "m" },
      ],
    },
  },
  graphite: {
    push: {
      tex: String.raw`F_f = \frac{3\mu_0\,M^2\,|\chi|}{4\pi\,D^4}, \qquad D = 2a = s, \qquad M = \frac{B_r\,s^3}{\mu_0}, \qquad \frac{\mu - 1}{\mu + 1} \approx \frac{\chi}{2}`,
      symbols: [
        { tex: "F_f", key: "graphite_Ff", unit: "N" },
        { tex: String.raw`\mu_0`, key: "graphite_mu0", unit: "N/A²" },
        { tex: "M", key: "graphite_M", unit: "A·m²" },
        { tex: String.raw`\chi`, key: "graphite_chi" },
        { tex: String.raw`\mu`, key: "graphite_mu" },
        { tex: "D", key: "graphite_D", unit: "m" },
        { tex: "a", key: "graphite_a", unit: "m" },
        { tex: "s", key: "graphite_s", unit: "m" },
        { tex: "B_r", key: "graphite_Br", unit: "T" },
      ],
    },
    lift_off: {
      tex: String.raw`-M\,B'\!\left(h - \tfrac{s}{2}\right) + F_f\!\left(\tfrac{s}{2}\right) = m\,g, \qquad B(H) = \frac{B_R}{2}\left[\frac{H + l}{\sqrt{(H + l)^2 + R_o^2}} - \frac{H}{\sqrt{H^2 + R_o^2}}\right] - \left(R_o \to R_i\right)`,
      symbols: [
        { tex: "M", key: "graphite_M", unit: "A·m²" },
        { tex: "B, B'", key: "graphite_B", unit: "T, T/m" },
        { tex: "H", key: "graphite_H", unit: "m" },
        { tex: "h", key: "graphite_h", unit: "m" },
        { tex: "s", key: "graphite_s", unit: "m" },
        { tex: "F_f", key: "graphite_Ff", unit: "N" },
        { tex: "m", key: "graphite_m", unit: "kg" },
        G,
        { tex: "B_R", key: "graphite_BR", unit: "T" },
        { tex: "l", key: "graphite_l", unit: "m" },
        { tex: "R_o, R_i", key: "graphite_R", unit: "m" },
      ],
    },
    window: {
      tex: String.raw`F(a) = -M\,B'(h - a) + F_f(a) - m\,g, \qquad h_\uparrow:\ F\!\left(\tfrac{s}{2}\right) = 0, \qquad h_\downarrow:\ \min_a F(a) = 0, \qquad w = h_\uparrow - h_\downarrow`,
      symbols: [
        { tex: "F", key: "graphite_F", unit: "N" },
        { tex: "a", key: "graphite_a", unit: "m" },
        { tex: "h", key: "graphite_h", unit: "m" },
        { tex: String.raw`h_\uparrow`, key: "graphite_hup", unit: "m" },
        { tex: String.raw`h_\downarrow`, key: "graphite_hdown", unit: "m" },
        { tex: "w", key: "graphite_w", unit: "m" },
      ],
    },
    bounce: {
      tex: String.raw`f = \frac{1}{2\pi}\sqrt{\frac{1}{m}\left(\frac{6\mu_0\,M^2\,|\chi|}{\pi\,D^5} - M\,B''\right)}, \qquad D = 2a`,
      symbols: [
        { tex: "f", key: "graphite_f", unit: "Hz" },
        { tex: "m", key: "graphite_m", unit: "kg" },
        { tex: "M", key: "graphite_M", unit: "A·m²" },
        { tex: "D", key: "graphite_D", unit: "m" },
        { tex: "B''", key: "graphite_B2", unit: "T/m²" },
      ],
    },
    earnshaw: {
      tex: String.raw`C_z = C_r = 0:\quad K_v = -\tfrac12\,M\,B'', \qquad K_h = \tfrac14\,M\left(B'' - \frac{B'^2}{2B}\right) > 0 \ \Rightarrow\ K_v < 0`,
      symbols: [
        { tex: "C_z, C_r", key: "graphite_C" },
        { tex: "K_v, K_h", key: "graphite_K", unit: "N/m" },
        { tex: "M", key: "graphite_M", unit: "A·m²" },
        { tex: "B, B', B''", key: "graphite_B012", unit: "T, T/m, T/m²" },
      ],
    },
    frog: {
      tex: String.raw`B\,B' = -\frac{\mu_0\,\rho\,g}{|\chi|}, \qquad \chi = -8.8\cdot 10^{-6}, \quad \rho = 1000\ \text{kg/m}^3`,
      symbols: [
        { tex: "B, B'", key: "graphite_B", unit: "T, T/m" },
        { tex: String.raw`\mu_0`, key: "graphite_mu0", unit: "N/A²" },
        { tex: String.raw`\rho`, key: "graphite_rho", unit: "kg/m³" },
        G,
        { tex: String.raw`\chi`, key: "graphite_chi" },
      ],
    },
  },
  vortex: {
    onset: {
      tex: String.raw`U_c = \frac{Re_c\,\nu}{D} = \frac{47 \cdot \nu}{0.02\ \text{m}}, \qquad \nu = \frac{\mu}{\rho} = \frac{0.04914\ \text{Pa·s}}{918.8\ \text{kg/m}^3}`,
      symbols: [
        { tex: "U_c", key: "vortex_Uc", unit: "cm/s" },
        { tex: "Re_c", key: "vortex_Rec" },
        { tex: String.raw`\nu`, key: "vortex_nu", unit: "m²/s" },
        { tex: "D", key: "vortex_D", unit: "m" },
        { tex: String.raw`\mu`, key: "vortex_mu", unit: "Pa·s" },
        { tex: String.raw`\rho`, key: "vortex_rho", unit: "kg/m³" },
      ],
    },
    eddies: {
      tex: String.raw`\frac{L}{D} = 2.28\,\frac{Re - Re_s}{40 - Re_s}, \qquad Re_s = 6.29, \qquad Re = 20`,
      symbols: [
        { tex: "L", key: "vortex_L", unit: "m" },
        { tex: "D", key: "vortex_D", unit: "m" },
        { tex: "Re", key: "vortex_Re" },
        { tex: "Re_s", key: "vortex_Res" },
      ],
    },
    stable: {
      tex: String.raw`f = \frac{F\,\nu}{d^2}, \qquad F = 0.212\,R - 4.5, \qquad R = \frac{U\,d}{\nu} = \frac{0.2\ \text{m/s} \cdot 0.02\ \text{m}}{\nu}`,
      symbols: [
        { tex: "f", key: "vortex_f", unit: "Hz" },
        { tex: "F", key: "vortex_F" },
        { tex: "R", key: "vortex_R" },
        { tex: "U", key: "vortex_U", unit: "m/s" },
        { tex: "d", key: "vortex_d", unit: "m" },
        { tex: String.raw`\nu`, key: "vortex_nu", unit: "m²/s" },
      ],
    },
    question: {
      tex: String.raw`f = \frac{F\,\nu}{d^2}, \qquad F = 0.212\,R - 2.7, \qquad R = \frac{U\,d}{\nu} = \frac{0.05\ \text{m/s} \cdot 0.02\ \text{m}}{1.0034 \cdot 10^{-6}\ \text{m}^2/\text{s}}`,
      symbols: [
        { tex: "f", key: "vortex_f", unit: "Hz" },
        { tex: "F", key: "vortex_F" },
        { tex: "R", key: "vortex_R" },
        { tex: "U", key: "vortex_U", unit: "m/s" },
        { tex: "d", key: "vortex_d", unit: "m" },
        { tex: String.raw`\nu`, key: "vortex_nu", unit: "m²/s" },
      ],
    },
    spread: {
      tex: String.raw`St = \frac{f\,d}{U} = 0.198\left(1 - \frac{19.7}{Re_d}\right) = 0.198\left(1 - \frac{19.7}{996.6}\right)`,
      symbols: [
        { tex: "St", key: "vortex_St" },
        { tex: "f", key: "vortex_f", unit: "Hz" },
        { tex: "d", key: "vortex_d", unit: "m" },
        { tex: "U", key: "vortex_U", unit: "m/s" },
        { tex: "Re_d", key: "vortex_Re" },
      ],
    },
    circulation: {
      tex: String.raw`\frac{v_{st}}{U} = 1 - \frac{\kappa}{2U\lambda}\,\tanh\frac{\pi h}{\lambda} \;\Rightarrow\; \kappa = \frac{2U\lambda\,(1 - c)}{\tanh(0.281\,\pi)}, \qquad \lambda = \frac{v_{st}}{f} = \frac{c\,U}{f}, \qquad c = 0.81`,
      symbols: [
        { tex: "v_{st}", key: "vortex_vst", unit: "m/s" },
        { tex: "U", key: "vortex_U", unit: "m/s" },
        { tex: String.raw`\kappa`, key: "vortex_kappa", unit: "cm²/s" },
        { tex: String.raw`\lambda`, key: "vortex_lambda", unit: "m" },
        { tex: "h", key: "vortex_h", unit: "m" },
        { tex: "c", key: "vortex_c" },
        { tex: "f", key: "vortex_f", unit: "Hz" },
      ],
    },
  },
  differential: {
    twice: {
      tex: String.raw`\begin{gathered} \omega_K = \frac{\omega_L + \omega_R}{2} \\ \omega_R = 0 \ \Rightarrow\ \omega_L = 2\,\omega_K \end{gathered}`,
      symbols: [
        { tex: String.raw`\omega_K`, key: "differential_omega_K", unit: "rad/s" },
        { tex: String.raw`\omega_L, \omega_R`, key: "differential_omega_lr", unit: "rad/s" },
      ],
    },
    inner: {
      tex: String.raw`\tan\varphi_i = \frac{l}{r - w/2}`,
      symbols: [
        { tex: String.raw`\varphi_i`, key: "differential_phi_i", unit: "rad" },
        { tex: "l", key: "differential_l", unit: "m" },
        { tex: "r", key: "differential_r", unit: "m" },
        { tex: "w", key: "differential_w", unit: "m" },
      ],
    },
    circle: {
      tex: String.raw`D = 2\left(\frac{l}{\sin\varphi_o} + \frac{b}{2}\right)`,
      symbols: [
        { tex: "D", key: "differential_D", unit: "m" },
        { tex: "l", key: "differential_l", unit: "m" },
        { tex: String.raw`\varphi_o`, key: "differential_phi_o", unit: "rad" },
        { tex: "b", key: "differential_b", unit: "m" },
      ],
    },
    extra: {
      tex: String.raw`\begin{gathered} \Delta s = 2\pi\left(r + \tfrac{w}{2}\right) - 2\pi\left(r - \tfrac{w}{2}\right) \\ = 2\pi w \end{gathered}`,
      symbols: [
        { tex: String.raw`\Delta s`, key: "differential_ds", unit: "m" },
        { tex: "r", key: "differential_r", unit: "m" },
        { tex: "w", key: "differential_w", unit: "m" },
      ],
    },
    seventy: {
      tex: String.raw`M_L = M_R = 70\ \text{N·m}`,
      symbols: [{ tex: "M_L, M_R", key: "differential_M", unit: "N·m" }],
    },
    locked: {
      tex: String.raw`\begin{gathered} (\mu_L + \mu_R)\,N = m g \sin\theta \\ N = \tfrac14\,m g \cos\theta \\ \Rightarrow\ \tan\theta = \tfrac14(\mu_L + \mu_R) \end{gathered}`,
      symbols: [
        { tex: String.raw`\mu_L, \mu_R`, key: "differential_mu" },
        { tex: "N", key: "differential_N", unit: "N" },
        { tex: "m", key: "differential_m", unit: "kg" },
        { tex: "g", key: "differential_g", unit: "m/s²" },
        { tex: String.raw`\theta`, key: "differential_theta", unit: "rad" },
      ],
    },
  },
  afterimage: {
    orange: {
      tex: String.raw`h = h(a_L, a_M, a_S) \approx 240.3^\circ \pm 2\,\%`,
      symbols: AFTERIMAGE_HUE,
    },
    blue: {
      tex: String.raw`h = h(a_L, a_M, a_S) \approx 48.6^\circ \pm 10\,\%`,
      symbols: AFTERIMAGE_HUE,
    },
    all_hues: {
      tex: String.raw`r = \frac{\sum_k (x_k - \bar{x})(y_k - \bar{y})}{\sqrt{\sum_k (x_k - \bar{x})^2 \sum_k (y_k - \bar{y})^2}}`,
      symbols: [
        { tex: "r", key: "afterimage_r" },
        { tex: "x_k", key: "afterimage_x", unit: "°" },
        { tex: "y_k", key: "afterimage_y", unit: "°" },
      ],
    },
    blue_cones: {
      tex: String.raw`a_S = \frac{1}{1 + \frac{30}{71}\left(1 - e^{-t/\tau}\right)(i_S - 1)}`,
      symbols: [
        { tex: "a_S", key: "afterimage_aS" },
        { tex: "i_S", key: "afterimage_i" },
        { tex: "t", key: "afterimage_t", unit: "s" },
        { tex: String.raw`\tau`, key: "afterimage_tau", unit: "s" },
      ],
    },
    build_up: {
      tex: String.raw`1 - e^{-t/\tau} = 1 - e^{-20/6} = 96.4\,\%`,
      symbols: [
        { tex: "t", key: "afterimage_t", unit: "s" },
        { tex: String.raw`\tau`, key: "afterimage_tau", unit: "s" },
      ],
    },
    wall: {
      tex: String.raw`\frac{B}{b} = \frac{D}{d} = \frac{2\ \text{m}}{0.5\ \text{m}} = 4`,
      symbols: [
        { tex: "B", key: "afterimage_B", unit: "m" },
        { tex: "b", key: "afterimage_b", unit: "m" },
        { tex: "D", key: "afterimage_D", unit: "m" },
        { tex: "d", key: "afterimage_d", unit: "m" },
      ],
    },
  },
  magdeburg: {
    full_vacuum: {
      tex: String.raw`F = P_0\,\pi r^2, \qquad P_0 = 101\,325\ \text{Pa}, \quad r = 0.25\ \text{m}`,
      symbols: [
        { tex: "F", key: "magdeburg_F", unit: "N" },
        { tex: "P_0", key: "magdeburg_P0", unit: "Pa" },
        { tex: "r", key: "magdeburg_r", unit: "m" },
      ],
    },
    forty_two: {
      tex: String.raw`F = (p_0 - p)\,\pi r^2, \qquad p_0 = 0.1\ \text{MPa}, \quad p = 0, \quad r = 0.21\ \text{m}`,
      symbols: [
        { tex: "F", key: "magdeburg_F", unit: "N" },
        { tex: "p_0", key: "magdeburg_p0", unit: "Pa" },
        { tex: "p", key: "magdeburg_p", unit: "Pa" },
        { tex: "r", key: "magdeburg_r", unit: "m" },
      ],
    },
    boyle: {
      tex: String.raw`p_1 V_1 = p_2 V_2 \ \Rightarrow\ p_n = p_0\left(\frac{V}{V + v}\right)^{n}, \qquad V = 65.45\ \text{L}, \quad v = 2\ \text{L}, \quad n = 77`,
      symbols: [
        { tex: "p_n", key: "magdeburg_pn", unit: "Pa" },
        { tex: "p_0", key: "magdeburg_p0", unit: "Pa" },
        { tex: "V", key: "magdeburg_V", unit: "L" },
        { tex: "v", key: "magdeburg_v", unit: "L" },
        { tex: "n", key: "magdeburg_n" },
      ],
    },
    end_pressure: {
      tex: String.raw`p^* = p_0\,\frac{d}{d + v}, \qquad p_0 = 101\,325\ \text{Pa}, \quad d = 0.02\ \text{L}, \quad v = 2\ \text{L}`,
      symbols: [
        { tex: "p^*", key: "magdeburg_pstar", unit: "Pa" },
        { tex: "p_0", key: "magdeburg_p0", unit: "Pa" },
        { tex: "d", key: "magdeburg_d", unit: "L" },
        { tex: "v", key: "magdeburg_v", unit: "L" },
      ],
    },
    one_team: {
      tex: String.raw`S = N\,F_H, \qquad N = 8, \quad F_H = 180\ \text{lbf} = 180 \cdot 0.45359237\ \text{kg} \cdot 9.80665\ \text{m/s}^2`,
      symbols: [
        { tex: "S", key: "magdeburg_S", unit: "N" },
        { tex: "N", key: "magdeburg_N" },
        { tex: "F_H", key: "magdeburg_FH", unit: "N" },
      ],
    },
    saentis: {
      tex: String.raw`P = P_b\left(\frac{T_b}{T_b + L\,H}\right)^{g_0 M/(R^* L)}, \qquad H = 2502\ \text{m}`,
      symbols: [
        { tex: "P", key: "magdeburg_P", unit: "Pa" },
        { tex: "P_b", key: "magdeburg_Pb", unit: "Pa" },
        { tex: "T_b", key: "magdeburg_Tb", unit: "K" },
        { tex: "L", key: "magdeburg_L", unit: "K/m" },
        { tex: "H", key: "magdeburg_H", unit: "m" },
        { tex: "g_0", key: "magdeburg_g0", unit: "m/s²" },
        { tex: "M", key: "magdeburg_M", unit: "kg/kmol" },
        { tex: "R^*", key: "magdeburg_Rstar", unit: "J/(kmol·K)" },
      ],
    },
  },
  wire: {
    iapws: {
      tex: String.raw`\frac{p_\text{melt}}{p_t} = 1 + \sum_{i=1}^{3} a_i\left(1 - \theta^{b_i}\right), \quad \theta = \frac{T}{T_t}, \qquad \Delta T = T(p_0) - T(p_0 + \tau), \quad \tau = 6.243\ \text{bar}`,
      symbols: [
        { tex: String.raw`p_\text{melt}`, key: "wire_pmelt", unit: "Pa" },
        { tex: "p_t, T_t", key: "wire_triple" },
        { tex: "a_i, b_i", key: "wire_ab" },
        { tex: "T", key: "wire_T", unit: "K" },
        { tex: String.raw`\Delta T`, key: "wire_dT", unit: "K" },
        { tex: "p_0", key: "wire_p0", unit: "Pa" },
        { tex: String.raw`\tau`, key: "wire_tau", unit: "Pa" },
      ],
    },
    nye: {
      tex: String.raw`v = \frac{2k\,C_0\,f}{\pi a^2\,\ell\,\rho_i\,\mathcal{L}}, \quad k = \frac{k_c + k_i}{2}, \quad C_0 = \frac{T_m\,(\rho_w - \rho_i)}{\rho_i\,\rho_w\,\mathcal{L}}`,
      symbols: [
        { tex: "v", key: "wire_v", unit: "m/s" },
        { tex: "k", key: "wire_k", unit: "W/(m·K)" },
        { tex: "k_c, k_i", key: "wire_kci", unit: "W/(m·K)" },
        { tex: "C_0", key: "wire_C0", unit: "K/Pa" },
        { tex: "f", key: "wire_f", unit: "N" },
        { tex: "a", key: "wire_a", unit: "m" },
        { tex: String.raw`\ell`, key: "wire_ell", unit: "m" },
        { tex: String.raw`\rho_i, \rho_w`, key: "wire_rho", unit: "kg/m³" },
        { tex: String.raw`\mathcal{L}`, key: "wire_L", unit: "J/kg" },
        { tex: "T_m", key: "wire_Tm", unit: "K" },
      ],
    },
    copper_steel: {
      tex: String.raw`\frac{v_1}{v_2} = \frac{k_1 + k_i}{k_2 + k_i}, \qquad k_1 = 401, \quad k_2 = 14.4, \quad k_i = 2.22\ \text{W/(m·K)}`,
      symbols: [
        { tex: "v_1, v_2", key: "wire_v12", unit: "m/s" },
        { tex: "k_1, k_2", key: "wire_k12", unit: "W/(m·K)" },
        { tex: "k_i", key: "wire_ki", unit: "W/(m·K)" },
      ],
    },
    telford: {
      tex: String.raw`P = \frac{F}{2R\,l}, \qquad F = 2.1\ \text{kg} \cdot g, \quad 2R = 0.045\ \text{cm}, \quad l = 1.0\ \text{cm}`,
      symbols: [
        { tex: "P", key: "wire_P", unit: "Pa" },
        { tex: "F", key: "wire_F", unit: "N" },
        { tex: "R", key: "wire_R", unit: "m" },
        { tex: "l", key: "wire_ell", unit: "m" },
        G,
      ],
    },
    transition: {
      tex: String.raw`m = \frac{\tau\,\pi a\,\ell}{g}, \qquad \tau = 10^5\ \text{Pa}, \quad a = 0.25\ \text{mm}, \quad \ell = 0.1\ \text{m}`,
      symbols: [
        { tex: "m", key: "wire_m", unit: "kg" },
        { tex: String.raw`\tau`, key: "wire_tau", unit: "Pa" },
        { tex: "a", key: "wire_a", unit: "m" },
        { tex: String.raw`\ell`, key: "wire_ell", unit: "m" },
        G,
      ],
    },
  },
  drain: {
    lautrup: {
      tex: String.raw`L - h_0 = \frac{1}{g}\int_0^\infty \frac{v^2}{s}\,\mathrm{d}s = k\,\frac{\Omega^2 c^2}{g}, \quad k = \int_0^\infty \frac{\left(1 - e^{-s^2}\right)^2}{s^3}\,\mathrm{d}s = 0.693147, \quad c = 1\ \text{cm},\ \Omega = 63\ \text{s}^{-1}`,
      symbols: [
        { tex: "L - h_0", key: "drain_depth", unit: "m" },
        { tex: "k", key: "drain_k" },
        { tex: String.raw`\Omega`, key: "drain_Omega", unit: "1/s" },
        { tex: "c", key: "drain_c", unit: "m" },
        { tex: "v", key: "drain_v", unit: "m/s" },
        G,
      ],
    },
    surface: {
      tex: String.raw`h(r) = L - \frac{1}{g}\int_r^\infty \frac{v^2}{s}\,\mathrm{d}s, \quad v(s) = \frac{\Gamma}{2\pi s}\left(1 - e^{-a s^2/(2\nu_t)}\right), \quad r = 1\ \text{cm}`,
      symbols: [
        { tex: "h", key: "drain_h", unit: "m" },
        { tex: "L", key: "drain_L", unit: "m" },
        { tex: "v", key: "drain_v", unit: "m/s" },
        { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
        { tex: "a", key: "drain_a", unit: "1/s" },
        { tex: String.raw`\nu_t`, key: "drain_nut", unit: "m²/s" },
        { tex: "r, s", key: "drain_r", unit: "m" },
        G,
      ],
    },
    odgaard: {
      tex: String.raw`H_D = \frac{1}{g}\left(\frac{\Gamma}{2\pi}\right)^2 \int_0^\infty \left(1 - e^{-a r^2/(2\nu_t)}\right)^2 r^{-3}\,\mathrm{d}r, \quad a = \frac{2Q}{\pi D^2 H}, \quad \nu_t = \nu + k\,\Gamma`,
      symbols: [
        { tex: "H_D", key: "drain_HD", unit: "m" },
        { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
        { tex: "a", key: "drain_a", unit: "1/s" },
        { tex: String.raw`\nu_t`, key: "drain_nut", unit: "m²/s" },
        { tex: "Q", key: "drain_Q", unit: "m³/s" },
        { tex: "D", key: "drain_D", unit: "m" },
        { tex: "H", key: "drain_H", unit: "m" },
        { tex: String.raw`\nu`, key: "drain_nu", unit: "m²/s" },
        { tex: "k", key: "drain_kO" },
        { tex: "r", key: "drain_r", unit: "m" },
        G,
      ],
    },
    core: {
      tex: String.raw`V_\theta = \frac{\Gamma}{2\pi r}\left[1 - e^{-1.25\,r^2/r_c^2}\right] = \frac{\Gamma}{2\pi r}\left[1 - e^{-a r^2/(2\nu_t)}\right] \ \Rightarrow\ r_c = \sqrt{\frac{2.5\,\nu_t}{a}}`,
      symbols: [
        { tex: String.raw`V_\theta`, key: "drain_v", unit: "m/s" },
        { tex: "r_c", key: "drain_rc", unit: "m" },
        { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
        { tex: "a", key: "drain_a", unit: "1/s" },
        { tex: String.raw`\nu_t`, key: "drain_nut", unit: "m²/s" },
        { tex: "r", key: "drain_r", unit: "m" },
      ],
    },
    burgers: {
      tex: String.raw`v_\theta = \frac{\Gamma}{2\pi r}\left(1 - e^{-\alpha r^2/(2\nu)}\right), \quad \alpha = \frac{2Q}{\pi D^2 H}, \quad \nu \to \nu_t = \nu + k\,\Gamma, \quad r = 1\ \text{cm}`,
      symbols: [
        { tex: String.raw`v_\theta`, key: "drain_v", unit: "m/s" },
        { tex: String.raw`\alpha`, key: "drain_alpha", unit: "1/s" },
        { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
        { tex: String.raw`\nu, \nu_t`, key: "drain_nut", unit: "m²/s" },
        { tex: "Q", key: "drain_Q", unit: "m³/s" },
        { tex: "D", key: "drain_D", unit: "m" },
        { tex: "H", key: "drain_H", unit: "m" },
        { tex: "k", key: "drain_kO" },
        { tex: "r", key: "drain_r", unit: "m" },
      ],
    },
    bucket: {
      tex: String.raw`z(r) = \alpha r^2 + d, \quad \alpha = \frac{\omega^2}{2g}, \qquad z(R) - z(0) = \alpha R^2, \quad \omega = \frac{v_R}{R}`,
      symbols: [
        { tex: "z", key: "drain_z", unit: "m" },
        { tex: String.raw`\alpha`, key: "drain_alphaP", unit: "1/m" },
        { tex: "d", key: "drain_d", unit: "m" },
        { tex: String.raw`\omega`, key: "drain_omega", unit: "1/s" },
        { tex: "R", key: "drain_R", unit: "m" },
        { tex: "v_R", key: "drain_vR", unit: "m/s" },
        G,
      ],
    },
  },
  arcs: {
    range: {
      tex: String.raw`d = \frac{v^2 \sin 2\theta}{g}, \quad v = \sqrt{2 g h}, \qquad h = 1\ \text{m}, \quad \theta = 45^\circ`,
      symbols: [
        { tex: "d", key: "arcs_d", unit: "m" },
        { tex: "v", key: "arcs_v", unit: "m/s" },
        THETA,
        G,
        { tex: "h", key: "arcs_h", unit: "m" },
      ],
    },
    thicker: {
      tex: String.raw`\frac{r}{a} = \left(1 + \frac{2 g z}{U_0^2}\right)^{-1/4}, \quad z = -\frac{U_0^2 \sin^2\theta}{2g}, \qquad \theta = 45^\circ`,
      symbols: [
        { tex: "r", key: "arcs_r", unit: "m" },
        { tex: "a", key: "arcs_a", unit: "m" },
        { tex: "z", key: "arcs_z", unit: "m" },
        { tex: "U_0", key: "arcs_U0", unit: "m/s" },
        THETA,
        G,
      ],
    },
    sag: {
      tex: String.raw`(\bar x, \bar y) = \frac{1}{N}\sum_{k=1}^{N} \big(x(t_k), y(t_k)\big), \quad y(t) = v_0 t \sin\theta - \tfrac12 g t^2, \qquad s = y_\text{arc}(\bar x) - \bar y \approx \frac{g\,\Delta t^2}{24}, \quad N = 10\,000, \ \Delta t = 0.1\ \text{s}`,
      symbols: [
        { tex: String.raw`\bar x, \bar y`, key: "arcs_mean", unit: "m" },
        { tex: "N", key: "arcs_N" },
        { tex: "t_k", key: "arcs_tk", unit: "s" },
        { tex: "v_0", key: "arcs_v", unit: "m/s" },
        { tex: "s", key: "arcs_sag", unit: "m" },
        { tex: String.raw`\Delta t`, key: "arcs_dt", unit: "s" },
        THETA,
        G,
      ],
    },
    wavelength: {
      tex: String.raw`\omega^2 = \frac{\sigma k}{\rho a^2}\,\frac{I_1(ka)}{I_0(ka)}\,\left(1 - k^2 a^2\right), \qquad \lambda_\text{max} = \frac{2\pi}{k_\text{max}} \approx 9.02\,a, \quad a = 4\ \text{mm}`,
      symbols: [
        { tex: String.raw`\omega`, key: "arcs_omega", unit: "1/s" },
        { tex: String.raw`\sigma`, key: "arcs_sigma", unit: "N/m" },
        { tex: "k", key: "arcs_k", unit: "1/m" },
        { tex: String.raw`\rho`, key: "arcs_rho", unit: "kg/m³" },
        { tex: "a", key: "arcs_a", unit: "m" },
        { tex: "I_0, I_1", key: "arcs_bessel" },
        { tex: String.raw`\lambda_\text{max}`, key: "arcs_lambda", unit: "m" },
      ],
    },
    breakup: {
      tex: String.raw`\frac{L}{D} = \ln\frac{D}{2\delta_0}\,\mathrm{We}^{1/2}\,(1 + 3Z), \quad \delta_0 = \sqrt{\frac{k_B T}{\sqrt{8}\,\pi^2 \gamma}}, \quad \mathrm{We} = \frac{\rho D V^2}{\gamma}, \quad Z = \frac{\mu}{\sqrt{2 \rho R \gamma}}`,
      symbols: [
        { tex: "L", key: "arcs_L", unit: "m" },
        { tex: "D = 2R", key: "arcs_D", unit: "m" },
        { tex: String.raw`\delta_0`, key: "arcs_delta0", unit: "m" },
        { tex: String.raw`\mathrm{We}`, key: "arcs_We" },
        { tex: "Z", key: "arcs_Z" },
        { tex: "k_B T", key: "arcs_kT", unit: "J" },
        { tex: String.raw`\gamma`, key: "arcs_sigma", unit: "N/m" },
        { tex: String.raw`\rho`, key: "arcs_rho", unit: "kg/m³" },
        { tex: "V", key: "arcs_v", unit: "m/s" },
        { tex: String.raw`\mu`, key: "arcs_mu", unit: "Pa·s" },
      ],
    },
    growth: {
      tex: String.raw`t_\text{B} = 2.91\,\sqrt{\frac{\rho R_0^3}{\sigma}}, \quad R_0 = 5\ \text{mm}; \qquad t_e = \sqrt{\frac{\rho D^3}{\sigma}}\,(1 + 3Z), \quad D = 1\ \text{cm}`,
      symbols: [
        { tex: String.raw`t_\text{B}`, key: "arcs_tB", unit: "s" },
        { tex: "t_e", key: "arcs_te", unit: "s" },
        { tex: String.raw`\rho`, key: "arcs_rho", unit: "kg/m³" },
        { tex: "R_0", key: "arcs_R0", unit: "m" },
        { tex: String.raw`\sigma`, key: "arcs_sigma", unit: "N/m" },
        { tex: "D", key: "arcs_D", unit: "m" },
        { tex: "Z", key: "arcs_Z" },
      ],
    },
  },
  whirl: {
    laguerre: {
      tex: String.raw`\omega_1 = \sqrt{x_1\,\frac{g}{\ell}}, \qquad L_3(x_1) = 0, \quad L_3(x) = 1 - 3x + \tfrac32 x^2 - \tfrac16 x^3, \quad \ell = 0.8\ \text{m}`,
      symbols: [
        { tex: String.raw`\omega_1`, key: "whirl_omega1", unit: "rad/s" },
        { tex: "x_1", key: "whirl_x1" },
        { tex: "L_3", key: "whirl_L3" },
        { tex: String.raw`\ell`, key: "whirl_ell", unit: "m" },
        G,
      ],
    },
    third_mode: {
      tex: String.raw`\frac{q_3}{q_1} = \frac{L_0(x_3)}{L_2(x_3)} = \frac{1}{1 - 2x_3 + \tfrac12 x_3^2}, \qquad L_3(x_3) = 0`,
      symbols: [
        { tex: "q_1, q_3", key: "whirl_q13" },
        { tex: "x_3", key: "whirl_x3" },
        { tex: "L_0, L_2, L_3", key: "whirl_Ln" },
      ],
    },
    bound: {
      tex: String.raw`x_{n,1} > \frac{j_{0,1}^2}{\nu}, \quad \nu = 4n + 2, \quad n = 3, \quad j_{0,1} = 2.4048, \qquad \omega_1 = \sqrt{x_{n,1}\,\frac{g}{\ell}}`,
      symbols: [
        { tex: "x_{n,1}", key: "whirl_xn1" },
        { tex: "j_{0,1}", key: "whirl_j01" },
        { tex: String.raw`\nu`, key: "whirl_nu" },
        { tex: "n", key: "whirl_n" },
        { tex: String.raw`\omega_1`, key: "whirl_omega1", unit: "rad/s" },
        { tex: String.raw`\ell`, key: "whirl_ell", unit: "m" },
        G,
      ],
    },
    kolodner: {
      tex: String.raw`\omega_1^2\,\frac{L}{g} = \frac{\sigma_1^2}{4}, \qquad \sigma_1 = 2.4048, \quad L = 2.4\ \text{m}`,
      symbols: [
        { tex: String.raw`\omega_1`, key: "whirl_omega1", unit: "rad/s" },
        { tex: "L", key: "whirl_L", unit: "m" },
        { tex: String.raw`\sigma_1`, key: "whirl_sigma1" },
        G,
      ],
    },
    conical: {
      tex: String.raw`t = 2\pi\sqrt{\frac{L\cos\theta}{g}}, \quad \omega = \frac{2\pi}{t} = 2\sqrt{\frac{g}{L}} \;\Rightarrow\; \cos\theta = \frac14, \qquad r = L\sin\theta`,
      symbols: [
        { tex: "t", key: "whirl_t", unit: "s" },
        { tex: "L", key: "whirl_Lpend", unit: "m" },
        { tex: String.raw`\theta`, key: "whirl_theta", unit: "rad" },
        { tex: String.raw`\omega`, key: "whirl_omega", unit: "rad/s" },
        { tex: "r", key: "whirl_r", unit: "m" },
        G,
      ],
    },
    power: {
      tex: String.raw`\sum_j \tfrac12\,\rho\,c_d\,A\,(\omega r_j)^2\cdot\omega r_j = a\,\omega\,\frac{n\,m\,g\,(y_0 - y_1)}{h_1}, \qquad A = \frac{\pi d^2}{4}`,
      symbols: [
        { tex: String.raw`\rho`, key: "whirl_rho", unit: "kg/m³" },
        { tex: "c_d", key: "whirl_cd" },
        { tex: "A", key: "whirl_A", unit: "m²" },
        { tex: "d", key: "whirl_d", unit: "m" },
        { tex: "r_j", key: "whirl_rj", unit: "m" },
        { tex: String.raw`\omega`, key: "whirl_omega", unit: "rad/s" },
        { tex: "a", key: "whirl_a", unit: "m" },
        { tex: "n, m", key: "whirl_nm", unit: "kg" },
        { tex: "y_0 - y_1", key: "whirl_y", unit: "m" },
        { tex: "h_1", key: "whirl_h1", unit: "m" },
        G,
      ],
    },
  },
  feel: {
    pooled_tap: {
      tex: String.raw`\bar I = \frac{n_F\,\bar I_F + n_M\,\bar I_M}{n_F + n_M}, \qquad n_F = 28,\ \bar I_F = 0.27\ \text{mA},\ n_M = 42,\ \bar I_M = 0.40\ \text{mA}`,
      symbols: [
        { tex: String.raw`\bar I`, key: "feel_Ibar", unit: "mA" },
        { tex: "n_F, n_M", key: "feel_n" },
        { tex: String.raw`\bar I_F, \bar I_M`, key: "feel_Igroups", unit: "mA" },
      ],
    },
    two_thirds: {
      tex: String.raw`\frac{\bar I_F}{\bar I_M} \approx \frac{2}{3}, \qquad \bar I_F = 0.27\ \text{mA},\ \bar I_M = 0.40\ \text{mA}`,
      symbols: [{ tex: String.raw`\bar I_F, \bar I_M`, key: "feel_Igroups", unit: "mA" }],
    },
    dry_first: {
      tex: String.raw`U = I\,(R_i + 2\,R_H), \qquad I = 0.20\ \text{mA},\ R_i = 300\ \Omega,\ R_H = 40\ \text{k}\Omega`,
      symbols: [
        { tex: "U", key: "feel_U", unit: "V" },
        { tex: "I", key: "feel_I", unit: "A" },
        { tex: "R_i", key: "feel_Ri", unit: "Ω" },
        { tex: "R_H", key: "feel_RH", unit: "Ω" },
      ],
    },
    wet_all: {
      tex: String.raw`U = I\,(R_i + 2\,R_H), \qquad I = 0.80\ \text{mA},\ R_i = 300\ \Omega,\ R_H = 15\ \text{k}\Omega`,
      symbols: [
        { tex: "U", key: "feel_U", unit: "V" },
        { tex: "I", key: "feel_I", unit: "A" },
        { tex: "R_i", key: "feel_Ri", unit: "Ω" },
        { tex: "R_H", key: "feel_RH", unit: "Ω" },
      ],
    },
    fingertips_25: {
      tex: String.raw`I = \frac{U}{Z}, \qquad U = 25\ \text{V},\ Z = 67.3\ \text{k}\Omega`,
      symbols: [
        { tex: "I", key: "feel_I", unit: "A" },
        { tex: "U", key: "feel_U", unit: "V" },
        { tex: "Z", key: "feel_Z", unit: "Ω" },
      ],
    },
    iec_wet: {
      tex: String.raw`U = I\,(R_i + 2\,R_H), \qquad I = 0.5\ \text{mA},\ R_i = 300\ \Omega,\ R_H = 4\ \text{k}\Omega`,
      symbols: [
        { tex: "U", key: "feel_U", unit: "V" },
        { tex: "I", key: "feel_I", unit: "A" },
        { tex: "R_i", key: "feel_Ri", unit: "Ω" },
        { tex: "R_H", key: "feel_RH", unit: "Ω" },
      ],
    },
  },
  stack: {
    contact: {
      tex: String.raw`F_0 = 8K_dR^2\tau\left[\frac{E(l_1^2) - K(l_1^2)}{l_1} - \frac{E(l_2^2) - K(l_2^2)}{l_2}\right], \quad K_d = \frac{\mu_0 M^2}{2}, \quad \tau = \frac{t}{2R}, \quad l_1 = \frac{1}{\sqrt{1 + 4\tau^2}}, \quad l_2 = \frac{1}{\sqrt{1 + \tau^2}}, \qquad R = 1.5\ \text{mm},\ t = 3\ \text{mm},\ M = 0.859\ \text{MA/m}`,
      symbols: [
        { tex: "F_0", key: "stack_F0", unit: "N" },
        { tex: "K_d", key: "stack_Kd", unit: "J/m³" },
        { tex: "M", key: "stack_M", unit: "A/m" },
        { tex: "R", key: "stack_R", unit: "m" },
        { tex: "t", key: "stack_t", unit: "m" },
        { tex: String.raw`\tau`, key: "stack_tau" },
        { tex: "l_1, l_2", key: "stack_l" },
        { tex: "K, E", key: "stack_KE" },
      ],
    },
    measured: {
      tex: String.raw`\frac{F_0 - F_m}{F_m}, \qquad F_m = 2.63 \pm 0.03\ \text{N}, \qquad R = 1.5\ \text{mm},\ t = 3\ \text{mm}`,
      symbols: [
        { tex: "F_0", key: "stack_F0", unit: "N" },
        { tex: "F_m", key: "stack_Fm", unit: "N" },
        { tex: "R", key: "stack_R", unit: "m" },
        { tex: "t", key: "stack_t", unit: "m" },
      ],
    },
    disc: {
      tex: String.raw`2\pi K_d R^2 \sum_{i,j=\pm1} i\,j\,A(\zeta + i\tau + j\tau) = m_R\,g, \quad A(\omega) = \frac{\omega}{\pi k}E(k^2) - \frac{(2 + \omega^2/2)\,k\,\omega}{2\pi}K(k^2) + \frac{1}{2}, \quad k^2 = \frac{4}{4 + \omega^2}, \quad \zeta = \frac{t + h}{R}, \qquad R = 16\ \text{mm},\ t = 6\ \text{mm},\ B_r = 0.385\ \text{T}`,
      symbols: [
        { tex: "K_d", key: "stack_Kd", unit: "J/m³" },
        { tex: "R", key: "stack_R", unit: "m" },
        { tex: "t", key: "stack_t", unit: "m" },
        { tex: "h", key: "stack_h", unit: "m" },
        { tex: String.raw`\tau, \zeta`, key: "stack_tauzeta" },
        { tex: String.raw`\omega, k`, key: "stack_omega" },
        { tex: "m_R", key: "stack_mR", unit: "kg" },
        G,
      ],
    },
    dipole: {
      tex: String.raw`\frac{3\mu_0\,m^2}{2\pi\,x^4} = m_R\,g, \qquad m = M\,\pi R^2 t, \qquad h = x - t, \qquad R = 1.5\ \text{mm},\ t = 3\ \text{mm},\ M = 0.859\ \text{MA/m}`,
      symbols: [
        { tex: "m", key: "stack_m", unit: "A·m²" },
        { tex: "x", key: "stack_x", unit: "m" },
        { tex: "h", key: "stack_h", unit: "m" },
        { tex: "m_R", key: "stack_mR", unit: "kg" },
        { tex: "M", key: "stack_M", unit: "A/m" },
        G,
      ],
    },
    balance: {
      tex: String.raw`F_W = (N - 1)\,m_R\,g, \qquad m_R = \rho\,\frac{\pi}{4}\,(D^2 - d^2)\,t, \qquad N = 5,\ D = 32\ \text{mm},\ d = 17\ \text{mm},\ t = 6\ \text{mm}`,
      symbols: [
        { tex: "F_W", key: "stack_FW", unit: "N" },
        { tex: "N", key: "stack_N" },
        { tex: "m_R", key: "stack_mR", unit: "kg" },
        { tex: String.raw`\rho`, key: "stack_rho", unit: "kg/m³" },
        { tex: "D, d", key: "stack_Dd", unit: "m" },
        G,
      ],
    },
  },
  rupert: {
    hexagon: {
      tex: String.raw`a = \sqrt{\tfrac23}\;k, \qquad \frac{a}{k} = \sqrt{\tfrac23} = 0.81650`,
      symbols: [
        { tex: "a", key: "rup_hex_side" },
        { tex: "k", key: "rup_edge" },
      ],
    },
    wallis: {
      tex: String.raw`s_W = \bigl(\sqrt6 - \sqrt2\bigr)\,k = 1.03528\,k`,
      symbols: [
        { tex: "s_W", key: "rup_sW" },
        { tex: "k", key: "rup_edge" },
      ],
    },
    nieuwland: {
      tex: String.raw`s_N = \sqrt{\bigl(\tfrac34 k\bigr)^2 + \bigl(\tfrac34 k\bigr)^2} = \frac{3\sqrt2}{4}\,k = 1.06066\,k`,
      symbols: [
        { tex: "s_N", key: "rup_sN" },
        { tex: "k", key: "rup_edge" },
      ],
    },
    tetrahedron: RUPERT_PASSAGE,
    octahedron: RUPERT_PASSAGE,
    dodecahedron: RUPERT_PASSAGE,
  },
  shares: {
    contrast: {
      tex: String.raw`\alpha = \frac{H_1 - H_0}{m} = \frac{4 - 2}{4} = \frac{1}{2} = \frac{1}{2^{k - 1}}, \qquad k = 2`,
      symbols: [
        { tex: String.raw`\alpha`, key: "shares_alpha" },
        { tex: "H_1", key: "shares_H1" },
        { tex: "H_0", key: "shares_H0" },
        { tex: "m", key: "shares_m" },
        { tex: "k", key: "shares_k" },
      ],
    },
    critical: {
      tex: String.raw`p = 1 - F(\chi^2; k), \qquad \chi^2 = 11.07, \quad k = 5`,
      symbols: [
        { tex: "p", key: "shares_p" },
        { tex: "F", key: "shares_F" },
        { tex: String.raw`\chi^2`, key: "shares_chi" },
        { tex: "k", key: "shares_dof" },
      ],
    },
    mean_chi: {
      tex: String.raw`E[\chi^2] = k = (r - 1)(c - 1) = (2 - 1)(6 - 1) = 5, \qquad \sigma^2 = \frac{2k}{n}, \quad n = 1000`,
      symbols: [
        { tex: String.raw`\chi^2`, key: "shares_chi" },
        { tex: "k", key: "shares_dof" },
        { tex: "r, c", key: "shares_rc" },
        { tex: String.raw`\sigma^2`, key: "shares_sigma" },
        { tex: "n", key: "shares_sheets" },
      ],
    },
    one_subpixel: {
      tex: String.raw`d_1 - d_0 = \frac{17}{24} - \frac{19}{24} = -\frac{1}{12}, \qquad 1 - \left(1 - \tfrac{1}{2}\right)^2 = \tfrac{3}{4}`,
      symbols: [
        { tex: "d_1", key: "shares_d1" },
        { tex: "d_0", key: "shares_d0" },
      ],
    },
    no_chance: {
      tex: String.raw`|\varphi| = \sqrt{\frac{\chi^2}{n}} = 1 \ \Rightarrow\ \chi^2 = n = 400`,
      symbols: [
        { tex: String.raw`\varphi`, key: "shares_phi" },
        { tex: String.raw`\chi^2`, key: "shares_chi" },
        { tex: "n", key: "shares_pixels" },
      ],
    },
    acuity: {
      tex: String.raw`V = 2\arctan\frac{S}{2D} \ \Rightarrow\ D = \frac{S}{2\tan(V/2)}, \qquad V = 1', \quad S = 1.75\ \text{mm}`,
      symbols: [
        { tex: "D", key: "shares_D", unit: "m" },
        { tex: "S", key: "shares_S", unit: "m" },
        { tex: "V", key: "shares_V", unit: "rad" },
      ],
    },
  },
  bucket: {
    pin: {
      tex: String.raw`\Pi = \frac{|Q|^2}{8\pi\rho c}, \quad Q = i\omega\rho S U, \quad L = 10\log_{10}\frac{\Pi}{1\ \text{pW}} - 10\log_{10}4\pi, \qquad \omega = 2\pi \cdot 440\ \text{Hz},\ S = \pi\,(1.5\ \text{mm})^2,\ U = 2\ \text{mm/s}`,
      symbols: [
        { tex: String.raw`\Pi`, key: "bucket_Pi", unit: "W" },
        { tex: "Q", key: "bucket_Q", unit: "Pa·m" },
        { tex: String.raw`\omega`, key: "bucket_omega", unit: "1/s" },
        { tex: String.raw`\rho`, key: "bucket_rho", unit: "kg/m³" },
        { tex: "c", key: "bucket_c", unit: "m/s" },
        { tex: "S", key: "bucket_S", unit: "m²" },
        { tex: "U", key: "bucket_U", unit: "m/s" },
        { tex: "L", key: "bucket_L", unit: "dB" },
      ],
    },
    ka_one: {
      tex: String.raw`r = 1 - \frac{J_1(2ka)}{ka}, \quad J_1(x) = \sum_{m=0}^{\infty} \frac{(-1)^m}{m!\,(m+1)!}\left(\frac{x}{2}\right)^{2m+1}, \qquad ka = 1`,
      symbols: [
        { tex: "r", key: "bucket_r" },
        { tex: "J_1", key: "bucket_J1" },
        { tex: "ka", key: "bucket_ka" },
        { tex: "x", key: "bucket_x" },
        { tex: "m", key: "bucket_m" },
      ],
    },
    closed_face: {
      tex: String.raw`r_\text{pipe}(1) = 0.238, \quad r_\text{cap}(1) = 0.316, \qquad r = \tfrac12\left(1 - J_1(2)\right)`,
      symbols: [
        { tex: String.raw`r_\text{pipe}`, key: "bucket_rpipe" },
        { tex: String.raw`r_\text{cap}`, key: "bucket_rcap" },
        { tex: "r", key: "bucket_r" },
        { tex: "J_1", key: "bucket_J1" },
      ],
    },
    free_disc: {
      tex: String.raw`r = \frac{\Pi}{\tfrac12\,\rho c S U^2} = \frac{16}{27\pi^2}\,(ka)^4, \qquad ka = \frac{2\pi \cdot 50\ \text{Hz}}{343\ \text{m/s}} \cdot 2\ \text{cm}`,
      symbols: [
        { tex: "r", key: "bucket_r" },
        { tex: String.raw`\Pi`, key: "bucket_Pi", unit: "W" },
        { tex: String.raw`\rho`, key: "bucket_rho", unit: "kg/m³" },
        { tex: "c", key: "bucket_c", unit: "m/s" },
        { tex: "S", key: "bucket_S", unit: "m²" },
        { tex: "U", key: "bucket_U", unit: "m/s" },
        { tex: "ka", key: "bucket_ka" },
      ],
    },
    two_sources: {
      tex: String.raw`\frac{\Pi_2}{\Pi_1} = \frac12\int_0^\pi \left|1 - e^{ikd\cos\theta}\right|^2 \sin\theta\,\mathrm{d}\theta, \qquad d = 25\ \text{cm} + \frac{8 \cdot 12\ \text{cm}}{3\pi},\ f = 100\ \text{Hz}`,
      symbols: [
        { tex: String.raw`\Pi_2/\Pi_1`, key: "bucket_ratio" },
        { tex: "kd", key: "bucket_kd" },
        { tex: "d", key: "bucket_d", unit: "m" },
        { tex: String.raw`\theta`, key: "bucket_theta", unit: "rad" },
      ],
    },
    low_gain: {
      tex: String.raw`\Delta L = 40\,\log_{10}\frac{D}{d_s}, \qquad D = 240\ \text{mm},\ d_s = 3\ \text{mm}`,
      symbols: [
        { tex: String.raw`\Delta L`, key: "bucket_DL", unit: "dB" },
        { tex: "D", key: "bucket_D", unit: "mm" },
        { tex: "d_s", key: "bucket_ds", unit: "mm" },
      ],
    },
  },
  bubbles: {
    hadamard: {
      tex: String.raw`W_b = \frac{2}{3}\,\frac{R^2 g\,(\rho_0 - \rho_b)}{\mu_0}\,\frac{\mu_0 + \mu_b}{2\mu_0 + 3\mu_b}, \quad \rho_b = \frac{pM}{RT},\ \mu_b = 2.791 \cdot 10^{-7}\,T^{0.7355}`,
      symbols: [
        { tex: "W_b", key: "bubbles_W", unit: "m/s" },
        { tex: "R", key: "bubbles_R", unit: "m" },
        { tex: String.raw`\rho_0, \rho_b`, key: "bubbles_rho", unit: "kg/m³" },
        { tex: String.raw`\mu_0, \mu_b`, key: "bubbles_mu", unit: "Pa·s" },
        { tex: "p, M, R, T", key: "bubbles_air" },
        G,
      ],
    },
    stokes: {
      tex: String.raw`v = \frac{2}{9}\,\frac{\rho_p - \rho_f}{\mu}\,g\,R^2`,
      symbols: [
        { tex: "v", key: "bubbles_v", unit: "m/s" },
        { tex: String.raw`\rho_p, \rho_f`, key: "bubbles_rhopf", unit: "kg/m³" },
        { tex: String.raw`\mu`, key: "bubbles_muo", unit: "Pa·s" },
        { tex: "R", key: "bubbles_R", unit: "m" },
        G,
      ],
    },
    relaxation: {
      tex: String.raw`\frac{\mathrm{d}u_b}{\mathrm{d}t} + \frac{u_b}{\tau_b} = -2g, \qquad \tau_b = \frac{d_b^2}{24\,\nu}, \qquad u_b = u_\infty\left(1 - e^{-t/\tau_b}\right)`,
      symbols: [
        { tex: String.raw`\tau_b`, key: "bubbles_tau", unit: "s" },
        { tex: "d_b", key: "bubbles_d", unit: "m" },
        { tex: String.raw`\nu`, key: "bubbles_nu", unit: "m²/s" },
        { tex: String.raw`u_b, u_\infty`, key: "bubbles_ub", unit: "m/s" },
        { tex: "t", key: "bubbles_t", unit: "s" },
        G,
      ],
    },
    acrivos: {
      tex: String.raw`C_D = \frac{16}{Re}\left[1 + \frac{Re}{8} + \frac{We}{12}\right], \quad C_D\,\frac{\pi R^2 \rho u^2}{2} = (\rho - \rho_b)\,g\,\frac{4}{3}\pi R^3, \quad Re = \frac{\rho d u}{\mu},\ We = \frac{d u^2 \rho}{\sigma}`,
      symbols: [
        { tex: "C_D", key: "bubbles_CD" },
        { tex: "Re", key: "bubbles_Re" },
        { tex: "We", key: "bubbles_We" },
        { tex: "u", key: "bubbles_u", unit: "m/s" },
        { tex: "R, d", key: "bubbles_Rd", unit: "m" },
        { tex: String.raw`\rho, \rho_b`, key: "bubbles_rho", unit: "kg/m³" },
        { tex: String.raw`\mu`, key: "bubbles_muo", unit: "Pa·s" },
        { tex: String.raw`\sigma`, key: "bubbles_sigma", unit: "N/m" },
        G,
      ],
    },
    catch: {
      tex: String.raw`u_1 t - u_2\,(t - \Delta t) = \frac{d_1 + d_2}{2} \ \Rightarrow\ t = \frac{u_2 \Delta t - (d_1 + d_2)/2}{u_2 - u_1}`,
      symbols: [
        { tex: "t", key: "bubbles_tc", unit: "s" },
        { tex: "u_1, u_2", key: "bubbles_u12", unit: "m/s" },
        { tex: String.raw`\Delta t`, key: "bubbles_dt", unit: "s" },
        { tex: "d_1, d_2", key: "bubbles_d12", unit: "m" },
      ],
    },
    equal: {
      tex: String.raw`u_1 = u_2 = u \ \Rightarrow\ z_1 - z_2 - d = u\,\Delta t - d \quad \forall\, t`,
      symbols: [
        { tex: "u_1, u_2, u", key: "bubbles_u12", unit: "m/s" },
        { tex: "z_1, z_2", key: "bubbles_z", unit: "m" },
        { tex: "d", key: "bubbles_d", unit: "m" },
        { tex: String.raw`\Delta t`, key: "bubbles_dt", unit: "s" },
      ],
    },
  },
  heatpack: {
    melting: {
      tex: String.raw`T_{\max} = T_m = 58\,{}^\circ\mathrm{C}`,
      symbols: [
        { tex: String.raw`T_{\max}`, key: "heatpack_Tmax", unit: "°C" },
        { tex: "T_m", key: "heatpack_Tm", unit: "°C" },
      ],
    },
    share: {
      tex: String.raw`f\,L = c_l\,(T_m - T_0) \ \Rightarrow\ f = \frac{c_l\,(T_m - T_0)}{L}`,
      symbols: [
        { tex: "f", key: "heatpack_f" },
        { tex: "L", key: "heatpack_L", unit: "J/kg" },
        { tex: "c_l", key: "heatpack_cl", unit: "J/(kg·K)" },
        { tex: "T_m", key: "heatpack_Tm", unit: "°C" },
        { tex: "T_0", key: "heatpack_T0", unit: "°C" },
      ],
    },
    plateau: {
      tex: String.raw`m\,L\,\frac{\mathrm{d}s}{\mathrm{d}t} = UA\,(T_m - T_a) \ \Rightarrow\ t_p = \frac{(1 - f)\,m\,L}{UA\,(T_m - T_a)}`,
      symbols: [
        { tex: "t_p", key: "heatpack_tp", unit: "s" },
        { tex: "s", key: "heatpack_s" },
        { tex: "f", key: "heatpack_f" },
        { tex: "m", key: "heatpack_m", unit: "kg" },
        { tex: "L", key: "heatpack_L", unit: "J/kg" },
        { tex: "UA", key: "heatpack_UA", unit: "W/K" },
        { tex: "T_m, T_a", key: "heatpack_Tma", unit: "°C" },
      ],
    },
    newton: {
      tex: String.raw`m\,c_s\,\frac{\mathrm{d}T}{\mathrm{d}t} = -UA\,(T - T_a), \qquad \frac{1}{U} = \frac{1}{h} + \frac{d}{k}`,
      symbols: [
        { tex: "m", key: "heatpack_m", unit: "kg" },
        { tex: "c_s", key: "heatpack_cs", unit: "J/(kg·K)" },
        { tex: "T, T_a", key: "heatpack_Tta", unit: "°C" },
        { tex: "t", key: "heatpack_t", unit: "s" },
        { tex: "U", key: "heatpack_U", unit: "W/(m²·K)" },
        { tex: "A", key: "heatpack_A", unit: "m²" },
        { tex: "h", key: "heatpack_h", unit: "W/(m²·K)" },
        { tex: "d", key: "heatpack_d", unit: "m" },
        { tex: "k", key: "heatpack_k", unit: "W/(m·K)" },
      ],
    },
    content: {
      tex: String.raw`E = \frac{1}{m}\int UA\,(T_s - T_a)\,\mathrm{d}t = L - (T_m - T_{end})\,(c_l - c_s)`,
      symbols: [
        { tex: "E", key: "heatpack_E", unit: "J/kg" },
        { tex: "T_s", key: "heatpack_Ts", unit: "°C" },
        { tex: "T_a, T_{end}", key: "heatpack_Tend", unit: "°C" },
        { tex: "UA", key: "heatpack_UA", unit: "W/K" },
        { tex: "c_l, c_s", key: "heatpack_cls", unit: "J/(kg·K)" },
        { tex: "L", key: "heatpack_L", unit: "J/kg" },
      ],
    },
    surface: {
      tex: String.raw`T_{s,\max} = 56.2\,{}^\circ\mathrm{C} \ \approx\ T_m = 58\,{}^\circ\mathrm{C}`,
      symbols: [
        { tex: String.raw`T_{s,\max}`, key: "heatpack_Tsurf", unit: "°C" },
        { tex: "T_m", key: "heatpack_Tm", unit: "°C" },
      ],
    },
  },
  jump: {
    jet: {
      tex: String.raw`\frac{U}{U_0} = \left[1 + \frac{2gZ}{U_0^2} + \frac{2\sigma}{\rho U_0^2}\left(\frac{1}{R_N} - \frac{1}{a}\right)\right]^{1/2},\quad \frac{a}{R_N} = \left[\,\cdots\right]^{-1/4},\quad Q = \pi R_N^2 U_0 = \pi a^2 U`,
      symbols: [
        { tex: "U, U_0", key: "jump_U", unit: "m/s" },
        { tex: "a, R_N", key: "jump_a", unit: "m" },
        { tex: "Z", key: "jump_Z", unit: "m" },
        { tex: String.raw`\sigma`, key: "jump_sigma", unit: "N/m" },
        { tex: String.raw`\rho`, key: "jump_rho", unit: "kg/m³" },
        { tex: "Q", key: "jump_Q", unit: "m³/s" },
        G,
      ],
    },
    boundary: {
      tex: String.raw`r_0 = 0.3155\,\sqrt[3]{\frac{Q R^2}{\nu}},\qquad r_v = 0.315\,a\,Re^{1/3},\quad Re = \frac{Q}{a\,\nu}`,
      symbols: [
        { tex: "r_0, r_v", key: "jump_r0", unit: "m" },
        { tex: "R, a", key: "jump_Rjet", unit: "m" },
        { tex: "Q", key: "jump_Q", unit: "m³/s" },
        { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
        { tex: "Re", key: "jump_Re" },
      ],
    },
    watson: JUMP_RADIUS,
    curvature: JUMP_RADIUS,
    belanger: {
      tex: String.raw`\frac{h_2}{h_1} = \frac{\sqrt{1 + 8\,Fr_1^2} - 1}{2},\quad Fr_1 = \frac{v_1}{\sqrt{g h_1}},\quad v_1 = \frac{Q}{2\pi R_j h_1},\quad h_1 = \frac{2\pi^2 \nu\,(R_j^3 + l^3)}{3\sqrt{3}\,Q R_j},\quad l = 0.5673\,\sqrt[3]{\frac{Q a^2}{\nu}}`,
      symbols: [
        { tex: "h_1, h_2", key: "jump_h12", unit: "m" },
        { tex: "Fr_1", key: "jump_Fr" },
        { tex: "v_1", key: "jump_v1", unit: "m/s" },
        { tex: "R_j", key: "jump_Rj", unit: "m" },
        { tex: "l", key: "jump_l", unit: "m" },
        { tex: "a", key: "jump_Rjet", unit: "m" },
        { tex: "Q", key: "jump_Q", unit: "m³/s" },
        { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
        G,
      ],
    },
    puddle: {
      tex: String.raw`R = 0.2705\,R_{ST}\left(\sqrt{Q_*^{-2} + 2Q_*^{-1}} - Q_*^{-1}\right)^{1/4},\quad R_{ST} = \frac{Q^{3/4}\rho^{1/4}}{\nu^{1/4}\gamma^{1/4}},\quad Q_* = \frac{Q}{5.78\,Q_c},\quad Q_c = \frac{\gamma^2}{\nu\rho^2 g},\quad H = \sqrt{\frac{2\gamma}{\rho g}}`,
      symbols: [
        { tex: "R", key: "jump_Rbhagat", unit: "m" },
        { tex: "R_{ST}", key: "jump_RST", unit: "m" },
        { tex: "Q_*", key: "jump_Qstar" },
        { tex: "Q, Q_c", key: "jump_Qc", unit: "m³/s" },
        { tex: String.raw`\gamma`, key: "jump_gamma", unit: "N/m" },
        { tex: String.raw`\rho`, key: "jump_rho", unit: "kg/m³" },
        { tex: String.raw`\nu`, key: "jump_nu", unit: "m²/s" },
        { tex: "H", key: "jump_H", unit: "m" },
        G,
      ],
    },
  },
  racket: {
    moments: {
      tex: String.raw`I_x = \frac{1}{12}\,m\,(h^2 + d^2)`,
      symbols: [
        { tex: "I_x", key: "racket_Ix", unit: "kg·m²" },
        { tex: "m", key: "racket_m", unit: "kg" },
        { tex: "h, d", key: "racket_hd", unit: "m" },
      ],
    },
    growth: {
      tex: String.raw`\lambda^2 = \frac{(I_z - I_x)(I_x - I_y)}{I_y\,I_z}\,\omega_1^2, \qquad \varepsilon_y = \varepsilon_{y0}\,e^{\lambda t}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "racket_lambda", unit: "1/s" },
        { tex: "I_x, I_y, I_z", key: "racket_Ixyz", unit: "kg·m²" },
        { tex: String.raw`\omega_1`, key: "racket_omega1", unit: "rad/s" },
        { tex: String.raw`\varepsilon_y`, key: "racket_epsy", unit: "rad/s" },
        { tex: "t", key: "racket_t", unit: "s" },
      ],
    },
    swing: {
      tex: String.raw`\ddot\omega_1 + k\,\omega_1 = 0, \quad k = \frac{\Theta_1 - \Theta_3}{\Theta_2}\,\frac{\Theta_2 - \Theta_3}{\Theta_1}\,\omega_3^2 \ \Rightarrow\ T = \frac{2\pi}{\sqrt{k}}`,
      symbols: [
        { tex: "k", key: "racket_k_linear", unit: "1/s²" },
        { tex: String.raw`\Theta_1, \Theta_2, \Theta_3`, key: "racket_theta_spun", unit: "kg·m²" },
        { tex: String.raw`\omega_3`, key: "racket_omega3", unit: "rad/s" },
        { tex: "T", key: "racket_T_swing", unit: "s" },
      ],
    },
    period: {
      tex: String.raw`T = \frac{4K}{a}, \quad a = \sqrt{\frac{(\Theta_2 - \Theta_3)(2\Theta_1 E - L^2)}{\Theta_1\Theta_2\Theta_3}}, \quad k = \sqrt{\frac{\Theta_1 - \Theta_2}{\Theta_2 - \Theta_3}\,\frac{L^2 - 2\Theta_3 E}{2\Theta_1 E - L^2}}, \quad K = \int_0^{\pi/2}\frac{\mathrm{d}\theta}{\sqrt{1 - k^2\sin^2\theta}}`,
      symbols: [
        { tex: "T", key: "racket_T", unit: "s" },
        { tex: "a", key: "racket_a_rate", unit: "1/s" },
        { tex: "k, K", key: "racket_kK" },
        { tex: String.raw`\Theta_1 > \Theta_2 > \Theta_3`, key: "racket_theta", unit: "kg·m²" },
        { tex: "E, L", key: "racket_EL" },
      ],
    },
    turns: {
      tex: String.raw`\Delta\varphi = \int_{-\pi/2}^{\pi/2} \frac{1 - b\cos^2\psi}{\sqrt{(a + b\cos^2\psi)(c + b\cos^2\psi)}}\,\mathrm{d}\psi, \quad a = \frac{I_y}{I_z} - 1,\ b = 1 - \frac{I_y}{I_x},\ c = \frac{2I_y H}{J^2} - 1`,
      symbols: [
        { tex: String.raw`\Delta\varphi`, key: "racket_dphi", unit: "rad" },
        { tex: String.raw`\psi`, key: "racket_psi", unit: "rad" },
        { tex: "I_z < I_y < I_x", key: "racket_Izyx", unit: "kg·m²" },
        { tex: "H, J", key: "racket_HJ" },
        { tex: "a, b, c", key: "racket_abc" },
      ],
    },
    ideal: {
      tex: String.raw`\Delta\psi = \pi - 2\varepsilon_0, \quad \frac{\sqrt{1 + \frac{b}{a}\sin^2\varepsilon_0} - \cos\varepsilon_0}{\sqrt{1 + \frac{b}{a}\sin^2\varepsilon_0} + \cos\varepsilon_0} = e^{-2\sqrt{ab}\left[\pi + \arcsin\left(\sqrt{\frac{b}{a + b}}\cos\varepsilon_0\right)\right]}`,
      symbols: [
        { tex: String.raw`\Delta\psi`, key: "racket_dpsi", unit: "rad" },
        { tex: String.raw`\varepsilon_0`, key: "racket_eps0", unit: "rad" },
        { tex: "a, b", key: "racket_ab" },
      ],
    },
  },
  loop: {
    block: {
      tex: String.raw`v^2 \ge g\,R, \qquad m g h = m g\,2R + \tfrac12 m v^2 \ \Rightarrow\ h = 2R + \frac{R}{2} = \frac52\,R`,
      symbols: [
        { tex: "v", key: "loop_v", unit: "m/s" },
        { tex: "R", key: "loop_R", unit: "m" },
        { tex: "h", key: "loop_h", unit: "m" },
        { tex: "m", key: "loop_m", unit: "kg" },
        G,
      ],
    },
    solid: {
      tex: String.raw`m g h = \tfrac12 m v^2 + \tfrac12 I \omega^2,\ \ I = \tfrac25 m r^2,\ \ \omega = \frac{v}{r} \ \Rightarrow\ h = 2R + \tfrac{7}{10}\,R = 2.7\,R`,
      symbols: [
        { tex: "h", key: "loop_h", unit: "m" },
        { tex: "R", key: "loop_R", unit: "m" },
        { tex: "I", key: "loop_I", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "loop_omega", unit: "1/s" },
        { tex: "r", key: "loop_r", unit: "m" },
        { tex: "v", key: "loop_v", unit: "m/s" },
        { tex: "m", key: "loop_m", unit: "kg" },
        G,
      ],
    },
    ucsb: {
      tex: String.raw`\omega = \frac{v}{r_c}, \qquad h = 2R + R\left[\frac12 + \frac15\,\frac{r^2}{r_c^2}\right]`,
      symbols: [
        { tex: "h", key: "loop_h", unit: "m" },
        { tex: "R", key: "loop_R", unit: "m" },
        { tex: "r", key: "loop_r", unit: "m" },
        { tex: "r_c", key: "loop_rc", unit: "m" },
        { tex: String.raw`\omega`, key: "loop_omega", unit: "1/s" },
        { tex: "v", key: "loop_v", unit: "m/s" },
      ],
    },
    vee: {
      tex: String.raw`r_c = r\cos 45^\circ \ \Rightarrow\ \frac{r^2}{r_c^2} = 2, \qquad \frac{h}{R} = 2 + \frac12 + \frac15 \cdot 2 = 2.9`,
      symbols: [
        { tex: "r", key: "loop_r", unit: "m" },
        { tex: "r_c", key: "loop_rc", unit: "m" },
        { tex: "h", key: "loop_h", unit: "m" },
        { tex: "R", key: "loop_R", unit: "m" },
      ],
    },
    six_g: {
      tex: String.raw`a_0 = g, \quad a_b = a_0 + 4g = 5g, \qquad \frac{N}{m g} = \frac{a_b + g}{g} = 6`,
      symbols: [
        { tex: "a_0", key: "loop_a0", unit: "m/s²" },
        { tex: "a_b", key: "loop_ab", unit: "m/s²" },
        { tex: "N", key: "loop_N", unit: "N" },
        { tex: "m", key: "loop_m", unit: "kg" },
        G,
      ],
    },
    leaves: {
      tex: String.raw`N = m\,\frac{v^2}{\rho} + m g \cos\varphi = 0, \quad v^2 = 2g\,(h - \rho\,(1 - \cos\varphi)) \ \Rightarrow\ \cos\varphi = -\frac{2\,(h - \rho)}{3\rho}`,
      symbols: [
        { tex: "N", key: "loop_N", unit: "N" },
        { tex: String.raw`\varphi`, key: "loop_phi", unit: "°" },
        { tex: String.raw`\rho`, key: "loop_rho", unit: "m" },
        { tex: "v", key: "loop_v", unit: "m/s" },
        { tex: "h", key: "loop_h", unit: "m" },
        { tex: "m", key: "loop_m", unit: "kg" },
        G,
      ],
    },
  },
  blocks: {
    equal: {
      tex: String.raw`M = m:\ \ \theta = \arctan 1 = \frac{\pi}{4}, \quad \frac{\pi}{\theta} = 4 \in \mathbb{Z} \ \Rightarrow\ N = \frac{\pi}{\theta} - 1 = 3`,
      symbols: [
        { tex: "m, M", key: "blocks_masses", unit: "kg" },
        { tex: String.raw`\theta`, key: "blocks_theta", unit: "rad" },
        { tex: "N", key: "blocks_N" },
      ],
    },
    hundred: {
      tex: String.raw`\theta = \tan^{-1}\sqrt{\frac{m}{M}} = \tan^{-1}\frac{1}{10}, \qquad N = \left\lceil \frac{\pi}{\theta} \right\rceil - 1 = \lceil 31.52 \rceil - 1 = 31`,
      symbols: [
        { tex: "m, M", key: "blocks_masses", unit: "kg" },
        { tex: String.raw`\theta`, key: "blocks_theta", unit: "rad" },
        { tex: "N", key: "blocks_N" },
      ],
    },
    million: {
      tex: String.raw`\frac{M}{m} = 10^6:\quad N = \left\lceil \frac{\pi}{\tan^{-1} 10^{-3}} \right\rceil - 1 = \lceil 3141.59 \rceil - 1 = 3141`,
      symbols: [
        { tex: "m, M", key: "blocks_masses", unit: "kg" },
        { tex: "N", key: "blocks_N" },
      ],
    },
    first_push: {
      tex: String.raw`v_{B2} = \frac{2\,m_A}{m_A + m_B}\,v_{A1} + \frac{m_B - m_A}{m_A + m_B}\,v_{B1}, \qquad v_{B1} = 0`,
      symbols: [
        { tex: "m_A", key: "blocks_mA", unit: "kg" },
        { tex: "m_B", key: "blocks_mB", unit: "kg" },
        { tex: "v_{A1}", key: "blocks_vA1", unit: "m/s" },
        { tex: "v_{B1}, v_{B2}", key: "blocks_vB", unit: "m/s" },
      ],
    },
    last_hit: {
      tex: String.raw`X = \sqrt{m}\,a, \quad Y_k = \sqrt{m}\,a\,\cot(k\,\theta), \qquad t_k = \frac{\sqrt{M}\,(a + b) - Y_k}{\sqrt{M}\,V_0}, \quad k = \left\lceil \frac{\pi}{\theta} \right\rceil - 1`,
      symbols: [
        { tex: "X, Y_k", key: "blocks_XY", unit: "√kg·m" },
        { tex: "a", key: "blocks_a", unit: "m" },
        { tex: "b", key: "blocks_b", unit: "m" },
        { tex: "k", key: "blocks_k" },
        { tex: String.raw`\theta`, key: "blocks_theta", unit: "rad" },
        { tex: "V_0", key: "blocks_V0", unit: "m/s" },
        { tex: "t_k", key: "blocks_tk", unit: "s" },
      ],
    },
    lossy: {
      tex: String.raw`v^* = \frac{m\,u + M\,V}{m + M}, \quad u' - v^* = -C_R\,(u - v^*), \quad V' - v^* = -C_R\,(V - v^*), \qquad u'_{\text{W}} = -e\,u`,
      symbols: [
        { tex: "v^*", key: "blocks_vstar", unit: "m/s" },
        { tex: "u, V", key: "blocks_speeds", unit: "m/s" },
        { tex: "m, M", key: "blocks_masses", unit: "kg" },
        { tex: "C_R = e", key: "blocks_CR" },
      ],
    },
  },
  tippe: {
    upright: {
      tex: String.raw`n_1 = \left(1 - \frac{a}{R}\right)\sqrt{\frac{M g a}{C\,\big(A/C - (1 - a/R)\big)}}`,
      symbols: [
        { tex: "n_1", key: "tippe_n1", unit: "rad/s" },
        { tex: "M", key: "tippe_M", unit: "kg" },
        { tex: "a", key: "tippe_a", unit: "m" },
        { tex: "R", key: "tippe_R", unit: "m" },
        { tex: "A, C", key: "tippe_AC", unit: "kg·m²" },
        G,
      ],
    },
    part_way: {
      tex: String.raw`\theta_f = \arccos\frac{a}{R\,(1 - A/C)}, \qquad 1 + \frac{a}{R} < \frac{A}{C}`,
      symbols: [
        { tex: String.raw`\theta_f`, key: "tippe_thetaf", unit: "rad" },
        { tex: "a", key: "tippe_a", unit: "m" },
        { tex: "R", key: "tippe_R", unit: "m" },
        { tex: "A, C", key: "tippe_AC", unit: "kg·m²" },
      ],
    },
    inverted: {
      tex: String.raw`-\varepsilon\mu\,(1 + \varepsilon)^4 + \mathrm{Fr}^2\,(1 - \varepsilon)^2\,\big(\sigma(1 + \varepsilon) - 1\big) > 0, \qquad \Omega = \mathrm{Fr}\,\sqrt{g/R}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "tippe_eps" },
        { tex: String.raw`\mu = M R^2/A`, key: "tippe_mass" },
        { tex: String.raw`\sigma = C/A`, key: "tippe_sigma" },
        { tex: String.raw`\mathrm{Fr}`, key: "tippe_Fr" },
        { tex: String.raw`\Omega`, key: "tippe_Omega0", unit: "rad/s" },
        { tex: "R", key: "tippe_R", unit: "m" },
        G,
      ],
    },
    jellett: {
      tex: String.raw`\lambda = C\,n_0\,(R\cos\theta_0 - a) = C\,\Omega\,(R + a), \qquad \omega_3 = -\Omega`,
      symbols: [
        { tex: String.raw`\lambda`, key: "tippe_lambda", unit: "kg·m³/s" },
        { tex: "n_0", key: "tippe_n0", unit: "rad/s" },
        { tex: String.raw`\theta_0`, key: "tippe_theta0", unit: "rad" },
        { tex: String.raw`\Omega`, key: "tippe_Omega", unit: "rad/s" },
        { tex: String.raw`\omega_3`, key: "tippe_omega3", unit: "rad/s" },
        { tex: "C", key: "tippe_C", unit: "kg·m²" },
        { tex: "a, R", key: "tippe_aR", unit: "m" },
      ],
    },
    energy: {
      tex: String.raw`\tfrac12\,C\,n_0^2 + M g\,(R - a\cos\theta_0) = \tfrac12\,C\,\Omega^2 + M g\,(R + a), \qquad \Omega = n_0\,\frac{R\cos\theta_0 - a}{R + a}`,
      symbols: [
        { tex: "n_0", key: "tippe_n0", unit: "rad/s" },
        { tex: String.raw`\Omega`, key: "tippe_Omega", unit: "rad/s" },
        { tex: String.raw`\theta_0`, key: "tippe_theta0", unit: "rad" },
        { tex: "M", key: "tippe_M", unit: "kg" },
        { tex: "C", key: "tippe_C", unit: "kg·m²" },
        { tex: "a, R", key: "tippe_aR", unit: "m" },
        G,
      ],
    },
    level: {
      tex: String.raw`\theta(t_{1/2}) = \frac{\pi}{2}, \qquad \mathbf F = -\mu N\,\frac{\mathbf v_P}{\sqrt{|\mathbf v_P|^2 + \Lambda^2}}`,
      symbols: [
        { tex: String.raw`t_{1/2}`, key: "tippe_thalf", unit: "s" },
        { tex: String.raw`\theta`, key: "tippe_theta", unit: "rad" },
        { tex: String.raw`\mathbf F`, key: "tippe_F", unit: "N" },
        { tex: String.raw`\mu`, key: "tippe_mu" },
        { tex: "N", key: "tippe_N", unit: "N" },
        { tex: String.raw`\mathbf v_P`, key: "tippe_vP", unit: "m/s" },
        { tex: String.raw`\Lambda`, key: "tippe_Lambda", unit: "m/s" },
      ],
    },
  },
  pumping: {
    spin_up: {
      tex: String.raw`L_1^2\,\omega_1 = L_2^2\,\omega_2 \ \Rightarrow\ \frac{\omega_2}{\omega_1} = \left(\frac{L_1}{L_2}\right)^2, \qquad L_1 = 2\ \text{m},\ L_2 = 1.8\ \text{m}`,
      symbols: [
        { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
        { tex: String.raw`\omega_1, \omega_2`, key: "pumping_w12", unit: "rad/s" },
      ],
    },
    cubed: {
      tex: String.raw`1 - \cos A_1 = \left(\frac{L_1}{L_2}\right)^3 (1 - \cos A_0), \qquad A_0 = 10^\circ`,
      symbols: [
        { tex: "A_0", key: "pumping_A0", unit: "°" },
        { tex: "A_1", key: "pumping_A1", unit: "°" },
        { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
      ],
    },
    brake: {
      tex: String.raw`1 - \cos A_4 = \left(\frac{L_2}{L_1}\right)^{12} (1 - \cos A_0), \qquad A_0 = 30^\circ`,
      symbols: [
        { tex: "A_0", key: "pumping_A0", unit: "°" },
        { tex: "A_4", key: "pumping_A4", unit: "°" },
        { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
      ],
    },
    threshold: {
      tex: String.raw`m_{\min} = \frac{\pi}{6Q}, \quad Q = \frac{\omega_0}{2\gamma} = 100, \qquad \frac{L_1 - L_2}{L_1} = \frac{2m}{1 + m}`,
      symbols: [
        { tex: String.raw`m, m_{\min}`, key: "pumping_m" },
        { tex: "Q", key: "pumping_Q" },
        { tex: String.raw`\omega_0, \gamma`, key: "pumping_w0g", unit: "1/s" },
        { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
      ],
    },
    timing: {
      tex: String.raw`G(\delta) = 1 + 3\,s\,\cos 2\delta, \qquad s = \frac{\Delta L}{L_1} = 0.05, \quad \delta = 45^\circ`,
      symbols: [
        { tex: "G", key: "pumping_G" },
        { tex: "s", key: "pumping_s" },
        { tex: String.raw`\delta`, key: "pumping_delta", unit: "°" },
      ],
    },
    botafumeiro: {
      tex: String.raw`n = \left\lceil \frac{\ln\big((1 - \cos 82^\circ)/(1 - \cos 13^\circ)\big)}{3\,\ln(L_1/L_2)} \right\rceil, \qquad L_1 = 20.6\ \text{m},\ L_2 = 17.7\ \text{m}`,
      symbols: [
        { tex: "n", key: "pumping_n" },
        { tex: "L_1, L_2", key: "pumping_L12", unit: "m" },
      ],
    },
  },
  spark: {
    least: {
      tex: String.raw`V_B = \frac{B\,pd}{\ln(A\,pd) - \ln[\ln(1 + 1/\gamma_{se})]}, \qquad pd_{\min} = \frac{e\,\ln(1 + 1/\gamma_{se})}{A}`,
      symbols: [
        { tex: "V_B", key: "spark_VB", unit: "V" },
        { tex: "p", key: "spark_p", unit: "Pa" },
        { tex: "d", key: "spark_d", unit: "m" },
        { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
        { tex: "B", key: "spark_B", unit: "V/(Pa·m)" },
        { tex: String.raw`\gamma_{se}`, key: "spark_gamma" },
        { tex: "e", key: "spark_e" },
      ],
    },
    measured_least: {
      tex: String.raw`V_B(pd), \quad pd = 0.567\ \mathrm{torr\cdot cm}, \quad 1\ \mathrm{torr} = \tfrac{101325}{760}\ \mathrm{Pa}`,
      symbols: [
        { tex: "V_B", key: "spark_VB", unit: "V" },
        { tex: "pd", key: "spark_pd", unit: "Pa·m" },
        { tex: String.raw`\mathrm{torr}`, key: "spark_torr", unit: "Pa" },
      ],
    },
    paschen: {
      tex: String.raw`V = 16.65 \cdot 299.792458\ \mathrm{V}, \qquad P\,\delta = 7.5\ \mathrm{cmHg \cdot cm}`,
      symbols: [
        { tex: "V", key: "spark_V", unit: "V" },
        { tex: "P", key: "spark_P", unit: "cmHg" },
        { tex: String.raw`\delta`, key: "spark_delta", unit: "cm" },
      ],
    },
    centimetre: {
      tex: String.raw`V_B = \frac{B\,pd}{\ln(A\,pd) - \ln[\ln(1 + 1/\gamma_{se})]}, \qquad E = \frac{V_B}{d}`,
      symbols: [
        { tex: "V_B", key: "spark_VB", unit: "V" },
        { tex: "pd", key: "spark_pd", unit: "Pa·m" },
        { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
        { tex: "B", key: "spark_B", unit: "V/(Pa·m)" },
        { tex: String.raw`\gamma_{se}`, key: "spark_gamma" },
        { tex: "E", key: "spark_E", unit: "V/m" },
        { tex: "d", key: "spark_d", unit: "m" },
      ],
    },
    wall: {
      tex: String.raw`\ln(A\,pd) - \ln[\ln(1 + 1/\gamma)] = 0 \ \Rightarrow\ pd = \frac{\ln(1 + 1/\gamma)}{A}`,
      symbols: [
        { tex: "pd", key: "spark_pd", unit: "Pa·m" },
        { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
        { tex: String.raw`\gamma`, key: "spark_gamma" },
      ],
    },
    glow: {
      tex: String.raw`pd_{n+1} = \frac{V}{B}\Big(\ln(A\,pd_n) - \ln[\ln(1 + 1/\gamma)]\Big), \qquad pd_0 = \frac{V}{B}`,
      symbols: [
        { tex: "pd_n", key: "spark_pdn", unit: "Pa·m" },
        { tex: "V", key: "spark_Vs", unit: "V" },
        { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
        { tex: "B", key: "spark_B", unit: "V/(Pa·m)" },
        { tex: String.raw`\gamma`, key: "spark_gamma" },
      ],
    },
  },
  goggles: {
    dioptre: {
      tex: String.raw`x_s = P \cdot 1\ \tfrac{\text{cm}}{\text{m}} \cdot L, \qquad P = 30\ \Delta, \quad L = 2\ \text{m}`,
      symbols: [
        { tex: "x_s", key: "goggles_xs", unit: "cm" },
        { tex: "P", key: "goggles_P", unit: "Δ" },
        { tex: "L", key: "goggles_L", unit: "m" },
      ],
    },
    apex: {
      tex: String.raw`d = \arctan\frac{P}{100}, \quad a = \frac{d}{n - 1}, \qquad P = 10\ \Delta, \quad n = 1.5`,
      symbols: [
        { tex: "d", key: "goggles_d", unit: "°" },
        { tex: "a", key: "goggles_a", unit: "°" },
        { tex: "P", key: "goggles_P", unit: "Δ" },
        { tex: "n", key: "goggles_n" },
      ],
    },
    settle: {
      tex: String.raw`c_{i+1} = A\,c_i + B\,(s - c_i), \quad m^* = s - c_\infty, \qquad A = 0.99, \ B = 0.11, \ s = \arctan 0.3`,
      symbols: [
        { tex: "c_i", key: "goggles_c", unit: "°" },
        { tex: "s", key: "goggles_s", unit: "°" },
        { tex: "A, B", key: "goggles_AB" },
        { tex: "m^*", key: "goggles_mstar", unit: "°" },
      ],
    },
    first: {
      tex: String.raw`m_1 = s - c_1 = s, \qquad c_1 = 0, \quad s = 16^\circ`,
      symbols: [
        { tex: "m_1", key: "goggles_m1", unit: "°" },
        { tex: "s", key: "goggles_s", unit: "°" },
        { tex: "c_1", key: "goggles_c", unit: "°" },
      ],
    },
    after: {
      tex: String.raw`\bar m = \frac{1}{30}\sum_{k=1}^{30} m_{120+k}, \qquad m_{120+k} = -c_{120+k}, \quad s = 16^\circ`,
      symbols: [
        { tex: String.raw`\bar m`, key: "goggles_mbar", unit: "°" },
        { tex: "m", key: "goggles_m", unit: "°" },
        { tex: "c", key: "goggles_c", unit: "°" },
        { tex: "s", key: "goggles_s", unit: "°" },
      ],
    },
    share: {
      tex: String.raw`\frac{m_1 - m_2}{m_1} = \frac{s - (s - B\,s)}{s} = B`,
      symbols: [
        { tex: "m_1, m_2", key: "goggles_m12", unit: "°" },
        { tex: "s", key: "goggles_s", unit: "°" },
        { tex: "B", key: "goggles_B" },
      ],
    },
  },
  cylinder: {
    corner: {
      tex: String.raw`C = E_1 + s\,u, \quad s = \frac{(u\cdot v)(v\cdot w) - (v\cdot v)(u\cdot w)}{(u\cdot u)(v\cdot v) - (u\cdot v)^2}, \quad u = A - E_1,\ v = B - E_2,\ w = E_1 - E_2`,
      symbols: [
        { tex: "C", key: "cylinder_C", unit: "m" },
        { tex: "E_1, E_2", key: "cylinder_E12", unit: "m" },
        { tex: "A, B", key: "cylinder_AB", unit: "m" },
        { tex: "s", key: "cylinder_s" },
        { tex: "u, v, w", key: "cylinder_uvw", unit: "m" },
      ],
    },
    front: {
      tex: String.raw`B_x = A_x\,\frac{B_z}{A_z}`,
      symbols: [
        { tex: "B_x", key: "cylinder_Bxy", unit: "m" },
        { tex: "A_x", key: "cylinder_Axy", unit: "m" },
        { tex: "B_z", key: "cylinder_Bz", unit: "m" },
        { tex: "A_z", key: "cylinder_Az", unit: "m" },
      ],
    },
    back: {
      tex: String.raw`B_y = A_y\,\frac{B_z}{A_z}`,
      symbols: [
        { tex: "B_y", key: "cylinder_Bxy", unit: "m" },
        { tex: "A_y", key: "cylinder_Axy", unit: "m" },
        { tex: "B_z", key: "cylinder_Bz", unit: "m" },
        { tex: "A_z", key: "cylinder_Az", unit: "m" },
      ],
    },
    harmonic: {
      tex: String.raw`\rho_v\,\frac{D + z}{D} = \rho_h\,\frac{D - z}{D} \ \Rightarrow\ r = \frac{2\,\rho_v\,\rho_h}{\rho_v + \rho_h}`,
      symbols: [
        { tex: "r", key: "cylinder_r", unit: "m" },
        { tex: String.raw`\rho_v, \rho_h`, key: "cylinder_rho", unit: "m" },
        { tex: "z, D", key: "cylinder_zD", unit: "m" },
      ],
    },
    side: {
      tex: String.raw`d_x = \cos\theta_y\,(\sin\theta_z\,y + \cos\theta_z\,x) - \sin\theta_y\,z, \qquad b_x = \frac{e_z}{d_z}\,d_x + e_x`,
      symbols: [
        { tex: "d_x, d_z", key: "cylinder_d", unit: "m" },
        { tex: "x, y, z", key: "cylinder_xyz", unit: "m" },
        { tex: String.raw`\theta_y, \theta_z`, key: "cylinder_theta", unit: "°" },
        { tex: "e_x, e_z", key: "cylinder_e", unit: "m" },
        { tex: "b_x", key: "cylinder_bx", unit: "m" },
      ],
    },
    length: {
      tex: String.raw`L = \int_0^{2\pi} \bigl|\mathbf{p}'(\varphi)\bigr|\,d\varphi = 8\int_0^{\pi/4} \sqrt{r^2 + r'^2 + z'^2}\;d\varphi`,
      symbols: [
        { tex: "L", key: "cylinder_L", unit: "m" },
        { tex: String.raw`\mathbf{p}`, key: "cylinder_p", unit: "m" },
        { tex: String.raw`\varphi`, key: "cylinder_phi", unit: "°" },
        { tex: "r, z", key: "cylinder_rz", unit: "m" },
      ],
    },
  },
  rings: {
    squares: {
      tex: String.raw`D_m^2 \propto m: \quad D_6^2 : D_1^2 = 12 : 2 = 6, \qquad t = \frac{r^2}{2R}`,
      symbols: [
        { tex: "D_m", key: "rings_D", unit: "m" },
        { tex: "m", key: "rings_m" },
        { tex: "t", key: "rings_t", unit: "m" },
        { tex: "r, R", key: "rings_rR", unit: "m" },
      ],
    },
    newton: {
      tex: String.raw`D_5 = 2\sqrt{5\,\lambda\,R}, \quad \lambda = 0.0000227\ \text{in}, \quad 2R = 182\ \text{in}; \qquad D_5^{\text{Newton}} = \tfrac{16}{79}\ \text{in}`,
      symbols: [
        { tex: "D_5", key: "rings_D5", unit: "m" },
        { tex: String.raw`\lambda`, key: "rings_lambda", unit: "m" },
        { tex: "R", key: "rings_R", unit: "m" },
      ],
    },
    water: {
      tex: String.raw`2\,n\,t = m\,\lambda \ \Rightarrow\ \frac{t_{\text{water}}}{t_{\text{air}}} = \frac{1}{n} = \frac{1}{1.333}; \quad \text{Newton: } 3 : 4`,
      symbols: [
        { tex: "n", key: "rings_n" },
        { tex: "t", key: "rings_t", unit: "m" },
        { tex: "m", key: "rings_m" },
        { tex: String.raw`\lambda`, key: "rings_lambda", unit: "m" },
      ],
    },
    young: {
      tex: String.raw`R_0 = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^2, \quad n_1 = 1.52,\ n_2 = 1.61, \quad n_1 < n_{\text{oil}} = 1.538 < n_2`,
      symbols: [
        { tex: "R_0", key: "rings_R0" },
        { tex: "n_1, n_2", key: "rings_n12" },
        { tex: String.raw`n_{\text{oil}}`, key: "rings_noil" },
      ],
    },
    fizeau: {
      tex: String.raw`N = \frac{(\lambda_1 + \lambda_2)/2}{\lambda_2 - \lambda_1}, \quad \lambda_1 = 588.995\ \text{nm},\ \lambda_2 = 589.592\ \text{nm}`,
      symbols: [
        { tex: "N", key: "rings_N" },
        { tex: String.raw`\lambda_1, \lambda_2`, key: "rings_l12", unit: "m" },
      ],
    },
    contour: {
      tex: String.raw`\Delta t = \frac{\lambda}{2} = 350\ \text{nm}, \qquad k = \frac{h}{\lambda/2} = \frac{1050\ \text{nm}}{350\ \text{nm}}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "rings_dt", unit: "m" },
        { tex: String.raw`\lambda`, key: "rings_lambda", unit: "m" },
        { tex: "h", key: "rings_h", unit: "m" },
        { tex: "k", key: "rings_k" },
      ],
    },
  },
  faraday: {
    turvey: {
      tex: String.raw`\beta = \int V H\,\mathrm{d}l, \quad H(z) = \frac{NI}{2}\left(\frac{z + l/2}{l\sqrt{R^2 + (z + l/2)^2}} - \frac{z - l/2}{l\sqrt{R^2 + (z - l/2)^2}}\right), \quad V = 3.98\ \mu\text{rad/A}`,
      symbols: [
        { tex: String.raw`\beta`, key: "faraday_beta", unit: "°" },
        { tex: "V", key: "faraday_VH", unit: "rad/A" },
        { tex: "H", key: "faraday_H", unit: "A/m" },
        { tex: "N, I", key: "faraday_NI", unit: "A" },
        { tex: "l, R", key: "faraday_lR", unit: "m" },
        { tex: "z", key: "faraday_z", unit: "m" },
      ],
    },
    malus: {
      tex: String.raw`I = I_0\cos^2(\theta - \beta), \quad \theta = 90^\circ, \qquad \beta(\lambda) = \beta(643.3\ \text{nm})\left(\frac{643.3\ \text{nm}}{\lambda}\right)^{2.1}`,
      symbols: [
        { tex: String.raw`I/I_0`, key: "faraday_share" },
        { tex: String.raw`\theta`, key: "faraday_theta", unit: "°" },
        { tex: String.raw`\beta`, key: "faraday_beta", unit: "°" },
        { tex: String.raw`\lambda`, key: "faraday_lambda", unit: "nm" },
      ],
    },
    garnet: {
      tex: String.raw`|V(\lambda)| = \frac{F\lambda_0^2}{\lambda^2 - \lambda_0^2} + G, \qquad F = 820.3\ \text{rad/(T·m)},\ G = -6.2\ \text{rad/(T·m)},\ \lambda_0 = 239.3\ \text{nm}`,
      symbols: [
        { tex: "V", key: "faraday_V", unit: "rad/(T·m)" },
        { tex: String.raw`\lambda`, key: "faraday_lambda", unit: "nm" },
        { tex: "F, G", key: "faraday_FG", unit: "rad/(T·m)" },
        { tex: String.raw`\lambda_0`, key: "faraday_lambda0", unit: "nm" },
      ],
    },
    there_and_back: {
      tex: String.raw`\beta_2 = \beta + \beta = 2\beta, \qquad \alpha_2 = \alpha - \alpha = 0`,
      symbols: [
        { tex: String.raw`\beta, \beta_2`, key: "faraday_beta2", unit: "°" },
        { tex: String.raw`\alpha, \alpha_2`, key: "faraday_alpha", unit: "°" },
      ],
    },
    heavy_glass: {
      tex: String.raw`\frac{\beta_S}{\beta_W} = \frac{6.0}{1.0}`,
      symbols: [{ tex: String.raw`\beta_S, \beta_W`, key: "faraday_betaSW", unit: "°" }],
    },
    blue: {
      tex: String.raw`\frac{V(450\ \text{nm})}{V(643.3\ \text{nm})} = \left(\frac{643.3\ \text{nm}}{450\ \text{nm}}\right)^2, \qquad V \propto \lambda^{-2}`,
      symbols: [
        { tex: "V", key: "faraday_V", unit: "rad/(T·m)" },
        { tex: String.raw`\lambda`, key: "faraday_lambda", unit: "nm" },
      ],
    },
  },
  bottles: {
    inta: {
      tex: String.raw`f_H = \frac{v}{2\pi}\sqrt{\frac{A}{V_0\,L_\text{eq}}}, \qquad V_0 = 2.92\ \text{L},\ A = 8.3\ \text{cm}^2,\ L_\text{eq} = 10.5\ \text{cm},\ v = 343\ \text{m/s}`,
      symbols: [
        { tex: "f_H", key: "bottles_fH", unit: "Hz" },
        { tex: "v", key: "bottles_v", unit: "m/s" },
        { tex: "A", key: "bottles_A", unit: "m²" },
        { tex: "V_0", key: "bottles_V", unit: "m³" },
        { tex: String.raw`L_\text{eq}`, key: "bottles_Leq", unit: "m" },
      ],
    },
    tea: {
      tex: String.raw`f = \frac{c}{2\pi}\sqrt{\frac{A}{V\,L'}}, \quad L' = L + 1.5\,a, \qquad c = 345\ \text{m/s},\ V = 435\ \text{cm}^3,\ a = 14.5\ \text{mm},\ L = 70\ \text{mm}`,
      symbols: [
        { tex: "f", key: "bottles_fH", unit: "Hz" },
        { tex: "c", key: "bottles_c", unit: "m/s" },
        { tex: "A", key: "bottles_A", unit: "m²" },
        { tex: "V", key: "bottles_V", unit: "m³" },
        { tex: "L'", key: "bottles_Leq", unit: "m" },
        { tex: "L", key: "bottles_L", unit: "m" },
        { tex: "a", key: "bottles_a", unit: "m" },
      ],
    },
    sprite: {
      tex: String.raw`x \tan x = \frac{A\,L'}{V}, \quad f = \frac{x\,c}{2\pi L'}, \quad L' = L + 1.5\,r, \qquad V = 2\ \text{L},\ 2r = 0.875\ \text{in},\ L = 1.2\ \text{in}, \quad f_m = 106\ \text{Hz}`,
      symbols: [
        { tex: "x", key: "bottles_x" },
        { tex: "f", key: "bottles_f", unit: "Hz" },
        { tex: "f_m", key: "bottles_fm", unit: "Hz" },
        { tex: "c", key: "bottles_c", unit: "m/s" },
        { tex: "A", key: "bottles_A", unit: "m²" },
        { tex: "V", key: "bottles_V", unit: "m³" },
        { tex: "L'", key: "bottles_Leq", unit: "m" },
        { tex: "L", key: "bottles_L", unit: "m" },
        { tex: "r", key: "bottles_a", unit: "m" },
      ],
    },
    octave: {
      tex: String.raw`\frac{f_H(V/4)}{f_H(V)} = \sqrt{\frac{V}{V/4}} = 2 = \left(\sqrt[12]{2}\right)^{12}`,
      symbols: [
        { tex: "f_H", key: "bottles_fH", unit: "Hz" },
        { tex: "V", key: "bottles_V", unit: "m³" },
      ],
    },
    end: {
      tex: String.raw`L' - L = 1.5\,r, \qquad \Delta_\text{out} + \Delta_\text{in} = 0.6133\,r + 0.82\,r = 1.4333\,r`,
      symbols: [
        { tex: "L' - L", key: "bottles_end", unit: "m" },
        { tex: String.raw`\Delta_\text{out}, \Delta_\text{in}`, key: "bottles_ends", unit: "m" },
        { tex: "r", key: "bottles_a", unit: "m" },
      ],
    },
    series: {
      tex: String.raw`x \tan x = q = \frac{A\,L'}{V} \;\Rightarrow\; x^2 \approx \frac{q}{1 + q/3}, \quad f \approx \frac{f_H}{\sqrt{1 + q/3}}, \qquad V = \tfrac14 \cdot 750\ \text{cm}^3`,
      symbols: [
        { tex: "x", key: "bottles_x" },
        { tex: "q", key: "bottles_q" },
        { tex: "f", key: "bottles_f", unit: "Hz" },
        { tex: "f_H", key: "bottles_fH", unit: "Hz" },
        { tex: "A", key: "bottles_A", unit: "m²" },
        { tex: "V", key: "bottles_V", unit: "m³" },
        { tex: "L'", key: "bottles_Leq", unit: "m" },
      ],
    },
  },
  piston: {
    engine: {
      tex: String.raw`T_2 = T_1\left(\frac{V_1}{V_2}\right)^{\gamma - 1}, \qquad T_1 = 300\ \text{K}, \quad \frac{V_1}{V_2} = 10, \quad \gamma = \frac{7}{5}`,
      symbols: [
        { tex: "T_2", key: "piston_T2", unit: "K" },
        { tex: "T_1", key: "piston_T1", unit: "K" },
        { tex: "V_1/V_2", key: "piston_V12" },
        { tex: String.raw`\gamma`, key: "piston_gamma" },
      ],
    },
    ucsb: {
      tex: String.raw`p_2 = p_1\left(\frac{V_1}{V_2}\right)^{\gamma}, \qquad p_1 = 1\ \text{atm}, \quad \frac{V_1}{V_2} = 15, \quad \gamma = 1.40`,
      symbols: [
        { tex: "p_2", key: "piston_p2", unit: "atm" },
        { tex: "p_1", key: "piston_p1", unit: "atm" },
        { tex: "V_1/V_2", key: "piston_V12" },
        { tex: String.raw`\gamma`, key: "piston_gamma" },
      ],
    },
    cotton: {
      tex: String.raw`\frac{V_0}{V} = \left(\frac{T_z}{T_0}\right)^{1/(\gamma - 1)}, \qquad T_z = 455\ ^\circ\text{F} = 508.15\ \text{K}, \quad T_0 = 293.15\ \text{K}`,
      symbols: [
        { tex: "V_0/V", key: "piston_r" },
        { tex: "T_z", key: "piston_Tz", unit: "K" },
        { tex: "T_0", key: "piston_T0", unit: "K" },
        { tex: String.raw`\gamma`, key: "piston_gamma" },
      ],
    },
    work: {
      tex: String.raw`-W = \alpha\,P_1 V_1\left(\left(\frac{V_2}{V_1}\right)^{1 - \gamma} - 1\right), \qquad \alpha = \frac{5}{2}, \quad V_1 = \pi\,(3.25\ \text{mm})^2 \cdot 10\ \text{cm}, \quad \frac{V_1}{V_2} = 25`,
      symbols: [
        { tex: "W", key: "piston_W", unit: "J" },
        { tex: String.raw`\alpha`, key: "piston_alpha" },
        { tex: "P_1", key: "piston_P1", unit: "Pa" },
        { tex: "V_1", key: "piston_V1", unit: "m³" },
        { tex: "V_1/V_2", key: "piston_V12" },
      ],
    },
    slow: {
      tex: String.raw`p_2 = p_1\,\frac{V_1}{V_2}, \qquad p_1 = 101\,325\ \text{Pa}, \quad \frac{V_1}{V_2} = 2`,
      symbols: [
        { tex: "p_2", key: "piston_p2_pa", unit: "Pa" },
        { tex: "p_1", key: "piston_p1_pa", unit: "Pa" },
        { tex: "V_1/V_2", key: "piston_V12" },
      ],
    },
  },
  dilemma: {
    invade: {
      tex: String.raw`\bar u = (1 - w)\left(T + \frac{wP}{1 - w}\right) = R, \qquad w = \frac{T - R}{T - P} = \frac{1}{2}, \quad T = 5,\ R = 3,\ P = 1`,
      symbols: [
        { tex: String.raw`\bar u`, key: "dilemma_u" },
        { tex: "w", key: "dilemma_w" },
        { tex: "T", key: "dilemma_T" },
        { tex: "R", key: "dilemma_R" },
        { tex: "P", key: "dilemma_P" },
      ],
    },
    echo: {
      tex: String.raw`\bar u = \frac{R + S + T + P}{4}, \qquad \varepsilon = 0.05, \quad w = 0.9999`,
      symbols: [
        { tex: String.raw`\bar u`, key: "dilemma_u_tft" },
        { tex: "R", key: "dilemma_R" },
        { tex: "S", key: "dilemma_S" },
        { tex: "T", key: "dilemma_T" },
        { tex: "P", key: "dilemma_P" },
        { tex: String.raw`\varepsilon`, key: "dilemma_eps" },
        { tex: "w", key: "dilemma_w" },
      ],
    },
    repair: {
      tex: String.raw`\bar u = R + \varepsilon\,(T + 2P + S - 4R), \qquad \varepsilon = 0.01, \quad w = 0.9999`,
      symbols: [
        { tex: String.raw`\bar u`, key: "dilemma_u_wsls" },
        { tex: "R", key: "dilemma_R" },
        { tex: "T", key: "dilemma_T" },
        { tex: "P", key: "dilemma_P" },
        { tex: "S", key: "dilemma_S" },
        { tex: String.raw`\varepsilon`, key: "dilemma_eps" },
      ],
    },
    exploited: {
      tex: String.raw`\bar u = \frac{P + T}{2}, \qquad \varepsilon = 0, \quad w = 0.9999`,
      symbols: [
        { tex: String.raw`\bar u`, key: "dilemma_u_alld" },
        { tex: "P", key: "dilemma_P" },
        { tex: "T", key: "dilemma_T" },
      ],
    },
    generous: {
      tex: String.raw`g = \min\left\{1 - \frac{T - R}{R - S},\ \frac{R - P}{T - P}\right\}, \qquad T = 5,\ R = 3,\ P = 1,\ S = 0`,
      symbols: [
        { tex: "g", key: "dilemma_g" },
        { tex: "T", key: "dilemma_T" },
        { tex: "R", key: "dilemma_R" },
        { tex: "P", key: "dilemma_P" },
        { tex: "S", key: "dilemma_S" },
      ],
    },
    one_shot: {
      tex: String.raw`p^* = p\,\frac{V}{\bar V}, \qquad p = \frac{1}{7}, \quad V = \frac{29}{7}, \quad \bar V = \frac{134.25}{49}`,
      symbols: [
        { tex: "p^*", key: "dilemma_pstar" },
        { tex: "p", key: "dilemma_p" },
        { tex: "V", key: "dilemma_V" },
        { tex: String.raw`\bar V`, key: "dilemma_Vbar" },
      ],
    },
  },
  ballistic: {
    textbook: {
      tex: String.raw`m_b\,v_0 = (m_b + m_p)\,v_1, \quad \tfrac12\,v_1^2 = g\,h \ \Rightarrow\ h = \frac{1}{2g}\left(\frac{m_b\,v_0}{m_b + m_p}\right)^2, \qquad m_b = 57.7\ \text{g},\ m_p = 1\ \text{kg},\ v_0 = 15\ \text{m/s}`,
      symbols: [
        { tex: "h", key: "ballistic_h", unit: "m" },
        { tex: "m_b", key: "ballistic_mbullet", unit: "kg" },
        { tex: "m_p", key: "ballistic_mp", unit: "kg" },
        { tex: "v_0", key: "ballistic_v0", unit: "m/s" },
        G,
      ],
    },
    bounce: {
      tex: String.raw`v_b = \frac{m_a u_a + m_b u_b + m_a\,e\,(u_a - u_b)}{m_a + m_b}, \quad h = \frac{v_b^2}{2g}, \qquad m_a = 57.7\ \text{g},\ m_b = 1\ \text{kg},\ u_a = 15\ \text{m/s},\ u_b = 0,\ e = 0.75`,
      symbols: [
        { tex: "v_b", key: "ballistic_vB", unit: "m/s" },
        { tex: "m_a", key: "ballistic_mA", unit: "kg" },
        { tex: "m_b", key: "ballistic_mB", unit: "kg" },
        { tex: "u_a", key: "ballistic_uA", unit: "m/s" },
        { tex: "e", key: "ballistic_e" },
        { tex: "h", key: "ballistic_h", unit: "m" },
        G,
      ],
    },
    lost: {
      tex: String.raw`\frac{-\Delta T}{\tfrac12\,m_a u_a^2} = (1 - e^2)\,\frac{m_b}{m_a + m_b}, \qquad e = 0,\ m_a = 57.7\ \text{g},\ m_b = 1\ \text{kg}`,
      symbols: [
        { tex: String.raw`\Delta T`, key: "ballistic_dT", unit: "J" },
        { tex: "m_a", key: "ballistic_mA", unit: "kg" },
        { tex: "m_b", key: "ballistic_mB", unit: "kg" },
        { tex: "u_a", key: "ballistic_uA", unit: "m/s" },
        { tex: "e", key: "ballistic_e" },
      ],
    },
    reduced: {
      tex: String.raw`M_s = p \cdot \frac{62\tfrac23}{66} \cdot \frac{52}{66}, \qquad p = 56\ \text{lb}\ 3\ \text{oz} = 56\tfrac{3}{16}\ \text{lb}`,
      symbols: [
        { tex: "M_s", key: "ballistic_Ms", unit: "lb" },
        { tex: "p", key: "ballistic_p", unit: "lb" },
      ],
    },
    hutton: {
      tex: String.raw`v = 614.58\,g\,c\,\frac{p + b}{b\,i\,r\,n}, \qquad g = 52,\ c = 17\tfrac14,\ i = 66,\ r = 71\tfrac18\ \text{in};\ p = 56\tfrac{3}{16},\ b = \tfrac{1}{12}\ \text{lb};\ n = \frac{200 \cdot 60}{253}`,
      symbols: [
        { tex: "v", key: "ballistic_v", unit: "ft/s" },
        { tex: "g", key: "ballistic_g", unit: "in" },
        { tex: "c", key: "ballistic_c", unit: "in" },
        { tex: "i", key: "ballistic_i", unit: "in" },
        { tex: "r", key: "ballistic_r", unit: "in" },
        { tex: "p", key: "ballistic_p", unit: "lb" },
        { tex: "b", key: "ballistic_b", unit: "lb" },
        { tex: "n", key: "ballistic_n", unit: "1/min" },
      ],
    },
    period: {
      tex: String.raw`T = 4\sqrt{\frac{L}{g}}\;K\!\left(\sin\frac{\theta_0}{2}\right), \qquad L = 1\ \text{m},\ \theta_0 = 10^\circ`,
      symbols: [
        { tex: "T", key: "ballistic_T", unit: "s" },
        { tex: "L", key: "ballistic_L", unit: "m" },
        { tex: "K", key: "ballistic_K" },
        THETA0,
        G,
      ],
    },
  },
  tablecloth: {
    least_speed: {
      tex: String.raw`v_{\min} = \left(\sqrt{1 + \frac{\mu_D}{\mu_T}} + \frac{1}{\sqrt{1 + \mu_D/\mu_T}}\right)\sqrt{\frac{R\,\mu_D\,g}{2}}, \qquad R = 0.3\ \text{m}, \quad \mu_D = 0.2, \quad \mu_T = 0.4`,
      symbols: [
        { tex: String.raw`v_{\min}`, key: "tablecloth_vmin", unit: "m/s" },
        { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
        { tex: String.raw`\mu_T`, key: "tablecloth_muT" },
        { tex: "R", key: "tablecloth_R", unit: "m" },
        G,
      ],
    },
    at_edge: {
      tex: String.raw`d = \frac{v_V^2}{2g}\left(\frac{1}{\mu_D} + \frac{1}{\mu_T}\right) = R \quad \text{at} \quad v = v_{\min}`,
      symbols: [
        { tex: "d", key: "tablecloth_d", unit: "m" },
        { tex: "v_V", key: "tablecloth_vV", unit: "m/s" },
        { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
        { tex: String.raw`\mu_T`, key: "tablecloth_muT" },
        { tex: "R", key: "tablecloth_R", unit: "m" },
        { tex: String.raw`v_{\min}`, key: "tablecloth_vmin", unit: "m/s" },
        G,
      ],
    },
    off_speed: {
      tex: String.raw`v_V = v\left(1 - \sqrt{1 - \frac{2\,\mu_D\,g\,R}{v^2}}\right), \qquad v = 2\ \text{m/s}, \quad R = 0.3\ \text{m}, \quad \mu_D = 0.2`,
      symbols: [
        { tex: "v_V", key: "tablecloth_vV", unit: "m/s" },
        { tex: "v", key: "tablecloth_v", unit: "m/s" },
        { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
        { tex: "R", key: "tablecloth_R", unit: "m" },
        G,
      ],
    },
    slide: {
      tex: String.raw`d = \frac{v_V^2}{2g}\left(\frac{1}{\mu_D} + \frac{1}{\mu_T}\right), \qquad v = 1.5\ \text{m/s}, \quad R = 0.4\ \text{m}, \quad \mu_D = 0.16, \quad \mu_T = 0.4`,
      symbols: [
        { tex: "d", key: "tablecloth_d", unit: "m" },
        { tex: "v_V", key: "tablecloth_vV", unit: "m/s" },
        { tex: "v", key: "tablecloth_v", unit: "m/s" },
        { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
        { tex: String.raw`\mu_T`, key: "tablecloth_muT" },
        { tex: "R", key: "tablecloth_R", unit: "m" },
        G,
      ],
    },
    leave_speed: {
      tex: String.raw`\kappa^2 = \frac{v^2}{2\,\mu_D\,g\,R} \ge 1 \ \Rightarrow\ v_1 = \sqrt{2\,\mu_D\,g\,R}, \qquad R = 0.3\ \text{m}, \quad \mu_D = 0.2`,
      symbols: [
        { tex: String.raw`\kappa`, key: "tablecloth_kappa" },
        { tex: "v", key: "tablecloth_v", unit: "m/s" },
        { tex: "v_1", key: "tablecloth_v1", unit: "m/s" },
        { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
        { tex: "R", key: "tablecloth_R", unit: "m" },
        G,
      ],
    },
    impulse: {
      tex: String.raw`J = \mu_D\,m\,g\,t, \qquad v\,t - \tfrac{1}{2}\mu_D\,g\,t^2 = R, \qquad v = 1.5\ \text{m/s}, \quad R = 0.4\ \text{m}, \quad \mu_D = 0.16, \quad m = 0.6\ \text{kg}`,
      symbols: [
        { tex: "J", key: "tablecloth_J", unit: "N·s" },
        { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
        { tex: "m", key: "tablecloth_m", unit: "kg" },
        { tex: "t", key: "tablecloth_t", unit: "s" },
        { tex: "v", key: "tablecloth_v", unit: "m/s" },
        { tex: "R", key: "tablecloth_R", unit: "m" },
        G,
      ],
    },
  },
  hover: {
    coin: {
      tex: String.raw`\Delta p_c = \frac{W}{A_c} = \frac{m\,g}{\pi R_c^2}, \qquad m = 0.013\ \text{kg}, \quad R_c = 0.0155\ \text{m}`,
      symbols: [
        { tex: String.raw`\Delta p_c`, key: "hover_p", unit: "Pa" },
        { tex: "W", key: "hover_W", unit: "N" },
        { tex: "A_c", key: "hover_Ac", unit: "m²" },
        { tex: "m", key: "hover_m", unit: "kg" },
        G,
        { tex: "R_c", key: "hover_Rc", unit: "m" },
      ],
    },
    paper: {
      tex: String.raw`\Delta p_c = \frac{W}{A_c} = m_A\,g, \qquad m_A = 80\ \text{g/m}^2`,
      symbols: [
        { tex: String.raw`\Delta p_c`, key: "hover_p", unit: "Pa" },
        { tex: "W", key: "hover_W", unit: "N" },
        { tex: "A_c", key: "hover_Ac", unit: "m²" },
        { tex: "m_A", key: "hover_mA", unit: "kg/m²" },
        G,
      ],
    },
    feed: {
      tex: String.raw`q = \frac{1}{s^2}\,C_d\,\frac{\pi d^2}{4}\,\sqrt{\frac{2\,(p_s - p)}{\rho}}, \qquad C_d = 0.61, \quad d = 1.5\ \text{mm}, \quad s = 25\ \text{mm}, \quad p_s = 150\ \text{Pa}`,
      symbols: [
        { tex: "q", key: "hover_q", unit: "m/s" },
        { tex: "s", key: "hover_s", unit: "m" },
        { tex: "C_d", key: "hover_Cd" },
        { tex: "d", key: "hover_d", unit: "m" },
        { tex: "p_s", key: "hover_ps", unit: "Pa" },
        { tex: "p", key: "hover_p", unit: "Pa" },
        { tex: String.raw`\rho`, key: "hover_rho", unit: "kg/m³" },
      ],
    },
    film: {
      tex: String.raw`-\frac{dp}{dr} = \frac{12\,\mu}{h^3}\cdot\frac{q\,r}{2}, \qquad \frac{1}{\pi R^2}\int_0^R p\,2\pi r\,dr + \frac{\rho\,V^2}{2} = \frac{m\,g}{\pi R^2}, \qquad V = \frac{q\,R}{2\,h}`,
      symbols: [
        { tex: "p", key: "hover_p", unit: "Pa" },
        { tex: "r", key: "hover_r", unit: "m" },
        { tex: String.raw`\mu`, key: "hover_mu", unit: "Pa·s" },
        { tex: "h", key: "hover_h", unit: "m" },
        { tex: "q", key: "hover_q", unit: "m/s" },
        { tex: "R", key: "hover_R", unit: "m" },
        { tex: String.raw`\rho`, key: "hover_rho", unit: "kg/m³" },
        { tex: "V", key: "hover_V", unit: "m/s" },
        { tex: "m", key: "hover_m", unit: "kg" },
        G,
      ],
    },
    slide: {
      tex: String.raw`d = \frac{v^2}{2\,\mu\,g}, \qquad v = 1\ \text{m/s}, \quad \mu = 0.3`,
      symbols: [
        { tex: "d", key: "hover_d0", unit: "m" },
        { tex: "v", key: "hover_v", unit: "m/s" },
        { tex: String.raw`\mu`, key: "hover_muk" },
        G,
      ],
    },
    glide: {
      tex: String.raw`m\,\frac{dv}{dt} = -\frac{\mu\,A}{h}\,v - \frac{1}{2}\,\rho\,c_d\,D\,H\,v^2, \qquad v(0) = 3\ \text{m/s}, \qquad x_\infty = \int_0^\infty v\,dt`,
      symbols: [
        { tex: "m", key: "hover_m", unit: "kg" },
        { tex: "v", key: "hover_v", unit: "m/s" },
        { tex: "t", key: "hover_t", unit: "s" },
        { tex: String.raw`\mu`, key: "hover_mu", unit: "Pa·s" },
        { tex: "A", key: "hover_A", unit: "m²" },
        { tex: "h", key: "hover_h", unit: "m" },
        { tex: String.raw`\rho`, key: "hover_rho", unit: "kg/m³" },
        { tex: "c_d", key: "hover_cd" },
        { tex: "D", key: "hover_D", unit: "m" },
        { tex: "H", key: "hover_H", unit: "m" },
        { tex: String.raw`x_\infty`, key: "hover_x", unit: "m" },
      ],
    },
  },
  pedal: {
    cup_heat: {
      tex: String.raw`Q = m\,c\,(T_b - T_0), \qquad m = 0.25\ \text{kg}, \quad c = 4184\ \text{J/(kg·K)}, \quad T_0 = 15\ \text{°C}, \quad T_b = 100\ \text{°C}`,
      symbols: [
        { tex: "Q", key: "pedal_Q", unit: "J" },
        { tex: "m", key: "pedal_m", unit: "kg" },
        { tex: "c", key: "pedal_c", unit: "J/(kg·K)" },
        { tex: "T_0", key: "pedal_T0", unit: "°C" },
        { tex: "T_b", key: "pedal_Tb", unit: "°C" },
      ],
    },
    boil_time: {
      tex: String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = P_h - hA\,(T - T_R), \qquad P_h = I^2 R_h = 84.22\ \text{W}, \quad hA = 0.5\ \text{W/K}, \quad T_R = 20\ \text{°C}, \quad T(t_b) = 100\ \text{°C}`,
      symbols: [
        { tex: "T", key: "pedal_T", unit: "°C" },
        { tex: "t", key: "pedal_t", unit: "s" },
        { tex: "P_h", key: "pedal_Ph", unit: "W" },
        { tex: "hA", key: "pedal_hA", unit: "W/K" },
        { tex: "T_R", key: "pedal_TR", unit: "°C" },
        { tex: "t_b", key: "pedal_tb", unit: "s" },
      ],
    },
    food: {
      tex: String.raw`E = \frac{P\,t}{\eta_m}, \qquad P = 100\ \text{W}, \quad t = 3600\ \text{s}, \quad \eta_m = 0.25, \quad 1\ \text{kcal} = 4184\ \text{J}`,
      symbols: [
        { tex: "E", key: "pedal_food", unit: "kcal" },
        { tex: "P", key: "pedal_P", unit: "W" },
        { tex: "t", key: "pedal_t", unit: "s" },
        { tex: String.raw`\eta_m`, key: "pedal_eta_m" },
      ],
    },
    socket: {
      tex: String.raw`K = \frac{Q}{3.6\ \text{MJ/kWh}} \cdot 26.5\ \text{Rp./kWh}, \qquad Q = 88\,910\ \text{J}`,
      symbols: [
        { tex: "K", key: "pedal_K", unit: "Rp." },
        { tex: "Q", key: "pedal_Q", unit: "J" },
      ],
    },
    generator: {
      tex: String.raw`E = k\,\omega, \quad I = \frac{E}{R + R_h}, \quad \tau = k\,I + \tau_f, \quad P = \frac{\tau\,\omega}{\eta_d}, \qquad \omega = 30 \cdot 2\pi\ \text{s}^{-1}, \quad k = 0.06\ \text{V·s}, \quad R = 0.15\ \Omega, \quad R_h = 1.2\ \Omega, \quad \tau_f = 0.02\ \text{N·m}, \quad \eta_d = 0.95`,
      symbols: [
        { tex: "E", key: "pedal_E", unit: "V" },
        { tex: "k", key: "pedal_k", unit: "V·s" },
        { tex: String.raw`\omega`, key: "pedal_omega", unit: "rad/s" },
        { tex: "I", key: "pedal_I", unit: "A" },
        { tex: "R", key: "pedal_R", unit: "Ω" },
        { tex: "R_h", key: "pedal_Rh", unit: "Ω" },
        { tex: String.raw`\tau`, key: "pedal_torque", unit: "N·m" },
        { tex: String.raw`\tau_f`, key: "pedal_tau_f", unit: "N·m" },
        { tex: "P", key: "pedal_P", unit: "W" },
        { tex: String.raw`\eta_d`, key: "pedal_eta_d" },
      ],
    },
    pedal_force: {
      tex: String.raw`F = \frac{P}{\omega_c\,L}, \qquad \omega_c = \frac{2\pi n}{60\ \text{s}}, \quad P = 100\ \text{W}, \quad n = 58.898\ \text{min}^{-1}, \quad L = 0.17\ \text{m}`,
      symbols: [
        { tex: "F", key: "pedal_F", unit: "N" },
        { tex: "P", key: "pedal_P", unit: "W" },
        { tex: String.raw`\omega_c`, key: "pedal_omega_c", unit: "rad/s" },
        { tex: "n", key: "pedal_n", unit: "1/min" },
        { tex: "L", key: "pedal_L", unit: "m" },
      ],
    },
  },
  pupil: {
    demonstration: {
      tex: String.raw`D = D_{SD}(F) + (y - y_0)\left[0.021323 - 0.0095623\,D_{SD}(F)\right], \qquad D_{SD}(F) = 7.75 - 5.75\,\frac{(F/846)^{0.41}}{(F/846)^{0.41} + 2}, \qquad F = L\,\pi\left(\frac{\theta}{2}\right)^2 M(e)`,
      symbols: [
        { tex: "D", key: "pupil_D", unit: "mm" },
        { tex: "D_{SD}", key: "pupil_Dsd", unit: "mm" },
        { tex: "F", key: "pupil_F", unit: "cd·°²/m²" },
        { tex: "y", key: "pupil_y", unit: "a" },
        { tex: "y_0", key: "pupil_y0", unit: "a" },
        { tex: "L", key: "pupil_L", unit: "cd/m²" },
        { tex: String.raw`\theta`, key: "pupil_theta", unit: "°" },
        { tex: "M(e)", key: "pupil_M" },
        { tex: "e", key: "pupil_e" },
      ],
    },
    one_eye: {
      tex: String.raw`F = L\,a\,M(e), \quad M(1) = 0.1,\ M(2) = 1 \qquad\Rightarrow\qquad D(100\ \text{cd/m}^2,\ e = 1) = D(10\ \text{cd/m}^2,\ e = 2)`,
      symbols: [
        { tex: "F", key: "pupil_F", unit: "cd·°²/m²" },
        { tex: "L", key: "pupil_L", unit: "cd/m²" },
        { tex: "a", key: "pupil_a", unit: "°²" },
        { tex: "M(e)", key: "pupil_M" },
        { tex: "e", key: "pupil_e" },
        { tex: "D", key: "pupil_D", unit: "mm" },
      ],
    },
    winn: {
      tex: String.raw`D_W = b + s\,y = 8.046\ \text{mm} - 0.043\ \tfrac{\text{mm}}{\text{a}} \cdot 50\ \text{a}, \qquad \frac{1\ \text{mm}}{\sqrt{91}}`,
      symbols: [
        { tex: "D_W", key: "pupil_Dw", unit: "mm" },
        { tex: "b", key: "pupil_b", unit: "mm" },
        { tex: "s", key: "pupil_s", unit: "mm/a" },
        { tex: "y", key: "pupil_y", unit: "a" },
      ],
    },
    troland: {
      tex: String.raw`T = L \cdot p, \qquad p = \frac{\pi\,d^2}{4}`,
      symbols: [
        { tex: "T", key: "pupil_T", unit: "Td" },
        { tex: "L", key: "pupil_L", unit: "cd/m²" },
        { tex: "p", key: "pupil_p", unit: "mm²" },
        { tex: "d", key: "pupil_d", unit: "mm" },
      ],
    },
    span: {
      tex: String.raw`k = \frac{p_0}{p_1} = \left(\frac{d(10^{-4}\ \text{cd/m}^2)}{d(10^{4}\ \text{cd/m}^2)}\right)^2`,
      symbols: [
        { tex: "k", key: "pupil_k" },
        { tex: "p_0, p_1", key: "pupil_p01", unit: "mm²" },
        { tex: "d", key: "pupil_d", unit: "mm" },
      ],
    },
    fit: {
      tex: String.raw`\log_{10} T \approx s_T \log_{10} L + b_T, \qquad s_T = \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}, \qquad x_i = -4 + \frac{i}{10},\ i = 0 \ldots 80`,
      symbols: [
        { tex: "T", key: "pupil_T", unit: "Td" },
        { tex: "L", key: "pupil_L", unit: "cd/m²" },
        { tex: "s_T", key: "pupil_slope" },
        { tex: "b_T", key: "pupil_intercept" },
        { tex: String.raw`x_i, y_i`, key: "pupil_xy" },
      ],
    },
  },
  hotspot: {
    image: {
      tex: String.raw`\frac{1}{g} + \frac{1}{b} = \frac{1}{f} \qquad\Rightarrow\qquad b = \frac{1}{1/f - 1/g}`,
      symbols: [
        { tex: "g", key: "hotspot_g", unit: "m" },
        { tex: "b", key: "hotspot_b", unit: "m" },
        { tex: "f", key: "hotspot_f", unit: "m" },
      ],
    },
    spot: {
      tex: String.raw`m = -\frac{b}{g}, \qquad s' = \lvert m\rvert\,s = s\,\frac{b}{g}`,
      symbols: [
        { tex: "m", key: "hotspot_m" },
        { tex: "b", key: "hotspot_b", unit: "m" },
        { tex: "g", key: "hotspot_g", unit: "m" },
        { tex: "s", key: "hotspot_s", unit: "m" },
        { tex: "s'", key: "hotspot_sp", unit: "m" },
      ],
    },
    image_light: {
      tex: String.raw`E = R\,L\,\pi\sin^2\theta, \quad L = \frac{I}{\pi s^2/4}, \quad I = \frac{2\,\eta\,P}{4\pi}, \quad \sin^2\theta = \frac{a^2}{a^2 + b^2}`,
      symbols: [
        { tex: "E", key: "hotspot_E", unit: "W/m²" },
        { tex: "R", key: "hotspot_R" },
        { tex: "L", key: "hotspot_L", unit: "W/(m²·sr)" },
        { tex: String.raw`\theta`, key: "hotspot_theta", unit: "rad" },
        { tex: "I", key: "hotspot_I", unit: "W/sr" },
        { tex: "s", key: "hotspot_s", unit: "m" },
        { tex: String.raw`\eta`, key: "hotspot_eta" },
        { tex: "P", key: "hotspot_P", unit: "W" },
        { tex: "a", key: "hotspot_a", unit: "m" },
        { tex: "b", key: "hotspot_b", unit: "m" },
      ],
    },
    focus: {
      tex: String.raw`\rho = \frac{s\,b}{2g}\cdot\frac{f}{b - f}, \qquad E = R\,L\,\pi\,\frac{\rho^2}{\rho^2 + f^2}`,
      symbols: [
        { tex: String.raw`\rho`, key: "hotspot_rho", unit: "m" },
        { tex: "s", key: "hotspot_s", unit: "m" },
        { tex: "b", key: "hotspot_b", unit: "m" },
        { tex: "g", key: "hotspot_g", unit: "m" },
        { tex: "f", key: "hotspot_f", unit: "m" },
        { tex: "E", key: "hotspot_E", unit: "W/m²" },
        { tex: "R", key: "hotspot_R" },
        { tex: "L", key: "hotspot_L", unit: "W/(m²·sr)" },
      ],
    },
    sun_limit: {
      tex: String.raw`L_\odot = \frac{E_\odot}{\Omega}, \quad \Omega = 2\pi\,(1 - \cos\alpha), \quad \sin\alpha = \frac{R_\odot}{\text{au}}, \qquad E_{\max} = R\,\pi\,L_\odot`,
      symbols: [
        { tex: String.raw`L_\odot`, key: "hotspot_Lsun", unit: "W/(m²·sr)" },
        { tex: String.raw`E_\odot`, key: "hotspot_Esun", unit: "W/m²" },
        { tex: String.raw`\Omega`, key: "hotspot_Omega", unit: "sr" },
        { tex: String.raw`\alpha`, key: "hotspot_alpha", unit: "rad" },
        { tex: String.raw`R_\odot`, key: "hotspot_Rsun", unit: "m" },
        { tex: String.raw`\text{au}`, key: "hotspot_au", unit: "m" },
        { tex: String.raw`E_{\max}`, key: "hotspot_Emax", unit: "W/m²" },
        { tex: "R", key: "hotspot_R" },
      ],
    },
    card: {
      tex: String.raw`2\sigma\left(T^4 - T_0^4\right) = E`,
      symbols: [
        { tex: String.raw`\sigma`, key: "hotspot_sigma", unit: "W/(m²·K⁴)" },
        { tex: "T", key: "hotspot_T", unit: "K" },
        { tex: "T_0", key: "hotspot_T0", unit: "K" },
        { tex: "E", key: "hotspot_E", unit: "W/m²" },
      ],
    },
  },
  solar: {
    open_circuit: {
      tex: String.raw`V_{OC} = \frac{nkT}{q}\,\ln\!\left(\frac{I_L}{I_0} + 1\right), \qquad \frac{kT}{q} = 25.85\ \text{mV}, \quad n = 1, \quad I_L = 35\ \text{mA/cm}^2 \cdot 10\ \text{cm}^2, \quad I_0 = 10^{-12}\ \text{A/cm}^2 \cdot 10\ \text{cm}^2`,
      symbols: [
        { tex: "V_{OC}", key: "solar_Voc", unit: "V" },
        { tex: "kT/q", key: "solar_kTq", unit: "V" },
        { tex: "n", key: "solar_n" },
        { tex: "I_L", key: "solar_IL", unit: "A" },
        { tex: "I_0", key: "solar_I0", unit: "A" },
      ],
    },
    doubling: {
      tex: String.raw`V'_{OC} = V_{OC} + \frac{nkT}{q}\,\ln X, \qquad X = \frac{E(25\ \text{cm})}{E(35.36\ \text{cm})} = 2, \qquad E \propto \frac{1}{d^2}`,
      symbols: [
        { tex: "V'_{OC}", key: "solar_Voc2", unit: "V" },
        { tex: "V_{OC}", key: "solar_Voc", unit: "V" },
        { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
        { tex: "X", key: "solar_X" },
        { tex: "E", key: "solar_E", unit: "W/m²" },
        { tex: "d", key: "solar_d", unit: "m" },
      ],
    },
    fill_factor: {
      tex: String.raw`FF_0 = \frac{v_{oc} - \ln(v_{oc} + 0.72)}{v_{oc} + 1}, \quad FF_s = FF_0\,(1 - 1.1\,r_s) + \frac{r_s^2}{5.4}, \quad FF = FF_s\left(1 - \frac{v_{oc} + 0.7}{v_{oc}}\,\frac{FF_s}{r_{sh}}\right), \qquad v_{oc} = \frac{V_{OC}}{nkT/q}, \quad r = \frac{R}{V_{OC}/I_{SC}}`,
      symbols: [
        { tex: "FF, FF_0, FF_s", key: "solar_FF" },
        { tex: "v_{oc}", key: "solar_voc_norm" },
        { tex: "r_s, r_{sh}", key: "solar_r" },
        { tex: "R", key: "solar_R_cell", unit: "Ω" },
        { tex: "V_{OC}", key: "solar_Voc", unit: "V" },
        { tex: "I_{SC}", key: "solar_Isc", unit: "A" },
        { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
      ],
    },
    weakest: {
      tex: String.raw`3\,V_{lit}(I) + V_{half}(I) = 0, \qquad I = I_L - I_0\left(e^{(V + I R_s)/(nkT/q)} - 1\right) - \frac{V + I R_s}{R_{sh}}, \qquad R_s = 0.13\ \Omega, \quad R_{sh} = 100\ \Omega`,
      symbols: [
        { tex: "V_{lit}, V_{half}", key: "solar_Vcells", unit: "V" },
        { tex: "V", key: "solar_V", unit: "V" },
        { tex: "I", key: "solar_I", unit: "A" },
        { tex: "I_L", key: "solar_IL", unit: "A" },
        { tex: "I_0", key: "solar_I0", unit: "A" },
        { tex: "R_s, R_{sh}", key: "solar_R", unit: "Ω" },
        { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
      ],
    },
    motor_point: {
      tex: String.raw`I_{row}\!\left(\tfrac{V}{4}\right) = I = \frac{V - k\,\omega}{R}, \qquad k\,I - \tau_f = b\,\omega, \qquad k = 4\ \text{mV·s}, \quad R = 4\ \Omega, \quad \tau_f = 0.2\ \text{mN·m}, \quad b = 4\ \mu\text{N·m·s}`,
      symbols: [
        { tex: "I_{row}", key: "solar_Irow", unit: "A" },
        { tex: "V", key: "solar_Vmotor", unit: "V" },
        { tex: "I", key: "solar_I", unit: "A" },
        { tex: "k", key: "solar_k", unit: "V·s" },
        { tex: String.raw`\omega`, key: "solar_omega", unit: "rad/s" },
        { tex: "R", key: "solar_Rm", unit: "Ω" },
        { tex: String.raw`\tau_f`, key: "solar_tau_f", unit: "N·m" },
        { tex: "b", key: "solar_b", unit: "N·m·s" },
      ],
    },
    start: {
      tex: String.raw`I = \frac{\tau_f}{k}, \quad V = I R, \quad U = \frac{V}{4} + I R_s, \quad I_L = I + I_0\left(e^{U/(nkT/q)} - 1\right) + \frac{U}{R_{sh}}, \quad E = \frac{I_L}{I_{L,\odot}} \cdot 1000\ \text{W/m}^2, \quad d = \sqrt{\frac{\eta_L P_L}{\Omega\,E}}`,
      symbols: [
        { tex: "I", key: "solar_I", unit: "A" },
        { tex: String.raw`\tau_f`, key: "solar_tau_f", unit: "N·m" },
        { tex: "k", key: "solar_k", unit: "V·s" },
        { tex: "V", key: "solar_Vmotor", unit: "V" },
        { tex: "R", key: "solar_Rm", unit: "Ω" },
        { tex: "U", key: "solar_U", unit: "V" },
        { tex: "I_L", key: "solar_IL", unit: "A" },
        { tex: "I_0", key: "solar_I0", unit: "A" },
        { tex: "R_s, R_{sh}", key: "solar_R", unit: "Ω" },
        { tex: "nkT/q", key: "solar_nkTq", unit: "V" },
        { tex: String.raw`I_{L,\odot}`, key: "solar_IL_sun", unit: "A" },
        { tex: "E", key: "solar_E", unit: "W/m²" },
        { tex: String.raw`\eta_L P_L`, key: "solar_lamp", unit: "W" },
        { tex: String.raw`\Omega`, key: "solar_Omega", unit: "sr" },
        { tex: "d", key: "solar_d", unit: "m" },
      ],
    },
  },
  couette: {
    profile: {
      tex: String.raw`v_\theta = A r + \frac{B}{r}, \quad A = \Omega_1\,\frac{\mu - \eta^2}{1 - \eta^2}, \quad B = \Omega_1 R_1^2\,\frac{1 - \mu}{1 - \eta^2}, \quad \mu = \frac{\Omega_2}{\Omega_1}, \quad \eta = \frac{R_1}{R_2}`,
      symbols: [
        { tex: String.raw`v_\theta`, key: "couette_v", unit: "m/s" },
        { tex: "r", key: "couette_r", unit: "m" },
        { tex: "A", key: "couette_A", unit: "1/s" },
        { tex: "B", key: "couette_B", unit: "m²/s" },
        { tex: String.raw`\Omega_1, \Omega_2`, key: "couette_Omega12", unit: "1/s" },
        { tex: "R_1, R_2", key: "couette_R12", unit: "m" },
        { tex: String.raw`\mu`, key: "couette_mu" },
        { tex: String.raw`\eta`, key: "couette_eta" },
      ],
    },
    rayleigh: {
      tex: String.raw`\Phi = \frac{1}{r^3}\,\frac{d}{dr}\,(r\,v_\theta)^2 \ge 0 \iff \mu \ge \eta^2, \qquad n_1 = \frac{n_2}{\eta^2} = \frac{1.92}{0.64}`,
      symbols: [
        { tex: String.raw`\Phi`, key: "couette_Phi", unit: "1/s²" },
        { tex: "r", key: "couette_r", unit: "m" },
        { tex: String.raw`v_\theta`, key: "couette_v", unit: "m/s" },
        { tex: String.raw`\mu`, key: "couette_mu" },
        { tex: String.raw`\eta`, key: "couette_eta" },
        { tex: "n_1, n_2", key: "couette_n12", unit: "1/min" },
      ],
    },
    counter: {
      tex: String.raw`\frac{r_n}{R_2} = \eta_0 = \eta\,\sqrt{\frac{1 + |\mu|}{\eta^2 + |\mu|}} = 0.8\,\sqrt{\frac{2}{1.64}}, \qquad \Phi = 4A\,\Omega(r) < 0 \ \text{for}\ r < r_n`,
      symbols: [
        { tex: "r_n", key: "couette_rn", unit: "m" },
        { tex: "R_2", key: "couette_R12", unit: "m" },
        { tex: String.raw`\eta_0`, key: "couette_eta0" },
        { tex: String.raw`\eta`, key: "couette_eta" },
        { tex: String.raw`\mu`, key: "couette_mu" },
        { tex: String.raw`\Phi`, key: "couette_Phi", unit: "1/s²" },
        { tex: "A", key: "couette_A", unit: "1/s" },
        { tex: String.raw`\Omega(r)`, key: "couette_Omega", unit: "1/s" },
      ],
    },
    wide_gap: {
      tex: String.raw`Re_{1,c} = \frac{1}{\alpha^2}\,\frac{(1 + \eta)^2}{2\eta\,\sqrt{(1 - \eta)(3 + \eta)}}, \quad \alpha = 0.1556, \qquad Re_1 = \frac{\Omega_1 R_1\,d}{\nu}`,
      symbols: [
        { tex: "Re_{1,c}", key: "couette_Rec" },
        { tex: String.raw`\alpha`, key: "couette_alpha" },
        { tex: String.raw`\eta`, key: "couette_eta" },
        { tex: "Re_1", key: "couette_Re1" },
        { tex: String.raw`\Omega_1`, key: "couette_Omega12", unit: "1/s" },
        { tex: "R_1", key: "couette_R12", unit: "m" },
        { tex: "d", key: "couette_d", unit: "m" },
        { tex: String.raw`\nu`, key: "couette_nu", unit: "m²/s" },
      ],
    },
    narrow_gap: {
      tex: String.raw`Ta = -\frac{2 A\,\Omega_1 R_2^4}{\nu^2}\,(1 - \eta)^4\,(1 + \mu), \qquad Ta_c = 1707.76\left[1 - 0.00761\left(\frac{1 - \mu}{1 + \mu}\right)^2\right]`,
      symbols: [
        { tex: "Ta", key: "couette_Ta" },
        { tex: "Ta_c", key: "couette_Tac" },
        { tex: "A", key: "couette_A", unit: "1/s" },
        { tex: String.raw`\Omega_1`, key: "couette_Omega12", unit: "1/s" },
        { tex: "R_2", key: "couette_R12", unit: "m" },
        { tex: String.raw`\nu`, key: "couette_nu", unit: "m²/s" },
        { tex: String.raw`\eta`, key: "couette_eta" },
        { tex: String.raw`\mu`, key: "couette_mu" },
      ],
    },
    ring_height: {
      tex: String.raw`h = \frac{\lambda}{2} = \frac{\pi\,d}{\alpha_c} = \frac{\pi \cdot 0.5\ \text{mm}}{3.117}`,
      symbols: [
        { tex: "h", key: "couette_h", unit: "mm" },
        { tex: String.raw`\lambda`, key: "couette_lambda", unit: "mm" },
        { tex: "d", key: "couette_d", unit: "mm" },
        { tex: String.raw`\alpha_c`, key: "couette_alphac" },
      ],
    },
  },
  billiards: {
    stun: {
      tex: String.raw`\vec v\,'_C \cdot \vec v\,'_O = 0, \qquad \theta + \varphi = 90^\circ`,
      symbols: [
        { tex: String.raw`\vec v\,'_C`, key: "billiards_vC", unit: "m/s" },
        { tex: String.raw`\vec v\,'_O`, key: "billiards_vO", unit: "m/s" },
        { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
        { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
      ],
    },
    half_ball: {
      tex: String.raw`\tan\theta = \frac{\sin\varphi\,\cos\varphi}{\sin^2\varphi + \frac25}, \qquad \varphi = \arcsin(1 - f)`,
      symbols: [
        { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
        { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
        { tex: "f", key: "billiards_f" },
      ],
    },
    widest: {
      tex: String.raw`\sin\varphi = \frac{\sqrt2}{3}, \qquad \tan\theta_{\max} = \frac{\sin\varphi\,\cos\varphi}{\sin^2\varphi + \frac25}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
        { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
      ],
    },
    draw: {
      tex: String.raw`\vec v_f = \tfrac57\,\vec v_0 + \tfrac27\,\vec\omega_0\times\vec r, \qquad \tan\theta = \frac{5v\sin\varphi\cos\varphi}{5v\sin^2\varphi - 2R\omega}`,
      symbols: [
        { tex: String.raw`\vec v_f`, key: "billiards_vf", unit: "m/s" },
        { tex: String.raw`\vec v_0`, key: "billiards_v0", unit: "m/s" },
        { tex: String.raw`\vec\omega_0`, key: "billiards_omega0", unit: "1/s" },
        { tex: String.raw`\vec r`, key: "billiards_r", unit: "m" },
        { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
        { tex: "v", key: "billiards_v", unit: "m/s" },
        { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
        { tex: "R", key: "billiards_R", unit: "m" },
        { tex: String.raw`\omega`, key: "billiards_omega", unit: "1/s" },
      ],
    },
    roll: {
      tex: String.raw`d = \frac{12\,v^2}{49\,\mu g}`,
      symbols: [
        { tex: "d", key: "billiards_d", unit: "m" },
        { tex: "v", key: "billiards_v", unit: "m/s" },
        { tex: String.raw`\mu`, key: "billiards_mu" },
        G,
      ],
    },
    bend: {
      tex: String.raw`\Delta t = \frac{2u_0}{7\mu g} = \frac{2v\sin\varphi}{7\mu g}\sqrt{\cos^2\varphi + \Bigl(\sin\varphi - \frac{1}{\sin\varphi}\Bigr)^2}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "billiards_dt", unit: "s" },
        { tex: "u_0", key: "billiards_u0", unit: "m/s" },
        { tex: "v", key: "billiards_v", unit: "m/s" },
        { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
        { tex: String.raw`\mu`, key: "billiards_mu" },
        G,
      ],
    },
  },
  compass: {
    field: {
      tex: String.raw`|\mathbf{B}| = \frac{\mu_0\,m}{4\pi a^3}\,\sqrt{4\cos^2\theta + \sin^2\theta}, \qquad \theta = 60^\circ`,
      symbols: [
        { tex: String.raw`|\mathbf{B}|`, key: "compass_B", unit: "µT" },
        { tex: String.raw`\mu_0`, key: "compass_mu0", unit: "T·m/A" },
        { tex: "m", key: "compass_m", unit: "A·m²" },
        { tex: "a", key: "compass_a", unit: "m" },
        { tex: String.raw`\theta`, key: "compass_theta", unit: "°" },
      ],
    },
    pair: {
      tex: String.raw`\Delta U = \frac{\mu_0\,m^2}{4\pi a^3} - \left(-\frac{\mu_0\,m^2}{4\pi a^3}\right) = 2\,\frac{\mu_0\,m^2}{4\pi a^3}`,
      symbols: [
        { tex: String.raw`\Delta U`, key: "compass_dU", unit: "µJ" },
        { tex: String.raw`\mu_0`, key: "compass_mu0", unit: "T·m/A" },
        { tex: "m", key: "compass_m", unit: "A·m²" },
        { tex: "a", key: "compass_a", unit: "m" },
      ],
    },
    square: {
      tex: String.raw`E/N = -2.54944\,\varepsilon, \qquad \varepsilon = \frac{\mu_0\,m^2}{4\pi a^3}`,
      symbols: [
        { tex: "E/N", key: "compass_EN", unit: "ε" },
        { tex: String.raw`\varepsilon`, key: "compass_eps", unit: "J" },
      ],
    },
    triangular: {
      tex: String.raw`E/N = -2.75854\,\varepsilon, \qquad \varepsilon = \frac{\mu_0\,m^2}{4\pi a^3}`,
      symbols: [
        { tex: "E/N", key: "compass_EN", unit: "ε" },
        { tex: String.raw`\varepsilon`, key: "compass_eps", unit: "J" },
      ],
    },
    swing: {
      tex: String.raw`T = \frac{2\pi}{\omega_0\sqrt{1 - \zeta^2}}, \qquad \omega_0^2 = \frac{m\,B}{I}, \qquad \zeta = \frac{\gamma}{2\sqrt{I\,m\,B}}`,
      symbols: [
        { tex: "T", key: "compass_T", unit: "s" },
        { tex: String.raw`\omega_0`, key: "compass_omega0", unit: "1/s" },
        { tex: String.raw`\zeta`, key: "compass_zeta" },
        { tex: "m", key: "compass_m", unit: "A·m²" },
        { tex: "B", key: "compass_BE", unit: "T" },
        { tex: "I", key: "compass_I", unit: "kg·m²" },
        { tex: String.raw`\gamma`, key: "compass_gamma", unit: "N·m·s" },
      ],
    },
  },
  launcher: {
    contact: {
      tex: String.raw`v + r\omega = v_1,\quad v - r\omega = v_2 \;\Rightarrow\; \omega = \frac{v_1 - v_2}{2r}, \quad f = \frac{\omega}{2\pi}`,
      symbols: [
        { tex: "v", key: "launcher_v", unit: "m/s" },
        { tex: "r", key: "launcher_r", unit: "m" },
        { tex: String.raw`\omega`, key: "launcher_omega", unit: "1/s" },
        { tex: "v_1, v_2", key: "launcher_v12", unit: "m/s" },
        { tex: "f", key: "launcher_f", unit: "1/s" },
      ],
    },
    lift: {
      tex: String.raw`a_M = \frac{F_M}{m} = \frac{C_L\,\rho\,A\,v^2}{2m}, \quad C_L = 0.09 + 0.6\,S \;(S > 0.1), \quad S = \frac{r\omega}{v}`,
      symbols: [
        { tex: "a_M", key: "launcher_aM", unit: "m/s²" },
        { tex: "F_M", key: "launcher_FM", unit: "N" },
        { tex: "m", key: "launcher_m", unit: "kg" },
        { tex: "C_L", key: "launcher_CL" },
        { tex: String.raw`\rho`, key: "launcher_rho", unit: "kg/m³" },
        { tex: "A", key: "launcher_A", unit: "m²" },
        { tex: "v", key: "launcher_v", unit: "m/s" },
        { tex: "S", key: "launcher_S" },
        { tex: "r", key: "launcher_r", unit: "m" },
        { tex: String.raw`\omega`, key: "launcher_omega", unit: "1/s" },
      ],
    },
    drag: {
      tex: String.raw`a_D = \frac{F_D}{m} = \frac{C_D\,\rho\,A\,v^2}{2m}, \quad C_D = 0.346`,
      symbols: [
        { tex: "a_D", key: "launcher_aD", unit: "m/s²" },
        { tex: "F_D", key: "launcher_FD", unit: "N" },
        { tex: "m", key: "launcher_m", unit: "kg" },
        { tex: "C_D", key: "launcher_CD" },
        { tex: String.raw`\rho`, key: "launcher_rho", unit: "kg/m³" },
        { tex: "A", key: "launcher_A", unit: "m²" },
        { tex: "v", key: "launcher_v", unit: "m/s" },
      ],
    },
    table: {
      tex: String.raw`d = x_{\text{spin}}(55\ \text{ft}) - x_0(55\ \text{ft}) \approx 21\ \text{in}`,
      symbols: [
        { tex: "d", key: "launcher_d", unit: "cm" },
        { tex: String.raw`x_{\text{spin}}, x_0`, key: "launcher_x", unit: "m" },
      ],
    },
    vacuum: {
      tex: String.raw`d = \frac{v\cos\theta}{g}\Bigl(v\sin\theta + \sqrt{(v\sin\theta)^2 + 2g\,y_0}\Bigr)`,
      symbols: [
        { tex: "d", key: "launcher_range", unit: "m" },
        { tex: "v", key: "launcher_v", unit: "m/s" },
        { tex: String.raw`\theta`, key: "launcher_theta", unit: "°" },
        G,
        { tex: "y_0", key: "launcher_y0", unit: "m" },
      ],
    },
  },
  mask: {
    picture: {
      tex: String.raw`u = \frac{f\,z_t\sin\theta}{D + z_t\cos\theta}`,
      symbols: [
        { tex: "u", key: "mask_u", unit: "mm" },
        { tex: "f", key: "mask_f", unit: "m" },
        { tex: "z_t", key: "mask_zt", unit: "m" },
        { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
        { tex: "D", key: "mask_D", unit: "m" },
      ],
    },
    reversal: {
      tex: String.raw`u(-z,\ \theta) = x\cos\theta - (-z)\sin\theta = x\cos(-\theta) - z\sin(-\theta) = u(z,\ -\theta)`,
      symbols: [
        { tex: "u", key: "mask_u_far", unit: "m" },
        { tex: "x, z", key: "mask_xz", unit: "m" },
        { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
      ],
    },
    twice: {
      tex: String.raw`\varphi = 2\theta`,
      symbols: [
        { tex: String.raw`\varphi`, key: "mask_phi", unit: "°" },
        { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
      ],
    },
    perspective: {
      tex: String.raw`\varphi = \theta - \operatorname{atan2}(s, c) \approx 2\theta`,
      symbols: [
        { tex: String.raw`\varphi`, key: "mask_phi", unit: "°" },
        { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
        { tex: "c, s", key: "mask_cs" },
      ],
    },
    shading: {
      tex: String.raw`B' = (-n_x)L_x + (-n_y)L_y + n_zL_z = n_x(-L_x) + n_y(-L_y) + n_zL_z`,
      symbols: [
        { tex: "B'", key: "mask_B" },
        { tex: String.raw`n_x, n_y, n_z`, key: "mask_n" },
        { tex: String.raw`L_x, L_y, L_z`, key: "mask_L" },
      ],
    },
  },
  depth: {
    vergence: {
      tex: String.raw`\gamma = 2\arctan\frac{b}{2D} = 2\arctan\frac{3\ \mathrm{m}}{400\ \mathrm{m}}`,
      symbols: [
        { tex: String.raw`\gamma`, key: "depth_gamma", unit: "″" },
        { tex: "b", key: "depth_b", unit: "m" },
        { tex: "D", key: "depth_D", unit: "m" },
      ],
    },
    step: {
      tex: String.raw`d\gamma = c\,\frac{a\,dz}{z\,(z - dz)} \;\Rightarrow\; dz = \frac{(d\gamma/c)\,z^2}{a + (d\gamma/c)\,z}`,
      symbols: [
        { tex: String.raw`d\gamma`, key: "depth_dgamma", unit: "′" },
        { tex: "c", key: "depth_c", unit: "′/rad" },
        { tex: "a", key: "depth_a", unit: "m" },
        { tex: "z", key: "depth_z", unit: "m" },
        { tex: "dz", key: "depth_dz", unit: "m" },
      ],
    },
    farthest: {
      tex: String.raw`D_{\max} = \frac{b}{\eta}, \qquad b = 0.065\ \mathrm{m}`,
      symbols: [
        { tex: String.raw`D_{\max}`, key: "depth_Dmax", unit: "m" },
        { tex: "b", key: "depth_b", unit: "m" },
        { tex: String.raw`\eta`, key: "depth_eta", unit: "rad" },
      ],
    },
    reach: {
      tex: String.raw`D_{\max} = \frac{b}{\eta}, \qquad b = 3\ \mathrm{m}`,
      symbols: [
        { tex: String.raw`D_{\max}`, key: "depth_Dmax", unit: "m" },
        { tex: "b", key: "depth_b", unit: "m" },
        { tex: String.raw`\eta`, key: "depth_eta", unit: "rad" },
      ],
    },
    house: {
      tex: String.raw`h_s = h\,\frac{e}{b}`,
      symbols: [
        { tex: "h_s", key: "depth_hs", unit: "m" },
        { tex: "h", key: "depth_h", unit: "m" },
        { tex: "e", key: "depth_e", unit: "m" },
        { tex: "b", key: "depth_b", unit: "m" },
      ],
    },
    disparity: {
      tex: String.raw`d = \frac{k}{z} \;\Rightarrow\; \frac{\delta_b}{\delta_e} = \frac{b}{e}`,
      symbols: [
        { tex: "d", key: "depth_d", unit: "m" },
        { tex: "k", key: "depth_k", unit: "m²" },
        { tex: "z", key: "depth_z", unit: "m" },
        { tex: String.raw`\delta_b, \delta_e`, key: "depth_delta", unit: "″" },
        { tex: "b", key: "depth_b", unit: "m" },
        { tex: "e", key: "depth_e", unit: "m" },
      ],
    },
  },
  hermann: {
    gaze: {
      tex: String.raw`F = \iint K\,L\,dA = L\iint K\,dA = 0`,
      symbols: [
        { tex: "F", key: "hermann_F" },
        { tex: "K", key: "hermann_K" },
        { tex: "L", key: "hermann_L" },
      ],
    },
    line: {
      tex: String.raw`F_L = \operatorname{erf}\frac{w}{2\sqrt2\,\sigma_c} - \operatorname{erf}\frac{w}{2\sqrt2\,\sigma_s}`,
      symbols: [
        { tex: "F_L", key: "hermann_FL" },
        { tex: "w", key: "hermann_w", unit: "°" },
        { tex: String.raw`\sigma_c, \sigma_s`, key: "hermann_sigma", unit: "°" },
      ],
    },
    crossing: {
      tex: String.raw`F_L - F_X = (b_c - b_s)(b_c + b_s - 1)`,
      symbols: [
        { tex: "F_L", key: "hermann_FL" },
        { tex: "F_X", key: "hermann_FX" },
        { tex: "b_c, b_s", key: "hermann_b" },
      ],
    },
    fovea: {
      tex: String.raw`w^{*} \approx D_c = 4.5'`,
      symbols: [
        { tex: "w^{*}", key: "hermann_wstar", unit: "′" },
        { tex: "D_c", key: "hermann_Dc", unit: "′" },
      ],
    },
    wavy: {
      tex: String.raw`\frac{(F_L - F_X)_{\sim}}{(F_L - F_X)_{|}} = 1`,
      symbols: [{ tex: String.raw`(F_L - F_X)_{\sim}, (F_L - F_X)_{|}`, key: "hermann_ratio" }],
    },
  },
  tiles: {
    uniform: {
      tex: String.raw`F = \iint K\,L\,dA = L\iint K\,dA = 0`,
      symbols: [
        { tex: "F", key: "tiles_F" },
        { tex: "K", key: "tiles_K" },
        { tex: "L", key: "tiles_L" },
      ],
    },
    filter: {
      tex: String.raw`F = (g - L_d)\left(\operatorname{erf}\frac{w}{2\sqrt2\,\sigma_c} - \operatorname{erf}\frac{w}{2\sqrt2\,\sigma_s}\right)`,
      symbols: [
        { tex: "F", key: "tiles_F" },
        { tex: "g", key: "tiles_g" },
        { tex: "L_d", key: "tiles_Ld" },
        { tex: "w", key: "tiles_w" },
        { tex: String.raw`\sigma_c, \sigma_s`, key: "tiles_sigma" },
      ],
    },
    grey: {
      tex: String.raw`\frac{\max\bigl(|\theta(g{=}0)|,\ |\theta(g{=}1)|\bigr)}{\theta(g{=}\tfrac12)} \approx 0`,
      symbols: [
        { tex: String.raw`\theta`, key: "tiles_theta", unit: "°" },
        { tex: "g", key: "tiles_grey" },
      ],
    },
    stripes: {
      tex: String.raw`\theta(-s) = -\theta(s) \;\Rightarrow\; \theta(0) = \theta(1) = 0`,
      symbols: [
        { tex: String.raw`\theta`, key: "tiles_theta", unit: "°" },
        { tex: "s", key: "tiles_s" },
      ],
    },
    wide: {
      tex: String.raw`\arctan\frac{w^{*}\,h}{d} \approx 10'`,
      symbols: [
        { tex: "w^{*}", key: "tiles_wstar" },
        { tex: "h, d", key: "tiles_hd" },
      ],
    },
  },
  room: {
    picture: {
      tex: String.raw`\begin{gathered} p = \frac{f\,h}{z}, \\ z = \frac{\rho + 1}{2}\,D \end{gathered}`,
      symbols: [
        { tex: "p", key: "room_p", unit: "m" },
        { tex: "f", key: "room_f", unit: "m" },
        { tex: "h", key: "room_h", unit: "m" },
        { tex: "z", key: "room_z", unit: "m" },
        { tex: String.raw`\rho`, key: "room_rho" },
        { tex: "D", key: "room_D", unit: "m" },
      ],
    },
    disc: {
      tex: String.raw`d_{\mathrm{far}} = d_{\mathrm{near}}\,\frac{z_{\mathrm{far}}}{z_{\mathrm{near}}}`,
      symbols: [
        { tex: String.raw`d_{\mathrm{far}}, d_{\mathrm{near}}`, key: "room_d", unit: "mm" },
        { tex: String.raw`z_{\mathrm{far}}, z_{\mathrm{near}}`, key: "room_z_corners", unit: "m" },
      ],
    },
    child: {
      tex: String.raw`\frac{h_{\mathrm{s,c}}}{h_{\mathrm{s,a}}} = \frac{h_{\mathrm{c}}/z_{\mathrm{near}}}{h_{\mathrm{a}}/z_{\mathrm{far}}} = \frac{h_{\mathrm{c}}}{h_{\mathrm{a}}}\,\rho`,
      symbols: [
        { tex: String.raw`h_{\mathrm{s,c}}, h_{\mathrm{s,a}}`, key: "room_hs", unit: "m" },
        { tex: String.raw`h_{\mathrm{c}}, h_{\mathrm{a}}`, key: "room_hca", unit: "m" },
        { tex: String.raw`z_{\mathrm{far}}, z_{\mathrm{near}}`, key: "room_z_corners", unit: "m" },
        { tex: String.raw`\rho`, key: "room_rho" },
      ],
    },
    sight_lines: {
      tex: String.raw`P' = \mu\,P \;\Rightarrow\; \angle(P, P') = 0`,
      symbols: [
        { tex: "P, P'", key: "room_P", unit: "m" },
        { tex: String.raw`\mu`, key: "room_mu" },
      ],
    },
    wall: {
      tex: String.raw`\begin{gathered} \tan\gamma = \frac{z_{\mathrm{far}} - z_{\mathrm{near}}}{x_{\mathrm{near}} - x_{\mathrm{far}}}, \\ (x, z)_{\mathrm{far}} = \mu\left(-\tfrac{W}{2}, D\right), \\ (x, z)_{\mathrm{near}} = \tfrac{\mu}{\rho}\left(\tfrac{W}{2}, D\right), \\ \mu = \tfrac{\rho + 1}{2} \end{gathered}`,
      symbols: [
        { tex: String.raw`\gamma`, key: "room_gamma", unit: "°" },
        { tex: String.raw`(x, z)_{\mathrm{far}}, (x, z)_{\mathrm{near}}`, key: "room_xz", unit: "m" },
        { tex: "W", key: "room_W", unit: "m" },
        { tex: "D", key: "room_D", unit: "m" },
        { tex: String.raw`\rho`, key: "room_rho" },
        { tex: String.raw`\mu`, key: "room_mu" },
      ],
    },
  },
  coins: {
    lift: {
      tex: String.raw`F_L = \frac{3\mu_0\,m^2}{32\pi\,h^4}\left[1 - \frac{w}{\sqrt{v^2 + w^2}}\right], \qquad w = \frac{2}{\mu_0\,\sigma\,d}`,
      symbols: [
        { tex: "F_L", key: "coins_FL", unit: "N" },
        { tex: String.raw`\mu_0`, key: "coins_mu0", unit: "N/A²" },
        { tex: "m", key: "coins_m", unit: "A·m²" },
        { tex: "h", key: "coins_h", unit: "m" },
        { tex: "v", key: "coins_v", unit: "m/s" },
        { tex: "w", key: "coins_w", unit: "m/s" },
        { tex: String.raw`\sigma`, key: "coins_sigma", unit: "S/m" },
        { tex: "d", key: "coins_d", unit: "m" },
      ],
    },
    speed: {
      tex: String.raw`M\,\frac{du}{ds} = \frac{F_D(v - u)}{v - u}, \qquad F_D = \frac{w}{v}\,F_L, \qquad 0 \le s \le 2a`,
      symbols: [
        { tex: "M", key: "coins_M", unit: "kg" },
        { tex: "u", key: "coins_u", unit: "m/s" },
        { tex: "s", key: "coins_s", unit: "m" },
        { tex: "F_D", key: "coins_FD", unit: "N" },
        { tex: "F_L", key: "coins_FL", unit: "N" },
        { tex: "v", key: "coins_v", unit: "m/s" },
        { tex: "w", key: "coins_w", unit: "m/s" },
        { tex: "a", key: "coins_a", unit: "m" },
      ],
    },
    slow: {
      tex: String.raw`F_D \approx F_I\,\frac{v}{2w}, \qquad u = \frac{F_D}{M}\cdot\frac{2a}{v} = \frac{F_I\,a}{M\,w}`,
      symbols: [
        { tex: "F_D", key: "coins_FD", unit: "N" },
        { tex: "F_I", key: "coins_FI", unit: "N" },
        { tex: "v", key: "coins_v", unit: "m/s" },
        { tex: "w", key: "coins_w", unit: "m/s" },
        { tex: "u", key: "coins_u", unit: "m/s" },
        { tex: "M", key: "coins_M", unit: "kg" },
        { tex: "a", key: "coins_a", unit: "m" },
      ],
    },
    aluminium: {
      tex: String.raw`\frac{u_\text{Al}}{u_\text{Cu}} = \frac{(\sigma/\rho)_\text{Al}}{(\sigma/\rho)_\text{Cu}} = \frac{\rho_{e,\text{Cu}}\,\rho_\text{Cu}}{\rho_{e,\text{Al}}\,\rho_\text{Al}}`,
      symbols: [
        { tex: "u", key: "coins_u", unit: "m/s" },
        { tex: String.raw`\sigma`, key: "coins_sigma", unit: "S/m" },
        { tex: String.raw`\rho`, key: "coins_rho", unit: "kg/m³" },
        { tex: String.raw`\rho_e`, key: "coins_rho_e", unit: "Ω·m" },
      ],
    },
    cupronickel: {
      tex: String.raw`\frac{u_\text{Cu}}{u_\text{CuNi}} = \frac{\rho_{e,\text{CuNi}}\,\rho_\text{CuNi}}{\rho_{e,\text{Cu}}\,\rho_\text{Cu}}`,
      symbols: [
        { tex: "u", key: "coins_u", unit: "m/s" },
        { tex: String.raw`\rho`, key: "coins_rho", unit: "kg/m³" },
        { tex: String.raw`\rho_e`, key: "coins_rho_e", unit: "Ω·m" },
      ],
    },
  },
  superconductor: {
    dipoles: {
      tex: String.raw`F = \frac{3\mu_0\,\mu^2}{2\pi\,(2z)^4}, \qquad \mu = \frac{B_r\,V}{\mu_0}`,
      symbols: [
        { tex: "F", key: "superconductor_F", unit: "N" },
        { tex: String.raw`\mu`, key: "superconductor_mu", unit: "A·m²" },
        { tex: "z", key: "superconductor_z", unit: "m" },
        { tex: String.raw`\mu_0`, key: "superconductor_mu0", unit: "N/A²" },
        { tex: "B_r", key: "superconductor_Br", unit: "T" },
        { tex: "V", key: "superconductor_V", unit: "m³" },
      ],
    },
    hold: {
      tex: String.raw`F_z(z_1) = 6\mu^2\left[(2z_1)^{-4} - (z_1 + z_0)^{-4}\right], \qquad m_{\max} = \frac{1}{g}\,\max_{z_1 > z_0}\left(-F_z\right)`,
      symbols: [
        { tex: "F_z", key: "superconductor_Fz", unit: "dyn" },
        { tex: String.raw`\mu`, key: "superconductor_mu", unit: "G·cm³" },
        { tex: "z_1", key: "superconductor_z", unit: "cm" },
        { tex: "z_0", key: "superconductor_z0", unit: "cm" },
        { tex: String.raw`m_{\max}`, key: "superconductor_mmax", unit: "g" },
        { tex: "g", key: "superconductor_g", unit: "cm/s²" },
      ],
    },
    frequency: {
      tex: String.raw`\omega_0 = \mu\sqrt{\frac{k_0}{m\,z_0^5}}, \qquad k_0 = \tfrac34, \qquad f = \frac{\omega_0}{2\pi}`,
      symbols: [
        { tex: String.raw`\omega_0`, key: "superconductor_omega0", unit: "1/s" },
        { tex: String.raw`\mu`, key: "superconductor_mu", unit: "G·cm³" },
        { tex: "k_0", key: "superconductor_k0" },
        { tex: "m", key: "superconductor_m", unit: "g" },
        { tex: "z_0", key: "superconductor_z0", unit: "cm" },
        { tex: "f", key: "superconductor_f", unit: "Hz" },
      ],
    },
    cold: {
      tex: String.raw`\Delta T = T_c - T_{\mathrm{N_2}} = 93\ \text{K} - 77\ \text{K} = 16\ \text{K}`,
      symbols: [
        { tex: String.raw`\Delta T`, key: "superconductor_dT", unit: "K" },
        { tex: "T_c", key: "superconductor_Tc", unit: "K" },
        { tex: String.raw`T_{\mathrm{N_2}}`, key: "superconductor_TN2", unit: "K" },
      ],
    },
    floating: {
      tex: String.raw`F_z(z) = m\,g, \qquad h = z - \tfrac{H}{2}`,
      symbols: [
        { tex: "F_z", key: "superconductor_Fz", unit: "N" },
        { tex: "z", key: "superconductor_z", unit: "mm" },
        { tex: "m", key: "superconductor_m", unit: "kg" },
        { tex: "g", key: "superconductor_g", unit: "m/s²" },
        { tex: "h", key: "superconductor_h", unit: "mm" },
        { tex: "H", key: "superconductor_H", unit: "mm" },
      ],
    },
    bounce: {
      tex: String.raw`F_z(z) = -m\,g, \qquad k = -\frac{F_z(z + \delta) - F_z(z - \delta)}{2\delta}, \qquad f = \frac{1}{2\pi}\sqrt{\frac{k}{m}}`,
      symbols: [
        { tex: "F_z", key: "superconductor_Fz", unit: "N" },
        { tex: "z", key: "superconductor_z", unit: "m" },
        { tex: "m", key: "superconductor_m", unit: "kg" },
        { tex: "g", key: "superconductor_g", unit: "m/s²" },
        { tex: "k", key: "superconductor_k", unit: "N/m" },
        { tex: String.raw`\delta`, key: "superconductor_delta", unit: "m" },
        { tex: "f", key: "superconductor_f", unit: "Hz" },
      ],
    },
  },
  sundial: {
    hour: {
      tex: String.raw`\tan\theta = \frac{\tan(15^\circ\,t)}{\sin\varphi}`,
      symbols: [
        { tex: String.raw`\theta`, key: "sundial_theta", unit: "°" },
        { tex: "t", key: "sundial_t", unit: "h" },
        { tex: String.raw`\varphi`, key: "sundial_phi", unit: "°" },
      ],
    },
    solstice: {
      tex: String.raw`Y = W\cos\varphi\,\tan\delta, \qquad \delta = 23.44^\circ`,
      symbols: [
        { tex: "Y", key: "sundial_Y", unit: "m" },
        { tex: "W", key: "sundial_W", unit: "m" },
        { tex: String.raw`\varphi`, key: "sundial_phi", unit: "°" },
        { tex: String.raw`\delta`, key: "sundial_delta", unit: "°" },
      ],
    },
    equinox: {
      tex: String.raw`\delta = 0^\circ`,
      symbols: [{ tex: String.raw`\delta`, key: "sundial_delta", unit: "°" }],
    },
    fast: {
      tex: String.raw`\begin{gathered} \Delta t = -2e\sin M + y\sin(2M + 2\lambda_p) - \tfrac54 e^2\sin 2M + 4ey\sin M\cos(2M + 2\lambda_p) - \tfrac12 y^2\sin(4M + 4\lambda_p), \\ y = \tan^2\tfrac{\varepsilon}{2}, \qquad M = 6.24004077 + 0.01720197\,D \end{gathered}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "sundial_dt", unit: "min" },
        { tex: "e", key: "sundial_e" },
        { tex: "y", key: "sundial_y" },
        { tex: String.raw`\varepsilon`, key: "sundial_eps", unit: "°" },
        { tex: String.raw`\lambda_p`, key: "sundial_lp", unit: "°" },
        { tex: "M", key: "sundial_M", unit: "rad" },
        { tex: "D", key: "sundial_D", unit: "d" },
      ],
    },
    slow: {
      tex: String.raw`\begin{gathered} \Delta t = -2e\sin M + y\sin(2M + 2\lambda_p) - \tfrac54 e^2\sin 2M + 4ey\sin M\cos(2M + 2\lambda_p) - \tfrac12 y^2\sin(4M + 4\lambda_p), \\ y = \tan^2\tfrac{\varepsilon}{2}, \qquad M = 6.24004077 + 0.01720197\,D \end{gathered}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "sundial_dt", unit: "min" },
        { tex: "e", key: "sundial_e" },
        { tex: "y", key: "sundial_y" },
        { tex: String.raw`\varepsilon`, key: "sundial_eps", unit: "°" },
        { tex: String.raw`\lambda_p`, key: "sundial_lp", unit: "°" },
        { tex: "M", key: "sundial_M", unit: "rad" },
        { tex: "D", key: "sundial_D", unit: "d" },
      ],
    },
    zone: {
      tex: String.raw`\Delta t_U = (15^\circ - \lambda)\cdot 4\,\tfrac{\mathrm{min}}{1^\circ}`,
      symbols: [
        { tex: String.raw`\Delta t_U`, key: "sundial_lead", unit: "min" },
        { tex: String.raw`\lambda`, key: "sundial_lambda", unit: "°" },
      ],
    },
  },
  shadows: {
    curve: {
      tex: String.raw`V = 1.055\,C^{1/2.4} - 0.055, \qquad C = 0.5`,
      symbols: [
        { tex: "V", key: "shd_v" },
        { tex: "C", key: "shd_c" },
      ],
    },
    white: {
      tex: String.raw`(R, G, B) = (1, 1, 1): \quad x = \frac{X}{X + Y + Z} = 0.3127`,
      symbols: [
        { tex: "x", key: "shd_x" },
        { tex: "X, Y, Z", key: "shd_xyz" },
      ],
    },
    luminance: {
      tex: String.raw`Y = Y_R + Y_G = 0.2126 + 0.7152`,
      symbols: [
        { tex: "Y", key: "shd_y" },
        { tex: "Y_R, Y_G", key: "shd_yrg" },
      ],
    },
    orange: {
      tex: String.raw`x_\text{mix} = \frac{\frac{x_1}{y_1}L_1 + \frac{x_2}{y_2}L_2}{\frac{L_1}{y_1} + \frac{L_2}{y_2}}, \qquad L_1 = 0.2126, \quad L_2 = \tfrac14 \cdot 0.7152`,
      symbols: [
        { tex: String.raw`x_\text{mix}`, key: "shd_xmix" },
        { tex: "x_1, y_1;\\; x_2, y_2", key: "shd_xy12" },
        { tex: "L_1, L_2", key: "shd_l12" },
      ],
    },
    position: {
      tex: String.raw`y_1 = \frac{f}{x_3}\,x_1, \qquad f = L = 2\ \text{m}, \quad x_3 = L - d = 1\ \text{m}`,
      symbols: [
        { tex: "y_1", key: "shd_image", unit: "m" },
        { tex: "x_1", key: "shd_point", unit: "m" },
        { tex: "f", key: "shd_f", unit: "m" },
        { tex: "x_3", key: "shd_x3", unit: "m" },
      ],
    },
    penumbra: {
      tex: String.raw`p = D\,\frac{d}{L - d} = 5\ \text{cm} \cdot \frac{1\ \text{m}}{2\ \text{m} - 1\ \text{m}}`,
      symbols: [
        { tex: "p", key: "shd_p", unit: "m" },
        { tex: "D", key: "shd_lamp", unit: "m" },
        { tex: "d", key: "shd_d", unit: "m" },
        { tex: "L", key: "shd_l", unit: "m" },
      ],
    },
  },
  chill: {
    chart: {
      tex: String.raw`T_\text{wc} = 13.12 + 0.6215\,T - 11.37\,V^{0.16} + 0.3965\,T\,V^{0.16}`,
      symbols: [
        { tex: String.raw`T_\text{wc}`, key: "chill_Twc", unit: "°C" },
        { tex: "T", key: "chill_T", unit: "°C" },
        { tex: "V", key: "chill_V", unit: "km/h" },
      ],
    },
    edge: {
      tex: String.raw`T_\text{wc} = 13.12 + 0.6215\,T - 11.37\,V^{0.16} + 0.3965\,T\,V^{0.16}`,
      symbols: [
        { tex: String.raw`T_\text{wc}`, key: "chill_Twc", unit: "°C" },
        { tex: "T", key: "chill_T", unit: "°C" },
        { tex: "V", key: "chill_V", unit: "km/h" },
      ],
    },
    canada: {
      tex: String.raw`T_\text{wc} = 13.12 + 0.6215\,T - 11.37\,V^{0.16} + 0.3965\,T\,V^{0.16}`,
      symbols: [
        { tex: String.raw`T_\text{wc}`, key: "chill_Twc", unit: "°C" },
        { tex: "T", key: "chill_T", unit: "°C" },
        { tex: "V", key: "chill_V", unit: "km/h" },
      ],
    },
    nws: {
      tex: String.raw`\begin{gathered} T_\text{wc,F} = 35.74 + 0.6215\,T_F - 35.75\,V_m^{0.16} + 0.4275\,T_F\,V_m^{0.16} \\ T_F = 1.8\,T + 32, \qquad V_m = V/1.609344 \end{gathered}`,
      symbols: [
        { tex: String.raw`T_\text{wc,F}`, key: "chill_TwcF", unit: "°F" },
        { tex: "T_F", key: "chill_TF", unit: "°F" },
        { tex: "V_m", key: "chill_Vm", unit: "mph" },
        { tex: "T", key: "chill_T", unit: "°C" },
        { tex: "V", key: "chill_V", unit: "km/h" },
      ],
    },
    cylinder: {
      tex: String.raw`\begin{gathered} \text{Nu} = 0.3 + \frac{0.62\,\text{Re}^{1/2}\,\text{Pr}^{1/3}}{\left[1 + (0.4/\text{Pr})^{2/3}\right]^{1/4}} \left[1 + \left(\frac{\text{Re}}{282\,000}\right)^{5/8}\right]^{4/5} \\ \text{Re} = \frac{v\,D}{\nu}, \qquad \text{Pr} = \frac{\mu\,c_p}{k}, \qquad v = \frac{2}{3}\,\frac{V}{3.6} + 1.34 \end{gathered}`,
      symbols: [
        { tex: String.raw`\text{Nu}`, key: "chill_Nu" },
        { tex: String.raw`\text{Re}`, key: "chill_Re" },
        { tex: String.raw`\text{Pr}`, key: "chill_Pr" },
        { tex: "v", key: "chill_vface", unit: "m/s" },
        { tex: "D", key: "chill_D", unit: "m" },
        { tex: String.raw`\nu`, key: "chill_nu", unit: "m²/s" },
        { tex: String.raw`\mu, c_p, k`, key: "chill_air" },
        { tex: "V", key: "chill_V", unit: "km/h" },
      ],
    },
    face: {
      tex: String.raw`\begin{gathered} Q = \frac{38 - T_s}{0.091} = (h_c + h_r)\,(T_s - T) \\ (h_{c0} + h_{r0})\,(T_s - T_\text{f}) = Q \end{gathered}`,
      symbols: [
        { tex: "Q", key: "chill_Q", unit: "W/m²" },
        { tex: "T_s", key: "chill_Ts", unit: "°C" },
        { tex: "T", key: "chill_T", unit: "°C" },
        { tex: "h_c, h_r", key: "chill_h", unit: "W/(m²·K)" },
        { tex: String.raw`h_{c0}, h_{r0}`, key: "chill_h0", unit: "W/(m²·K)" },
        { tex: String.raw`T_\text{f}`, key: "chill_Tf", unit: "°C" },
      ],
    },
  },
  thermal: {
    sigma: {
      tex: String.raw`M^\circ = \sigma\,T^4, \qquad \sigma = \frac{2\pi^5 k^4}{15\,c^2 h^3}`,
      symbols: [
        { tex: String.raw`M^\circ`, key: "thermal_M", unit: "W/m²" },
        { tex: String.raw`\sigma`, key: "thermal_sigma", unit: "W/(m²·K⁴)" },
        { tex: "T", key: "thermal_T", unit: "K" },
        { tex: "h, c, k", key: "thermal_hck" },
      ],
    },
    wien: {
      tex: String.raw`\begin{gathered} \lambda_\text{peak} = \frac{b}{T}, \qquad b = \frac{h c}{k\,x} \\ x = 5\,(1 - e^{-x}) \end{gathered}`,
      symbols: [
        { tex: String.raw`\lambda_\text{peak}`, key: "thermal_lambda_peak", unit: "m" },
        { tex: "b", key: "thermal_b", unit: "m·K" },
        { tex: "T", key: "thermal_T", unit: "K" },
        { tex: "x", key: "thermal_x" },
        { tex: "h, c, k", key: "thermal_hck" },
      ],
    },
    median: {
      tex: String.raw`\begin{gathered} \frac{\pi}{\sigma T^4} \int_0^{\lambda_{50}} B_\lambda\,d\lambda = \frac{1}{2} \\ \lambda_{50} = \frac{4107\ \mu\text{m·K}}{T} \end{gathered}`,
      symbols: [
        { tex: String.raw`\lambda_{50}`, key: "thermal_lambda_50", unit: "µm" },
        { tex: String.raw`B_\lambda`, key: "thermal_B", unit: "W/(m²·sr·m)" },
        { tex: String.raw`\sigma`, key: "thermal_sigma", unit: "W/(m²·K⁴)" },
        { tex: "T", key: "thermal_T", unit: "K" },
      ],
    },
    band: {
      tex: String.raw`\begin{gathered} \eta = \frac{\pi}{\sigma T^4} \int_{8\,\mu\text{m}}^{14\,\mu\text{m}} B_\lambda\,d\lambda \\ B_\lambda = \frac{2 h c^2}{\lambda^5}\,\frac{1}{e^{h c/(\lambda k T)} - 1} \end{gathered}`,
      symbols: [
        { tex: String.raw`\eta`, key: "thermal_eta" },
        { tex: String.raw`B_\lambda`, key: "thermal_B", unit: "W/(m²·sr·m)" },
        { tex: String.raw`\lambda`, key: "thermal_lambda", unit: "m" },
        { tex: "T", key: "thermal_T", unit: "K" },
        { tex: "h, c, k", key: "thermal_hck" },
      ],
    },
    polished: {
      tex: String.raw`\begin{gathered} L = \varepsilon\,L_B(T) + (1 - \varepsilon)\,L_B(T_R) \\ L_B(T_S) = L \end{gathered}`,
      symbols: [
        { tex: "L", key: "thermal_L", unit: "W/(m²·sr)" },
        { tex: "L_B", key: "thermal_LB", unit: "W/(m²·sr)" },
        { tex: String.raw`\varepsilon`, key: "thermal_eps" },
        { tex: "T", key: "thermal_T_cup", unit: "K" },
        { tex: "T_R", key: "thermal_TR", unit: "K" },
        { tex: "T_S", key: "thermal_TS", unit: "°C" },
      ],
    },
    mirror: {
      tex: String.raw`\begin{aligned} L &= \varepsilon\,L_B(T) + (1 - \varepsilon)\,L_H \\ L_H &= \varepsilon_H\,L_B(T_H) \\ &\quad + (1 - \varepsilon_H)\,L_B(T_R) \\ L_B(T_S) &= L \end{aligned}`,
      symbols: [
        { tex: "L", key: "thermal_L", unit: "W/(m²·sr)" },
        { tex: "L_B", key: "thermal_LB", unit: "W/(m²·sr)" },
        { tex: "L_H", key: "thermal_LH", unit: "W/(m²·sr)" },
        { tex: String.raw`\varepsilon`, key: "thermal_eps" },
        { tex: String.raw`\varepsilon_H`, key: "thermal_epsH" },
        { tex: "T_H", key: "thermal_TH", unit: "K" },
        { tex: "T_R", key: "thermal_TR", unit: "K" },
        { tex: "T_S", key: "thermal_TS", unit: "°C" },
      ],
    },
  },
  egg: {
    formula: {
      tex: String.raw`\begin{gathered} t = \beta\,M^{2/3} \ln\!\left(0.76\,\frac{T_\text{egg} - T_\text{water}}{T_\text{yolk} - T_\text{water}}\right) \\ \beta = \frac{c\,\rho^{1/3}}{\kappa\,\pi^2\,(4\pi/3)^{2/3}} \end{gathered}`,
      symbols: [
        { tex: "t", key: "egg_t", unit: "s" },
        { tex: String.raw`\beta`, key: "egg_beta", unit: "s/g^(2/3)" },
        { tex: "M", key: "egg_M", unit: "g" },
        { tex: String.raw`T_\text{egg}`, key: "egg_Tegg", unit: "°C" },
        { tex: String.raw`T_\text{water}`, key: "egg_Twater", unit: "°C" },
        { tex: String.raw`T_\text{yolk}`, key: "egg_Tyolk", unit: "°C" },
        { tex: "c", key: "egg_c", unit: "J/(g·K)" },
        { tex: String.raw`\rho`, key: "egg_rho", unit: "g/cm³" },
        { tex: String.raw`\kappa`, key: "egg_kappa", unit: "W/(cm·K)" },
      ],
    },
    centre: {
      tex: String.raw`\begin{gathered} T(r,t) = T_\text{water} + (T_\text{egg} - T_\text{water})\,\frac{2a}{\pi r} \sum_{N=1}^{\infty} \frac{(-1)^{N-1}}{N} \sin\frac{N\pi r}{a}\,e^{-N^2\pi^2 t/\tau_0} \\ \tau_0 = \frac{c\,\rho\,a^2}{\kappa} \end{gathered}`,
      symbols: [
        { tex: "T(r,t)", key: "egg_T", unit: "°C" },
        { tex: String.raw`T_\text{egg}`, key: "egg_Tegg", unit: "°C" },
        { tex: String.raw`T_\text{water}`, key: "egg_Twater", unit: "°C" },
        { tex: "r", key: "egg_r", unit: "cm" },
        { tex: "a", key: "egg_a", unit: "cm" },
        { tex: "N", key: "egg_N" },
        { tex: "t", key: "egg_t", unit: "s" },
        { tex: String.raw`\tau_0`, key: "egg_tau0", unit: "s" },
        { tex: String.raw`c, \rho, \kappa`, key: "egg_props", unit: "J/(g·K), g/cm³, W/(cm·K)" },
      ],
    },
    scale: {
      tex: String.raw`\beta = \frac{c\,\rho^{1/3}}{\kappa\,\pi^2\,(4\pi/3)^{2/3}} = \frac{a^2}{\pi^2\,\alpha\,M^{2/3}}, \qquad \alpha = \frac{\kappa}{\rho\,c}`,
      symbols: [
        { tex: String.raw`\beta`, key: "egg_beta", unit: "s/g^(2/3)" },
        { tex: String.raw`c, \rho, \kappa`, key: "egg_props", unit: "J/(g·K), g/cm³, W/(cm·K)" },
        { tex: "a", key: "egg_a", unit: "cm" },
        { tex: String.raw`\alpha`, key: "egg_alpha", unit: "cm²/s" },
        { tex: "M", key: "egg_M", unit: "g" },
      ],
    },
    jungfraujoch: {
      tex: String.raw`\begin{gathered} P = P_b \left(\frac{T_b}{T_b + L_b\,(H - H_b)}\right)^{g_0' M_0/(R^* L_b)} \\ T = \frac{B}{A - \log_{10} p} - C \end{gathered}`,
      symbols: [
        { tex: "P", key: "egg_P", unit: "Pa" },
        { tex: "P_b", key: "egg_Pb", unit: "Pa" },
        { tex: "T_b", key: "egg_Tb", unit: "K" },
        { tex: "L_b", key: "egg_Lb", unit: "K/m" },
        { tex: "H, H_b", key: "egg_H", unit: "m" },
        { tex: String.raw`g_0', M_0, R^*`, key: "egg_g0M0R", unit: "m/s², kg/kmol, J/(kmol·K)" },
        { tex: "T", key: "egg_Tboil", unit: "°C" },
        { tex: "p", key: "egg_p", unit: "mmHg" },
        { tex: "A, B, C", key: "egg_ABC", unit: "–, °C, °C" },
      ],
    },
    noaa: {
      tex: String.raw`T(H) = \frac{B}{A - \log_{10} p(H)} - C, \qquad H = 10\,000\ \text{ft} = 3048\ \text{m}`,
      symbols: [
        { tex: "T", key: "egg_Tboil", unit: "°C" },
        { tex: "H", key: "egg_H", unit: "m" },
        { tex: "p", key: "egg_p", unit: "mmHg" },
        { tex: "A, B, C", key: "egg_ABC", unit: "–, °C, °C" },
      ],
    },
    hard: {
      tex: String.raw`t = \frac{\tau_0}{\pi^2} \ln\!\left(2\,\frac{T_\text{egg} - T_\text{water}}{T_\text{set} - T_\text{water}}\right), \qquad \tau_0 = \frac{c\,\rho\,a^2}{\kappa}`,
      symbols: [
        { tex: "t", key: "egg_t", unit: "s" },
        { tex: String.raw`\tau_0`, key: "egg_tau0", unit: "s" },
        { tex: String.raw`T_\text{egg}`, key: "egg_Tegg", unit: "°C" },
        { tex: String.raw`T_\text{water}`, key: "egg_Twater", unit: "°C" },
        { tex: String.raw`T_\text{set}`, key: "egg_Tset", unit: "°C" },
        { tex: "a", key: "egg_a", unit: "cm" },
        { tex: String.raw`c, \rho, \kappa`, key: "egg_props", unit: "J/(g·K), g/cm³, W/(cm·K)" },
      ],
    },
  },
  front: {
    froude: {
      tex: String.raw`\begin{gathered} U = \tfrac{1}{2}\,C, \qquad C = \sqrt{2Hg\,\frac{\rho_k - \rho_w}{\rho_k + \rho_w}} \\ \rho = \frac{p}{R\,T} \end{gathered}`,
      symbols: [
        { tex: "U", key: "front_U", unit: "m/s" },
        { tex: "C", key: "front_C", unit: "m/s" },
        { tex: "H", key: "front_H", unit: "m" },
        G,
        { tex: String.raw`\rho_k, \rho_w`, key: "front_rho", unit: "kg/m³" },
        { tex: "p", key: "front_p", unit: "Pa" },
        { tex: "R", key: "front_R", unit: "J/(kg·K)" },
        { tex: "T", key: "front_T", unit: "K" },
      ],
    },
    minute: {
      tex: String.raw`x = \tfrac{1}{2}\,C\,t, \qquad C = \sqrt{2Hg\,\frac{\rho_k - \rho_w}{\rho_k + \rho_w}}`,
      symbols: [
        { tex: "x", key: "front_x", unit: "m" },
        { tex: "C", key: "front_C", unit: "m/s" },
        { tex: "t", key: "front_t", unit: "s" },
        { tex: "H", key: "front_H", unit: "m" },
        G,
        { tex: String.raw`\rho_k, \rho_w`, key: "front_rho", unit: "kg/m³" },
      ],
    },
    lapse: {
      tex: String.raw`\Gamma_d = -\frac{dT}{dz} = \frac{g}{c_p}`,
      symbols: [
        { tex: String.raw`\Gamma_d`, key: "front_Gamma_d", unit: "K/km" },
        G,
        { tex: "c_p", key: "front_cp", unit: "J/(kg·K)" },
      ],
    },
    espy: {
      tex: String.raw`h_\text{LCL} = \frac{T - T_d}{\Gamma_d - \Gamma_\text{dew}} = 125\,(T - T_d)`,
      symbols: [
        { tex: String.raw`h_\text{LCL}`, key: "front_h", unit: "m" },
        { tex: "T", key: "front_Tair", unit: "°C" },
        { tex: "T_d", key: "front_Td", unit: "°C" },
        { tex: String.raw`\Gamma_d`, key: "front_Gamma_d", unit: "K/km" },
        { tex: String.raw`\Gamma_\text{dew}`, key: "front_Gamma_dew", unit: "K/km" },
      ],
    },
    lawrence: {
      tex: String.raw`\begin{gathered} \gamma = \ln\frac{\text{RH}}{100} + \frac{b\,T}{c + T}, \qquad T_d = \frac{c\,\gamma}{b - \gamma} \\ h_\text{LCL} = \frac{T - T_d}{\Gamma_d - \Gamma_\text{dew}} \end{gathered}`,
      symbols: [
        { tex: "RH", key: "front_RH", unit: "%" },
        { tex: String.raw`\gamma`, key: "front_gamma" },
        { tex: "b, c", key: "front_bc", unit: "–, °C" },
        { tex: "T", key: "front_Tair", unit: "°C" },
        { tex: "T_d", key: "front_Td", unit: "°C" },
        { tex: String.raw`h_\text{LCL}`, key: "front_h", unit: "m" },
        { tex: String.raw`\Gamma_d`, key: "front_Gamma_d", unit: "K/km" },
        { tex: String.raw`\Gamma_\text{dew}`, key: "front_Gamma_dew", unit: "K/km" },
      ],
    },
  },
  tornado: {
    heskestad: {
      tex: String.raw`L = -1.02\,D + 0.235\,Q^{2/5}, \qquad D = \sqrt{4A/\pi}`,
      symbols: [
        { tex: "L", key: "tornado_L", unit: "m" },
        { tex: "Q", key: "tornado_Q", unit: "kW" },
        { tex: "D", key: "tornado_D", unit: "m" },
        { tex: "A", key: "tornado_A", unit: "m²" },
      ],
    },
    rankine: {
      tex: String.raw`v(r) = \frac{\Gamma}{2\pi}\begin{cases} r/a^2 & r \le a \\ 1/r & r > a \end{cases}, \qquad \Gamma = 2\pi R\,u\,\tan\alpha`,
      symbols: [
        { tex: "v", key: "tornado_v", unit: "m/s" },
        { tex: "r", key: "tornado_r", unit: "m" },
        { tex: "a", key: "tornado_a", unit: "m" },
        { tex: String.raw`\Gamma`, key: "tornado_Gamma", unit: "m²/s" },
        { tex: "R", key: "tornado_R", unit: "m" },
        { tex: "u", key: "tornado_u", unit: "m/s" },
        { tex: String.raw`\alpha`, key: "tornado_alpha", unit: "°" },
      ],
    },
    hartl: {
      tex: String.raw`\begin{gathered} \Gamma^* = 6.6\,x^{-0.65}, \qquad H^* = 8.7\,x^{-0.32} \;\Rightarrow\; H^* \approx 3.4\,\sqrt{\Gamma^*} \\ H^* = \frac{H}{D}, \qquad \Gamma^* = \frac{\Gamma}{D\sqrt{g D}} \end{gathered}`,
      symbols: [
        { tex: "H^*", key: "tornado_Hstar" },
        { tex: String.raw`\Gamma^*`, key: "tornado_Gstar" },
        { tex: "x", key: "tornado_x" },
        { tex: "H", key: "tornado_H", unit: "m" },
        { tex: "D", key: "tornado_D", unit: "m" },
        { tex: String.raw`\Gamma`, key: "tornado_Gamma", unit: "m²/s" },
        G,
      ],
    },
    rayleigh: {
      tex: String.raw`\Phi = \frac{1}{r^3}\frac{d}{dr}(r\,v)^2 \ge 0, \qquad \Phi = 4\Omega^2 \ (r \le a), \qquad \Omega = \frac{\Gamma}{2\pi a^2}`,
      symbols: [
        { tex: String.raw`\Phi`, key: "tornado_Phi", unit: "1/s²" },
        { tex: "r", key: "tornado_r", unit: "m" },
        { tex: "v", key: "tornado_v", unit: "m/s" },
        { tex: String.raw`\Omega`, key: "tornado_Omega", unit: "1/s" },
        { tex: "a", key: "tornado_a", unit: "m" },
        { tex: String.raw`\Gamma`, key: "tornado_Gamma", unit: "m²/s" },
      ],
    },
    ratio: {
      tex: String.raw`\frac{H}{L} = \frac{3.4\,D\,\sqrt{\Gamma^*}}{0.235\,Q^{2/5} - 1.02\,D}`,
      symbols: [
        { tex: "H", key: "tornado_H", unit: "m" },
        { tex: "L", key: "tornado_L", unit: "m" },
        { tex: "D", key: "tornado_D", unit: "m" },
        { tex: String.raw`\Gamma^*`, key: "tornado_Gstar" },
        { tex: "Q", key: "tornado_Q", unit: "kW" },
      ],
    },
  },
  ferrofluid: {
    wavelength: {
      tex: String.raw`k_c = \sqrt{\frac{\rho g}{\sigma}}, \qquad \lambda_c = \frac{2\pi}{k_c}`,
      symbols: [
        { tex: "k_c", key: "ferro_kc", unit: "1/mm" },
        { tex: String.raw`\lambda_c`, key: "ferro_lambda_c", unit: "mm" },
        { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
        G,
        { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
      ],
    },
    onset: {
      tex: String.raw`\begin{gathered} M(H) = M_S^*\left(\coth \gamma H - \frac{1}{\gamma H}\right), \quad \gamma = \frac{3\chi_0}{M_S^*}, \\ M_c^2 = \frac{2}{\mu_0}\left(1 + \frac{1}{r_0}\right)\sqrt{g\rho\sigma}, \quad r_0 = \frac{\sqrt{\mu_c\,\mu_t}}{\mu_0}, \quad B_c = \mu_0\,(H + M(H)) \end{gathered}`,
      symbols: [
        { tex: "M", key: "ferro_M", unit: "A/m" },
        { tex: "M_S^*", key: "ferro_MS", unit: "A/m" },
        { tex: String.raw`\chi_0`, key: "ferro_chi0" },
        { tex: "H", key: "ferro_H", unit: "A/m" },
        { tex: "M_c", key: "ferro_Mc", unit: "A/m" },
        { tex: String.raw`\mu_0`, key: "ferro_mu0", unit: "N/A²" },
        { tex: "r_0", key: "ferro_r0" },
        { tex: String.raw`\mu_c, \mu_t`, key: "ferro_mu_ct", unit: "N/A²" },
        { tex: "B_c", key: "ferro_Bc", unit: "T" },
        { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
        G,
        { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
      ],
    },
    measured: {
      tex: String.raw`\frac{\left|B_{c,\text{page}} - B_{c,\text{exp}}\right|}{B_{c,\text{exp}}} \le 3\,\%`,
      symbols: [
        { tex: String.raw`B_{c,\text{page}}`, key: "ferro_Bc_page", unit: "mT" },
        { tex: String.raw`B_{c,\text{exp}}`, key: "ferro_Bc_exp", unit: "mT" },
      ],
    },
    line: {
      tex: String.raw`B_{c,\infty}^2 = \frac{2\mu_0\mu_r(\mu_r + 1)\sqrt{\rho\sigma g}}{(\mu_r - 1)^2}, \qquad M = (\mu_r - 1)\,H`,
      symbols: [
        { tex: String.raw`B_{c,\infty}`, key: "ferro_Bc", unit: "T" },
        { tex: String.raw`\mu_r`, key: "ferro_mur" },
        { tex: String.raw`\mu_0`, key: "ferro_mu0", unit: "N/A²" },
        { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
        { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
        G,
        { tex: "M", key: "ferro_M", unit: "A/m" },
        { tex: "H", key: "ferro_H", unit: "A/m" },
      ],
    },
    growth: {
      tex: String.raw`\begin{gathered} \left(1 - \frac{i\omega}{2\nu q^2}\right)^2 + \frac{1}{4\rho\nu^2 q^4}\left[\rho g q + \sigma q^3 - \frac{(\mu_r - 1)^2}{(\mu_r + 1)\mu_0\mu_r} B^2 q^2\right] = \sqrt{1 - \frac{i\omega}{\nu q^2}}, \\ \omega = i\,s \end{gathered}`,
      symbols: [
        { tex: String.raw`\omega`, key: "ferro_omega", unit: "1/s" },
        { tex: "s", key: "ferro_s", unit: "1/s" },
        { tex: String.raw`\nu`, key: "ferro_nu", unit: "m²/s" },
        { tex: "q", key: "ferro_q", unit: "1/m" },
        { tex: String.raw`\rho`, key: "ferro_rho", unit: "kg/m³" },
        G,
        { tex: String.raw`\sigma`, key: "ferro_sigma", unit: "N/m" },
        { tex: String.raw`\mu_r`, key: "ferro_mur" },
        { tex: String.raw`\mu_0`, key: "ferro_mu0", unit: "N/A²" },
        { tex: "B", key: "ferro_B", unit: "T" },
      ],
    },
    water: {
      tex: String.raw`\lambda_m = 2\pi\sqrt{\frac{\sigma}{(\rho - \rho')\,g}}`,
      symbols: [
        { tex: String.raw`\lambda_m`, key: "ferro_lambda_m", unit: "m" },
        { tex: String.raw`\sigma`, key: "ferro_sigma_w", unit: "N/m" },
        { tex: String.raw`\rho`, key: "ferro_rho_w", unit: "kg/m³" },
        { tex: String.raw`\rho'`, key: "ferro_rho_air", unit: "kg/m³" },
        G,
      ],
    },
  },
  ice: {
    stefan: {
      tex: String.raw`H_I = \sqrt{\frac{2k_i\,\theta}{\rho_i L_i}}, \qquad a = \sqrt{\frac{2k_i}{\rho_i L_i}}, \qquad k_{pi} = 9.828\,e^{-0.0057\,T}`,
      symbols: [
        { tex: "H_I", key: "ice_H", unit: "mm" },
        { tex: "k_i, k_{pi}", key: "ice_k", unit: "W/(m·K)" },
        { tex: String.raw`\theta`, key: "ice_theta_d", unit: "°C·d" },
        { tex: String.raw`\rho_i`, key: "ice_rho", unit: "kg/m³" },
        { tex: "L_i", key: "ice_L_wd", unit: "W·d/kg" },
        { tex: "a", key: "ice_a", unit: "mm/√(°C·d)" },
        { tex: "T", key: "ice_TA", unit: "K" },
      ],
    },
    neumann: {
      tex: String.raw`s(t) = 2\lambda\sqrt{\alpha t}, \qquad \beta\lambda = \frac{e^{-\lambda^2}}{\sqrt{\pi}\,\operatorname{erf}\lambda}, \qquad \beta = \frac{L}{c\,(0\,^\circ\mathrm{C} - T_A)}, \qquad \alpha = \frac{k}{\rho\,c}`,
      symbols: [
        { tex: "s", key: "ice_s", unit: "m" },
        { tex: String.raw`\lambda`, key: "ice_lambda" },
        { tex: String.raw`\alpha`, key: "ice_alpha", unit: "m²/s" },
        { tex: "t", key: "ice_t", unit: "s" },
        { tex: String.raw`\beta`, key: "ice_beta" },
        { tex: "L", key: "ice_L", unit: "J/kg" },
        { tex: "c", key: "ice_c", unit: "J/(kg·K)" },
        { tex: "T_A", key: "ice_TA", unit: "°C" },
        { tex: "k", key: "ice_k", unit: "W/(m·K)" },
        { tex: String.raw`\rho`, key: "ice_rho", unit: "kg/m³" },
      ],
    },
    windy: {
      tex: String.raw`t_i = C\,\sqrt{\mathrm{AFDD}}, \qquad \mathrm{AFDD} = \sum (32 - T_a)`,
      symbols: [
        { tex: "t_i", key: "ice_ti", unit: "in" },
        { tex: "C", key: "ice_C", unit: "in/√(°F·d)" },
        { tex: String.raw`\mathrm{AFDD}`, key: "ice_afdd", unit: "°F·d" },
        { tex: "T_a", key: "ice_Ta", unit: "°F" },
      ],
    },
    air: {
      tex: String.raw`H_I = \sqrt{\left(\frac{k_i}{h_{ia}}\right)^2 + \frac{2k_i}{\rho_i L_i}\,\theta} - \frac{k_i}{h_{ia}}`,
      symbols: [
        { tex: "H_I", key: "ice_H", unit: "m" },
        { tex: "k_i", key: "ice_k", unit: "W/(m·K)" },
        { tex: "h_{ia}", key: "ice_hia", unit: "W/(m²·K)" },
        { tex: String.raw`\rho_i`, key: "ice_rho", unit: "kg/m³" },
        { tex: "L_i", key: "ice_L", unit: "J/kg" },
        { tex: String.raw`\theta`, key: "ice_theta_s", unit: "K·s" },
      ],
    },
    snow: {
      tex: String.raw`H_I = \sqrt{k_i^2 h_e^2 + \frac{2k_i}{\rho_i L_i}\,\theta} - k_i h_e, \qquad h_e = \frac{H_S}{k_s} + \frac{1}{h_{sa}}, \qquad k_s = 2.22362\,\rho_s^{1.885}`,
      symbols: [
        { tex: "H_I", key: "ice_H", unit: "m" },
        { tex: "k_i", key: "ice_k", unit: "W/(m·K)" },
        { tex: "h_e", key: "ice_he", unit: "m²·K/W" },
        { tex: "H_S", key: "ice_HS", unit: "m" },
        { tex: "k_s", key: "ice_ks", unit: "W/(m·K)" },
        { tex: "h_{sa}", key: "ice_hsa", unit: "W/(m²·K)" },
        { tex: String.raw`\rho_s`, key: "ice_rhos", unit: "Mg/m³" },
        { tex: String.raw`\rho_i`, key: "ice_rho", unit: "kg/m³" },
        { tex: "L_i", key: "ice_L", unit: "J/kg" },
        { tex: String.raw`\theta`, key: "ice_theta_s", unit: "K·s" },
      ],
    },
  },
  sinking: {
    specific_force: {
      tex: "f = g - a",
      symbols: [
        { tex: "f", key: "sinking_f", unit: "m/s²" },
        { tex: "g", key: "sinking_g", unit: "m/s²" },
        { tex: "a", key: "sinking_a", unit: "m/s²" },
      ],
    },
    threshold: {
      tex: String.raw`|a| \ge a_s \;\Rightarrow\; \hat a = a, \qquad |a| < a_s \;\Rightarrow\; \hat a = 0`,
      symbols: [
        { tex: "a", key: "sinking_a", unit: "m/s²" },
        { tex: "a_s", key: "sinking_as", unit: "m/s²" },
        { tex: String.raw`\hat a`, key: "sinking_ahat", unit: "m/s²" },
      ],
    },
    leak: {
      tex: String.raw`\tau = \frac{\Delta t}{\ln(\hat v_1/\hat v_2)}`,
      symbols: [
        { tex: String.raw`\tau`, key: "sinking_tau", unit: "s" },
        { tex: String.raw`\Delta t`, key: "sinking_dt", unit: "s" },
        { tex: String.raw`\hat v_1, \hat v_2`, key: "sinking_v12", unit: "m/s" },
      ],
    },
    start: {
      tex: String.raw`\hat v_\text{start} = a\,\tau\left(1 - e^{-t_a/\tau}\right), \qquad t_a = \frac{v_{\max}}{a}`,
      symbols: [
        { tex: String.raw`\hat v_\text{start}`, key: "sinking_vstart", unit: "m/s" },
        { tex: "a", key: "sinking_a", unit: "m/s²" },
        { tex: String.raw`\tau`, key: "sinking_tau", unit: "s" },
        { tex: "t_a", key: "sinking_ta", unit: "s" },
        { tex: String.raw`v_{\max}`, key: "sinking_vmax", unit: "m/s" },
      ],
    },
    stop: {
      tex: String.raw`\hat v_\text{stop} = \hat v_\text{start}\left(1 - e^{-(t_c + t_a)/\tau}\right), \qquad t_c = \frac{H - v_{\max}^2/a}{v_{\max}}`,
      symbols: [
        { tex: String.raw`\hat v_\text{stop}`, key: "sinking_vstop", unit: "m/s" },
        { tex: String.raw`\hat v_\text{start}`, key: "sinking_vstart", unit: "m/s" },
        { tex: "t_c", key: "sinking_tc", unit: "s" },
        { tex: "t_a", key: "sinking_ta", unit: "s" },
        { tex: String.raw`\tau`, key: "sinking_tau", unit: "s" },
        { tex: "H", key: "sinking_H", unit: "m" },
        { tex: String.raw`v_{\max}`, key: "sinking_vmax", unit: "m/s" },
        { tex: "a", key: "sinking_a", unit: "m/s²" },
      ],
    },
  },
  moon: {
    earth: {
      tex: String.raw`\begin{gathered} v^* = \sqrt{\mathrm{Fr}^*\,g\,L}, \\ \mathrm{Fr}^* = C\,G^{k} \end{gathered}`,
      symbols: [
        { tex: "v^*", key: "moon_vstar", unit: "m/s" },
        { tex: String.raw`\mathrm{Fr}^*`, key: "moon_frstar" },
        { tex: "g", key: "moon_g", unit: "m/s²" },
        { tex: "L", key: "moon_L", unit: "m" },
        { tex: "C", key: "moon_C" },
        { tex: "G", key: "moon_G" },
        { tex: "k", key: "moon_k" },
      ],
    },
    moon: {
      tex: String.raw`\mathrm{Fr}^* = C\,G^{k}, \quad G = \tfrac16`,
      symbols: [
        { tex: String.raw`\mathrm{Fr}^*`, key: "moon_frstar" },
        { tex: "C", key: "moon_C" },
        { tex: "G", key: "moon_G" },
        { tex: "k", key: "moon_k" },
      ],
    },
    mars: {
      tex: String.raw`v^* = \sqrt{C\,G^{k}\,g\,L}`,
      symbols: [
        { tex: "v^*", key: "moon_vstar", unit: "m/s" },
        { tex: "C", key: "moon_C" },
        { tex: "G", key: "moon_G" },
        { tex: "k", key: "moon_k" },
        { tex: "g", key: "moon_g", unit: "m/s²" },
        { tex: "L", key: "moon_L", unit: "m" },
      ],
    },
    limit: {
      tex: String.raw`\frac{v^2}{L} = g, \qquad v_{\max} = \sqrt{g\,L}`,
      symbols: [
        { tex: "v", key: "moon_v", unit: "m/s" },
        { tex: "L", key: "moon_L", unit: "m" },
        { tex: "g", key: "moon_g", unit: "m/s²" },
        { tex: String.raw`v_{\max}`, key: "moon_vmax", unit: "m/s" },
      ],
    },
    jump_height: {
      tex: String.raw`h = \frac{w^2}{2\,g}`,
      symbols: [
        { tex: "h", key: "moon_h", unit: "m" },
        { tex: "w", key: "moon_w", unit: "m/s" },
        { tex: "g", key: "moon_g", unit: "m/s²" },
      ],
    },
    jump_time: {
      tex: String.raw`t = \frac{2\,w}{g}`,
      symbols: [
        { tex: "t", key: "moon_t", unit: "s" },
        { tex: "w", key: "moon_w", unit: "m/s" },
        { tex: "g", key: "moon_g", unit: "m/s²" },
      ],
    },
  },
  window: {
    critical: {
      tex: String.raw`\theta_c = \arcsin\frac{n_2}{n_1}`,
      symbols: [
        { tex: String.raw`\theta_c`, key: "window_critical", unit: "°" },
        { tex: "n_1", key: "window_n1" },
        { tex: "n_2", key: "window_n2" },
      ],
    },
    span: {
      tex: String.raw`\Theta = 2\,\theta_c`,
      symbols: [
        { tex: String.raw`\Theta`, key: "window_across", unit: "°" },
        { tex: String.raw`\theta_c`, key: "window_critical", unit: "°" },
      ],
    },
    squeeze: {
      tex: String.raw`\Delta = \theta_c - \theta_2, \qquad \sin\theta_2 = \frac{\sin\theta_1}{n}, \qquad \theta_1 = 90^\circ - \varepsilon`,
      symbols: [
        { tex: String.raw`\Delta`, key: "window_from_edge", unit: "°" },
        { tex: String.raw`\theta_2`, key: "window_refraction", unit: "°" },
        { tex: String.raw`\theta_1`, key: "window_incidence", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "window_elevation", unit: "°" },
        { tex: "n", key: "window_n1" },
      ],
    },
    radius: {
      tex: String.raw`r = d\,\tan\theta_c`,
      symbols: [
        { tex: "r", key: "window_radius", unit: "m" },
        { tex: "d", key: "window_depth", unit: "m" },
        { tex: String.raw`\theta_c`, key: "window_critical", unit: "°" },
      ],
    },
    straight_up: {
      tex: String.raw`R_0 = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^2`,
      symbols: [
        { tex: "R_0", key: "window_straight_up" },
        { tex: "n_1", key: "window_air" },
        { tex: "n_2", key: "window_n1" },
      ],
    },
    fringe: {
      tex: String.raw`\delta = \arcsin\frac{1}{n_C} - \arcsin\frac{1}{n_F}, \qquad n^2 - 1 = \sum_{i=1}^{4} \frac{B_i\,\lambda^2}{\lambda^2 - C_i}`,
      symbols: [
        { tex: String.raw`\delta`, key: "window_fringe", unit: "°" },
        { tex: "n_C, n_F", key: "window_nCF" },
        { tex: String.raw`\lambda`, key: "window_lambda", unit: "µm" },
        { tex: String.raw`B_i, C_i`, key: "window_sellmeier" },
      ],
    },
  },
  capstan: {
    euler_table: {
      tex: String.raw`Q = P\,e^{-\lambda\gamma}, \qquad \gamma = 4\tfrac{1}{2} \cdot 2\pi = 9\pi, \quad \lambda = \tfrac{1}{3}`,
      symbols: [
        { tex: "Q", key: "capstan_Q", unit: "N" },
        { tex: "P", key: "capstan_P", unit: "N" },
        { tex: String.raw`\lambda`, key: "capstan_lambda" },
        { tex: String.raw`\gamma`, key: "capstan_gamma", unit: "rad" },
      ],
    },
    euler_half: {
      tex: String.raw`Q_{\max} = P\,e^{\lambda\gamma}, \qquad \gamma = \pi, \quad \lambda = \tfrac{1}{3}`,
      symbols: [
        { tex: String.raw`Q_{\max}`, key: "capstan_Qmax", unit: "N" },
        { tex: "P", key: "capstan_P", unit: "N" },
        { tex: String.raw`\lambda`, key: "capstan_lambda" },
        { tex: String.raw`\gamma`, key: "capstan_gamma", unit: "rad" },
      ],
    },
    bollard: {
      tex: String.raw`\frac{F_h}{F_z} = e^{-\mu_H\,\alpha}, \qquad \alpha = 6\pi`,
      symbols: [
        { tex: "F_h, F_z", key: "capstan_Fhz", unit: "N" },
        { tex: String.raw`\mu_H`, key: "capstan_muH" },
        { tex: String.raw`\alpha`, key: "capstan_alpha", unit: "rad" },
      ],
    },
    samson: {
      tex: String.raw`\frac{T_1}{T_2} = e^{\mu\theta}, \qquad \theta = 8 \cdot 2\pi`,
      symbols: [
        { tex: "T_1, T_2", key: "capstan_T12", unit: "N" },
        { tex: String.raw`\mu`, key: "capstan_mu" },
        { tex: String.raw`\theta`, key: "capstan_theta", unit: "rad" },
      ],
    },
    nimitz: {
      tex: String.raw`\frac{T_\text{load}}{T_\text{hold}} = e^{\mu\varphi}, \qquad \varphi = 5 \cdot 2\pi`,
      symbols: [
        { tex: String.raw`T_\text{load}, T_\text{hold}`, key: "capstan_Tlh", unit: "N" },
        { tex: String.raw`\mu`, key: "capstan_mu" },
        { tex: String.raw`\varphi`, key: "capstan_phi", unit: "rad" },
      ],
    },
    catch: {
      tex: String.raw`\frac{T_L\,e^{-\mu_k\varphi}}{T_L\,e^{-\mu_s\varphi}} = e^{(\mu_s - \mu_k)\,\varphi}, \qquad \varphi = 3 \cdot 2\pi`,
      symbols: [
        { tex: String.raw`\mu_s, \mu_k`, key: "capstan_musk" },
        { tex: String.raw`\varphi`, key: "capstan_phi", unit: "rad" },
      ],
    },
  },
  girder: {
    centre: {
      tex: String.raw`\delta_C = \frac{F L^3}{48\,E I}, \qquad I = \frac{b\,h^3}{12}`,
      symbols: [
        { tex: String.raw`\delta_C`, key: "girder_delta", unit: "mm" },
        { tex: "F", key: "girder_F", unit: "N" },
        { tex: "L", key: "girder_L", unit: "m" },
        { tex: "E", key: "girder_E", unit: "Pa" },
        { tex: "I", key: "girder_I", unit: "m⁴" },
        { tex: "b, h", key: "girder_bh", unit: "m" },
      ],
    },
    on_edge: {
      tex: String.raw`\delta_C = \frac{F L^3}{48\,E I}, \qquad I = \frac{h\,b^3}{12}`,
      symbols: [
        { tex: String.raw`\delta_C`, key: "girder_delta", unit: "mm" },
        { tex: "F", key: "girder_F", unit: "N" },
        { tex: "L", key: "girder_L", unit: "m" },
        { tex: "E", key: "girder_E", unit: "Pa" },
        { tex: "I", key: "girder_I", unit: "m⁴" },
        { tex: "b, h", key: "girder_bh", unit: "m" },
      ],
    },
    off_centre: {
      tex: String.raw`\delta_\text{max} = \frac{F\,a\,(L^2 - a^2)^{3/2}}{9\sqrt{3}\,L\,E I}, \qquad a = \tfrac{L}{4}`,
      symbols: [
        { tex: String.raw`\delta_\text{max}`, key: "girder_deltamax", unit: "mm" },
        { tex: "a", key: "girder_a", unit: "m" },
        { tex: "F", key: "girder_F", unit: "N" },
        { tex: "L", key: "girder_L", unit: "m" },
        { tex: "E", key: "girder_E", unit: "Pa" },
        { tex: "I", key: "girder_I", unit: "m⁴" },
      ],
    },
    own_weight: {
      tex: String.raw`\delta_C = \frac{5\,q L^4}{384\,E I}, \qquad q = \rho\,g\,b\,h`,
      symbols: [
        { tex: String.raw`\delta_C`, key: "girder_delta", unit: "mm" },
        { tex: "q", key: "girder_q", unit: "N/m" },
        { tex: "L", key: "girder_L", unit: "m" },
        { tex: "E", key: "girder_E", unit: "Pa" },
        { tex: "I", key: "girder_I", unit: "m⁴" },
        { tex: String.raw`\rho`, key: "girder_rho", unit: "kg/m³" },
        G,
        { tex: "b, h", key: "girder_bh", unit: "m" },
      ],
    },
    rupture: {
      tex: String.raw`\sigma = \frac{3 F L}{2\,b\,d^2} \quad\Rightarrow\quad F = \frac{2\,\sigma\,b\,d^2}{3 L}`,
      symbols: [
        { tex: String.raw`\sigma`, key: "girder_sigma", unit: "Pa" },
        { tex: "F", key: "girder_Fbreak", unit: "N" },
        { tex: "L", key: "girder_L", unit: "m" },
        { tex: "b, d", key: "girder_bd", unit: "m" },
      ],
    },
    galileo: {
      tex: String.raw`\frac{T}{X} = \frac{b}{h}`,
      symbols: [
        { tex: "T, X", key: "girder_TX", unit: "N" },
        { tex: "b, h", key: "girder_bh", unit: "m" },
      ],
    },
  },
  bimetal: {
    villarceau: {
      tex: String.raw`\frac{1}{R} = \frac{3}{2a}\,\frac{(\alpha_2 - \alpha_1)(T - T_0)}{h}, \qquad a = 1 + \frac{(E_1 h_1^2 - E_2 h_2^2)^2}{4\,E_1 h_1\,E_2 h_2\,h^2}`,
      symbols: [
        { tex: "R", key: "bimetal_R", unit: "m" },
        { tex: String.raw`\alpha_1, \alpha_2`, key: "bimetal_alpha", unit: "1/K" },
        { tex: "T, T_0", key: "bimetal_T", unit: "°C" },
        { tex: "h", key: "bimetal_h", unit: "m" },
        { tex: "h_1, h_2", key: "bimetal_h12", unit: "m" },
        { tex: "E_1, E_2", key: "bimetal_E", unit: "Pa" },
        { tex: "a", key: "bimetal_a" },
      ],
    },
    timoshenko: {
      tex: String.raw`\kappa h = \frac{6\,\Delta\varepsilon\,(1 + m)^2}{3(1 + m)^2 + (1 + mn)\big(m^2 + \frac{1}{mn}\big)}`,
      symbols: [
        { tex: String.raw`\kappa`, key: "bimetal_kappa", unit: "1/m" },
        { tex: "h", key: "bimetal_h", unit: "m" },
        { tex: String.raw`\Delta\varepsilon`, key: "bimetal_deps" },
        { tex: "m", key: "bimetal_m" },
        { tex: "n", key: "bimetal_n" },
      ],
    },
    best: {
      tex: String.raw`\frac{E_1 t_1^2}{E_2 t_2^2} = 1 \quad\Rightarrow\quad a = 1,\ \ \kappa = \frac{3\,\Delta\varepsilon}{2h}`,
      symbols: [
        { tex: "E_1, E_2", key: "bimetal_E", unit: "Pa" },
        { tex: "t_1, t_2", key: "bimetal_t12", unit: "m" },
        { tex: "a", key: "bimetal_a" },
        { tex: String.raw`\kappa`, key: "bimetal_kappa", unit: "1/m" },
        { tex: String.raw`\Delta\varepsilon`, key: "bimetal_deps" },
        { tex: "h", key: "bimetal_h", unit: "m" },
      ],
    },
    tip: {
      tex: String.raw`w(0) = w'(0) = 0,\ \ w'' = \frac{1}{R} \quad\Rightarrow\quad y_L = R - R\cos\frac{L}{R}`,
      symbols: [
        { tex: "w", key: "bimetal_w", unit: "m" },
        { tex: "R", key: "bimetal_R", unit: "m" },
        { tex: "y_L", key: "bimetal_y", unit: "mm" },
        { tex: "L", key: "bimetal_L", unit: "m" },
      ],
    },
    contact: {
      tex: String.raw`R_s - R_s\cos\frac{L}{R_s} = g, \qquad T_s = T_0 + \frac{1/R_s}{\kappa_1}`,
      symbols: [
        { tex: "R_s", key: "bimetal_Rs", unit: "m" },
        { tex: "L", key: "bimetal_L", unit: "m" },
        { tex: "g", key: "bimetal_g", unit: "mm" },
        { tex: "T_s", key: "bimetal_Ts", unit: "°C" },
        { tex: "T_0", key: "bimetal_T", unit: "°C" },
        { tex: String.raw`\kappa_1`, key: "bimetal_kappa1", unit: "1/(m·K)" },
      ],
    },
    coil: {
      tex: String.raw`\varphi = \frac{L}{R} = \kappa\,L`,
      symbols: [
        { tex: String.raw`\varphi`, key: "bimetal_phi", unit: "°" },
        { tex: "L", key: "bimetal_L", unit: "m" },
        { tex: "R", key: "bimetal_R", unit: "m" },
        { tex: String.raw`\kappa`, key: "bimetal_kappa", unit: "1/m" },
      ],
    },
  },
  runs: {
    eight: {
      tex: String.raw`F'_9(4) = F_8(3) = \frac{A_8(3)}{2^8} = \frac{208}{256} = 0.8125, \qquad A_n(3) = A_{n-1}(3) + A_{n-2}(3) + A_{n-3}(3) + A_{n-4}(3)`,
      symbols: [
        { tex: "F'_n(x)", key: "runs_Fprime" },
        { tex: "F_n(x)", key: "runs_F" },
        { tex: "A_n(x)", key: "runs_A" },
      ],
    },
    no_six: {
      tex: String.raw`P(L_{100} \le 5) = F_{99}(4) = \frac{A_{99}(4)}{2^{99}} = 0.193179`,
      symbols: [
        { tex: "L_n", key: "runs_L" },
        { tex: "F_n(x)", key: "runs_F" },
        { tex: "A_n(x)", key: "runs_A" },
      ],
    },
    typical: {
      tex: String.raw`\mathrm{E}\,L_{200} = \mathrm{E}\,R_{199} + 1 \approx \log_2\frac{199}{2} + \frac{\gamma}{\ln 2} - \frac{1}{2} + 1 = 7.969`,
      symbols: [
        { tex: String.raw`\mathrm{E}\,L_n`, key: "runs_EL" },
        { tex: String.raw`\mathrm{E}\,R_n`, key: "runs_ER" },
        { tex: String.raw`\gamma`, key: "runs_gamma" },
      ],
    },
    schilling: {
      tex: String.raw`L(\#1) = 8, \qquad L(\#2) = 5`,
      symbols: [
        { tex: String.raw`L(\#1)`, key: "runs_L1" },
        { tex: String.raw`L(\#2)`, key: "runs_L2" },
      ],
    },
    person: {
      tex: String.raw`P(L_{100} \ge 6) = 1 - \sum_{r=1}^{5} \pi_{99}(r), \qquad \pi_{i+1}(1) = a \sum_{r} \pi_i(r), \quad \pi_{i+1}(r+1) = (1-a)\,\pi_i(r), \quad a = \tfrac{3}{5}`,
      symbols: [
        { tex: String.raw`\pi_i(r)`, key: "runs_pi" },
        { tex: "r", key: "runs_r" },
        { tex: "a", key: "runs_a" },
      ],
    },
    thousand: {
      tex: String.raw`\hat P = \frac{N_{\ge 6}}{1000} \approx 1 - \frac{A_{99}(4)}{2^{99}} = 0.80682`,
      symbols: [
        { tex: String.raw`\hat P`, key: "runs_Phat" },
        { tex: String.raw`N_{\ge 6}`, key: "runs_N6" },
      ],
    },
  },
  parrondo: {
    alone: {
      tex: String.raw`\pi_0 = \tfrac{5}{13}, \quad \pi_1 = \tfrac{2}{13}, \quad \pi_2 = \tfrac{6}{13}, \qquad \pi_0\,p_1 + (\pi_1 + \pi_2)\,p_2 = \tfrac{1}{2}, \quad p_1 = \tfrac{1}{10},\ p_2 = \tfrac{3}{4}`,
      symbols: [
        { tex: String.raw`\pi_0`, key: "parrondo_pi0" },
        { tex: String.raw`\pi_1, \pi_2`, key: "parrondo_pi12" },
        { tex: "p_1, p_2", key: "parrondo_p12" },
      ],
    },
    switched: {
      tex: String.raw`\pi_0' = \tfrac{245}{709} \approx 0.346, \qquad p_1' = \tfrac{1}{2}\left(\tfrac{1}{2} + \tfrac{1}{10}\right), \quad p_2' = \tfrac{1}{2}\left(\tfrac{1}{2} + \tfrac{3}{4}\right)`,
      symbols: [
        { tex: String.raw`\pi_0'`, key: "parrondo_pi0mix" },
        { tex: "p_1', p_2'", key: "parrondo_pmix" },
      ],
    },
    steady: {
      tex: String.raw`\pi_0 = 0.3836, \qquad M = 3, \quad \epsilon = 0.005`,
      symbols: [
        { tex: String.raw`\pi_0`, key: "parrondo_pi0" },
        { tex: "M", key: "parrondo_M" },
        { tex: String.raw`\epsilon`, key: "parrondo_eps" },
      ],
    },
    best: {
      tex: String.raw`\mu(ABABB) = \frac{3613392}{47747645} \approx 0.0756769`,
      symbols: [{ tex: String.raw`\mu`, key: "parrondo_mu" }],
    },
    two_two: {
      tex: String.raw`\bar X_{100} \approx 1.37, \qquad \left(A^2_{\varepsilon}\,B^2_{\varepsilon}\right)^{25}(0), \quad \varepsilon = 0.005`,
      symbols: [
        { tex: String.raw`\bar X_{100}`, key: "parrondo_X100" },
        { tex: String.raw`\varepsilon`, key: "parrondo_eps" },
      ],
    },
    critical: {
      tex: String.raw`\bar X_{100}(\varepsilon_c) = 0, \qquad \varepsilon_c \approx 0.012`,
      symbols: [
        { tex: String.raw`\bar X_{100}`, key: "parrondo_X100" },
        { tex: String.raw`\varepsilon_c`, key: "parrondo_epsc" },
      ],
    },
  },
  acoustic: {
    spacing: {
      tex: String.raw`\frac{\lambda}{2} = \frac{c_\text{air}}{2f}, \quad c_\text{air} = \sqrt{\gamma R_* T}, \qquad z_n = \frac{n\lambda}{2} + \frac{\lambda}{4}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "acoustic_lambda", unit: "m" },
        { tex: String.raw`c_\text{air}`, key: "acoustic_c", unit: "m/s" },
        { tex: "f", key: "acoustic_f", unit: "Hz" },
        { tex: String.raw`\gamma`, key: "acoustic_gamma" },
        { tex: "R_*", key: "acoustic_Rstar", unit: "J/(kg·K)" },
        { tex: "T", key: "acoustic_T", unit: "K" },
        { tex: "z_n", key: "acoustic_zn", unit: "m" },
      ],
    },
    review: {
      tex: String.raw`p_0^\text{min} = \sqrt{\frac{8\rho_0\rho_p c_0^2\,g}{5k}}, \qquad k = \frac{2\pi f}{c_0}`,
      symbols: [
        { tex: String.raw`p_0^\text{min}`, key: "acoustic_pmin", unit: "Pa" },
        { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
        { tex: String.raw`\rho_p`, key: "acoustic_rhop", unit: "kg/m³" },
        { tex: "c_0", key: "acoustic_c", unit: "m/s" },
        { tex: "g", key: "acoustic_g", unit: "m/s²" },
        { tex: "k", key: "acoustic_k", unit: "1/m" },
        { tex: "f", key: "acoustic_f", unit: "Hz" },
      ],
    },
    push: {
      tex: String.raw`U = \frac{4\pi}{3}a^3\left[f_1\,\tfrac{1}{2}\kappa_0\langle p_\text{in}^2\rangle - f_2\,\tfrac{3}{4}\rho_0\langle v_\text{in}^2\rangle\right], \qquad F = -\partial_z U = 4\pi\Phi\,k a^3 E_\text{ac}\sin(2kz)`,
      symbols: [
        { tex: "U", key: "acoustic_U", unit: "J" },
        { tex: "a", key: "acoustic_a", unit: "m" },
        { tex: "f_1, f_2", key: "acoustic_f12" },
        { tex: String.raw`\kappa_0`, key: "acoustic_kappa0", unit: "1/Pa" },
        {
          tex: String.raw`\langle p_\text{in}^2\rangle, \langle v_\text{in}^2\rangle`,
          key: "acoustic_means",
          unit: "Pa², m²/s²",
        },
        { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
        { tex: "F", key: "acoustic_F", unit: "N" },
        { tex: String.raw`\Phi`, key: "acoustic_Phi" },
        { tex: "k", key: "acoustic_k", unit: "1/m" },
        { tex: String.raw`E_\text{ac}`, key: "acoustic_Eac", unit: "J/m³" },
      ],
    },
    sag: {
      tex: String.raw`\Delta z = \frac{mg}{K} = \frac{4\rho_0\rho_p c_0^2\,g}{5k^2 p_0^2}`,
      symbols: [
        { tex: String.raw`\Delta z`, key: "acoustic_dz", unit: "m" },
        { tex: "m, K", key: "acoustic_mK", unit: "kg, N/m" },
        { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
        { tex: String.raw`\rho_p`, key: "acoustic_rhop", unit: "kg/m³" },
        { tex: "c_0", key: "acoustic_c", unit: "m/s" },
        { tex: "g", key: "acoustic_g", unit: "m/s²" },
        { tex: "k", key: "acoustic_k", unit: "1/m" },
        { tex: "p_0", key: "acoustic_pa", unit: "Pa" },
      ],
    },
    tremble: {
      tex: String.raw`\Omega = \sqrt{\frac{K}{m}} = \sqrt{\frac{5k^2 p_0^2}{4\rho_0\rho_p c_0^2}}, \qquad f = \frac{\Omega}{2\pi}`,
      symbols: [
        { tex: String.raw`\Omega`, key: "acoustic_Omega", unit: "1/s" },
        { tex: "m, K", key: "acoustic_mK", unit: "kg, N/m" },
        { tex: "k", key: "acoustic_k", unit: "1/m" },
        { tex: "p_0", key: "acoustic_pa", unit: "Pa" },
        { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
        { tex: String.raw`\rho_p`, key: "acoustic_rhop", unit: "kg/m³" },
        { tex: "c_0", key: "acoustic_c", unit: "m/s" },
      ],
    },
    edge: {
      tex: String.raw`\sin(2k\delta) = \frac{W}{F_\text{max}} \to 1: \qquad \delta = \frac{\pi}{4k} = \frac{\lambda}{8}`,
      symbols: [
        { tex: String.raw`\delta`, key: "acoustic_delta", unit: "m" },
        { tex: String.raw`W/F_\text{max}`, key: "acoustic_WF" },
        { tex: "k", key: "acoustic_k", unit: "1/m" },
        { tex: String.raw`\lambda`, key: "acoustic_lambda", unit: "m" },
      ],
    },
  },
  vacuum: {
    twenty_db: {
      tex: String.raw`L = 10\,\lg\!\left(\frac{z}{z_0}\cdot\frac{\tau}{\tau_0}\right) \approx 20\,\lg\frac{p}{p_0}, \qquad p = \frac{p_0}{10}`,
      symbols: [
        { tex: "L", key: "vacuum_L", unit: "dB" },
        { tex: "z, z_0", key: "vacuum_z", unit: "Pa·s/m" },
        { tex: String.raw`\tau, \tau_0`, key: "vacuum_tau" },
        { tex: "p", key: "vacuum_p", unit: "Pa" },
        { tex: "p_0", key: "vacuum_p0", unit: "Pa" },
      ],
    },
    hauksbee: {
      tex: String.raw`r = r_0\,\frac{p}{p_0}, \qquad r_0 = 30\ \text{yd}, \quad p = \frac{p_0}{3}`,
      symbols: [
        { tex: "r", key: "vacuum_r", unit: "m" },
        { tex: "r_0", key: "vacuum_r0", unit: "m" },
        { tex: "p", key: "vacuum_p", unit: "Pa" },
        { tex: "p_0", key: "vacuum_p0", unit: "Pa" },
      ],
    },
    glass: {
      tex: String.raw`TL = 10\,\lg\!\left[1 + \left(\frac{M\omega}{2\rho c}\right)^2\right], \qquad M = 2520\ \text{kg/m}^3 \cdot 6\ \text{mm}, \quad \omega = 2\pi \cdot 2000\ \text{Hz}`,
      symbols: [
        { tex: "TL", key: "vacuum_TL", unit: "dB" },
        { tex: "M", key: "vacuum_M", unit: "kg/m²" },
        { tex: String.raw`\omega`, key: "vacuum_omega", unit: "1/s" },
        { tex: String.raw`\rho c`, key: "vacuum_rhoc", unit: "Pa·s/m" },
      ],
    },
    free_path: {
      tex: String.raw`\ell = \frac{\mu}{p}\sqrt{\frac{\pi R_s T}{2}}, \qquad p = 101\,325\ \text{Pa}, \quad T = 293.15\ \text{K}`,
      symbols: [
        { tex: String.raw`\ell`, key: "vacuum_ell", unit: "m" },
        { tex: String.raw`\mu`, key: "vacuum_mu", unit: "Pa·s" },
        { tex: "p", key: "vacuum_p", unit: "Pa" },
        { tex: "R_s", key: "vacuum_Rs", unit: "J/(kg·K)" },
        { tex: "T", key: "vacuum_T", unit: "K" },
      ],
    },
    transition: {
      tex: String.raw`\Delta L = 8.686 \cdot 1.84\cdot 10^{-11}\,\frac{p_r}{p}\,f^2\,d, \qquad p = 10\,\mu\,\omega, \quad f = 2000\ \text{Hz}, \quad d = 0.1\ \text{m}`,
      symbols: [
        { tex: String.raw`\Delta L`, key: "vacuum_dL", unit: "dB" },
        { tex: "p_r", key: "vacuum_pr", unit: "Pa" },
        { tex: "p", key: "vacuum_p", unit: "Pa" },
        { tex: "f", key: "vacuum_f", unit: "Hz" },
        { tex: "d", key: "vacuum_d", unit: "m" },
        { tex: String.raw`\mu`, key: "vacuum_mu", unit: "Pa·s" },
        { tex: String.raw`\omega`, key: "vacuum_omega", unit: "1/s" },
      ],
    },
    pad: {
      tex: String.raw`\alpha_4 = \sqrt{\frac{1 + 4D^2\eta^2}{(1 - \eta^2)^2 + 4D^2\eta^2}}, \quad L = 20\,\lg\alpha_4, \qquad \eta = \frac{2000}{25}, \quad D = 0.1`,
      symbols: [
        { tex: String.raw`\alpha_4`, key: "vacuum_alpha4" },
        { tex: "L", key: "vacuum_L", unit: "dB" },
        { tex: String.raw`\eta`, key: "vacuum_eta" },
        { tex: "D", key: "vacuum_D" },
      ],
    },
  },
  compost: {
    cardinal: {
      tex: String.raw`f(T) = \frac{(T - T_{\max})\,(T - T_{\min})^2}{(T_{\mathrm{opt}} - T_{\min})\,\bigl[(T_{\mathrm{opt}} - T_{\min})\,(T - T_{\mathrm{opt}}) - (T_{\mathrm{opt}} - T_{\max})\,(T_{\mathrm{opt}} + T_{\min} - 2T)\bigr]}`,
      symbols: [
        { tex: "f", key: "compost_f" },
        { tex: "T", key: "compost_T", unit: "°C" },
        { tex: String.raw`T_{\min}, T_{\mathrm{opt}}, T_{\max}`, key: "compost_Tcard", unit: "°C" },
      ],
    },
    oxygen: {
      tex: String.raw`q = \frac{\Delta H_c}{6\,M_{\mathrm{O_2}}} \approx 14.0\ \mathrm{kJ/g}`,
      symbols: [
        { tex: "q", key: "compost_q", unit: "kJ/g" },
        { tex: String.raw`\Delta H_c`, key: "compost_Hc", unit: "kJ/mol" },
        { tex: String.raw`M_{\mathrm{O_2}}`, key: "compost_MO2", unit: "g/mol" },
      ],
    },
    heatup: {
      tex: String.raw`t_{50} \approx 2.5\ \mathrm{d}`,
      symbols: [{ tex: "t_{50}", key: "compost_t50", unit: "d" }],
    },
    hot: {
      tex: String.raw`T_{\mathrm{peak}} \approx 65\,{}^\circ\mathrm{C}`,
      symbols: [{ tex: String.raw`T_{\mathrm{peak}}`, key: "compost_Tpeak", unit: "°C" }],
    },
    course: {
      tex: String.raw`C\,\frac{\mathrm{d}T}{\mathrm{d}t} = H\,k\,f(T)\,B - U A\,(T - T_a), \qquad \frac{\mathrm{d}B}{\mathrm{d}t} = -k\,f(T)\,B`,
      symbols: [
        { tex: "C", key: "compost_C", unit: "J/K" },
        { tex: "T, T_a", key: "compost_Tta", unit: "°C" },
        { tex: "t", key: "compost_t", unit: "s" },
        { tex: "H", key: "compost_H", unit: "J/kg" },
        { tex: "k", key: "compost_k", unit: "1/s" },
        { tex: "f", key: "compost_f" },
        { tex: "B", key: "compost_B", unit: "kg" },
        { tex: "U", key: "compost_U", unit: "W/(m²·K)" },
        { tex: "A", key: "compost_A", unit: "m²" },
      ],
    },
    balance: {
      tex: String.raw`Q = \int_0^t U A\,(T - T_a)\,\mathrm{d}t + C\,(T - T_a) + H\,B_r\,\bigl(1 - e^{-k f(T_a)\,t}\bigr)`,
      symbols: [
        { tex: "Q", key: "compost_Q", unit: "J" },
        { tex: "U", key: "compost_U", unit: "W/(m²·K)" },
        { tex: "A", key: "compost_A", unit: "m²" },
        { tex: "T, T_a", key: "compost_Tta", unit: "°C" },
        { tex: "t", key: "compost_t", unit: "s" },
        { tex: "C", key: "compost_C", unit: "J/K" },
        { tex: "H", key: "compost_H", unit: "J/kg" },
        { tex: "B_r", key: "compost_Br", unit: "kg" },
        { tex: "k", key: "compost_k", unit: "1/s" },
        { tex: "f", key: "compost_f" },
      ],
    },
  },
  nerve: {
    velocity: {
      tex: String.raw`\theta = \sqrt{\frac{K\,a}{2R_2\,C_M}}`,
      symbols: [
        { tex: String.raw`\theta`, key: "nerve_theta", unit: "m/s" },
        { tex: "K", key: "nerve_K", unit: "1/ms" },
        { tex: "a", key: "nerve_a", unit: "cm" },
        { tex: "R_2", key: "nerve_R2", unit: "Ω·cm" },
        { tex: "C_M", key: "nerve_C", unit: "µF/cm²" },
      ],
    },
    measured: {
      tex: String.raw`\theta \approx \theta_{\mathrm{m}} = 21.2\ \mathrm{m/s}`,
      symbols: [
        { tex: String.raw`\theta`, key: "nerve_theta", unit: "m/s" },
        { tex: String.raw`\theta_{\mathrm{m}}`, key: "nerve_theta_m", unit: "m/s" },
      ],
    },
    spike: {
      tex: String.raw`u_{\max} \approx 90.5\ \mathrm{mV}`,
      symbols: [{ tex: String.raw`u_{\max}`, key: "nerve_umax", unit: "mV" }],
    },
    rise: {
      tex: String.raw`\Bigl(\frac{\mathrm{d}u}{\mathrm{d}t}\Bigr)_{\max} \approx 431\ \mathrm{V/s}`,
      symbols: [{ tex: String.raw`(\mathrm{d}u/\mathrm{d}t)_{\max}`, key: "nerve_rise", unit: "V/s" }],
    },
    myelin: {
      tex: String.raw`\theta = 5.6\ \frac{\mathrm{m/s}}{\mathrm{\mu m}} \cdot D`,
      symbols: [
        { tex: String.raw`\theta`, key: "nerve_theta", unit: "m/s" },
        { tex: "D", key: "nerve_D", unit: "µm" },
      ],
    },
    pain: {
      tex: String.raw`0.5\ \mathrm{m/s} \le \theta_C \le 2.0\ \mathrm{m/s}`,
      symbols: [{ tex: String.raw`\theta_C`, key: "nerve_theta_C", unit: "m/s" }],
    },
  },
  scaling: {
    giant: {
      tex: String.raw`\frac{\sigma_2}{\sigma_1} = \frac{k^3}{k^2} = k, \qquad k = 10`,
      symbols: [
        { tex: String.raw`\sigma_1, \sigma_2`, key: "scaling_sigma", unit: "N/m²" },
        { tex: "k", key: "scaling_k" },
      ],
    },
    galileo: {
      tex: String.raw`\frac{d_2}{d_1} = \sqrt{\frac{M_2}{M_1}} = \sqrt{k^3}, \qquad k = 3`,
      symbols: [
        { tex: "d_1, d_2", key: "scaling_d", unit: "m" },
        { tex: "M_1, M_2", key: "scaling_M", unit: "kg" },
        { tex: "k", key: "scaling_k" },
      ],
    },
    bones: {
      tex: String.raw`\log_{10} M = 2.749\,\log_{10} C - 1.104 \quad\Rightarrow\quad \frac{C_2}{C_1} = \left(\frac{M_2}{M_1}\right)^{1/2.749}`,
      symbols: [
        { tex: "M, M_1, M_2", key: "scaling_BM" },
        { tex: "C, C_1, C_2", key: "scaling_C" },
      ],
    },
    cat: {
      tex: String.raw`B = 70\,M^{3/4}\ \mathrm{kcal/d}, \qquad \frac{B_2}{B_1} = \left(\frac{M_2}{M_1}\right)^{3/4} = 100^{3/4}`,
      symbols: [
        { tex: "B, B_1, B_2", key: "scaling_B", unit: "kcal/d" },
        { tex: "M, M_1, M_2", key: "scaling_M", unit: "kg" },
      ],
    },
    fit: {
      tex: String.raw`\log M = 1.83 + 0.756 \log W \pm 0.05`,
      symbols: [
        { tex: "M", key: "scaling_M_kleiber", unit: "kcal/d" },
        { tex: "W", key: "scaling_W", unit: "kg" },
      ],
    },
    upright: {
      tex: String.raw`\frac{s(300\ \mathrm{kg})}{s(0.04\ \mathrm{kg})} = \left(\frac{300}{0.04}\right)^{0.75 - 2/2.749} \approx 1, \qquad \left(\frac{300}{0.04}\right)^{0.75 - 0.72} = 1.31`,
      symbols: [
        { tex: "s", key: "scaling_s" },
        { tex: "0.75", key: "scaling_force" },
        { tex: "0.72", key: "scaling_area" },
      ],
    },
  },
  ants: {
    choice: {
      tex: String.raw`P = \frac{(k + A)^n}{(k + A)^n + (k + B)^n} = \frac{97^2}{97^2 + 50^2}`,
      symbols: [
        { tex: "P", key: "ants_P" },
        { tex: "A, B", key: "ants_AB" },
        { tex: "k", key: "ants_k" },
        { tex: "n", key: "ants_n" },
      ],
    },
    equal: {
      tex: String.raw`\frac{W_A}{W} \approx \frac{1}{2}`,
      symbols: [
        { tex: "W_A", key: "ants_WA" },
        { tex: "W", key: "ants_W" },
      ],
    },
    goss: {
      tex: String.raw`q = \frac{G_{80}}{G} = \frac{13}{14}`,
      symbols: [
        { tex: "q", key: "ants_q" },
        { tex: "G_{80}", key: "ants_G80" },
        { tex: "G", key: "ants_G" },
      ],
    },
    linear: {
      tex: String.raw`n = 1:\quad P = \frac{k + A}{2k + A + B} \ \Rightarrow\ \frac{W_0 + W_4}{W} = 0`,
      symbols: [
        { tex: "P", key: "ants_P" },
        { tex: "A, B", key: "ants_AB" },
        { tex: "W_0 + W_4", key: "ants_W04" },
        { tex: "W", key: "ants_W" },
      ],
    },
    trapped: {
      tex: String.raw`P_{30} = \frac{k^n}{k^n + (k + M)^n}, \qquad M = 1800 + 1776`,
      symbols: [
        { tex: "P_{30}", key: "ants_P30" },
        { tex: "M", key: "ants_M" },
        { tex: "k", key: "ants_k" },
        { tex: "n", key: "ants_n" },
      ],
    },
  },
  epidemic: {
    peak: {
      tex: String.raw`I_{\max} = N - \rho + \rho\,\ln\frac{\rho}{S_0}, \qquad \rho = \frac{N}{R_0}`,
      symbols: [
        { tex: String.raw`I_{\max}`, key: "epidemic_Imax" },
        { tex: "N", key: "epidemic_N" },
        { tex: String.raw`\rho`, key: "epidemic_rho" },
        { tex: "S_0", key: "epidemic_S0" },
        { tex: "R_0", key: "epidemic_R0" },
      ],
    },
    threshold: {
      tex: String.raw`S_{\text{top}} = \rho = \frac{N}{R_0} \ \Rightarrow\ 1 - \frac{S_{\text{top}}}{N} = p_c = 1 - \frac{1}{R_0}`,
      symbols: [
        { tex: String.raw`S_{\text{top}}`, key: "epidemic_Stop" },
        { tex: "N", key: "epidemic_N" },
        { tex: String.raw`\rho`, key: "epidemic_rho" },
        { tex: "R_0", key: "epidemic_R0" },
        { tex: "p_c", key: "epidemic_pc" },
      ],
    },
    final: {
      tex: String.raw`s_\infty = s_0\,e^{-R_0\,(r_\infty - r_0)} = -\frac{1}{R_0}\,W\!\bigl(-s_0\,R_0\,e^{-R_0\,(1 - r_0)}\bigr), \qquad r_\infty = 1 - s_\infty`,
      symbols: [
        { tex: String.raw`s_\infty, r_\infty`, key: "epidemic_sinf" },
        { tex: "s_0, r_0", key: "epidemic_s0r0" },
        { tex: "R_0", key: "epidemic_R0" },
        { tex: "W", key: "epidemic_W" },
      ],
    },
    doubling: {
      tex: String.raw`t_d = \frac{\ln 2}{A}, \qquad A = \alpha\,\gamma, \qquad \alpha = \frac{S_0}{\rho} - 1, \qquad \gamma = \frac{1}{D}`,
      symbols: [
        { tex: "t_d", key: "epidemic_td", unit: "d" },
        { tex: "A", key: "epidemic_A", unit: "1/d" },
        { tex: String.raw`\alpha`, key: "epidemic_alpha" },
        { tex: String.raw`\gamma`, key: "epidemic_gamma", unit: "1/d" },
        { tex: "D", key: "epidemic_D", unit: "d" },
        { tex: "S_0", key: "epidemic_S0" },
        { tex: String.raw`\rho`, key: "epidemic_rho" },
      ],
    },
    school: {
      tex: String.raw`I(6\ \mathrm{d}) \approx B_6 = 298`,
      symbols: [
        { tex: "I(6\\ \\mathrm{d})", key: "epidemic_I6" },
        { tex: "B_6", key: "epidemic_B6" },
      ],
    },
    textbook: {
      tex: String.raw`N - S_\infty \approx 730`,
      symbols: [
        { tex: "N", key: "epidemic_N" },
        { tex: String.raw`S_\infty`, key: "epidemic_Sinf" },
      ],
    },
  },
  heart: {
    mean: {
      tex: String.raw`\bar{P} \approx \dot{V} \times R = f\,V_s\,R`,
      symbols: [
        { tex: String.raw`\bar{P}`, key: "heart_Pmean", unit: "mmHg" },
        { tex: String.raw`\dot{V}`, key: "heart_CO", unit: "ml/s" },
        { tex: "R", key: "heart_R", unit: "mmHg·s/ml" },
        { tex: "f", key: "heart_f", unit: "1/s" },
        { tex: "V_s", key: "heart_Vs", unit: "ml" },
      ],
    },
    decay: {
      tex: String.raw`\frac{P(t)}{P(t_d)} = e^{-(t - t_d)/(R\,C)}, \qquad t - t_d = 2T - T_s`,
      symbols: [
        { tex: "P(t_d)", key: "heart_Ptd", unit: "mmHg" },
        { tex: "t - t_d", key: "heart_since", unit: "s" },
        { tex: "R", key: "heart_R", unit: "mmHg·s/ml" },
        { tex: "C", key: "heart_C", unit: "ml/mmHg" },
        { tex: "T", key: "heart_T", unit: "s" },
        { tex: "T_s", key: "heart_Ts", unit: "s" },
      ],
    },
    tau: {
      tex: String.raw`\tau = R\,C \approx k'\,T\,\frac{\bar{P}}{P_s - P_d}, \qquad k' = 0.64`,
      symbols: [
        { tex: String.raw`\tau`, key: "heart_tau", unit: "s" },
        { tex: "k'", key: "heart_k" },
        { tex: "T", key: "heart_T", unit: "s" },
        { tex: String.raw`\bar{P}`, key: "heart_Pmean", unit: "mmHg" },
        { tex: "P_s - P_d", key: "heart_PP", unit: "mmHg" },
      ],
    },
    stored: {
      tex: String.raw`\Delta V = C\,\bigl(P(T_s) - P(0)\bigr) \approx 35\ \mathrm{ml}`,
      symbols: [
        { tex: String.raw`\Delta V`, key: "heart_dV", unit: "ml" },
        { tex: "C", key: "heart_C", unit: "ml/mmHg" },
        { tex: "P(T_s), P(0)", key: "heart_Pends", unit: "mmHg" },
      ],
    },
    sv_pp: {
      tex: String.raw`\frac{V_s/(P_s - P_d)}{C} \le 1.6`,
      symbols: [
        { tex: "V_s", key: "heart_Vs", unit: "ml" },
        { tex: "P_s - P_d", key: "heart_PP", unit: "mmHg" },
        { tex: "C", key: "heart_C", unit: "ml/mmHg" },
      ],
    },
  },
  predator: {
    means: {
      tex: String.raw`\bar{x} = \frac{1}{T}\int_0^T x\,\mathrm{d}t = \frac{\gamma}{\delta}, \qquad \bar{y} = \frac{1}{T}\int_0^T y\,\mathrm{d}t = \frac{\alpha}{\beta}`,
      symbols: [
        { tex: String.raw`\bar{x}, \bar{y}`, key: "predator_means" },
        { tex: "x, y", key: "predator_xy" },
        { tex: "T", key: "predator_T", unit: "a" },
        { tex: "t", key: "predator_t", unit: "a" },
        { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
        { tex: String.raw`\beta, \delta`, key: "predator_beta_delta", unit: "1/(10³·a)" },
      ],
    },
    small: {
      tex: String.raw`\lambda_{1,2} = \pm\,i\sqrt{\alpha\gamma}, \qquad T_0 = \frac{2\pi}{\sqrt{\lambda_1\lambda_2}} = \frac{2\pi}{\sqrt{\alpha\gamma}}`,
      symbols: [
        { tex: String.raw`\lambda_{1,2}`, key: "predator_lambda", unit: "1/a" },
        { tex: "T_0", key: "predator_T0", unit: "a" },
        { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
      ],
    },
    quarter: {
      tex: String.raw`\Delta\varphi = 90^\circ \ \Rightarrow\ \frac{t_L}{T} = \frac{90^\circ}{360^\circ} = \frac{1}{4}`,
      symbols: [
        { tex: String.raw`\Delta\varphi`, key: "predator_phase", unit: "°" },
        { tex: "t_L", key: "predator_tL", unit: "a" },
        { tex: "T", key: "predator_T", unit: "a" },
      ],
    },
    conserved: {
      tex: String.raw`V(x, y) = \delta x - \gamma \ln x + \beta y - \alpha \ln y = V(x_0, y_0)`,
      symbols: [
        { tex: "V", key: "predator_V" },
        { tex: "x, y", key: "predator_xy" },
        { tex: "x_0, y_0", key: "predator_x0y0" },
        { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
        { tex: String.raw`\beta, \delta`, key: "predator_beta_delta", unit: "1/(10³·a)" },
      ],
    },
    pelts: {
      tex: String.raw`E = \sum_{j=1}^{21} \bigl(x(t_j) - H_j\bigr)^2 + \bigl(y(t_j) - L_j\bigr)^2`,
      symbols: [
        { tex: "E", key: "predator_E" },
        { tex: String.raw`x(t_j), y(t_j)`, key: "predator_xy_tj" },
        { tex: "H_j, L_j", key: "predator_HL" },
        { tex: "t_j", key: "predator_tj", unit: "a" },
      ],
    },
    food: {
      tex: String.raw`N_2^* = \frac{\gamma_2\varepsilon_1 - \alpha_1\varepsilon_2}{\alpha_1\alpha_2 + \gamma_1\gamma_2} \ \overset{\alpha_2 = 0}{=}\ \frac{\delta\,\alpha - (\alpha/K)\,\gamma}{\beta\,\delta}`,
      symbols: [
        { tex: "N_2^*", key: "predator_N2" },
        { tex: String.raw`\varepsilon_1, \varepsilon_2`, key: "predator_eps", unit: "1/a" },
        { tex: String.raw`\gamma_1, \gamma_2`, key: "predator_gam12", unit: "1/(10³·a)" },
        { tex: String.raw`\alpha_1, \alpha_2`, key: "predator_alp12", unit: "1/(10³·a)" },
        { tex: "K", key: "predator_K" },
        { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
        { tex: String.raw`\beta, \delta`, key: "predator_beta_delta", unit: "1/(10³·a)" },
      ],
    },
  },
  catseye: {
    reversal: {
      tex: String.raw`[a, b, c] \to [-a, b, c] \to [-a, -b, c] \to [-a, -b, -c], \qquad \angle\big([-a, -b, -c],\, -\vec d\big) = 0^\circ`,
      symbols: [
        { tex: "a, b, c", key: "catseye_abc" },
        { tex: String.raw`\vec d`, key: "catseye_d" },
      ],
    },
    triangle: {
      tex: String.raw`\eta_0 = 1 - \tfrac{1}{3} = \tfrac{2}{3}`,
      symbols: [{ tex: String.raw`\eta_0`, key: "catseye_eta0" }],
    },
    spoiled: {
      tex: String.raw`\gamma = \tfrac{4}{3}\sqrt6\,n\,\delta = 3.27\,n\,\delta, \qquad n = 1.4905,\ \delta = 1'`,
      symbols: [
        { tex: String.raw`\gamma`, key: "catseye_gamma", unit: "′" },
        { tex: "n", key: "catseye_n" },
        { tex: String.raw`\delta`, key: "catseye_delta", unit: "′" },
      ],
    },
    tir_leak: {
      tex: String.raw`\theta_c = \arcsin\frac{1}{n}, \quad \theta_r = \arccos\frac{1}{\sqrt3} - \theta_c, \quad \sin\theta = n\,\sin\theta_r, \qquad n = 1.455`,
      symbols: [
        { tex: String.raw`\theta_c`, key: "catseye_theta_c", unit: "°" },
        { tex: String.raw`\theta_r`, key: "catseye_theta_r", unit: "°" },
        { tex: String.raw`\theta`, key: "catseye_theta", unit: "°" },
        { tex: "n", key: "catseye_n" },
      ],
    },
    half_power: {
      tex: String.raw`\sigma_{\text{eff}}(\theta) = \eta^2(\theta)\,\sigma_{cc}, \qquad \eta^2(13^\circ) = 0.5`,
      symbols: [
        { tex: String.raw`\sigma_{\text{eff}}, \sigma_{cc}`, key: "catseye_sigma" },
        { tex: String.raw`\eta`, key: "catseye_eta" },
        { tex: String.raw`\theta`, key: "catseye_theta", unit: "°" },
      ],
    },
    moon_trip: {
      tex: String.raw`t = \frac{2L}{c}, \qquad L = 385\,000.6\ \text{km}, \quad c = 299\,792\,458\ \text{m/s}`,
      symbols: [
        { tex: "t", key: "catseye_t", unit: "s" },
        { tex: "L", key: "catseye_L", unit: "m" },
        { tex: "c", key: "catseye_c", unit: "m/s" },
      ],
    },
  },
  secretary: {
    three: {
      tex: String.raw`P_n(r) = \frac{r-1}{n}\sum_{k=r}^{n}\frac{1}{k-1}, \qquad P_3(2) = \frac{1}{3}\left(1 + \frac{1}{2}\right) = \frac{1}{2}`,
      symbols: [
        { tex: "P_n(r)", key: "secretary_P" },
        { tex: "n", key: "secretary_n" },
        { tex: "r", key: "secretary_r" },
        { tex: "k", key: "secretary_k" },
      ],
    },
    kepler: {
      tex: String.raw`r_1 = \min\left\{ r \ge 1 : \sum_{k=r+1}^{n} \frac{1}{k-1} \le 1 \right\}, \qquad n = 11:\ r_1 = 5`,
      symbols: [
        { tex: "r_1", key: "secretary_r1" },
        { tex: "n", key: "secretary_n" },
        { tex: "k", key: "secretary_k" },
      ],
    },
    hundred: {
      tex: String.raw`\varphi_n(r) = \frac{r-1}{n}\sum_{j=r}^{n}\frac{1}{j-1}, \qquad \varphi_{100}(38) = 0.371043`,
      symbols: [
        { tex: String.raw`\varphi_n(r)`, key: "secretary_phi" },
        { tex: "n", key: "secretary_n" },
        { tex: "r", key: "secretary_r" },
        { tex: "j", key: "secretary_j" },
      ],
    },
    limit: {
      tex: String.raw`\varphi_n(r) \to x\int_x^1 \frac{\mathrm{d}t}{t} = -x\log x, \qquad x = \frac{1}{e} = 0.367879, \quad \varphi = \frac{1}{e}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "secretary_phi" },
        { tex: "x", key: "secretary_x" },
        { tex: "t", key: "secretary_t" },
      ],
    },
    two_best: {
      tex: String.raw`P_2 = \frac{r-1}{n}\left[\sum_{k=r}^{s-1}\frac{1}{k-1} + \frac{1}{n-1}\sum_{k=r}^{s-1}\frac{n-k}{k-1} + 2(s-2)\sum_{k=s}^{n}\frac{1}{(k-1)(k-2)}\right]`,
      symbols: [
        { tex: "P_2", key: "secretary_P2" },
        { tex: "r", key: "secretary_r" },
        { tex: "s", key: "secretary_s" },
        { tex: "n", key: "secretary_n" },
        { tex: "k", key: "secretary_k" },
      ],
    },
    rounds: {
      tex: String.raw`\hat P = \frac{W}{R}, \qquad \sigma = \sqrt{\frac{P\,(1-P)}{R}}, \qquad \left|\hat P - P\right| \le 3\sigma`,
      symbols: [
        { tex: String.raw`\hat P`, key: "secretary_hat" },
        { tex: "W", key: "secretary_W" },
        { tex: "R", key: "secretary_R" },
        { tex: String.raw`\sigma`, key: "secretary_sigma" },
        { tex: "P", key: "secretary_P" },
      ],
    },
  },
  benford: {
    nine: {
      tex: String.raw`P(9) = \frac{\ln 10 - \ln 9}{\ln 10} = \log_{10}\frac{10}{9} = 0.045757`,
      symbols: [{ tex: "P(d)", key: "benford_P" }],
    },
    second: {
      tex: String.raw`P_2(0) = \sum_{a=1}^{9} \frac{\ln(a + 0.1) - \ln a}{\ln 10} = \sum_{k=1}^{9} \log_{10}\left(1 + \frac{1}{10k}\right) = 0.119679`,
      symbols: [
        { tex: "P_2(b)", key: "benford_P2" },
        { tex: "a, k", key: "benford_a" },
      ],
    },
    powers: {
      tex: String.raw`\#\{\,n < 96 : D_1(2^n) = 1\,\} = 29`,
      symbols: [
        { tex: "D_1(x)", key: "benford_D1" },
        { tex: "n", key: "benford_n" },
      ],
    },
    houses: {
      tex: String.raw`f_{1999} = \frac{1 + 10 + 100 + 1000}{1999} = \frac{1111}{1999} = 0.55578 \approx \frac{5}{9}`,
      symbols: [{ tex: "f_N", key: "benford_fN" }],
    },
    two_breaks: {
      tex: String.raw`P(D_1 = 1) = \sum_{n=1}^{\infty} \left[F(2 \cdot 10^{-n}) - F(10^{-n})\right] = 0.241348, \qquad F(z) = z - z \ln z`,
      symbols: [
        { tex: "F(z)", key: "benford_F" },
        { tex: "z", key: "benford_z", unit: "m" },
      ],
    },
    limit: {
      tex: String.raw`P(\chi^2_8 \ge 15.51) = 0.05`,
      symbols: [{ tex: String.raw`\chi^2_8`, key: "benford_chi8" }],
    },
  },
  spar: {
    birefringence: {
      tex: String.raw`n^2 - 1 = C_1 + \frac{C_2\,\lambda^2}{\lambda^2 - C_3} + \frac{C_4\,\lambda^2}{\lambda^2 - C_5}, \qquad \Delta n = n_e - n_o`,
      symbols: [
        { tex: "n", key: "spar_n" },
        { tex: String.raw`\lambda`, key: "spar_lambda", unit: "µm" },
        { tex: String.raw`C_1 \ldots C_5`, key: "spar_C" },
        { tex: String.raw`\Delta n`, key: "spar_dn" },
      ],
    },
    axis: {
      tex: String.raw`\theta = 90^\circ - 45^\circ 20' = 44^\circ 40', \qquad \cos^2\theta = \frac{1 + 2\cos\delta}{3}, \quad \delta = 74^\circ 55'`,
      symbols: [
        { tex: String.raw`\theta`, key: "spar_theta", unit: "°" },
        { tex: String.raw`\delta`, key: "spar_delta", unit: "°" },
      ],
    },
    displacer: {
      tex: String.raw`\tan\theta = \frac{n_e^2 - n_o^2}{n_e^2 + n_o^2}, \qquad d = t\,\tan\theta`,
      symbols: [
        { tex: String.raw`\theta`, key: "spar_dev", unit: "°" },
        { tex: "n_o", key: "spar_no" },
        { tex: "n_e", key: "spar_ne" },
        { tex: "d", key: "spar_d", unit: "mm" },
        { tex: "t", key: "spar_t", unit: "mm" },
      ],
    },
    huygens: {
      tex: String.raw`\rho_H \approx 6^\circ 40' = 6.667^\circ`,
      symbols: [{ tex: String.raw`\rho_H`, key: "spar_rhoH", unit: "°" }],
    },
    separation: {
      tex: String.raw`(x, z) = \big(a\cos\tau\,\sin\theta + b\sin\tau\,\cos\theta,\ a\cos\tau\,\cos\theta - b\sin\tau\,\sin\theta\big), \quad a = \frac{1}{n_o},\ b = \frac{1}{n_e}, \quad \frac{\mathrm{d}z}{\mathrm{d}\tau} = 0, \quad d = t\,\frac{x}{z}`,
      symbols: [
        { tex: "x, z", key: "spar_xz" },
        { tex: "a, b", key: "spar_ab" },
        { tex: String.raw`\tau`, key: "spar_tp", unit: "rad" },
        { tex: String.raw`\theta`, key: "spar_theta", unit: "°" },
        { tex: "n_o", key: "spar_no" },
        { tex: "n_e", key: "spar_ne" },
        { tex: "d", key: "spar_d", unit: "mm" },
        { tex: "t", key: "spar_t", unit: "mm" },
      ],
    },
    pair: {
      tex: String.raw`I = \tfrac{1}{2}\cos^2(\varphi_2 - \varphi_1), \quad \tfrac{1}{2}\sin^2(\varphi_2 - \varphi_1); \qquad \varphi_2 - \varphi_1 = 45^\circ \ \Rightarrow\ I = \tfrac{1}{4}`,
      symbols: [
        { tex: "I", key: "spar_I" },
        { tex: String.raw`\varphi_1, \varphi_2`, key: "spar_phi12", unit: "°" },
      ],
    },
  },
  curie: {
    exponent: {
      tex: String.raw`M \propto (T_c - T)^{\beta}, \qquad \beta = \frac{\ln(m_1/m_2)}{\ln(\varepsilon_1/\varepsilon_2)}, \quad \varepsilon = 1 - \frac{T}{T_c}`,
      symbols: [
        { tex: "M", key: "curie_M", unit: "A/m" },
        { tex: String.raw`T, T_c`, key: "curie_T", unit: "K" },
        { tex: String.raw`\beta`, key: "curie_beta" },
        { tex: String.raw`m_1, m_2`, key: "curie_m" },
        { tex: String.raw`\varepsilon_1, \varepsilon_2`, key: "curie_eps" },
      ],
    },
    paramagnet: {
      tex: String.raw`\chi = \frac{\mu_0\,n\,\mu_{\text{eff}}^2\,\mu_B^2}{3k_B\,(T - T_c)}, \qquad \mu_{\text{eff}} = \mu\sqrt{\frac{J+1}{J}}`,
      symbols: [
        { tex: String.raw`\chi`, key: "curie_chi" },
        { tex: "n", key: "curie_n", unit: "1/m³" },
        { tex: String.raw`\mu_{\text{eff}}, \mu`, key: "curie_mu", unit: "μ_B" },
        { tex: String.raw`\mu_0, \mu_B, k_B`, key: "curie_constants" },
        { tex: String.raw`T, T_c`, key: "curie_T", unit: "K" },
        { tex: "J", key: "curie_J" },
      ],
    },
    work: {
      tex: String.raw`W = \oint M\,\mathrm{d}B = \int_0^{B_0} \bigl(M(T_a, B) - M(T_h, B)\bigr)\,\mathrm{d}B \ \Big/\ \rho`,
      symbols: [
        { tex: "W", key: "curie_W", unit: "J/kg" },
        { tex: "M", key: "curie_M", unit: "A/m" },
        { tex: String.raw`B, B_0`, key: "curie_B", unit: "T" },
        { tex: String.raw`T_a, T_h`, key: "curie_Tah", unit: "°C" },
        { tex: String.raw`\rho`, key: "curie_rho", unit: "kg/m³" },
      ],
    },
    carnot: {
      tex: String.raw`\eta_C = 1 - \frac{T_a}{T_h}`,
      symbols: [
        { tex: String.raw`\eta_C`, key: "curie_etaC" },
        { tex: String.raw`T_a, T_h`, key: "curie_Tah_k", unit: "K" },
      ],
    },
    torque: {
      tex: String.raw`\tau = A\,R \int M\,\frac{\mathrm{d}B}{\mathrm{d}s}\,\mathrm{d}s = A\,R \int_{B(L)}^{B_0} \bigl(M(T_a, B) - M(T_h, B)\bigr)\,\mathrm{d}B`,
      symbols: [
        { tex: String.raw`\tau`, key: "curie_tau", unit: "N·m" },
        { tex: "A", key: "curie_A", unit: "m²" },
        { tex: "R", key: "curie_R", unit: "m" },
        { tex: "M", key: "curie_M", unit: "A/m" },
        { tex: String.raw`B, B_0`, key: "curie_B", unit: "T" },
        { tex: "s", key: "curie_s", unit: "m" },
        { tex: "L", key: "curie_L", unit: "m" },
        { tex: String.raw`T_a, T_h`, key: "curie_Tah", unit: "°C" },
      ],
    },
    cooling: {
      tex: String.raw`\frac{\mathrm{d}T}{\mathrm{d}t} = \frac{T_h - T}{\tau_h}\ \text{(water)}, \qquad \frac{\mathrm{d}T}{\mathrm{d}t} = \frac{T_a - T}{\tau_a}\ \text{(air)}, \qquad \tau = \frac{\rho\,c\,V}{h\,S}`,
      symbols: [
        { tex: "T", key: "curie_Trim", unit: "°C" },
        { tex: String.raw`T_a, T_h`, key: "curie_Tah", unit: "°C" },
        { tex: String.raw`\tau_h, \tau_a`, key: "curie_tauh", unit: "s" },
        { tex: String.raw`\rho\,c`, key: "curie_rhoc", unit: "J/(m³·K)" },
        { tex: "V/S", key: "curie_VS", unit: "m" },
        { tex: "h", key: "curie_h", unit: "W/(m²·K)" },
      ],
    },
  },
  bungee: {
    mit: {
      tex: String.raw`\tfrac12\,\frac{kL}{L}\,x^2 = m\,g\,(L + x) \ \Rightarrow\ x = \frac{m\,g + \sqrt{(m\,g)^2 + 2\,kL\,m\,g}}{kL/L}`,
      symbols: [
        { tex: "x", key: "bungee_x", unit: "m" },
        { tex: "kL", key: "bungee_kL", unit: "N" },
        { tex: "L", key: "bungee_L", unit: "m" },
        { tex: "m", key: "bungee_m", unit: "kg" },
        G,
      ],
    },
    same: {
      tex: String.raw`\frac{kL}{m\,g}: \quad \frac{3 \cdot 800\ \mathrm{N}}{150\ \mathrm{lb} \cdot g} = \frac{4 \cdot 800\ \mathrm{N}}{200\ \mathrm{lb} \cdot g}`,
      symbols: [{ tex: "kL", key: "bungee_kL", unit: "N" }, { tex: "m", key: "bungee_m", unit: "kg" }, G],
    },
    pull: {
      tex: String.raw`T = \frac{kL}{L}\,x`,
      symbols: [
        { tex: "T", key: "bungee_T", unit: "N" },
        { tex: "kL", key: "bungee_kL", unit: "N" },
        { tex: "L", key: "bungee_L", unit: "m" },
        { tex: "x", key: "bungee_x", unit: "m" },
      ],
    },
    heavy: {
      tex: String.raw`a(L) = g\,\Bigl(1 + \frac{\mu\,(4 + \mu)}{8}\Bigr), \qquad \mu = \frac{n\,L\,\lambda}{M}`,
      symbols: [
        { tex: "a(L)", key: "bungee_aL", unit: "m/s²" },
        G,
        { tex: String.raw`\mu`, key: "bungee_mu" },
        { tex: "n", key: "bungee_n" },
        { tex: "L", key: "bungee_L", unit: "m" },
        { tex: String.raw`\lambda`, key: "bungee_lambda", unit: "kg/m" },
        { tex: "M", key: "bungee_M", unit: "kg" },
      ],
    },
    earlier: {
      tex: String.raw`t_L = \int_0^L \frac{\mathrm{d}y}{v(y)}, \qquad v^2 = g\,y\,\frac{4L + \mu\,(2L - y)}{2L + \mu\,(L - y)}`,
      symbols: [
        { tex: "t_L", key: "bungee_tL", unit: "s" },
        { tex: "y", key: "bungee_y", unit: "m" },
        { tex: "v", key: "bungee_v", unit: "m/s" },
        G,
        { tex: String.raw`\mu`, key: "bungee_mu" },
        { tex: "L", key: "bungee_L", unit: "m" },
      ],
    },
  },
  scale: {
    three_times: {
      tex: String.raw`W = \mu\,g\,x + \mu\,v^2, \quad x = \tfrac12\,g\,t^2,\ v = g\,t \ \Rightarrow\ W = \tfrac32\,\mu\,g^2\,t^2 = 3\,w(t)`,
      symbols: [
        { tex: "W", key: "scale_W", unit: "N" },
        { tex: String.raw`\mu`, key: "scale_mu", unit: "kg/m" },
        G,
        { tex: "x", key: "scale_x", unit: "m" },
        { tex: "v", key: "scale_v", unit: "m/s" },
        { tex: "t", key: "scale_t", unit: "s" },
        { tex: "w", key: "scale_w", unit: "N" },
      ],
    },
    last_link: {
      tex: String.raw`T = \sqrt{2L/g}: \quad W(T) = 3\,M\,g, \ \text{then}\ M\,g`,
      symbols: [
        { tex: "T", key: "scale_T", unit: "s" },
        { tex: "L", key: "scale_L", unit: "m" },
        G,
        { tex: "W", key: "scale_W", unit: "N" },
        { tex: "M", key: "scale_M", unit: "kg" },
      ],
    },
    ball_time: {
      tex: String.raw`\frac{t_f}{T} = \frac12\sqrt{\frac{\pi}{1 + 2\alpha}}\;\frac{\Gamma\!\left(\frac{1+\alpha}{1+2\alpha}\right)}{\Gamma\!\left(\frac{3+4\alpha}{2+4\alpha}\right)}, \qquad \alpha = 1 - \gamma = 0.17`,
      symbols: [
        { tex: "t_f", key: "scale_tf", unit: "s" },
        { tex: "T", key: "scale_T", unit: "s" },
        { tex: String.raw`\alpha`, key: "scale_alpha" },
        { tex: String.raw`\gamma`, key: "scale_gamma" },
        { tex: String.raw`\Gamma(\cdot)`, key: "scale_gammafn" },
      ],
    },
    measured_early: {
      tex: String.raw`\Delta t = T - t_f \approx 38\ \mathrm{ms}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "scale_dt", unit: "s" },
        { tex: "T", key: "scale_T", unit: "s" },
        { tex: "t_f", key: "scale_tf", unit: "s" },
      ],
    },
    momentum: {
      tex: String.raw`W - M\,g = \frac{\mathrm{d}}{\mathrm{d}t}\bigl(\mu\,y\,\dot y\bigr) = \mu\,\bigl(\dot y^2 + y\,\ddot y\bigr), \qquad \ddot y = -g - (1 - \gamma)\,\frac{\dot y^2}{y + \ell}`,
      symbols: [
        { tex: "W", key: "scale_W", unit: "N" },
        { tex: "M", key: "scale_M", unit: "kg" },
        G,
        { tex: String.raw`\mu`, key: "scale_mu", unit: "kg/m" },
        { tex: "y", key: "scale_y", unit: "m" },
        { tex: String.raw`\dot y, \ddot y`, key: "scale_ydot", unit: "m/s, m/s²" },
        { tex: String.raw`\gamma`, key: "scale_gamma" },
        { tex: String.raw`\ell`, key: "scale_ell", unit: "m" },
      ],
    },
  },
  cat: {
    alpha: {
      tex: String.raw`\alpha = \frac{I_z}{I_x} = \frac{\tfrac12\,m\,r^2}{\tfrac1{12}\,m\,(3r^2 + h^2)}, \qquad r = 1,\ h = 4`,
      symbols: [
        { tex: String.raw`\alpha`, key: "cat_alpha" },
        { tex: "I_z", key: "cat_Iz", unit: "kg·m²" },
        { tex: "I_x", key: "cat_Ix", unit: "kg·m²" },
        { tex: "m", key: "cat_m", unit: "kg" },
        { tex: "r", key: "cat_r", unit: "m" },
        { tex: "h", key: "cat_h", unit: "m" },
      ],
    },
    flip: {
      tex: String.raw`\delta = 180^\circ - \psi_0, \qquad \psi_0 = 2\,\sin^{-1}\frac{\alpha - \sqrt{1 - \alpha + \alpha^2}}{\alpha - 1}`,
      symbols: [
        { tex: String.raw`\delta`, key: "cat_delta", unit: "°" },
        { tex: String.raw`\psi_0`, key: "cat_psi0", unit: "°" },
        { tex: String.raw`\alpha`, key: "cat_alpha" },
      ],
    },
    round: {
      tex: String.raw`\chi = 2\pi\,\frac{\alpha\,s}{c^2 + \alpha\,s^2}, \qquad s = \sin\frac{\psi}{2},\ c = \cos\frac{\psi}{2},\ \psi = 180^\circ - \delta`,
      symbols: [
        { tex: String.raw`\chi`, key: "cat_chi", unit: "°" },
        { tex: String.raw`\alpha`, key: "cat_alpha" },
        { tex: String.raw`\psi`, key: "cat_psi", unit: "°" },
        { tex: String.raw`\delta`, key: "cat_delta", unit: "°" },
      ],
    },
    spheres: {
      tex: String.raw`\alpha = 1: \qquad \Delta = 360^\circ - 2\pi\,\sin\frac{\psi}{2} = 360^\circ\,\Bigl(1 - \cos\frac{\delta}{2}\Bigr)`,
      symbols: [
        { tex: String.raw`\Delta`, key: "cat_turn", unit: "°" },
        { tex: String.raw`\psi`, key: "cat_psi", unit: "°" },
        { tex: String.raw`\delta`, key: "cat_delta", unit: "°" },
      ],
    },
    zero: {
      tex: String.raw`\vec L = \sum_{i = f,\,b} \Bigl(R_i\,I_i\,R_i^{\mathsf T}\,\vec\omega_i + m_i\,\vec r_i \times \vec v_i\Bigr) = 0`,
      symbols: [
        { tex: String.raw`\vec L`, key: "cat_L", unit: "kg·m²/s" },
        { tex: "R_i", key: "cat_R" },
        { tex: "I_i", key: "cat_I", unit: "kg·m²" },
        { tex: String.raw`\vec\omega_i`, key: "cat_omega", unit: "rad/s" },
        { tex: "m_i", key: "cat_mi", unit: "kg" },
        { tex: String.raw`\vec r_i`, key: "cat_ri", unit: "m" },
        { tex: String.raw`\vec v_i`, key: "cat_vi", unit: "m/s" },
      ],
    },
    drop: {
      tex: String.raw`t = \sqrt{\frac{2d}{g}}, \qquad d = 20\ \text{in} = 0.508\ \text{m}`,
      symbols: [{ tex: "t", key: "cat_t", unit: "s" }, { tex: "d", key: "cat_d", unit: "m" }, G],
    },
  },
  clutch: {
    point: {
      tex: String.raw`T = 4K\!\left(\sin^2\frac{A}{2}\right)\sqrt{\frac{d}{g}}, \qquad d = 0.5\ \text{m},\ A = 20^\circ`,
      symbols: [
        { tex: "T", key: "clutch_T", unit: "s" },
        K_INTEGRAL,
        { tex: "A", key: "clutch_A", unit: "°" },
        { tex: "d", key: "clutch_d", unit: "m" },
        G,
      ],
    },
    heavy: {
      tex: String.raw`\ell_{eq} = \ell\,\frac{1 + m_{rod}/(3\,m_{bob})}{1 + m_{rod}/(2\,m_{bob})}, \qquad T = 4K\!\left(\sin^2\frac{A}{2}\right)\sqrt{\frac{\ell_{eq}}{g}}`,
      symbols: [
        { tex: String.raw`\ell_{eq}`, key: "clutch_leq", unit: "m" },
        { tex: String.raw`\ell`, key: "clutch_l", unit: "m" },
        { tex: String.raw`m_{rod}, m_{bob}`, key: "clutch_masses", unit: "kg" },
        { tex: "T", key: "clutch_T", unit: "s" },
        K_INTEGRAL,
        { tex: "A", key: "clutch_A", unit: "°" },
        G,
      ],
    },
    clamped: {
      tex: String.raw`I_P = \tfrac{1}{12}\,m\ell^2 + m\left(\tfrac{\ell}{2}\right)^2 + \tfrac{1}{2}\,M R^2 + M d^2, \qquad T = 4K\!\left(\sin^2\frac{A}{2}\right)\sqrt{\frac{I_P}{(m\ell/2 + M d)\,g}}`,
      symbols: [
        { tex: "I_P", key: "clutch_IP", unit: "kg·m²" },
        { tex: String.raw`m, \ell`, key: "clutch_rod", unit: "kg, m" },
        { tex: "M, R", key: "clutch_disc", unit: "kg, m" },
        { tex: "d", key: "clutch_d", unit: "m" },
        { tex: "T", key: "clutch_T", unit: "s" },
        K_INTEGRAL,
        { tex: "A", key: "clutch_A", unit: "°" },
        G,
      ],
    },
    wheel: {
      tex: String.raw`\frac{T_k}{T_f} = \sqrt{\frac{m L^2 + m r^2}{m L^2}}, \qquad L = 0.5\ \text{m},\ r = 0.35\ \text{m}`,
      symbols: [
        { tex: "T_k, T_f", key: "clutch_Tkf", unit: "s" },
        { tex: "m", key: "clutch_mwheel", unit: "kg" },
        { tex: "L", key: "clutch_L", unit: "m" },
        { tex: "r", key: "clutch_r", unit: "m" },
      ],
    },
    bottom: {
      tex: String.raw`I_f\,\dot\theta = I_k\,\dot\theta', \qquad 1 - \cos A' = \frac{I_f}{I_k}\,(1 - \cos A), \qquad A = 20^\circ`,
      symbols: [
        { tex: "I_f, I_k", key: "clutch_Ifk", unit: "kg·m²" },
        { tex: String.raw`\dot\theta, \dot\theta'`, key: "clutch_w12", unit: "rad/s" },
        { tex: "A, A'", key: "clutch_A12", unit: "°" },
      ],
    },
    bar: {
      tex: String.raw`T = \frac{t_1 + t_2 + t_3}{30}, \qquad I = \tfrac{1}{3}\,m_b L^2 + m_d L_y^2 + \tfrac{1}{2}\,m_d R^2`,
      symbols: [
        { tex: "T", key: "clutch_T", unit: "s" },
        { tex: "t_1, t_2, t_3", key: "clutch_t", unit: "s" },
        { tex: "I", key: "clutch_I", unit: "kg·m²" },
        { tex: "m_b, m_d", key: "clutch_mbd", unit: "kg" },
        { tex: "L, L_y, R", key: "clutch_lengths", unit: "m" },
      ],
    },
  },
  homopolar: {
    axis: {
      tex: String.raw`B_0 = \frac{\mu_0 M\,l}{2\sqrt{(l/2)^2 + r^2}}, \qquad \mu_0 M = B_r`,
      symbols: [
        { tex: "B_0", key: "homopolar_B0", unit: "T" },
        { tex: String.raw`\mu_0 M = B_r`, key: "homopolar_Br", unit: "T" },
        { tex: "l, r", key: "homopolar_lr", unit: "m" },
      ],
    },
    current: {
      tex: String.raw`I = \frac{V}{r_i + R_m + R_w}, \qquad R_w = \frac{\rho_e\,\ell}{2A}`,
      symbols: [
        { tex: "I", key: "homopolar_I", unit: "A" },
        { tex: "V", key: "homopolar_V", unit: "V" },
        { tex: "r_i, R_m, R_w", key: "homopolar_R", unit: "Ω" },
        { tex: String.raw`\rho_e`, key: "homopolar_rhoe", unit: "Ω·m" },
        { tex: String.raw`\ell`, key: "homopolar_ell", unit: "m" },
        { tex: "A", key: "homopolar_A", unit: "m²" },
      ],
    },
    long_magnet: {
      tex: String.raw`T = \frac{i\,B\,r^2}{2}, \qquad B = B_r`,
      symbols: [
        { tex: "T", key: "homopolar_T", unit: "N·m" },
        { tex: "i", key: "homopolar_I", unit: "A" },
        { tex: "B, B_r", key: "homopolar_B", unit: "T" },
        { tex: "r", key: "homopolar_r", unit: "m" },
      ],
    },
    flux: {
      tex: String.raw`\Phi = \int_0^{r} B_z(\rho, 0)\,2\pi\rho\,\mathrm{d}\rho`,
      symbols: [
        { tex: String.raw`\Phi`, key: "homopolar_Phi", unit: "Wb" },
        { tex: "B_z", key: "homopolar_Bz", unit: "T" },
        { tex: String.raw`\rho`, key: "homopolar_rho", unit: "m" },
        { tex: "r", key: "homopolar_r", unit: "m" },
      ],
    },
    air: {
      tex: String.raw`\tau = 2\Bigl(\int_0^{a} f\,r\,\mathrm{d}r + f(a)\,h\,a + \int_{r_c}^{a} f\,r\,\mathrm{d}r\Bigr), \qquad f = \tfrac12\rho_L\,(\omega r)^2\,C_d\,d`,
      symbols: [
        { tex: String.raw`\tau`, key: "homopolar_tau", unit: "N·m" },
        { tex: "f", key: "homopolar_f", unit: "N/m" },
        { tex: "r, a, r_c", key: "homopolar_radii", unit: "m" },
        { tex: "h", key: "homopolar_h", unit: "m" },
        { tex: String.raw`\rho_L`, key: "homopolar_rhoL", unit: "kg/m³" },
        { tex: String.raw`\omega`, key: "homopolar_omega", unit: "rad/s" },
        { tex: "C_d", key: "homopolar_Cd" },
        { tex: "d", key: "homopolar_d", unit: "m" },
      ],
    },
    spin_up: {
      tex: String.raw`J\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = k\,\frac{V - k\,\omega}{R} - \tau_f - c\,\omega^2, \qquad k = \frac{\Phi}{2\pi}`,
      symbols: [
        { tex: "J", key: "homopolar_J", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "homopolar_omega", unit: "rad/s" },
        { tex: "t", key: "homopolar_t", unit: "s" },
        { tex: "k", key: "homopolar_k", unit: "V·s" },
        { tex: "V", key: "homopolar_V", unit: "V" },
        { tex: "R", key: "homopolar_Rsum", unit: "Ω" },
        { tex: String.raw`\tau_f`, key: "homopolar_tauf", unit: "N·m" },
        { tex: "c", key: "homopolar_c", unit: "N·m·s²" },
      ],
    },
  },
  escapement: {
    power: {
      tex: String.raw`P = \frac{m\,g\,h}{t}, \qquad m = 12\ \text{lb}, \quad h = 5\ \text{ft}, \quad t = 8\ \text{d}`,
      symbols: [
        { tex: "P", key: "escapement_P", unit: "W" },
        { tex: "m", key: "escapement_m", unit: "kg" },
        { tex: "h", key: "escapement_h", unit: "m" },
        { tex: "t", key: "escapement_t", unit: "s" },
        G,
      ],
    },
    decay: {
      tex: String.raw`Q = \pi\,N_{1/e}`,
      symbols: [
        { tex: "Q", key: "escapement_Q" },
        { tex: String.raw`N_{1/e}`, key: "escapement_N" },
      ],
    },
    circular: {
      tex: String.raw`D = 86\,400\left(\frac{T_0}{T} - 1\right), \qquad T = T_0\left(1 + \frac{\lambda^2}{16} + \frac{11\,\lambda^4}{3072}\right)`,
      symbols: [
        { tex: "D", key: "escapement_D", unit: "s/d" },
        { tex: "T, T_0", key: "escapement_T", unit: "s" },
        { tex: String.raw`\lambda`, key: "escapement_lambda", unit: "rad" },
      ],
    },
    airy: {
      tex: String.raw`D = 86\,400\left(\frac{1}{1 + \lambda^2/16 + 11\lambda^4/3072} - 1\right), \qquad \lambda = \sqrt{\frac{e}{2\pi\varepsilon}}`,
      symbols: [
        { tex: "D", key: "escapement_D", unit: "s/d" },
        { tex: String.raw`\lambda`, key: "escapement_lambda", unit: "rad" },
        { tex: "e", key: "escapement_e" },
        { tex: String.raw`\varepsilon`, key: "escapement_eps" },
      ],
    },
    before: {
      tex: String.raw`\dot\psi - 1 = -\frac{e}{32\pi\varepsilon} - \varepsilon\tan\psi_1, \qquad \sin\psi_1 = \frac{\phi_1}{\lambda}, \quad \lambda = \sqrt{\frac{e}{2\pi\varepsilon}}`,
      symbols: [
        { tex: String.raw`\dot\psi`, key: "escapement_rate" },
        { tex: "e", key: "escapement_e" },
        { tex: String.raw`\varepsilon`, key: "escapement_eps" },
        { tex: String.raw`\psi_1`, key: "escapement_psi1", unit: "rad" },
        { tex: String.raw`\phi_1`, key: "escapement_phi1", unit: "rad" },
        { tex: String.raw`\lambda`, key: "escapement_lambda", unit: "rad" },
      ],
    },
    anchor: {
      tex: String.raw`\dot\psi - 1 = -\frac{\mu\,\phi_0}{8\pi\varepsilon} + \varepsilon\left(\frac{2\mu}{\pi\varepsilon\,\phi_0} - 1\right)^{1/2}`,
      symbols: [
        { tex: String.raw`\dot\psi`, key: "escapement_rate" },
        { tex: String.raw`\mu`, key: "escapement_mu" },
        { tex: String.raw`\phi_0`, key: "escapement_phi0", unit: "rad" },
        { tex: String.raw`\varepsilon`, key: "escapement_eps" },
      ],
    },
  },
  stone: {
    weight: {
      tex: String.raw`M\,g = \pi\,r_i^2\,p_r + \int_{r_i}^{R} p_r\,\frac{\ln(R/r)}{\ln(R/r_i)}\,2\pi r\,\mathrm{d}r = \frac{\pi\,p_r\,(R^2 - r_i^2)}{2\,\ln(R/r_i)}`,
      symbols: [
        { tex: "M", key: "stone_M", unit: "kg" },
        G,
        { tex: "p_r", key: "stone_pr", unit: "Pa" },
        { tex: "r", key: "stone_r", unit: "m" },
        { tex: "r_i", key: "stone_ri", unit: "m" },
        { tex: "R", key: "stone_R", unit: "m" },
      ],
    },
    lift: {
      tex: String.raw`p_{\text{lift}}\,\pi\,r_i^2 = M\,g \ \Rightarrow\ p_{\text{lift}} = \frac{M\,g}{\pi\,r_i^2}`,
      symbols: [
        { tex: String.raw`p_{\text{lift}}`, key: "stone_plift", unit: "Pa" },
        { tex: "M", key: "stone_M", unit: "kg" },
        G,
        { tex: "r_i", key: "stone_ri", unit: "m" },
      ],
    },
    film: {
      tex: String.raw`Q = \frac{\pi\,h^3\,p_r}{6\,\eta\,\ln(R/r_i)}, \quad p_r = \frac{2\,M\,g\,\ln(R/r_i)}{\pi\,(R^2 - r_i^2)} \ \Rightarrow\ h = \left(\frac{6\,\eta\,Q\,\ln(R/r_i)}{\pi\,p_r}\right)^{1/3}`,
      symbols: [
        { tex: "h", key: "stone_h", unit: "m" },
        { tex: "Q", key: "stone_Q", unit: "m³/s" },
        { tex: String.raw`\eta`, key: "stone_eta", unit: "Pa·s" },
        { tex: "p_r", key: "stone_pr", unit: "Pa" },
        { tex: "r_i, R", key: "stone_riR", unit: "m" },
      ],
    },
    pocket: {
      tex: String.raw`\ln\frac{R}{r_i} = \frac{1}{4}\left(\frac{R^2}{r_i^2} - 1\right) \ \Rightarrow\ \frac{r_i}{R} = 0.53`,
      symbols: [{ tex: "r_i, R", key: "stone_riR", unit: "m" }],
    },
    spin_down: {
      tex: String.raw`I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = F\,R - \frac{\pi\,\eta\,(R^4 - r_i^4)}{2\,h}\,\omega, \qquad I = \tfrac{1}{2}\,M\,R^2`,
      symbols: [
        { tex: "I", key: "stone_I", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "stone_omega", unit: "rad/s" },
        { tex: "t", key: "stone_t", unit: "s" },
        { tex: "F", key: "stone_F", unit: "N" },
        { tex: "h", key: "stone_h", unit: "m" },
        { tex: String.raw`\eta`, key: "stone_eta", unit: "Pa·s" },
        { tex: "r_i, R", key: "stone_riR", unit: "m" },
        { tex: "M", key: "stone_M", unit: "kg" },
      ],
    },
    dry: {
      tex: String.raw`F_f = \frac{M_f}{R}, \qquad M_f = \tfrac{2}{3}\,f\,M\,g\,\frac{R^3 - r_i^3}{R^2 - r_i^2}, \quad f = 0.6`,
      symbols: [
        { tex: "F_f", key: "stone_Ff", unit: "N" },
        { tex: "M_f", key: "stone_Mf", unit: "N·m" },
        { tex: "f", key: "stone_f" },
        { tex: "M", key: "stone_M", unit: "kg" },
        G,
        { tex: "r_i, R", key: "stone_riR", unit: "m" },
      ],
    },
  },
  ram: {
    hammer: {
      tex: String.raw`c = \frac{1}{\sqrt{\rho/K + D\,\rho/(e\,E)}}, \qquad \Delta h = \frac{c\,V_c}{g}`,
      symbols: [
        { tex: "c", key: "ram_c", unit: "m/s" },
        { tex: String.raw`\rho`, key: "ram_rho", unit: "kg/m³" },
        { tex: "K", key: "ram_K", unit: "Pa" },
        { tex: "D", key: "ram_D", unit: "m" },
        { tex: "e", key: "ram_e", unit: "m" },
        { tex: "E", key: "ram_E", unit: "Pa" },
        { tex: String.raw`\Delta h`, key: "ram_dh", unit: "m" },
        { tex: "V_c", key: "ram_Vc", unit: "m/s" },
        G,
      ],
    },
    waves: {
      tex: String.raw`H_P = \tfrac{1}{2}\left(H_A + H_B + \tfrac{c}{g}(V_A - V_B)\right), \quad V_P = \tfrac{1}{2}\left(V_A + V_B + \tfrac{g}{c}(H_A - H_B)\right); \qquad H(0) = H_s, \ H(L) = H_d; \qquad q = A \sum V(L)\,\Delta t`,
      symbols: [
        { tex: "H_P, H_A, H_B", key: "ram_H", unit: "m" },
        { tex: "V_P, V_A, V_B", key: "ram_V", unit: "m/s" },
        { tex: "c", key: "ram_c", unit: "m/s" },
        G,
        { tex: "H_s, H_d", key: "ram_Hsd", unit: "m" },
        { tex: "L", key: "ram_L", unit: "m" },
        { tex: "q", key: "ram_q", unit: "m³" },
        { tex: "A", key: "ram_A", unit: "m²" },
        { tex: String.raw`\Delta t`, key: "ram_dt", unit: "s" },
      ],
    },
    rise: {
      tex: String.raw`L\,\frac{\mathrm{d}V}{\mathrm{d}t} = g\,H_s - \frac{f\,L}{2\,D}\,V\,|V|, \qquad V(0) = -|u|, \quad V(T_a) = V_c, \qquad u = V_c - 2k\,\frac{g\,(H_d - H_s)}{c}`,
      symbols: [
        { tex: "L", key: "ram_L", unit: "m" },
        { tex: "V", key: "ram_V", unit: "m/s" },
        { tex: "t, T_a", key: "ram_t", unit: "s" },
        G,
        { tex: "H_s, H_d", key: "ram_Hsd", unit: "m" },
        { tex: "f", key: "ram_f" },
        { tex: "D", key: "ram_D", unit: "m" },
        { tex: "u", key: "ram_u", unit: "m/s" },
        { tex: "V_c", key: "ram_Vc", unit: "m/s" },
        { tex: "k", key: "ram_k" },
        { tex: "c", key: "ram_c", unit: "m/s" },
      ],
    },
    period: {
      tex: String.raw`T = T_a + T_r, \qquad T_r = k\,\frac{2L}{c}`,
      symbols: [
        { tex: "T", key: "ram_T", unit: "s" },
        { tex: "T_a, T_r", key: "ram_Tar", unit: "s" },
        { tex: "k", key: "ram_k" },
        { tex: "L", key: "ram_L", unit: "m" },
        { tex: "c", key: "ram_c", unit: "m/s" },
      ],
    },
    montgolfier: {
      tex: String.raw`t = \frac{L\,V_c}{g\,h}, \qquad \ell = \tfrac{1}{2}\,V_c\,t = \frac{L\,V_c^2}{2\,g\,h}; \qquad 1\ \text{pied} = \tfrac{4500}{13\,853}\ \text{m} = 144\ \text{lignes}`,
      symbols: [
        { tex: "t", key: "ram_topen", unit: "s" },
        { tex: "L", key: "ram_L", unit: "m" },
        { tex: "V_c", key: "ram_Vc", unit: "m/s" },
        G,
        { tex: "h", key: "ram_h", unit: "m" },
        { tex: String.raw`\ell`, key: "ram_ell", unit: "m" },
      ],
    },
    wikipedia: {
      tex: String.raw`\frac{q}{q + Q} = \eta\,\frac{H_s}{H_d} = 0.70 \cdot \frac{2\ \text{m}}{10\ \text{m}} = 0.14`,
      symbols: [
        { tex: "q", key: "ram_q", unit: "m³" },
        { tex: "Q", key: "ram_Q", unit: "m³" },
        { tex: String.raw`\eta`, key: "ram_eta" },
        { tex: "H_s, H_d", key: "ram_Hsd", unit: "m" },
      ],
    },
  },
  tensegrity: {
    burkhardt: {
      tex: String.raw`t^2 = s^2 + 2r^2\cos\tfrac{5\pi}{6} - 2r^2\cos\!\left(-\tfrac{\pi}{6}\right), \qquad r = \frac{u}{2\sin(\pi/3)}, \quad s = 7\ \text{in}, \ u = 3\ \text{in}`,
      symbols: [
        { tex: "t", key: "tensegrity_t", unit: "in" },
        { tex: "s", key: "tensegrity_s", unit: "in" },
        { tex: "r", key: "tensegrity_r", unit: "in" },
        { tex: "u", key: "tensegrity_u", unit: "in" },
      ],
    },
    twist: {
      tex: String.raw`\theta = \pi\left(\tfrac{1}{2} - \tfrac{j}{v}\right) + \tfrac{2\pi j}{v} = \tfrac{5\pi}{6} = 150^\circ \qquad (v = 3,\ j = 1)`,
      symbols: [
        { tex: String.raw`\theta`, key: "tensegrity_theta", unit: "°" },
        { tex: "v", key: "tensegrity_v" },
        { tex: "j", key: "tensegrity_jj" },
      ],
    },
    equal: {
      tex: String.raw`\frac{t}{u} = \frac{\sqrt{s^2 - 2u^2/\sqrt{3}}}{u}, \qquad s = 1.468\,u`,
      symbols: [
        { tex: "t", key: "tensegrity_t", unit: "m" },
        { tex: "u", key: "tensegrity_u", unit: "m" },
        { tex: "s", key: "tensegrity_s", unit: "m" },
      ],
    },
    self_stress: {
      tex: String.raw`\frac{q_l}{q_b} = \sqrt{3}, \qquad q_s = -q_l, \qquad q_l^2 = 3\,q_b\,q_t`,
      symbols: [
        { tex: "q_l", key: "tensegrity_ql", unit: "N/m" },
        { tex: "q_b", key: "tensegrity_qb", unit: "N/m" },
        { tex: "q_t", key: "tensegrity_qt", unit: "N/m" },
        { tex: "q_s", key: "tensegrity_qs", unit: "N/m" },
      ],
    },
    no_prestress: {
      tex: String.raw`3j - b - 6 = m - s_s = 0, \quad s_s = 1 \ \Rightarrow\ m = 1: \qquad \lambda_7 = 0`,
      symbols: [
        { tex: "j", key: "tensegrity_j" },
        { tex: "b", key: "tensegrity_b" },
        { tex: "m", key: "tensegrity_m" },
        { tex: "s_s", key: "tensegrity_ss" },
        { tex: String.raw`\lambda_7`, key: "tensegrity_lambda7", unit: "N/m" },
      ],
    },
    prestress: {
      tex: String.raw`\lambda_7 \approx \frac{\mathbf{m}^{\mathsf T} S\,\mathbf{m}}{\mathbf{m}^{\mathsf T}\mathbf{m}} = \frac{3\sqrt{3}\,T\,r^2/t}{\tfrac{3}{2}\left(r^2 + (\mathrm{d}h/\mathrm{d}\theta)^2\right)}, \qquad \frac{\mathrm{d}h}{\mathrm{d}\theta} = -\frac{r^2\sin\theta}{h}`,
      symbols: [
        { tex: String.raw`\lambda_7`, key: "tensegrity_lambda7", unit: "N/m" },
        { tex: String.raw`\mathbf{m}`, key: "tensegrity_mvec", unit: "m" },
        { tex: "S", key: "tensegrity_S", unit: "N/m" },
        { tex: "T", key: "tensegrity_T", unit: "N" },
        { tex: "r", key: "tensegrity_r", unit: "m" },
        { tex: "t", key: "tensegrity_t", unit: "m" },
        { tex: "h", key: "tensegrity_h", unit: "m" },
        { tex: String.raw`\theta`, key: "tensegrity_theta", unit: "rad" },
      ],
    },
  },
  table: {
    quarter_turn: {
      tex: String.raw`h(\gamma') = 0 - h(0) = -h(0), \qquad \gamma' = 89.9986^\circ`,
      symbols: [
        { tex: "h", key: "table_h", unit: "mm" },
        { tex: String.raw`\gamma'`, key: "table_gamma_q", unit: "°" },
      ],
    },
    standing: {
      tex: String.raw`h(0) > 0 > h(\gamma') \ \Rightarrow\ h(\gamma^*) = 0, \qquad \max_i\,\bigl|z_i - g(x_i, y_i)\bigr| = 0`,
      symbols: [
        { tex: "h", key: "table_h", unit: "mm" },
        { tex: String.raw`\gamma^*`, key: "table_gamma_s", unit: "°" },
        { tex: "z_i", key: "table_z", unit: "mm" },
        { tex: String.raw`g(x_i, y_i)`, key: "table_g", unit: "mm" },
      ],
    },
    tiles: {
      tex: String.raw`h(\gamma) = g_2 - g_1 = 4\ \text{mm} \quad \forall\,\gamma`,
      symbols: [
        { tex: "h", key: "table_h", unit: "mm" },
        { tex: String.raw`g_2, g_1`, key: "table_tiles", unit: "mm" },
        { tex: String.raw`\gamma`, key: "table_gamma", unit: "°" },
      ],
    },
    plane: {
      tex: String.raw`g(x, y) = \tan\alpha\,(x\cos 30^\circ + y\sin 30^\circ), \ \alpha = 20^\circ \ \Rightarrow\ h = 0`,
      symbols: [
        { tex: String.raw`\alpha`, key: "table_alpha", unit: "°" },
        { tex: "h", key: "table_h", unit: "mm" },
      ],
    },
    centred: {
      tex: String.raw`g(\mathbf{x}) = a\cos^2\!\frac{\pi|\mathbf{x}|}{2w}, \ \ |\mathbf{x}_i| = R \ \Rightarrow\ g(\mathbf{x}_1) = \dots = g(\mathbf{x}_4) \ \Rightarrow\ \tau = 0^\circ`,
      symbols: [
        { tex: "a", key: "table_a", unit: "m" },
        { tex: "w", key: "table_w", unit: "m" },
        { tex: String.raw`\mathbf{x}_i`, key: "table_x", unit: "m" },
        { tex: "R", key: "table_R", unit: "m" },
        { tex: String.raw`\tau`, key: "table_tau", unit: "°" },
      ],
    },
    steepest: {
      tex: String.raw`S = \arcsin\frac{1}{\sqrt{3}} = \arctan\frac{1}{\sqrt{2}} = 35.26^\circ`,
      symbols: [{ tex: "S", key: "table_S", unit: "°" }],
    },
  },
  photometer: {
    equal_light: {
      tex: String.raw`\frac{I_A}{I_B} = \frac{a^2}{b^2}, \quad a + b = L \ \Rightarrow\ a = \frac{L}{1 + \sqrt{I_B/I_A}}, \qquad I_B = \frac{200\ \text{lm}}{4\pi\ \text{sr}}`,
      symbols: [
        { tex: "I_A", key: "photometer_IA", unit: "cd" },
        { tex: "I_B", key: "photometer_IB", unit: "cd" },
        { tex: "a", key: "photometer_a", unit: "m" },
        { tex: "b", key: "photometer_b", unit: "m" },
        { tex: "L", key: "photometer_L", unit: "m" },
      ],
    },
    talbot: {
      tex: String.raw`\frac{t}{t + t'}\,\frac{I}{a^2} = \frac{I}{b^2}, \quad t = t' \ \Rightarrow\ a = \frac{L}{1 + \sqrt{2}}`,
      symbols: [
        { tex: "t", key: "photometer_t", unit: "s" },
        { tex: "t'", key: "photometer_tp", unit: "s" },
        { tex: "I", key: "photometer_I", unit: "cd" },
        { tex: "a", key: "photometer_a", unit: "m" },
        { tex: "b", key: "photometer_b", unit: "m" },
        { tex: "L", key: "photometer_L", unit: "m" },
      ],
    },
    sheet: {
      tex: String.raw`R_\infty = 1 + \frac{K}{S} - \sqrt{\left(\frac{K}{S}\right)^2 + 2\,\frac{K}{S}}, \quad q = S\,W\left(\frac{1}{R_\infty} - R_\infty\right), \quad R_0 = \frac{e^q - 1}{e^q/R_\infty - R_\infty}`,
      symbols: [
        { tex: String.raw`R_\infty`, key: "photometer_Rinf" },
        { tex: "R_0", key: "photometer_R0" },
        { tex: "K", key: "photometer_K", unit: "m²/kg" },
        { tex: "S", key: "photometer_S", unit: "m²/kg" },
        { tex: "W", key: "photometer_W", unit: "kg/m²" },
        { tex: "q", key: "photometer_q" },
      ],
    },
    art: {
      tex: String.raw`A(R, T) = \frac{(1 - R)^2 - T^2}{R} = \frac{2K}{S}`,
      symbols: [
        { tex: "A", key: "photometer_A" },
        { tex: "R", key: "photometer_R" },
        { tex: "T", key: "photometer_T" },
        { tex: "K", key: "photometer_K", unit: "m²/kg" },
        { tex: "S", key: "photometer_S", unit: "m²/kg" },
      ],
    },
    turn_round: {
      tex: String.raw`\bar{a} = \tfrac{1}{2}\,(a_1 + a_2), \qquad \frac{I_A}{I_B} = \frac{\bar{a}^2}{(L - \bar{a})^2}`,
      symbols: [
        { tex: "a_1, a_2", key: "photometer_a12", unit: "m" },
        { tex: String.raw`\bar{a}`, key: "photometer_abar", unit: "m" },
        { tex: "I_A", key: "photometer_IA", unit: "cd" },
        { tex: "I_B", key: "photometer_IB", unit: "cd" },
        { tex: "L", key: "photometer_L", unit: "m" },
      ],
    },
    weber: {
      tex: String.raw`C = \frac{R_s\,\rho + T_s}{R_p\,\rho + T_p} - 1 = \pm c, \qquad \rho = \frac{E_L}{E_R} = \left(\frac{L - x}{x}\right)^{\!2}`,
      symbols: [
        { tex: "C", key: "photometer_C" },
        { tex: "c", key: "photometer_c" },
        { tex: "R_p, T_p", key: "photometer_RTp" },
        { tex: "R_s, T_s", key: "photometer_RTs" },
        { tex: String.raw`\rho`, key: "photometer_rho" },
        { tex: "E_L, E_R", key: "photometer_E", unit: "lx" },
        { tex: "x", key: "photometer_x", unit: "m" },
        { tex: "L", key: "photometer_L", unit: "m" },
      ],
    },
  },
  cloak: {
    air: {
      tex: String.raw`R_0 = \left(\frac{n_g - n_a}{n_g + n_a}\right)^{2}`,
      symbols: [
        { tex: "R_0", key: "cloak_R0" },
        { tex: "n_g", key: "cloak_ng" },
        { tex: "n_a", key: "cloak_na" },
      ],
    },
    water: {
      tex: String.raw`R_0 = \left(\frac{n_g - n_w}{n_g + n_w}\right)^{2}`,
      symbols: [
        { tex: "R_0", key: "cloak_R0" },
        { tex: "n_g", key: "cloak_ng" },
        { tex: "n_w", key: "cloak_nw" },
      ],
    },
    lens: {
      tex: String.raw`\text{EFL} = \frac{n\,D}{4\,(n - 1)}, \qquad n = \frac{n_g}{n_w}`,
      symbols: [
        { tex: String.raw`\text{EFL}`, key: "cloak_EFL", unit: "mm" },
        { tex: "D", key: "cloak_Drod", unit: "mm" },
        { tex: "n", key: "cloak_nrel" },
        { tex: "n_g", key: "cloak_ng" },
        { tex: "n_w", key: "cloak_nw" },
      ],
    },
    cauchy: {
      tex: String.raw`n(\lambda) = A + \frac{B}{\lambda^2}, \quad B = \frac{n_F - n_C}{\lambda_F^{-2} - \lambda_C^{-2}}, \quad A = n_d - \frac{B}{\lambda_d^2}`,
      symbols: [
        { tex: String.raw`n(\lambda)`, key: "cloak_n" },
        { tex: String.raw`\lambda`, key: "cloak_lambda", unit: "µm" },
        { tex: "A", key: "cloak_A" },
        { tex: "B", key: "cloak_B", unit: "µm²" },
        { tex: "n_F, n_C", key: "cloak_nFC" },
        { tex: "n_d", key: "cloak_nd" },
      ],
    },
    christiansen: {
      tex: String.raw`A_g + \frac{B_g}{\lambda^2} = A_l + \frac{B_l}{\lambda^2}, \qquad B_l = \frac{n_D - 1}{V\,(\lambda_F^{-2} - \lambda_C^{-2})}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "cloak_lambda", unit: "µm" },
        { tex: "A_g, B_g", key: "cloak_ABg" },
        { tex: "A_l, B_l", key: "cloak_ABl" },
        { tex: "n_D", key: "cloak_nD" },
        { tex: "V", key: "cloak_V" },
      ],
    },
    vanish: {
      tex: String.raw`n_l = n_g \ \Rightarrow\ R_0 = 0, \quad D = 0`,
      symbols: [
        { tex: "n_l", key: "cloak_nl" },
        { tex: "n_g", key: "cloak_ng" },
        { tex: "R_0", key: "cloak_R0" },
        { tex: "D", key: "cloak_D", unit: "rad" },
      ],
    },
  },
  rubber: {
    joule: {
      tex: String.raw`\Delta T_{\mathrm{Joule}} = 0.180\,{}^\circ\mathrm{C} \ \approx\ \int_{\ell}^{1.9375\,\ell} \frac{T}{m\,c}\left(\frac{\partial F}{\partial T}\right)_{\!L}\mathrm{d}L, \quad T_0 = 7.8\,{}^\circ\mathrm{C}`,
      symbols: [
        { tex: String.raw`\Delta T_{\mathrm{Joule}}`, key: "rubber_dTJ", unit: "K" },
        { tex: String.raw`\ell, L`, key: "rubber_lL", unit: "m" },
        { tex: "T, T_0", key: "rubber_T", unit: "K" },
        { tex: "m", key: "rubber_m", unit: "kg" },
        { tex: "c", key: "rubber_c", unit: "J/(kg·K)" },
        { tex: "F", key: "rubber_F", unit: "N" },
      ],
    },
    release: {
      tex: String.raw`\Delta s = \int_0^{\varepsilon}\left(\frac{\partial \sigma}{\partial T}\right)_{\!\varepsilon}\mathrm{d}\varepsilon, \quad \Delta T = -\frac{T_0}{c}\,\Delta s, \quad \sigma = \frac{n\,k\,T}{V}\left(\lambda - \frac{1}{\lambda^2}\right)`,
      symbols: [
        { tex: String.raw`\Delta s`, key: "rubber_ds", unit: "J/(kg·K)" },
        { tex: String.raw`\sigma`, key: "rubber_sigma", unit: "Pa" },
        { tex: String.raw`\varepsilon, \lambda`, key: "rubber_eps" },
        { tex: "T, T_0", key: "rubber_T", unit: "K" },
        { tex: "c", key: "rubber_c", unit: "J/(kg·K)" },
        { tex: "n\\,k", key: "rubber_nk", unit: "J/K" },
        { tex: "V", key: "rubber_V", unit: "m³" },
      ],
    },
    work: {
      tex: String.raw`\Delta T = \frac{W}{m\,c} = \frac{1}{m\,c}\int_{\ell}^{\lambda\ell} F\,\mathrm{d}L`,
      symbols: [
        { tex: String.raw`\Delta T`, key: "rubber_dT", unit: "K" },
        { tex: "W", key: "rubber_W", unit: "J" },
        { tex: "m", key: "rubber_m", unit: "kg" },
        { tex: "c", key: "rubber_c", unit: "J/(kg·K)" },
        { tex: "F", key: "rubber_F", unit: "N" },
        { tex: String.raw`\ell, L`, key: "rubber_lL", unit: "m" },
      ],
    },
    newton: {
      tex: String.raw`\frac{T(t) - T_a}{T(0) - T_a} = e^{-t/\tau}, \quad \tau = \frac{m\,c}{h\,A}, \quad A = 2\,(w + d)\,\ell\,\sqrt{\lambda}`,
      symbols: [
        { tex: "T, T_a", key: "rubber_Ta", unit: "K" },
        { tex: "t", key: "rubber_t", unit: "s" },
        { tex: String.raw`\tau`, key: "rubber_tau", unit: "s" },
        { tex: "h", key: "rubber_h", unit: "W/(m²·K)" },
        { tex: "A", key: "rubber_A", unit: "m²" },
        { tex: "w, d", key: "rubber_wd", unit: "m" },
      ],
    },
    lifts: {
      tex: String.raw`\lambda^3 - C\lambda^2 - 1 = 0, \quad C = \frac{M\,g\,\ell(T)}{n\,k\,T}, \quad \Delta h = \lambda_{20}\,\ell(T_{20}) - \lambda_{60}\,\ell(T_{60})`,
      symbols: [
        { tex: String.raw`\lambda`, key: "rubber_lambda" },
        { tex: "M", key: "rubber_M", unit: "kg" },
        { tex: "g", key: "rubber_g", unit: "m/s²" },
        { tex: String.raw`\ell(T)`, key: "rubber_ell", unit: "m" },
        { tex: "n\\,k", key: "rubber_nk", unit: "J/K" },
        { tex: String.raw`\Delta h`, key: "rubber_dh", unit: "m" },
      ],
    },
    modulus: {
      tex: String.raw`G = 4.3\ \mathrm{kgf/cm^2} \ \approx\ G(T) = \frac{\rho\,s\,T/T_r}{1 + \beta\,(T - T_r)}`,
      symbols: [
        { tex: "G", key: "rubber_G", unit: "Pa" },
        { tex: String.raw`\rho`, key: "rubber_rho", unit: "kg/m³" },
        { tex: "s", key: "rubber_s", unit: "J/kg" },
        { tex: "T, T_r", key: "rubber_Tr", unit: "K" },
        { tex: String.raw`\beta`, key: "rubber_beta", unit: "1/K" },
      ],
    },
  },
  stairs: {
    bilsen: {
      tex: String.raw`S(n) = \sqrt{(11.8 + 0.263\,n)^2 + (0.263\,n)^2}, \quad T(n) = \frac{2\,S(n)}{343}, \quad \tau(n) = T(n+1) - T(n), \quad f_m(n) = \frac{m}{\tau(n)}`,
      symbols: [
        { tex: "S", key: "stairs_S", unit: "m" },
        { tex: "n", key: "stairs_n" },
        { tex: "T(n)", key: "stairs_Tn", unit: "s" },
        { tex: String.raw`\tau`, key: "stairs_tau", unit: "s" },
        { tex: "f_m", key: "stairs_fm", unit: "Hz" },
        { tex: "m", key: "stairs_m" },
      ],
    },
    bilsen_end: {
      tex: String.raw`S(n) = \sqrt{(11.8 + 0.263\,n)^2 + (0.263\,n)^2}, \quad T(n) = \frac{2\,S(n)}{343}, \quad f_1(83) = \frac{1}{T(84) - T(83)}`,
      symbols: [
        { tex: "S", key: "stairs_S", unit: "m" },
        { tex: "n", key: "stairs_n" },
        { tex: "T(n)", key: "stairs_Tn", unit: "s" },
        { tex: "f_1", key: "stairs_f", unit: "Hz" },
      ],
    },
    span: {
      tex: String.raw`\Delta t = T(84) - T(-7) = \sum_{n=-7}^{83} \tau(n), \quad T(n) = \frac{2}{343}\sqrt{(11.8 + 0.263\,n)^2 + (0.263\,n)^2}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "stairs_dt", unit: "s" },
        { tex: "T(n)", key: "stairs_Tn", unit: "s" },
        { tex: String.raw`\tau`, key: "stairs_tau", unit: "s" },
        { tex: "n", key: "stairs_n" },
      ],
    },
    lubman: {
      tex: String.raw`f = \frac{c}{\sqrt{T^2 + H^2}} = 2\cdot\frac{c}{2\sqrt{T^2 + H^2}}, \quad c = 343\ \text{m/s}, \quad T = 0.262\ \text{m}, \quad H = 0.264\ \text{m}`,
      symbols: [
        { tex: "f", key: "stairs_f", unit: "Hz" },
        { tex: "c", key: "stairs_c", unit: "m/s" },
        { tex: "T", key: "stairs_T", unit: "m" },
        { tex: "H", key: "stairs_H", unit: "m" },
      ],
    },
    chantilly: {
      tex: String.raw`f = \frac{1}{\tau}, \quad \tau = \frac{24.337\ \text{ms}}{9}; \qquad f' = \frac{c}{2T}, \quad T = 17 \cdot 27\ \text{mm}`,
      symbols: [
        { tex: "f", key: "stairs_f", unit: "Hz" },
        { tex: String.raw`\tau`, key: "stairs_tau", unit: "s" },
        { tex: "f'", key: "stairs_flevel", unit: "Hz" },
        { tex: "c", key: "stairs_c", unit: "m/s" },
        { tex: "T", key: "stairs_T", unit: "m" },
      ],
    },
    far_field: {
      tex: String.raw`f = \frac{c}{2\,(T\cos\theta + H\sin\theta)}`,
      symbols: [
        { tex: "f", key: "stairs_f", unit: "Hz" },
        { tex: "c", key: "stairs_c", unit: "m/s" },
        { tex: "T", key: "stairs_T", unit: "m" },
        { tex: "H", key: "stairs_H", unit: "m" },
        { tex: String.raw`\theta`, key: "stairs_theta", unit: "°" },
      ],
    },
  },
  bone: {
    air_heard: {
      tex: String.raw`p = \frac{\omega\,\rho_0\,U}{4\pi r}, \quad U = \pi a^2 v, \quad v = \frac{\omega\,d}{\sqrt{2}}, \qquad 20\log_{10}\frac{p}{20\ \mu\text{Pa}} = T_f`,
      symbols: [
        { tex: "p", key: "bone_p", unit: "Pa" },
        { tex: String.raw`\omega`, key: "bone_omega", unit: "1/s" },
        { tex: String.raw`\rho_0`, key: "bone_rho0", unit: "kg/m³" },
        { tex: "U", key: "bone_U", unit: "m³/s" },
        { tex: "r", key: "bone_r", unit: "m" },
        { tex: "a", key: "bone_a", unit: "m" },
        { tex: "v", key: "bone_v", unit: "m/s" },
        { tex: "d", key: "bone_d", unit: "m" },
        { tex: "T_f", key: "bone_Tf", unit: "dB" },
      ],
    },
    teeth_heard: {
      tex: String.raw`F = |Z|\,v, \quad 20\log_{10}\frac{F}{1\ \mu\text{N}} = \mathrm{RETFL}, \qquad d = \frac{\sqrt{2}\,v}{\omega}`,
      symbols: [
        { tex: "F", key: "bone_F", unit: "N" },
        { tex: "|Z|", key: "bone_Z", unit: "N·s/m" },
        { tex: "v", key: "bone_v", unit: "m/s" },
        { tex: String.raw`\mathrm{RETFL}`, key: "bone_retfl", unit: "dB" },
        { tex: "d", key: "bone_d", unit: "m" },
        { tex: String.raw`\omega`, key: "bone_omega", unit: "1/s" },
      ],
    },
    occlusion: {
      tex: String.raw`O(f) = 27.1\ \text{dB} + (4.7 - 27.1)\ \text{dB}\cdot\frac{\ln(f/250\ \text{Hz})}{\ln(2000/250)}`,
      symbols: [
        { tex: "O", key: "bone_O", unit: "dB" },
        { tex: "f", key: "bone_f", unit: "Hz" },
      ],
    },
    power: {
      tex: String.raw`W = \frac{Q^2 k^2 Z_0}{4\pi\,(1 + k^2 a^2)}, \quad Q = \pi a^2 v, \quad k = \frac{\omega}{c}`,
      symbols: [
        { tex: "W", key: "bone_W", unit: "W" },
        { tex: "Q", key: "bone_Q", unit: "m³/s" },
        { tex: "k", key: "bone_k", unit: "1/m" },
        { tex: "Z_0", key: "bone_Z0", unit: "Pa·s/m" },
        { tex: "a", key: "bone_a", unit: "m" },
        { tex: "v", key: "bone_v", unit: "m/s" },
        { tex: "c", key: "bone_c", unit: "m/s" },
      ],
    },
    air_water: {
      tex: String.raw`T = \frac{4\,Z_1 Z_2}{(Z_1 + Z_2)^2}`,
      symbols: [
        { tex: "T", key: "bone_T" },
        { tex: "Z_1, Z_2", key: "bone_Z12", unit: "Pa·s/m" },
      ],
    },
    steel_air: {
      tex: String.raw`T = \frac{4\,Z_1 Z_2}{(Z_1 + Z_2)^2}, \quad Z = \rho\,c`,
      symbols: [
        { tex: "T", key: "bone_T" },
        { tex: "Z_1, Z_2", key: "bone_Z12", unit: "Pa·s/m" },
        { tex: String.raw`\rho`, key: "bone_rho", unit: "kg/m³" },
        { tex: "c", key: "bone_c", unit: "m/s" },
      ],
    },
  },
  tension: {
    iapws: {
      tex: String.raw`\sigma = B\,\tau^{\mu}\,(1 + b\,\tau), \quad \tau = 1 - \frac{T}{T_c}, \qquad B = 235.8\ \text{mN/m}, \quad b = -0.625, \quad \mu = 1.256, \quad T_c = 647.096\ \text{K}, \quad T = 293.15\ \text{K}`,
      symbols: [
        { tex: String.raw`\sigma`, key: "tension_sigma", unit: "mN/m" },
        { tex: String.raw`\tau`, key: "tension_tau" },
        { tex: "T", key: "tension_T", unit: "K" },
        { tex: "T_c", key: "tension_Tc", unit: "K" },
      ],
    },
    thin_ring: {
      tex: String.raw`F = 2\pi\,(r_i + r_a)\,\gamma, \quad r_i = R - r, \quad r_a = R + r, \qquad R = \frac{6.014\ \text{cm}}{2\pi}, \quad r = \frac{R}{53.5}, \quad \gamma = 72.736\ \text{mN/m}`,
      symbols: [
        { tex: "F", key: "tension_F", unit: "mN" },
        { tex: "r_i, r_a", key: "tension_ria", unit: "m" },
        { tex: "R", key: "tension_R", unit: "m" },
        { tex: "r", key: "tension_r", unit: "m" },
        { tex: String.raw`\gamma`, key: "tension_gamma", unit: "mN/m" },
      ],
    },
    buoyancy: {
      tex: String.raw`F = -\rho\,g \cdot 2\pi R \cdot \pi r^2, \qquad \rho = 998.2071\ \text{kg/m}^3, \quad g = 9.80665\ \text{m/s}^2`,
      symbols: [
        { tex: "F", key: "tension_F", unit: "mN" },
        { tex: String.raw`\rho`, key: "tension_rho", unit: "kg/m³" },
        { tex: "g", key: "tension_g", unit: "m/s²" },
        { tex: "R", key: "tension_R", unit: "m" },
        { tex: "r", key: "tension_r", unit: "m" },
      ],
    },
    zuidema_water: {
      tex: String.raw`(f - a)^2 = \frac{4b}{\pi^2}\,\frac{1}{R^2}\,\frac{P}{D - d} + C, \quad C = 0.04534 - 1.679\,\frac{r}{R}, \quad a = 0.7250, \quad b = 0.0009075\ \text{s}^2/\text{cm}, \quad P = \frac{F_{\max}}{4\pi R}`,
      symbols: [
        { tex: "f", key: "tension_f" },
        { tex: "P", key: "tension_P", unit: "dyn/cm" },
        { tex: "R, r", key: "tension_Rr", unit: "cm" },
        { tex: "D - d", key: "tension_D", unit: "g/cm³" },
        { tex: String.raw`F_{\max}`, key: "tension_Fmax", unit: "mN" },
      ],
    },
    zuidema_soap: {
      tex: String.raw`(f - a)^2 = \frac{4b}{\pi^2}\,\frac{1}{R^2}\,\frac{P}{D - d} + C, \quad C = 0.04534 - 1.679\,\frac{r}{R}, \quad P = \frac{F_{\max}}{4\pi R}, \quad \gamma = 30.0\ \text{dyn/cm}`,
      symbols: [
        { tex: "f", key: "tension_f" },
        { tex: "P", key: "tension_P", unit: "dyn/cm" },
        { tex: "R, r", key: "tension_Rr", unit: "cm" },
        { tex: "D - d", key: "tension_D", unit: "g/cm³" },
        { tex: String.raw`F_{\max}`, key: "tension_Fmax", unit: "mN" },
        { tex: String.raw`\gamma`, key: "tension_gamma", unit: "mN/m" },
      ],
    },
    wide_ring: {
      tex: String.raw`\cos\theta = 1 - \frac{z^2}{2a^2} \ \overset{\theta = 90^\circ}{\Longrightarrow}\ z = \sqrt{2}\,a, \qquad a = \sqrt{\frac{\gamma}{\rho\,g}}`,
      symbols: [
        { tex: "z", key: "tension_z", unit: "mm" },
        { tex: String.raw`\theta`, key: "tension_theta", unit: "°" },
        { tex: "a", key: "tension_a", unit: "mm" },
        { tex: String.raw`\gamma`, key: "tension_gamma", unit: "mN/m" },
        { tex: String.raw`\rho`, key: "tension_rho", unit: "kg/m³" },
        { tex: "g", key: "tension_g", unit: "m/s²" },
      ],
    },
  },
  zebra: {
    still: {
      tex: String.raw`D_u = D_v:\quad u_r(t) \to u^{*} = b = A + B`,
      symbols: [
        { tex: "u_r", key: "zebra_ur" },
        { tex: "u^{*}", key: "zebra_ueven" },
        { tex: "A, B", key: "zebra_AB" },
        { tex: "D_u, D_v", key: "zebra_D" },
      ],
    },
    critical: {
      tex: String.raw`a = a_{\mathrm{cr}} = b^2 r\,(b\,r + 2), \qquad r = \sqrt{\frac{D_u}{D_v}}, \qquad a = B - A, \ b = B + A`,
      symbols: [
        { tex: "a, b", key: "zebra_ab" },
        { tex: "r", key: "zebra_r" },
        { tex: "D_u, D_v", key: "zebra_D" },
        { tex: "A, B", key: "zebra_AB" },
      ],
    },
    fastest: {
      tex: String.raw`\Bigl(p - f_u + 4D_u\sin^2\frac{\pi}{\lambda}\Bigr)\Bigl(p - g_v + 4D_v\sin^2\frac{\pi}{\lambda}\Bigr) = f_v\,g_u, \qquad \lambda^{*} = \arg\max_{\lambda}\, p(\lambda)`,
      symbols: [
        { tex: "p", key: "zebra_p" },
        { tex: String.raw`\lambda, \lambda^{*}`, key: "zebra_lambda" },
        { tex: "f_u, f_v, g_u, g_v", key: "zebra_rates" },
        { tex: "D_u, D_v", key: "zebra_D" },
      ],
    },
    growth: {
      tex: String.raw`\Bigl(p - f_u + 4D_u\sin^2\frac{\pi s}{N}\Bigr)\Bigl(p - g_v + 4D_v\sin^2\frac{\pi s}{N}\Bigr) = f_v\,g_u`,
      symbols: [
        { tex: "p", key: "zebra_p" },
        { tex: "s", key: "zebra_s" },
        { tex: "N", key: "zebra_N" },
        { tex: "f_u, f_v, g_u, g_v", key: "zebra_rates" },
        { tex: "D_u, D_v", key: "zebra_D" },
      ],
    },
    ring: {
      tex: String.raw`n \approx \frac{N}{\lambda^{*}}`,
      symbols: [
        { tex: "n", key: "zebra_n" },
        { tex: "N", key: "zebra_N" },
        { tex: String.raw`\lambda^{*}`, key: "zebra_lambda" },
      ],
    },
    tail: {
      tex: String.raw`4\sin^2\frac{\pi}{2w} = k_+^2, \qquad 2D_uD_v\,k_\pm^2 = D_u g_v + D_v f_u \pm \sqrt{(D_u g_v + D_v f_u)^2 - 4D_uD_v\,(f_u g_v - f_v g_u)}`,
      symbols: [
        { tex: "w", key: "zebra_w" },
        { tex: String.raw`k_\pm^2`, key: "zebra_k" },
        { tex: "f_u, f_v, g_u, g_v", key: "zebra_rates" },
        { tex: "D_u, D_v", key: "zebra_D" },
      ],
    },
  },
  greenhouse: {
    bare: {
      tex: String.raw`T_e = \Bigl[\frac{S\,(1 - \alpha)}{4\sigma}\Bigr]^{1/4}`,
      symbols: [
        { tex: "T_e", key: "greenhouse_Te", unit: "K" },
        { tex: "S", key: "greenhouse_S", unit: "W/m²" },
        { tex: String.raw`\alpha`, key: "greenhouse_alpha" },
        { tex: String.raw`\sigma`, key: "greenhouse_sigma", unit: "W/(m²·K⁴)" },
      ],
    },
    earth: {
      tex: String.raw`T_s = \Bigl[\frac{S\,(1 - \alpha)}{4\sigma}\cdot\frac{1}{1 - \varepsilon/2}\Bigr]^{1/4}, \qquad T_a = \frac{T_s}{2^{1/4}}`,
      symbols: [
        { tex: "T_s", key: "greenhouse_Ts", unit: "K" },
        { tex: "T_a", key: "greenhouse_Ta", unit: "K" },
        { tex: String.raw`\varepsilon`, key: "greenhouse_eps" },
        { tex: "S", key: "greenhouse_S", unit: "W/m²" },
        { tex: String.raw`\alpha`, key: "greenhouse_alpha" },
        { tex: String.raw`\sigma`, key: "greenhouse_sigma", unit: "W/(m²·K⁴)" },
      ],
    },
    window: {
      tex: String.raw`\Delta F = 5.35\ \mathrm{W/m^2}\cdot\ln\frac{C}{C_0} = \Delta\varepsilon\,\bigl(\sigma T_s^4 - \sigma T_a^4\bigr)`,
      symbols: [
        { tex: String.raw`\Delta F`, key: "greenhouse_dF", unit: "W/m²" },
        { tex: "C, C_0", key: "greenhouse_C", unit: "ppm" },
        { tex: String.raw`\Delta\varepsilon`, key: "greenhouse_deps" },
        { tex: "T_s", key: "greenhouse_Ts", unit: "K" },
        { tex: "T_a", key: "greenhouse_Ta", unit: "K" },
      ],
    },
    vapour: {
      tex: String.raw`\Delta T_s \approx 2.4\ \mathrm{K}`,
      symbols: [{ tex: String.raw`\Delta T_s`, key: "greenhouse_dTs", unit: "K" }],
    },
    effect: {
      tex: String.raw`G = \mathrm{SLR} - \mathrm{OLR} \approx 398 - 239 = 159\ \mathrm{W/m^2}`,
      symbols: [
        { tex: "G", key: "greenhouse_G", unit: "W/m²" },
        { tex: String.raw`\mathrm{SLR}`, key: "greenhouse_SLR", unit: "W/m²" },
        { tex: String.raw`\mathrm{OLR}`, key: "greenhouse_OLR", unit: "W/m²" },
      ],
    },
    course: {
      tex: String.raw`C\,\frac{\mathrm{d}T}{\mathrm{d}t} = b\,(T_\infty^4 - T^4) \;\Rightarrow\; \frac{b\,t}{C} = F(T) - F(T_0), \quad F(T) = \frac{1}{4T_\infty^3}\Bigl[\ln\frac{T_\infty + T}{T_\infty - T} + 2\arctan\frac{T}{T_\infty}\Bigr]`,
      symbols: [
        { tex: "C", key: "greenhouse_cap", unit: "J/(m²·K)" },
        { tex: "b", key: "greenhouse_b", unit: "W/(m²·K⁴)" },
        { tex: "T, T_0", key: "greenhouse_T", unit: "K" },
        { tex: String.raw`T_\infty`, key: "greenhouse_Tinf", unit: "K" },
        { tex: "t", key: "greenhouse_t", unit: "s" },
      ],
    },
  },
  tides: {
    moon_pull: {
      tex: String.raw`a_t = \frac{2\,\Delta r\,G M}{R^3}, \quad \frac{a_t}{g}, \qquad \Delta r = 6.37\cdot 10^{6}\ \text{m}, \quad M = 7.34\cdot 10^{22}\ \text{kg}, \quad R = 3.84\cdot 10^{8}\ \text{m}`,
      symbols: [
        { tex: "a_t", key: "tides_at", unit: "m/s²" },
        { tex: String.raw`\Delta r`, key: "tides_dr", unit: "m" },
        { tex: "G", key: "tides_G", unit: "m³/(kg·s²)" },
        { tex: "M", key: "tides_M", unit: "kg" },
        { tex: "R", key: "tides_R", unit: "m" },
        { tex: "g", key: "tides_g", unit: "m/s²" },
      ],
    },
    bulge: {
      tex: String.raw`h = \frac{a^4\,m}{r^3\,M} = 35.8\ \text{cm}`,
      symbols: [
        { tex: "h", key: "tides_h", unit: "m" },
        { tex: "a", key: "tides_a", unit: "m" },
        { tex: "m", key: "tides_m", unit: "kg" },
        { tex: "r", key: "tides_r", unit: "m" },
        { tex: "M", key: "tides_Mearth", unit: "kg" },
      ],
    },
    sun_share: {
      tex: String.raw`n_\odot = \frac{m_\odot / s_\odot^{3}}{m_{\mathrm{M}} / s_{\mathrm{M}}^{3}}, \qquad m_\odot = 1.9884\cdot 10^{30}\ \text{kg}, \quad s_\odot = 149.598\cdot 10^{6}\ \text{km}, \quad m_{\mathrm{M}} = 7.346\cdot 10^{22}\ \text{kg}, \quad s_{\mathrm{M}} = 384\,400\ \text{km}`,
      symbols: [
        { tex: String.raw`n_\odot`, key: "tides_n" },
        { tex: String.raw`m_\odot, m_{\mathrm{M}}`, key: "tides_mMS", unit: "kg" },
        { tex: String.raw`s_\odot, s_{\mathrm{M}}`, key: "tides_sMS", unit: "km" },
      ],
    },
    closest: {
      tex: String.raw`R = \tfrac{3}{2}\,(h_M + h_S), \quad h \propto \frac{m}{d^3}, \qquad d_M = 356\,353\ \text{km}, \quad d_S = 147.10\cdot 10^{6}\ \text{km}`,
      symbols: [
        { tex: "R", key: "tides_Rrange", unit: "m" },
        { tex: "h_M, h_S", key: "tides_hMS", unit: "m" },
        { tex: "d_M, d_S", key: "tides_dMS", unit: "km" },
      ],
    },
    period: {
      tex: String.raw`T_{M_2} = \tfrac{1}{2}\,T_L, \qquad T_L = \left(\frac{1}{t_1} - \frac{1}{t_2}\right)^{-1}`,
      symbols: [
        { tex: "T_{M_2}", key: "tides_TM2", unit: "h" },
        { tex: "T_L", key: "tides_TL", unit: "h" },
        { tex: "t_1", key: "tides_t1", unit: "h" },
        { tex: "t_2", key: "tides_t2", unit: "h" },
      ],
    },
    fortnight: {
      tex: String.raw`T_{MS_f} = \tfrac{1}{2}\,T_{\mathrm{syn}}, \qquad T_{\mathrm{syn}} = \left(\frac{1}{T_m} - \frac{1}{T_y}\right)^{-1}`,
      symbols: [
        { tex: "T_{MS_f}", key: "tides_TMSf", unit: "d" },
        { tex: String.raw`T_{\mathrm{syn}}`, key: "tides_Tsyn", unit: "d" },
        { tex: "T_m", key: "tides_Tm", unit: "d" },
        { tex: "T_y", key: "tides_Ty", unit: "d" },
      ],
    },
  },
  phases: {
    synodic: {
      tex: String.raw`S = \left(\frac{1}{P} - \frac{1}{Y}\right)^{-1}, \qquad P = 27.321661554\ \text{d}, \quad Y = 365.256363004\ \text{d}`,
      symbols: [
        { tex: "S", key: "phases_S", unit: "d" },
        { tex: "P", key: "phases_P", unit: "d" },
        { tex: "Y", key: "phases_Y", unit: "d" },
      ],
    },
    crescent: {
      tex: String.raw`k = \frac{1 - \cos\theta}{2}, \qquad \theta = 360^\circ\cdot\frac{3\ \text{d}}{29.530588861\ \text{d}}`,
      symbols: [
        { tex: "k", key: "phases_k" },
        { tex: String.raw`\theta`, key: "phases_theta", unit: "°" },
      ],
    },
    moonrise: {
      tex: String.raw`\Delta t = 24\ \text{h}\cdot\frac{S}{S - 1\ \text{d}} - 24\ \text{h}, \qquad S = 29.53\ \text{d}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "phases_dt", unit: "min" },
        { tex: "S", key: "phases_S", unit: "d" },
      ],
    },
    seasons: {
      tex: String.raw`\tfrac{1}{2}\,E_Y = \frac{1}{2}\,\frac{S_M \cdot D_M}{S_M - D_M}, \qquad S_M = 29.530588853\ \text{d}, \quad D_M = 27.212220817\ \text{d}`,
      symbols: [
        { tex: "E_Y", key: "phases_EY", unit: "d" },
        { tex: "S_M", key: "phases_SM", unit: "d" },
        { tex: "D_M", key: "phases_DM", unit: "d" },
      ],
    },
    solar_limit: {
      tex: String.raw`\sin\Delta\lambda = \frac{\tan\beta_{\lim}}{\tan i}, \qquad \beta_{\lim} = \pi_m - \pi_s + r_s + r_m, \quad i = 5.145^\circ`,
      symbols: [
        { tex: String.raw`\Delta\lambda`, key: "phases_dl", unit: "°" },
        { tex: String.raw`\beta_{\lim}`, key: "phases_blim", unit: "°" },
        { tex: String.raw`\pi_m, \pi_s`, key: "phases_pi", unit: "°" },
        { tex: "r_s, r_m", key: "phases_r", unit: "°" },
        { tex: "i", key: "phases_i", unit: "°" },
      ],
    },
    seven: {
      tex: String.raw`N = N_\odot + N_{\mathrm{M}} = 4 + 3`,
      symbols: [
        { tex: "N", key: "phases_N" },
        { tex: String.raw`N_\odot, N_{\mathrm{M}}`, key: "phases_NSM" },
      ],
    },
  },
  seasons: {
    noon_fifty: {
      tex: String.raw`a = 90^\circ - \varphi - \varepsilon = 90^\circ - 50^\circ - 23.44^\circ`,
      symbols: [
        { tex: "a", key: "seasons_a", unit: "°" },
        { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "seasons_eps", unit: "°" },
      ],
    },
    shortest_day: {
      tex: String.raw`T = t_{\mathrm{set}} - t_{\mathrm{rise}}, \qquad \cos H_0 = \frac{\sin h_0 - \sin\varphi\sin\delta}{\cos\varphi\cos\delta}, \quad h_0 = -0.833^\circ`,
      symbols: [
        { tex: "T", key: "seasons_T", unit: "min" },
        { tex: String.raw`t_{\mathrm{rise}}, t_{\mathrm{set}}`, key: "seasons_times", unit: "h" },
        { tex: "H_0", key: "seasons_H0", unit: "°" },
        { tex: "h_0", key: "seasons_h0", unit: "°" },
        { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
        { tex: String.raw`\delta`, key: "seasons_delta", unit: "°" },
      ],
    },
    day_mean: {
      tex: String.raw`\bar{Q} = \frac{1}{2\pi}\int_{-\pi}^{\pi} S_0\,\frac{R_0^2}{R_E^2}\,\max(0, \cos\Theta)\,\mathrm{d}h, \qquad \cos\Theta = \sin\varphi\sin\delta + \cos\varphi\cos\delta\cos h`,
      symbols: [
        { tex: String.raw`\bar{Q}`, key: "seasons_Q", unit: "W/m²" },
        { tex: "S_0", key: "seasons_S0", unit: "W/m²" },
        { tex: "R_0, R_E", key: "seasons_RR", unit: "au" },
        { tex: String.raw`\Theta`, key: "seasons_Theta", unit: "°" },
        { tex: "h", key: "seasons_hour", unit: "rad" },
        { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
        { tex: String.raw`\delta`, key: "seasons_delta", unit: "°" },
      ],
    },
    polar_night: {
      tex: String.raw`N = \#\left\{\text{d}:\ 90^\circ - |\varphi - \delta| < -0.833^\circ\right\}`,
      symbols: [
        { tex: "N", key: "seasons_N", unit: "d" },
        { tex: String.raw`\varphi`, key: "seasons_phi", unit: "°" },
        { tex: String.raw`\delta`, key: "seasons_delta", unit: "°" },
      ],
    },
    aphelion: {
      tex: String.raw`\frac{E_{\mathrm{aph}}}{E_{\mathrm{per}}} = \left(\frac{q}{Q}\right)^2 = \left(\frac{0.9833}{1.01664}\right)^2`,
      symbols: [
        { tex: String.raw`E_{\mathrm{aph}}, E_{\mathrm{per}}`, key: "seasons_E", unit: "W/m²" },
        { tex: "q, Q", key: "seasons_qQ", unit: "au" },
      ],
    },
    half_years: {
      tex: String.raw`\Delta = (t_{\mathrm{Sep}} - t_{\mathrm{Mar}}) - (t'_{\mathrm{Mar}} - t_{\mathrm{Sep}})`,
      symbols: [
        { tex: String.raw`\Delta`, key: "seasons_Delta", unit: "d" },
        { tex: String.raw`t_{\mathrm{Mar}}, t_{\mathrm{Sep}}, t'_{\mathrm{Mar}}`, key: "seasons_tMS", unit: "d" },
      ],
    },
  },
  hanoi: {
    five: {
      tex: String.raw`T(n) = 2\,T(n-1) + 1, \quad T(1) = 1 \ \Rightarrow\ T(5) = 2^5 - 1 = 31`,
      symbols: [
        { tex: "T(n)", key: "hanoi_T" },
        { tex: "n", key: "hanoi_n" },
      ],
    },
    four_discs: {
      tex: String.raw`k(m) = 1 + \nu_2(m), \qquad m = 1, 2, \dots, 2^4 - 1 = 15`,
      symbols: [
        { tex: "k(m)", key: "hanoi_k" },
        { tex: "m", key: "hanoi_m" },
        { tex: String.raw`\nu_2(m)`, key: "hanoi_nu" },
      ],
    },
    move_216: {
      tex: String.raw`m = 216 = 11011000_2, \qquad k(216) = 1 + \nu_2(216) = 4`,
      symbols: [
        { tex: "m", key: "hanoi_m" },
        { tex: "k(m)", key: "hanoi_k" },
        { tex: String.raw`\nu_2(m)`, key: "hanoi_nu" },
      ],
    },
    lucas_eight: {
      tex: String.raw`t = (2^n - 1)\cdot 1\ \text{s}, \quad n = 8: \quad t = 255\ \text{s} = 4.25\ \text{min}`,
      symbols: [
        { tex: "t", key: "hanoi_t", unit: "s" },
        { tex: "n", key: "hanoi_n" },
      ],
    },
    brahma: {
      tex: String.raw`t = \frac{(2^{64} - 1)\ \text{s}}{365.25 \cdot 86\,400\ \text{s/a}} = 584.5 \cdot 10^9\ \text{a}`,
      symbols: [
        { tex: "t", key: "hanoi_t", unit: "a" },
        { tex: "a", key: "hanoi_a", unit: "s" },
      ],
    },
    anywhere: {
      tex: String.raw`L_k(z) = \begin{cases} L_{k-1}(z) & p_k = z \\ L_{k-1}(3 - p_k - z) + 2^{k-1} & p_k \ne z \end{cases}, \qquad L_0 = 0`,
      symbols: [
        { tex: "L_k(z)", key: "hanoi_L" },
        { tex: "p_k", key: "hanoi_pk" },
        { tex: "z", key: "hanoi_z" },
      ],
    },
  },
  entropy: {
    four_letters: {
      tex: String.raw`L = \sum_i p_i\,\ell_i = \tfrac12 \cdot 1 + \tfrac14 \cdot 2 + \tfrac18 \cdot 3 + \tfrac18 \cdot 3 = \tfrac74`,
      symbols: [
        { tex: "L", key: "entropy_L", unit: "bit" },
        { tex: "p_i", key: "entropy_p" },
        { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
      ],
    },
    huffman_1952: {
      tex: String.raw`L = \sum_{i=1}^{13} p_i\,\ell_i`,
      symbols: [
        { tex: "L", key: "entropy_L", unit: "bit" },
        { tex: "p_i", key: "entropy_p" },
        { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
      ],
    },
    sentence: {
      tex: String.raw`B = \sum_i n_i\,\ell_i, \qquad \sum_i n_i = 36`,
      symbols: [
        { tex: "B", key: "entropy_B", unit: "bit" },
        { tex: "n_i", key: "entropy_n" },
        { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
      ],
    },
    german: {
      tex: String.raw`H = \sum_{i=1}^{26} p_i \log_2 \frac{1}{p_i}`,
      symbols: [
        { tex: "H", key: "entropy_H", unit: "bit" },
        { tex: "p_i", key: "entropy_p" },
      ],
    },
    english: {
      tex: String.raw`L = \sum_{i=1}^{27} p_i\,\ell_i, \qquad H \le L < H + 1`,
      symbols: [
        { tex: "L", key: "entropy_L", unit: "bit" },
        { tex: "p_i", key: "entropy_p" },
        { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
        { tex: "H", key: "entropy_H", unit: "bit" },
      ],
    },
    three_tosses: {
      tex: String.raw`L_3 = q^3 \cdot 1 + 3\,q^2(1-q) \cdot 3 + 3\,q(1-q)^2 \cdot 5 + (1-q)^3 \cdot 5, \qquad q = 0.9`,
      symbols: [
        { tex: "L_3", key: "entropy_L3", unit: "bit" },
        { tex: "q", key: "entropy_q" },
      ],
    },
  },
  hamming: {
    hamming_1950: {
      tex: String.raw`z_1 = r_1 \oplus r_3 \oplus r_5 \oplus r_7, \quad z_2 = r_2 \oplus r_3 \oplus r_6 \oplus r_7, \quad z_4 = r_4 \oplus r_5 \oplus r_6 \oplus r_7, \qquad s = 4z_4 + 2z_2 + z_1 = 101_2 = 5`,
      symbols: [
        { tex: "z_c", key: "hamming_zc" },
        { tex: "r_i", key: "hamming_ri" },
        { tex: "s", key: "hamming_s" },
      ],
    },
    tables: {
      tex: String.raw`x = (p_1, p_2, d_1, p_4, d_2, d_3, d_4, p_8), \qquad 2^4 = 16`,
      symbols: [
        { tex: "x", key: "hamming_x" },
        { tex: "p_c", key: "hamming_pc" },
        { tex: "d_i", key: "hamming_di" },
        { tex: "p_8", key: "hamming_p8" },
      ],
    },
    two_flips: {
      tex: String.raw`s = i \oplus j, \qquad \hat{x} = x \oplus e_i \oplus e_j \oplus e_s, \qquad \binom{7}{2} = 21`,
      symbols: [
        { tex: "i, j", key: "hamming_ij" },
        { tex: "s", key: "hamming_s" },
        { tex: String.raw`\hat{x}`, key: "hamming_xhat" },
        { tex: "e_i", key: "hamming_ei" },
      ],
    },
    eighth_bit: {
      tex: String.raw`p_8 = r_1 \oplus \cdots \oplus r_7, \qquad r_1 \oplus \cdots \oplus r_8 = 0,\ s \ne 0, \qquad \binom{8}{2} = 28`,
      symbols: [
        { tex: "p_8", key: "hamming_p8" },
        { tex: "r_i", key: "hamming_ri" },
        { tex: "s", key: "hamming_s" },
      ],
    },
    block_error: {
      tex: String.raw`p_B = \sum_{r=2}^{7} \binom{7}{r} f^r (1-f)^{7-r}, \qquad f = 0.1`,
      symbols: [
        { tex: "p_B", key: "hamming_pB" },
        { tex: "f", key: "hamming_f" },
        { tex: "r", key: "hamming_r" },
      ],
    },
    seven_percent: {
      tex: String.raw`p_b = \frac{1}{4} \sum_{e} f^{|e|} (1-f)^{7-|e|}\, w_d(e), \qquad f = 0.1`,
      symbols: [
        { tex: "p_b", key: "hamming_pb" },
        { tex: "f", key: "hamming_f" },
        { tex: "e", key: "hamming_e" },
        { tex: "w_d(e)", key: "hamming_wd" },
      ],
    },
  },
  quake: {
    eight: {
      tex: String.raw`\frac{d}{\Delta t} \approx 8\ \text{km/s}, \qquad \frac{d}{\Delta t} = \frac{v_P\,v_S}{v_P - v_S}, \quad v_P = 5.80\ \text{km/s}, \quad v_S = 3.36\ \text{km/s}`,
      symbols: [
        { tex: "d", key: "quake_d", unit: "km" },
        { tex: String.raw`\Delta t`, key: "quake_dt", unit: "s" },
        { tex: "v_P", key: "quake_vP", unit: "km/s" },
        { tex: "v_S", key: "quake_vS", unit: "km/s" },
      ],
    },
    straight_down: {
      tex: String.raw`\Delta t = h\left(\frac{1}{v_S} - \frac{1}{v_P}\right) = 4.0\ \text{s}, \qquad h = 33\ \text{km}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "quake_dt", unit: "s" },
        { tex: "h", key: "quake_h", unit: "km" },
        { tex: "v_P", key: "quake_vP", unit: "km/s" },
        { tex: "v_S", key: "quake_vS", unit: "km/s" },
      ],
    },
    richter_zero: {
      tex: String.raw`A_{\mathrm{WA}} = 2080 \cdot 10^{\,M_L - 1.11\log_{10} R - 0.00189\,R + 2.09}\ \text{nm} = 1\ \mu\text{m}, \qquad M_L = 0, \quad R = 100\ \text{km}`,
      symbols: [
        { tex: String.raw`A_{\mathrm{WA}}`, key: "quake_AWA", unit: "µm" },
        { tex: "M_L", key: "quake_ML" },
        { tex: "R", key: "quake_R", unit: "km" },
      ],
    },
    hundredfold: {
      tex: String.raw`\frac{A(M_L = 5)}{A(M_L = 3)} = 10^{\,5 - 3} = 100`,
      symbols: [
        { tex: "A", key: "quake_A", unit: "nm" },
        { tex: "M_L", key: "quake_ML" },
      ],
    },
    three_circles: {
      tex: String.raw`(x - x_i)^2 + (y - y_i)^2 = r_i^2, \qquad r_i = \Delta t_i\,\frac{v_P\,v_S}{v_P - v_S}, \quad i = 1, 2, 3`,
      symbols: [
        { tex: "x, y", key: "quake_xy", unit: "km" },
        { tex: "x_i, y_i", key: "quake_xiyi", unit: "km" },
        { tex: "r_i", key: "quake_ri", unit: "km" },
        { tex: String.raw`\Delta t_i`, key: "quake_dti", unit: "s" },
      ],
    },
    depth: {
      tex: String.raw`h = \sqrt{r_i^2 - d_i^2}`,
      symbols: [
        { tex: "h", key: "quake_h", unit: "km" },
        { tex: "r_i", key: "quake_ri", unit: "km" },
        { tex: "d_i", key: "quake_di", unit: "km" },
      ],
    },
  },
  sorting: {
    reversed: {
      tex: String.raw`C_{\max} = \frac{n\,(n-1)}{2}, \qquad n = 20:\ C_{\max} = \frac{20 \cdot 19}{2} = 190`,
      symbols: [
        { tex: String.raw`C_{\max}`, key: "sorting_Cmax" },
        { tex: "n", key: "sorting_n" },
      ],
    },
    sorted: {
      tex: String.raw`C = (n-1) + (n-2) + \dots + 1 = \frac{n\,(n-1)}{2}, \qquad n = 20:\ C = 190`,
      symbols: [
        { tex: "C", key: "sorting_C" },
        { tex: "n", key: "sorting_n" },
      ],
    },
    merge_mean: {
      tex: String.raw`V_\varnothing(l_0, l_0) = \frac{2\,l_0^2}{l_0 + 1}, \qquad S_\varnothing(16) = 2\,S_\varnothing(8) + \frac{2 \cdot 8^2}{9} = 45.68889`,
      symbols: [
        { tex: String.raw`V_\varnothing`, key: "sorting_V" },
        { tex: "l_0", key: "sorting_l0" },
        { tex: String.raw`S_\varnothing`, key: "sorting_S" },
      ],
    },
    quick_mean: {
      tex: String.raw`C(n) = n - 1 + \frac{2}{n} \sum_{i=0}^{n-1} C(i), \qquad C(20) = 71.105066`,
      symbols: [
        { tex: "C(n)", key: "sorting_Cn" },
        { tex: "i", key: "sorting_i" },
      ],
    },
    twenty: {
      tex: String.raw`2^{f(n)} \ge n! \ \Rightarrow\ f(n) \ge \lceil \log_2 20! \rceil = 62`,
      symbols: [
        { tex: "f(n)", key: "sorting_f" },
        { tex: "n", key: "sorting_n" },
      ],
    },
    million: {
      tex: String.raw`f(n) \ge \lceil \log_2 (10^6)! \rceil = 18\,488\,885`,
      symbols: [
        { tex: "f(n)", key: "sorting_f" },
        { tex: "n", key: "sorting_n" },
      ],
    },
  },
  lights: {
    quarter: {
      tex: String.raw`\frac{2^{r}}{2^{N}} = \frac{2^{23}}{2^{25}} = \frac{1}{4}`,
      symbols: [
        { tex: "r", key: "lights_r" },
        { tex: "N", key: "lights_N" },
      ],
    },
    four_ways: {
      tex: String.raw`x \in \{Rf,\ Rf + n_1,\ Rf + n_2,\ Rf + n_1 + n_2\}: \quad |x| = 6,\ 14,\ 12,\ 12`,
      symbols: [
        { tex: "x", key: "lights_x" },
        { tex: "Rf", key: "lights_Rf" },
        { tex: "n_1, n_2", key: "lights_n12" },
        { tex: "|x|", key: "lights_count" },
      ],
    },
    ring_seven: {
      tex: String.raw`n \not\equiv 0 \pmod 3 \ \Rightarrow\ 2^{n} = 2^{7} = 128`,
      symbols: [{ tex: "n", key: "lights_n" }],
    },
    ring_six: {
      tex: String.raw`v = (1, 1, 0, 1, 1, 0) \text{ turned}: \ 2^{\delta} = 4, \qquad 2^{\,n - \delta} = 2^{6-2} = 16`,
      symbols: [
        { tex: "v", key: "lights_v" },
        { tex: String.raw`\delta`, key: "lights_delta" },
        { tex: "n", key: "lights_n" },
      ],
    },
    nine: {
      tex: String.raw`2^{\dim \mathrm{Null}(A_9)} = 2^{8} = 256`,
      symbols: [{ tex: String.raw`\mathrm{Null}(A_9)`, key: "lights_null" }],
    },
    fifteen: {
      tex: String.raw`a(5) = 15`,
      symbols: [{ tex: "a(n)", key: "lights_a" }],
    },
  },
  conway: {
    glider: {
      tex: String.raw`v = \frac{d}{p}\, c, \qquad d = 1,\ p = 4:\ v = \tfrac{1}{4}\, c = 0.25\, c`,
      symbols: [
        { tex: "v", key: "conway_v" },
        { tex: "d", key: "conway_d" },
        { tex: "p", key: "conway_p" },
        { tex: "c", key: "conway_c" },
      ],
    },
    rpentomino: {
      tex: String.raw`N(t + 1) = N(t) = 116 \quad \forall\, t \ge t_0 = 1103`,
      symbols: [
        { tex: "N", key: "conway_N" },
        { tex: "t", key: "conway_t" },
        { tex: "t_0", key: "conway_t0" },
      ],
    },
    pi: {
      tex: String.raw`P_{t+2} = P_t \quad \forall\, t \ge t_0 = 173, \qquad N = 5 \cdot 3 + 6 \cdot 4 + 2 \cdot 8 = 55`,
      symbols: [
        { tex: "P_t", key: "conway_P" },
        { tex: "t", key: "conway_t" },
        { tex: "t_0", key: "conway_t0" },
        { tex: "N", key: "conway_N" },
      ],
    },
    pulsar: {
      tex: String.raw`P_{t+3} = P_t \quad \forall\, t \ge t_0 = 32, \qquad N = 48,\ 56,\ 72`,
      symbols: [
        { tex: "P_t", key: "conway_P" },
        { tex: "t", key: "conway_t" },
        { tex: "t_0", key: "conway_t0" },
        { tex: "N", key: "conway_N" },
      ],
    },
    gun: {
      tex: String.raw`N(t + p) = N(t) + 5, \qquad p = 30`,
      symbols: [
        { tex: "N", key: "conway_N" },
        { tex: "t", key: "conway_t" },
        { tex: "p", key: "conway_p" },
      ],
    },
    soup: {
      tex: String.raw`\rho = \frac{N}{W \cdot H} \ \longrightarrow\ \rho^{*} = 0.02872 \pm 0.00001`,
      symbols: [
        { tex: String.raw`\rho`, key: "conway_rho" },
        { tex: "N", key: "conway_N" },
        { tex: "W, H", key: "conway_WH" },
        { tex: String.raw`\rho^{*}`, key: "conway_rhostar" },
      ],
    },
  },
  mountain: {
    dry: {
      tex: String.raw`\Gamma_d = -\frac{\mathrm{d}T}{\mathrm{d}z} = \frac{g}{c_{pd}}, \qquad g = 9.8067\ \mathrm{m/s^2}, \quad c_{pd} = 1003.5\ \mathrm{J/(kg\,K)}`,
      symbols: [
        { tex: String.raw`\Gamma_d`, key: "mountain_Gd", unit: "K/m" },
        { tex: "T", key: "mountain_T", unit: "K" },
        { tex: "z", key: "mountain_z", unit: "m" },
        G,
        { tex: String.raw`c_{pd}`, key: "mountain_cpd", unit: "J/(kg·K)" },
      ],
    },
    moist: {
      tex: String.raw`\Gamma_w = g\,\frac{1 + \dfrac{H_v\,r}{R_{sd}\,T}}{c_{pd} + \dfrac{H_v^2\,r}{R_{sw}\,T^2}}, \quad r = \frac{\varepsilon\,e_s}{p - e_s}, \quad e_s = 6.1094\ \mathrm{hPa}\cdot\exp\frac{17.625\,\vartheta}{\vartheta + 243.04}`,
      symbols: [
        { tex: String.raw`\Gamma_w`, key: "mountain_Gw", unit: "K/m" },
        G,
        { tex: "H_v", key: "mountain_Hv", unit: "J/kg" },
        { tex: "r", key: "mountain_r", unit: "kg/kg" },
        { tex: String.raw`R_{sd}`, key: "mountain_Rsd", unit: "J/(kg·K)" },
        { tex: String.raw`R_{sw}`, key: "mountain_Rsw", unit: "J/(kg·K)" },
        { tex: "T", key: "mountain_T", unit: "K" },
        { tex: String.raw`c_{pd}`, key: "mountain_cpd", unit: "J/(kg·K)" },
        { tex: String.raw`\varepsilon`, key: "mountain_eps" },
        { tex: "e_s", key: "mountain_es", unit: "hPa" },
        { tex: "p", key: "mountain_p", unit: "hPa" },
        { tex: String.raw`\vartheta`, key: "mountain_theta", unit: "°C" },
      ],
    },
    cloud_base: {
      tex: String.raw`h = 125\ \tfrac{\mathrm{m}}{\mathrm{K}}\cdot(T - T_d), \qquad \gamma = \ln\frac{RH}{100} + \frac{b\,T}{c + T}, \quad T_d = \frac{c\,\gamma}{b - \gamma}`,
      symbols: [
        { tex: "h", key: "mountain_h", unit: "m" },
        { tex: "T", key: "mountain_Tg", unit: "°C" },
        { tex: "T_d", key: "mountain_Td", unit: "°C" },
        { tex: "RH", key: "mountain_RH", unit: "%" },
        { tex: String.raw`\gamma`, key: "mountain_gamma" },
        { tex: "b, c", key: "mountain_bc" },
      ],
    },
    foehn: {
      tex: String.raw`c_{pd}\,T_0 + g\,z_0 + H_v\,r_0 = c_{pd}\,T_K + g\,z_K + H_v\,r_s(T_K, p_K), \qquad \Delta T = \frac{H_v\,(r_0 - r_s)}{c_{pd}}`,
      symbols: [
        { tex: "T_0", key: "mountain_T0", unit: "°C" },
        { tex: "z_0", key: "mountain_z0", unit: "m" },
        { tex: "r_0", key: "mountain_r0", unit: "kg/kg" },
        { tex: "T_K", key: "mountain_TK", unit: "°C" },
        { tex: "z_K", key: "mountain_zK", unit: "m" },
        { tex: "p_K", key: "mountain_pK", unit: "Pa" },
        { tex: "r_s", key: "mountain_rs", unit: "kg/kg" },
        { tex: String.raw`\Delta T`, key: "mountain_dT", unit: "K" },
        { tex: "H_v", key: "mountain_Hv", unit: "J/kg" },
        { tex: String.raw`c_{pd}`, key: "mountain_cpd", unit: "J/(kg·K)" },
        G,
      ],
    },
    pressure: {
      tex: String.raw`P = P_b\,\Bigl(\frac{T_b}{T_b + L_b\,H}\Bigr)^{g_0' M_0/(R^* L_b)}`,
      symbols: [
        { tex: "P", key: "mountain_P", unit: "Pa" },
        { tex: "P_b", key: "mountain_Pb", unit: "Pa" },
        { tex: "T_b", key: "mountain_Tb", unit: "K" },
        { tex: "L_b", key: "mountain_Lb", unit: "K/m" },
        { tex: "H", key: "mountain_H", unit: "m" },
        { tex: "g_0'", key: "mountain_g0", unit: "m/s²" },
        { tex: "M_0", key: "mountain_M0", unit: "kg/kmol" },
        { tex: "R^*", key: "mountain_Rstar", unit: "J/(kmol·K)" },
      ],
    },
    alps: {
      tex: String.raw`\Delta T = T_Z - T_S = 9.8 - (-0.7) = 10.5\ \mathrm{K}, \qquad \Delta T_{\mathrm{ISA}} = 6.5\ \tfrac{\mathrm{K}}{\mathrm{km}}\cdot\Delta h`,
      symbols: [
        { tex: String.raw`\Delta T`, key: "mountain_dTm", unit: "K" },
        { tex: "T_Z", key: "mountain_Tz", unit: "°C" },
        { tex: "T_S", key: "mountain_Ts", unit: "°C" },
        { tex: String.raw`\Delta T_{\mathrm{ISA}}`, key: "mountain_dTisa", unit: "K" },
        { tex: String.raw`\Delta h`, key: "mountain_dh", unit: "km" },
      ],
    },
  },
  keys: {
    textbook: {
      tex: String.raw`K = B^a \bmod p = 10^4 \bmod 23 = 18 = 4^3 \bmod 23 = A^b \bmod p`,
      symbols: [
        { tex: "K", key: "keys_K" },
        { tex: "A, B", key: "keys_AB" },
        { tex: "a, b", key: "keys_ab" },
        { tex: "p", key: "keys_p" },
      ],
    },
    eighteen: {
      tex: String.raw`g^{18} = \left(\left(\left(g^2\right)^2\right)^2\right)^2 \cdot g^2, \qquad 4 + 1 = 5`,
      symbols: [{ tex: "g", key: "keys_g" }],
    },
    comes_round: {
      tex: String.raw`4^1 = 4, \quad 4^2 \equiv 2, \quad 4^3 \equiv 1 \pmod 7 \quad\Rightarrow\quad \operatorname{ord}_7(4) = 3`,
      symbols: [{ tex: String.raw`\operatorname{ord}_p(g)`, key: "keys_ord" }],
    },
    ten_roots: {
      tex: String.raw`\varphi(p - 1) = \varphi(22) = 10`,
      symbols: [
        { tex: String.raw`\varphi(n)`, key: "keys_phi" },
        { tex: "p", key: "keys_p" },
      ],
    },
    leaps: {
      tex: String.raw`11^x \bmod 29 = 3, \qquad x = i\,s + j = 2 \cdot 6 + 5 = 17`,
      symbols: [
        { tex: "x", key: "keys_x" },
        { tex: "s", key: "keys_s" },
        { tex: "i", key: "keys_i" },
        { tex: "j", key: "keys_j" },
      ],
    },
    two_hundred: {
      tex: String.raw`\sqrt{p} \approx 2^{n/2} = 2^{100} \approx 10^{30}`,
      symbols: [
        { tex: "p", key: "keys_p" },
        { tex: "n", key: "keys_n" },
      ],
    },
  },
  eratosthenes: {
    cleomedes: {
      tex: String.raw`U = 50\,D = 50 \cdot 5000 = 250\,000`,
      symbols: [
        { tex: "U", key: "eratosthenes_Us" },
        { tex: "D", key: "eratosthenes_Ds" },
      ],
    },
    syene: {
      tex: String.raw`s = \ell\,\tan(\varphi - \varepsilon), \qquad \varepsilon = 23.44^\circ + 22.39 \cdot 46.8'' = 23.73^\circ`,
      symbols: [
        { tex: "s", key: "eratosthenes_s", unit: "m" },
        { tex: String.raw`\ell`, key: "eratosthenes_l", unit: "m" },
        { tex: String.raw`\varphi`, key: "eratosthenes_phi", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "eratosthenes_eps", unit: "°" },
      ],
    },
    ground: {
      tex: String.raw`D = m(\varphi_2) - m(\varphi_1), \quad m(\varphi) = 111\,132.95255\,\varphi - 16\,038.509\,\sin 2\varphi + 16.833\,\sin 4\varphi - 0.022\,\sin 6\varphi + \ldots`,
      symbols: [
        { tex: "D", key: "eratosthenes_D", unit: "m" },
        { tex: String.raw`m(\varphi)`, key: "eratosthenes_m", unit: "m" },
        { tex: String.raw`\varphi`, key: "eratosthenes_phi", unit: "°" },
      ],
    },
    crow: {
      tex: String.raw`d = R\,\arccos\left(\sin\varphi_1\sin\varphi_2 + \cos\varphi_1\cos\varphi_2\cos\Delta\lambda\right)`,
      symbols: [
        { tex: "d", key: "eratosthenes_d", unit: "m" },
        { tex: "R", key: "eratosthenes_R", unit: "m" },
        { tex: String.raw`\varphi_1, \varphi_2`, key: "eratosthenes_phi", unit: "°" },
        { tex: String.raw`\Delta\lambda`, key: "eratosthenes_dl", unit: "°" },
      ],
    },
    disc: {
      tex: String.raw`H = \frac{D}{\tan z_2 - \tan z_1} = \frac{797.86\ \text{km}}{\tan 7.2^\circ - \tan 0^\circ}`,
      symbols: [
        { tex: "H", key: "eratosthenes_H", unit: "m" },
        { tex: "D", key: "eratosthenes_D", unit: "m" },
        { tex: "z_1, z_2", key: "eratosthenes_z", unit: "°" },
      ],
    },
    meridian: {
      tex: String.raw`U = 2\pi\,M_r = 2\pi \cdot 6\,367\,449.146\ \text{m}`,
      symbols: [
        { tex: "U", key: "eratosthenes_U", unit: "m" },
        { tex: "M_r", key: "eratosthenes_R", unit: "m" },
      ],
    },
  },
  dose: {
    plasma: {
      tex: String.raw`c(t) = \sum_i \frac{F\,D}{V}\,\frac{k_a}{k_a - k_e}\left(e^{-k_e (t - t_i)} - e^{-k_a (t - t_i)}\right)`,
      symbols: [
        { tex: "c", key: "dose_c", unit: "mg/L" },
        { tex: "F", key: "dose_F" },
        { tex: "D", key: "dose_D", unit: "mg" },
        { tex: "V", key: "dose_V", unit: "L" },
        { tex: "k_a", key: "dose_ka", unit: "1/h" },
        { tex: "k_e", key: "dose_ke", unit: "1/h" },
        { tex: "t_i", key: "dose_ti", unit: "h" },
      ],
    },
    peak: {
      tex: String.raw`t_{\max} = \frac{\ln(k_a/k_e)}{k_a - k_e}`,
      symbols: [
        { tex: String.raw`t_{\max}`, key: "dose_tmax", unit: "h" },
        { tex: "k_a", key: "dose_ka", unit: "1/h" },
        { tex: "k_e", key: "dose_ke", unit: "1/h" },
      ],
    },
    cmax: {
      tex: String.raw`c_{\max} = \frac{F\,D}{V}\,e^{-k_e\,t_{\max}}`,
      symbols: [
        { tex: String.raw`c_{\max}`, key: "dose_cmax", unit: "mg/L" },
        { tex: "F", key: "dose_F" },
        { tex: "D", key: "dose_D", unit: "mg" },
        { tex: "V", key: "dose_V", unit: "L" },
        { tex: String.raw`t_{\max}`, key: "dose_tmax", unit: "h" },
      ],
    },
    bedtime: {
      tex: String.raw`m = F\,D \cdot 2^{-\Delta t/t_{1/2}}`,
      symbols: [
        { tex: "m", key: "dose_m", unit: "mg" },
        { tex: "D", key: "dose_D", unit: "mg" },
        { tex: String.raw`\Delta t`, key: "dose_dt", unit: "h" },
        { tex: "t_{1/2}", key: "dose_thalf", unit: "h" },
      ],
    },
    smoker: {
      tex: String.raw`\frac{m_r}{m_n} = \frac{2^{-\Delta t/t_r}}{2^{-\Delta t/t_n}} = 2^{\Delta t\left(\frac{1}{t_n} - \frac{1}{t_r}\right)}`,
      symbols: [
        { tex: "m_r, m_n", key: "dose_mrn", unit: "mg" },
        { tex: "t_r, t_n", key: "dose_trn", unit: "h" },
        { tex: String.raw`\Delta t`, key: "dose_dt", unit: "h" },
      ],
    },
    repeats: {
      tex: String.raw`\sum_{k \ge 0} q^k = \frac{1}{1 - q}, \qquad q = 2^{-24\,\text{h}/t_{1/2}}`,
      symbols: [
        { tex: "q", key: "dose_q" },
        { tex: "k", key: "dose_k" },
        { tex: "t_{1/2}", key: "dose_thalf", unit: "h" },
      ],
    },
  },
  sleep: {
    sleepiest: {
      tex: String.raw`M(t) = S(t) - H(t) \ \to\ \max, \qquad 5 \le t \le 7`,
      symbols: [
        { tex: "M", key: "sleep_M" },
        { tex: "S", key: "sleep_S" },
        { tex: "H", key: "sleep_H" },
        { tex: "t", key: "sleep_hour", unit: "h" },
      ],
    },
    morning: {
      tex: String.raw`\frac{D(24\,\text{h})}{D(16\,\text{h})} \approx \frac{1}{2}`,
      symbols: [{ tex: "D", key: "sleep_D", unit: "h" }],
    },
    evening: {
      tex: String.raw`D(36\,\text{h}) = \frac{672\,\text{min}}{60\,\text{min/h}}`,
      symbols: [{ tex: "D", key: "sleep_D", unit: "h" }],
    },
    engineers: {
      tex: String.raw`D_{\text{N}} - D_{\text{T}} = 3.3\ \text{h}`,
      symbols: [
        { tex: String.raw`D_{\text{N}}`, key: "sleep_DN", unit: "h" },
        { tex: String.raw`D_{\text{T}}`, key: "sleep_DT", unit: "h" },
      ],
    },
    clockless: {
      tex: String.raw`T = 18.18\,\ln\frac{1 - 0.17}{1 - 0.67} + 4.2\,\ln\frac{0.67}{0.17}`,
      symbols: [{ tex: "T", key: "sleep_T", unit: "h" }],
    },
    usual: {
      tex: String.raw`L(w) = H(b)\,e^{-(w-b)/\tau_s}, \qquad 1 - H(b) = \bigl(1 - L(w)\bigr)\,e^{-(24\,\text{h}-w+b)/\tau_w}`,
      symbols: [
        { tex: "b, w", key: "sleep_bw", unit: "h" },
        { tex: "H, L", key: "sleep_HL" },
        { tex: String.raw`\tau_w, \tau_s`, key: "sleep_taus", unit: "h" },
      ],
    },
  },
  yeast: {
    pearl: {
      tex: String.raw`N(10) = \frac{K}{1 + e^{4.1896 - 0.5355 \cdot 10}}, \qquad K = 665`,
      symbols: [
        { tex: "N(10)", key: "yeast_N10" },
        { tex: "K", key: "yeast_K" },
      ],
    },
    steepest: {
      tex: String.raw`C_8 - C_7 = 350.7 - 257.3 \approx N(8) - N(7)`,
      symbols: [
        { tex: "C_7, C_8", key: "yeast_C78" },
        { tex: "N(7), N(8)", key: "yeast_N78" },
      ],
    },
    doubling: {
      tex: String.raw`t_2 = \frac{\ln 2}{r}`,
      symbols: [
        { tex: "t_2", key: "yeast_t2", unit: "h" },
        { tex: "r", key: "yeast_r", unit: "1/h" },
      ],
    },
    fastest: {
      tex: String.raw`H_{\max} = \frac{K\,r}{4}`,
      symbols: [
        { tex: String.raw`H_{\max}`, key: "yeast_Hmax", unit: "1/h" },
        { tex: "K", key: "yeast_K" },
        { tex: "r", key: "yeast_r", unit: "1/h" },
      ],
    },
    settles: {
      tex: String.raw`r\,N\left(1 - \frac{N}{K}\right) = H \ \Rightarrow\ N_+ = \frac{K}{2}\left(1 + \sqrt{1 - \frac{4H}{r\,K}}\right)`,
      symbols: [
        { tex: "N", key: "yeast_N" },
        { tex: "N_+", key: "yeast_Nplus" },
        { tex: "H", key: "yeast_H", unit: "1/h" },
        { tex: "K", key: "yeast_K" },
        { tex: "r", key: "yeast_r", unit: "1/h" },
      ],
    },
    emptied: {
      tex: String.raw`t_0 = 18 + \int_0^{N_{18}} \frac{\mathrm{d}N}{H - r\,N\,(1 - N/K)}`,
      symbols: [
        { tex: "t_0", key: "yeast_t0", unit: "h" },
        { tex: "N_{18}", key: "yeast_N18" },
        { tex: "N", key: "yeast_N" },
        { tex: "H", key: "yeast_H", unit: "1/h" },
        { tex: "K", key: "yeast_K" },
        { tex: "r", key: "yeast_r", unit: "1/h" },
      ],
    },
  },
  parallax: {
    bessel: {
      tex: String.raw`d = \frac{1\ \text{au}}{\tan p} = \frac{1\ \text{au}}{\tan 0.3136''}`,
      symbols: [
        { tex: "d", key: "parallax_d", unit: "ly" },
        { tex: "p", key: "parallax_p", unit: "″" },
      ],
    },
    proxima: {
      tex: String.raw`d = \frac{1\ \text{au}}{\tan p} = \frac{1\ \text{au}}{\tan 0.768064''}`,
      symbols: [
        { tex: "d", key: "parallax_d", unit: "ly" },
        { tex: "p", key: "parallax_p", unit: "″" },
      ],
    },
    barnard: {
      tex: String.raw`v = \mu\,d = \frac{\mu}{\tan p}\ \text{au}`,
      symbols: [
        { tex: "v", key: "parallax_v", unit: "km/s" },
        { tex: String.raw`\mu`, key: "parallax_mu", unit: "rad/a" },
        { tex: "d", key: "parallax_d", unit: "km" },
        { tex: "p", key: "parallax_p", unit: "″" },
      ],
    },
    ellipse: {
      tex: String.raw`b = 2p\,\sin\beta, \qquad \sin\beta = \cos\varepsilon\,\sin\delta - \sin\varepsilon\,\cos\delta\,\sin\alpha`,
      symbols: [
        { tex: "b", key: "parallax_b", unit: "″" },
        { tex: "p", key: "parallax_p", unit: "″" },
        { tex: String.raw`\beta`, key: "parallax_beta", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "parallax_eps", unit: "°" },
        { tex: String.raw`\alpha, \delta`, key: "parallax_place", unit: "°" },
      ],
    },
    reach: {
      tex: String.raw`d_{10} = \frac{1\ \text{au}}{\tan(10\,e)}, \qquad e = 0.00097''`,
      symbols: [
        { tex: "d_{10}", key: "parallax_d10", unit: "ly" },
        { tex: "e", key: "parallax_e", unit: "″" },
      ],
    },
    tycho: {
      tex: String.raw`d_T = 700\,a_S = 700 \cdot 9.5826\ \text{au}, \qquad d_{\min} = \frac{1\ \text{au}}{\tan(p + e)}`,
      symbols: [
        { tex: "d_T", key: "parallax_dT", unit: "ly" },
        { tex: "a_S", key: "parallax_aS", unit: "au" },
        { tex: String.raw`d_{\min}`, key: "parallax_dmin", unit: "ly" },
        { tex: "p", key: "parallax_p", unit: "″" },
        { tex: "e", key: "parallax_e", unit: "″" },
      ],
    },
  },
  surfer: {
    eleven: {
      tex: String.raw`x_B = \frac{222\,822\,800}{579\,662\,461}`,
      symbols: [{ tex: "x_B", key: "surfer_xB", unit: "%" }],
    },
    half: {
      tex: String.raw`x_E = \frac{12\,(4 d^2 - 3 d - 1)}{7 d^4 + 28 d^2 + 12 d - 132}`,
      symbols: [
        { tex: "x_E", key: "surfer_xE", unit: "%" },
        { tex: "d", key: "surfer_d" },
      ],
    },
    three: {
      tex: String.raw`x_A = x_C, \quad x_B = \tfrac12 x_A, \quad x_C = \tfrac12 x_A + x_B, \quad x_A + x_B + x_C = 1`,
      symbols: [{ tex: "x_A, x_B, x_C", key: "surfer_xABC", unit: "%" }],
    },
    farm: {
      tex: String.raw`y = \frac{x}{1 - d^2} + \frac{d}{1 + d} \cdot \frac{m}{N}, \qquad x = \frac{1 - d^6}{N}`,
      symbols: [
        { tex: "y", key: "surfer_y", unit: "%" },
        { tex: "x", key: "surfer_x" },
        { tex: "d", key: "surfer_d" },
        { tex: "m", key: "surfer_m" },
        { tex: "N", key: "surfer_N" },
      ],
    },
    rate: {
      tex: String.raw`\frac{e_{k+1}}{e_k} \to |\lambda_2| = d`,
      symbols: [
        { tex: "e_k", key: "surfer_e" },
        { tex: String.raw`\lambda_2`, key: "surfer_lambda" },
        { tex: "d", key: "surfer_d" },
      ],
    },
    run: {
      tex: String.raw`\frac{n_B}{n} \approx x_B`,
      symbols: [
        { tex: "n_B", key: "surfer_nB" },
        { tex: "n", key: "surfer_n" },
        { tex: "x_B", key: "surfer_xB", unit: "%" },
      ],
    },
  },
  drift: {
    four: {
      tex: String.raw`b_1 = 1 - \frac{2}{16} = \frac{14}{16}`,
      symbols: [{ tex: "b_1", key: "drift_b1", unit: "%" }],
    },
    spread: {
      tex: String.raw`\sigma^2 = x_0\,(1 - x_0)\left[1 - \left(1 - \frac{1}{2N}\right)^{g}\right]`,
      symbols: [
        { tex: String.raw`\sigma^2`, key: "drift_sigma2" },
        { tex: "x_0", key: "drift_x0" },
        { tex: "N", key: "drift_N" },
        { tex: "g", key: "drift_g" },
      ],
    },
    buri: {
      tex: String.raw`B_{19} = 107 - 30 - 28 \approx 107\,b_{19}`,
      symbols: [
        { tex: "B_{19}", key: "drift_B19" },
        { tex: "b_{19}", key: "drift_b19" },
      ],
    },
    fifth: {
      tex: String.raw`P = x_0 = \frac{4}{20}`,
      symbols: [
        { tex: "P", key: "drift_P", unit: "%" },
        { tex: "x_0", key: "drift_x0" },
      ],
    },
    newcomer: {
      tex: String.raw`T = 4N = 4 \cdot 50`,
      symbols: [
        { tex: "T", key: "drift_T" },
        { tex: "N", key: "drift_N" },
      ],
    },
    half: {
      tex: String.raw`T = -\frac{4N\,(1 - x_0)\,\ln(1 - x_0)}{x_0} = 64\,\ln 2`,
      symbols: [
        { tex: "T", key: "drift_T" },
        { tex: "N", key: "drift_N" },
        { tex: "x_0", key: "drift_x0" },
      ],
    },
  },
  salesman: {
    burma: {
      tex: String.raw`L = \sum_{k=1}^{14} d_k, \qquad d_k = \left\lfloor R\,\alpha_k + 1 \right\rfloor`,
      symbols: [
        { tex: "L", key: "salesman_L", unit: "km" },
        { tex: "d_k", key: "salesman_dk", unit: "km" },
        { tex: "R", key: "salesman_R" },
        { tex: String.raw`\alpha_k`, key: "salesman_alpha", unit: "rad" },
      ],
    },
    tours: {
      tex: String.raw`Z = \frac{(n - 1)!}{2} = \frac{9!}{2} = 181\,440`,
      symbols: [
        { tex: "Z", key: "salesman_Z" },
        { tex: "n", key: "salesman_n" },
      ],
    },
    nearest: {
      tex: String.raw`q = \frac{\overline{L}}{L_\mathrm{HK}} - 1, \qquad \frac{L_\mathrm{HK}}{\sqrt{n A}} = 0.70805 + \frac{0.52229}{\sqrt{n}} + \frac{1.31572}{n} - \frac{3.07474}{n\sqrt{n}}`,
      symbols: [
        { tex: "q", key: "salesman_q", unit: "%" },
        { tex: String.raw`\overline{L}`, key: "salesman_Lbar", unit: "km" },
        { tex: String.raw`L_\mathrm{HK}`, key: "salesman_LHK", unit: "km" },
        { tex: "n", key: "salesman_n" },
        { tex: "A", key: "salesman_A", unit: "km²" },
      ],
    },
    steps: {
      tex: String.raw`S = (n - 1)(n - 2) \cdot 2^{\,n-3} = 11 \cdot 10 \cdot 2^9`,
      symbols: [
        { tex: "S", key: "salesman_S" },
        { tex: "n", key: "salesman_n" },
      ],
    },
    mean: {
      tex: String.raw`\overline{L} = \frac{2}{n - 1} \sum_{i < j} d_{ij}`,
      symbols: [
        { tex: String.raw`\overline{L}`, key: "salesman_mean", unit: "km" },
        { tex: "n", key: "salesman_n" },
        { tex: "d_{ij}", key: "salesman_dij", unit: "km" },
      ],
    },
    ring: {
      tex: String.raw`L = 2 n r \sin\frac{\pi}{n}`,
      symbols: [
        { tex: "L", key: "salesman_L", unit: "km" },
        { tex: "n", key: "salesman_n" },
        { tex: "r", key: "salesman_r", unit: "km" },
      ],
    },
  },
  sunflower: {
    golden: {
      tex: String.raw`\alpha = 360^\circ \left(1 - \frac{1}{\varphi}\right) = 180^\circ \left(3 - \sqrt{5}\right)`,
      symbols: [
        { tex: String.raw`\alpha`, key: "sunflower_alpha", unit: "°" },
        { tex: String.raw`\varphi`, key: "sunflower_phi" },
      ],
    },
    rim: {
      tex: String.raw`Z = 34 + 55`,
      symbols: [{ tex: "Z", key: "sunflower_Z" }],
    },
    lucas: {
      tex: String.raw`Z = L_8 + L_9 = L_{10}, \qquad L_{k+1} = L_k + L_{k-1}, \quad L_1 = 1, \; L_2 = 3`,
      symbols: [
        { tex: "Z", key: "sunflower_Z" },
        { tex: "L_k", key: "sunflower_Lk" },
      ],
    },
    even: {
      tex: String.raw`\frac{d}{d_0} = \sqrt{\frac{2\pi / \sqrt{5}}{2\pi / \sqrt{3}}} = \sqrt[4]{\frac{3}{5}}`,
      symbols: [
        { tex: "d", key: "sunflower_d" },
        { tex: "d_0", key: "sunflower_d0" },
      ],
    },
    spokes: {
      tex: String.raw`\frac{d}{d_0} = \sqrt{\frac{193 + 172 - 2 \sqrt{193 \cdot 172}\,\cos(21 \cdot 137.3^\circ)}{2\pi / \sqrt{3}}}`,
      symbols: [
        { tex: "d", key: "sunflower_d" },
        { tex: "d_0", key: "sunflower_d0" },
      ],
    },
    found: {
      tex: String.raw`E(\psi) = \sum_k \frac{1}{d_k^3} \to \min`,
      symbols: [
        { tex: "E", key: "sunflower_E" },
        { tex: String.raw`\psi`, key: "sunflower_psi", unit: "°" },
        { tex: "d_k", key: "sunflower_dk" },
      ],
    },
  },
  tsunami: {
    speed: {
      tex: String.raw`c = \sqrt{g\,h} = \sqrt{9.81 \cdot 4600}`,
      symbols: [
        { tex: "c", key: "tsunami_c", unit: "m/s" },
        { tex: "g", key: "tsunami_g", unit: "m/s²" },
        { tex: "h", key: "tsunami_h", unit: "m" },
      ],
    },
    green: {
      tex: String.raw`\frac{a_2}{a_1} = \left(\frac{h_1}{h_2}\right)^{1/4} = 16^{1/4} = 2`,
      symbols: [
        { tex: "a_1, a_2", key: "tsunami_a12", unit: "m" },
        { tex: "h_1, h_2", key: "tsunami_h12", unit: "m" },
      ],
    },
    edge: {
      tex: String.raw`\frac{a_2}{a_1} = \frac{2\sqrt{h_1}}{\sqrt{h_1} + \sqrt{h_2}} = \frac{2 \cdot 4}{4 + 1}`,
      symbols: [
        { tex: "a_1, a_2", key: "tsunami_a12", unit: "m" },
        { tex: "h_1, h_2", key: "tsunami_h12", unit: "m" },
      ],
    },
    long: {
      tex: String.raw`c = \frac{\omega}{k}, \qquad \omega^2 = g\,k \tanh(k\,h)`,
      symbols: [
        { tex: "c", key: "tsunami_c", unit: "m/s" },
        { tex: String.raw`\omega`, key: "tsunami_omega", unit: "1/s" },
        { tex: "k", key: "tsunami_k", unit: "1/m" },
        { tex: "g", key: "tsunami_g", unit: "m/s²" },
        { tex: "h", key: "tsunami_h", unit: "m" },
      ],
    },
    current: {
      tex: String.raw`u = a_1 \left(\frac{h_1}{h_2}\right)^{1/4} \sqrt{\frac{g}{h_2}}`,
      symbols: [
        { tex: "u", key: "tsunami_u", unit: "m/s" },
        { tex: "a_1", key: "tsunami_a1", unit: "m" },
        { tex: "h_1, h_2", key: "tsunami_h12", unit: "m" },
        { tex: "g", key: "tsunami_g", unit: "m/s²" },
      ],
    },
    hilo: {
      tex: String.raw`t = \frac{D}{\sqrt{g\,h}}, \qquad \cos\frac{D}{R} = \sin\varphi_1 \sin\varphi_2 + \cos\varphi_1 \cos\varphi_2 \cos\Delta\lambda`,
      symbols: [
        { tex: "t", key: "tsunami_t", unit: "h" },
        { tex: "D", key: "tsunami_D", unit: "km" },
        { tex: "g", key: "tsunami_g", unit: "m/s²" },
        { tex: "h", key: "tsunami_h", unit: "m" },
        { tex: "R", key: "tsunami_R", unit: "km" },
        { tex: String.raw`\varphi_1, \varphi_2`, key: "tsunami_phi", unit: "°" },
        { tex: String.raw`\Delta\lambda`, key: "tsunami_dlambda", unit: "°" },
      ],
    },
  },
  perceptron: {
    iris: {
      tex: String.raw`w_2 = \eta \sum_k y_k\, x_{2,k}`,
      symbols: [
        { tex: "w_2", key: "perceptron_w2", unit: "1/cm" },
        { tex: String.raw`\eta`, key: "perceptron_eta" },
        { tex: "y_k", key: "perceptron_yk" },
        { tex: "x_{2,k}", key: "perceptron_x2k", unit: "cm" },
      ],
    },
    corners: {
      tex: String.raw`Z = 2^4 - 2 = 14`,
      symbols: [{ tex: "Z", key: "perceptron_Z" }],
    },
    colourings: {
      tex: String.raw`Z = 2 \sum_{k=0}^{2} \binom{n - 1}{k} = 2\,(1 + 5 + 10) = 32`,
      symbols: [
        { tex: "Z", key: "perceptron_Z" },
        { tex: "n", key: "perceptron_n" },
        { tex: String.raw`\binom{n - 1}{k}`, key: "perceptron_binom" },
      ],
    },
    pair: {
      tex: String.raw`k \le \left( \frac{R}{\gamma} \right)^{\!2} = \left( \frac{\sqrt{1^2 + 1^2}}{1} \right)^{\!2} = 2`,
      symbols: [
        { tex: "k", key: "perceptron_k" },
        { tex: "R", key: "perceptron_R" },
        { tex: String.raw`\gamma`, key: "perceptron_gamma" },
      ],
    },
    push: {
      tex: String.raw`y\, \Delta s = \eta \left( x_1^2 + x_2^2 + 1 \right)`,
      symbols: [
        { tex: "y", key: "perceptron_y" },
        { tex: String.raw`\Delta s`, key: "perceptron_ds" },
        { tex: String.raw`\eta`, key: "perceptron_eta" },
        { tex: "x_1, x_2", key: "perceptron_x" },
      ],
    },
    layers: {
      tex: String.raw`A \oplus B = (A \lor B) \land \lnot (A \land B)`,
      symbols: [
        { tex: "A, B", key: "perceptron_AB" },
        { tex: String.raw`\oplus`, key: "perceptron_xor" },
        { tex: String.raw`\lor, \land, \lnot`, key: "perceptron_gates" },
      ],
    },
  },
  oxygen: {
    venous: {
      tex: String.raw`S = \frac{p^3 + 150\,p}{p^3 + 150\,p + 23\,400}, \qquad p = 40`,
      symbols: [
        { tex: "S", key: "oxygen_S", unit: "%" },
        { tex: "p", key: "oxygen_p", unit: "mmHg" },
      ],
    },
    muscle: {
      tex: String.raw`S = \frac{p^3 + 150\,p}{p^3 + 150\,p + 23\,400}, \qquad p = 20`,
      symbols: [
        { tex: "S", key: "oxygen_S", unit: "%" },
        { tex: "p", key: "oxygen_p", unit: "mmHg" },
      ],
    },
    given: {
      tex: String.raw`\Delta C = 1.34 \cdot 150 \cdot \bigl(S(p_L) - S(p_G)\bigr)`,
      symbols: [
        { tex: String.raw`\Delta C`, key: "oxygen_dC", unit: "ml/l" },
        { tex: "S(p)", key: "oxygen_S" },
        { tex: "p_L", key: "oxygen_pL", unit: "mmHg" },
        { tex: "p_G", key: "oxygen_pG", unit: "mmHg" },
      ],
    },
    summit: {
      tex: String.raw`p_L = 0.21\,(p_0 - 47) - p_{\mathrm{CO_2}}\left(0.21 + \frac{0.79}{R}\right)`,
      symbols: [
        { tex: "p_L", key: "oxygen_pL", unit: "mmHg" },
        { tex: "p_0", key: "oxygen_p0", unit: "mmHg" },
        { tex: String.raw`p_{\mathrm{CO_2}}`, key: "oxygen_pCO2", unit: "mmHg" },
        { tex: "R", key: "oxygen_R" },
      ],
    },
    acid: {
      tex: String.raw`p_{50}' = p_{50} \cdot 10^{\,0.48\,(7.4 - \mathrm{pH})}`,
      symbols: [
        { tex: "p_{50}'", key: "oxygen_p50s", unit: "mmHg" },
        { tex: "p_{50}", key: "oxygen_p50", unit: "mmHg" },
        { tex: String.raw`\mathrm{pH}`, key: "oxygen_pH" },
      ],
    },
    best: {
      tex: String.raw`\Delta C_{\max} = 1.34 \cdot 150 \cdot \tanh\left(\frac{n}{4}\,\ln\frac{p_L}{p_G}\right), \qquad p_{50} = \sqrt{p_L\,p_G}`,
      symbols: [
        { tex: String.raw`\Delta C_{\max}`, key: "oxygen_dCmax", unit: "ml/l" },
        { tex: "n", key: "oxygen_n" },
        { tex: "p_L", key: "oxygen_pL", unit: "mmHg" },
        { tex: "p_G", key: "oxygen_pG", unit: "mmHg" },
        { tex: "p_{50}", key: "oxygen_p50", unit: "mmHg" },
      ],
    },
  },
  glacier: {
    slab: {
      tex: String.raw`u_0 = \frac{2A}{4}\,(\rho\,g\,\sin\alpha)^3\,H^4`,
      symbols: [
        { tex: "u_0", key: "glacier_u0", unit: "m/a" },
        { tex: "A", key: "glacier_A", unit: "1/(s·Pa³)" },
        { tex: String.raw`\rho`, key: "glacier_rho", unit: "kg/m³" },
        { tex: "g", key: "glacier_g", unit: "m/s²" },
        { tex: String.raw`\alpha`, key: "glacier_alpha", unit: "°" },
        { tex: "H", key: "glacier_H", unit: "m" },
      ],
    },
    valley: {
      tex: String.raw`\frac{u_{f=1/2}}{u_{f=1}} = \left(\frac{1}{2}\right)^3 = \frac{1/32}{1/4} = 12.5\,\%`,
      symbols: [{ tex: String.raw`u_{f=1/2},\ u_{f=1}`, key: "glacier_uf", unit: "m/a" }],
    },
    thinner: {
      tex: String.raw`1 - \frac{u_2}{u_1} = 1 - \left(\frac{H_2}{H_1}\right)^4 = 1 - 0.9^4`,
      symbols: [
        { tex: "u_1, u_2", key: "glacier_u12", unit: "m/a" },
        { tex: "H_1, H_2", key: "glacier_H12", unit: "m" },
      ],
    },
    cold: {
      tex: String.raw`\frac{u_{-5}}{u_0} = \frac{A_{-5}}{A_0} = \frac{9.3}{24}`,
      symbols: [
        { tex: "u_{-5}, u_0", key: "glacier_u5", unit: "m/a" },
        { tex: "A_{-5}, A_0", key: "glacier_A5", unit: "1/(s·Pa³)" },
      ],
    },
    tube: {
      tex: String.raw`1 - \frac{u(d)}{u_0} = \left(\frac{d}{H}\right)^4 = \left(\frac{50}{137}\right)^4`,
      symbols: [
        { tex: "u(d)", key: "glacier_ud", unit: "m/a" },
        { tex: "u_0", key: "glacier_u0", unit: "m/a" },
        { tex: "d", key: "glacier_d", unit: "m" },
        { tex: "H", key: "glacier_H", unit: "m" },
      ],
    },
    aletsch: {
      tex: String.raw`u_0 = \frac{1}{1 - s} \cdot \frac{2A}{4}\,(f\,\rho\,g\,\sin\alpha)^3\,H^4`,
      symbols: [
        { tex: "u_0", key: "glacier_u0", unit: "m/a" },
        { tex: "s", key: "glacier_s" },
        { tex: "A", key: "glacier_A", unit: "1/(s·Pa³)" },
        { tex: "f", key: "glacier_f" },
        { tex: String.raw`\rho`, key: "glacier_rho", unit: "kg/m³" },
        { tex: "g", key: "glacier_g", unit: "m/s²" },
        { tex: String.raw`\alpha`, key: "glacier_alpha", unit: "°" },
        { tex: "H", key: "glacier_H", unit: "m" },
      ],
    },
  },
  carbon: {
    half: {
      tex: String.raw`F = e^{-t / 8033\,\mathrm{a}}`,
      symbols: [
        { tex: "F", key: "carbon_F" },
        { tex: "t", key: "carbon_t", unit: "a" },
      ],
    },
    atoms: {
      tex: String.raw`n = 1.2 \cdot 10^{-12} \cdot \frac{N_\mathrm{A}}{M}\,m`,
      symbols: [
        { tex: "n", key: "carbon_n" },
        { tex: String.raw`N_\mathrm{A}`, key: "carbon_NA", unit: "1/mol" },
        { tex: "M", key: "carbon_M", unit: "g/mol" },
        { tex: "m", key: "carbon_m", unit: "g" },
      ],
    },
    scatter: {
      tex: String.raw`\sigma_t = 8033\,\mathrm{a} \cdot 0.0019 \cdot \sqrt{1.3407}`,
      symbols: [{ tex: String.raw`\sigma_t`, key: "carbon_st", unit: "a" }],
    },
    limit: {
      tex: String.raw`t_\mathrm{max} = 8033\,\mathrm{a} \cdot \ln\frac{r\,\sqrt{T}}{2\,\sqrt{2\,b}}`,
      symbols: [
        { tex: String.raw`t_\mathrm{max}`, key: "carbon_tmax", unit: "a" },
        { tex: "r", key: "carbon_r", unit: "1/min" },
        { tex: "T", key: "carbon_T", unit: "min" },
        { tex: "b", key: "carbon_b", unit: "1/min" },
      ],
    },
    contamination: {
      tex: String.raw`\Delta t = 8033\,\mathrm{a} \cdot \ln\frac{F\,(1 - c) + c}{F}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "carbon_dt", unit: "a" },
        { tex: "F", key: "carbon_F" },
        { tex: "c", key: "carbon_c" },
      ],
    },
    iceman: {
      tex: String.raw`p(J) \propto \exp\left(-\frac{\left(t - t_J\right)^2}{2\left(\sigma_t^2 + \sigma_J^2\right)}\right)`,
      symbols: [
        { tex: "p(J)", key: "carbon_p" },
        { tex: "J", key: "carbon_J" },
        { tex: "t", key: "carbon_t", unit: "a" },
        { tex: "t_J", key: "carbon_tJ", unit: "a" },
        { tex: String.raw`\sigma_t`, key: "carbon_st", unit: "a" },
        { tex: String.raw`\sigma_J`, key: "carbon_sJ", unit: "a" },
      ],
    },
  },
  iceberg: {
    nine_tenths: {
      tex: String.raw`\frac{b}{h + b} = \frac{\rho}{\rho_\mathrm{u}} = \frac{920}{1025}`,
      symbols: [
        { tex: "b/(h + b)", key: "iceberg_part" },
        { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
        { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
      ],
    },
    tibet: {
      tex: String.raw`D = h + t + b, \qquad b = h\,\frac{\rho}{\rho_\mathrm{u} - \rho} = 5\ \mathrm{km} \cdot \frac{2800}{300}`,
      symbols: [
        { tex: "D", key: "iceberg_D", unit: "km" },
        { tex: "h", key: "iceberg_h", unit: "km" },
        { tex: "t", key: "iceberg_t", unit: "km" },
        { tex: "b", key: "iceberg_b", unit: "km" },
        { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
        { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
      ],
    },
    slice: {
      tex: String.raw`\Delta h = e\left(1 - \frac{\rho}{\rho_\mathrm{u}}\right) = 1\ \mathrm{km} \cdot \frac{1}{6}`,
      symbols: [
        { tex: String.raw`\Delta h`, key: "iceberg_dh", unit: "km" },
        { tex: "e", key: "iceberg_e", unit: "km" },
        { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
        { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
      ],
    },
    alps: {
      tex: String.raw`b = h\,\frac{\rho}{\rho_\mathrm{u} - \rho} = 2 \cdot 2.5\ \mathrm{km} \cdot 5`,
      symbols: [
        { tex: "b", key: "iceberg_b", unit: "km" },
        { tex: "h", key: "iceberg_h", unit: "km" },
        { tex: String.raw`\rho`, key: "iceberg_rho", unit: "kg/m³" },
        { tex: String.raw`\rho_\mathrm{u}`, key: "iceberg_rhou", unit: "kg/m³" },
      ],
    },
    clock: {
      tex: String.raw`\tau = \frac{4\pi\,\eta}{\rho_\mathrm{M}\,g\,\lambda}`,
      symbols: [
        { tex: String.raw`\tau`, key: "iceberg_tau", unit: "a" },
        { tex: String.raw`\eta`, key: "iceberg_eta", unit: "Pa·s" },
        { tex: String.raw`\rho_\mathrm{M}`, key: "iceberg_rhom", unit: "kg/m³" },
        { tex: "g", key: "iceberg_g", unit: "m/s²" },
        { tex: String.raw`\lambda`, key: "iceberg_lambda", unit: "m" },
      ],
    },
    bothnia: {
      tex: String.raw`v = \frac{H\,\rho_\mathrm{E}}{\rho_\mathrm{M}\,\tau}\,e^{-T/\tau}`,
      symbols: [
        { tex: "v", key: "iceberg_v", unit: "mm/a" },
        { tex: "H", key: "iceberg_H", unit: "m" },
        { tex: String.raw`\rho_\mathrm{E}`, key: "iceberg_rhoe", unit: "kg/m³" },
        { tex: String.raw`\rho_\mathrm{M}`, key: "iceberg_rhom", unit: "kg/m³" },
        { tex: String.raw`\tau`, key: "iceberg_tau", unit: "a" },
        { tex: "T", key: "iceberg_T", unit: "a" },
      ],
    },
  },
  adder: {
    leibniz: {
      tex: String.raw`101_2 + 1011_2 = 10000_2 = 2^4`,
      symbols: [{ tex: String.raw`\ldots_2`, key: "adder_two" }],
    },
    shannon: {
      tex: String.raw`s = a \oplus b \oplus c, \qquad c' = \begin{cases} 1 & a + b + c \ge 2 \\ 0 & \text{else} \end{cases}`,
      symbols: [
        { tex: "a, b, c", key: "adder_abc" },
        { tex: "s", key: "adder_s" },
        { tex: "c'", key: "adder_c1" },
      ],
    },
    nine_nand: {
      tex: String.raw`a \mathbin{\overline{\wedge}} b = 1 - a\,b, \qquad 4 + 4 + 1 = 9`,
      symbols: [
        { tex: "a, b", key: "adder_wires" },
        { tex: String.raw`\overline{\wedge}`, key: "adder_nand" },
      ],
    },
    sixty_five: {
      tex: String.raw`T_n = 3 + 2\,(n - 1), \qquad T_{32} = 3 + 31 \cdot 2 = 65`,
      symbols: [
        { tex: "T_n", key: "adder_T" },
        { tex: "n", key: "adder_n" },
      ],
    },
    minus_one: {
      tex: String.raw`1111_2 = -2^3 + 2^2 + 2^1 + 2^0 = -1, \qquad -1 + 3 = 2`,
      symbols: [{ tex: String.raw`\ldots_2`, key: "adder_two" }],
    },
    average: {
      tex: String.raw`a_n = \sum_{v=1}^{n} p_n(v), \qquad p_n(v) = p_{n-1}(v) + \frac{1 - p_{n-v}(v)}{2^{v+1}}, \qquad a_{40} = 4.62`,
      symbols: [
        { tex: "a_n", key: "adder_an" },
        { tex: "p_n(v)", key: "adder_pn" },
        { tex: "n", key: "adder_n" },
      ],
    },
  },
  lows: {
    swing: {
      tex: String.raw`T = \frac{2\pi}{f}, \qquad f = 2\,\Omega\,\sin\varphi = 10^{-4}\ \text{1/s}`,
      symbols: [
        { tex: "T", key: "lows_T", unit: "s" },
        LOWS_F,
        { tex: String.raw`\Omega`, key: "lows_Omega", unit: "1/s" },
        { tex: String.raw`\varphi`, key: "lows_phi", unit: "°" },
      ],
    },
    straight: {
      tex: String.raw`v_g = \frac{1}{\rho\,f}\,\frac{\Delta p}{\Delta n}, \qquad \frac{\Delta p}{\Delta n} = \frac{2000\ \text{Pa}}{800\ \text{km}}, \quad f = 1.1 \cdot 10^{-4}\ \text{1/s}`,
      symbols: [
        { tex: "v_g", key: "lows_vg", unit: "m/s" },
        { tex: String.raw`\rho`, key: "lows_rho", unit: "kg/m³" },
        LOWS_F,
        { tex: String.raw`\frac{\Delta p}{\Delta n}`, key: "lows_slope", unit: "Pa/m" },
      ],
    },
    round: {
      tex: String.raw`v = \frac{f\,r}{2}\left(\sqrt{1 + \frac{4\,v_g}{f\,r}} - 1\right), \qquad v_g = 10\ \text{m/s}, \quad r = 500\ \text{km}`,
      symbols: [
        { tex: "v", key: "lows_v", unit: "m/s" },
        { tex: "v_g", key: "lows_vg", unit: "m/s" },
        LOWS_F,
        { tex: "r", key: "lows_r", unit: "m" },
      ],
    },
    drag: {
      tex: String.raw`\tan\alpha = \frac{K}{f}, \qquad K = \frac{b_D\,w_B}{z_i} = 6.1 \cdot 10^{-5}\ \text{1/s}`,
      symbols: [
        { tex: String.raw`\alpha`, key: "lows_alpha", unit: "°" },
        { tex: "K", key: "lows_K", unit: "1/s" },
        LOWS_F,
        { tex: "b_D", key: "lows_bD" },
        { tex: "w_B", key: "lows_wB", unit: "m/s" },
        { tex: "z_i", key: "lows_zi", unit: "m" },
      ],
    },
    nearest: {
      tex: String.raw`\left(\frac{f\,(R^2 - r^2)}{2\,r}\right)^2 = \frac{2\,\Delta p_0}{\rho}\left(e^{-r^2/2a^2} - e^{-R^2/2a^2}\right), \qquad R = 600\ \text{km}`,
      symbols: [{ tex: "r", key: "lows_rn", unit: "m" }, LOWS_F, ...LOWS_LOW],
    },
    equator: {
      tex: String.raw`v^2 = \frac{2\,\Delta p_0}{\rho}\left(e^{-r^2/2a^2} - e^{-R^2/2a^2}\right), \qquad R = 600\ \text{km}, \quad r = 50\ \text{km}`,
      symbols: [{ tex: "v", key: "lows_v", unit: "m/s" }, { tex: "r", key: "lows_r", unit: "m" }, ...LOWS_LOW],
    },
  },
  avalanche: {
    rest: {
      tex: String.raw`\tan\psi^* = \mu, \qquad \mu = 0.57`,
      symbols: [{ tex: String.raw`\psi^*`, key: "avalanche_rest", unit: "°" }, AVALANCHE_MU],
    },
    roughest: {
      tex: String.raw`\tan\psi^* = \mu, \qquad \mu = 0.68`,
      symbols: [{ tex: String.raw`\psi^*`, key: "avalanche_rest", unit: "°" }, AVALANCHE_MU],
    },
    start: {
      tex: String.raw`\begin{gathered} a = g\,(\sin\psi - \mu\cos\psi) \\[4pt] \psi = 38^\circ, \quad \mu = 0.57 \end{gathered}`,
      symbols: [{ tex: "a", key: "avalanche_a", unit: "m/s²" }, AVALANCHE_G, AVALANCHE_PSI, AVALANCHE_MU],
    },
    intact: {
      tex: String.raw`\begin{gathered} n = \frac{c + \mu\,\rho\,g\,h\cos\psi}{\rho\,g\,h\sin\psi} \\[4pt] c = 1000\ \text{Pa}, \quad h = 0.5\ \text{m} \\[4pt] \rho = 200\ \text{kg/m}^3 \end{gathered}`,
      symbols: [
        { tex: "n", key: "avalanche_n" },
        { tex: "c", key: "avalanche_c", unit: "Pa" },
        AVALANCHE_MU,
        { tex: String.raw`\rho`, key: "avalanche_rho", unit: "kg/m³" },
        AVALANCHE_G,
        AVALANCHE_H,
        AVALANCHE_PSI,
      ],
    },
    foot: {
      tex: String.raw`\begin{gathered} v^2 = v_{\text{end}}^2 + (v_1^2 - v_{\text{end}}^2)\,e^{-2 g s/(\xi h)} \\[4pt] v_{\text{end}}^2 = \xi\,h\,(\sin\psi - \mu_f\cos\psi) \\[4pt] s = 180\ \text{m} \end{gathered}`,
      symbols: [
        { tex: "v", key: "avalanche_v", unit: "m/s" },
        ...AVALANCHE_FLOW,
        { tex: "v_1", key: "avalanche_v1", unit: "m/s" },
        { tex: "s", key: "avalanche_s", unit: "m" },
        AVALANCHE_G,
      ],
    },
    thicker: {
      tex: String.raw`\begin{gathered} q = \frac{v_{\text{end}}(2\ \text{m})}{v_{\text{end}}(0.5\ \text{m})} \\[4pt] v_{\text{end}} = \sqrt{\xi\,h\,(\sin\psi - \mu_f\cos\psi)} \end{gathered}`,
      symbols: [{ tex: "q", key: "avalanche_ratio" }, ...AVALANCHE_FLOW],
    },
  },
  geyser: {
    thin_air: {
      tex: String.raw`\frac{1}{T_s} = \frac{1}{T_{100}} - \frac{R}{M L}\,\ln\frac{p_0}{p_{100}}, \qquad p_0 = 77\,155\ \text{Pa}`,
      symbols: [...GEYSER_BOILS, { tex: "p_0", key: "geyser_p0", unit: "Pa" }],
    },
    weight: {
      tex: String.raw`\frac{1}{T_s} = \frac{1}{T_{100}} - \frac{R}{M L}\,\ln\frac{p}{p_{100}}, \quad p = p_0 + \rho\,g\,z, \qquad z = 4\ \text{m}`,
      symbols: [
        ...GEYSER_BOILS,
        { tex: "p", key: "geyser_p", unit: "Pa" },
        { tex: "p_0", key: "geyser_p0", unit: "Pa" },
        { tex: String.raw`\rho`, key: "geyser_rho", unit: "kg/m³" },
        { tex: "z", key: "geyser_z", unit: "m" },
        G,
      ],
    },
    long_wait: {
      tex: String.raw`\Delta t = \frac{V}{q} + t_h + \frac{V}{Q}, \qquad V = 22.5\ \text{m}^3`,
      symbols: GEYSER_WAIT,
    },
    short_wait: {
      tex: String.raw`\Delta t = \frac{V}{q} + t_h + \frac{V}{Q}, \qquad V = 15\ \text{m}^3`,
      symbols: GEYSER_WAIT,
    },
    steam: {
      tex: String.raw`x = 100\,\% \cdot \frac{c\,(T - T_0)}{L}, \qquad T = 118\,^\circ\text{C}`,
      symbols: [
        { tex: "x", key: "geyser_x" },
        { tex: "c", key: "geyser_c", unit: "J/(kg K)" },
        { tex: "T", key: "geyser_T", unit: "°C" },
        { tex: "T_0", key: "geyser_T0", unit: "°C" },
        { tex: "L", key: "geyser_L", unit: "J/kg" },
      ],
    },
    jet: {
      tex: String.raw`v = \sqrt{2\,g\,h}, \qquad h = 40\ \text{m}`,
      symbols: [{ tex: "v", key: "geyser_v", unit: "m/s" }, { tex: "h", key: "geyser_h", unit: "m" }, G],
    },
  },
  cellar: {
    late: {
      tex: String.raw`\Delta t = \frac{P}{2\pi}\cdot\frac{z_2 - z_1}{d}, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad z_1 = 0.97\ \text{m}, \quad z_2 = 7.80\ \text{m}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "cellar_dt", unit: "s" },
        { tex: "z_1, z_2", key: "cellar_z12", unit: "m" },
        ...CELLAR_SKIN,
      ],
    },
    middle: {
      tex: String.raw`A_2 = A_1\,e^{-(z_2 - z_1)/d}, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad z_1 = 0.97\ \text{m}, \quad z_2 = 3.90\ \text{m}`,
      symbols: [
        { tex: "A_1, A_2", key: "cellar_A12", unit: "K" },
        { tex: "z_1, z_2", key: "cellar_z12", unit: "m" },
        ...CELLAR_SKIN,
      ],
    },
    japan: {
      tex: String.raw`\Delta t = \frac{P}{2\pi}\cdot\frac{z}{d}, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad z = 5\ \text{m}, \quad \kappa = 2.7 \cdot 10^{-7}\ \text{m}^2/\text{s}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "cellar_dt", unit: "s" },
        { tex: "z", key: "cellar_z", unit: "m" },
        ...CELLAR_SKIN,
      ],
    },
    year_reach: {
      tex: String.raw`z_{1\,\%} = d\,\ln 100, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad \kappa = 10^{-6}\ \text{m}^2/\text{s}, \quad P = 365.25\ \text{d}`,
      symbols: [{ tex: String.raw`z_{1\,\%}`, key: "cellar_z1", unit: "m" }, ...CELLAR_SKIN],
    },
    day_reach: {
      tex: String.raw`z_{1\,\%} = d\,\ln 100, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad \kappa = 10^{-6}\ \text{m}^2/\text{s}, \quad P = 1\ \text{d}`,
      symbols: [{ tex: String.raw`z_{1\,\%}`, key: "cellar_z1", unit: "m" }, ...CELLAR_SKIN],
    },
    frost: {
      tex: String.raw`T_m - A\,e^{-z_0/d} = 0 \;\Rightarrow\; z_0 = d\,\ln\frac{A}{T_m}, \qquad T_m = 4\,^\circ\text{C}, \quad A = 9\ \text{K}`,
      symbols: [
        { tex: "z_0", key: "cellar_z0", unit: "m" },
        { tex: "T_m", key: "cellar_Tm", unit: "°C" },
        { tex: "A", key: "cellar_A", unit: "K" },
        ...CELLAR_SKIN,
      ],
    },
  },
  raindrop: {
    droplet: {
      tex: String.raw`V = \frac{\rho_w\,g\,d^2}{18\,\mu}, \qquad d = 0.02\ \text{mm}, \quad \mu = 18 \cdot 10^{-6}\ \text{Pa·s}`,
      symbols: [
        { tex: "V", key: "raindrop_V", unit: "m/s" },
        { tex: String.raw`\rho_w`, key: "raindrop_rhow", unit: "kg/m³" },
        { tex: "d", key: "raindrop_d", unit: "m" },
        { tex: String.raw`\mu`, key: "raindrop_mu", unit: "Pa·s" },
        G,
      ],
    },
    drizzle: raindropBalance("0.5"),
    two_mm: raindropBalance("2"),
    largest: raindropBalance("5.8"),
    run_up: {
      tex: String.raw`\frac{\mathrm{d}V}{\mathrm{d}t} = g - \frac{18\,\mu V}{\rho_w d^2}\,C_t C_d, \quad \frac{\mathrm{d}z}{\mathrm{d}t} = V: \qquad V(z^*) = 0.95\,V_{\text{end}}, \quad d = 2\ \text{mm}`,
      symbols: [
        { tex: "z^*", key: "raindrop_zstar", unit: "m" },
        { tex: "z", key: "raindrop_z", unit: "m" },
        { tex: String.raw`V_{\text{end}}`, key: "raindrop_Vend", unit: "m/s" },
        ...RAINDROP_DRAG,
        G,
      ],
    },
    no_air: {
      tex: String.raw`v = \sqrt{2\,g\,h}, \qquad h = 2000\ \text{m}`,
      symbols: [{ tex: "v", key: "raindrop_v", unit: "m/s" }, { tex: "h", key: "raindrop_h", unit: "m" }, G],
    },
  },
  peas: {
    children: {
      tex: String.raw`P = 100\,\% \cdot (1 - m\,f) = 100\,\% \cdot (1 - 0 \cdot 1)`,
      symbols: [
        { tex: "P", key: "peas_Pround" },
        { tex: "m", key: "peas_m" },
        { tex: "f", key: "peas_f" },
      ],
    },
    quarter: {
      tex: String.raw`P(rr) = m\,f = \tfrac12 \cdot \tfrac12`,
      symbols: [
        { tex: "P(rr)", key: "peas_Prr" },
        { tex: "m", key: "peas_m" },
        { tex: "f", key: "peas_f" },
      ],
    },
    harvest: {
      tex: String.raw`W = n\,p = 7324 \cdot \tfrac14 = 1831`,
      symbols: [
        { tex: "W", key: "peas_W" },
        { tex: "n", key: "peas_n" },
        { tex: "p", key: "peas_p" },
      ],
    },
    hiding: {
      tex: String.raw`h = \frac{1/2}{1/4 + 1/2} = \frac23`,
      symbols: [{ tex: "h", key: "peas_h" }],
    },
    back: {
      tex: String.raw`W = n\,p = 208 \cdot \tfrac12 = 104`,
      symbols: [
        { tex: "W", key: "peas_W" },
        { tex: "n", key: "peas_n" },
        { tex: "p", key: "peas_p" },
      ],
    },
    ten: {
      tex: String.raw`P_0 = (1 - p)^{10} = 0.75^{10}`,
      symbols: [
        { tex: "P_0", key: "peas_P0" },
        { tex: "p", key: "peas_p" },
      ],
    },
  },
  moth: {
    year: {
      tex: String.raw`\begin{gathered} q_1 = \frac{(1 + s)\,q_0}{1 + s\,q_0\,(2 - q_0)}, \\ D_1 = 1 - (1 - q_1)^2 \end{gathered}`,
      symbols: [
        { tex: "q_0", key: "moth_q0" },
        { tex: "q_1", key: "moth_q1" },
        { tex: "s", key: "moth_s" },
        { tex: "D_1", key: "moth_D1" },
      ],
    },
    fifty: {
      tex: String.raw`D_n \ge 0.99`,
      symbols: [
        { tex: "D_n", key: "moth_Dn" },
        { tex: "n", key: "moth_n" },
      ],
    },
    hidden: {
      tex: String.raw`h = \frac{2\,p}{1 + p}, \quad p = \sqrt{1 - 0.942}`,
      symbols: [
        { tex: "h", key: "moth_h" },
        { tex: "p", key: "moth_p" },
      ],
    },
    floor: {
      tex: String.raw`p_\mathrm{R}^2 = \frac{m\,w}{w - 1} = \frac{0.03 \cdot 1.5}{0.5}`,
      symbols: [
        { tex: String.raw`p_\mathrm{R}^2`, key: "moth_pR" },
        { tex: "m", key: "moth_m" },
        { tex: "w", key: "moth_w" },
      ],
    },
    half: {
      tex: String.raw`Z = \frac{189 + 271}{189 + 271 + 144 + 256}`,
      symbols: [{ tex: "Z", key: "moth_Z" }],
    },
    quarter: {
      tex: String.raw`Z = 25.8\,\%`,
      symbols: [{ tex: "Z", key: "moth_Z" }],
    },
  },
  fourcolours: {
    ring: {
      tex: String.raw`P(4) = 4\left((4-2)^5 - (4-2)\right) = 120`,
      symbols: [{ tex: "P(k)", key: "fourcolours_P" }],
    },
    twelve: {
      tex: String.raw`P(4) = 240`,
      symbols: [
        { tex: "P(k)", key: "fourcolours_P" },
        { tex: "k", key: "fourcolours_k" },
      ],
    },
    edges: {
      tex: String.raw`e = 3n - 6 = 3 \cdot 12 - 6 = 30`,
      symbols: [
        { tex: "e", key: "fourcolours_e" },
        { tex: "n", key: "fourcolours_n" },
      ],
    },
    schwyz: {
      tex: String.raw`\chi = 3 + 1 = 4`,
      symbols: [{ tex: String.raw`\chi`, key: "fourcolours_chi" }],
    },
    bern: {
      tex: String.raw`d_\mathrm{BE} = 3 + 3 + 4 + 1 = 11`,
      symbols: [{ tex: String.raw`d_\mathrm{BE}`, key: "fourcolours_dB" }],
    },
    peeled: {
      tex: String.raw`F \le d + 1 = 3 + 1 = 4`,
      symbols: [
        { tex: "F", key: "fourcolours_F" },
        { tex: "d", key: "fourcolours_d" },
      ],
    },
  },
  core: {
    quarter: {
      tex: String.raw`T = 2 \int_{r_t}^{R} \frac{u^2}{r\,\sqrt{u^2 - p^2}}\,dr, \quad u = \frac{r}{v_P}, \qquad \Delta(p) = 90^\circ`,
      symbols: [...CORE_TIME, { tex: "v_P", key: "core_vP", unit: "km/s" }, CORE_D],
    },
    shear: {
      tex: String.raw`T = 2 \int_{r_t}^{R} \frac{u^2}{r\,\sqrt{u^2 - p^2}}\,dr, \quad u = \frac{r}{v_S}, \qquad \Delta(p) = 90^\circ`,
      symbols: [...CORE_TIME, { tex: "v_S", key: "core_vS", unit: "km/s" }, CORE_D],
    },
    through: {
      tex: String.raw`T = 2 \int_{0}^{R} \frac{dr}{v_P}`,
      symbols: [
        { tex: "T", key: "core_T", unit: "s" },
        { tex: "r", key: "core_r", unit: "km" },
        { tex: "R", key: "core_R", unit: "km" },
        { tex: "v_P", key: "core_vP", unit: "km/s" },
      ],
    },
    ring: {
      tex: String.raw`\Delta_2 = \min_{p}\, \Delta(p)`,
      symbols: [
        { tex: String.raw`\Delta_2`, key: "core_D2", unit: "°" },
        CORE_D,
        { tex: "p", key: "core_p", unit: "s" },
      ],
    },
    sketch_near: {
      tex: String.raw`\Delta_1 = 2 \arccos\frac{r_K}{R} = 2 \arccos\frac{5}{9}`,
      symbols: [
        { tex: String.raw`\Delta_1`, key: "core_D1", unit: "°" },
        { tex: "r_K", key: "core_rK", unit: "km" },
        { tex: "R", key: "core_R", unit: "km" },
      ],
    },
    sketch_far: {
      tex: String.raw`\Delta_2 = \min_{\alpha}\,\bigl[180^\circ + 2\,(\beta - \alpha - \gamma)\bigr], \quad \sin\beta = \tfrac{9}{5}\sin\alpha, \quad \sin\gamma = \tfrac{8}{10}\sin\beta`,
      symbols: [
        { tex: String.raw`\Delta_2`, key: "core_D2", unit: "°" },
        { tex: String.raw`\alpha`, key: "core_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "core_beta", unit: "°" },
        { tex: String.raw`\gamma`, key: "core_gamma", unit: "°" },
      ],
    },
  },
  thunder: {
    speed: {
      tex: String.raw`c = 331.3\,\sqrt{1 + \frac{\vartheta}{273.15}}, \qquad \vartheta = 20\,^\circ\text{C}`,
      symbols: [
        { tex: "c", key: "thunder_c", unit: "m/s" },
        { tex: String.raw`\vartheta`, key: "thunder_temp", unit: "°C" },
      ],
    },
    mile: {
      tex: String.raw`t = \frac{s}{c}, \qquad s = 1609\ \text{m}`,
      symbols: [
        { tex: "t", key: "thunder_t", unit: "s" },
        { tex: "s", key: "thunder_s", unit: "m" },
        { tex: "c", key: "thunder_c", unit: "m/s" },
      ],
    },
    bolt: {
      tex: String.raw`\Delta t = \frac{\sqrt{D^2 + H^2} - D}{c}, \qquad D = 3\ \text{km}, \quad H = 5\ \text{km}`,
      symbols: THUNDER_LASTS,
    },
    lowest: {
      tex: String.raw`h = \frac{D^2\,\Gamma}{4\,T_0} \approx \frac{D^2}{2R}, \qquad D = 3\ \text{km}, \quad R = 55\ \text{km}`,
      symbols: [
        { tex: "h", key: "thunder_h", unit: "m" },
        { tex: "D", key: "thunder_D", unit: "m" },
        { tex: "R", key: "thunder_R", unit: "m" },
        ...THUNDER_AIR,
      ],
    },
    silence: {
      tex: String.raw`l = \sqrt{\frac{4\,T_0\,H}{\Gamma}}, \qquad H = 5\ \text{km}`,
      symbols: [{ tex: "l", key: "thunder_l", unit: "m" }, { tex: "H", key: "thunder_H", unit: "m" }, ...THUNDER_AIR],
    },
    farther: {
      tex: String.raw`\Delta t = \frac{\sqrt{D^2 + H^2} - \sqrt{D^2 + h^2}}{c}, \quad h = \frac{D^2\,\Gamma}{4\,T_0}, \qquad D = 10\ \text{km}`,
      symbols: [...THUNDER_LASTS, { tex: "h", key: "thunder_h", unit: "m" }, ...THUNDER_AIR],
    },
  },
  turing: {
    two: {
      tex: String.raw`S(2) = \max_{M} s(M) = 6`,
      symbols: [
        { tex: "S(n)", key: "turing_S" },
        { tex: "s(M)", key: "turing_sM" },
      ],
    },
    three: {
      tex: String.raw`S(3) = s(M) = 21`,
      symbols: [
        { tex: "S(n)", key: "turing_S" },
        { tex: "s(M)", key: "turing_sM" },
      ],
    },
    four: {
      tex: String.raw`S(4) = s(M) = 107`,
      symbols: [
        { tex: "S(n)", key: "turing_S" },
        { tex: "s(M)", key: "turing_sM" },
      ],
    },
    five: {
      tex: String.raw`\begin{aligned} S(5) &= 15 + 73 + 277 + \dots + 30\,196\,527 + 24\,576 \\ &= 47\,176\,870 \end{aligned}`,
      symbols: [{ tex: "S(n)", key: "turing_S" }],
    },
    copy: {
      tex: String.raw`11 \to 11011, \qquad s(M) = 16 - 1 = 15`,
      symbols: [{ tex: "s(M)", key: "turing_sM" }],
    },
    count: {
      tex: String.raw`(4n + 1)^{2n} = 21^{10} = 16\,679\,880\,978\,201`,
      symbols: [{ tex: "n", key: "turing_n" }],
    },
  },
  primes: {
    hundred: {
      tex: String.raw`\pi(100) = 99 - (49 + 16 + 6 + 3) = 25`,
      symbols: [{ tex: String.raw`\pi(x)`, key: "primes_count" }],
    },
    thousand: {
      tex: String.raw`\pi(1000) = 999 - (499 + 166 + 66 + \dots + 1) = 168`,
      symbols: [{ tex: String.raw`\pi(x)`, key: "primes_count" }],
    },
    twins: {
      tex: String.raw`\pi_2(1000) = 35`,
      symbols: [{ tex: String.raw`\pi_2(x)`, key: "primes_twins" }],
    },
    integral: {
      tex: String.raw`\operatorname{li}(1000) \approx \pi(1000) + 10 = 178`,
      symbols: [
        { tex: String.raw`\operatorname{li}(x)`, key: "primes_li" },
        { tex: String.raw`\pi(x)`, key: "primes_count" },
      ],
    },
    euclid: {
      tex: String.raw`\begin{aligned} q &= 2 \cdot 3 \cdot 5 \cdot 7 \cdot 11 \cdot 13 + 1 \\ &= 30\,031 = 59 \cdot 509 \end{aligned}`,
      symbols: [{ tex: "q", key: "primes_q" }],
    },
    mullin: {
      tex: String.raw`\begin{aligned} q &= 2 \cdot 3 \cdot 7 \cdot 43 \cdot 13 \cdot 53 \cdot 5 + 1 \\ &= 6\,221\,671 \end{aligned}`,
      symbols: [{ tex: "q", key: "primes_q" }],
    },
  },
  copies: {
    billion: {
      tex: String.raw`N = 2^{30} = 1\,073\,741\,824`,
      symbols: [{ tex: "N", key: "copies_N" }],
    },
    wanted: {
      tex: String.raw`K = 2^5 - 2 \cdot 5 = 22`,
      symbols: [{ tex: "K", key: "copies_K" }],
    },
    eighty: {
      tex: String.raw`N_1 = N_0\,(1 + e) = 100 \cdot 1.8`,
      symbols: [
        { tex: "N_1", key: "copies_N1" },
        { tex: "N_0", key: "copies_N0" },
        { tex: "e", key: "copies_e" },
      ],
    },
    tenfold: {
      tex: String.raw`\Delta n = \frac{\ln 10}{\ln(1 + e)} \approx 3.33`,
      symbols: [
        { tex: String.raw`\Delta n`, key: "copies_dn" },
        { tex: "e", key: "copies_e" },
      ],
    },
    diluted: {
      tex: String.raw`\Delta n = \bar n_1 - \bar n_2 = 25.55 - 8.35`,
      symbols: [
        { tex: String.raw`\Delta n`, key: "copies_dn" },
        { tex: String.raw`\bar n_1`, key: "copies_thin" },
        { tex: String.raw`\bar n_2`, key: "copies_strong" },
      ],
    },
    spent: {
      tex: String.raw`N = \frac{m}{M} = \frac{2.99 \cdot 10^{-7}}{9.0345 \cdot 10^{-20}}`,
      symbols: [
        { tex: "N", key: "copies_Ne" },
        { tex: "m", key: "copies_m", unit: "g" },
        { tex: "M", key: "copies_M", unit: "g" },
      ],
    },
  },
  enzyme: {
    half: {
      tex: String.raw`\frac{v}{v_{\max}} = \frac{S}{K_\mathrm{m} + S} = \frac{16.7}{16.7 + 16.7}`,
      symbols: [
        { tex: String.raw`v/v_{\max}`, key: "enzyme_v" },
        { tex: "S", key: "enzyme_S", unit: "mM" },
        { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
      ],
    },
    rival: {
      tex: String.raw`\frac{v}{v_{\max}} = \frac{S}{K_\mathrm{m}\left(1 + F/K_F\right) + S}`,
      symbols: [
        { tex: String.raw`v/v_{\max}`, key: "enzyme_v" },
        { tex: "S", key: "enzyme_S", unit: "mM" },
        { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
        { tex: "F", key: "enzyme_F", unit: "mM" },
        { tex: "K_F", key: "enzyme_KF", unit: "mM" },
      ],
    },
    turned: {
      tex: String.raw`T = \frac{1}{k_\mathrm{cat}} + \frac{K_\mathrm{m}}{k_\mathrm{cat}\,S} = 1 + \frac{16.7}{4}`,
      symbols: [
        { tex: "T", key: "enzyme_T", unit: "s" },
        { tex: String.raw`k_\mathrm{cat}`, key: "enzyme_kcat", unit: "1/s" },
        { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
        { tex: "S", key: "enzyme_S", unit: "mM" },
      ],
    },
    counted: {
      tex: String.raw`\frac{n}{N\,t} \approx k_\mathrm{cat}\,\frac{S}{K_\mathrm{m} + S} = \frac{1}{2}`,
      symbols: [
        { tex: "n", key: "enzyme_n" },
        { tex: "N", key: "enzyme_N" },
        { tex: "t", key: "enzyme_t", unit: "s" },
        { tex: String.raw`k_\mathrm{cat}`, key: "enzyme_kcat", unit: "1/s" },
        { tex: "S", key: "enzyme_S", unit: "mM" },
        { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
      ],
    },
    scarce: {
      tex: String.raw`\frac{X}{E_0} \approx \frac{S}{K_\mathrm{m} + S}, \qquad E_0 = \frac{S}{1000}`,
      symbols: [
        { tex: "X", key: "enzyme_X", unit: "mM" },
        { tex: "E_0", key: "enzyme_E0", unit: "mM" },
        { tex: "S", key: "enzyme_S", unit: "mM" },
        { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
      ],
    },
    middle: {
      tex: String.raw`\begin{aligned} 0.0454\,t &= \left(1 + \frac{S_0}{K_F} + \frac{S_0}{K_G}\right)\ln\frac{S_0}{S_0 - P} \\ &\quad + P\left(\frac{1}{K_\mathrm{m}} - \frac{1}{K_F} - \frac{1}{K_G}\right) \end{aligned}`,
      symbols: [
        { tex: "t", key: "enzyme_t", unit: "min" },
        { tex: "S_0", key: "enzyme_S0", unit: "mM" },
        { tex: "P", key: "enzyme_P", unit: "mM" },
        { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
        { tex: "K_F", key: "enzyme_KF", unit: "mM" },
        { tex: "K_G", key: "enzyme_KG", unit: "mM" },
      ],
    },
  },
  queue: {
    nine: {
      tex: String.raw`L = \frac{\varrho}{1 - \varrho} = \frac{0.9}{1 - 0.9} = 9`,
      symbols: [
        { tex: "L", key: "queue_L" },
        { tex: String.raw`\varrho`, key: "queue_rho" },
      ],
    },
    telephone: {
      tex: String.raw`P = 1 - f(0) = 1 - 0.100`,
      symbols: [
        { tex: "P", key: "queue_P" },
        { tex: "f(0)", key: "queue_f" },
      ],
    },
    together: {
      tex: String.raw`W_q = \frac{C}{c\,(1 - \varrho)}\,s = \frac{0.8526}{2 \cdot 0.1} \cdot 1\ \text{min}`,
      symbols: [
        { tex: "W_q", key: "queue_Wq", unit: "min" },
        { tex: "C", key: "queue_C" },
        { tex: "c", key: "queue_c" },
        { tex: String.raw`\varrho`, key: "queue_rho" },
        { tex: "s", key: "queue_s", unit: "min" },
      ],
    },
    spare: {
      tex: String.raw`W_q = \frac{C}{c\,(1 - \varrho)}\,s = \frac{0.9256}{2 \cdot 0.05} \cdot 1\ \text{min}`,
      symbols: [
        { tex: "W_q", key: "queue_Wq", unit: "min" },
        { tex: "C", key: "queue_C" },
        { tex: "c", key: "queue_c" },
        { tex: String.raw`\varrho`, key: "queue_rho" },
        { tex: "s", key: "queue_s", unit: "min" },
      ],
    },
    even: {
      tex: String.raw`L_q = \frac{\varrho^2}{2\,(1 - \varrho)} = \frac{(2/3)^2}{2 \cdot 1/3}`,
      symbols: [
        { tex: "L_q", key: "queue_Lq" },
        { tex: String.raw`\varrho`, key: "queue_rho" },
      ],
    },
    morning: {
      tex: String.raw`L(200\ \text{min}) = 9 \cdot (1 - 0.150)`,
      symbols: [{ tex: "L(t)", key: "queue_Lt" }],
    },
  },
  tree: {
    pore: {
      tex: String.raw`z_{\max} = \frac{4\,\gamma\,\cos\theta}{D}`,
      symbols: [
        { tex: String.raw`z_{\max}`, key: "tree_zmax", unit: "Pa" },
        { tex: String.raw`\gamma`, key: "tree_gamma", unit: "N/m" },
        { tex: String.raw`\theta`, key: "tree_theta", unit: "°" },
        { tex: "D", key: "tree_D", unit: "m" },
      ],
    },
    ten_metres: {
      tex: String.raw`z = \rho\,g\,h`,
      symbols: [
        { tex: "z", key: "tree_z", unit: "Pa" },
        { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
        { tex: "g", key: "tree_g", unit: "m/s²" },
        { tex: "h", key: "tree_h", unit: "m" },
      ],
    },
    predawn: {
      tex: String.raw`\frac{\Delta z}{\Delta h} = \rho\,g`,
      symbols: [
        { tex: String.raw`\Delta z`, key: "tree_dz", unit: "Pa" },
        { tex: String.raw`\Delta h`, key: "tree_dh", unit: "m" },
        { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
        { tex: "g", key: "tree_g", unit: "m/s²" },
      ],
    },
    foot: {
      tex: String.raw`D_F = \alpha\left(\frac{H}{L_0}\right)^{\beta}`,
      symbols: [
        { tex: "D_F", key: "tree_DF", unit: "µm" },
        { tex: String.raw`\alpha`, key: "tree_alpha", unit: "µm" },
        { tex: "H", key: "tree_H", unit: "m" },
        { tex: "L_0", key: "tree_L0", unit: "m" },
        { tex: String.raw`\beta`, key: "tree_beta" },
      ],
    },
    noon: {
      tex: String.raw`z = z_B + \rho\,g\,H + z_R`,
      symbols: [
        { tex: "z", key: "tree_z", unit: "Pa" },
        { tex: "z_B", key: "tree_zB", unit: "Pa" },
        { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
        { tex: "g", key: "tree_g", unit: "m/s²" },
        { tex: "H", key: "tree_H", unit: "m" },
        { tex: "z_R", key: "tree_zR", unit: "Pa" },
      ],
    },
    limit: {
      tex: String.raw`z_B + \rho\,g\,h_{\max} + z_R(h_{\max}) = 19\ \text{bar}`,
      symbols: [
        { tex: "z_B", key: "tree_zB", unit: "Pa" },
        { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
        { tex: "g", key: "tree_g", unit: "m/s²" },
        { tex: String.raw`h_{\max}`, key: "tree_hmax", unit: "m" },
        { tex: "z_R", key: "tree_zR", unit: "Pa" },
      ],
    },
  },
  bat: {
    near: {
      tex: String.raw`t = \frac{2\,d}{c}`,
      symbols: [
        { tex: "t", key: "bat_t", unit: "ms" },
        { tex: "d", key: "bat_d", unit: "m" },
        { tex: "c", key: "bat_c", unit: "m/s" },
      ],
    },
    pause: {
      tex: String.raw`d_{\text{P}} = \frac{c\,T}{2}`,
      symbols: [
        { tex: String.raw`d_{\text{P}}`, key: "bat_dP", unit: "m" },
        { tex: "c", key: "bat_c", unit: "m/s" },
        { tex: "T", key: "bat_T", unit: "s" },
      ],
    },
    range: {
      tex: String.raw`L_0 + S - 2\,V(d) = L_{\min}`,
      symbols: [
        { tex: "L_0", key: "bat_L0", unit: "dB" },
        { tex: "S", key: "bat_S", unit: "dB" },
        { tex: "V", key: "bat_V", unit: "dB" },
        { tex: "d", key: "bat_d", unit: "m" },
        { tex: String.raw`L_{\min}`, key: "bat_Lmin", unit: "dB" },
      ],
    },
    shift: {
      tex: String.raw`\Delta f = 625\ \text{Hz}`,
      symbols: [{ tex: String.raw`\Delta f`, key: "bat_df", unit: "kHz" }],
    },
    ball: {
      tex: String.raw`S = 10\,\log_{10}\frac{a^2}{4} + 20`,
      symbols: [
        { tex: "S", key: "bat_S", unit: "dB" },
        { tex: "a", key: "bat_a", unit: "m" },
      ],
    },
    echo: {
      tex: String.raw`\begin{aligned} L = L_0 + S &- 40\,\log_{10}\frac{d}{d_0} \\ &- 2\,\alpha\,(d - d_0) \end{aligned}`,
      symbols: [
        { tex: "L", key: "bat_L", unit: "dB" },
        { tex: "L_0", key: "bat_L0", unit: "dB" },
        { tex: "S", key: "bat_S", unit: "dB" },
        { tex: "d", key: "bat_d", unit: "m" },
        { tex: "d_0", key: "bat_d0", unit: "m" },
        { tex: String.raw`\alpha`, key: "bat_alpha", unit: "dB/m" },
      ],
    },
  },
  waggle: {
    left: {
      tex: String.raw`\alpha = \beta - A = 50^\circ - 90^\circ`,
      symbols: [
        { tex: String.raw`\alpha`, key: "waggle_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "waggle_beta", unit: "°" },
        { tex: "A", key: "waggle_A", unit: "°" },
      ],
    },
    west: {
      tex: String.raw`\alpha = \beta - A = 270^\circ - 180^\circ`,
      symbols: [
        { tex: String.raw`\alpha`, key: "waggle_alpha", unit: "°" },
        { tex: String.raw`\beta`, key: "waggle_beta", unit: "°" },
        { tex: "A", key: "waggle_A", unit: "°" },
      ],
    },
    run: {
      tex: String.raw`t = 2.20\ \text{s}`,
      symbols: [{ tex: "t", key: "waggle_t", unit: "s" }],
    },
    far: {
      tex: String.raw`t = 4\ \text{s}`,
      symbols: [{ tex: "t", key: "waggle_t", unit: "s" }],
    },
    noon: {
      tex: String.raw`\Delta\alpha = -\frac{15^\circ \cos\delta}{\sin(\varphi - \delta)}`,
      symbols: [
        { tex: String.raw`\Delta\alpha`, key: "waggle_da", unit: "°" },
        { tex: String.raw`\delta`, key: "waggle_delta", unit: "°" },
        { tex: String.raw`\varphi`, key: "waggle_phi", unit: "°" },
      ],
    },
    aside: {
      tex: String.raw`s = 2\,D\,\sin\frac{\sigma}{2}, \quad \sigma = \frac{1}{\sqrt{\kappa}}`,
      symbols: [
        { tex: "s", key: "waggle_s", unit: "m" },
        { tex: "D", key: "waggle_D", unit: "m" },
        { tex: String.raw`\sigma`, key: "waggle_sigma", unit: "rad" },
        { tex: String.raw`\kappa`, key: "waggle_kappa" },
      ],
    },
  },
  flock: {
    ceiling: {
      tex: String.raw`\begin{gathered} \varphi = \frac{\sin a}{a} \\ = \frac{\sin(\pi/3)}{\pi/3} \end{gathered}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "flock_phi" },
        { tex: "a", key: "flock_a", unit: "rad" },
      ],
    },
    chance: {
      tex: String.raw`\begin{gathered} \varphi = \frac{1}{N}\sqrt{\frac{N}{2}}\,\sqrt{\frac{\pi}{2}} \\ = \sqrt{\frac{\pi}{4 \cdot 400}} \end{gathered}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "flock_phi" },
        { tex: "N", key: "flock_N" },
      ],
    },
    calm: {
      tex: String.raw`\eta = 2a = 2 \cdot \tfrac{\pi}{6} = 1.05 \;\Rightarrow\; v_a \approx 0.91`,
      symbols: [
        { tex: String.raw`\eta`, key: "flock_eta", unit: "rad" },
        { tex: "a", key: "flock_a", unit: "rad" },
        { tex: "v_a", key: "flock_va" },
      ],
    },
    loud: {
      tex: String.raw`\eta = 2a = 2 \cdot \tfrac{\pi}{3} = 2.09 \;\Rightarrow\; v_a \approx 0.69`,
      symbols: [
        { tex: String.raw`\eta`, key: "flock_eta", unit: "rad" },
        { tex: "a", key: "flock_a", unit: "rad" },
        { tex: "v_a", key: "flock_va" },
      ],
    },
    seen: {
      tex: String.raw`n = (N - 1)\,\frac{\pi\,r^2}{L^2} = 399 \cdot \frac{\pi \cdot 2^2}{20^2}`,
      symbols: [
        { tex: "n", key: "flock_n" },
        { tex: "N", key: "flock_N" },
        { tex: "r", key: "flock_r" },
        { tex: "L", key: "flock_L" },
      ],
    },
    apart: {
      tex: String.raw`\frac{\varphi(d = 2)}{\varphi(d = \tfrac12)} = 1`,
      symbols: [
        { tex: String.raw`\varphi`, key: "flock_phi" },
        { tex: "d", key: "flock_d" },
      ],
    },
  },
  pixels: {
    mean: {
      tex: String.raw`S_{00} = \tfrac{4869}{8} - 8 \cdot 128`,
      symbols: [{ tex: "S_{00}", key: "pixels_S00" }],
    },
    error: {
      tex: String.raw`e = \tfrac{1}{64} \sum \left| s' - s \right| = \tfrac{312}{64}`,
      symbols: [
        { tex: "e", key: "pixels_e" },
        { tex: "s", key: "pixels_s" },
        { tex: "s'", key: "pixels_s2" },
      ],
    },
    bits: {
      tex: String.raw`\begin{gathered} B = (3 + 2) + (5 + 2) \\ {} + 3 \cdot (2 + 1) + (5 + 1) \\ {} + (2 + 1) + 4 = 34 \end{gathered}`,
      symbols: [{ tex: "B", key: "pixels_B" }],
    },
    squares: {
      tex: String.raw`\sum (s - 128)^2 = \sum S^2`,
      symbols: [
        { tex: "s", key: "pixels_s" },
        { tex: "S", key: "pixels_S" },
      ],
    },
    step: {
      tex: String.raw`q = 16 \cdot \frac{200 - 2 \cdot 75}{100} = 8`,
      symbols: [{ tex: "q", key: "pixels_q" }],
    },
    edge: {
      tex: String.raw`\left|\frac{S_7}{S_1}\right| = \tan\frac{\pi}{16}`,
      symbols: [{ tex: "S_1, S_7", key: "pixels_S17" }],
    },
  },
  babble: {
    even: {
      tex: String.raw`F_0 = \log_2 27`,
      symbols: [{ tex: "F_0", key: "babble_F" }],
    },
    letters: {
      tex: String.raw`F_1 = \sum_x p(x)\, \log_2 \frac{1}{p(x)}`,
      symbols: [
        { tex: "F_1", key: "babble_F" },
        { tex: "p(x)", key: "babble_p" },
      ],
    },
    pairs: {
      tex: String.raw`F_2 = \sum_{w,\,x} p(wx)\, \log_2 \frac{1}{p(x \mid w)}`,
      symbols: [
        { tex: "F_2", key: "babble_F" },
        { tex: "p(wx)", key: "babble_pwx" },
        { tex: "p(x \\mid w)", key: "babble_pxw" },
      ],
    },
    e: {
      tex: String.raw`q = \frac{n(\mathrm{e})}{n}`,
      symbols: [
        { tex: "q", key: "babble_q" },
        { tex: "n(\\mathrm{e})", key: "babble_ne" },
        { tex: "n", key: "babble_n" },
      ],
    },
    abra: {
      tex: String.raw`F_2 = \tfrac{5}{12} \left( \tfrac{2}{5} \log_2 \tfrac{5}{2} + \tfrac{3}{5} \log_2 5 \right)`,
      symbols: [{ tex: "F_2", key: "babble_F" }],
    },
    fork: {
      tex: String.raw`F_3 = \tfrac{2}{12} \cdot \log_2 2 = \tfrac{1}{6}`,
      symbols: [{ tex: "F_3", key: "babble_F" }],
    },
  },
  barcode: {
    pen: {
      tex: String.raw`\begin{gathered} S = 4 + 0 + 0 + 18 + 3 + 24 \\ {} + 1 + 9 + 3 + 9 + 9 + 9 = 89 \end{gathered}`,
      symbols: [{ tex: "S", key: "barcode_S12" }],
    },
    swap: {
      tex: String.raw`\begin{gathered} \Delta S = (3 \cdot 6 + 1) \\ {} - (3 \cdot 1 + 6) = 10 \end{gathered}`,
      symbols: [{ tex: "\\Delta S", key: "barcode_dS" }],
    },
    missed: {
      tex: String.raw`q = \frac{10}{18+16+\dots+2} = \frac{10}{90}`,
      symbols: [{ tex: "q", key: "barcode_q" }],
    },
    isbn: {
      tex: String.raw`\begin{gathered} S = 27 + 42 + 24 + 24 \\ {} + 3 + 10 + 2 = 132 = 12 \cdot 11 \end{gathered}`,
      symbols: [{ tex: "S", key: "barcode_S10" }],
    },
    iban: {
      tex: String.raw`r = Z - 97 \left\lfloor \tfrac{Z}{97} \right\rfloor = 1`,
      symbols: [
        { tex: "r", key: "barcode_r" },
        { tex: "Z", key: "barcode_Z" },
      ],
    },
    ahv: {
      tex: String.raw`\begin{gathered} p = 130 - (7 + 15 + 6 + 3 \\ {} + 2 + 9 + 4 + 15 + 6 \\ {} + 21 + 8 + 27) = 7 \end{gathered}`,
      symbols: [{ tex: "p", key: "barcode_p" }],
    },
  },
  bridges: {
    letters: {
      tex: String.raw`S = \tfrac{5+1}{2} + \tfrac{3+1}{2} + \tfrac{3+1}{2} + \tfrac{3+1}{2} = 9 > 7 + 1`,
      symbols: [{ tex: "S", key: "bridges_S" }],
    },
    fifteen: {
      tex: String.raw`\begin{gathered} S = \tfrac{8}{2} + \tfrac{4}{2} + \tfrac{4}{2} + \tfrac{3+1}{2} + \tfrac{5+1}{2} + \tfrac{6}{2} \\ {} = 16 = 15 + 1 \end{gathered}`,
      symbols: [{ tex: "S", key: "bridges_S" }],
    },
    house: {
      tex: String.raw`\begin{gathered} W = (4+2+2)(4+2+2) \\ {} - 4 \cdot 2 - 2 \cdot 2 - 2 \cdot 4 = 44 \end{gathered}`,
      symbols: [{ tex: "W", key: "bridges_corner" }],
    },
    star: {
      tex: String.raw`W = 264 \cdot 10 = 2640`,
      symbols: [{ tex: "W", key: "bridges_W" }],
    },
    today: {
      tex: String.raw`W = 2 \cdot 3 \cdot 2 \cdot 1 = 12`,
      symbols: [{ tex: "W", key: "bridges_W" }],
    },
    round: {
      tex: String.raw`N = 7 + \tfrac{4}{2} = 9`,
      symbols: [{ tex: "N", key: "bridges_N" }],
    },
  },
  halving: {
    million: {
      tex: String.raw`2^{19} < 10^6 \le 2^{q}, \quad q = 20`,
      symbols: [{ tex: "q", key: "halving_q" }],
    },
    average: {
      tex: String.raw`\begin{gathered} \bar q = 19 + 2 - \frac{2^{20}}{10^6} \\ {} = 19.951424 \end{gathered}`,
      symbols: [{ tex: String.raw`\bar q`, key: "halving_mean" }],
    },
    one: {
      tex: String.raw`\bar b = \frac{10^6 + 1}{2} = 500\,000.5`,
      symbols: [{ tex: String.raw`\bar b`, key: "halving_looks" }],
    },
    quarter: {
      tex: String.raw`\begin{gathered} \bar q \approx \frac{\log_2 10^6}{H(p)} = \frac{19.93}{0.811} \\ {} = 24.57 \end{gathered}`,
      symbols: [
        { tex: String.raw`\bar q`, key: "halving_mean" },
        { tex: "H(p)", key: "halving_bits" },
        { tex: "p", key: "halving_share" },
      ],
    },
    dodge: {
      tex: String.raw`2^{29} < 10^9 \le 2^{q}, \quad q = 30`,
      symbols: [{ tex: "q", key: "halving_q" }],
    },
    lie: {
      tex: String.raw`10^6 \le \frac{2^q}{q + 1}, \quad q = 25`,
      symbols: [{ tex: "q", key: "halving_q" }],
    },
  },
  queens: {
    ways: {
      tex: String.raw`A = \frac{64 \cdot 63 \cdot 62 \cdots 57}{8 \cdot 7 \cdot 6 \cdots 1}`,
      symbols: [{ tex: "A", key: "queens_A" }],
    },
    families: {
      tex: String.raw`L = 11 \cdot 8 + 1 \cdot 4 = 92`,
      symbols: [{ tex: "L", key: "queens_L" }],
    },
    four: {
      tex: String.raw`B = 1 + 4 + 6 + 4 + 2 = 17`,
      symbols: [{ tex: "B", key: "queens_B" }],
    },
    nodes: {
      tex: String.raw`\begin{gathered} B = 1 + 8 + 42 + 140 \\ {} + 344 + 568 + 550 \\ {} + 312 + 92 = 2057 \end{gathered}`,
      symbols: [{ tex: "B", key: "queens_B" }],
    },
    tests: {
      tex: String.raw`\begin{gathered} T = 8\,(B - L) \\ {} = 8 \cdot (2057 - 92) = 15\,720 \end{gathered}`,
      symbols: [
        { tex: "T", key: "queens_T" },
        { tex: "B", key: "queens_B" },
        { tex: "L", key: "queens_L" },
      ],
    },
    first: {
      tex: String.raw`T_1 = 876`,
      symbols: [{ tex: "T_1", key: "queens_T1" }],
    },
  },
  jam: {
    edge: {
      tex: String.raw`\varrho_c = \frac{1}{v_{\max} + 1} = \frac{1}{5 + 1} = \frac{20}{120}`,
      symbols: [
        { tex: String.raw`\varrho_c`, key: "jam_rhoc" },
        { tex: String.raw`v_{\max}`, key: "jam_vmax" },
      ],
    },
    crowded: {
      tex: String.raw`\begin{gathered} J = \min(\varrho\, v_{\max},\; 1 - \varrho) \\ = \min\!\left(\tfrac{5}{3},\, \tfrac{2}{3}\right) \cdot 3600\ \tfrac{1}{\text{h}} \end{gathered}`,
      symbols: [
        { tex: "J", key: "jam_J", unit: "1/h" },
        { tex: String.raw`\varrho`, key: "jam_rho" },
        { tex: String.raw`v_{\max}`, key: "jam_vmax" },
      ],
    },
    coasting: {
      tex: String.raw`\begin{gathered} \bar v = v_{\max} - p = 5 - 0.5 = 4.5 \\ \approx\; 120\ \text{km/h} \end{gathered}`,
      symbols: [
        { tex: String.raw`\bar v`, key: "jam_vbar" },
        { tex: String.raw`v_{\max}`, key: "jam_vmax" },
        { tex: "p", key: "jam_p" },
      ],
    },
    exact: {
      tex: String.raw`\begin{gathered} \small J = \frac{1 - \sqrt{1 - 4 (1 - p) \varrho (1 - \varrho)}}{2} \\ = \frac{1 - \sqrt{0.5}}{2} \cdot 3600\ \tfrac{1}{\text{h}} \end{gathered}`,
      symbols: [
        { tex: "J", key: "jam_J", unit: "1/h" },
        { tex: "p", key: "jam_p" },
        { tex: String.raw`\varrho`, key: "jam_rho" },
      ],
    },
    stop: {
      tex: String.raw`w = \frac{\ell}{\tau} = \frac{7.5\ \text{m}}{1\ \text{s}} = 27\ \text{km/h}`,
      symbols: [
        { tex: "w", key: "jam_w", unit: "km/h" },
        { tex: String.raw`\ell`, key: "jam_l", unit: "m" },
        { tex: String.raw`\tau`, key: "jam_tau", unit: "s" },
      ],
    },
    ring: {
      tex: String.raw`\begin{gathered} w = (1 - p)\,\frac{\ell}{\tau} \\ = 0.7 \cdot 27\ \text{km/h} \;\approx\; 20\ \text{km/h} \end{gathered}`,
      symbols: [
        { tex: "w", key: "jam_w", unit: "km/h" },
        { tex: "p", key: "jam_p" },
        { tex: String.raw`\ell`, key: "jam_l", unit: "m" },
        { tex: String.raw`\tau`, key: "jam_tau", unit: "s" },
      ],
    },
  },
  transit: {
    depth: {
      tex: String.raw`\delta = 1 - F = 1 - 0.9835`,
      symbols: [
        { tex: String.raw`\delta`, key: "transit_delta" },
        { tex: "F", key: "transit_F" },
      ],
    },
    duration: {
      tex: String.raw`T = 2 \cdot 6.5\ \text{h} \approx \frac{P\,R_*}{\pi\,a}`,
      symbols: [
        { tex: "T", key: "transit_T", unit: "h" },
        { tex: "P", key: "transit_P", unit: "h" },
        { tex: "R_*", key: "transit_Rs", unit: "m" },
        { tex: "a", key: "transit_a", unit: "m" },
      ],
    },
    distance: {
      tex: String.raw`a = \sqrt[3]{\frac{G M\,P^2}{4\pi^2}}`,
      symbols: [
        { tex: "a", key: "transit_a", unit: "m" },
        { tex: "G", key: "transit_G", unit: "m³/(kg·s²)" },
        { tex: "M", key: "transit_M", unit: "kg" },
        { tex: "P", key: "transit_P", unit: "s" },
      ],
    },
    wobble: {
      tex: String.raw`K = \frac{2\pi a}{P}\,\frac{m}{M + m}\,\cos j`,
      symbols: [
        { tex: "K", key: "transit_K", unit: "m/s" },
        { tex: "a", key: "transit_a", unit: "m" },
        { tex: "P", key: "transit_P", unit: "s" },
        { tex: "m, M", key: "transit_masses", unit: "kg" },
        { tex: "j", key: "transit_j", unit: "°" },
      ],
    },
    middle: {
      tex: String.raw`\begin{gathered} \delta = \frac{(R_p/R_*)^2}{0.805} \\ \frac{R_p}{R_*} = \frac{6371\ \text{km}}{695\,700\ \text{km}} \end{gathered}`,
      symbols: [
        { tex: String.raw`\delta`, key: "transit_delta" },
        { tex: "R_p", key: "transit_Rp", unit: "km" },
        { tex: "R_*", key: "transit_Rs", unit: "km" },
      ],
    },
    signal: {
      tex: String.raw`S = \frac{\bar\delta}{29 \cdot 10^{-6}} \sqrt{\frac{T}{6.5\ \text{h}}}`,
      symbols: [
        { tex: "S", key: "transit_S" },
        { tex: String.raw`\bar\delta`, key: "transit_mean" },
        { tex: "T", key: "transit_T", unit: "h" },
      ],
    },
  },
  hubble: {
    far: {
      tex: String.raw`v = K\,d, \qquad K = 500\ \text{km/s/Mpc}, \quad d = 7.8\ \text{Mpc}`,
      symbols: [
        { tex: "v", key: "hubble_v", unit: "km/s" },
        { tex: "K", key: "hubble_K", unit: "km/s/Mpc" },
        { tex: "d", key: "hubble_d", unit: "Mpc" },
      ],
    },
    table: {
      tex: String.raw`K = \frac{\sum_i v_i\,d_i}{\sum_i d_i^2}`,
      symbols: [
        { tex: "K", key: "hubble_K", unit: "km/s/Mpc" },
        { tex: "v_i", key: "hubble_vi", unit: "km/s" },
        { tex: "d_i", key: "hubble_di", unit: "Mpc" },
      ],
    },
    time: {
      tex: String.raw`t_H = \frac{1}{H_0}, \qquad H_0 = 67.8\ \text{km/s/Mpc}`,
      symbols: [
        { tex: "t_H", key: "hubble_tH", unit: "10⁹ a" },
        { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
      ],
    },
    age: {
      tex: String.raw`t_0 = \frac{2}{3\,H_0\sqrt{1 - \Omega_m}}\;\operatorname{arsinh}\sqrt{\frac{1 - \Omega_m}{\Omega_m}}`,
      symbols: [
        { tex: "t_0", key: "hubble_t0", unit: "10⁹ a" },
        { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
        { tex: String.raw`\Omega_m`, key: "hubble_Om" },
      ],
    },
    other: {
      tex: String.raw`v = \left|H_0\,\vec r_C - H_0\,\vec r_B\right|`,
      symbols: [
        { tex: "v", key: "hubble_vC", unit: "km/s" },
        { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
        { tex: String.raw`\vec r_B,\ \vec r_C`, key: "hubble_rBC", unit: "Mpc" },
      ],
    },
    half: {
      tex: String.raw`t = \int_{1/2}^{1} \frac{\mathrm{d}a}{a\,H_0\sqrt{\Omega_m/a^3 + 1 - \Omega_m}} \approx 7.95 \cdot 10^9\ \text{a}: \qquad a(-t) = \tfrac{1}{2}`,
      symbols: [
        { tex: "a", key: "hubble_a" },
        { tex: "t", key: "hubble_t", unit: "10⁹ a" },
        { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
        { tex: String.raw`\Omega_m`, key: "hubble_Om" },
      ],
    },
  },
  retrograde: {
    synodic: {
      tex: String.raw`\frac{1}{S} = \frac{1}{T_E} - \frac{1}{T_M}`,
      symbols: [
        { tex: "S", key: "retrograde_S", unit: "d" },
        { tex: "T_E", key: "retrograde_TE", unit: "d" },
        { tex: "T_M", key: "retrograde_TM", unit: "d" },
      ],
    },
    standstill: {
      tex: String.raw`\begin{gathered} \tan\varepsilon = \frac{a}{\sqrt{1 + a}} \\[4pt] a = 1.5237 \end{gathered}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "retrograde_eps", unit: "°" },
        { tex: "a", key: "retrograde_a" },
      ],
    },
    ten_weeks: {
      tex: String.raw`\begin{gathered} \Delta t = \frac{\theta}{180°}\,S \\[4pt] \cos\theta = \frac{\sqrt{a}}{a - \sqrt{a} + 1} \end{gathered}`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "retrograde_dt", unit: "d" },
        { tex: String.raw`\theta`, key: "retrograde_theta", unit: "°" },
        { tex: "S", key: "retrograde_S", unit: "d" },
        { tex: "a", key: "retrograde_a" },
      ],
    },
    opposition: {
      tex: String.raw`L_E(t) = L_M(t)`,
      symbols: [
        { tex: "t", key: "retrograde_t", unit: "d" },
        { tex: "L_E", key: "retrograde_LE", unit: "°" },
        { tex: "L_M", key: "retrograde_LM", unit: "°" },
      ],
    },
    nearest: {
      tex: String.raw`d = \left|\vec{P} - \vec{E}\right|`,
      symbols: [
        { tex: "d", key: "retrograde_d", unit: "au" },
        { tex: String.raw`\vec{P}`, key: "retrograde_P", unit: "au" },
        { tex: String.raw`\vec{E}`, key: "retrograde_E", unit: "au" },
      ],
    },
    way_back: {
      tex: String.raw`\begin{aligned} \tan\lambda\,\cos\alpha = {} & \sin\alpha\,\cos\varepsilon_0 \\ & {} + \tan\delta\,\sin\varepsilon_0 \end{aligned}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "retrograde_lambda", unit: "°" },
        { tex: String.raw`\alpha`, key: "retrograde_alpha", unit: "°" },
        { tex: String.raw`\delta`, key: "retrograde_delta", unit: "°" },
        { tex: String.raw`\varepsilon_0`, key: "retrograde_tilt", unit: "°" },
      ],
    },
  },
  hawaii: {
    chain: { tex: HAWAII_SLOPE, symbols: HAWAII_LINE },
    through: {
      tex: String.raw`v = \frac{\sum d_i^2}{\sum d_i\,a_i}`,
      symbols: HAWAII_LINE.filter(({ key }) => !key.endsWith("mean")),
    },
    whole: { tex: HAWAII_SLOPE, symbols: HAWAII_LINE },
    emperor: { tex: HAWAII_SLOPE, symbols: HAWAII_LINE },
    satellite: {
      tex: String.raw`v = \sqrt{v_E^2 + v_N^2}`,
      symbols: [
        { tex: "v", key: "hawaii_v", unit: "mm/a" },
        { tex: "v_E", key: "hawaii_vE", unit: "mm/a" },
        { tex: "v_N", key: "hawaii_vN", unit: "mm/a" },
      ],
    },
    midway: {
      tex: String.raw`\begin{aligned} &\cos\frac{d}{R} = \sin\varphi_1 \sin\varphi_2 \\ &\quad + \cos\varphi_1 \cos\varphi_2 \cos\Delta\lambda \end{aligned}`,
      symbols: [
        { tex: "d", key: "hawaii_d", unit: "km" },
        { tex: "R", key: "hawaii_R", unit: "km" },
        { tex: String.raw`\varphi_1,\, \varphi_2`, key: "hawaii_phi", unit: "°" },
        { tex: String.raw`\Delta\lambda`, key: "hawaii_lambda", unit: "°" },
      ],
    },
  },
  eye: {
    fits: {
      tex: String.raw`L_0 = \frac{n}{P} = \frac{4/3}{60}`,
      symbols: [
        { tex: "L_0", key: "eye_L0", unit: "mm" },
        { tex: "n", key: "eye_n" },
        { tex: "P", key: "eye_P", unit: "dpt" },
      ],
    },
    longer: {
      tex: String.raw`\frac{\Delta L}{|F|} = 0.35\ \text{mm/dpt}`,
      symbols: [
        { tex: String.raw`\Delta L`, key: "eye_dL", unit: "mm" },
        { tex: "F", key: "eye_F", unit: "dpt" },
      ],
    },
    thirty: {
      tex: String.raw`d_N = \frac{1}{18.5 - 0.3\,a} \approx 11\ \text{cm}`,
      symbols: [
        { tex: "d_N", key: "eye_dN", unit: "m" },
        { tex: "a", key: "eye_a" },
      ],
    },
    glasses: {
      tex: String.raw`F = \frac{1}{1/K + t}`,
      symbols: [
        { tex: "F", key: "eye_F", unit: "dpt" },
        { tex: "K", key: "eye_K", unit: "dpt" },
        { tex: "t", key: "eye_t", unit: "m" },
      ],
    },
    blur: {
      tex: String.raw`\beta = p\,|\Delta D|, \qquad \Delta D = 0.5\ \text{dpt}`,
      symbols: [
        { tex: String.raw`\beta`, key: "eye_beta", unit: "rad" },
        { tex: "p", key: "eye_p", unit: "m" },
        { tex: String.raw`\Delta D`, key: "eye_dD", unit: "dpt" },
      ],
    },
    lens: {
      tex: String.raw`\frac{1}{R} = \frac{1}{R_0} + \frac{A}{6}\left(\frac{1}{R_6} - \frac{1}{R_0}\right)`,
      symbols: [
        { tex: "R", key: "eye_R", unit: "mm" },
        { tex: "R_0, R_6", key: "eye_R06", unit: "mm" },
        { tex: "A", key: "eye_A", unit: "dpt" },
      ],
    },
  },
  matching: {
    three: {
      tex: String.raw`S = 3 \le 3! = 6`,
      symbols: [{ tex: "S", key: "matching_S" }],
    },
    turned: {
      tex: String.raw`\bar{p} = \frac{3 + 3 + 3}{3} = 3`,
      symbols: [{ tex: String.raw`\bar{p}`, key: "matching_p" }],
    },
    four: {
      tex: String.raw`A = 3 + 2 + 2 + 2 = 9`,
      symbols: [{ tex: "A", key: "matching_A" }],
    },
    doctors: {
      tex: String.raw`A = 3 + 2 = 5`,
      symbols: [{ tex: "A", key: "matching_A" }],
    },
    ten: {
      tex: String.raw`\begin{gathered} R = n^2 - 2n + 2 \\ {} = 16 - 8 + 2 = 10 \end{gathered}`,
      symbols: [
        { tex: "R", key: "matching_R" },
        { tex: "n", key: "matching_n" },
      ],
    },
    slowest: {
      tex: String.raw`\begin{gathered} A = n\,(n - 1) + 1 \\ {} = 5 \cdot 4 + 1 = 21 \end{gathered}`,
      symbols: [
        { tex: "A", key: "matching_A" },
        { tex: "n", key: "matching_n" },
      ],
    },
  },
  seats: {
    paradox: {
      tex: String.raw`\begin{gathered} q_C = \frac{2 \cdot 11}{14} = 1.571 \\ q_A = q_B = 4.714, \quad s_C = 1 \end{gathered}`,
      symbols: [
        { tex: "q", key: "seats_q" },
        { tex: "s_C", key: "seats_sC" },
      ],
    },
    alabama: {
      tex: String.raw`\begin{gathered} q_A = \frac{1\,262\,505 \cdot 300}{49\,371\,340} \\ {} = 7.671, \quad s_A = 7 \end{gathered}`,
      symbols: [
        { tex: "q_A", key: "seats_qA" },
        { tex: "s_A", key: "seats_sA" },
      ],
    },
    dhondt: {
      tex: String.raw`\begin{gathered} \frac{100}{1}, \frac{100}{2}, \frac{100}{3}, \frac{100}{4} \ge 25 \\ s_1 = 4 \end{gathered}`,
      symbols: [{ tex: "s_1", key: "seats_s1" }],
    },
    sainte: {
      tex: String.raw`\begin{gathered} \frac{100}{1}, \frac{100}{3}, \frac{100}{5} \ge 16 > \frac{100}{7} \\ s_1 = 3 \end{gathered}`,
      symbols: [{ tex: "s_1", key: "seats_s1" }],
    },
    zurich: {
      tex: String.raw`\begin{gathered} \frac{1\,553\,423}{43\,563} = 35.659 \\ s = 35 + 1 = 36 \end{gathered}`,
      symbols: [{ tex: "s", key: "seats_sZ" }],
    },
    bias: {
      tex: String.raw`\begin{gathered} b_1 = \frac{1}{2} \left( 1 + \frac12 + \frac13 + \frac14 - 1 \right) \\ {} = 0.542 \end{gathered}`,
      symbols: [{ tex: "b_1", key: "seats_b1" }],
    },
  },
  rust: {
    faraday: {
      tex: String.raw`s = \frac{i\,t\,M}{2\,F\,\rho} = 0.457\,\mathrm{mil} = 11.6\,\mathrm{\mu m}`,
      symbols: [
        { tex: "s", key: "rust_s", unit: "m" },
        { tex: "i", key: "rust_i", unit: "A/m²" },
        { tex: "t", key: "rust_t", unit: "s" },
        { tex: "M", key: "rust_M", unit: "kg/mol" },
        { tex: "F", key: "rust_F", unit: "C/mol" },
        { tex: String.raw`\rho`, key: "rust_rho", unit: "kg/m³" },
      ],
    },
    bare: {
      tex: String.raw`\begin{gathered} i_O = \frac{4\,F\,D\,c}{d} = 0.196\,\mathrm{A/m^2} \\ s = \frac{i_O\,t\,M}{2\,F\,\rho} = 0.227\,\mathrm{mm} \end{gathered}`,
      symbols: [
        { tex: "i_O", key: "rust_iO", unit: "A/m²" },
        { tex: "F", key: "rust_F", unit: "C/mol" },
        { tex: "D", key: "rust_D", unit: "m²/s" },
        { tex: "c", key: "rust_c", unit: "mol/m³" },
        { tex: "d", key: "rust_d", unit: "m" },
        { tex: "s", key: "rust_s", unit: "m" },
        { tex: "t", key: "rust_t", unit: "s" },
        { tex: "M", key: "rust_M", unit: "kg/mol" },
        { tex: String.raw`\rho`, key: "rust_rho", unit: "kg/m³" },
      ],
    },
    beside_zinc: {
      tex: String.raw`\begin{gathered} i_{\mathrm{Zn}}(E) \cdot 18\,\mathrm{mm} = i_O \cdot 20\,\mathrm{mm} \\ q = \frac{i_{\mathrm{Fe}}(E)}{i_O} = 0.000028 \end{gathered}`,
      symbols: [
        { tex: String.raw`i_{\mathrm{Zn}}, i_{\mathrm{Fe}}`, key: "rust_iM", unit: "A/m²" },
        { tex: "E", key: "rust_E", unit: "V" },
        { tex: "i_O", key: "rust_iO", unit: "A/m²" },
        { tex: "q", key: "rust_q" },
      ],
    },
    tin: {
      tex: String.raw`\frac{i_{\mathrm{Fe}}}{i_O} = \frac{B}{b} = \frac{20\,\mathrm{mm}}{2\,\mathrm{mm}} = 10`,
      symbols: [
        { tex: String.raw`i_{\mathrm{Fe}}`, key: "rust_iFe", unit: "A/m²" },
        { tex: "i_O", key: "rust_iO", unit: "A/m²" },
        { tex: "B", key: "rust_B", unit: "mm" },
        { tex: "b", key: "rust_b", unit: "mm" },
      ],
    },
    width: {
      tex: String.raw`\frac{i_{\mathrm{Fe}}(b)}{i_O} = 1\,\%`,
      symbols: [
        { tex: "b", key: "rust_b", unit: "mm" },
        { tex: String.raw`i_{\mathrm{Fe}}`, key: "rust_iMid", unit: "A/m²" },
        { tex: "i_O", key: "rust_iO", unit: "A/m²" },
      ],
    },
    air: {
      tex: String.raw`t = \frac{s\,\rho}{v} = \frac{85\,\mathrm{\mu m} \cdot 7.14\,\mathrm{g/cm^3}}{7\,\mathrm{g/(m^2\,a)}} = 86.7\,\mathrm{a}`,
      symbols: [
        { tex: "t", key: "rust_ta", unit: "a" },
        { tex: "s", key: "rust_sZn", unit: "m" },
        { tex: String.raw`\rho`, key: "rust_rhoZn", unit: "kg/m³" },
        { tex: "v", key: "rust_v", unit: "g/(m²·a)" },
      ],
    },
  },
  voltaic: {
    daniell: {
      tex: String.raw`E = E^\circ_{\mathrm{Cu}} - E^\circ_{\mathrm{Zn}} = 0.340\,\mathrm{V} + 0.7618\,\mathrm{V} = 1.1018\,\mathrm{V}`,
      symbols: [
        { tex: "E", key: "voltaic_Etab", unit: "V" },
        { tex: String.raw`E^\circ_{\mathrm{Cu}}, E^\circ_{\mathrm{Zn}}`, key: "voltaic_E0", unit: "V" },
      ],
    },
    loaded: {
      tex: String.raw`U = E\,\frac{R}{R + r}, \qquad r = R\left(\frac{0.9\,\mathrm{V}}{0.33\,\mathrm{V}} - 1\right) = 1727\,\Omega`,
      symbols: [
        { tex: "U", key: "voltaic_U", unit: "V" },
        { tex: "E", key: "voltaic_E", unit: "V" },
        { tex: "R", key: "voltaic_R", unit: "Ω" },
        { tex: "r", key: "voltaic_r", unit: "Ω" },
      ],
    },
    slope: {
      tex: String.raw`\frac{\Delta E}{\Delta \ln [\mathrm{Zn^{2+}}]} = -\frac{R_g T}{2F} = -0.0127\,\mathrm{V}`,
      symbols: [
        { tex: "E", key: "voltaic_E", unit: "V" },
        { tex: String.raw`[\mathrm{Zn^{2+}}]`, key: "voltaic_Zn", unit: "mol/L" },
        { tex: "R_g", key: "voltaic_Rg", unit: "J/(mol·K)" },
        { tex: "T", key: "voltaic_T", unit: "K" },
        { tex: "F", key: "voltaic_F", unit: "C/mol" },
      ],
    },
    three: {
      tex: String.raw`I = \frac{3E - U_D}{3r} = \frac{2.742\,\mathrm{V} - 1.7\,\mathrm{V}}{5181\,\Omega}`,
      symbols: [
        { tex: "I", key: "voltaic_I", unit: "A" },
        { tex: "E", key: "voltaic_E", unit: "V" },
        { tex: "U_D", key: "voltaic_UD", unit: "V" },
        { tex: "r", key: "voltaic_r", unit: "Ω" },
      ],
    },
    zinc: {
      tex: String.raw`m = \frac{I\,t\,M}{2F}`,
      symbols: [
        { tex: "m", key: "voltaic_m", unit: "g" },
        { tex: "I", key: "voltaic_I", unit: "A" },
        { tex: "t", key: "voltaic_t", unit: "s" },
        { tex: "M", key: "voltaic_M", unit: "g/mol" },
        { tex: "F", key: "voltaic_F", unit: "C/mol" },
      ],
    },
    bulb: {
      tex: String.raw`N = \left\lceil \frac{P}{E^2/(4r)} \right\rceil = \left\lceil \frac{1.19\,\mathrm{W}}{0.1209\,\mathrm{mW}} \right\rceil`,
      symbols: [
        { tex: "N", key: "voltaic_N" },
        { tex: "P", key: "voltaic_P", unit: "W" },
        { tex: "E", key: "voltaic_E", unit: "V" },
        { tex: "r", key: "voltaic_r", unit: "Ω" },
      ],
    },
  },
  photoeffect: {
    zinc_edge: {
      tex: String.raw`\lambda_0 = \frac{h\,c}{W} = \frac{4.1357 \cdot 10^{-15} \cdot 2.9979 \cdot 10^{8}}{4.3}\ \mathrm{m}`,
      symbols: [
        { tex: String.raw`\lambda_0`, key: "photoeffect_lambda0", unit: "m" },
        { tex: "h", key: "photoeffect_h", unit: "eV·s" },
        { tex: "c", key: "photoeffect_c", unit: "m/s" },
        { tex: "W", key: "photoeffect_W", unit: "eV" },
      ],
    },
    green: {
      tex: String.raw`E = h\,f = \frac{h\,c}{\lambda}`,
      symbols: [
        { tex: "E", key: "photoeffect_E", unit: "J" },
        { tex: "h", key: "photoeffect_h", unit: "J·s" },
        { tex: "f", key: "photoeffect_f", unit: "Hz" },
        { tex: "c", key: "photoeffect_c", unit: "m/s" },
        { tex: String.raw`\lambda`, key: "photoeffect_lambda", unit: "m" },
      ],
    },
    slope: {
      tex: String.raw`\frac{\Delta U_0}{\Delta f} = \frac{h}{e}`,
      symbols: [
        { tex: "U_0", key: "photoeffect_U0", unit: "V" },
        { tex: "f", key: "photoeffect_f", unit: "Hz" },
        { tex: "h", key: "photoeffect_h", unit: "J·s" },
        { tex: "e", key: "photoeffect_e", unit: "C" },
      ],
    },
    line_2535: {
      tex: String.raw`U_0 = V_0 + U_K = 0.52\ \mathrm{V} + 2.51\ \mathrm{V}`,
      symbols: [
        { tex: "U_0", key: "photoeffect_U0", unit: "V" },
        { tex: "V_0", key: "photoeffect_V0", unit: "V" },
        { tex: "U_K", key: "photoeffect_UK", unit: "V" },
      ],
    },
    current: {
      tex: String.raw`I = \frac{e\,P}{E}\,y\,(E - W)^2`,
      symbols: [
        { tex: "I", key: "photoeffect_I", unit: "A" },
        { tex: "e", key: "photoeffect_e", unit: "C" },
        { tex: "P", key: "photoeffect_P", unit: "W" },
        { tex: "E", key: "photoeffect_E", unit: "eV" },
        { tex: "y", key: "photoeffect_y", unit: "1/eV²" },
        { tex: "W", key: "photoeffect_W", unit: "eV" },
      ],
    },
    wave_wait: {
      tex: String.raw`t = \frac{W}{S\,a^2}`,
      symbols: [
        { tex: "t", key: "photoeffect_t", unit: "s" },
        { tex: "W", key: "photoeffect_W", unit: "J" },
        { tex: "S", key: "photoeffect_S", unit: "W/m²" },
        { tex: "a", key: "photoeffect_a", unit: "m" },
      ],
    },
  },
  ammonia: {
    haber: {
      tex: String.raw`\frac{z}{(1 - z)^2} = \sqrt{\tfrac{27}{256}}\;K(500\,^\circ\mathrm{C})\cdot 200\,\mathrm{atm}`,
      symbols: [
        { tex: "z", key: "ammonia_z" },
        { tex: "K", key: "ammonia_K", unit: "1/atm" },
      ],
    },
    hundred: {
      tex: String.raw`\frac{z}{(1 - z)^2} = \sqrt{\tfrac{27}{256}}\;K(450\,^\circ\mathrm{C})\cdot 100\,\mathrm{atm}`,
      symbols: [
        { tex: "z", key: "ammonia_z" },
        { tex: "K", key: "ammonia_K", unit: "1/atm" },
      ],
    },
    thousand: {
      tex: String.raw`\frac{z}{(1 - z)^2} = \sqrt{\tfrac{27}{256}}\;K(450\,^\circ\mathrm{C}, P)\,P, \qquad P = 1000\,\mathrm{atm}`,
      symbols: [
        { tex: "z", key: "ammonia_z" },
        { tex: "K", key: "ammonia_K", unit: "1/atm" },
        { tex: "P", key: "ammonia_P", unit: "atm" },
      ],
    },
    tables: {
      tex: String.raw`\begin{gathered} q = \sqrt{\tfrac{27}{256}}\cdot 10^{-2.029}\,\tfrac{1}{\mathrm{bar}}\cdot 1.01325\,\mathrm{bar} \\ z = \frac{2q + 1 - \sqrt{4q + 1}}{2q} \end{gathered}`,
      symbols: [
        { tex: "q", key: "ammonia_q" },
        { tex: "z", key: "ammonia_z" },
      ],
    },
    heat: {
      tex: String.raw`\Delta H = -R\,\frac{\mathrm{d}\ln K}{\mathrm{d}(1/T)}`,
      symbols: [
        { tex: String.raw`\Delta H`, key: "ammonia_dH", unit: "kJ/mol" },
        { tex: "K", key: "ammonia_K", unit: "1/atm" },
        { tex: "T", key: "ammonia_T", unit: "K" },
        { tex: "R", key: "ammonia_R", unit: "J/(mol·K)" },
      ],
    },
    flow: {
      tex: String.raw`\tau = \frac{3600\,\mathrm{s}}{10\,000} = 0.36\,\mathrm{s}`,
      symbols: [{ tex: String.raw`\tau`, key: "ammonia_tau", unit: "s" }],
    },
  },
  still: {
    vapour: {
      tex: String.raw`\begin{gathered} y\,P = x_1\,\gamma_1\,p_1(T) \\ w = 10.08\,\% \end{gathered}`,
      symbols: [
        { tex: "y", key: "still_y" },
        { tex: "P", key: "still_P", unit: "atm" },
        { tex: "x_1", key: "still_x" },
        { tex: String.raw`\gamma_1`, key: "still_gamma" },
        { tex: "p_1", key: "still_p1", unit: "atm" },
        { tex: "T", key: "still_T", unit: "°C" },
        { tex: "w", key: "still_w", unit: "%" },
      ],
    },
    thrice: {
      tex: String.raw`\begin{gathered} w_1 = 53.10\,\% \\ w_2 = 77.70\,\% \\ w_3 = 84.95\,\% \end{gathered}`,
      symbols: [{ tex: "w_1, w_2, w_3", key: "still_w3", unit: "%" }],
    },
    stop: {
      tex: String.raw`w_\mathrm{v}(w^*) = w^* = 95.63\,\%`,
      symbols: [
        { tex: String.raw`w_\mathrm{v}`, key: "still_wv", unit: "%" },
        { tex: "w^*", key: "still_wstar", unit: "%" },
      ],
    },
    coldest: {
      tex: String.raw`T(w^*) = 78.2\,^\circ\mathrm{C}`,
      symbols: [
        { tex: "T", key: "still_T", unit: "°C" },
        { tex: "w^*", key: "still_wstar", unit: "%" },
      ],
    },
    above: {
      tex: String.raw`w_\mathrm{v}(98.07\,\%) = 97.90\,\%`,
      symbols: [{ tex: String.raw`w_\mathrm{v}`, key: "still_wv", unit: "%" }],
    },
    alike: {
      tex: String.raw`\begin{gathered} \frac{w_6}{1 - w_6} = (2.385 \cdot 2.594)^{3} \cdot \tfrac{1}{9} \\ {} = 26.3 \end{gathered}`,
      symbols: [{ tex: "w_6", key: "still_w6" }],
    },
  },
  radon: {
    house: {
      tex: String.raw`C = \frac{S}{v} = \frac{56}{1} = 56\,\mathrm{Bq/m^3}`,
      symbols: [
        { tex: "C", key: "radon_C", unit: "Bq/m³" },
        { tex: "S", key: "radon_S", unit: "Bq/(m³·h)" },
        { tex: "v", key: "radon_v", unit: "1/h" },
      ],
    },
    finland: {
      tex: String.raw`C = \frac{S}{v} = \frac{90}{0.5} = 180\,\mathrm{Bq/m^3}`,
      symbols: [
        { tex: "C", key: "radon_C", unit: "Bq/m³" },
        { tex: "S", key: "radon_S", unit: "Bq/(m³·h)" },
        { tex: "v", key: "radon_v", unit: "1/h" },
      ],
    },
    basement: {
      tex: String.raw`C_\mathrm{m} \approx 330\,\mathrm{Bq/m^3}`,
      symbols: [{ tex: String.raw`C_\mathrm{m}`, key: "radon_Cm", unit: "Bq/m³" }],
    },
    half_life: {
      tex: String.raw`C = C_0 \cdot 2^{-t/T} = 5\,\mathrm{Bq/m^3}`,
      symbols: [
        { tex: "C", key: "radon_C", unit: "Bq/m³" },
        { tex: "C_0", key: "radon_C0", unit: "Bq/m³" },
        { tex: "t", key: "radon_t", unit: "d" },
        { tex: "T", key: "radon_T", unit: "d" },
      ],
    },
    month: {
      tex: String.raw`\begin{gathered} C = \frac{S}{\lambda - \lambda_\mathrm{Ra}} \left(\mathrm{e}^{-\lambda_\mathrm{Ra} t} - \mathrm{e}^{-\lambda t}\right) \\ {} + C_0\,\mathrm{e}^{-\lambda t} = 6062.8\,\mathrm{Bq/m^3} \end{gathered}`,
      symbols: [
        { tex: "C", key: "radon_C", unit: "Bq/m³" },
        { tex: "S", key: "radon_Si", unit: "Bq/(m³·h)" },
        { tex: String.raw`\lambda`, key: "radon_l", unit: "1/h" },
        { tex: String.raw`\lambda_\mathrm{Ra}`, key: "radon_lRa", unit: "1/h" },
        { tex: "C_0", key: "radon_C0", unit: "Bq/m³" },
        { tex: "t", key: "radon_t", unit: "h" },
      ],
    },
    chain: {
      tex: String.raw`\begin{gathered} A = \lambda_3 \lambda_4 \lambda_5 \Biggl( \\ S \sum_{i=1}^{5} \frac{\mathrm{e}^{-\lambda_i t}}{\prod_{j \ne i} (\lambda_j - \lambda_i)} \\ {} + C_0 \sum_{i=2}^{5} \frac{\mathrm{e}^{-\lambda_i t}}{\prod_{j \ge 2,\, j \ne i} (\lambda_j - \lambda_i)} \Biggr) \\ {} = 92.9\,\mathrm{Bq/m^3} \end{gathered}`,
      symbols: [
        { tex: "A", key: "radon_A5", unit: "Bq/m³" },
        { tex: "S", key: "radon_Si", unit: "Bq/(m³·h)" },
        { tex: String.raw`\lambda_1, \ldots, \lambda_5`, key: "radon_li", unit: "1/h" },
        { tex: "C_0", key: "radon_C0", unit: "Bq/m³" },
        { tex: "t", key: "radon_t", unit: "h" },
      ],
    },
  },
  soap: {
    eleven: {
      tex: String.raw`\begin{gathered} \log_{10} \frac{c_\mathrm{K}}{1\ \mathrm{mmol/L}} \\ {} = 4.521 - 0.3007 \cdot 11 \\ c_\mathrm{K} = 16.3\ \mathrm{mmol/L} \end{gathered}`,
      symbols: [{ tex: String.raw`c_\mathrm{K}`, key: "soap_cmc", unit: "mmol/L" }],
    },
    sds: {
      tex: String.raw`\begin{gathered} \log_{10} \frac{c_\mathrm{K}}{1\ \mathrm{mmol/L}} \\ {} = 4.521 - 0.3007 \cdot 12 \\ c_\mathrm{K} = 8.18\ \mathrm{mmol/L} \end{gathered}`,
      symbols: [{ tex: String.raw`c_\mathrm{K}`, key: "soap_cmc", unit: "mmol/L" }],
    },
    singles: {
      tex: String.raw`\begin{gathered} s = \left( \frac{C - s}{n K} \right)^{1/n} \\ {} = 9.08\ \mathrm{mmol/L} \end{gathered}`,
      symbols: [
        { tex: "s", key: "soap_s", unit: "mmol/L" },
        { tex: "C", key: "soap_C", unit: "mmol/L" },
        { tex: "n", key: "soap_n" },
        { tex: "K", key: "soap_K", unit: "(mmol/L)¹⁻ⁿ" },
      ],
    },
    ball: {
      tex: String.raw`n = 62`,
      symbols: [{ tex: "n", key: "soap_nm" }],
    },
    grease: {
      tex: String.raw`G = 0.67\ \mathrm{g/L}`,
      symbols: [{ tex: "G", key: "soap_G", unit: "g/L" }],
    },
    price: {
      tex: String.raw`\frac{m_\mathrm{S}}{m_\mathrm{F}} = \frac{56}{2} \cdot \frac{288.38}{226.448} = 35.7`,
      symbols: [
        { tex: String.raw`m_\mathrm{S}`, key: "soap_mS", unit: "g" },
        { tex: String.raw`m_\mathrm{F}`, key: "soap_mF", unit: "g" },
      ],
    },
  },
  titration: {
    before: {
      tex: String.raw`\begin{gathered} \mathrm{pH} = -\log_{10} \frac{0.0100\,\mathrm{mmol}}{49.90\,\mathrm{mL}} \\ {} = 3.698 \end{gathered}`,
      symbols: [{ tex: String.raw`\mathrm{pH}`, key: "titration_pH" }],
    },
    after: {
      tex: String.raw`\begin{gathered} [\mathrm{OH^-}] = \frac{0.0100\,\mathrm{mmol}}{50.10\,\mathrm{mL}} \\ \mathrm{pH} = 14 + \log_{10} [\mathrm{OH^-}] \\ {} = 10.300 \end{gathered}`,
      symbols: [
        { tex: String.raw`[\mathrm{OH^-}]`, key: "titration_OH", unit: "mol/L" },
        { tex: String.raw`\mathrm{pH}`, key: "titration_pH" },
      ],
    },
    vinegar: {
      tex: String.raw`\begin{gathered} [\mathrm{OH^-}] = \sqrt{\frac{K_w}{K_a} \cdot \frac{c}{2}} \\ {} = 5.34 \cdot 10^{-6}\ \mathrm{mol/L} \end{gathered}`,
      symbols: [
        { tex: String.raw`[\mathrm{OH^-}]`, key: "titration_OH", unit: "mol/L" },
        { tex: "K_w", key: "titration_Kw", unit: "(mol/L)²" },
        { tex: "K_a", key: "titration_Ka", unit: "mol/L" },
        { tex: "c", key: "titration_c", unit: "mol/L" },
      ],
    },
    half: {
      tex: String.raw`\begin{gathered} \mathrm{pH} = \mathrm{p}K_a + \log_{10} \frac{[\mathrm{A^-}]}{[\mathrm{HA}]} \\ {} = \mathrm{p}K_a \end{gathered}`,
      symbols: [
        { tex: String.raw`\mathrm{pH}`, key: "titration_pH" },
        { tex: String.raw`\mathrm{p}K_a`, key: "titration_pKa" },
        { tex: String.raw`[\mathrm{A^-}]`, key: "titration_A", unit: "mol/L" },
        { tex: String.raw`[\mathrm{HA}]`, key: "titration_HA", unit: "mol/L" },
      ],
    },
    thin: {
      tex: String.raw`\begin{gathered} x\,(x - d) = K_w \\ \mathrm{pH} = 14 + \log_{10} x \end{gathered}`,
      symbols: [
        { tex: "x", key: "titration_x", unit: "mol/L" },
        { tex: "d", key: "titration_d", unit: "mol/L" },
        { tex: "K_w", key: "titration_Kw", unit: "(mol/L)²" },
        { tex: String.raw`\mathrm{pH}`, key: "titration_pH" },
      ],
    },
    pink: {
      tex: String.raw`\begin{gathered} f = \frac{K_1 K_2}{h^2 + K_1 h + K_1 K_2} \\ {} = 0.740 \end{gathered}`,
      symbols: [
        { tex: "f", key: "titration_f" },
        { tex: "h", key: "titration_h", unit: "mol/L" },
        { tex: "K_1, K_2", key: "titration_K12", unit: "mol/L" },
      ],
    },
  },
  balmer: {
    red: {
      tex: String.raw`\lambda = \frac{1}{n_\text{L}} \cdot \frac{1}{R_\text{H}\left(\frac{1}{4} - \frac{1}{9}\right)} = 656.29\,\mathrm{nm}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "balmer_lambda", unit: "nm" },
        { tex: String.raw`n_\text{L}`, key: "balmer_nL" },
        { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
      ],
    },
    limit: {
      tex: String.raw`B = \frac{1}{n_\text{L}} \cdot \frac{4}{R_\text{H}} = 364.60\,\mathrm{nm}`,
      symbols: [
        { tex: "B", key: "balmer_B", unit: "nm" },
        { tex: String.raw`n_\text{L}`, key: "balmer_nL" },
        { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
      ],
    },
    lyman: {
      tex: String.raw`\lambda_0 = \frac{1}{R_\text{H}\left(1 - \frac{1}{4}\right)} = 121.568\,\mathrm{nm}`,
      symbols: [
        { tex: String.raw`\lambda_0`, key: "balmer_lambda0", unit: "nm" },
        { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
      ],
    },
    let_go: {
      tex: String.raw`-E_1 = h\,c\,R_\text{H} = 13.598\,\mathrm{eV}`,
      symbols: [
        { tex: "E_1", key: "balmer_E1", unit: "eV" },
        { tex: "h", key: "balmer_h", unit: "eV·s" },
        { tex: "c", key: "balmer_c", unit: "m/s" },
        { tex: String.raw`R_\text{H}`, key: "balmer_RH", unit: "1/m" },
      ],
    },
    sun_sodium: {
      tex: String.raw`\left|\lambda_1 - \lambda_2\right| < \Delta = 0.1\,\mathrm{nm}`,
      symbols: [
        { tex: String.raw`\lambda_1`, key: "balmer_l1", unit: "nm" },
        { tex: String.raw`\lambda_2`, key: "balmer_l2", unit: "nm" },
        { tex: String.raw`\Delta`, key: "balmer_Delta", unit: "nm" },
      ],
    },
    coarse: {
      tex: String.raw`N = 4 + 1 = 5, \qquad \Delta = 2.5\,\mathrm{nm}`,
      symbols: [
        { tex: "N", key: "balmer_N" },
        { tex: String.raw`\Delta`, key: "balmer_Delta", unit: "nm" },
      ],
    },
  },
  bragg: {
    first: {
      tex: String.raw`2\theta = 2\arcsin\frac{\lambda}{2d} = 2\arcsin\frac{1.5405\ \text{Å}}{2 \cdot 2.821\ \text{Å}}`,
      symbols: [
        { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
        { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
        { tex: "d", key: "bragg_d", unit: "Å" },
      ],
    },
    second: {
      tex: String.raw`2\theta = 2\arcsin\frac{\lambda}{2d} = 2\arcsin\frac{1.5405\ \text{Å}}{2 \cdot 1.994\ \text{Å}}`,
      symbols: [
        { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
        { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
        { tex: "d", key: "bragg_d", unit: "Å" },
      ],
    },
    fourth: {
      tex: String.raw`2\theta = 2\arcsin\frac{\lambda}{2d} = 2\arcsin\frac{1.5405\ \text{Å}}{2 \cdot 1.261\ \text{Å}}`,
      symbols: [
        { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
        { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
        { tex: "d", key: "bragg_d", unit: "Å" },
      ],
    },
    width: {
      tex: String.raw`\beta = \frac{0.88\,\lambda}{N\,d\,\cos\theta} = \frac{0.88 \cdot 1.5405\ \text{Å}}{20 \cdot 2.821\ \text{Å} \cdot \cos 15.85^\circ}`,
      symbols: [
        { tex: String.raw`\beta`, key: "bragg_beta", unit: "rad" },
        { tex: String.raw`\lambda`, key: "bragg_lambda", unit: "Å" },
        { tex: "N", key: "bragg_N" },
        { tex: "d", key: "bragg_d", unit: "Å" },
        { tex: String.raw`\theta`, key: "bragg_theta", unit: "°" },
      ],
    },
    honey: {
      tex: String.raw`\frac{I_1}{I_2} = \frac{\left|1 + e^{2\pi i/3}\right|^2}{\left|1 + 1\right|^2} = \frac{1}{4}`,
      symbols: [{ tex: "I_1, I_2", key: "bragg_I" }],
    },
    golden: {
      tex: String.raw`\frac{d_1}{d_3} = \varphi^2 = \left(\frac{1 + \sqrt5}{2}\right)^{\!2}`,
      symbols: [
        { tex: "d_1, d_3", key: "bragg_dn", unit: "pm" },
        { tex: String.raw`\varphi`, key: "bragg_phi" },
      ],
    },
  },
  electrons: {
    wave: {
      tex: String.raw`\lambda = \frac{h}{\sqrt{2m\,eU}} = 50\ \text{pm}, \qquad U = 600\ \text{V}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
        { tex: "h", key: "electrons_h", unit: "J·s" },
        { tex: "m", key: "electrons_m", unit: "kg" },
        { tex: "e", key: "electrons_e", unit: "C" },
        { tex: "U", key: "electrons_U", unit: "V" },
      ],
    },
    stripe: {
      tex: String.raw`s = \frac{\lambda\,L}{d} = \frac{50\ \text{pm} \cdot 1\ \text{m}}{272\ \text{nm}}`,
      symbols: [
        { tex: "s", key: "electrons_s", unit: "mm" },
        { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
        { tex: "L", key: "electrons_L", unit: "m" },
        { tex: "d", key: "electrons_d", unit: "nm" },
      ],
    },
    mask: {
      tex: String.raw`n = \frac{b}{z} \cdot \frac{d}{\lambda} = \frac{2250\ \text{nm}}{240\ \text{µm}} \cdot \frac{272\ \text{nm}}{50\ \text{pm}} \approx 50`,
      symbols: [
        { tex: "n", key: "electrons_n" },
        { tex: "b", key: "electrons_b", unit: "nm" },
        { tex: "z", key: "electrons_z", unit: "µm" },
        { tex: "d", key: "electrons_d", unit: "nm" },
        { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
      ],
    },
    fast: {
      tex: String.raw`\lambda = \frac{h}{\sqrt{2m\,eU\left(1 + \dfrac{eU}{2mc^2}\right)}}, \qquad U = 50\ \text{kV}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
        { tex: "h", key: "electrons_h", unit: "J·s" },
        { tex: "m", key: "electrons_m", unit: "kg" },
        { tex: "e", key: "electrons_e", unit: "C" },
        { tex: "U", key: "electrons_U", unit: "V" },
        { tex: "c", key: "electrons_c", unit: "m/s" },
      ],
    },
    biprism: {
      tex: String.raw`s = \frac{\lambda}{2\beta} = \frac{5.4\ \text{pm}}{8 \cdot 10^{-6}}`,
      symbols: [
        { tex: "s", key: "electrons_s", unit: "nm" },
        { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
        { tex: String.raw`2\beta`, key: "electrons_beta", unit: "rad" },
      ],
    },
    known: {
      tex: String.raw`V = \sqrt{1 - D^2} = \sqrt{1 - 0.6^2}`,
      symbols: [
        { tex: "V", key: "electrons_V" },
        { tex: "D", key: "electrons_D" },
      ],
    },
  },
  tunnel: {
    wires: {
      tex: String.raw`T \approx 16\,\frac{E}{V}\left(1 - \frac{E}{V}\right)e^{-2\beta a} = 3.36\,e^{-17.75}, \qquad E = 7\ \text{eV}, \quad V = 10\ \text{eV}, \quad a = 1\ \text{nm}`,
      symbols: [
        { tex: "T", key: "tunnel_T" },
        { tex: "E", key: "tunnel_E", unit: "eV" },
        { tex: "V", key: "tunnel_V", unit: "eV" },
        { tex: String.raw`\beta`, key: "tunnel_beta", unit: "1/nm" },
        { tex: "a", key: "tunnel_a", unit: "nm" },
      ],
    },
    page: {
      tex: String.raw`T = \frac{1}{1 + \dfrac{V^2 \sinh^2(k_1 a)}{4E\,(V - E)}}, \qquad k_1 = \frac{\sqrt{2m\,(V - E)}}{\hbar}`,
      symbols: [
        { tex: "T", key: "tunnel_T" },
        { tex: "E", key: "tunnel_E", unit: "eV" },
        { tex: "V", key: "tunnel_V", unit: "eV" },
        { tex: "a", key: "tunnel_a", unit: "nm" },
        { tex: "k_1", key: "tunnel_beta", unit: "1/nm" },
        { tex: "m", key: "tunnel_m", unit: "keV/c²" },
        { tex: String.raw`\hbar`, key: "tunnel_hbar", unit: "keV·nm/c" },
      ],
    },
    level: {
      tex: String.raw`T = \frac{1}{1 + \dfrac{m a^2 V}{2\hbar^2}}, \qquad E = V = 5\ \text{eV}, \quad a = 0.5\ \text{nm}`,
      symbols: [
        { tex: "T", key: "tunnel_T" },
        { tex: "E", key: "tunnel_E", unit: "eV" },
        { tex: "V", key: "tunnel_V", unit: "eV" },
        { tex: "a", key: "tunnel_a", unit: "nm" },
        { tex: "m", key: "tunnel_m", unit: "keV/c²" },
        { tex: String.raw`\hbar`, key: "tunnel_hbar", unit: "keV·nm/c" },
      ],
    },
    nothing_back: {
      tex: String.raw`k_1 a = n\,\pi \ \Rightarrow\ T = 1, \qquad n = 1`,
      symbols: [
        { tex: "k_1", key: "tunnel_k1", unit: "1/nm" },
        { tex: "a", key: "tunnel_a", unit: "nm" },
        { tex: "n", key: "tunnel_n" },
        { tex: "T", key: "tunnel_T" },
      ],
    },
    angstrom: {
      tex: String.raw`\frac{T(a)}{T(a + 0.1\ \text{nm})} \approx 10`,
      symbols: [
        { tex: "T(a)/T(a + 0.1)", key: "tunnel_ratio" },
        { tex: "a", key: "tunnel_a", unit: "nm" },
      ],
    },
    packet: {
      tex: String.raw`\overline{T} = \int T(k)\,\frac{1}{\sigma_k\sqrt{2\pi}}\,e^{-(k - k_0)^2/(2\sigma_k^2)}\,\mathrm{d}k`,
      symbols: [
        { tex: String.raw`\overline{T}`, key: "tunnel_Tbar" },
        { tex: "k", key: "tunnel_k", unit: "1/nm" },
        { tex: "k_0", key: "tunnel_k0", unit: "1/nm" },
        { tex: String.raw`\sigma_k`, key: "tunnel_sigmak", unit: "1/nm" },
      ],
    },
  },
  electrolysis: {
    faraday: {
      tex: String.raw`V = \frac{Q}{2F}\,V_\mathrm{m}, \qquad Q = 0.5\,\mathrm{A} \cdot 600\,\mathrm{s}`,
      symbols: [
        { tex: "V", key: "electrolysis_V", unit: "mL" },
        { tex: "Q", key: "electrolysis_Q", unit: "C" },
        { tex: "F", key: "electrolysis_F", unit: "C/mol" },
        { tex: String.raw`V_\mathrm{m}`, key: "electrolysis_Vm", unit: "mL/mol" },
      ],
    },
    grains: {
      tex: String.raw`r = \frac{V_{\mathrm{H_2}}}{V_{\mathrm{O_2}}} = \frac{142}{72} = 1.972`,
      symbols: [{ tex: "r", key: "electrolysis_r" }],
    },
    least: {
      tex: String.raw`U_{\min} = \frac{\Delta G}{2F}`,
      symbols: [
        { tex: String.raw`U_{\min}`, key: "electrolysis_Umin", unit: "V" },
        { tex: String.raw`\Delta G`, key: "electrolysis_G", unit: "J/mol" },
        { tex: "F", key: "electrolysis_F", unit: "C/mol" },
      ],
    },
    whole: {
      tex: String.raw`w = \frac{2\,F\,U}{M}, \qquad U = 1.48\,\mathrm{V}`,
      symbols: [
        { tex: "w", key: "electrolysis_w", unit: "J/kg" },
        { tex: "U", key: "electrolysis_U", unit: "V" },
        { tex: "F", key: "electrolysis_F", unit: "C/mol" },
        { tex: "M", key: "electrolysis_M", unit: "kg/mol" },
      ],
    },
    industry: {
      tex: String.raw`w = \frac{2\,F\,U}{M}, \qquad U = 1.9\,\mathrm{V}`,
      symbols: [
        { tex: "w", key: "electrolysis_w", unit: "J/kg" },
        { tex: "U", key: "electrolysis_U", unit: "V" },
        { tex: "F", key: "electrolysis_F", unit: "C/mol" },
        { tex: "M", key: "electrolysis_M", unit: "kg/mol" },
      ],
    },
    share: {
      tex: String.raw`\eta = \frac{U_{\mathrm{H}}}{U} = \frac{1.48\,\mathrm{V}}{1.9\,\mathrm{V}}`,
      symbols: [
        { tex: String.raw`\eta`, key: "electrolysis_eta" },
        { tex: String.raw`U_{\mathrm{H}}`, key: "electrolysis_UH", unit: "V" },
        { tex: "U", key: "electrolysis_U", unit: "V" },
      ],
    },
  },
  goldfoil: {
    table: {
      tex: String.raw`\varphi = 2\arctan\frac{b}{2p}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "goldfoil_phi", unit: "rad" },
        { tex: "b", key: "goldfoil_b", unit: "m" },
        { tex: "p", key: "goldfoil_p", unit: "m" },
      ],
    },
    nearest: {
      tex: String.raw`d = \frac{k \cdot 2e \cdot Z e}{\tfrac{1}{2}\,m\,v^2}`,
      symbols: [
        { tex: "d", key: "goldfoil_d", unit: "m" },
        { tex: "k", key: "goldfoil_k", unit: "N·m²/C²" },
        { tex: "Z", key: "goldfoil_Z" },
        { tex: "e", key: "goldfoil_e", unit: "C" },
        { tex: "m", key: "goldfoil_m", unit: "kg" },
        { tex: "v", key: "goldfoil_v", unit: "m/s" },
      ],
    },
    soft: {
      tex: String.raw`\varphi = 2\arctan\frac{k \cdot 2e \cdot Z e}{m\,v^2\,R}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "goldfoil_phi", unit: "rad" },
        { tex: "k", key: "goldfoil_k", unit: "N·m²/C²" },
        { tex: "Z", key: "goldfoil_Z" },
        { tex: "e", key: "goldfoil_e", unit: "C" },
        { tex: "m", key: "goldfoil_m", unit: "kg" },
        { tex: "v", key: "goldfoil_v", unit: "m/s" },
        { tex: "R", key: "goldfoil_R", unit: "m" },
      ],
    },
    counts: {
      tex: String.raw`\frac{N(15^\circ)}{N(150^\circ)} = \frac{\sin^4 75^\circ}{\sin^4 7.5^\circ}`,
      symbols: [{ tex: "N", key: "goldfoil_N" }],
    },
    screen: {
      tex: String.raw`y = \frac{n\,t\,d^2 A}{16\,r^2 \sin^4(\varphi/2)}`,
      symbols: [
        { tex: "y", key: "goldfoil_y" },
        { tex: "n", key: "goldfoil_n", unit: "1/m³" },
        { tex: "t", key: "goldfoil_t", unit: "m" },
        { tex: "d", key: "goldfoil_d", unit: "m" },
        { tex: "A", key: "goldfoil_A", unit: "m²" },
        { tex: "r", key: "goldfoil_r", unit: "m" },
        { tex: String.raw`\varphi`, key: "goldfoil_phi", unit: "rad" },
      ],
    },
    ball: {
      tex: String.raw`S = \frac{3 Z\,k\,e^2}{E}`,
      symbols: [
        { tex: "S", key: "goldfoil_S", unit: "m" },
        { tex: "Z", key: "goldfoil_Z" },
        { tex: "k", key: "goldfoil_k", unit: "N·m²/C²" },
        { tex: "e", key: "goldfoil_e", unit: "C" },
        { tex: "E", key: "goldfoil_E", unit: "J" },
      ],
    },
  },
  glowstick: {
    share: {
      tex: String.raw`e^{-E/(RT)} = e^{-50\,000/(8.31\,\cdot\,293)} = 1.21\cdot 10^{-9}`,
      symbols: [
        { tex: "E", key: "glowstick_E", unit: "kJ/mol" },
        { tex: "R", key: "glowstick_R", unit: "J/(mol·K)" },
        { tex: "T", key: "glowstick_T", unit: "K" },
      ],
    },
    double: {
      tex: String.raw`\frac{k(30\,^\circ\mathrm{C})}{k(20\,^\circ\mathrm{C})} = \frac{2.38\cdot 10^{-9}}{1.21\cdot 10^{-9}} = 1.97`,
      symbols: [{ tex: "k", key: "glowstick_k", unit: "1/min" }],
    },
    cooler: {
      tex: String.raw`\frac{t_{1/2}(14\,^\circ\mathrm{C})}{t_{1/2}(24\,^\circ\mathrm{C})} \approx 2`,
      symbols: [{ tex: String.raw`t_{1/2}`, key: "glowstick_half", unit: "min" }],
    },
    warmer: {
      tex: String.raw`\frac{I(34\,^\circ\mathrm{C})}{I(24\,^\circ\mathrm{C})} \approx 2`,
      symbols: [{ tex: "I", key: "glowstick_I" }],
    },
    milk: {
      tex: String.raw`\frac{t(4\,^\circ\mathrm{C})}{t(25\,^\circ\mathrm{C})} = \frac{404\,\mathrm{h}}{53\,\mathrm{h}} = 7.62`,
      symbols: [{ tex: "t", key: "glowstick_t", unit: "h" }],
    },
    school: {
      tex: String.raw`E = R\,\frac{\ln\left(I_2/I_1\right)}{1/T_1 - 1/T_2} \approx 58.6\,\tfrac{\mathrm{kJ}}{\mathrm{mol}}`,
      symbols: [
        { tex: "E", key: "glowstick_E", unit: "kJ/mol" },
        { tex: "I_1,\\ I_2", key: "glowstick_I12" },
        { tex: "T_1,\\ T_2", key: "glowstick_T12", unit: "K" },
        { tex: "R", key: "glowstick_R", unit: "J/(mol·K)" },
      ],
    },
  },
  candle: {
    co2: {
      tex: String.raw`\begin{gathered} m_{\mathrm{CO_2}} = \frac{m}{M_w} \cdot 25\,M_{\mathrm{CO_2}} \\ = 19.65\,\mathrm{g} \end{gathered}`,
      symbols: [
        { tex: String.raw`m_{\mathrm{CO_2}}`, key: "candle_mc", unit: "g" },
        { tex: "m", key: "candle_m", unit: "g" },
        { tex: "M_w", key: "candle_Mw", unit: "g/mol" },
        { tex: String.raw`M_{\mathrm{CO_2}}`, key: "candle_Mc", unit: "g/mol" },
      ],
    },
    faraday: {
      tex: String.raw`\frac{m_{\mathrm{CO_2}}}{m_{\mathrm{C}}} = \frac{6 + 16}{6} = 3.667`,
      symbols: [
        { tex: String.raw`m_{\mathrm{CO_2}}`, key: "candle_mc", unit: "g" },
        { tex: String.raw`m_{\mathrm{C}}`, key: "candle_mC", unit: "g" },
      ],
    },
    gain: {
      tex: String.raw`\begin{gathered} \Delta = m_{\mathrm{O_2}} = \frac{m}{M_w} \cdot 38\,M_{\mathrm{O_2}} \\ = 21.72\,\mathrm{g} \end{gathered}`,
      symbols: [
        { tex: String.raw`\Delta`, key: "candle_D", unit: "g" },
        { tex: String.raw`m_{\mathrm{O_2}}`, key: "candle_mo", unit: "g" },
        { tex: "m", key: "candle_m", unit: "g" },
        { tex: "M_w", key: "candle_Mw", unit: "g/mol" },
        { tex: String.raw`M_{\mathrm{O_2}}`, key: "candle_Mo", unit: "g/mol" },
      ],
    },
    heat: {
      tex: String.raw`P = r\,h = \frac{0.105\,\mathrm{g}}{60\,\mathrm{s}} \cdot 43.8\,\frac{\mathrm{kJ}}{\mathrm{g}}`,
      symbols: [
        { tex: "P", key: "candle_P", unit: "W" },
        { tex: "r", key: "candle_r", unit: "g/s" },
        { tex: "h", key: "candle_h", unit: "kJ/g" },
      ],
    },
    stearin: {
      tex: String.raw`\begin{gathered} P = r \bigg(\frac{H}{M_w} \\ {} - w_{\mathrm{H}} \cdot \frac{46.5 - 43.3}{0.1477}\bigg) \end{gathered}`,
      symbols: [
        { tex: "P", key: "candle_P", unit: "W" },
        { tex: "r", key: "candle_r", unit: "g/s" },
        { tex: "H", key: "candle_H", unit: "kJ/mol" },
        { tex: "M_w", key: "candle_Mw", unit: "g/mol" },
        { tex: String.raw`w_{\mathrm{H}}`, key: "candle_wH" },
      ],
    },
    beaker: {
      tex: String.raw`t_\mathrm{out} \approx 13\,\mathrm{s}`,
      symbols: [{ tex: String.raw`t_\mathrm{out}`, key: "candle_t", unit: "s" }],
    },
  },
  quantumdot: {
    vial_blue: {
      tex: String.raw`D = 1.6122\!\cdot\!10^{-9}\lambda^4 - 2.6575\!\cdot\!10^{-6}\lambda^3 + 1.6242\!\cdot\!10^{-3}\lambda^2 - 0.4277\,\lambda + 41.57`,
      symbols: [
        { tex: "D", key: "quantumdot_D", unit: "nm" },
        { tex: String.raw`\lambda`, key: "quantumdot_lambda_abs", unit: "nm" },
      ],
    },
    vial_red: {
      tex: String.raw`D = 1.6122\!\cdot\!10^{-9}\lambda^4 - 2.6575\!\cdot\!10^{-6}\lambda^3 + 1.6242\!\cdot\!10^{-3}\lambda^2 - 0.4277\,\lambda + 41.57`,
      symbols: [
        { tex: "D", key: "quantumdot_D", unit: "nm" },
        { tex: String.raw`\lambda`, key: "quantumdot_lambda_abs", unit: "nm" },
      ],
    },
    sample_2007: {
      tex: String.raw`D = 1.6122\!\cdot\!10^{-9}\lambda^4 - 2.6575\!\cdot\!10^{-6}\lambda^3 + 1.6242\!\cdot\!10^{-3}\lambda^2 - 0.4277\,\lambda + 41.57`,
      symbols: [
        { tex: "D", key: "quantumdot_D", unit: "nm" },
        { tex: String.raw`\lambda`, key: "quantumdot_lambda_abs", unit: "nm" },
      ],
    },
    electron_level: {
      tex: String.raw`E_1 = \frac{h^2}{8\,m_e\,R^2}`,
      symbols: [
        { tex: "E_1", key: "quantumdot_E1", unit: "J" },
        { tex: "h", key: "quantumdot_h", unit: "J·s" },
        { tex: "m_e", key: "quantumdot_me", unit: "kg" },
        { tex: "R", key: "quantumdot_R", unit: "m" },
      ],
    },
    box_sum: {
      tex: String.raw`E = E_g + \frac{h^2}{8R^2}\left(\frac{1}{m_e} + \frac{1}{m_h}\right) - \frac{1.8\,e^2}{4\pi\varepsilon_0\varepsilon R}`,
      symbols: [
        { tex: "E", key: "quantumdot_E", unit: "J" },
        { tex: "E_g", key: "quantumdot_Eg", unit: "J" },
        { tex: "h", key: "quantumdot_h", unit: "J·s" },
        { tex: "R", key: "quantumdot_R", unit: "m" },
        { tex: "m_e", key: "quantumdot_me", unit: "kg" },
        { tex: "m_h", key: "quantumdot_mh", unit: "kg" },
        { tex: "e", key: "quantumdot_e", unit: "C" },
        { tex: String.raw`\varepsilon_0`, key: "quantumdot_eps0", unit: "F/m" },
        { tex: String.raw`\varepsilon`, key: "quantumdot_eps" },
      ],
    },
    atoms: {
      tex: String.raw`N = 2\,\frac{\pi}{6}\,\frac{D^3 \varrho\,N_A}{M}`,
      symbols: [
        { tex: "N", key: "quantumdot_N" },
        { tex: "D", key: "quantumdot_D", unit: "m" },
        { tex: String.raw`\varrho`, key: "quantumdot_rho", unit: "kg/m³" },
        { tex: "N_A", key: "quantumdot_NA", unit: "1/mol" },
        { tex: "M", key: "quantumdot_M", unit: "kg/mol" },
      ],
    },
  },
  photonkey: {
    half: {
      tex: String.raw`k = \frac{1}{2}`,
      symbols: [{ tex: "k", key: "photonkey_k" }],
    },
    quarter: {
      tex: String.raw`e = \frac{1}{2}\cdot\frac{1}{2} = \frac{1}{4}`,
      symbols: [{ tex: "e", key: "photonkey_e" }],
    },
    learned: {
      tex: String.raw`I = \frac{1 + 0}{2}`,
      symbols: [{ tex: "I", key: "photonkey_I" }],
    },
    seventytwo: {
      tex: String.raw`U = \left(\frac{3}{4}\right)^{n}`,
      symbols: [
        { tex: "U", key: "photonkey_U" },
        { tex: "n", key: "photonkey_n" },
      ],
    },
    limit: {
      tex: String.raw`1 - 2\,h(e) = 0\,,\quad h(e) = -e\log_2 e - (1 - e)\log_2(1 - e)`,
      symbols: [
        { tex: "e", key: "photonkey_e" },
        { tex: "h", key: "photonkey_h" },
      ],
    },
    between: {
      tex: String.raw`e = 1 - c^2 - (1 - c)^2\,,\quad c = \cos^2\varphi`,
      symbols: [
        { tex: "e", key: "photonkey_e" },
        { tex: "c", key: "photonkey_c" },
        { tex: String.raw`\varphi`, key: "photonkey_phi", unit: "°" },
      ],
    },
  },
  spin: {
    split: {
      tex: String.raw`\Delta z = \frac{\mu_B\,\frac{\mathrm{d}B}{\mathrm{d}z}}{m}\left(\frac{L}{v}\right)^2`,
      symbols: [
        { tex: String.raw`\Delta z`, key: "gerlach_dz", unit: "m" },
        { tex: String.raw`\mu_B`, key: "gerlach_mu", unit: "J/T" },
        { tex: String.raw`\mathrm{d}B/\mathrm{d}z`, key: "gerlach_G", unit: "T/m" },
        { tex: "m", key: "gerlach_m", unit: "kg" },
        { tex: "L", key: "gerlach_L", unit: "m" },
        { tex: "v", key: "gerlach_v", unit: "m/s" },
      ],
    },
    speed: {
      tex: String.raw`v_\text{rms} = \sqrt{\frac{4kT}{m}}`,
      symbols: [
        { tex: String.raw`v_\text{rms}`, key: "gerlach_vrms", unit: "m/s" },
        { tex: "k", key: "gerlach_k", unit: "J/K" },
        { tex: "T", key: "gerlach_T", unit: "K" },
        { tex: "m", key: "gerlach_m", unit: "kg" },
      ],
    },
    again: {
      tex: String.raw`P = \cos^2 0^\circ = 1`,
      symbols: [{ tex: "P", key: "gerlach_P" }],
    },
    sideways: {
      tex: String.raw`1 - P = 1 - \cos^2 45^\circ = \frac{1}{2}`,
      symbols: [{ tex: "P", key: "gerlach_P" }],
    },
    angle: {
      tex: String.raw`P = \cos^2\frac{\theta}{2} = \frac{1 + \cos\theta}{2}`,
      symbols: [
        { tex: "P", key: "gerlach_P" },
        { tex: String.raw`\theta`, key: "gerlach_theta", unit: "rad" },
      ],
    },
    arrows: {
      tex: String.raw`P_\infty = \int_0^1 e^{-a c}\,\mathrm{d}c = \frac{1 - e^{-a}}{a}\,,\quad a = \frac{\mu_B\,\frac{\mathrm{d}B}{\mathrm{d}z}\,L^2}{4kT\,w}`,
      symbols: [
        { tex: String.raw`P_\infty`, key: "gerlach_Pinf" },
        { tex: "c", key: "gerlach_c" },
        { tex: "a", key: "gerlach_a" },
        { tex: String.raw`\mu_B`, key: "gerlach_mu", unit: "J/T" },
        { tex: String.raw`\mathrm{d}B/\mathrm{d}z`, key: "gerlach_G", unit: "T/m" },
        { tex: "L", key: "gerlach_L", unit: "m" },
        { tex: "k", key: "gerlach_k", unit: "J/K" },
        { tex: "T", key: "gerlach_T", unit: "K" },
        { tex: "w", key: "gerlach_w", unit: "m" },
      ],
    },
  },
  saltice: {
    coldest: {
      tex: String.raw`T_E = -21.12\,^\circ\mathrm{C}`,
      symbols: [{ tex: "T_E", key: "saltice_TE", unit: "°C" }],
    },
    twenty: {
      tex: String.raw`\begin{gathered} p = \frac{25}{25 + 100} = 20\,\% \\ T = -16.611\,^\circ\mathrm{C} \end{gathered}`,
      symbols: [
        { tex: "p", key: "saltice_p", unit: "%" },
        { tex: "T", key: "saltice_T", unit: "°C" },
      ],
    },
    line: {
      tex: String.raw`\begin{gathered} T = -i\,K_f\,b \\ {} = -2 \cdot 1.86 \cdot 0.171 \\ {} = -0.637\,^\circ\mathrm{C} \end{gathered}`,
      symbols: [
        { tex: "T", key: "saltice_T", unit: "°C" },
        { tex: "i", key: "saltice_i" },
        { tex: "K_f", key: "saltice_Kf", unit: "K·kg/mol" },
        { tex: "b", key: "saltice_b", unit: "mol/kg" },
      ],
    },
    gram: {
      tex: String.raw`\frac{M}{S} = 3.2`,
      symbols: [
        { tex: "M", key: "saltice_M", unit: "g" },
        { tex: "S", key: "saltice_S", unit: "g" },
      ],
    },
    store: {
      tex: String.raw`\frac{Q}{M + S} = 233\ \mathrm{J/g}`,
      symbols: [
        { tex: "Q", key: "saltice_Q", unit: "J" },
        { tex: "M", key: "saltice_M", unit: "g" },
        { tex: "S", key: "saltice_S", unit: "g" },
      ],
    },
    closed: {
      tex: String.raw`\begin{gathered} M = \frac{Z}{L + q - w} = 14.45\,\mathrm{g} \\ Z = 21.1 \cdot (100 \cdot 2.05 \\ {} + 5 \cdot 0.853) \end{gathered}`,
      symbols: [
        { tex: "M", key: "saltice_M", unit: "g" },
        { tex: "Z", key: "saltice_Z", unit: "J" },
        { tex: "L", key: "saltice_L", unit: "J/g" },
        { tex: "q", key: "saltice_q", unit: "J/g" },
        { tex: "w", key: "saltice_w", unit: "J/g" },
      ],
    },
  },
  entangled: {
    plan: {
      tex: String.raw`w = \frac{3}{4}`,
      symbols: [{ tex: "w", key: "entangled_w" }],
    },
    pair: {
      tex: String.raw`w = \cos^2\frac{\pi}{8}`,
      symbols: [{ tex: "w", key: "entangled_w" }],
    },
    sum: {
      tex: String.raw`S = 8\left(w - \frac{1}{2}\right) = 2\sqrt{2}`,
      symbols: [
        { tex: "S", key: "entangled_S" },
        { tex: "w", key: "entangled_w" },
      ],
    },
    delft: {
      tex: String.raw`p = \sum_{j=196}^{245} \binom{245}{j} \left(\frac{3}{4}\right)^{j} \left(\frac{1}{4}\right)^{245-j}`,
      symbols: [
        { tex: "p", key: "entangled_p" },
        { tex: "j", key: "entangled_j" },
      ],
    },
    noise: {
      tex: String.raw`w = \frac{1}{2} + \frac{V}{2\sqrt{2}}, \qquad V = \frac{1}{\sqrt{2}}`,
      symbols: [
        { tex: "w", key: "entangled_w" },
        { tex: "V", key: "entangled_V" },
      ],
    },
    silent: {
      tex: String.raw`P = \frac{\cos^2(\alpha - \beta)}{2} + \frac{\sin^2(\alpha - \beta)}{2}`,
      symbols: [
        { tex: "P", key: "entangled_P" },
        { tex: String.raw`\alpha`, key: "entangled_a", unit: "rad" },
        { tex: String.raw`\beta`, key: "entangled_b", unit: "rad" },
      ],
    },
  },
  packing: {
    rows: {
      tex: String.raw`\eta = \frac{\pi}{2\sqrt{3}} = 0.9069`,
      symbols: [{ tex: String.raw`\eta`, key: "packing_eta" }],
    },
    squares: {
      tex: String.raw`\eta = \frac{\pi\,(d/2)^2}{d^2} = \frac{\pi}{4} = 0.7854`,
      symbols: [
        { tex: String.raw`\eta`, key: "packing_eta" },
        { tex: "d", key: "packing_d", unit: "m" },
      ],
    },
    gap: { tex: "N = 6", symbols: [{ tex: "N", key: "packing_N" }] },
    space: {
      tex: String.raw`\eta_3 = \frac{\pi}{3\sqrt{2}} = 0.740480489`,
      symbols: [{ tex: String.raw`\eta_3`, key: "packing_eta3" }],
    },
    copper: {
      tex: String.raw`\rho = \frac{4\,m}{a^3} = \frac{4 \cdot 63.546\,\mathrm{g}\,/\,6.02214\cdot 10^{23}}{(3.615\cdot 10^{-8}\,\mathrm{cm})^3}`,
      symbols: [
        { tex: String.raw`\rho`, key: "packing_rho", unit: "g/cm³" },
        { tex: "m", key: "packing_m", unit: "g" },
        { tex: "a", key: "packing_a", unit: "cm" },
      ],
    },
    alone: {
      tex: String.raw`\bar h = \frac{\int h\,e^{-h/A}\,\mathrm{d}h}{\int e^{-h/A}\,\mathrm{d}h} \approx A`,
      symbols: [
        { tex: String.raw`\bar h`, key: "packing_hmean" },
        { tex: "A", key: "packing_A" },
      ],
    },
  },
  osmosis: {
    glucose: {
      tex: String.raw`\begin{gathered} \Pi = 0.30 \cdot 0.08206 \cdot 310 \\ {} = 7.6\,\mathrm{atm} \end{gathered}`,
      symbols: [{ tex: String.raw`\Pi`, key: "osmosis_Pi", unit: "atm" }],
    },
    pfeffer: {
      tex: String.raw`\Pi = \tfrac{2}{3}\,\mathrm{atm}`,
      symbols: [{ tex: String.raw`\Pi`, key: "osmosis_Pi", unit: "atm" }],
    },
    saline: {
      tex: String.raw`c = 2 \cdot \frac{9}{58.44} = 0.308\,\mathrm{mol/L}`,
      symbols: [{ tex: "c", key: "osmosis_c", unit: "mol/L" }],
    },
    burst: {
      tex: String.raw`\begin{gathered} c_\mathrm{b} = c_\mathrm{i}\,\frac{1 - b}{v_\mathrm{b} - b} \\ v_\mathrm{b} = \frac{A^{3/2}}{6\sqrt{\pi}\,V} = 1.45 \end{gathered}`,
      symbols: [
        { tex: String.raw`c_\mathrm{b}`, key: "osmosis_cb", unit: "mol/L" },
        { tex: String.raw`c_\mathrm{i}`, key: "osmosis_ci", unit: "mol/L" },
        { tex: "b", key: "osmosis_b" },
        { tex: String.raw`v_\mathrm{b}`, key: "osmosis_vb" },
        { tex: "A", key: "osmosis_A", unit: "µm²" },
        { tex: "V", key: "osmosis_V", unit: "µm³" },
      ],
    },
    sea: {
      tex: String.raw`\Pi \approx 27\,\mathrm{atm}`,
      symbols: [{ tex: String.raw`\Pi`, key: "osmosis_Pi", unit: "atm" }],
    },
    halfday: {
      tex: String.raw`\begin{gathered} w^2(12\,\mathrm{h}) = \tfrac{1}{2}\left(w^2(0) + w^2(24\,\mathrm{h})\right) \\ 75.5\,\mathrm{g} \cdot (0.25 + w) = 94.7\,\mathrm{g} \end{gathered}`,
      symbols: [{ tex: "w", key: "osmosis_w" }],
    },
  },
  laser: {
    mirror: {
      tex: String.raw`N^* = \frac{\ln(1/R)}{2q} = \frac{\ln 2}{2 \cdot 0.01}`,
      symbols: [
        { tex: "N^*", key: "laser_Nth" },
        { tex: "R", key: "laser_R" },
        { tex: "q", key: "laser_q" },
      ],
    },
    balance: {
      tex: String.raw`\begin{gathered} \frac{k\,n}{b\,(n + 1)} = \frac{p\,M}{1 + p + b\,n} \\ k = 3\,\ln(1/R) \end{gathered}`,
      symbols: [
        { tex: "n", key: "laser_n" },
        { tex: "k", key: "laser_k" },
        { tex: "b", key: "laser_b" },
        { tex: "p", key: "laser_p" },
        { tex: "M", key: "laser_M" },
        { tex: "R", key: "laser_R" },
      ],
    },
    clamped: {
      tex: String.raw`N \approx N^* = \frac{\ln(1/0.8)}{2 \cdot 0.01}`,
      symbols: [
        { tex: "N", key: "laser_N" },
        { tex: "N^*", key: "laser_Nth" },
      ],
    },
    dice: {
      tex: String.raw`B = k\,n = 3\,\ln 2 \cdot n`,
      symbols: [
        { tex: "B", key: "laser_B" },
        { tex: "k", key: "laser_k" },
        { tex: "n", key: "laser_n" },
      ],
    },
    lamp: {
      tex: String.raw`n = \frac{1}{e^{h c/(\lambda k_\mathrm{B} T)} - 1}`,
      symbols: [
        { tex: "n", key: "laser_n_mode" },
        { tex: "h", key: "laser_h", unit: "J·s" },
        { tex: "c", key: "laser_c", unit: "m/s" },
        { tex: String.raw`\lambda`, key: "laser_lambda", unit: "m" },
        { tex: String.raw`k_\mathrm{B}`, key: "laser_kB", unit: "J/K" },
        { tex: "T", key: "laser_T", unit: "K" },
      ],
    },
    tube: {
      tex: String.raw`n = \frac{P\,\lambda}{h\,c} \cdot \frac{2L}{c\,(1 - R)}`,
      symbols: [
        { tex: "n", key: "laser_n" },
        { tex: "P", key: "laser_P", unit: "W" },
        { tex: String.raw`\lambda`, key: "laser_lambda", unit: "m" },
        { tex: "h", key: "laser_h", unit: "J·s" },
        { tex: "c", key: "laser_c", unit: "m/s" },
        { tex: "L", key: "laser_L", unit: "m" },
        { tex: "R", key: "laser_R" },
      ],
    },
  },
  chromatography: {
    water: {
      tex: String.raw`h = 130\,\mathrm{mm}\,\sqrt{\frac{7.5\,\mathrm{min}}{30\,\mathrm{min}}}`,
      symbols: [{ tex: "h", key: "chromatography_h", unit: "mm" }],
    },
    held: {
      tex: String.raw`x = \frac{\ell}{1 + k}`,
      symbols: [
        { tex: "x", key: "chromatography_x", unit: "mm" },
        { tex: String.raw`\ell`, key: "chromatography_l", unit: "mm" },
        { tex: "k", key: "chromatography_k" },
      ],
    },
    tosses: {
      tex: String.raw`w = 4\,\delta\,\sqrt{n\,R_f\,(1 - R_f)}`,
      symbols: [
        { tex: "w", key: "chromatography_w", unit: "mm" },
        { tex: String.raw`\delta`, key: "chromatography_delta", unit: "mm" },
        { tex: "n", key: "chromatography_n" },
        { tex: "R_f", key: "chromatography_R" },
      ],
    },
    neighbours: {
      tex: String.raw`R_s = \frac{2\,(x_1 - x_2)}{w_1 + w_2}`,
      symbols: [
        { tex: "R_s", key: "chromatography_Rs" },
        { tex: "x_1, x_2", key: "chromatography_xs", unit: "mm" },
        { tex: "w_1, w_2", key: "chromatography_ws", unit: "mm" },
      ],
    },
    four_times: {
      tex: String.raw`R_s(4\,\ell) = \sqrt{4}\,R_s(\ell)`,
      symbols: [
        { tex: "R_s", key: "chromatography_Rs" },
        { tex: String.raw`\ell`, key: "chromatography_l", unit: "mm" },
      ],
    },
    overlap: {
      tex: String.raw`q(R_s = 1.5) = 0.0013`,
      symbols: [
        { tex: "q", key: "chromatography_q" },
        { tex: "R_s", key: "chromatography_Rs" },
      ],
    },
  },
  shielding: {
    lead: {
      tex: String.raw`x_{1/2} = \frac{\ln 2}{\mu}`,
      symbols: [
        { tex: "x_{1/2}", key: "shielding_half", unit: "mm" },
        { tex: String.raw`\mu`, key: "shielding_mu", unit: "1/mm" },
      ],
    },
    air: {
      tex: String.raw`R_{20} = R_{15}\,\frac{\varrho_{15}}{\varrho_{20}}`,
      symbols: [
        { tex: "R_{20}", key: "shielding_R20", unit: "mm" },
        { tex: "R_{15}", key: "shielding_R15" },
        { tex: String.raw`\varrho_{15}`, key: "shielding_rho15" },
        { tex: String.raw`\varrho_{20}`, key: "shielding_rho20" },
      ],
    },
    foil: {
      tex: String.raw`R_{\mathrm{Al}} = R_{15}\,\frac{\varrho_{15}}{\varrho_{\mathrm{Al}}}\sqrt{\frac{A_{\mathrm{Al}}}{A_{\mathrm{air}}}}`,
      symbols: [
        { tex: String.raw`R_{\mathrm{Al}}`, key: "shielding_RAl", unit: "mm" },
        { tex: "R_{15}", key: "shielding_R15" },
        { tex: String.raw`\varrho_{15}`, key: "shielding_rho15" },
        { tex: String.raw`\varrho_{\mathrm{Al}}`, key: "shielding_rhoAl" },
        { tex: String.raw`A_{\mathrm{Al}}`, key: "shielding_AAl" },
        { tex: String.raw`A_{\mathrm{air}}`, key: "shielding_Aair" },
      ],
    },
    metal: {
      tex: String.raw`R = \frac{E\left(2.096\,\frac{Z}{A} - 0.471\right) + 0.700\,\frac{Z}{A} - 0.453}{\varrho_{\mathrm{Al}}}`,
      symbols: [
        { tex: "R", key: "shielding_RAl", unit: "cm" },
        { tex: "E", key: "shielding_E" },
        { tex: "Z/A", key: "shielding_ZA" },
        { tex: String.raw`\varrho_{\mathrm{Al}}`, key: "shielding_rhoAl" },
      ],
    },
    thin: {
      tex: String.raw`x_{1/2} = \frac{\ln 2}{k\,\varrho_{\mathrm{Al}}}`,
      symbols: [
        { tex: "x_{1/2}", key: "shielding_half", unit: "cm" },
        { tex: "k", key: "shielding_k" },
        { tex: String.raw`\varrho_{\mathrm{Al}}`, key: "shielding_rhoAl" },
      ],
    },
    ten: {
      tex: String.raw`\frac{N}{N_0} = \left(\frac{1}{2}\right)^{10}`,
      symbols: [
        { tex: "N", key: "shielding_N" },
        { tex: "N_0", key: "shielding_N0" },
      ],
    },
  },
  binding: {
    helium: {
      tex: String.raw`Q = \bigl(4\,M_1 - M\bigr)\,c^2`,
      symbols: [
        { tex: "Q", key: "binding_Q", unit: "MeV" },
        { tex: "M_1", key: "binding_mpieces", unit: "u" },
        { tex: "M", key: "binding_mwhole", unit: "u" },
        { tex: "c", key: "binding_c", unit: "m/s" },
      ],
    },
    carbon: {
      tex: String.raw`Q = \bigl(3\,M_1 - M\bigr)\,c^2`,
      symbols: [
        { tex: "Q", key: "binding_Q", unit: "MeV" },
        { tex: "M_1", key: "binding_mpieces", unit: "u" },
        { tex: "M", key: "binding_mwhole", unit: "u" },
        { tex: "c", key: "binding_c", unit: "m/s" },
      ],
    },
    nickel: {
      tex: String.raw`\frac{B}{A} = \frac{(Z\,m_\mathrm{H} + N\,m_\mathrm{n} - M)\,c^2}{A}`,
      symbols: [
        { tex: "B", key: "binding_B", unit: "MeV" },
        { tex: "A", key: "binding_A" },
        { tex: "Z", key: "binding_Z" },
        { tex: "N", key: "binding_N" },
        { tex: String.raw`m_\mathrm{H}`, key: "binding_mH", unit: "u" },
        { tex: String.raw`m_\mathrm{n}`, key: "binding_mn", unit: "u" },
        { tex: "M", key: "binding_mwhole", unit: "u" },
        { tex: "c", key: "binding_c", unit: "m/s" },
      ],
    },
    drop: {
      tex: String.raw`\frac{B}{A} \approx a_V - \frac{a_S}{A^{1/3}} - \frac{a_C\,Z(Z-1)}{A^{4/3}} - \frac{a_A\,(N-Z)^2}{A^2} + \frac{a_P}{A^{3/2}}`,
      symbols: [
        { tex: "B", key: "binding_B", unit: "MeV" },
        { tex: "A", key: "binding_A" },
        { tex: "Z", key: "binding_Z" },
        { tex: "N", key: "binding_N" },
        { tex: "a_V", key: "binding_aV", unit: "MeV" },
        { tex: "a_S", key: "binding_aS", unit: "MeV" },
        { tex: "a_C", key: "binding_aC", unit: "MeV" },
        { tex: "a_A", key: "binding_aA", unit: "MeV" },
        { tex: "a_P", key: "binding_aP", unit: "MeV" },
      ],
    },
    uranium: {
      tex: String.raw`Q = \bigl(M - M_1 - M_2 - 2\,m_\mathrm{n}\bigr)\,c^2`,
      symbols: [
        { tex: "Q", key: "binding_Q", unit: "MeV" },
        { tex: "M", key: "binding_mwhole", unit: "u" },
        { tex: "M_1,\\, M_2", key: "binding_mpieces", unit: "u" },
        { tex: String.raw`m_\mathrm{n}`, key: "binding_mn", unit: "u" },
        { tex: "c", key: "binding_c", unit: "m/s" },
      ],
    },
    sun: {
      tex: String.raw`\frac{\Delta m}{\Delta t} = \frac{L}{c^2}`,
      symbols: [
        { tex: String.raw`\Delta m`, key: "binding_dm", unit: "kg" },
        { tex: String.raw`\Delta t`, key: "binding_dt", unit: "s" },
        { tex: "L", key: "binding_L", unit: "W" },
        { tex: "c", key: "binding_c", unit: "m/s" },
      ],
    },
  },
  isomers: {
    octanes: { tex: "a = 18", symbols: [{ tex: "a", key: "isomers_a" }] },
    thirty: { tex: String.raw`a = 4\,111\,846\,763`, symbols: [{ tex: "a", key: "isomers_a" }] },
    isobutane: { tex: String.raw`w = 3 \cdot 1 + 3 \cdot 2 = 9`, symbols: [{ tex: "w", key: "isomers_w" }] },
    pairs: { tex: "p = 6", symbols: [{ tex: "p", key: "isomers_p" }] },
    neopentane: {
      tex: String.raw`\begin{gathered} t = 36.1 - \tfrac{98}{25}\,(20 - 16) \\ {} - 5.5\,(2 - 0) = 9.42 \end{gathered}`,
      symbols: [{ tex: "t", key: "isomers_t", unit: "°C" }],
    },
    dimethylbutane: {
      tex: String.raw`\begin{gathered} t = 68.7 - \tfrac{98}{36}\,(35 - 29) \\ {} - 5.5\,(3 - 4) = 57.87 \end{gathered}`,
      symbols: [{ tex: "t", key: "isomers_t", unit: "°C" }],
    },
  },
  molecules: {
    tetra: {
      tex: String.raw`\cos\theta = -\tfrac{1}{3}, \quad \theta = 109.471^\circ`,
      symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
    },
    five: {
      tex: String.raw`U = \frac{6}{\sqrt{2}} + \frac{3}{\sqrt{3}} + \frac{1}{2} = 6.474691`,
      symbols: [{ tex: "U", key: "molecules_U" }],
    },
    water: {
      tex: String.raw`\theta = 104.48^\circ`,
      symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
    },
    ammonia: {
      tex: String.raw`\theta = 106.67^\circ`,
      symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
    },
    seesaw: {
      tex: String.raw`\theta = 87.81^\circ`,
      symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
    },
    arrows: {
      tex: String.raw`\begin{gathered} S = 2\cos\tfrac{\theta}{2} \\ {} = 2\cos 52.24^\circ = 1.2247 \end{gathered}`,
      symbols: [
        { tex: "S", key: "molecules_S" },
        { tex: String.raw`\theta`, key: "molecules_theta", unit: "°" },
      ],
    },
  },
  iontrap: {
    edge: {
      tex: String.raw`1 - q - \frac{q^2}{8} + \frac{q^3}{64} - \cdots = 0, \qquad V_0 = \frac{q\,m\,r_0^2\,\Omega^2}{2e}`,
      symbols: [
        { tex: "q", key: "iontrap_q" },
        { tex: "V_0", key: "iontrap_V0", unit: "V" },
        { tex: "m", key: "iontrap_m", unit: "kg" },
        { tex: "r_0", key: "iontrap_r0", unit: "m" },
        { tex: String.raw`\Omega`, key: "iontrap_Omega", unit: "rad/s" },
        { tex: "e", key: "iontrap_e", unit: "C" },
      ],
    },
    swing: {
      tex: String.raw`-\nu^2 + \cfrac{q^2}{(\nu+2)^2 - \cdots} + \cfrac{q^2}{(\nu-2)^2 - \cdots} = 0, \qquad f_s = \frac{\nu f}{2}`,
      symbols: [
        { tex: String.raw`\nu`, key: "iontrap_nu" },
        { tex: "q", key: "iontrap_q" },
        { tex: "f", key: "iontrap_f", unit: "Hz" },
        { tex: "f_s", key: "iontrap_fs", unit: "Hz" },
      ],
    },
    simple: {
      tex: String.raw`f_s = \frac{1}{2\pi}\,\frac{e V_0}{\sqrt{2}\,\Omega\,m\,r_0^2}`,
      symbols: [
        { tex: "f_s", key: "iontrap_fs", unit: "Hz" },
        { tex: "e", key: "iontrap_e", unit: "C" },
        { tex: "V_0", key: "iontrap_V0", unit: "V" },
        { tex: String.raw`\Omega`, key: "iontrap_Omega", unit: "rad/s" },
        { tex: "m", key: "iontrap_m", unit: "kg" },
        { tex: "r_0", key: "iontrap_r0", unit: "m" },
      ],
    },
    depth: {
      tex: String.raw`D = \frac{1}{2}\,m\,r_0^2\left(\frac{e V_0}{\sqrt{2}\,\Omega\,m\,r_0^2}\right)^{2}`,
      symbols: [
        { tex: "D", key: "iontrap_D", unit: "J" },
        { tex: "m", key: "iontrap_m", unit: "kg" },
        { tex: "r_0", key: "iontrap_r0", unit: "m" },
        { tex: "e", key: "iontrap_e", unit: "C" },
        { tex: "V_0", key: "iontrap_V0", unit: "V" },
        { tex: String.raw`\Omega`, key: "iontrap_Omega", unit: "rad/s" },
      ],
    },
    pair: {
      tex: String.raw`d = \left(\frac{2 e^2}{4\pi\varepsilon_0\,m\,\omega_z^2}\right)^{1/3}`,
      symbols: [
        { tex: "d", key: "iontrap_d", unit: "m" },
        { tex: "e", key: "iontrap_e", unit: "C" },
        { tex: String.raw`\varepsilon_0`, key: "iontrap_eps0", unit: "F/m" },
        { tex: "m", key: "iontrap_m", unit: "kg" },
        { tex: String.raw`\omega_z`, key: "iontrap_omegaz", unit: "rad/s" },
      ],
    },
    still: {
      tex: String.raw`t = \frac{\operatorname{arcosh}(1/0.12)}{\sqrt{e V_0/(m\,r_0^2)}}`,
      symbols: [
        { tex: "t", key: "iontrap_t", unit: "s" },
        { tex: "e", key: "iontrap_e", unit: "C" },
        { tex: "V_0", key: "iontrap_V0", unit: "V" },
        { tex: "m", key: "iontrap_m", unit: "kg" },
        { tex: "r_0", key: "iontrap_r0", unit: "m" },
      ],
    },
  },
  reactor: {
    generations: {
      tex: String.raw`\frac{N_g}{N_0} = k^{\,g} = 1.001^{5000}`,
      symbols: [
        { tex: "N_g", key: "reactor_N" },
        { tex: "N_0", key: "reactor_N0" },
        { tex: "k", key: "reactor_k" },
        { tex: "g", key: "reactor_g" },
      ],
    },
    period: {
      tex: String.raw`\rho = \frac{l}{T} + \sum_{i=1}^{6} \frac{\beta_i}{1 + \lambda_i T}`,
      symbols: [
        { tex: String.raw`\rho`, key: "reactor_rho" },
        { tex: "l", key: "reactor_l", unit: "s" },
        { tex: "T", key: "reactor_T", unit: "s" },
        { tex: String.raw`\beta_i`, key: "reactor_betai" },
        { tex: String.raw`\lambda_i`, key: "reactor_lambdai", unit: "1/s" },
      ],
    },
    jump: {
      tex: String.raw`\frac{P}{P_0} = \frac{\beta}{\beta - \rho} = \frac{0.0065}{0.0065 - 0.0020}`,
      symbols: [
        { tex: "P", key: "reactor_P" },
        { tex: "P_0", key: "reactor_P0" },
        { tex: String.raw`\beta`, key: "reactor_beta" },
        { tex: String.raw`\rho`, key: "reactor_rho" },
      ],
    },
    delay: {
      tex: String.raw`\bar t = \frac{\sum_i \beta_i\,T_i/\ln 2}{\sum_i \beta_i}`,
      symbols: [
        { tex: String.raw`\bar t`, key: "reactor_delay", unit: "s" },
        { tex: String.raw`\beta_i`, key: "reactor_betai" },
        { tex: "T_i", key: "reactor_half", unit: "s" },
      ],
    },
    shutdown: {
      tex: String.raw`T_- \to \frac{1}{\lambda_1} = \frac{1}{0.0124}`,
      symbols: [
        { tex: "T_-", key: "reactor_Tdown", unit: "s" },
        { tex: String.raw`\lambda_1`, key: "reactor_lambda1", unit: "1/s" },
      ],
    },
    brake: {
      tex: String.raw`\frac{P}{P_0} = 1 + \frac{\rho}{a} = 1 + \frac{0.000999}{0.005}`,
      symbols: [
        { tex: "P", key: "reactor_P" },
        { tex: "P_0", key: "reactor_P0" },
        { tex: String.raw`\rho`, key: "reactor_rho" },
        { tex: "a", key: "reactor_a" },
      ],
    },
  },
  orbitals: {
    peak: {
      tex: String.raw`\frac{\mathrm d}{\mathrm dr}\left(r^2\,e^{-2r/a_0}\right) = 0 \ \Rightarrow\ r = a_0`,
      symbols: [
        { tex: "r", key: "orbitals_r", unit: "pm" },
        { tex: "a_0", key: "orbitals_a0", unit: "pm" },
      ],
    },
    mean: {
      tex: String.raw`\langle r\rangle = \tfrac{3}{2}\,a_0 = 1.5 \cdot 52.9\ \text{pm}`,
      symbols: [
        { tex: String.raw`\langle r\rangle`, key: "orbitals_mean", unit: "pm" },
        { tex: "a_0", key: "orbitals_a0", unit: "pm" },
      ],
    },
    inside: {
      tex: String.raw`W = \int_0^{a_0} \frac{4r^2}{a_0^3}\,e^{-2r/a_0}\,\mathrm dr = 1 - 5\,e^{-2}`,
      symbols: [
        { tex: "W", key: "orbitals_W" },
        { tex: "r", key: "orbitals_r", unit: "pm" },
        { tex: "a_0", key: "orbitals_a0", unit: "pm" },
      ],
    },
    shell: {
      tex: String.raw`\psi \propto \left(2 - \frac{r}{a_0}\right) e^{-r/2a_0} = 0 \ \Rightarrow\ r = 2a_0`,
      symbols: [
        { tex: String.raw`\psi`, key: "orbitals_psi" },
        { tex: "r", key: "orbitals_r", unit: "pm" },
        { tex: "a_0", key: "orbitals_a0", unit: "pm" },
      ],
    },
    dumbbell: {
      tex: String.raw`W = 2\int_{\cos 45^\circ}^{1} \tfrac{3}{2}\,c^2\,\mathrm dc = 1 - \cos^3 45^\circ, \qquad c = \cos\theta`,
      symbols: [
        { tex: "W", key: "orbitals_W" },
        { tex: String.raw`\theta`, key: "orbitals_theta", unit: "°" },
        { tex: "c", key: "orbitals_c" },
      ],
    },
    energy: {
      tex: String.raw`|E_3| = \frac{13.6\ \text{eV}}{3^2}`,
      symbols: [{ tex: "E_3", key: "orbitals_E", unit: "eV" }],
    },
  },
  polymer: {
    hundred: {
      tex: String.raw`\bar X = \frac{1}{1 - p} = \frac{1}{1 - 0.99} = 100`,
      symbols: [
        { tex: String.raw`\bar X`, key: "polymer_X" },
        { tex: "p", key: "polymer_p" },
      ],
    },
    excess: {
      tex: String.raw`\bar X \to \frac{1 + r}{1 - r} = \frac{1.99}{0.01} = 199`,
      symbols: [
        { tex: String.raw`\bar X`, key: "polymer_X" },
        { tex: "r", key: "polymer_r" },
      ],
    },
    alone: {
      tex: String.raw`P_1 = (1 - p)\,p^0 = 1 - 0.9`,
      symbols: [
        { tex: "P_1", key: "polymer_P1" },
        { tex: "p", key: "polymer_p" },
      ],
    },
    ten_thousand: {
      tex: String.raw`p = 1 - \frac{m}{M} = 1 - \frac{113.16}{10\,000}`,
      symbols: [
        { tex: "p", key: "polymer_p" },
        { tex: "m", key: "polymer_m", unit: "g/mol" },
        { tex: "M", key: "polymer_M", unit: "g/mol" },
      ],
    },
    net: {
      tex: String.raw`p_\mathrm{c} = \frac{1}{\sqrt{r\,(1 + \rho)}} = \frac{1}{\sqrt 2}`,
      symbols: [
        { tex: String.raw`p_\mathrm{c}`, key: "polymer_pc" },
        { tex: "r", key: "polymer_r" },
        { tex: String.raw`\rho`, key: "polymer_rho" },
      ],
    },
    edge: {
      tex: String.raw`\frac{1}{r} = \rho + 1 = 1.5 \ \Rightarrow\ p_\mathrm{c} = 1`,
      symbols: [
        { tex: "r", key: "polymer_r" },
        { tex: String.raw`\rho`, key: "polymer_rho" },
        { tex: String.raw`p_\mathrm{c}`, key: "polymer_pc" },
      ],
    },
  },
  ozone: {
    through: {
      tex: String.raw`T = e^{-\sigma N} = e^{-2.83} = 5.9\,\%`,
      symbols: [
        { tex: "T", key: "ozone_T" },
        { tex: String.raw`\sigma`, key: "ozone_sigma", unit: "cm²" },
        { tex: "N", key: "ozone_N", unit: "cm⁻²" },
      ],
    },
    atom: {
      tex: String.raw`\tau = \frac{1}{k_2 \cdot 0.21\,n^2} = 0.055\,\mathrm{s}`,
      symbols: [
        { tex: String.raw`\tau`, key: "ozone_tau", unit: "s" },
        { tex: "k_2", key: "ozone_k2", unit: "cm⁶/s" },
        { tex: "n", key: "ozone_n", unit: "cm⁻³" },
      ],
    },
    catch: {
      tex: String.raw`r = \frac{k_\mathrm{ClO}}{k_4} = \frac{3.7 \cdot 10^{-11}}{8.0 \cdot 10^{-15}} = 4625`,
      symbols: [
        { tex: "r", key: "ozone_r" },
        { tex: String.raw`k_\mathrm{ClO}`, key: "ozone_kClO", unit: "cm³/s" },
        { tex: "k_4", key: "ozone_k4", unit: "cm³/s" },
      ],
    },
    chapman: {
      tex: String.raw`F \gtrsim 2`,
      symbols: [{ tex: "F", key: "ozone_F" }],
    },
    renewed: {
      tex: String.raw`A \approx 12\,\%`,
      symbols: [{ tex: "A", key: "ozone_A" }],
    },
    halved: {
      tex: String.raw`B \approx 2`,
      symbols: [{ tex: "B", key: "ozone_B" }],
    },
  },
  breath: {
    jeans: {
      tex: String.raw`\lambda = \frac{10^{22} \cdot 10^{22}}{10^{44}} = 1`,
      symbols: [{ tex: String.raw`\lambda`, key: "breath_lambda" }],
    },
    litre: {
      tex: String.raw`\begin{gathered} N = \frac{N_\mathrm{A} \cdot 1\,\mathrm{L}}{V_\mathrm{m}} \\ V_\mathrm{m} = 22.414\,\mathrm{L} \cdot \frac{293.15}{273.15} \end{gathered}`,
      symbols: [
        { tex: "N", key: "breath_N" },
        { tex: String.raw`N_\mathrm{A}`, key: "breath_NA", unit: "1/mol" },
        { tex: String.raw`V_\mathrm{m}`, key: "breath_Vm", unit: "L/mol" },
      ],
    },
    barometer: {
      tex: String.raw`N = \frac{N_\mathrm{A}}{M}\left(\frac{p \cdot 4\pi r^2}{g} - m_\mathrm{w}\right)`,
      symbols: [
        { tex: "N", key: "breath_N" },
        { tex: String.raw`N_\mathrm{A}`, key: "breath_NA", unit: "1/mol" },
        { tex: "M", key: "breath_M", unit: "kg/mol" },
        { tex: "p", key: "breath_p", unit: "Pa" },
        { tex: "r", key: "breath_r", unit: "m" },
        { tex: "g", key: "breath_g", unit: "m/s²" },
        { tex: String.raw`m_\mathrm{w}`, key: "breath_mw", unit: "kg" },
      ],
    },
    chance: {
      tex: String.raw`P = 1 - e^{-1} = 1 - 0.368`,
      symbols: [{ tex: "P", key: "breath_P" }],
    },
    drop: {
      tex: String.raw`N = \frac{5 \cdot 10^{21}}{3}`,
      symbols: [{ tex: "N", key: "breath_N" }],
    },
    glass: {
      tex: String.raw`\lambda = \frac{200}{18} \cdot 6.022 \cdot 10^{23} \cdot \frac{0.2}{1.335 \cdot 10^{21}}`,
      symbols: [{ tex: String.raw`\lambda`, key: "breath_lambda" }],
    },
  },
  soda: {
    held: {
      tex: String.raw`c = 0.0336 \cdot 4 \cdot 44.01 = 5.9\,\mathrm{g/L}`,
      symbols: [{ tex: "c", key: "soda_c", unit: "g/L" }],
    },
    cold: {
      tex: String.raw`\begin{gathered} k = 0.034 \cdot e^{\,2400 \left( \frac{1}{278.15} - \frac{1}{298.15} \right)} \\ \frac{c}{p} = 44.01\,k = 2.67 \end{gathered}`,
      symbols: [
        { tex: "k", key: "soda_k", unit: "mol/(L·bar)" },
        { tex: "c", key: "soda_c", unit: "g/L" },
        { tex: "p", key: "soda_p", unit: "bar" },
      ],
    },
    table: {
      tex: String.raw`p = 3.72\,\mathrm{atm}`,
      symbols: [{ tex: "p", key: "soda_p", unit: "atm" }],
    },
    germ: {
      tex: String.raw`r_\mathrm{k} \approx 0.5\,\mathrm{\mu m}`,
      symbols: [{ tex: String.raw`r_\mathrm{k}`, key: "soda_rk", unit: "µm" }],
    },
    candy: {
      tex: String.raw`c^{*} = (3.2 \pm 0.4)\,\mathrm{g/L}`,
      symbols: [{ tex: "c^{*}", key: "soda_cs", unit: "g/L" }],
    },
    half: {
      tex: String.raw`\begin{gathered} P = \frac{6.7 / 44.01}{0.0382 + \frac{0.54}{0.5 \cdot 24.37}} + 1.013 \\ {} = 2.86\,\mathrm{bar} \end{gathered}`,
      symbols: [{ tex: "P", key: "soda_pi", unit: "bar" }],
    },
  },
  limescale: {
    manual: {
      tex: String.raw`m = 1.657 \cdot 100.087 = 165.8`,
      symbols: [{ tex: "m", key: "limescale_m", unit: "mg/L" }],
    },
    acidity: {
      tex: String.raw`\mathrm{pH} = 7.292`,
      symbols: [{ tex: String.raw`\mathrm{pH}`, key: "limescale_pH" }],
    },
    cube: {
      tex: String.raw`\begin{gathered} c = \sqrt[3]{\frac{K_H \, K_1 \, K_C \, P}{4 \, K_2 \, \gamma_1^2 \, \gamma_2}} \\ {} = 2.68 \cdot 10^{-3} \end{gathered}`,
      symbols: [
        { tex: "c", key: "limescale_c", unit: "mol/L" },
        { tex: "K_H", key: "limescale_KH", unit: "mol/(L·atm)" },
        { tex: "K_1, K_2", key: "limescale_K12", unit: "mol/L" },
        { tex: "K_C", key: "limescale_KC", unit: "(mol/L)²" },
        { tex: "P", key: "limescale_P", unit: "atm" },
        { tex: String.raw`\gamma_1, \gamma_2`, key: "limescale_gamma" },
      ],
    },
    growth: {
      tex: String.raw`\begin{gathered} W = 1.168 \cdot 10^{9} \, \alpha \, (c - c_\mathrm{eq}) \\ \alpha = 1.32 \cdot 10^{-5} \end{gathered}`,
      symbols: [
        { tex: "W", key: "limescale_W", unit: "cm/a" },
        { tex: String.raw`\alpha`, key: "limescale_alpha", unit: "cm/s" },
        { tex: String.raw`c, c_\mathrm{eq}`, key: "limescale_cc", unit: "mol/cm³" },
      ],
    },
    year: {
      tex: String.raw`M = 365 \cdot \frac{268 - 18}{1000} = 91`,
      symbols: [{ tex: "M", key: "limescale_M", unit: "g" }],
    },
  },
  oilfilm: {
    rayleigh: {
      tex: String.raw`\begin{gathered} h = \frac{0.00081 / 0.9\ \mathrm{cm^3}}{\frac{\pi}{4} (84\ \mathrm{cm})^2} \\ {} = 1.62\ \mathrm{nm} \end{gathered}`,
      symbols: [{ tex: "h", key: "oilfilm_h", unit: "nm" }],
    },
    franklin: {
      tex: String.raw`\begin{gathered} h = \frac{2 \cdot 10^{-6}\ \mathrm{m^3}}{2420 \cdot 0.9144^2\ \mathrm{m^2}} \\ {} = 0.99\ \mathrm{nm} \end{gathered}`,
      symbols: [{ tex: "h", key: "oilfilm_h", unit: "nm" }],
    },
    room: {
      tex: String.raw`\begin{gathered} D = \sqrt{\frac{4}{\pi} \cdot \frac{V N_\mathrm{A}}{V_\mathrm{m}} \cdot a} \\ {} = 10.6\ \mathrm{cm} \end{gathered}`,
      symbols: [
        { tex: "D", key: "oilfilm_D", unit: "cm" },
        { tex: "V", key: "oilfilm_V", unit: "cm³" },
        { tex: String.raw`N_\mathrm{A}`, key: "oilfilm_NA", unit: "1/mol" },
        { tex: String.raw`V_\mathrm{m}`, key: "oilfilm_Vm", unit: "cm³/mol" },
        { tex: "a", key: "oilfilm_a", unit: "cm²" },
      ],
    },
    cubes: {
      tex: String.raw`N = \frac{V_\mathrm{m}}{h^3} = 7.4 \cdot 10^{23}`,
      symbols: [
        { tex: "N", key: "oilfilm_N", unit: "1/mol" },
        { tex: String.raw`V_\mathrm{m}`, key: "oilfilm_Vm", unit: "cm³/mol" },
        { tex: "h", key: "oilfilm_h", unit: "cm" },
      ],
    },
    shape: {
      tex: String.raw`\begin{gathered} N = \left( \frac{11.2}{6.8} \right)^{2} \frac{V_\mathrm{m}}{h^3} \\ {} = 6.09 \cdot 10^{23} \end{gathered}`,
      symbols: [
        { tex: "N", key: "oilfilm_N", unit: "1/mol" },
        { tex: String.raw`V_\mathrm{m}`, key: "oilfilm_Vm", unit: "cm³/mol" },
        { tex: "h", key: "oilfilm_h", unit: "cm" },
      ],
    },
    sixth: {
      tex: String.raw`\frac{N'}{N} = \left( \frac{h}{h'} \right)^{3} = 1.1^{6} = 1.77`,
      symbols: [
        { tex: "N, N'", key: "oilfilm_NN", unit: "1/mol" },
        { tex: "h, h'", key: "oilfilm_hh", unit: "nm" },
      ],
    },
  },
  glow: {
    sun_peak: {
      tex: String.raw`\lambda_{\max} = \frac{b}{T}`,
      symbols: [
        { tex: String.raw`\lambda_{\max}`, key: "glow_lambda_max", unit: "m" },
        { tex: "b", key: "glow_b", unit: "m·K" },
        { tex: "T", key: "glow_T", unit: "K" },
      ],
    },
    measured_1900: {
      tex: String.raw`\lambda_{\max}\,T = b`,
      symbols: [
        { tex: String.raw`\lambda_{\max}`, key: "glow_lambda_max", unit: "m" },
        { tex: "T", key: "glow_T", unit: "K" },
        { tex: "b", key: "glow_b", unit: "m·K" },
      ],
    },
    lamp_colour: {
      tex: String.raw`x = \frac{X}{X + Y + Z}, \qquad X = \int B\,\bar x\;\mathrm{d}\lambda`,
      symbols: [
        { tex: "x", key: "glow_x" },
        { tex: "X, Y, Z", key: "glow_XYZ", unit: "W/(m²·sr)" },
        { tex: "B", key: "glow_B", unit: "W/(m²·sr·m)" },
        { tex: String.raw`\bar x`, key: "glow_xbar" },
        { tex: String.raw`\lambda`, key: "glow_lambda", unit: "m" },
      ],
    },
    old_colour: {
      tex: String.raw`B_0 = \frac{2\,c\,k\,T}{\lambda^4}`,
      symbols: [
        { tex: "B_0", key: "glow_B_old", unit: "W/(m²·sr·m)" },
        { tex: "c", key: "glow_c", unit: "m/s" },
        { tex: "k", key: "glow_k", unit: "J/K" },
        { tex: "T", key: "glow_T", unit: "K" },
        { tex: String.raw`\lambda`, key: "glow_lambda", unit: "m" },
      ],
    },
    efficacy: {
      tex: String.raw`K = 683\,\tfrac{\mathrm{lm}}{\mathrm{W}} \cdot \frac{\pi\,Y}{M}`,
      symbols: [
        { tex: "K", key: "glow_K", unit: "lm/W" },
        { tex: "Y", key: "glow_Y", unit: "W/(m²·sr)" },
        { tex: "M", key: "glow_M", unit: "W/m²" },
      ],
    },
    red_over_blue: {
      tex: String.raw`\frac{B_{650}}{B_{450}} = \left(\frac{450}{650}\right)^5 \frac{e^{h c/(450\,\mathrm{nm}\,k T)} - 1}{e^{h c/(650\,\mathrm{nm}\,k T)} - 1}`,
      symbols: [
        { tex: "B_{650}, B_{450}", key: "glow_B", unit: "W/(m²·sr·m)" },
        { tex: "h", key: "glow_h", unit: "J·s" },
        { tex: "c", key: "glow_c", unit: "m/s" },
        { tex: "k", key: "glow_k", unit: "J/K" },
        { tex: "T", key: "glow_T", unit: "K" },
      ],
    },
  },
  sugarlight: {
    green: {
      tex: String.raw`\alpha = [\alpha]\,l\,c = 40.777^\circ`,
      symbols: [
        { tex: String.raw`\alpha`, key: "sugarlight_alpha", unit: "°" },
        { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
        { tex: "l", key: "sugarlight_l", unit: "dm" },
        { tex: "c", key: "sugarlight_c", unit: "g/ml" },
      ],
    },
    red: {
      tex: String.raw`\alpha = [\alpha]\,l\,c = 29.751^\circ`,
      symbols: [
        { tex: String.raw`\alpha`, key: "sugarlight_alpha", unit: "°" },
        { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
        { tex: "l", key: "sugarlight_l", unit: "dm" },
        { tex: "c", key: "sugarlight_c", unit: "g/ml" },
      ],
    },
    stripes: {
      tex: String.raw`\begin{gathered} L = \frac{180^\circ}{[\alpha]\,c} \\ [\alpha] = \frac{2.17\cdot 10^7}{456.9^2 - 131^2} \end{gathered}`,
      symbols: [
        { tex: "L", key: "sugarlight_L", unit: "dm" },
        { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
        { tex: "c", key: "sugarlight_c", unit: "g/ml" },
      ],
    },
    grape: {
      tex: String.raw`\begin{gathered} \alpha = [\alpha]\,l\,c \\ [\alpha] = 62.032 + 0.4257 \end{gathered}`,
      symbols: [
        { tex: String.raw`\alpha`, key: "sugarlight_alpha", unit: "°" },
        { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
        { tex: "l", key: "sugarlight_l", unit: "dm" },
        { tex: "c", key: "sugarlight_c", unit: "g/ml" },
      ],
    },
    split: {
      tex: String.raw`\frac{I}{P} = \frac{100 - (142.66 - T/2)}{100}`,
      symbols: [
        { tex: "P", key: "sugarlight_P" },
        { tex: "I", key: "sugarlight_I" },
        { tex: "T", key: "sugarlight_T", unit: "°C" },
      ],
    },
    mixed: {
      tex: String.raw`\frac{\alpha}{\alpha_0} = 70\,\% - 30\,\%`,
      symbols: [
        { tex: String.raw`\alpha`, key: "sugarlight_mix", unit: "°" },
        { tex: String.raw`\alpha_0`, key: "sugarlight_pure", unit: "°" },
      ],
    },
  },
  powerline: {
    rail: {
      tex: String.raw`P_h = R\left(\frac{P}{U}\right)^2, \quad R = \frac{0.05988}{4}\ \tfrac{\Omega}{\text{km}} \cdot 160.9\ \text{km}, \quad P = 1000\ \text{MW}, \quad U = 765\ \text{kV}`,
      symbols: [
        { tex: "P_h", key: "powerline_Ph", unit: "W" },
        { tex: "R", key: "powerline_R", unit: "Ω" },
        { tex: "P", key: "powerline_P", unit: "W" },
        { tex: "U", key: "powerline_U", unit: "V" },
      ],
    },
    square: {
      tex: String.raw`\frac{P_h(U_1)}{P_h(U_2)} = \left(\frac{U_2}{U_1}\right)^2 = 4`,
      symbols: [
        { tex: "P_h", key: "powerline_Ph", unit: "W" },
        { tex: "U_1", key: "powerline_U1", unit: "V" },
        { tex: "U_2", key: "powerline_U2", unit: "V" },
      ],
    },
    half: {
      tex: String.raw`v = \frac{R}{R + R} = 50\,\%`,
      symbols: [
        { tex: "v", key: "powerline_v" },
        { tex: "R", key: "powerline_R", unit: "Ω" },
      ],
    },
    socket: {
      tex: String.raw`P_{\max} = \frac{(U/2)^2}{R} = \frac{(200\ \text{V})^2}{5.94\ \Omega}`,
      symbols: [
        { tex: String.raw`P_{\max}`, key: "powerline_Pmax", unit: "W" },
        { tex: "U", key: "powerline_U", unit: "V" },
        { tex: "R", key: "powerline_R", unit: "Ω" },
      ],
    },
    lauffen: {
      tex: String.raw`P_h = 3\,I^2 R, \qquad I = \frac{P/3}{U/\sqrt{3} - I\,R}`,
      symbols: [
        { tex: "P_h", key: "powerline_Ph", unit: "W" },
        { tex: "I", key: "powerline_I", unit: "A" },
        { tex: "R", key: "powerline_R", unit: "Ω" },
        { tex: "P", key: "powerline_P", unit: "W" },
        { tex: "U", key: "powerline_U", unit: "V" },
      ],
    },
    bird: {
      tex: String.raw`\Delta U = \frac{P}{\sqrt{3}\,U}\,r\,a`,
      symbols: [
        { tex: String.raw`\Delta U`, key: "powerline_dU", unit: "V" },
        { tex: "P", key: "powerline_P", unit: "W" },
        { tex: "U", key: "powerline_U", unit: "V" },
        { tex: "r", key: "powerline_r", unit: "Ω/m" },
        { tex: "a", key: "powerline_a", unit: "m" },
      ],
    },
  },
  press: {
    car: {
      tex: String.raw`\begin{gathered} F_1 = m\,g\,\left(\frac{d_1}{d_2}\right)^2, \\[0.4em] m = 2000\ \text{kg}, \quad \frac{d_1}{d_2} = \frac{2}{24} \end{gathered}`,
      symbols: [
        { tex: "F_1", key: "press_F1", unit: "N" },
        { tex: "m", key: "press_m", unit: "kg" },
        { tex: "g", key: "press_g", unit: "m/s²" },
        { tex: "d_1", key: "press_d1", unit: "m" },
        { tex: "d_2", key: "press_d2", unit: "m" },
      ],
    },
    hundred: {
      tex: String.raw`\frac{F_2}{F_1} = \frac{A_2}{A_1} = 100`,
      symbols: [
        { tex: "F_1", key: "press_F1", unit: "N" },
        { tex: "F_2", key: "press_F2", unit: "N" },
        { tex: "A_1", key: "press_A1", unit: "m²" },
        { tex: "A_2", key: "press_A2", unit: "m²" },
      ],
    },
    path: {
      tex: String.raw`h = \frac{s}{100} = \frac{100\ \text{mm}}{100} = 1\ \text{mm}`,
      symbols: [
        { tex: "h", key: "press_h", unit: "mm" },
        { tex: "s", key: "press_s", unit: "mm" },
      ],
    },
    oil: {
      tex: String.raw`\begin{gathered} \frac{\Delta V}{V} = \frac{p}{K} = 0.45\,\%, \\[0.4em] p = 1000\ \text{psi} = 6.895\ \text{MPa} \end{gathered}`,
      symbols: [
        { tex: String.raw`\Delta V`, key: "press_dV", unit: "mL" },
        { tex: "V", key: "press_V", unit: "mL" },
        { tex: "p", key: "press_p", unit: "Pa" },
        { tex: "K", key: "press_K", unit: "Pa" },
      ],
    },
    air: {
      tex: String.raw`\begin{gathered} v = V_a - V_a\,\frac{p_0}{p_0 + p}, \\[0.4em] V_a = 3\ \text{mL} \end{gathered}`,
      symbols: [
        { tex: "v", key: "press_v", unit: "mL" },
        { tex: "V_a", key: "press_Va", unit: "mL" },
        { tex: "p_0", key: "press_p0", unit: "Pa" },
        { tex: "p", key: "press_p", unit: "Pa" },
      ],
    },
    work: {
      tex: String.raw`\begin{gathered} m\,g\,H = F_1\,n\,s \\[0.4em] = 34.05\ \text{N} \cdot 1000 \cdot 0.1\ \text{m} \end{gathered}`,
      symbols: [
        { tex: "m", key: "press_m", unit: "kg" },
        { tex: "g", key: "press_g", unit: "m/s²" },
        { tex: "H", key: "press_H", unit: "m" },
        { tex: "F_1", key: "press_F1", unit: "N" },
        { tex: "n", key: "press_n" },
        { tex: "s", key: "press_s", unit: "m" },
      ],
    },
  },
  damper: {
    bare: {
      tex: String.raw`A = \frac{s}{2\zeta_1} = \frac{1\ \text{cm}}{2 \cdot 0.01}`,
      symbols: [
        { tex: "A", key: "damper_A", unit: "cm" },
        { tex: "s", key: "damper_s", unit: "cm" },
        { tex: String.raw`\zeta_1`, key: "damper_zeta1" },
      ],
    },
    ropes: {
      tex: String.raw`L = \frac{g}{(2\pi f_1 \beta)^2}, \qquad \beta = \frac{1}{1 + \mu} = \frac{1}{1.01}`,
      symbols: [
        { tex: "L", key: "damper_L", unit: "m" },
        { tex: "g", key: "damper_g", unit: "m/s²" },
        { tex: "f_1", key: "damper_f1", unit: "1/s" },
        { tex: String.raw`\beta`, key: "damper_beta" },
        { tex: String.raw`\mu`, key: "damper_mu" },
      ],
    },
    pistons: {
      tex: String.raw`\zeta_2 = \sqrt{\frac{3\mu}{8\,(1 + \mu)}}, \qquad \mu = 0.05`,
      symbols: [
        { tex: String.raw`\zeta_2`, key: "damper_zeta2" },
        { tex: String.raw`\mu`, key: "damper_mu" },
      ],
    },
    points: {
      tex: String.raw`h = s\,\sqrt{1 + \frac{2}{\mu}} = 1\ \text{cm} \cdot \sqrt{1 + 200}`,
      symbols: [
        { tex: "h", key: "damper_h", unit: "cm" },
        { tex: "s", key: "damper_s", unit: "cm" },
        { tex: String.raw`\mu`, key: "damper_mu" },
      ],
    },
    still: {
      tex: String.raw`A = \frac{s}{\mu} = \frac{1\ \text{cm}}{0.01}`,
      symbols: [
        { tex: "A", key: "damper_r", unit: "cm" },
        { tex: "s", key: "damper_s", unit: "cm" },
        { tex: String.raw`\mu`, key: "damper_mu" },
      ],
    },
    new_beat: {
      tex: String.raw`(1 - \Omega^2)(\beta^2 - \Omega^2) = \mu\,\beta^2\,\Omega^2, \qquad T = \frac{1}{\Omega f_1}`,
      symbols: [
        { tex: String.raw`\Omega`, key: "damper_Omega" },
        { tex: String.raw`\beta`, key: "damper_beta" },
        { tex: String.raw`\mu`, key: "damper_mu" },
        { tex: "T", key: "damper_T", unit: "s" },
        { tex: "f_1", key: "damper_f1", unit: "1/s" },
      ],
    },
  },
  gears: {
    speed: {
      tex: String.raw`\frac{\omega_2}{\omega_1} = \frac{z_1}{z_2} = \frac{21}{42} = 0.5`,
      symbols: [
        { tex: String.raw`\omega_1, \omega_2`, key: "gears_omega", unit: "rad/s" },
        { tex: "z_1, z_2", key: "gears_z" },
      ],
    },
    torque: {
      tex: String.raw`\frac{T_2}{T_1} = \frac{z_2}{z_1} = \frac{51}{17} = 3`,
      symbols: [
        { tex: "T_1, T_2", key: "gears_T", unit: "N·m" },
        { tex: "z_1, z_2", key: "gears_z" },
      ],
    },
    contact: {
      tex: String.raw`\begin{gathered} \varepsilon = \frac{l}{p_b}, \quad p_b = \pi m \cos\alpha, \\ l = \tfrac12\left[\sqrt{d_{a1}^2 - d_{b1}^2} + \sqrt{d_{a2}^2 - d_{b2}^2} - \sqrt{4a^2 - (d_{b1} + d_{b2})^2}\right] \end{gathered}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "gears_eps" },
        { tex: "l", key: "gears_l", unit: "mm" },
        { tex: "p_b", key: "gears_pb", unit: "mm" },
        { tex: "m", key: "gears_m", unit: "mm" },
        { tex: String.raw`\alpha`, key: "gears_alpha", unit: "°" },
        { tex: "d_{a1}, d_{a2}", key: "gears_da", unit: "mm" },
        { tex: "d_{b1}, d_{b2}", key: "gears_db", unit: "mm" },
        { tex: "a", key: "gears_a", unit: "mm" },
      ],
    },
    hunting: {
      tex: String.raw`n = \frac{z_2}{\gcd(z_1, z_2)} = \frac{37}{\gcd(18, 37)} = 37`,
      symbols: [
        { tex: "n", key: "gears_n" },
        { tex: "z_1, z_2", key: "gears_z" },
        { tex: String.raw`\gcd`, key: "gears_gcd" },
      ],
    },
    rubbing: {
      tex: String.raw`v = (\omega_1 + \omega_2)\,s = 0.6283\ \text{s}^{-1} \cdot 9.99\ \text{mm}`,
      symbols: [
        { tex: "v", key: "gears_v", unit: "mm/s" },
        { tex: String.raw`\omega_1, \omega_2`, key: "gears_omega", unit: "rad/s" },
        { tex: "s", key: "gears_s", unit: "mm" },
      ],
    },
    pegs: {
      tex: String.raw`|C_1 C_2| = D, \qquad q = \frac{z_2}{z_1}\cdot\frac{\Delta\psi}{\Delta\varphi}`,
      symbols: [
        { tex: "C_1, C_2", key: "gears_C" },
        { tex: "D", key: "gears_D", unit: "mm" },
        { tex: "q", key: "gears_q" },
        { tex: String.raw`\varphi, \psi`, key: "gears_angles", unit: "rad" },
        { tex: "z_1, z_2", key: "gears_z" },
      ],
    },
  },
  pulleys: {
    golden_rule: {
      tex: String.raw`E = \frac{m\,g}{n} \cdot n\,h = m\,g\,h`,
      symbols: [
        { tex: "E", key: "pulleys_E", unit: "J" },
        { tex: "m", key: "pulleys_m", unit: "kg" },
        { tex: "g", key: "pulleys_g", unit: "m/s²" },
        { tex: "n", key: "pulleys_n" },
        { tex: "h", key: "pulleys_h", unit: "m" },
      ],
    },
    six_hundred: {
      tex: String.raw`T = \frac{W}{n} = \frac{600\ \text{lbf}}{6}`,
      symbols: [
        { tex: "T", key: "pulleys_T", unit: "N" },
        { tex: "W", key: "pulleys_W", unit: "N" },
        { tex: "n", key: "pulleys_n" },
      ],
    },
    hook: {
      tex: String.raw`F_D = W + T = W + \frac{W}{4}`,
      symbols: [
        { tex: "F_D", key: "pulleys_FD", unit: "N" },
        { tex: "W", key: "pulleys_W", unit: "N" },
        { tex: "T", key: "pulleys_T", unit: "N" },
      ],
    },
    plain: {
      tex: String.raw`\eta = \frac{K^n - 1}{K^n\,n\,(K - 1)}, \qquad n = 6`,
      symbols: [
        { tex: String.raw`\eta`, key: "pulleys_eta" },
        { tex: "K", key: "pulleys_K" },
        { tex: "n", key: "pulleys_n" },
      ],
    },
    lifting: {
      tex: String.raw`\frac{W}{T} = \frac{1}{K} + \frac{1}{K^2} + \dots + \frac{1}{K^{10}}`,
      symbols: [
        { tex: "W", key: "pulleys_W", unit: "N" },
        { tex: "T", key: "pulleys_T", unit: "N" },
        { tex: "K", key: "pulleys_K" },
      ],
    },
    lowering: {
      tex: String.raw`\frac{W}{T_\downarrow} = K + K^2 + \dots + K^{10}`,
      symbols: [
        { tex: "W", key: "pulleys_W", unit: "N" },
        { tex: String.raw`T_\downarrow`, key: "pulleys_Tdown", unit: "N" },
        { tex: "K", key: "pulleys_K" },
      ],
    },
  },
  silence: {
    late: {
      tex: String.raw`r = \sqrt{2\,(1 - \cos 2\pi f \tau)} = 0.375`,
      symbols: [
        { tex: "r", key: "silence_r" },
        { tex: "f", key: "silence_f", unit: "Hz" },
        { tex: String.raw`\tau`, key: "silence_tau", unit: "s" },
      ],
    },
    doubled: {
      tex: String.raw`L = 20 \log_{10} 2 = 6.02\ \mathrm{dB}`,
      symbols: [{ tex: "L", key: "silence_L", unit: "dB" }],
    },
    weak: {
      tex: String.raw`L = 20 \log_{10} (1 - g) = -20\ \mathrm{dB}`,
      symbols: [
        { tex: "L", key: "silence_L", unit: "dB" },
        { tex: "g", key: "silence_g" },
      ],
    },
    ears: {
      tex: String.raw`r = 2\left|\sin \frac{\pi f d}{c}\right| = 2.00`,
      symbols: [
        { tex: "r", key: "silence_r" },
        { tex: "f", key: "silence_f", unit: "Hz" },
        { tex: "d", key: "silence_d", unit: "m" },
        { tex: "c", key: "silence_c", unit: "m/s" },
      ],
    },
    knock: {
      tex: String.raw`r^2 = \frac{\int \left(p(t) - p(t - \tau)\right)^2 \mathrm{d}t}{\int p(t)^2\, \mathrm{d}t}`,
      symbols: [
        { tex: "r", key: "silence_r" },
        { tex: "p", key: "silence_p" },
        { tex: "t", key: "silence_t", unit: "s" },
        { tex: String.raw`\tau`, key: "silence_tau", unit: "s" },
      ],
    },
    patch: {
      tex: String.raw`b = 0.088\,\lambda = 0.088\,\frac{c}{f} = 10.1\ \mathrm{cm}`,
      symbols: [
        { tex: "b", key: "silence_b", unit: "m" },
        { tex: String.raw`\lambda`, key: "silence_lambda", unit: "m" },
        { tex: "c", key: "silence_c", unit: "m/s" },
        { tex: "f", key: "silence_f", unit: "Hz" },
      ],
    },
  },
  planetary: {
    low: {
      tex: String.raw`i = \frac{N_r}{N_s + N_r} = \frac{60}{20 + 60} = \frac{3}{4}`,
      symbols: [
        { tex: "i", key: "planetary_i" },
        { tex: "N_s", key: "planetary_Ns" },
        { tex: "N_r", key: "planetary_Nr" },
      ],
    },
    high: {
      tex: String.raw`i = \frac{N_s + N_r}{N_r} = \frac{20 + 60}{60} = \frac{4}{3}`,
      symbols: [
        { tex: "i", key: "planetary_i" },
        { tex: "N_s", key: "planetary_Ns" },
        { tex: "N_r", key: "planetary_Nr" },
      ],
    },
    super_wide: {
      tex: String.raw`\begin{gathered} i = \frac{N_s + N_r}{N_r} \\[0.4em] = \frac{20 + 52}{52} = 1.384\ldots \end{gathered}`,
      symbols: [
        { tex: "i", key: "planetary_i" },
        { tex: "N_s", key: "planetary_Ns" },
        { tex: "N_r", key: "planetary_Nr" },
      ],
    },
    ring_held: {
      tex: String.raw`i = \frac{N_s}{N_s + N_r} = \frac{24}{24 + 56}`,
      symbols: [
        { tex: "i", key: "planetary_i" },
        { tex: "N_s", key: "planetary_Ns" },
        { tex: "N_r", key: "planetary_Nr" },
      ],
    },
    backwards: {
      tex: String.raw`i = -\frac{N_s}{N_r} = -\frac{24}{56}`,
      symbols: [
        { tex: "i", key: "planetary_i" },
        { tex: "N_s", key: "planetary_Ns" },
        { tex: "N_r", key: "planetary_Nr" },
      ],
    },
    axle: {
      tex: String.raw`\frac{\tau_s}{\tau_r} = \frac{N_s}{N_r} = \frac{20}{60}`,
      symbols: [
        { tex: String.raw`\tau_s`, key: "planetary_ts", unit: "N·m" },
        { tex: String.raw`\tau_r`, key: "planetary_tr", unit: "N·m" },
        { tex: "N_s", key: "planetary_Ns" },
        { tex: "N_r", key: "planetary_Nr" },
      ],
    },
  },
  touch: {
    plate: {
      tex: String.raw`C = \varepsilon_0\,\varepsilon\,\frac{A}{d}, \qquad \varepsilon = 2, \quad A = \pi\,(4\ \text{mm})^2, \quad d = 1\ \text{mm}`,
      symbols: [
        { tex: "C", key: "touch_C", unit: "pF" },
        { tex: String.raw`\varepsilon_0`, key: "touch_eps0", unit: "F/m" },
        { tex: String.raw`\varepsilon`, key: "touch_eps" },
        { tex: "A", key: "touch_A", unit: "mm²" },
        { tex: "d", key: "touch_d", unit: "mm" },
      ],
    },
    crossing: {
      tex: String.raw`S = C_{xy} - \frac{4\,C_{xy}^2}{4\,C_{xy} + C_f} - C_{xyt}, \qquad C_{xy} = 1\ \text{pF}, \quad C_f = 1.272\ \text{pF}, \quad C_{xyt} = 0.011\ \text{pF}`,
      symbols: [
        { tex: "S", key: "touch_S", unit: "fF" },
        { tex: "C_{xy}", key: "touch_Cxy", unit: "pF" },
        { tex: "C_f", key: "touch_Cf", unit: "pF" },
        { tex: "C_{xyt}", key: "touch_Cxyt", unit: "pF" },
      ],
    },
    glove: {
      tex: String.raw`q = \frac{d/\varepsilon}{d/\varepsilon + d_g/\varepsilon_g} = \frac{1/4}{1/4 + 1/2}`,
      symbols: [
        { tex: "q", key: "touch_q" },
        { tex: "d", key: "touch_d", unit: "mm" },
        { tex: String.raw`\varepsilon`, key: "touch_eps" },
        { tex: "d_g", key: "touch_dg", unit: "mm" },
        { tex: String.raw`\varepsilon_g`, key: "touch_epsg" },
      ],
    },
    wire: {
      tex: String.raw`0.5\ \text{pF} \le \Delta C \le 1.0\ \text{pF}`,
      symbols: [{ tex: String.raw`\Delta C`, key: "touch_dC", unit: "pF" }],
    },
    between: {
      tex: String.raw`x = \frac{S_1 x_1 + S_2 x_2 + S_3 x_3}{S_1 + S_2 + S_3}, \qquad x_{1,2,3} = 17.5,\ 22.5,\ 27.5\ \text{mm}`,
      symbols: [
        { tex: "x", key: "touch_x", unit: "mm" },
        { tex: "S_i", key: "touch_Si", unit: "fF" },
        { tex: "x_i", key: "touch_xi", unit: "mm" },
      ],
    },
    ghosts: {
      tex: String.raw`n = n_x\,n_y = 2 \cdot 2`,
      symbols: [
        { tex: "n", key: "touch_n" },
        { tex: String.raw`n_x,\ n_y`, key: "touch_nxy" },
      ],
    },
  },
  periodic: {
    level: {
      tex: String.raw`N = 2n^2 = 2 \cdot 3^2 = 18`,
      symbols: [
        { tex: "N", key: "periodic_N" },
        { tex: "n", key: "periodic_n" },
      ],
    },
    radon: {
      tex: "Z = 2 + 8 + 8 + 18 + 18 + 32 = 86",
      symbols: [{ tex: "Z", key: "periodic_Z" }],
    },
    exceptions: { tex: "a = 11 + 9 = 20", symbols: [{ tex: "a", key: "periodic_a" }] },
    iron: {
      tex: String.raw`\begin{gathered} Z - s = 26 - 1 \cdot 0.35 \\ {} - 14 \cdot 0.85 - 10 \cdot 1 = 3.75 \end{gathered}`,
      symbols: [
        { tex: "Z", key: "periodic_Z" },
        { tex: "s", key: "periodic_s" },
      ],
    },
    neon: {
      tex: String.raw`E = R\left[8\left(\tfrac{5.85}{2}\right)^2 - 7\left(\tfrac{6.2}{2}\right)^2\right]`,
      symbols: [
        { tex: "E", key: "periodic_E", unit: "eV" },
        { tex: "R", key: "periodic_R" },
      ],
    },
    sodium: {
      tex: String.raw`E = R\left(\frac{11 - 8 \cdot 0.85 - 2}{3}\right)^2`,
      symbols: [
        { tex: "E", key: "periodic_E", unit: "eV" },
        { tex: "R", key: "periodic_R" },
      ],
    },
  },
  resistance: {
    rate: {
      tex: String.raw`\mu = -\frac{\ln(29/87)}{2.4\cdot 10^{8}}`,
      symbols: [{ tex: String.raw`\mu`, key: "resistance_mu" }],
    },
    up_to_five: {
      tex: String.raw`P_5 = e^{-m}\left(1 + \sum_{n=1}^{5}\sum_{j=1}^{n} C_{j,n}\,\frac{m^j}{j!}\right)`,
      symbols: [
        { tex: "P_5", key: "resistance_P5" },
        { tex: "m", key: "resistance_m" },
        { tex: "C_{j,n}", key: "resistance_C" },
      ],
    },
    average: {
      tex: String.raw`\bar r = \mu N \ln\frac{N}{N_0}`,
      symbols: [
        { tex: String.raw`\bar r`, key: "resistance_r" },
        { tex: String.raw`\mu`, key: "resistance_mu" },
        { tex: "N", key: "resistance_N" },
        { tex: "N_0", key: "resistance_N0" },
      ],
    },
    variance: {
      tex: String.raw`\sigma^2 = 2\mu N\left(\frac{N}{N_0} - 1\right) - \bar r`,
      symbols: [
        { tex: String.raw`\sigma^2`, key: "resistance_sigma2" },
        { tex: String.raw`\mu`, key: "resistance_mu" },
        { tex: "N", key: "resistance_N" },
        { tex: "N_0", key: "resistance_N0" },
        { tex: String.raw`\bar r`, key: "resistance_r" },
      ],
    },
    median: {
      tex: String.raw`\tilde r = m\,(\ln m + 1.24) = 15\,(\ln 15 + 1.24)`,
      symbols: [
        { tex: String.raw`\tilde r`, key: "resistance_rm" },
        { tex: "m", key: "resistance_m" },
      ],
    },
    above_five: {
      tex: String.raw`B = 5 + 6 + 7 + 5 + 2 + 4 \approx 87\,(1 - P_5)`,
      symbols: [
        { tex: "B", key: "resistance_B" },
        { tex: "P_5", key: "resistance_P5" },
      ],
    },
  },
  washboard: {
    light: {
      tex: String.raw`v_\mathrm{c}(0.15\ \text{kg}) = 0.70\ \text{m/s}`,
      symbols: [{ tex: String.raw`v_\mathrm{c}`, key: "washboard_vc", unit: "m/s" }],
    },
    heavy: {
      tex: String.raw`v_\mathrm{c}(0.9\ \text{kg}) = 1.37\ \text{m/s}`,
      symbols: [{ tex: String.raw`v_\mathrm{c}`, key: "washboard_vc", unit: "m/s" }],
    },
    rate: {
      tex: String.raw`\sigma = \tfrac12 \ln\frac{(\alpha - \gamma k^2)^2 + (\beta k)^2}{(\alpha\chi - \gamma k^2)^2 + (\beta k - k^3)^2} + \ln\chi`,
      symbols: [
        { tex: String.raw`\sigma`, key: "washboard_sigma" },
        { tex: "k", key: "washboard_k", unit: "1/m" },
        { tex: String.raw`\alpha,\ \beta,\ \gamma`, key: "washboard_abc" },
        { tex: String.raw`\chi`, key: "washboard_chi" },
      ],
    },
    stepped: {
      tex: String.raw`m\ddot y = -mg + \mu g M + b\,(h_- - y) + c\,(\dot h_- - \dot y)`,
      symbols: [
        { tex: "m", key: "washboard_m", unit: "kg" },
        { tex: "y", key: "washboard_y", unit: "m" },
        { tex: "g", key: "washboard_g", unit: "m/s²" },
        { tex: String.raw`\mu`, key: "washboard_mu" },
        { tex: "M", key: "washboard_heap", unit: "kg" },
        { tex: "b", key: "washboard_b", unit: "N/m" },
        { tex: "c", key: "washboard_c", unit: "kg/s" },
        { tex: "h_-", key: "washboard_h", unit: "m" },
      ],
    },
    takeoff: {
      tex: String.raw`H = \frac{2\chi g}{(k v)^2}`,
      symbols: [
        { tex: "H", key: "washboard_high", unit: "m" },
        { tex: String.raw`\chi`, key: "washboard_chi" },
        { tex: "g", key: "washboard_g", unit: "m/s²" },
        { tex: "k", key: "washboard_k", unit: "1/m" },
        { tex: "v", key: "washboard_v", unit: "m/s" },
      ],
    },
  },
  atomclock: {
    toss: {
      tex: String.raw`T = 2\sqrt{\frac{2h}{g}}`,
      symbols: [
        { tex: "T", key: "atomclock_T", unit: "s" },
        { tex: "h", key: "atomclock_h", unit: "m" },
        { tex: "g", key: "atomclock_g", unit: "m/s²" },
      ],
    },
    width: {
      tex: String.raw`\Delta\nu \approx \frac{1}{2T}`,
      symbols: [
        { tex: String.raw`\Delta\nu`, key: "atomclock_width", unit: "Hz" },
        { tex: "T", key: "atomclock_T", unit: "s" },
      ],
    },
    one: {
      tex: String.raw`P_1 = \frac{\sin^2\!\left(\frac{\pi}{2}\sqrt{1 + (2\delta\tau)^2}\right)}{1 + (2\delta\tau)^2}`,
      symbols: [
        { tex: "P_1", key: "atomclock_P" },
        { tex: String.raw`\delta`, key: "atomclock_delta", unit: "Hz" },
        { tex: String.raw`\tau`, key: "atomclock_tau", unit: "s" },
      ],
    },
    two: {
      tex: String.raw`P_2 \approx \cos^2(\pi\,\delta\,T)`,
      symbols: [
        { tex: "P_2", key: "atomclock_P" },
        { tex: String.raw`\delta`, key: "atomclock_delta", unit: "Hz" },
        { tex: "T", key: "atomclock_T", unit: "s" },
      ],
    },
    chance: {
      tex: String.raw`\sigma = \frac{1}{\pi}\,\frac{\Delta\nu}{\nu_0}\sqrt{\frac{T_c}{t\,N}}`,
      symbols: [
        { tex: String.raw`\sigma`, key: "atomclock_sigma" },
        { tex: String.raw`\Delta\nu`, key: "atomclock_width", unit: "Hz" },
        { tex: String.raw`\nu_0`, key: "atomclock_nu0", unit: "Hz" },
        { tex: "T_c", key: "atomclock_Tc", unit: "s" },
        { tex: "t", key: "atomclock_t", unit: "s" },
        { tex: "N", key: "atomclock_N" },
      ],
    },
    height: {
      tex: String.raw`\frac{\Delta\nu_h}{\nu_0} = \frac{g\,H}{c^2}`,
      symbols: [
        { tex: String.raw`\Delta\nu_h`, key: "atomclock_shift", unit: "Hz" },
        { tex: String.raw`\nu_0`, key: "atomclock_nu0", unit: "Hz" },
        { tex: "g", key: "atomclock_g", unit: "m/s²" },
        { tex: "H", key: "atomclock_H", unit: "m" },
        { tex: "c", key: "atomclock_c", unit: "m/s" },
      ],
    },
  },
  sandpile: {
    funnel: {
      tex: String.raw`w = \frac{2h}{\tan\varphi}`,
      symbols: [
        { tex: "w", key: "sandpile_w", unit: "m" },
        { tex: "h", key: "sandpile_h", unit: "m" },
        { tex: String.raw`\varphi`, key: "sandpile_phi", unit: "°" },
      ],
    },
    wet: {
      tex: String.raw`\tan\theta = \mu\left(1 + \frac{c/\mu}{\rho g h\cos^2\theta}\right)`,
      symbols: [
        { tex: String.raw`\theta`, key: "sandpile_theta", unit: "°" },
        { tex: String.raw`\mu`, key: "sandpile_mu" },
        { tex: "c", key: "sandpile_c", unit: "Pa" },
        { tex: String.raw`\rho`, key: "sandpile_rho", unit: "kg/m³" },
        { tex: "g", key: "sandpile_g", unit: "m/s²" },
        { tex: "h", key: "sandpile_h", unit: "m" },
      ],
    },
    upright: {
      tex: String.raw`\sigma_1\,(1 - \sin\varphi) = 2c\cos\varphi, \qquad \sigma_1 = \rho g h_\mathrm{w}`,
      symbols: [
        { tex: String.raw`\sigma_1`, key: "sandpile_sigma", unit: "Pa" },
        { tex: String.raw`\varphi`, key: "sandpile_phi", unit: "°" },
        { tex: "c", key: "sandpile_c", unit: "Pa" },
        { tex: String.raw`\rho`, key: "sandpile_rho", unit: "kg/m³" },
        { tex: "g", key: "sandpile_g", unit: "m/s²" },
        { tex: String.raw`h_\mathrm{w}`, key: "sandpile_hw", unit: "m" },
      ],
    },
    example: { tex: "s = 4", symbols: [{ tex: "s", key: "sandpile_s" }] },
    level: { tex: String.raw`\bar z = \frac{17}{8}`, symbols: [{ tex: String.raw`\bar z`, key: "sandpile_level" }] },
    mean: {
      tex: String.raw`4\,g_i = 1 + \sum_{j\sim i} g_j, \qquad \langle s\rangle = \frac{1}{N^2}\sum_i g_i`,
      symbols: [
        { tex: "g_i", key: "sandpile_gi" },
        { tex: String.raw`\langle s\rangle`, key: "sandpile_smean" },
        { tex: "N", key: "sandpile_N" },
      ],
    },
  },
  lung: {
    cheapest: {
      tex: String.raw`\frac{\mathrm d}{\mathrm dh}\left(\frac{1}{2h^4} + 4h^2\right) = 0 \ \Rightarrow\ h = \sqrt[3]{\tfrac12}`,
      symbols: [{ tex: "h", key: "lung_h" }],
    },
    ends: { tex: "n = 2^{23}", symbols: [{ tex: "n", key: "lung_n" }] },
    speed: {
      tex: String.raw`u = \frac{Q}{n\,\pi d^2/4}`,
      symbols: [
        { tex: "u", key: "lung_u", unit: "mm/s" },
        { tex: "Q", key: "lung_Q", unit: "mL/s" },
        { tex: "n", key: "lung_n" },
        { tex: "d", key: "lung_d", unit: "cm" },
      ],
    },
    balls: {
      tex: String.raw`S = N\,\pi\left(\frac{6v}{\pi}\right)^{2/3}`,
      symbols: [
        { tex: "S", key: "lung_S", unit: "m²" },
        { tex: "N", key: "lung_N" },
        { tex: "v", key: "lung_v", unit: "µm³" },
      ],
    },
    wide: {
      tex: String.raw`V = V_0 + W\sum_{z=1}^{23} 2^z\,h^{3z}`,
      symbols: [
        { tex: "V", key: "lung_V", unit: "L" },
        { tex: "V_0", key: "lung_V0", unit: "L" },
        { tex: "W", key: "lung_W", unit: "L" },
        { tex: "z", key: "lung_z" },
        { tex: "h", key: "lung_h" },
      ],
    },
    spreading: {
      tex: String.raw`\mathrm{Pe}_{17} = \frac{\mathrm{Pe}_1}{(2h)^{16}}, \qquad \mathrm{Pe}_1 = \frac{l_1 u_1}{D}`,
      symbols: [
        { tex: String.raw`\mathrm{Pe}`, key: "lung_Pe" },
        { tex: "h", key: "lung_h" },
        { tex: "l_1", key: "lung_l", unit: "cm" },
        { tex: "u_1", key: "lung_u", unit: "cm/s" },
        { tex: "D", key: "lung_D", unit: "cm²/s" },
      ],
    },
  },
  microwave: {
    wave: {
      tex: String.raw`\lambda = \frac{c}{f}`,
      symbols: [
        { tex: String.raw`\lambda`, key: "microwave_lambda", unit: "cm" },
        { tex: "c", key: "microwave_c", unit: "m/s" },
        { tex: "f", key: "microwave_f", unit: "Hz" },
      ],
    },
    marshmallows: {
      tex: String.raw`c = 2\,d\,f = 2 \cdot 6.1\ \text{cm} \cdot 2.45\ \text{GHz}`,
      symbols: [
        { tex: "c", key: "microwave_c", unit: "m/s" },
        { tex: "d", key: "microwave_d", unit: "cm" },
        { tex: "f", key: "microwave_f", unit: "Hz" },
      ],
    },
    box: {
      tex: String.raw`f_{mnl} = \frac{c}{2}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2 + \left(\frac{l}{h}\right)^2}`,
      symbols: [
        { tex: "f_{mnl}", key: "microwave_fmnl", unit: "Hz" },
        { tex: "m, n, l", key: "microwave_mnl" },
        { tex: "a, b, h", key: "microwave_abh", unit: "m" },
      ],
    },
    eighteen: {
      tex: String.raw`2.3\ \text{GHz} \le \frac{c}{2}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2 + \left(\frac{l}{h}\right)^2} \le 2.7\ \text{GHz}`,
      symbols: [
        { tex: "m, n, l", key: "microwave_mnl" },
        { tex: "a, b, h", key: "microwave_abh", unit: "m" },
      ],
    },
    depth: {
      tex: String.raw`\frac{P}{P_0} = e^{-x/D}, \qquad x = D`,
      symbols: [
        { tex: "P", key: "microwave_P", unit: "W" },
        { tex: "P_0", key: "microwave_P0", unit: "W" },
        { tex: "x", key: "microwave_x", unit: "cm" },
        { tex: "D", key: "microwave_D", unit: "cm" },
      ],
    },
    bounce: {
      tex: String.raw`E \propto \sum_{n,l} \frac{\cos(\beta x)}{\beta \sin(\beta a)}\,s_{nl}(y, z), \quad \beta^2 = k_0^2\left(1 - \tfrac{i}{Q}\right) - k_y^2 - k_z^2`,
      symbols: [
        { tex: "E", key: "microwave_E" },
        { tex: String.raw`\beta`, key: "microwave_beta", unit: "1/m" },
        { tex: "s_{nl}", key: "microwave_s" },
        { tex: "k_0", key: "microwave_k0", unit: "1/m" },
        { tex: "k_y, k_z", key: "microwave_kyz", unit: "1/m" },
        { tex: "Q", key: "microwave_Q" },
        { tex: "a", key: "microwave_a", unit: "m" },
      ],
    },
  },
  lock: {
    all_rows: {
      tex: String.raw`Z = D^P, \qquad D = 7, \quad P = 5`,
      symbols: [
        { tex: "Z", key: "lock_Z" },
        { tex: "D", key: "lock_D" },
        { tex: "P", key: "lock_P" },
      ],
    },
    four_steps: {
      tex: String.raw`N = \#\{(a_1, \dots, a_5) : |a_i - a_{i+1}| \le m\}, \qquad 1 \le a_i \le 7, \quad m = 4`,
      symbols: [
        { tex: "N", key: "lock_N" },
        { tex: "a_i", key: "lock_a" },
        { tex: "m", key: "lock_m" },
      ],
    },
    ten_depths: {
      tex: String.raw`N = \#\{(a_1, \dots, a_5) : |a_i - a_{i+1}| \le m\}, \qquad 1 \le a_i \le 10, \quad m = 7`,
      symbols: [
        { tex: "N", key: "lock_N" },
        { tex: "a_i", key: "lock_a" },
        { tex: "m", key: "lock_m" },
      ],
    },
    stranger: {
      tex: String.raw`p = \frac{1}{D^P}, \qquad D = 4, \quad P = 5`,
      symbols: [
        { tex: "p", key: "lock_p" },
        { tex: "D", key: "lock_D" },
        { tex: "P", key: "lock_P" },
      ],
    },
    lock_a: {
      tex: String.raw`K = 2^P, \qquad P = 5`,
      symbols: [
        { tex: "K", key: "lock_K" },
        { tex: "P", key: "lock_P" },
      ],
    },
    six_pins: {
      tex: String.raw`K = 2^P, \qquad P = 6`,
      symbols: [
        { tex: "K", key: "lock_K" },
        { tex: "P", key: "lock_P" },
      ],
    },
  },
  truss: {
    count: {
      tex: String.raw`b = 2j - 3 = 2 \cdot 9 - 3 = 15`,
      symbols: [
        { tex: "b", key: "truss_b" },
        { tex: "j", key: "truss_j" },
      ],
    },
    joint: {
      tex: String.raw`N \sin 60^\circ + R = 0, \qquad R = 30\ \text{kN}`,
      symbols: [
        { tex: "N", key: "truss_N", unit: "kN" },
        { tex: "R", key: "truss_R", unit: "kN" },
      ],
    },
    pratt: {
      tex: String.raw`\begin{gathered} N \sin 45^\circ = R - W_1 \\ R = 250\ \text{kN}, \quad W_1 = 100\ \text{kN} \end{gathered}`,
      symbols: [
        { tex: "N", key: "truss_N", unit: "kN" },
        { tex: "R", key: "truss_R", unit: "kN" },
        { tex: "W_1", key: "truss_W1", unit: "kN" },
      ],
    },
    howe: {
      tex: String.raw`\begin{gathered} N \sin 45^\circ = -(R - W_1) \\ R = 250\ \text{kN}, \quad W_1 = 100\ \text{kN} \end{gathered}`,
      symbols: [
        { tex: "N", key: "truss_N", unit: "kN" },
        { tex: "R", key: "truss_R", unit: "kN" },
        { tex: "W_1", key: "truss_W1", unit: "kN" },
      ],
    },
    chord: {
      tex: String.raw`N = \frac{W\,L}{4\,h} = \frac{100 \cdot 30}{4 \cdot 5} = 150\ \text{kN}`,
      symbols: [
        { tex: "N", key: "truss_push", unit: "kN" },
        { tex: "W", key: "truss_W", unit: "kN" },
        { tex: "L", key: "truss_span", unit: "m" },
        { tex: "h", key: "truss_h", unit: "m" },
      ],
    },
    euler: {
      tex: String.raw`W = \frac{1}{1.5}\,\frac{\pi^2 E I}{\ell^2}, \qquad I = \frac{\pi r^4}{4}`,
      symbols: [
        { tex: "W", key: "truss_Wbreak", unit: "kN" },
        { tex: "E", key: "truss_E", unit: "Pa" },
        { tex: "I", key: "truss_I", unit: "m⁴" },
        { tex: String.raw`\ell`, key: "truss_ell", unit: "m" },
        { tex: "r", key: "truss_r", unit: "m" },
      ],
    },
  },
  buffer: {
    blood: {
      tex: String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{24}{0.03 \cdot 40} = 7.401`,
      symbols: [{ tex: String.raw`\mathrm{pH}`, key: "buffer_pH" }],
    },
    lid: {
      tex: String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{24 - 5}{1.2 + 5} = 6.586`,
      symbols: [{ tex: String.raw`\mathrm{pH}`, key: "buffer_pH" }],
    },
    lungs: {
      tex: String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{24 - 10}{1.2} = 7.167`,
      symbols: [{ tex: String.raw`\mathrm{pH}`, key: "buffer_pH" }],
    },
    capacity_lid: {
      tex: String.raw`\beta = \ln 10 \cdot 25.2 \cdot \frac{20}{21^2} = 2.63`,
      symbols: [{ tex: String.raw`\beta`, key: "buffer_beta", unit: "mmol/L" }],
    },
    capacity_lungs: {
      tex: String.raw`\beta = \ln 10 \cdot 24 = 55.3`,
      symbols: [{ tex: String.raw`\beta`, key: "buffer_beta", unit: "mmol/L" }],
    },
    sprint: {
      tex: String.raw`[\mathrm{H^+}] = 10^{9 - 7.14} = 72.4`,
      symbols: [{ tex: String.raw`[\mathrm{H^+}]`, key: "buffer_H", unit: "nmol/L" }],
    },
  },
  sodium: {
    red_grey: {
      tex: String.raw`\begin{gathered} R(\lambda) = 0.086 \\[0.4em] {} + \frac{\lambda - 585}{5} \cdot 0.023 \end{gathered}`,
      symbols: [
        { tex: "R", key: "sodium_R" },
        { tex: String.raw`\lambda`, key: "sodium_mean", unit: "nm" },
      ],
    },
    no_colour: {
      tex: String.raw`\begin{gathered} a^* = b^* = 0 \quad \text{if} \\[0.4em] \tfrac{X}{X_n} = \tfrac{Y}{Y_n} = \tfrac{Z}{Z_n} \end{gathered}`,
      symbols: [
        { tex: "a^*", key: "sodium_a" },
        { tex: "b^*", key: "sodium_b" },
        { tex: "X, Y, Z", key: "sodium_XYZ" },
        { tex: "X_n, Y_n, Z_n", key: "sodium_XYZn" },
      ],
    },
    twin_yellow: {
      tex: String.raw`x = \frac{\bar x}{\bar x + \bar y + \bar z}`,
      symbols: [
        { tex: "x", key: "sodium_x" },
        { tex: String.raw`\bar x, \bar y, \bar z`, key: "sodium_sens" },
      ],
    },
    red_by_day: {
      tex: String.raw`L^* = 116\,\sqrt[3]{Y} - 16`,
      symbols: [
        { tex: "L^*", key: "sodium_L" },
        { tex: "Y", key: "sodium_Y" },
      ],
    },
    daylight: {
      tex: String.raw`x = \frac{X_n}{X_n + Y_n + Z_n}`,
      symbols: [
        { tex: "x", key: "sodium_x" },
        { tex: "X_n, Y_n, Z_n", key: "sodium_XYZn" },
      ],
    },
    white_led: {
      tex: String.raw`x = \frac{X_n}{X_n + Y_n + Z_n}`,
      symbols: [
        { tex: "x", key: "sodium_x" },
        { tex: "X_n, Y_n, Z_n", key: "sodium_XYZn" },
      ],
    },
  },
  impossible: {
    diagonal: {
      tex: String.raw`|PQ| = \sqrt{3}\,L = \sqrt{3} \cdot 100\ \text{cm}`,
      symbols: [
        { tex: "P, Q", key: "impossible_PQ" },
        { tex: "L", key: "impossible_L", unit: "cm" },
      ],
    },
    corner: {
      tex: String.raw`\varphi = 180^\circ - 120^\circ`,
      symbols: [{ tex: String.raw`\varphi`, key: "impossible_phi", unit: "°" }],
    },
    behind: {
      tex: String.raw`g = 2h\,\sin 180^\circ = 0`,
      symbols: [
        { tex: "g", key: "impossible_g", unit: "cm" },
        { tex: "h", key: "impossible_h", unit: "cm" },
      ],
    },
    ten: IMPOSSIBLE_RAYS,
    near: IMPOSSIBLE_RAYS,
    thicker: {
      tex: String.raw`\begin{gathered} \frac{D + h}{D - h} - 1 \\ = \frac{4.866}{3.134} - 1 \end{gathered}`,
      symbols: [
        { tex: "D", key: "impossible_D", unit: "m" },
        { tex: "h", key: "impossible_h", unit: "m" },
      ],
    },
  },
  gomboc: {
    plane: {
      tex: String.raw`S + U = 2 + 2 = 4, \qquad R^3 = 1 + 3 \cdot 0.1\cos 2\varphi`,
      symbols: [
        { tex: "S", key: "gomboc_S" },
        { tex: "U", key: "gomboc_U" },
        { tex: "R", key: "gomboc_R" },
        { tex: String.raw`\varphi`, key: "gomboc_phi", unit: "rad" },
      ],
    },
    toy: {
      tex: String.raw`h = r_0\,(1 - w) = 50\ \text{mm} \cdot (1 - 0.3)`,
      symbols: [
        { tex: "h", key: "gomboc_h", unit: "mm" },
        { tex: "r_0", key: "gomboc_r0", unit: "mm" },
        { tex: "w", key: "gomboc_w" },
      ],
    },
    two: {
      tex: String.raw`S + U + D = 1 + 1 + 0 = 2`,
      symbols: [
        { tex: "S", key: "gomboc_S" },
        { tex: "U", key: "gomboc_U" },
        { tex: "D", key: "gomboc_D" },
      ],
    },
    low: {
      tex: String.raw`\begin{gathered} h = r_0\,(1 - 4\varepsilon)^{1/4} \\ \varepsilon = \frac{0.9}{5 + (3\pi/2)^2} \end{gathered}`,
      symbols: [
        { tex: "h", key: "gomboc_h", unit: "mm" },
        { tex: "r_0", key: "gomboc_r0", unit: "mm" },
        { tex: String.raw`\varepsilon`, key: "gomboc_eps" },
      ],
    },
    half_turn: {
      tex: String.raw`c = r_0\,\frac{\int \tfrac14 r^4 \sin^2\theta\cos\varphi\,\mathrm{d}\theta\,\mathrm{d}\varphi}{\int \tfrac13 r^3 \sin\theta\,\mathrm{d}\theta\,\mathrm{d}\varphi}`,
      symbols: [
        { tex: "c", key: "gomboc_c", unit: "mm" },
        { tex: "r_0", key: "gomboc_r0", unit: "mm" },
        { tex: "r", key: "gomboc_r" },
        { tex: String.raw`\theta, \varphi`, key: "gomboc_angles", unit: "rad" },
      ],
    },
    hollow: {
      tex: String.raw`r^2 + 2r'^2 - r\,r'' = 0 \ \Rightarrow\ \varepsilon = \varepsilon_{\max}`,
      symbols: [
        { tex: "r", key: "gomboc_r" },
        { tex: String.raw`r', r''`, key: "gomboc_slopes" },
        { tex: String.raw`\varepsilon_{\max}`, key: "gomboc_epsmax" },
      ],
    },
  },
  mri: {
    pitch: {
      tex: String.raw`\begin{gathered} f = 42.5781\ \text{MHz} \cdot 1.5 \\ = 63.867\ \text{MHz} \end{gathered}`,
      symbols: [{ tex: "f", key: "mri_f", unit: "MHz" }],
    },
    excess: {
      tex: String.raw`\begin{gathered} P = 10^6 \cdot \frac{1 - r}{1 + r} \\ r = e^{-hf/(kT)} \end{gathered}`,
      symbols: [
        { tex: "P", key: "mri_P" },
        { tex: "r", key: "mri_r" },
        { tex: "h", key: "mri_h", unit: "J·s" },
        { tex: "f", key: "mri_f", unit: "Hz" },
        { tex: "k", key: "mri_k", unit: "J/K" },
        { tex: "T", key: "mri_T", unit: "K" },
      ],
    },
    fan: {
      tex: String.raw`S = \frac{e^{-t/T_2}}{N} \sum_{i=1}^{N} \cos(2\pi\,\delta_i\,t)`,
      symbols: [
        { tex: "S", key: "mri_S" },
        { tex: "N", key: "mri_N" },
        { tex: String.raw`\delta_i`, key: "mri_d", unit: "Hz" },
        { tex: "t", key: "mri_t", unit: "ms" },
        { tex: "T_2", key: "mri_T2", unit: "ms" },
      ],
    },
    echo: {
      tex: String.raw`S = e^{-2\tau/T_2} = e^{-100/100}`,
      symbols: [
        { tex: "S", key: "mri_S" },
        { tex: String.raw`\tau`, key: "mri_tau", unit: "ms" },
        { tex: "T_2", key: "mri_T2", unit: "ms" },
      ],
    },
    half: {
      tex: String.raw`S = \tfrac{1}{2}\, e^{-2\tau/T_2} = \tfrac{1}{2}\, e^{-100/2200}`,
      symbols: [
        { tex: "S", key: "mri_S" },
        { tex: String.raw`\tau`, key: "mri_tau", unit: "ms" },
        { tex: "T_2", key: "mri_T2", unit: "ms" },
      ],
    },
    contrast: {
      tex: String.raw`H = \left(1 - e^{-T_R/T_1}\right) e^{-T_E/T_2}`,
      symbols: [
        { tex: "H", key: "mri_H" },
        { tex: "T_R", key: "mri_TR", unit: "ms" },
        { tex: "T_1", key: "mri_T1", unit: "ms" },
        { tex: "T_E", key: "mri_TE", unit: "ms" },
        { tex: "T_2", key: "mri_T2", unit: "ms" },
      ],
    },
  },
  cruising: {
    tonne: {
      tex: String.raw`F_R = c_R\,m\,g`,
      symbols: [
        { tex: "F_R", key: "cruising_FR", unit: "N" },
        { tex: "c_R", key: "cruising_cR" },
        { tex: "m", key: "cruising_m", unit: "kg" },
        { tex: "g", key: "cruising_g", unit: "m/s²" },
      ],
    },
    eightfold: {
      tex: String.raw`\frac{P_L(160\ \text{km/h})}{P_L(80\ \text{km/h})} = 2^3`,
      symbols: [{ tex: "P_L", key: "cruising_PL", unit: "W" }],
    },
    headwind: {
      tex: String.raw`P_L = \tfrac12\,\rho\,c_w A\,(w + v)^2\,v`,
      symbols: [
        { tex: "P_L", key: "cruising_PL", unit: "W" },
        { tex: String.raw`\rho`, key: "cruising_rho", unit: "kg/m³" },
        { tex: "c_w A", key: "cruising_cwA", unit: "m²" },
        { tex: "w", key: "cruising_w", unit: "m/s" },
        { tex: "v", key: "cruising_v", unit: "m/s" },
      ],
    },
    equal: {
      tex: String.raw`v_= = \sqrt{\frac{2\,F_R}{\rho\,c_w A}}`,
      symbols: [
        { tex: "v_=", key: "cruising_vequal", unit: "m/s" },
        { tex: "F_R", key: "cruising_FR", unit: "N" },
        { tex: String.raw`\rho`, key: "cruising_rho", unit: "kg/m³" },
        { tex: "c_w A", key: "cruising_cwA", unit: "m²" },
      ],
    },
    thrifty: {
      tex: String.raw`v_* = \sqrt[3]{\frac{\eta\,P_N}{\rho\,c_w A}}`,
      symbols: [
        { tex: "v_*", key: "cruising_vbest", unit: "m/s" },
        { tex: String.raw`\eta`, key: "cruising_eta" },
        { tex: "P_N", key: "cruising_PN", unit: "W" },
        { tex: String.raw`\rho`, key: "cruising_rho", unit: "kg/m³" },
        { tex: "c_w A", key: "cruising_cwA", unit: "m²" },
      ],
    },
    coasting: {
      tex: String.raw`F = A + B\,v + C\,v^2`,
      symbols: [
        { tex: "F", key: "cruising_F", unit: "N" },
        { tex: "A", key: "cruising_A", unit: "N" },
        { tex: "B", key: "cruising_B", unit: "N·s/m" },
        { tex: "C", key: "cruising_C", unit: "N·s²/m²" },
        { tex: "v", key: "cruising_v", unit: "m/s" },
      ],
    },
  },
  sail: {
    fourteen: {
      tex: String.raw`W_A = \sqrt{W^2 + V^2 + 2\,W V \cos\gamma} = \sqrt{10^2 + 10^2}, \qquad \gamma = 90^\circ`,
      symbols: [
        { tex: "W_A", key: "sail_WA", unit: "kn" },
        { tex: "W", key: "sail_W", unit: "kn" },
        { tex: "V", key: "sail_V", unit: "kn" },
        { tex: String.raw`\gamma`, key: "sail_gamma", unit: "°" },
      ],
    },
    theorem: {
      tex: String.raw`\beta = \arctan\frac{D}{L} + \arctan\frac{F_V}{F_S}`,
      symbols: [
        { tex: String.raw`\beta`, key: "sail_beta", unit: "°" },
        { tex: "D", key: "sail_D", unit: "N" },
        { tex: "L", key: "sail_L", unit: "N" },
        { tex: "F_V", key: "sail_FV", unit: "N" },
        { tex: "F_S", key: "sail_FS", unit: "N" },
      ],
    },
    windward: {
      tex: String.raw`V_W = V \cos\gamma`,
      symbols: [
        { tex: "V_W", key: "sail_VW", unit: "kn" },
        { tex: "V", key: "sail_V", unit: "kn" },
        { tex: String.raw`\gamma`, key: "sail_gamma", unit: "°" },
      ],
    },
    across: {
      tex: String.raw`F_V(V) = R(V, F_S), \qquad \gamma = 90^\circ`,
      symbols: [
        { tex: "F_V", key: "sail_FV", unit: "N" },
        { tex: "R", key: "sail_R", unit: "N" },
        { tex: "V", key: "sail_V", unit: "kn" },
        { tex: "F_S", key: "sail_FS", unit: "N" },
        { tex: String.raw`\gamma`, key: "sail_gamma", unit: "°" },
      ],
    },
    ice: {
      tex: String.raw`\frac{V}{W} = \frac{40}{10}`,
      symbols: [
        { tex: "V", key: "sail_V", unit: "mph" },
        { tex: "W", key: "sail_W", unit: "mph" },
      ],
    },
    rule: {
      tex: String.raw`\gamma^* = 45^\circ + \frac{\beta}{2}`,
      symbols: [
        { tex: String.raw`\gamma^*`, key: "sail_gammaBest", unit: "°" },
        { tex: String.raw`\beta`, key: "sail_beta", unit: "°" },
      ],
    },
  },
  windturbine: {
    betz: {
      tex: String.raw`c_P = \frac{1 + r}{2}\,(1 - r^2) = \frac{16}{27}, \qquad r = \tfrac13`,
      symbols: [
        { tex: "c_P", key: "windturbine_cP" },
        { tex: "r", key: "windturbine_r" },
      ],
    },
    two_thirds: {
      tex: String.raw`d_1 = d\,\sqrt{\frac{A_1}{A}} = d\,\sqrt{\tfrac23}`,
      symbols: [
        { tex: "d_1", key: "windturbine_d1", unit: "m" },
        { tex: "d", key: "windturbine_d", unit: "m" },
        { tex: "A_1", key: "windturbine_A1", unit: "m²" },
        { tex: "A", key: "windturbine_A", unit: "m²" },
      ],
    },
    eightfold: {
      tex: String.raw`\frac{P_W(25\ \text{m/s})}{P_W(12.5\ \text{m/s})} = 2^3`,
      symbols: [{ tex: "P_W", key: "windturbine_PW", unit: "W" }],
    },
    table: {
      tex: String.raw`P = c_M\,\eta\,\tfrac12\,\rho\,A\,v_1^3`,
      symbols: [
        { tex: "P", key: "windturbine_P", unit: "W" },
        { tex: "c_M", key: "windturbine_cM" },
        { tex: String.raw`\eta`, key: "windturbine_eta" },
        { tex: String.raw`\rho`, key: "windturbine_rho", unit: "kg/m³" },
        { tex: "A", key: "windturbine_A", unit: "m²" },
        { tex: "v_1", key: "windturbine_v1", unit: "m/s" },
      ],
    },
    rated: {
      tex: String.raw`v_N = \left(\frac{P_N}{c_M\,\eta\,\tfrac12\,\rho\,A}\right)^{1/3}`,
      symbols: [
        { tex: "v_N", key: "windturbine_vN", unit: "m/s" },
        { tex: "P_N", key: "windturbine_PN", unit: "W" },
        { tex: "c_M", key: "windturbine_cM" },
        { tex: String.raw`\eta`, key: "windturbine_eta" },
        { tex: String.raw`\rho`, key: "windturbine_rho", unit: "kg/m³" },
        { tex: "A", key: "windturbine_A", unit: "m²" },
      ],
    },
    year: {
      tex: String.raw`k = \left(\frac{2\,\bar v}{\sqrt{\pi}\,v_N}\right)^{3} \left[\gamma\!\left(\tfrac52, s\right)\right]_{s(3)}^{s(v_N)} + e^{-s(v_N)} - e^{-s(25)}, \qquad s(v) = \frac{\pi}{4}\,\frac{v^2}{\bar v^2}`,
      symbols: [
        { tex: "k", key: "windturbine_k" },
        { tex: String.raw`\bar v`, key: "windturbine_mean", unit: "m/s" },
        { tex: "v_N", key: "windturbine_vN", unit: "m/s" },
        { tex: String.raw`\gamma`, key: "windturbine_gamma" },
        { tex: "s", key: "windturbine_s" },
      ],
    },
  },
  wing: {
    plate: {
      tex: String.raw`c_l = 2\pi\,\alpha = 0.548`,
      symbols: [
        { tex: "c_l", key: "wing_cl" },
        { tex: String.raw`\alpha`, key: "wing_alpha", unit: "rad" },
      ],
    },
    circulation: {
      tex: String.raw`\Gamma = 4\pi V R\,\sin\!\left(\alpha + \arcsin\frac{\mu_y}{R}\right)`,
      symbols: [
        { tex: String.raw`\Gamma`, key: "wing_gamma", unit: "m²/s" },
        { tex: "V", key: "wing_V", unit: "m/s" },
        { tex: "R", key: "wing_R", unit: "m" },
        { tex: String.raw`\alpha`, key: "wing_alpha", unit: "rad" },
        { tex: String.raw`\mu_y`, key: "wing_mu", unit: "m" },
      ],
    },
    pressure: {
      tex: String.raw`c_l = \frac{1}{c}\oint \left(1 - \frac{v^2}{V^2}\right)\mathrm{d}x`,
      symbols: [
        { tex: "c_l", key: "wing_cl" },
        { tex: "c", key: "wing_c", unit: "m" },
        { tex: "v", key: "wing_v", unit: "m/s" },
        { tex: "V", key: "wing_V", unit: "m/s" },
        { tex: "x", key: "wing_x", unit: "m" },
      ],
    },
    lead: {
      tex: String.raw`V\,\Delta t \approx \frac{\Gamma}{V} = \pi\,c\,\sin\alpha`,
      symbols: [
        { tex: "V", key: "wing_V", unit: "m/s" },
        { tex: String.raw`\Delta t`, key: "wing_dt", unit: "s" },
        { tex: String.raw`\Gamma`, key: "wing_gamma", unit: "m²/s" },
        { tex: "c", key: "wing_c", unit: "m" },
        { tex: String.raw`\alpha`, key: "wing_alpha", unit: "rad" },
      ],
    },
    warrior: {
      tex: String.raw`\frac{m}{A} = \frac{\rho\,V^2\,c_l}{2\,g} = 69.7\ \mathrm{kg/m^2}`,
      symbols: [
        { tex: "m", key: "wing_m", unit: "kg" },
        { tex: "A", key: "wing_A", unit: "m²" },
        { tex: String.raw`\rho`, key: "wing_rho", unit: "kg/m³" },
        { tex: "V", key: "wing_V", unit: "m/s" },
        { tex: "c_l", key: "wing_cl" },
        { tex: "g", key: "wing_g", unit: "m/s²" },
      ],
    },
    tunnel: {
      tex: String.raw`c_l(10.12^\circ) = 1.0707`,
      symbols: [{ tex: "c_l", key: "wing_cl" }],
    },
  },
  reservoir: {
    nant: {
      tex: String.raw`E = \eta\,\rho\,g\,V H`,
      symbols: [
        { tex: "E", key: "reservoir_E", unit: "J" },
        { tex: String.raw`\eta`, key: "reservoir_eta" },
        { tex: String.raw`\rho`, key: "reservoir_rho", unit: "kg/m³" },
        { tex: "g", key: "reservoir_g", unit: "m/s²" },
        { tex: "V", key: "reservoir_V", unit: "m³" },
        { tex: "H", key: "reservoir_H", unit: "m" },
      ],
    },
    cycle: {
      tex: String.raw`\frac{E_\text{out}}{E_\text{in}} = \eta^2\,\frac{H - h_\downarrow}{H + h_\uparrow} \approx 0.9^2`,
      symbols: [
        { tex: String.raw`E_\text{out}`, key: "reservoir_Eout", unit: "J" },
        { tex: String.raw`E_\text{in}`, key: "reservoir_Ein", unit: "J" },
        { tex: String.raw`\eta`, key: "reservoir_eta" },
        { tex: "H", key: "reservoir_H", unit: "m" },
        { tex: String.raw`h_\downarrow, h_\uparrow`, key: "reservoir_hh", unit: "m" },
      ],
    },
    town: {
      tex: String.raw`E = \frac{100\,000 \cdot 4500\ \text{kWh}}{365}`,
      symbols: [{ tex: "E", key: "reservoir_Etown", unit: "kWh" }],
    },
    friction: {
      tex: String.raw`h = f\,\frac{8}{\pi^2 g}\,\frac{Q^2}{D^5}\,L, \qquad \frac{1}{\sqrt f} = -2 \log_{10} \frac{\varepsilon}{3.7\,D}`,
      symbols: [
        { tex: "h", key: "reservoir_h", unit: "m" },
        { tex: "f", key: "reservoir_f" },
        { tex: "g", key: "reservoir_g", unit: "m/s²" },
        { tex: "Q", key: "reservoir_Q", unit: "m³/s" },
        { tex: "D", key: "reservoir_D", unit: "m" },
        { tex: "L", key: "reservoir_L", unit: "m" },
        { tex: String.raw`\varepsilon`, key: "reservoir_eps", unit: "m" },
      ],
    },
    most: {
      tex: String.raw`P = \eta\,\rho\,g\,Q\,\tfrac{2}{3} H, \qquad k\,Q^2 = \tfrac{1}{3} H`,
      symbols: [
        { tex: "P", key: "reservoir_P", unit: "W" },
        { tex: String.raw`\eta`, key: "reservoir_eta" },
        { tex: String.raw`\rho`, key: "reservoir_rho", unit: "kg/m³" },
        { tex: "g", key: "reservoir_g", unit: "m/s²" },
        { tex: "Q", key: "reservoir_Q", unit: "m³/s" },
        { tex: "H", key: "reservoir_H", unit: "m" },
        { tex: "k", key: "reservoir_k", unit: "s²/m⁵" },
      ],
    },
    night: {
      tex: String.raw`E = \int \max\bigl(0,\, \bar P - P(t)\bigr)\,\mathrm{d}t`,
      symbols: [
        { tex: "E", key: "reservoir_Enight", unit: "J" },
        { tex: String.raw`\bar P`, key: "reservoir_Pmean", unit: "W" },
        { tex: "P(t)", key: "reservoir_Pt", unit: "W" },
        { tex: "t", key: "reservoir_t", unit: "s" },
      ],
    },
  },
  gps: {
    nanosecond: {
      tex: String.raw`s = c\,t`,
      symbols: [
        { tex: "s", key: "gps_s", unit: "m" },
        { tex: "c", key: "gps_c", unit: "m/s" },
        { tex: "t", key: "gps_t", unit: "s" },
      ],
    },
    orbit: {
      tex: String.raw`h = \sqrt[3]{\frac{GM\,T^2}{4\pi^2}} - R`,
      symbols: [
        { tex: "h", key: "gps_h", unit: "km" },
        { tex: "GM", key: "gps_GM", unit: "m³/s²" },
        { tex: "T", key: "gps_T", unit: "s" },
        { tex: "R", key: "gps_R", unit: "km" },
      ],
    },
    rate: {
      tex: String.raw`g = \frac{|\Phi_0|}{c^2} - \frac{3\,GM}{2\,a\,c^2}`,
      symbols: [
        { tex: "g", key: "gps_g" },
        { tex: String.raw`\Phi_0`, key: "gps_Phi", unit: "m²/s²" },
        { tex: "GM", key: "gps_GM", unit: "m³/s²" },
        { tex: "a", key: "gps_a", unit: "m" },
        { tex: "c", key: "gps_c", unit: "m/s" },
      ],
    },
    clock: {
      tex: String.raw`b = \frac{p_3 - a + y}{c}\,,\quad y = \frac{K^2 - a^2}{2\,(K - a\cos\theta)}\,,\quad K = p_1 - p_3 + a`,
      symbols: [
        { tex: "b", key: "gps_b", unit: "s" },
        { tex: "p_1", key: "gps_p1", unit: "km" },
        { tex: "p_3", key: "gps_p3", unit: "km" },
        { tex: "a", key: "gps_a", unit: "km" },
        { tex: "y", key: "gps_y", unit: "km" },
        { tex: String.raw`\theta`, key: "gps_theta", unit: "°" },
        { tex: "K", key: "gps_K", unit: "km" },
        { tex: "c", key: "gps_c", unit: "km/s" },
      ],
    },
    plane: {
      tex: String.raw`D = \sqrt{\frac{1}{2\cos^2 e} + \frac{3/2}{(1 - \sin e)^2}}`,
      symbols: [
        { tex: "D", key: "gps_D" },
        { tex: "e", key: "gps_e", unit: "°" },
      ],
    },
    space: {
      tex: String.raw`D = \sqrt{\frac{4/3}{\cos^2 e} + \frac{4/3}{(1 - \sin e)^2}}`,
      symbols: [
        { tex: "D", key: "gps_D" },
        { tex: "e", key: "gps_e", unit: "°" },
      ],
    },
  },
  eclipse: {
    century: {
      tex: String.raw`N = \#\,\{\,k : |\gamma_k| < 1.5433 + u_k\,\}`,
      symbols: [
        { tex: "N", key: "eclipse_N" },
        { tex: "k", key: "eclipse_k" },
        { tex: String.raw`\gamma_k`, key: "eclipse_gamma", unit: "R" },
        { tex: "u_k", key: "eclipse_u", unit: "R" },
      ],
    },
    hour: {
      tex: String.raw`J = 2451550.09766 + 29.530588861\,k + \delta, \qquad k = 341`,
      symbols: [
        { tex: "J", key: "eclipse_J", unit: "d" },
        { tex: "k", key: "eclipse_k" },
        { tex: String.raw`\delta`, key: "eclipse_corr", unit: "d" },
      ],
    },
    distance: {
      tex: String.raw`\gamma = (P\cos F_1 + Q\sin F_1)\,(1 - 0.0048\,|\cos F_1|)`,
      symbols: [
        { tex: String.raw`\gamma`, key: "eclipse_gamma", unit: "R" },
        { tex: "P, Q", key: "eclipse_PQ", unit: "R" },
        { tex: "F_1", key: "eclipse_F1", unit: "°" },
      ],
    },
    season: {
      tex: String.raw`T = S\,\frac{180^\circ}{\Delta F} = 29.5306 \cdot \frac{180}{30.6705} = 173.31\ \text{d}`,
      symbols: [
        { tex: "T", key: "eclipse_T", unit: "d" },
        { tex: "S", key: "eclipse_S", unit: "d" },
        { tex: String.raw`\Delta F`, key: "eclipse_dF", unit: "°" },
      ],
    },
    saros: {
      tex: String.raw`\Delta J = J(341 + 223) - J(341) \approx 223\,S`,
      symbols: [
        { tex: String.raw`\Delta J`, key: "eclipse_saros", unit: "d" },
        { tex: "J", key: "eclipse_J", unit: "d" },
        { tex: "S", key: "eclipse_S", unit: "d" },
      ],
    },
    flat: {
      tex: String.raw`N = \frac{36\,524\ \text{d}}{S} = \frac{36\,524}{29.530589} = 1236.8`,
      symbols: [
        { tex: "N", key: "eclipse_N" },
        { tex: "S", key: "eclipse_S", unit: "d" },
      ],
    },
  },
  camera: {
    table: {
      tex: String.raw`\begin{gathered} s_\text{far} = \frac{s\,(H - f)}{H - s} \\ H - f = \frac{85^2}{8 \cdot 0.025}\ \text{mm} \end{gathered}`,
      symbols: [
        { tex: String.raw`s_\text{far}`, key: "camera_far", unit: "m" },
        { tex: "s", key: "camera_s", unit: "m" },
        { tex: "H", key: "camera_H", unit: "m" },
        { tex: "f", key: "camera_f", unit: "mm" },
      ],
    },
    macro: {
      tex: String.raw`\begin{gathered} T = s_\text{far} - s_\text{near} \\ c = \frac{43.27\ \text{mm}}{1500} \end{gathered}`,
      symbols: [
        { tex: "T", key: "camera_T", unit: "cm" },
        { tex: String.raw`s_\text{far},\, s_\text{near}`, key: "camera_limits", unit: "m" },
        { tex: "c", key: "camera_c", unit: "mm" },
      ],
    },
    hyperfocal: {
      tex: String.raw`H = \frac{f^2}{N\,c} + f = \frac{50^2}{8 \cdot 0.03} + 50 = 10\,467\ \text{mm}`,
      symbols: [
        { tex: "H", key: "camera_H", unit: "m" },
        { tex: "f", key: "camera_f", unit: "mm" },
        { tex: "N", key: "camera_N" },
        { tex: "c", key: "camera_c", unit: "mm" },
      ],
    },
    lamps: {
      tex: String.raw`b = \frac{|d - s|}{d}\,\frac{f^2}{N\,(s - f)} = \frac{28}{30} \cdot \frac{85^2}{2 \cdot 1915}`,
      symbols: [
        { tex: "b", key: "camera_b", unit: "mm" },
        { tex: "d", key: "camera_d", unit: "mm" },
        { tex: "s", key: "camera_s", unit: "mm" },
        { tex: "f", key: "camera_f", unit: "mm" },
        { tex: "N", key: "camera_N" },
      ],
    },
    pinhole: {
      tex: String.raw`A = \sqrt{2.44\,f\,\lambda} = \sqrt{2.44 \cdot 50 \cdot 0.00055}\ \text{mm}`,
      symbols: [
        { tex: "A", key: "camera_A", unit: "mm" },
        { tex: "f", key: "camera_v", unit: "mm" },
        { tex: String.raw`\lambda`, key: "camera_lambda", unit: "mm" },
      ],
    },
    phone: {
      tex: String.raw`N_\text{large} = 6\,N_\text{phone} = 6 \cdot 1.41`,
      symbols: [
        { tex: String.raw`N_\text{large}`, key: "camera_large" },
        { tex: String.raw`N_\text{phone}`, key: "camera_phone" },
      ],
    },
  },
  honeycomb: {
    hexagons: {
      tex: String.raw`L = 100 \cdot \sqrt[4]{12}\,\sqrt{A} = 100 \cdot 1.861 \cdot 5\ \text{mm}`,
      symbols: [
        { tex: "L", key: "honeycomb_L", unit: "mm" },
        { tex: "A", key: "honeycomb_A", unit: "mm²" },
      ],
    },
    triangles: {
      tex: String.raw`L = 100\,\sqrt{3 \tan(60^\circ)\,A}`,
      symbols: [
        { tex: "L", key: "honeycomb_L", unit: "mm" },
        { tex: "A", key: "honeycomb_A", unit: "mm²" },
      ],
    },
    corner: {
      tex: String.raw`\theta = \arccos\!\left(-\tfrac12\right) = 120^\circ`,
      symbols: [{ tex: String.raw`\theta`, key: "honeycomb_theta", unit: "°" }],
    },
    honey: {
      tex: String.raw`m = \left(\frac{2}{\sqrt[4]{12}} - 1\right) \cdot 8.80\ \text{kg}`,
      symbols: [{ tex: "m", key: "honeycomb_honey", unit: "kg" }],
    },
    tip: {
      tex: String.raw`\alpha = \arccos\!\left(-\tfrac13\right) = 109.47^\circ`,
      symbols: [{ tex: String.raw`\alpha`, key: "honeycomb_alpha", unit: "°" }],
    },
    bottom: {
      tex: String.raw`B = \tfrac{3}{12} \cdot 8\sqrt2\,a^2 - s\,a`,
      symbols: [
        { tex: "B", key: "honeycomb_B", unit: "mm²" },
        { tex: "a", key: "honeycomb_a", unit: "mm" },
        { tex: "s", key: "honeycomb_s", unit: "mm" },
      ],
    },
  },
  engine: {
    six: {
      tex: String.raw`\eta = 1 - r^{1-\gamma} = 1 - 6^{-0.4} = 0.51`,
      symbols: [
        { tex: String.raw`\eta`, key: "engine_eta" },
        { tex: "r", key: "engine_r" },
        { tex: String.raw`\gamma`, key: "engine_gamma" },
      ],
    },
    spent: {
      tex: String.raw`T_4 = \left(T_1\,r^{\gamma-1} + \frac{q}{c_v}\right) r^{1-\gamma} = \left(689 + \frac{800}{0.717}\right) \cdot 8^{-0.4}`,
      symbols: [
        { tex: "T_4", key: "engine_T4", unit: "K" },
        { tex: "T_1", key: "engine_T1", unit: "K" },
        { tex: "r", key: "engine_r" },
        { tex: String.raw`\gamma`, key: "engine_gamma" },
        { tex: "q", key: "engine_q", unit: "kJ/kg" },
        { tex: "c_v", key: "engine_cv", unit: "kJ/(kg·K)" },
      ],
    },
    net: {
      tex: String.raw`w = \left(1 - r^{1-\gamma}\right) q = \left(1 - 8^{-0.4}\right) \cdot 800`,
      symbols: [
        { tex: "w", key: "engine_w", unit: "kJ/kg" },
        { tex: "r", key: "engine_r" },
        { tex: String.raw`\gamma`, key: "engine_gamma" },
        { tex: "q", key: "engine_q", unit: "kJ/kg" },
      ],
    },
    rod: {
      tex: String.raw`x = R + l - \sqrt{l^2 - R^2} = 43 + 145 - \sqrt{145^2 - 43^2}`,
      symbols: [
        { tex: "x", key: "engine_x", unit: "mm" },
        { tex: "R", key: "engine_R", unit: "mm" },
        { tex: "l", key: "engine_l", unit: "mm" },
      ],
    },
    torque: {
      tex: String.raw`\bar M = \frac{p_m\,V_d\,i}{2\pi} = \frac{6.22 \cdot 10^5 \cdot 0.001998 \cdot 0.5}{2\pi}`,
      symbols: [
        { tex: String.raw`\bar M`, key: "engine_M", unit: "N·m" },
        { tex: "p_m", key: "engine_pm", unit: "Pa" },
        { tex: "V_d", key: "engine_Vd", unit: "m³" },
        { tex: "i", key: "engine_i" },
      ],
    },
    wheel: {
      tex: String.raw`E = \tfrac12 J \omega^2 = \tfrac12 \cdot \tfrac12 m R_w^2 \cdot \left(\frac{2\pi \cdot 1000}{60}\right)^2`,
      symbols: [
        { tex: "E", key: "engine_E", unit: "J" },
        { tex: "J", key: "engine_J", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "engine_omega", unit: "rad/s" },
        { tex: "m", key: "engine_m", unit: "kg" },
        { tex: "R_w", key: "engine_Rw", unit: "m" },
      ],
    },
  },
  brakes: {
    fifty: {
      tex: String.raw`s = v\,t + \frac{v^2}{2\,\mu\,g}`,
      symbols: [
        { tex: "s", key: "brakes_s", unit: "m" },
        { tex: "v", key: "brakes_v", unit: "m/s" },
        { tex: "t", key: "brakes_t", unit: "s" },
        { tex: String.raw`\mu`, key: "brakes_mu" },
        { tex: "g", key: "brakes_g", unit: "m/s²" },
      ],
    },
    sixty: {
      tex: String.raw`s_b = \frac{v^2}{2\,\mu\,g}`,
      symbols: [
        { tex: "s_b", key: "brakes_sb", unit: "m" },
        { tex: "v", key: "brakes_v", unit: "m/s" },
        { tex: String.raw`\mu`, key: "brakes_mu" },
        { tex: "g", key: "brakes_g", unit: "m/s²" },
      ],
    },
    hundred: {
      tex: String.raw`s_b = \frac{v^2}{2\,\mu\,g} = 4 \cdot \frac{(v/2)^2}{2\,\mu\,g}`,
      symbols: [
        { tex: "s_b", key: "brakes_sb", unit: "m" },
        { tex: "v", key: "brakes_v", unit: "m/s" },
        { tex: String.raw`\mu`, key: "brakes_mu" },
        { tex: "g", key: "brakes_g", unit: "m/s²" },
      ],
    },
    thirty: {
      tex: String.raw`s_1 = v_1\,t + \frac{v_1^2}{2\,\mu\,g} < v_2\,t \quad\Rightarrow\quad v_r = v_2`,
      symbols: [
        { tex: "s_1", key: "brakes_s1", unit: "m" },
        { tex: "v_1", key: "brakes_v1", unit: "m/s" },
        { tex: "v_2", key: "brakes_v2", unit: "m/s" },
        { tex: "v_r", key: "brakes_vr", unit: "m/s" },
        { tex: "t", key: "brakes_t", unit: "s" },
        { tex: String.raw`\mu`, key: "brakes_mu" },
        { tex: "g", key: "brakes_g", unit: "m/s²" },
      ],
    },
    ice: {
      tex: String.raw`v_r = \sqrt{v_2^2 - v_1^2}`,
      symbols: [
        { tex: "v_r", key: "brakes_vr", unit: "m/s" },
        { tex: "v_1", key: "brakes_v1", unit: "m/s" },
        { tex: "v_2", key: "brakes_v2", unit: "m/s" },
      ],
    },
    locked: {
      tex: String.raw`\mu = D \sin\bigl(C \arctan(\arctan B)\bigr)`,
      symbols: [
        { tex: String.raw`\mu`, key: "brakes_mu" },
        { tex: "B", key: "brakes_B" },
        { tex: "C", key: "brakes_C" },
        { tex: "D", key: "brakes_D" },
      ],
    },
  },
  heatpump: {
    textbook: {
      tex: String.raw`\varepsilon_{\max} = \frac{T_w}{T_w - T_c} = \frac{308}{308 - 273} = 8.8`,
      symbols: [
        { tex: String.raw`\varepsilon_{\max}`, key: "heatpump_max" },
        { tex: "T_w", key: "heatpump_Tw", unit: "K" },
        { tex: "T_c", key: "heatpump_Tc", unit: "K" },
      ],
    },
    frost: {
      tex: String.raw`\varepsilon = g\,\frac{T_w}{T_w - T_c} = 0.38 \cdot \frac{308.15}{42}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "heatpump_cop" },
        { tex: "g", key: "heatpump_g" },
        { tex: "T_w", key: "heatpump_Tw", unit: "K" },
        { tex: "T_c", key: "heatpump_Tc", unit: "K" },
      ],
    },
    radiators: {
      tex: String.raw`\varepsilon = g\,\frac{T_w}{T_w - T_c} = 0.38 \cdot \frac{328.15}{48}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "heatpump_cop" },
        { tex: "g", key: "heatpump_g" },
        { tex: "T_w", key: "heatpump_Tw", unit: "K" },
        { tex: "T_c", key: "heatpump_Tc", unit: "K" },
      ],
    },
    boils: {
      tex: String.raw`p_s(261.15\ \text{K}) = 3.23\ \text{bar}`,
      symbols: [{ tex: "p_s", key: "heatpump_ps", unit: "bar" }],
    },
    condenses: {
      tex: String.raw`p_s(316.15\ \text{K}) = 14.67\ \text{bar}`,
      symbols: [{ tex: "p_s", key: "heatpump_ps", unit: "bar" }],
    },
    kitchen: {
      tex: String.raw`\frac{Q_w - Q_c}{W} = \frac{T_w}{T_w - T_c} - \frac{T_c}{T_w - T_c} = 1`,
      symbols: [
        { tex: "Q_w", key: "heatpump_Qw", unit: "kWh" },
        { tex: "Q_c", key: "heatpump_Qc", unit: "kWh" },
        { tex: "W", key: "heatpump_W", unit: "kWh" },
        { tex: "T_w", key: "heatpump_Tw", unit: "K" },
        { tex: "T_c", key: "heatpump_Tc", unit: "K" },
      ],
    },
  },
  governor: {
    angle: {
      tex: String.raw`\cos\varphi = \frac{g\,t^2}{4\pi^2 l} = \frac{9.80665 \cdot 1.2^2}{4\pi^2 \cdot 0.5}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
        { tex: "g", key: "governor_g", unit: "m/s²" },
        { tex: "t", key: "governor_t", unit: "s" },
        { tex: "l", key: "governor_l", unit: "m" },
      ],
    },
    slower: {
      tex: String.raw`\omega = \sqrt{\frac{g}{l\cos\varphi}}, \qquad \cos\varphi = 0.7154 + \frac{0.8 - 0.5}{2\,l\,k}`,
      symbols: [
        { tex: String.raw`\omega`, key: "governor_omega", unit: "rad/s" },
        { tex: "g", key: "governor_g", unit: "m/s²" },
        { tex: "l", key: "governor_l", unit: "m" },
        { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
        { tex: "k", key: "governor_k", unit: "1/m" },
      ],
    },
    droop: {
      tex: String.raw`d = \frac{n_{10} - n_{90}}{n_{10}} = \frac{55.43 - 45.90}{55.43}`,
      symbols: [
        { tex: "d", key: "governor_d", unit: "%" },
        { tex: "n_{10}, n_{90}", key: "governor_n", unit: "1/min" },
      ],
    },
    edge: {
      tex: String.raw`c = \frac{4\,l\,k\cos\varphi}{S} = \frac{4 \cdot 0.5 \cdot 5 \cdot 0.7154}{4}`,
      symbols: [
        { tex: "c", key: "governor_c", unit: "1/s" },
        { tex: "l", key: "governor_l", unit: "m" },
        { tex: "k", key: "governor_k", unit: "1/m" },
        { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
        { tex: "S", key: "governor_S", unit: "s" },
      ],
    },
    beat: {
      tex: String.raw`T = \frac{2\pi}{\omega\,\sin\varphi} = \frac{1.2\ \text{s}}{\sin 44.32^\circ}`,
      symbols: [
        { tex: "T", key: "governor_T", unit: "s" },
        { tex: String.raw`\omega`, key: "governor_omega", unit: "rad/s" },
        { tex: String.raw`\varphi`, key: "governor_phi", unit: "°" },
      ],
    },
    runaway: {
      tex: String.raw`n = n_0 + (u - L)\,n_0\,\frac{t}{S} = 50 + 0.3 \cdot 50 \cdot \frac{4}{4}`,
      symbols: [
        { tex: "n, n_0", key: "governor_n0", unit: "1/min" },
        { tex: "u", key: "governor_u" },
        { tex: "L", key: "governor_L" },
        { tex: "t", key: "governor_time", unit: "s" },
        { tex: "S", key: "governor_S", unit: "s" },
      ],
    },
  },
  shower: {
    under_way: {
      tex: String.raw`\tau = \frac{V}{Q} = \frac{0.13\ \text{l/m} \cdot 10\ \text{m}}{10\ \text{l/min}}`,
      symbols: [
        { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
        { tex: "V", key: "shower_V", unit: "l" },
        { tex: "Q", key: "shower_Q", unit: "l/min" },
      ],
    },
    creeps: {
      tex: String.raw`k\,\tau = \frac{1}{e}`,
      symbols: [
        { tex: "k", key: "shower_k", unit: "1/s" },
        { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
      ],
    },
    grows: {
      tex: String.raw`k\,\tau = \frac{\pi}{2}`,
      symbols: [
        { tex: "k", key: "shower_k", unit: "1/s" },
        { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
      ],
    },
    period: {
      tex: String.raw`\frac{P}{\tau} = 4`,
      symbols: [
        { tex: "P", key: "shower_P", unit: "s" },
        { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
      ],
    },
    half: {
      tex: String.raw`T_{\max} = T^* + \tfrac{1}{2}\,(T^* - T_0)`,
      symbols: [
        { tex: String.raw`T_{\max}`, key: "shower_Tmax", unit: "°C" },
        { tex: "T^*", key: "shower_Twish", unit: "°C" },
        { tex: "T_0", key: "shower_T0", unit: "°C" },
      ],
    },
    remembers: {
      tex: String.raw`T\!\left(\tau + \tfrac{1}{k}\right) = T^* - \frac{T^* - T_0}{e}`,
      symbols: [
        { tex: "T", key: "shower_T", unit: "°C" },
        { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
        { tex: "k", key: "shower_k", unit: "1/s" },
        { tex: "T^*", key: "shower_Twish", unit: "°C" },
        { tex: "T_0", key: "shower_T0", unit: "°C" },
      ],
    },
  },
  strider: {
    first_rod: {
      tex: String.raw`15\,\mathbf{u}(272.16^\circ) + 50\,\mathbf{u}(\theta_j) = \mathbf{G} + 41.5\,\mathbf{u}(\theta_b)`,
      symbols: [
        { tex: String.raw`\mathbf{u}(\theta)`, key: "strider_u" },
        { tex: String.raw`\theta_j`, key: "strider_tj", unit: "°" },
        { tex: String.raw`\theta_b`, key: "strider_tb", unit: "°" },
        { tex: String.raw`\mathbf{G}`, key: "strider_G", unit: "cm" },
      ],
    },
    last_rod: {
      tex: String.raw`\mathbf{E} - 65.7\,\mathbf{u}(\theta_h) = \mathbf{K} - 49\,\mathbf{u}(\theta_i)`,
      symbols: [
        { tex: String.raw`\mathbf{E}`, key: "strider_E", unit: "cm" },
        { tex: String.raw`\mathbf{K}`, key: "strider_K", unit: "cm" },
        { tex: String.raw`\mathbf{u}(\theta)`, key: "strider_u" },
        { tex: String.raw`\theta_h`, key: "strider_th", unit: "°" },
        { tex: String.raw`\theta_i`, key: "strider_ti", unit: "°" },
      ],
    },
    step_height: {
      tex: String.raw`S = \max_{\varphi} y(\varphi) - \min_{\varphi} y(\varphi)`,
      symbols: [
        { tex: "S", key: "strider_S", unit: "cm" },
        { tex: "y", key: "strider_y", unit: "cm" },
        { tex: String.raw`\varphi`, key: "strider_phi", unit: "°" },
      ],
    },
    path_width: {
      tex: String.raw`B = \max_{\varphi} x(\varphi) - \min_{\varphi} x(\varphi)`,
      symbols: [
        { tex: "B", key: "strider_B", unit: "cm" },
        { tex: "x", key: "strider_x", unit: "cm" },
        { tex: String.raw`\varphi`, key: "strider_phi", unit: "°" },
      ],
    },
    quiet_hip: {
      tex: String.raw`\Delta H = \max_{\varphi} H(\varphi) - \min_{\varphi} H(\varphi), \qquad H(\varphi) = -\min_{n} y_n(\varphi)`,
      symbols: [
        { tex: String.raw`\Delta H`, key: "strider_dH", unit: "cm" },
        { tex: "H", key: "strider_H", unit: "cm" },
        { tex: "y_n", key: "strider_yn", unit: "cm" },
        { tex: String.raw`\varphi`, key: "strider_phi", unit: "°" },
      ],
    },
  },
  linkage: {
    product: {
      tex: String.raw`\overline{OC}\cdot\overline{OP} = a^2 - b^2`,
      symbols: [
        { tex: String.raw`\overline{OC}`, key: "linkage_OC", unit: "cm" },
        { tex: String.raw`\overline{OP}`, key: "linkage_OP", unit: "cm" },
        { tex: "a", key: "linkage_a", unit: "cm" },
        { tex: "b", key: "linkage_b", unit: "cm" },
      ],
    },
    line: {
      tex: String.raw`d = \frac{a^2 - b^2}{2r}`,
      symbols: [
        { tex: "d", key: "linkage_d", unit: "cm" },
        { tex: "a", key: "linkage_a", unit: "cm" },
        { tex: "b", key: "linkage_b", unit: "cm" },
        { tex: "r", key: "linkage_r", unit: "cm" },
      ],
    },
    compass: {
      tex: String.raw`\rho = \frac{1}{2}\left(\frac{a^2 - b^2}{e - r} - \frac{a^2 - b^2}{e + r}\right)`,
      symbols: [
        { tex: String.raw`\rho`, key: "linkage_rho", unit: "cm" },
        { tex: "a", key: "linkage_a", unit: "cm" },
        { tex: "b", key: "linkage_b", unit: "cm" },
        { tex: "e", key: "linkage_e", unit: "cm" },
        { tex: "r", key: "linkage_r", unit: "cm" },
      ],
    },
    eight: {
      tex: String.raw`s^2 = R^2 - \left(\sqrt{R^2 + h^2} - h\right)^2`,
      symbols: [
        { tex: "s", key: "linkage_s", unit: "cm" },
        { tex: "R", key: "linkage_R", unit: "cm" },
        { tex: "h", key: "linkage_h", unit: "cm" },
      ],
    },
    fifth: {
      tex: String.raw`x \approx \frac{y^5}{4\,c\,R^3}`,
      symbols: [
        { tex: "x", key: "linkage_x", unit: "cm" },
        { tex: "y", key: "linkage_y", unit: "cm" },
        { tex: "c", key: "linkage_c", unit: "cm" },
        { tex: "R", key: "linkage_R", unit: "cm" },
      ],
    },
    stroke: {
      tex: String.raw`L = 2\sqrt{(a + b)^2 - d^2}`,
      symbols: [
        { tex: "L", key: "linkage_L", unit: "cm" },
        { tex: "a", key: "linkage_a", unit: "cm" },
        { tex: "b", key: "linkage_b", unit: "cm" },
        { tex: "d", key: "linkage_d", unit: "cm" },
      ],
    },
  },
  mains: {
    falls: {
      tex: String.raw`\left|\frac{\mathrm{d}f}{\mathrm{d}t}\right| = \frac{f_0\,\Delta P}{T_a\,P} = \frac{50 \cdot 3}{10 \cdot 150}`,
      symbols: [
        { tex: "f", key: "mains_f", unit: "Hz" },
        { tex: "t", key: "mains_t", unit: "s" },
        { tex: "f_0", key: "mains_f0", unit: "Hz" },
        { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
        { tex: "T_a", key: "mains_Ta", unit: "s" },
        { tex: "P", key: "mains_P", unit: "GW" },
      ],
    },
    table: {
      tex: String.raw`\lambda = \frac{R}{0.2\ \text{Hz}} + k\,P = 15 + 0.01 \cdot 150`,
      symbols: [
        { tex: String.raw`\lambda`, key: "mains_lambda", unit: "GW/Hz" },
        { tex: "R", key: "mains_R", unit: "GW" },
        { tex: "k", key: "mains_k", unit: "1/Hz" },
        { tex: "P", key: "mains_P", unit: "GW" },
      ],
    },
    stays: {
      tex: String.raw`\Delta f = \frac{\Delta P}{\lambda} = \frac{3}{16.5}`,
      symbols: [
        { tex: String.raw`\Delta f`, key: "mains_df", unit: "Hz" },
        { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
        { tex: String.raw`\lambda`, key: "mains_lambda", unit: "GW/Hz" },
      ],
    },
    lowest: {
      tex: String.raw`\Delta f(t) = c\,\big(1 - e^{-a t}\big) - b\,t, \quad a = \frac{k\,P\,f_0}{T_a\,P},\ b = \frac{R}{T_R\,k\,P},\ c = \frac{\Delta P}{k\,P} + \frac{b}{a}`,
      symbols: [
        { tex: String.raw`\Delta f`, key: "mains_df", unit: "Hz" },
        { tex: "t", key: "mains_t", unit: "s" },
        { tex: "a", key: "mains_a", unit: "1/s" },
        { tex: "b", key: "mains_b", unit: "Hz/s" },
        { tex: "c", key: "mains_c", unit: "Hz" },
        { tex: "k", key: "mains_k", unit: "1/Hz" },
        { tex: "P", key: "mains_P", unit: "GW" },
        { tex: "f_0", key: "mains_f0", unit: "Hz" },
        { tex: "T_a", key: "mains_Ta", unit: "s" },
        { tex: "R", key: "mains_R", unit: "GW" },
        { tex: "T_R", key: "mains_TR", unit: "s" },
        { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
      ],
    },
    used_up: {
      tex: String.raw`\Delta f = \frac{\Delta P - R}{k\,P} = \frac{4 - 3}{0.01 \cdot 300}`,
      symbols: [
        { tex: String.raw`\Delta f`, key: "mains_df", unit: "Hz" },
        { tex: String.raw`\Delta P`, key: "mains_dP", unit: "GW" },
        { tex: "R", key: "mains_R", unit: "GW" },
        { tex: "k", key: "mains_k", unit: "1/Hz" },
        { tex: "P", key: "mains_P", unit: "GW" },
      ],
    },
    clocks: {
      tex: String.raw`\tau = \frac{f_0 - \bar f}{f_0}\,t = \frac{50 - 49.996}{50} \cdot 50 \cdot 86\,400\ \text{s}`,
      symbols: [
        { tex: String.raw`\tau`, key: "mains_tau", unit: "s" },
        { tex: "f_0", key: "mains_f0", unit: "Hz" },
        { tex: String.raw`\bar f`, key: "mains_fbar", unit: "Hz" },
        { tex: "t", key: "mains_t", unit: "s" },
      ],
    },
  },
  staging: {
    three: {
      tex: String.raw`v = 3\,v_e \ln\frac{100}{100 - 80} = 3\,v_e \ln 5 = 4.83\,v_e`,
      symbols: [
        { tex: "v", key: "staging_v", unit: "km/s" },
        { tex: "v_e", key: "staging_ve", unit: "km/s" },
      ],
    },
    single: {
      tex: String.raw`v = v_e \ln\frac{100}{11.2} = 2.19\,v_e`,
      symbols: [
        { tex: "v", key: "staging_v", unit: "km/s" },
        { tex: "v_e", key: "staging_ve", unit: "km/s" },
      ],
    },
    saturn: {
      tex: String.raw`v = \sum_{k=1}^{3} v_k \ln\frac{m_k}{m_k - f_k} \approx 9.4 + 3.2`,
      symbols: [
        { tex: "v", key: "staging_v", unit: "km/s" },
        { tex: "v_k", key: "staging_vk", unit: "km/s" },
        { tex: "m_k", key: "staging_mk", unit: "t" },
        { tex: "f_k", key: "staging_fk", unit: "t" },
      ],
    },
    moon_burn: {
      tex: String.raw`v = v_3 \ln\frac{m_0}{m_1}, \qquad v_3 = 4.16\ \text{km/s}`,
      symbols: [
        { tex: "v", key: "staging_v", unit: "km/s" },
        { tex: "v_3", key: "staging_ve", unit: "km/s" },
        { tex: "m_0", key: "staging_m0", unit: "t" },
        { tex: "m_1", key: "staging_m1", unit: "t" },
      ],
    },
    most: {
      tex: String.raw`\pi = \left(\frac{e^{-v/(2 v_e)} - \varepsilon}{1 - \varepsilon}\right)^{2}`,
      symbols: [
        { tex: String.raw`\pi`, key: "staging_pi" },
        { tex: "v", key: "staging_v", unit: "km/s" },
        { tex: "v_e", key: "staging_ve", unit: "km/s" },
        { tex: String.raw`\varepsilon`, key: "staging_eps" },
      ],
    },
    split: {
      tex: String.raw`v = n\,v_e \ln\frac{1}{\varepsilon + (1 - \varepsilon)\,p}, \qquad n = 2`,
      symbols: [
        { tex: "v", key: "staging_v", unit: "km/s" },
        { tex: "n", key: "staging_n" },
        { tex: "v_e", key: "staging_ve", unit: "km/s" },
        { tex: String.raw`\varepsilon`, key: "staging_eps" },
        { tex: "p", key: "staging_p" },
      ],
    },
  },
  airbag: {
    foot: {
      tex: String.raw`a = \frac{v^2}{2\,s}`,
      symbols: [
        { tex: "a", key: "airbag_a", unit: "m/s²" },
        { tex: "v", key: "airbag_v", unit: "m/s" },
        { tex: "s", key: "airbag_s", unit: "m" },
      ],
    },
    stretch: {
      tex: String.raw`a_p = \frac{v^2}{2\,(s + p)}`,
      symbols: [
        { tex: "a_p", key: "airbag_ap", unit: "m/s²" },
        { tex: "v", key: "airbag_v", unit: "m/s" },
        { tex: "s", key: "airbag_s", unit: "m" },
        { tex: "p", key: "airbag_p", unit: "m" },
      ],
    },
    unbelted: {
      tex: String.raw`a_p = \frac{v^2}{2\,p}`,
      symbols: [
        { tex: "a_p", key: "airbag_ap", unit: "m/s²" },
        { tex: "v", key: "airbag_v", unit: "m/s" },
        { tex: "p", key: "airbag_p", unit: "m" },
      ],
    },
    fall: {
      tex: String.raw`h = \frac{v^2}{2\,g}`,
      symbols: [
        { tex: "h", key: "airbag_h", unit: "m" },
        { tex: "v", key: "airbag_v", unit: "m/s" },
        { tex: "g", key: "airbag_g", unit: "m/s²" },
      ],
    },
    slack: {
      tex: String.raw`w = s + d + p - 2\sqrt{d\,s}`,
      symbols: [
        { tex: "w", key: "airbag_w", unit: "m" },
        { tex: "s", key: "airbag_s", unit: "m" },
        { tex: "d", key: "airbag_d", unit: "m" },
        { tex: "p", key: "airbag_p", unit: "m" },
      ],
    },
    early: {
      tex: String.raw`a_p = \frac{u^2}{2\,p} + a, \qquad u = v\,\sqrt{\frac{d}{s}}`,
      symbols: [
        { tex: "a_p", key: "airbag_ap", unit: "m/s²" },
        { tex: "u", key: "airbag_u", unit: "m/s" },
        { tex: "p", key: "airbag_p", unit: "m" },
        { tex: "a", key: "airbag_a", unit: "m/s²" },
        { tex: "v", key: "airbag_v", unit: "m/s" },
        { tex: "d", key: "airbag_d", unit: "m" },
        { tex: "s", key: "airbag_s", unit: "m" },
      ],
    },
  },
  reverb: {
    gewandhaus: {
      tex: String.raw`T = 0.161\,\frac{V}{A} = 0.161 \cdot \frac{11\,408}{788}`,
      symbols: [
        { tex: "T", key: "reverb_T", unit: "s" },
        { tex: "V", key: "reverb_V", unit: "m³" },
        { tex: "A", key: "reverb_A", unit: "m²" },
      ],
    },
    boston: {
      tex: String.raw`T = 0.161\,\frac{V}{A} = 0.161 \cdot \frac{18\,282}{1264}`,
      symbols: [
        { tex: "T", key: "reverb_T", unit: "s" },
        { tex: "V", key: "reverb_V", unit: "m³" },
        { tex: "A", key: "reverb_A", unit: "m²" },
      ],
    },
    path: {
      tex: String.raw`\ell = \frac{4\,V}{S}`,
      symbols: [
        { tex: String.raw`\ell`, key: "reverb_l", unit: "m" },
        { tex: "V", key: "reverb_V", unit: "m³" },
        { tex: "S", key: "reverb_S", unit: "m²" },
      ],
    },
    cube: {
      tex: String.raw`T = 0.1611\,\frac{V}{S\,\alpha}`,
      symbols: [
        { tex: "T", key: "reverb_T", unit: "s" },
        { tex: "V", key: "reverb_V", unit: "m³" },
        { tex: "S", key: "reverb_S", unit: "m²" },
        { tex: String.raw`\alpha`, key: "reverb_a" },
      ],
    },
    felt: {
      tex: String.raw`T_E = \frac{-0.161\,V}{S\,\ln(1 - \alpha)}`,
      symbols: [
        { tex: "T_E", key: "reverb_TE", unit: "s" },
        { tex: "V", key: "reverb_V", unit: "m³" },
        { tex: "S", key: "reverb_S", unit: "m²" },
        { tex: String.raw`\alpha`, key: "reverb_a" },
      ],
    },
    twice: {
      tex: String.raw`T = 0.1611\,\frac{8\,V}{4\,S\,\alpha} = 2 \cdot 0.1611\,\frac{V}{S\,\alpha}`,
      symbols: [
        { tex: "T", key: "reverb_T", unit: "s" },
        { tex: "V", key: "reverb_V", unit: "m³" },
        { tex: "S", key: "reverb_S", unit: "m²" },
        { tex: String.raw`\alpha`, key: "reverb_a" },
      ],
    },
  },
  sewing: {
    passes: {
      tex: String.raw`n = \frac{D}{s + h} = \frac{114.3}{1.5875 + 0.5}`,
      symbols: [
        { tex: "n", key: "sewing_n" },
        { tex: "D", key: "sewing_D", unit: "mm" },
        { tex: "s", key: "sewing_s", unit: "mm" },
        { tex: "h", key: "sewing_h", unit: "mm" },
      ],
    },
    eye_speed: {
      tex: String.raw`v = 2\,D\,f = 2 \cdot 0.1143 \cdot \frac{5000}{60}`,
      symbols: [
        { tex: "v", key: "sewing_v", unit: "m/s" },
        { tex: "D", key: "sewing_D", unit: "m" },
        { tex: "f", key: "sewing_f", unit: "1/s" },
      ],
    },
    hook_turn: {
      tex: String.raw`t = \frac{1}{2\,f} = \frac{60}{2 \cdot 3400}\ \text{s}`,
      symbols: [
        { tex: "t", key: "sewing_t", unit: "s" },
        { tex: "f", key: "sewing_f", unit: "1/s" },
      ],
    },
    ratio: {
      tex: String.raw`R = 2\left(1 + \frac{h}{s}\right) = 2\left(1 + \frac{0.36}{1.43}\right)`,
      symbols: [
        { tex: "R", key: "sewing_R" },
        { tex: "h", key: "sewing_h", unit: "mm" },
        { tex: "s", key: "sewing_s", unit: "mm" },
      ],
    },
    twist: {
      tex: "W = N = 8",
      symbols: [
        { tex: "W", key: "sewing_W" },
        { tex: "N", key: "sewing_N" },
      ],
    },
    axle: {
      tex: "W = 0",
      symbols: [{ tex: "W", key: "sewing_W" }],
    },
  },
  stroop: {
    stroop: {
      tex: String.raw`Z = \frac{t_W - t_Q}{t_Q} = \frac{110.3\ \text{s} - 63.3\ \text{s}}{63.3\ \text{s}}`,
      symbols: [
        { tex: "Z", key: "stroop_Z", unit: "%" },
        { tex: "t_W", key: "stroop_tW", unit: "s" },
        { tex: "t_Q", key: "stroop_tQ", unit: "s" },
      ],
    },
    wrong: {
      tex: String.raw`F = \frac{1 - (p/q)^{M}}{1 - (p/q)^{2M}}, \qquad p = 0.55, \quad q = 0.45, \quad M = 10`,
      symbols: [
        { tex: "F", key: "stroop_F", unit: "%" },
        { tex: "p", key: "stroop_p" },
        { tex: "q", key: "stroop_q" },
        { tex: "M", key: "stroop_M" },
      ],
    },
    time: {
      tex: String.raw`\bar t = t_0 + \Delta t\,\frac{M\,(1 - 2F)}{v_F}, \qquad t_0 = 300\ \text{ms}, \quad \Delta t = 5\ \text{ms}, \quad M = 15, \quad v_F = 0.2`,
      symbols: [
        { tex: String.raw`\bar t`, key: "stroop_tbar", unit: "ms" },
        { tex: "t_0", key: "stroop_t0", unit: "ms" },
        { tex: String.raw`\Delta t`, key: "stroop_dt", unit: "ms" },
        { tex: "M", key: "stroop_M" },
        { tex: "F", key: "stroop_F" },
        { tex: "v_F", key: "stroop_vF" },
      ],
    },
    turn: {
      tex: String.raw`t^* = T\,\ln\frac{w_0\,(v_W + v_F)}{v_F} = 80\ \text{ms}\cdot\ln\frac{0.8 \cdot 0.5}{0.2}`,
      symbols: [
        { tex: "t^*", key: "stroop_turn", unit: "ms" },
        { tex: "T", key: "stroop_T", unit: "ms" },
        { tex: "w_0", key: "stroop_w0" },
        { tex: "v_W", key: "stroop_vW" },
        { tex: "v_F", key: "stroop_vF" },
      ],
    },
    delay: {
      tex: String.raw`D \approx \frac{2\,w_0\,v_W\,T}{v_F} = \frac{2 \cdot 0.8 \cdot 0.3 \cdot 80\ \text{ms}}{0.2}`,
      symbols: [
        { tex: "D", key: "stroop_D", unit: "ms" },
        { tex: "w_0", key: "stroop_w0" },
        { tex: "v_W", key: "stroop_vW" },
        { tex: "T", key: "stroop_T", unit: "ms" },
        { tex: "v_F", key: "stroop_vF" },
      ],
    },
  },
  choice: {
    young: {
      tex: String.raw`\begin{gathered} b = \frac{\sum_k (x_k - \bar x)(y_k - \bar y)}{\sum_k (x_k - \bar x)^2}, \\[0.4em] x_k = \log_2 n_k = 0,\,1,\,2,\,3,\,4 \end{gathered}`,
      symbols: [
        { tex: "b", key: "choice_b", unit: "ms/bit" },
        { tex: "x_k", key: "choice_x", unit: "bit" },
        { tex: "y_k", key: "choice_y", unit: "ms" },
        { tex: String.raw`\bar x, \bar y`, key: "choice_bar" },
        { tex: "n_k", key: "choice_n" },
      ],
    },
    short: {
      tex: String.raw`b = \frac{3\,(y_4 - y_1) + (y_3 - y_2)}{10}`,
      symbols: [
        { tex: "b", key: "choice_b", unit: "ms/bit" },
        { tex: String.raw`y_1 \ldots y_4`, key: "choice_four", unit: "ms" },
      ],
    },
    older: {
      tex: String.raw`a = \bar y - b\,\bar x, \qquad \bar x = 2\ \text{bit}`,
      symbols: [
        { tex: "a", key: "choice_a", unit: "ms" },
        { tex: String.raw`\bar x, \bar y`, key: "choice_bar" },
        { tex: "b", key: "choice_b", unit: "ms/bit" },
      ],
    },
    coin: {
      tex: String.raw`\begin{aligned} H = {} & -0.7\,\log_2 0.7 \\ & - 0.3\,\log_2 0.3 \end{aligned}`,
      symbols: [{ tex: "H", key: "choice_H", unit: "bit" }],
    },
    eight: {
      tex: String.raw`\begin{gathered} T = a + b\,\log_2 n \\[0.4em] = 300\ \text{ms} + 31\ \text{ms} \cdot 3 \end{gathered}`,
      symbols: [
        { tex: "T", key: "choice_T", unit: "ms" },
        { tex: "a", key: "choice_a", unit: "ms" },
        { tex: "b", key: "choice_b", unit: "ms/bit" },
        { tex: "n", key: "choice_n" },
      ],
    },
  },
  slingshot: {
    closest: {
      tex: String.raw`r_{\min} = a\,(e - 1)`,
      symbols: [
        { tex: String.raw`r_{\min}`, key: "slingshot_rmin", unit: "km" },
        { tex: "a", key: "slingshot_a", unit: "km" },
        { tex: "e", key: "slingshot_e" },
      ],
    },
    turn: {
      tex: String.raw`\delta = 2\arctan\frac{GM}{B\,v^2}`,
      symbols: [
        { tex: String.raw`\delta`, key: "slingshot_delta", unit: "°" },
        { tex: "GM", key: "slingshot_GM", unit: "km³/s²" },
        { tex: "B", key: "slingshot_B", unit: "km" },
        { tex: "v", key: "slingshot_v", unit: "km/s" },
      ],
    },
    before: {
      tex: String.raw`w = \sqrt{u^2 + v^2 + 2\,u\,v\cos\alpha}`,
      symbols: [
        { tex: "w", key: "slingshot_w", unit: "km/s" },
        { tex: "u", key: "slingshot_u", unit: "km/s" },
        { tex: "v", key: "slingshot_v", unit: "km/s" },
        { tex: String.raw`\alpha`, key: "slingshot_alpha", unit: "°" },
      ],
    },
    after: {
      tex: String.raw`w' = \sqrt{u^2 + v^2 + 2\,u\,v\cos(\alpha - \delta)}`,
      symbols: [
        { tex: "w'", key: "slingshot_wp", unit: "km/s" },
        { tex: "u", key: "slingshot_u", unit: "km/s" },
        { tex: "v", key: "slingshot_v", unit: "km/s" },
        { tex: String.raw`\alpha`, key: "slingshot_alpha", unit: "°" },
        { tex: String.raw`\delta`, key: "slingshot_delta", unit: "°" },
      ],
    },
    in_front: {
      tex: String.raw`w' = u - v\,, \qquad \alpha + \delta = 180^\circ`,
      symbols: [
        { tex: "w'", key: "slingshot_wp", unit: "km/s" },
        { tex: "u", key: "slingshot_u", unit: "km/s" },
        { tex: "v", key: "slingshot_v", unit: "km/s" },
        { tex: String.raw`\alpha`, key: "slingshot_alpha", unit: "°" },
        { tex: String.raw`\delta`, key: "slingshot_delta", unit: "°" },
      ],
    },
    loss: {
      tex: String.raw`\Delta u = k\,\Delta w_x`,
      symbols: [
        { tex: String.raw`\Delta u`, key: "slingshot_du", unit: "m/s" },
        { tex: "k", key: "slingshot_k" },
        { tex: String.raw`\Delta w_x`, key: "slingshot_dwx", unit: "km/s" },
      ],
    },
  },
  trebuchet: {
    fall: {
      tex: String.raw`\Delta U = (M L_2 - m_b L_{\mathrm{CM}})\,g\,(1 + \cos\theta_i)`,
      symbols: [
        { tex: String.raw`\Delta U`, key: "trebuchet_DU", unit: "J" },
        { tex: "M", key: "trebuchet_M", unit: "kg" },
        { tex: "L_2", key: "trebuchet_L2", unit: "m" },
        { tex: "m_b", key: "trebuchet_mb", unit: "kg" },
        { tex: String.raw`L_{\mathrm{CM}}`, key: "trebuchet_LCM", unit: "m" },
        { tex: "g", key: "trebuchet_g", unit: "m/s²" },
        { tex: String.raw`\theta_i`, key: "trebuchet_theta", unit: "°" },
      ],
    },
    start: {
      tex: String.raw`a = g\,\frac{L_2\sin^2\theta_i\,(M L_2 - m_b L_{\mathrm{CM}})}{M L_2^2\sin^2\theta_i + I_b + m L_1^2\cos^2\theta_i}`,
      symbols: [
        { tex: "a", key: "trebuchet_a", unit: "m/s²" },
        { tex: "g", key: "trebuchet_g", unit: "m/s²" },
        { tex: "M", key: "trebuchet_M", unit: "kg" },
        { tex: "L_2", key: "trebuchet_L2", unit: "m" },
        { tex: "m_b", key: "trebuchet_mb", unit: "kg" },
        { tex: String.raw`L_{\mathrm{CM}}`, key: "trebuchet_LCM", unit: "m" },
        { tex: String.raw`\theta_i`, key: "trebuchet_theta", unit: "°" },
        { tex: "I_b", key: "trebuchet_I", unit: "kg·m²" },
        { tex: "m", key: "trebuchet_m", unit: "kg" },
        { tex: "L_1", key: "trebuchet_L1", unit: "m" },
      ],
    },
    reach: {
      tex: String.raw`R = \frac{v^2}{2g}\left(\sin 2A + \sqrt{\sin^2 2A + \frac{8 g h}{v^2}\cos^2 A}\right) + x`,
      symbols: [
        { tex: "R", key: "trebuchet_R", unit: "m" },
        { tex: "v", key: "trebuchet_v", unit: "m/s" },
        { tex: "g", key: "trebuchet_g", unit: "m/s²" },
        { tex: "A", key: "trebuchet_A", unit: "°" },
        { tex: "h", key: "trebuchet_h", unit: "m" },
        { tex: "x", key: "trebuchet_x", unit: "m" },
      ],
    },
    share: {
      tex: String.raw`\varepsilon = \frac{T}{\Delta U} = \frac{\tfrac12 m v^2 + m g h}{\Delta U}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "trebuchet_eps" },
        { tex: "T", key: "trebuchet_T", unit: "J" },
        { tex: String.raw`\Delta U`, key: "trebuchet_DU", unit: "J" },
        { tex: "m", key: "trebuchet_m", unit: "kg" },
        { tex: "v", key: "trebuchet_v", unit: "m/s" },
        { tex: "g", key: "trebuchet_g", unit: "m/s²" },
        { tex: "h", key: "trebuchet_h", unit: "m" },
      ],
    },
    air: {
      tex: String.raw`R_{\mathrm{air}} = R\left(1 - \tfrac12 \cdot 0.003 \cdot \frac{R}{\sqrt[3]{m}}\right)`,
      symbols: [
        { tex: String.raw`R_{\mathrm{air}}`, key: "trebuchet_Rair", unit: "m" },
        { tex: "R", key: "trebuchet_R", unit: "m" },
        { tex: "m", key: "trebuchet_m", unit: "kg" },
      ],
    },
  },
  dominoes: {
    equal: {
      tex: String.raw`\frac{v}{\sqrt{g\,h}} = 1.67865, \qquad d = 0.179,\ s = 0.5`,
      symbols: [
        { tex: "v", key: "dominoes_v", unit: "m/s" },
        { tex: "g", key: "dominoes_g", unit: "m/s²" },
        { tex: "h", key: "dominoes_h", unit: "m" },
        { tex: "d", key: "dominoes_d" },
        { tex: "s", key: "dominoes_s" },
      ],
    },
    measured: {
      tex: String.raw`\frac{v}{\sqrt{g\,h}} = 1.37 \pm 0.07, \qquad d = \frac{7.9}{51.6},\ s = 0.62`,
      symbols: [
        { tex: "v", key: "dominoes_v", unit: "m/s" },
        { tex: "g", key: "dominoes_g", unit: "m/s²" },
        { tex: "h", key: "dominoes_h", unit: "m" },
        { tex: "d", key: "dominoes_d" },
        { tex: "s", key: "dominoes_s" },
      ],
    },
    whitehead: {
      tex: String.raw`\frac{E_{13}}{E_0} = \frac{51\ \text{J}}{0.024\cdot 10^{-6}\ \text{J}}, \qquad \frac{h_{13}}{h_1} = 64`,
      symbols: [
        { tex: "E_{13}", key: "dominoes_E13", unit: "J" },
        { tex: "E_0", key: "dominoes_E0", unit: "J" },
        { tex: "h_1", key: "dominoes_h1", unit: "m" },
        { tex: "h_{13}", key: "dominoes_h13", unit: "m" },
      ],
    },
    toronto: {
      tex: String.raw`h_{13} = h_1\,r^{12} = 0.32\ \text{in}\cdot 1.5^{12}, \qquad 1\ \text{in} = 0.0254\ \text{m}`,
      symbols: [
        { tex: "h_1", key: "dominoes_h1", unit: "m" },
        { tex: "h_{13}", key: "dominoes_h13", unit: "m" },
        { tex: "r", key: "dominoes_r" },
      ],
    },
    reach: {
      tex: String.raw`r_\text{max} = \frac{1}{s} = \frac{1}{0.7}`,
      symbols: [
        { tex: String.raw`r_\text{max}`, key: "dominoes_rmax" },
        { tex: "s", key: "dominoes_s" },
      ],
    },
    best: {
      tex: String.raw`r_\text{max} \approx 1.85, \qquad d = 0.14583,\ s = 0.535`,
      symbols: [
        { tex: String.raw`r_\text{max}`, key: "dominoes_rmax" },
        { tex: "d", key: "dominoes_d" },
        { tex: "s", key: "dominoes_s" },
      ],
    },
  },
  boomerang: {
    radius: {
      tex: String.raw`R = \frac{4J}{\rho\,C\,\pi a^4}\,, \qquad J = \tfrac{1}{3}\,m a^2`,
      symbols: [
        { tex: "R", key: "boomerang_R", unit: "m" },
        { tex: "J", key: "boomerang_J", unit: "kg·m²" },
        { tex: String.raw`\rho`, key: "boomerang_rho", unit: "kg/m³" },
        { tex: "C", key: "boomerang_C" },
        { tex: "a", key: "boomerang_a", unit: "m" },
        { tex: "m", key: "boomerang_m", unit: "kg" },
      ],
    },
    any_throw: {
      tex: String.raw`\frac{V}{\Omega} = R`,
      symbols: [
        { tex: "V", key: "boomerang_V", unit: "m/s" },
        { tex: String.raw`\Omega`, key: "boomerang_Omega", unit: "rad/s" },
        { tex: "R", key: "boomerang_R", unit: "m" },
      ],
    },
    lift: {
      tex: String.raw`F = \tfrac{1}{4}\,\rho\,\big(V^2 + a^2\omega^2\big)\,C\,\pi a^2`,
      symbols: [
        { tex: "F", key: "boomerang_F", unit: "N" },
        { tex: String.raw`\rho`, key: "boomerang_rho", unit: "kg/m³" },
        { tex: "V", key: "boomerang_V", unit: "m/s" },
        { tex: "a", key: "boomerang_a", unit: "m" },
        { tex: String.raw`\omega`, key: "boomerang_omega", unit: "rad/s" },
        { tex: "C", key: "boomerang_C" },
      ],
    },
    flick: {
      tex: String.raw`n = \frac{\sqrt{2}\,V}{2\pi a}`,
      symbols: [
        { tex: "n", key: "boomerang_n", unit: "1/s" },
        { tex: "V", key: "boomerang_V", unit: "m/s" },
        { tex: "a", key: "boomerang_a", unit: "m" },
      ],
    },
    strips: {
      tex: String.raw`\mathrm{d}F = \tfrac{1}{2}\,\rho\,C\,U^2\,\mathrm{d}A`,
      symbols: [
        { tex: String.raw`\mathrm{d}F`, key: "boomerang_dF", unit: "N" },
        { tex: String.raw`\rho`, key: "boomerang_rho", unit: "kg/m³" },
        { tex: "C", key: "boomerang_C" },
        { tex: "U", key: "boomerang_U", unit: "m/s" },
        { tex: String.raw`\mathrm{d}A`, key: "boomerang_dA", unit: "m²" },
      ],
    },
  },
  hulahoop: {
    level: {
      tex: String.raw`S = \frac{\omega^2}{g}\,(a - r + R\cos\beta)\tan\beta = 1`,
      symbols: [
        { tex: "S", key: "hulahoop_S" },
        { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
        { tex: "g", key: "hulahoop_g", unit: "m/s²" },
        { tex: "a", key: "hulahoop_a", unit: "m" },
        { tex: "r", key: "hulahoop_r", unit: "m" },
        { tex: "R", key: "hulahoop_R", unit: "m" },
        { tex: String.raw`\beta`, key: "hulahoop_beta", unit: "rad" },
      ],
    },
    push: {
      tex: String.raw`\frac{F}{G} = \frac{1}{\sin\beta} = \frac{1}{\sin 11.74^\circ}`,
      symbols: [
        { tex: "F", key: "hulahoop_F", unit: "N" },
        { tex: "G", key: "hulahoop_G", unit: "N" },
        { tex: String.raw`\beta`, key: "hulahoop_beta", unit: "rad" },
      ],
    },
    returns: {
      tex: String.raw`\frac{\mathrm{d}S}{\mathrm{d}z} = -\frac{\omega^2}{g\cos^3\beta}\left[(a - r + R\cos^3\beta)\,\kappa - \sin^2\beta\cos\beta\right]`,
      symbols: [
        { tex: "S", key: "hulahoop_S" },
        { tex: "z", key: "hulahoop_z", unit: "m" },
        { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
        { tex: "g", key: "hulahoop_g", unit: "m/s²" },
        { tex: String.raw`\beta`, key: "hulahoop_beta", unit: "rad" },
        { tex: "a", key: "hulahoop_a", unit: "m" },
        { tex: "r", key: "hulahoop_r", unit: "m" },
        { tex: "R", key: "hulahoop_R", unit: "m" },
        { tex: String.raw`\kappa`, key: "hulahoop_kappa", unit: "1/m" },
      ],
    },
    cone: {
      tex: String.raw`r = a + R\cos 14^\circ - \frac{g}{\omega^2\tan 14^\circ}`,
      symbols: [
        { tex: "r", key: "hulahoop_r", unit: "m" },
        { tex: "a", key: "hulahoop_a", unit: "m" },
        { tex: "R", key: "hulahoop_R", unit: "m" },
        { tex: "g", key: "hulahoop_g", unit: "m/s²" },
        { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
      ],
    },
    swing: {
      tex: String.raw`T = \frac{2\pi}{\omega}\sqrt{\frac{2D}{a}} = 0.5\ \text{s}\cdot\sqrt{\frac{2 \cdot 0.2771}{0.03}}`,
      symbols: [
        { tex: "T", key: "hulahoop_T", unit: "s" },
        { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
        { tex: "D", key: "hulahoop_D", unit: "m" },
        { tex: "a", key: "hulahoop_a", unit: "m" },
      ],
    },
    trails: {
      tex: String.raw`\sin\delta = -\frac{c\,r\,(a\cos\delta + D)}{a\,D}`,
      symbols: [
        { tex: String.raw`\delta`, key: "hulahoop_delta", unit: "rad" },
        { tex: "c", key: "hulahoop_c" },
        { tex: "r", key: "hulahoop_r", unit: "m" },
        { tex: "a", key: "hulahoop_a", unit: "m" },
        { tex: "D", key: "hulahoop_D", unit: "m" },
      ],
    },
  },
  temperament: {
    comma: {
      tex: String.raw`\Delta = 1200\,\log_2 \frac{(3/2)^{12}}{2^7} = 1200\,\log_2 \frac{531441}{524288}`,
      symbols: [{ tex: String.raw`\Delta`, key: "temperament_miss", unit: "ct" }],
    },
    wolf: {
      tex: String.raw`\delta_{12} = 1200\,\log_2 \frac{2^7}{(\sqrt[4]{5})^{11} \cdot 3/2}`,
      symbols: [{ tex: String.raw`\delta_{12}`, key: "temperament_wolf", unit: "ct" }],
    },
    sharp_third: {
      tex: String.raw`\delta_3 = 1200\,\log_2 \frac{32/25}{5/4}`,
      symbols: [{ tex: String.raw`\delta_3`, key: "temperament_third", unit: "ct" }],
    },
    werckmeister: {
      tex: String.raw`\delta_3 = 1200\,\log_2\!\left(\frac{81/64}{5/4}\left(\frac{2^{19}}{3^{12}}\right)^{3/4}\right)`,
      symbols: [{ tex: String.raw`\delta_3`, key: "temperament_third", unit: "ct" }],
    },
    fifth_beats: {
      tex: String.raw`b_5 = |2 f_5 - 3 f_1| = |2 \cdot 391.9954 - 3 \cdot 261.6256|`,
      symbols: [
        { tex: "b_5", key: "temperament_b5", unit: "1/s" },
        { tex: "f_5", key: "temperament_f5", unit: "Hz" },
        { tex: "f_1", key: "temperament_f1", unit: "Hz" },
      ],
    },
    third_beats: {
      tex: String.raw`b_3 = |4 f_3 - 5 f_1| = |4 \cdot 329.6276 - 5 \cdot 261.6256|`,
      symbols: [
        { tex: "b_3", key: "temperament_b3", unit: "1/s" },
        { tex: "f_3", key: "temperament_f3", unit: "Hz" },
        { tex: "f_1", key: "temperament_f1", unit: "Hz" },
      ],
    },
  },
  locate: {
    side: {
      tex: String.raw`\Delta t = \frac{a}{c}\left(\frac{\pi}{2} + 1\right)`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "locate_dt", unit: "s" },
        { tex: "a", key: "locate_a", unit: "m" },
        { tex: "c", key: "locate_c", unit: "m/s" },
      ],
    },
    deep: {
      tex: String.raw`\Delta t = \frac{3a}{c}\,\sin 90^\circ`,
      symbols: [
        { tex: String.raw`\Delta t`, key: "locate_dt", unit: "s" },
        { tex: "a", key: "locate_a", unit: "m" },
        { tex: "c", key: "locate_c", unit: "m/s" },
      ],
    },
    one_degree: {
      tex: String.raw`\delta = \frac{c\,\Delta t_{\min}}{2a}`,
      symbols: [
        { tex: String.raw`\delta`, key: "locate_delta", unit: "rad" },
        { tex: String.raw`\Delta t_{\min}`, key: "locate_dtmin", unit: "s" },
        { tex: "a", key: "locate_a", unit: "m" },
        { tex: "c", key: "locate_c", unit: "m/s" },
      ],
    },
    half_swing: {
      tex: String.raw`\psi = 360^\circ \cdot f\,\Delta t`,
      symbols: [
        { tex: String.raw`\psi`, key: "locate_psi", unit: "°" },
        { tex: "f", key: "locate_f", unit: "Hz" },
        { tex: String.raw`\Delta t`, key: "locate_dt", unit: "s" },
      ],
    },
    doubled: {
      tex: String.raw`\frac{p}{p_0} = 1 + 1 = 2`,
      symbols: [
        { tex: "p", key: "locate_p", unit: "Pa" },
        { tex: "p_0", key: "locate_p0", unit: "Pa" },
      ],
    },
    turned: {
      tex: String.raw`\begin{gathered} \Delta t_2 - \Delta t_1 = \\[0.4em] \frac{a}{c}\left(\theta_2 + \sin\theta_2 - \theta_1 - \sin\theta_1\right) \end{gathered}`,
      symbols: [
        { tex: String.raw`\Delta t_1,\ \Delta t_2`, key: "locate_dts", unit: "s" },
        { tex: "a", key: "locate_a", unit: "m" },
        { tex: "c", key: "locate_c", unit: "m/s" },
        { tex: String.raw`\theta_1,\ \theta_2`, key: "locate_thetas", unit: "rad" },
      ],
    },
  },
  moonbrake: {
    meeting: {
      tex: String.raw`\omega(a) = n(a) \ \Rightarrow\ T = \frac{2\pi}{n} = \frac{2\pi}{\omega}`,
      symbols: [
        { tex: String.raw`\omega`, key: "moonbrake_omega", unit: "rad/s" },
        { tex: "n", key: "moonbrake_n", unit: "rad/s" },
        { tex: "a", key: "moonbrake_a", unit: "m" },
        { tex: "T", key: "moonbrake_T", unit: "d" },
      ],
    },
    rocks: {
      tex: String.raw`D = \frac{Y\,\omega}{2\pi} - 1, \qquad \omega = \frac{L - L_M(a)}{C}`,
      symbols: [
        { tex: "D", key: "moonbrake_D" },
        { tex: "Y", key: "moonbrake_Y", unit: "s" },
        { tex: String.raw`\omega`, key: "moonbrake_omega", unit: "rad/s" },
        { tex: "L", key: "moonbrake_L", unit: "kg·m²/s" },
        { tex: "L_M", key: "moonbrake_LM", unit: "kg·m²/s" },
        { tex: "a", key: "moonbrake_a", unit: "m" },
        { tex: "C", key: "moonbrake_C", unit: "kg·m²" },
      ],
    },
    close: {
      tex: String.raw`T = \frac{2}{13}\,\frac{a_0}{\dot a_0}`,
      symbols: [
        { tex: "T", key: "moonbrake_close", unit: "Ga" },
        { tex: "a_0", key: "moonbrake_a0", unit: "m" },
        { tex: String.raw`\dot a_0`, key: "moonbrake_adot", unit: "m/a" },
      ],
    },
    to_moon: {
      tex: String.raw`W = \frac{L_M}{2}\,\frac{\dot a}{a}\,n`,
      symbols: [
        { tex: "W", key: "moonbrake_W", unit: "W" },
        { tex: "L_M", key: "moonbrake_LM", unit: "kg·m²/s" },
        { tex: String.raw`\dot a`, key: "moonbrake_adot", unit: "m/s" },
        { tex: "a", key: "moonbrake_a", unit: "m" },
        { tex: "n", key: "moonbrake_n", unit: "rad/s" },
      ],
    },
    longer: {
      tex: String.raw`\dot P = \frac{P}{C\,\omega}\,\frac{L_M}{2}\,\frac{\dot a}{a}`,
      symbols: [
        { tex: String.raw`\dot P`, key: "moonbrake_Pdot", unit: "s/s" },
        { tex: "P", key: "moonbrake_P", unit: "s" },
        { tex: "C", key: "moonbrake_C", unit: "kg·m²" },
        { tex: String.raw`\omega`, key: "moonbrake_omega", unit: "rad/s" },
        { tex: "L_M", key: "moonbrake_LM", unit: "kg·m²/s" },
        { tex: String.raw`\dot a`, key: "moonbrake_adot", unit: "m/s" },
        { tex: "a", key: "moonbrake_a", unit: "m" },
      ],
    },
    month: {
      tex: String.raw`T = 2\pi\sqrt{\frac{a^3}{G(M + m)}}`,
      symbols: [
        { tex: "T", key: "moonbrake_month", unit: "s" },
        { tex: "a", key: "moonbrake_a", unit: "m" },
        { tex: "G(M + m)", key: "moonbrake_GM", unit: "m³/s²" },
      ],
    },
  },
  lensing: {
    rim: {
      tex: String.raw`\alpha = \frac{4\,G M}{c^2 R} = 1.75''`,
      symbols: [
        { tex: String.raw`\alpha`, key: "lensing_alpha", unit: "rad" },
        { tex: "GM", key: "lensing_GM", unit: "m³/s²" },
        { tex: "c", key: "lensing_c", unit: "m/s" },
        { tex: "R", key: "lensing_R", unit: "m" },
      ],
    },
    half: {
      tex: String.raw`\alpha_\text{Newton} = \frac{2\,G M}{c^2 R} = \frac{1.75''}{2}`,
      symbols: [
        { tex: String.raw`\alpha_\text{Newton}`, key: "lensing_alphaN", unit: "rad" },
        { tex: "GM", key: "lensing_GM", unit: "m³/s²" },
        { tex: "c", key: "lensing_c", unit: "m/s" },
        { tex: "R", key: "lensing_R", unit: "m" },
      ],
    },
    nearest: {
      tex: String.raw`\delta = \alpha\,\frac{R}{b} = \frac{1.75''}{1.99} = 0.88''`,
      symbols: [
        { tex: String.raw`\delta`, key: "lensing_delta", unit: "″" },
        { tex: String.raw`\alpha`, key: "lensing_alpha", unit: "″" },
        { tex: "R", key: "lensing_R", unit: "m" },
        { tex: "b", key: "lensing_b", unit: "m" },
      ],
    },
    line: {
      tex: String.raw`A = \frac{\sum \delta_i / r_i}{\sum 1 / r_i^2}`,
      symbols: [
        { tex: "A", key: "lensing_A", unit: "″" },
        { tex: String.raw`\delta_i`, key: "lensing_di", unit: "″" },
        { tex: "r_i", key: "lensing_ri", unit: "R☉" },
      ],
    },
    focus: {
      tex: String.raw`F = \frac{c^2 R^2}{4\,G M} = 547.8\ \text{au}`,
      symbols: [
        { tex: "F", key: "lensing_F", unit: "m" },
        { tex: "GM", key: "lensing_GM", unit: "m³/s²" },
        { tex: "c", key: "lensing_c", unit: "m/s" },
        { tex: "R", key: "lensing_R", unit: "m" },
      ],
    },
    ring: {
      tex: String.raw`\theta_E = \left(\frac{M}{10^{11.09}}\right)^{1/2} D^{-1/2} = 1.295''`,
      symbols: [
        { tex: String.raw`\theta_E`, key: "lensing_thetaE", unit: "″" },
        { tex: "M", key: "lensing_M", unit: "M☉" },
        { tex: "D", key: "lensing_D", unit: "Gpc" },
      ],
    },
  },
  waterfall: {
    twenty: {
      tex: String.raw`\begin{gathered} D = \tau \ln \frac{1 - e^{-T/\tau}}{s}, \\[0.4em] T = 20\ \mathrm{s} \end{gathered}`,
      symbols: WATERFALL_LASTS,
    },
    two_minutes: {
      tex: String.raw`\begin{gathered} D = \tau \ln \frac{1 - e^{-T/\tau}}{s}, \\[0.4em] T = 120\ \mathrm{s} \end{gathered}`,
      symbols: WATERFALL_LASTS,
    },
    thirty: {
      tex: String.raw`\begin{gathered} D = \tau \ln \frac{1 - e^{-T/\tau}}{s}, \\[0.4em] T = 30\ \mathrm{s} \end{gathered}`,
      symbols: WATERFALL_LASTS,
    },
    undone: {
      tex: String.raw`\begin{gathered} B_0 = \left(1 - e^{-T/\tau}\right) e^{-U/\tau} \\ {} - \left(1 - e^{-U/\tau}\right) \\ |B_0| = 0.11 < s \;\Rightarrow\; D = 0 \end{gathered}`,
      symbols: [{ tex: "B_0", key: "waterfall_B0" }, { tex: "U", key: "waterfall_U", unit: "s" }, ...WATERFALL_LASTS],
    },
    constant: {
      tex: String.raw`\begin{gathered} a = 1 - e^{-T/\tau} \\[0.4em] = 1 - \frac{1}{e} = 63.2\,\%, \\[0.4em] T = \tau \end{gathered}`,
      symbols: [
        { tex: "a", key: "waterfall_a" },
        { tex: "T", key: "waterfall_T", unit: "s" },
        { tex: String.raw`\tau`, key: "waterfall_tau", unit: "s" },
      ],
    },
    shortest: {
      tex: String.raw`T_{\min} = -\tau \ln (1 - s) = 4.3\ \mathrm{s}`,
      symbols: [
        { tex: String.raw`T_{\min}`, key: "waterfall_Tmin", unit: "s" },
        { tex: String.raw`\tau`, key: "waterfall_tau", unit: "s" },
        { tex: "s", key: "waterfall_s" },
      ],
    },
  },
  hologram: {
    stripes: {
      tex: String.raw`d = \frac{\lambda}{\sin\theta_R}`,
      symbols: [
        { tex: "d", key: "hologram_d", unit: "µm" },
        { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "µm" },
        { tex: String.raw`\theta_R`, key: "hologram_thetaR", unit: "°" },
      ],
    },
    rings: {
      tex: String.raw`N = 2 \cdot \frac{r^2}{2\lambda z}`,
      symbols: [
        { tex: "N", key: "hologram_N" },
        { tex: "r", key: "hologram_r", unit: "mm" },
        { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "mm" },
        { tex: "z", key: "hologram_z", unit: "mm" },
      ],
    },
    twin: {
      tex: String.raw`\sin\theta_Z = 2\sin\theta_R - \sin\theta_O`,
      symbols: [
        { tex: String.raw`\theta_Z`, key: "hologram_thetaZ", unit: "°" },
        { tex: String.raw`\theta_R`, key: "hologram_thetaR", unit: "°" },
        { tex: String.raw`\theta_O`, key: "hologram_thetaO", unit: "°" },
      ],
    },
    look_round: {
      tex: String.raw`x = b\,\frac{z_K + D}{z_K - z}`,
      symbols: [
        { tex: "x", key: "hologram_x", unit: "mm" },
        { tex: "b", key: "hologram_b", unit: "mm" },
        { tex: "z_K", key: "hologram_zK", unit: "mm" },
        { tex: "z", key: "hologram_z", unit: "mm" },
        { tex: "D", key: "hologram_D", unit: "mm" },
      ],
    },
    piece: {
      tex: String.raw`\delta = \frac{\lambda z}{L}`,
      symbols: [
        { tex: String.raw`\delta`, key: "hologram_delta", unit: "mm" },
        { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "mm" },
        { tex: "z", key: "hologram_z", unit: "mm" },
        { tex: "L", key: "hologram_L", unit: "mm" },
      ],
    },
    green: {
      tex: String.raw`\sin\theta = \sin\theta_R\left(1 - \frac{\lambda'}{\lambda}\right)`,
      symbols: [
        { tex: String.raw`\theta`, key: "hologram_theta", unit: "°" },
        { tex: String.raw`\theta_R`, key: "hologram_thetaR", unit: "°" },
        { tex: String.raw`\lambda'`, key: "hologram_lambda2", unit: "nm" },
        { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "nm" },
      ],
    },
  },
  masking: {
    quiet: {
      tex: String.raw`T_q = 3.64 \cdot 0.1^{-0.8} - 6.5\,e^{-0.6\,(0.1 - 3.3)^2} + 10^{-3} \cdot 0.1^4 = 22.95\ \text{dB}`,
      symbols: [{ tex: "T_q", key: "masking_Tq", unit: "dB" }],
    },
    same: {
      tex: String.raw`T = P - 0.275\,z - 6.025\ \text{dB}`,
      symbols: [
        { tex: "T", key: "masking_T", unit: "dB" },
        { tex: "P", key: "masking_P", unit: "dB" },
        { tex: "z", key: "masking_z", unit: "Bark" },
      ],
    },
    above: {
      tex: String.raw`T = P - 0.275\,z - 6.025 + (0.15\,P - 17)\,\Delta z - 0.15\,P`,
      symbols: [
        { tex: "T", key: "masking_T", unit: "dB" },
        { tex: "P", key: "masking_P", unit: "dB" },
        { tex: "z", key: "masking_z", unit: "Bark" },
        { tex: String.raw`\Delta z`, key: "masking_dz", unit: "Bark" },
      ],
    },
    below: {
      tex: String.raw`T = P - 0.275\,z - 6.025 + 17\,\Delta z - 0.4\,P + 11`,
      symbols: [
        { tex: "T", key: "masking_T", unit: "dB" },
        { tex: "P", key: "masking_P", unit: "dB" },
        { tex: "z", key: "masking_z", unit: "Bark" },
        { tex: String.raw`\Delta z`, key: "masking_dz", unit: "Bark" },
      ],
    },
    cd: {
      tex: String.raw`R = 16 \cdot 44\,100\ \tfrac{1}{\text{s}} \cdot 2`,
      symbols: [{ tex: "R", key: "masking_R", unit: "kbit/s" }],
    },
    one_tone: {
      tex: String.raw`R = 2B \left\lceil \frac{P - T_{\min}}{6.02\ \text{dB}} \right\rceil`,
      symbols: [
        { tex: "R", key: "masking_R", unit: "kbit/s" },
        { tex: "B", key: "masking_B", unit: "Hz" },
        { tex: "P", key: "masking_P", unit: "dB" },
        { tex: String.raw`T_{\min}`, key: "masking_Tmin", unit: "dB" },
      ],
    },
  },
  transistor: {
    open: {
      tex: String.raw`K\left((V_{GS} - V_T)\,V_{DS} - \tfrac{1}{2}V_{DS}^2\right) = \frac{U - V_{DS}}{R}`,
      symbols: [
        { tex: "V_{DS}", key: "transistor_VDS", unit: "V" },
        { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
        { tex: "V_T", key: "transistor_VT", unit: "V" },
        { tex: "K", key: "transistor_K", unit: "A/V²" },
        { tex: "U", key: "transistor_U", unit: "V" },
        { tex: "R", key: "transistor_R", unit: "Ω" },
      ],
    },
    pinched: {
      tex: String.raw`I = \tfrac{1}{2}K\,(V_{GS} - V_T)^2`,
      symbols: [
        { tex: "I", key: "transistor_I", unit: "A" },
        { tex: "K", key: "transistor_K", unit: "A/V²" },
        { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
        { tex: "V_T", key: "transistor_VT", unit: "V" },
      ],
    },
    lamp: {
      tex: String.raw`I = K\int_0^{V_{DS}} (V_{GS} - V_T - V)\,\mathrm{d}V = \frac{U - V_{DS}}{R}`,
      symbols: [
        { tex: "I", key: "transistor_I", unit: "A" },
        { tex: "K", key: "transistor_K", unit: "A/V²" },
        { tex: "V_{DS}", key: "transistor_VDS", unit: "V" },
        { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
        { tex: "V_T", key: "transistor_VT", unit: "V" },
        { tex: "V", key: "transistor_V", unit: "V" },
        { tex: "U", key: "transistor_U", unit: "V" },
        { tex: "R", key: "transistor_R", unit: "Ω" },
      ],
    },
    pair: {
      tex: String.raw`\begin{gathered} \tfrac{1}{2}K\,a^2 = K\left(b\,v - \tfrac{1}{2}v^2\right), \qquad V_\mathrm{out} = U - v \\ a = V_\mathrm{in} - V_T, \qquad b = U - V_\mathrm{in} - V_T \end{gathered}`,
      symbols: [
        { tex: "K", key: "transistor_K", unit: "A/V²" },
        { tex: "a", key: "transistor_a", unit: "V" },
        { tex: "b", key: "transistor_b", unit: "V" },
        { tex: "v", key: "transistor_v", unit: "V" },
        { tex: String.raw`V_\mathrm{out}`, key: "transistor_Vout", unit: "V" },
        { tex: String.raw`V_\mathrm{in}`, key: "transistor_Vin", unit: "V" },
        { tex: "V_T", key: "transistor_VT", unit: "V" },
        { tex: "U", key: "transistor_U", unit: "V" },
      ],
    },
    seep: {
      tex: String.raw`\frac{I}{I_T} = 10^{-(V_T - V_{GS})/S}, \qquad S = \ln 10 \cdot \frac{k T}{q}`,
      symbols: [
        { tex: "I", key: "transistor_I", unit: "A" },
        { tex: "I_T", key: "transistor_IT", unit: "A" },
        { tex: "V_T", key: "transistor_VT", unit: "V" },
        { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
        { tex: "S", key: "transistor_S", unit: "V" },
        { tex: "k", key: "transistor_kB", unit: "J/K" },
        { tex: "T", key: "transistor_T", unit: "K" },
        { tex: "q", key: "transistor_q", unit: "C" },
      ],
    },
    energy: {
      tex: String.raw`E = C\,U^2`,
      symbols: [
        { tex: "E", key: "transistor_E", unit: "J" },
        { tex: "C", key: "transistor_C", unit: "F" },
        { tex: "U", key: "transistor_U", unit: "V" },
      ],
    },
  },
  rotor: {
    field: {
      tex: String.raw`|\vec B| = \tfrac{3}{2}\,\hat B`,
      symbols: [
        { tex: String.raw`\vec B`, key: "rotor_B", unit: "T" },
        { tex: String.raw`\hat B`, key: "rotor_Bhat", unit: "T" },
      ],
    },
    rated: {
      tex: String.raw`\begin{gathered} s = s_k\Big(\tfrac{M_k}{M_N} - \sqrt{\big(\tfrac{M_k}{M_N}\big)^2 - 1}\,\Big) \\[0.4em] = 0.124\,\big(2 - \sqrt{3}\big) \end{gathered}`,
      symbols: [
        { tex: "s", key: "rotor_s" },
        { tex: "s_k", key: "rotor_sk" },
        { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
        { tex: "M_N", key: "rotor_MN", unit: "Nm" },
      ],
    },
    start: {
      tex: String.raw`\begin{gathered} M_A = \frac{2\,M_k}{\frac{1}{s_k} + s_k} \\[0.4em] = \frac{2 \cdot 131.8}{8.065 + 0.124} \end{gathered}`,
      symbols: [
        { tex: "M_A", key: "rotor_MA", unit: "Nm" },
        { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
        { tex: "s_k", key: "rotor_sk" },
      ],
    },
    curve: {
      tex: String.raw`M = \frac{2\,M_k}{\frac{s}{s_k} + \frac{s_k}{s}} = \frac{2 \cdot 182.6}{2 + 0.5}`,
      symbols: [
        { tex: "M", key: "rotor_M", unit: "Nm" },
        { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
        { tex: "s", key: "rotor_s" },
        { tex: "s_k", key: "rotor_sk" },
      ],
    },
    one: {
      tex: String.raw`M = \frac{M_k}{9}\left(1 - \frac{2}{\frac{2 - s_k}{s_k} + \frac{s_k}{2 - s_k}}\right)`,
      symbols: [
        { tex: "M", key: "rotor_M", unit: "Nm" },
        { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
        { tex: "s_k", key: "rotor_sk" },
      ],
    },
    run_up: {
      tex: String.raw`t = \frac{J\,\omega_0}{2\,M_k}\left(\frac{1 - s_1^2}{2\,s_k} + s_k \ln\frac{1}{s_1}\right)`,
      symbols: [
        { tex: "t", key: "rotor_t", unit: "s" },
        { tex: "J", key: "rotor_J", unit: "kg·m²" },
        { tex: String.raw`\omega_0`, key: "rotor_omega0", unit: "rad/s" },
        { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
        { tex: "s_k", key: "rotor_sk" },
        { tex: "s_1", key: "rotor_s1" },
      ],
    },
  },
  phi: {
    together: {
      tex: String.raw`S(s) = \tfrac{2}{3}\,S(s^*), \qquad s < s^*`,
      symbols: PHI_LIMIT,
    },
    after: {
      tex: String.raw`S(s) = \tfrac{2}{3}\,S(s^*), \qquad s > s^*`,
      symbols: PHI_LIMIT,
    },
    movement: {
      tex: String.raw`S'(s^*) = 0`,
      symbols: PHI_LIMIT,
    },
    nothing: {
      tex: String.raw`\begin{gathered} \int \left(z_1 y_2 - z_2 y_1\right) \mathrm{d}t = 0, \\[0.4em] y_1 = y_2 \end{gathered}`,
      symbols: PHI_STEPS,
    },
    stepped: {
      tex: String.raw`\begin{gathered} \frac{S(180\ \mathrm{ms})}{S(s^*)}, \\[0.4em] S = \int \left(z_1 y_2 - z_2 y_1\right) \mathrm{d}t \end{gathered}`,
      symbols: [...PHI_LIMIT, ...PHI_STEPS],
    },
    long_flash: {
      tex: String.raw`\begin{gathered} s^* - d = -28\ \mathrm{ms}, \\[0.4em] d = 150\ \mathrm{ms} \end{gathered}`,
      symbols: [
        { tex: "s^*", key: "phi_best", unit: "ms" },
        { tex: "d", key: "phi_d", unit: "ms" },
      ],
    },
  },
  worldmap: {
    scale: {
      tex: String.raw`k = \frac{1}{\cos\varphi}`,
      symbols: [
        { tex: "k", key: "worldmap_k" },
        { tex: String.raw`\varphi`, key: "worldmap_phi", unit: "°" },
      ],
    },
    area: {
      tex: String.raw`s = \frac{1}{\cos^2\varphi}`,
      symbols: [
        { tex: "s", key: "worldmap_s" },
        { tex: String.raw`\varphi`, key: "worldmap_phi", unit: "°" },
      ],
    },
    africa: {
      tex: String.raw`n = \frac{A_{\text{A}}}{A_{\text{G}}}`,
      symbols: [
        { tex: "n", key: "worldmap_n" },
        { tex: String.raw`A_{\text{A}}`, key: "worldmap_AA", unit: "km²" },
        { tex: String.raw`A_{\text{G}}`, key: "worldmap_AG", unit: "km²" },
      ],
    },
    stretch: {
      tex: String.raw`v = \frac{a}{b}`,
      symbols: [
        { tex: "v", key: "worldmap_v" },
        { tex: "a", key: "worldmap_a" },
        { tex: "b", key: "worldmap_b" },
      ],
    },
    great: {
      tex: String.raw`\cos c = \sin\varphi_1\sin\varphi_2 + \cos\varphi_1\cos\varphi_2\cos\Delta\lambda, \quad d = R\,c`,
      symbols: [
        { tex: "d", key: "worldmap_d", unit: "km" },
        { tex: "c", key: "worldmap_c", unit: "rad" },
        { tex: String.raw`\varphi_1,\ \varphi_2`, key: "worldmap_phi12", unit: "°" },
        { tex: String.raw`\Delta\lambda`, key: "worldmap_dlam", unit: "°" },
        { tex: "R", key: "worldmap_R", unit: "km" },
      ],
    },
    rhumb: {
      tex: String.raw`\ell = \frac{R\,\lvert\Delta\varphi\rvert}{\lvert\cos\beta\rvert}`,
      symbols: [
        { tex: String.raw`\ell`, key: "worldmap_l", unit: "km" },
        { tex: String.raw`\Delta\varphi`, key: "worldmap_dphi", unit: "rad" },
        { tex: String.raw`\beta`, key: "worldmap_beta", unit: "°" },
        { tex: "R", key: "worldmap_R", unit: "km" },
      ],
    },
  },
  zip: {
    blah: {
      tex: String.raw`x_{i+j} = x_{i+j-D},\ 0 \le j < L, \qquad D = 5`,
      symbols: [
        { tex: "x_i", key: "zip_x" },
        { tex: "D", key: "zip_D" },
        { tex: "L", key: "zip_L" },
      ],
    },
    file: {
      tex: String.raw`B = 3 + 7 \cdot 8 + (7 + 1) + (5 + 1) + 7`,
      symbols: [{ tex: "B", key: "zip_B", unit: "bit" }],
    },
    run: {
      tex: String.raw`B = 3 + 8 + (8 + 5) + (7 + 3 + 5) + 7`,
      symbols: [{ tex: "B", key: "zip_B", unit: "bit" }],
    },
    longer: {
      tex: String.raw`B = 3 + 3 \cdot 8 + 7`,
      symbols: [{ tex: "B", key: "zip_B", unit: "bit" }],
    },
    rarity: {
      tex: String.raw`x = \log_{10} \frac{256^{\,n}}{\sum_{j=0}^{n-k} 256^{\,j}}, \qquad n = 25, \quad k = 15`,
      symbols: [
        { tex: "x", key: "zip_p" },
        { tex: "n", key: "zip_n" },
        { tex: "k", key: "zip_k" },
        { tex: "j", key: "zip_j" },
      ],
    },
  },
  maze: {
    count: {
      tex: String.raw`N = \det L'`,
      symbols: [
        { tex: "N", key: "maze_N" },
        { tex: "L'", key: "maze_L" },
      ],
    },
    round: {
      tex: String.raw`s = 2\,(C - 1)`,
      symbols: [
        { tex: "s", key: "maze_s" },
        { tex: "C", key: "maze_C" },
      ],
    },
    turns: { tex: String.raw`z = -\frac{360^\circ}{90^\circ}`, symbols: [{ tex: "z", key: "maze_z" }] },
    drunk: {
      tex: String.raw`\bar n_{1\to 2} + \bar n_{2\to 1} = 2\,P\,d`,
      symbols: [
        { tex: String.raw`\bar n_{1\to 2}`, key: "maze_n12" },
        { tex: String.raw`\bar n_{2\to 1}`, key: "maze_n21" },
        { tex: "P", key: "maze_P" },
        { tex: "d", key: "maze_d" },
      ],
    },
    dead_ends: {
      tex: String.raw`p = \frac{8}{\pi^2}\left(1 - \frac{2}{\pi}\right)`,
      symbols: [{ tex: "p", key: "maze_p" }],
    },
    filling: {
      tex: "d = R - 1",
      symbols: [
        { tex: "d", key: "maze_d" },
        { tex: "R", key: "maze_rest" },
      ],
    },
  },
  boom: {
    angle: {
      tex: String.raw`\mu = \arcsin\frac{1}{M} = \arcsin\frac{1}{2.92}`,
      symbols: [
        { tex: String.raw`\mu`, key: "boom_mu", unit: "°" },
        { tex: "M", key: "boom_M" },
      ],
    },
    cutoff: {
      tex: String.raw`M_c = \frac{c(0)}{c(H)} = \sqrt{\frac{288.15}{216.65}}`,
      symbols: [
        { tex: "M_c", key: "boom_Mc" },
        { tex: "c(0)", key: "boom_c0", unit: "m/s" },
        { tex: "c(H)", key: "boom_cH", unit: "m/s" },
      ],
    },
    carpet: {
      tex: String.raw`W = 2q \int_0^H \frac{\mathrm{d}z}{\sqrt{\dfrac{1}{c(z)^2} - \dfrac{1}{c(0)^2}}}`,
      symbols: [
        { tex: "W", key: "boom_W", unit: "m" },
        { tex: "q", key: "boom_q", unit: "s/m" },
        { tex: "c(z)", key: "boom_c", unit: "m/s" },
        { tex: "c(0)", key: "boom_c0", unit: "m/s" },
        { tex: "z", key: "boom_z", unit: "m" },
        { tex: "H", key: "boom_H", unit: "m" },
      ],
    },
    rule: {
      tex: String.raw`W = \frac{1.609\ \text{km}}{304.8\ \text{m}}\,H`,
      symbols: [
        { tex: "W", key: "boom_W", unit: "km" },
        { tex: "H", key: "boom_H", unit: "m" },
      ],
    },
    even: {
      tex: String.raw`t = \frac{H \sqrt{M^2 - 1}}{M\,c}`,
      symbols: [
        { tex: "t", key: "boom_t", unit: "s" },
        { tex: "H", key: "boom_H", unit: "m" },
        { tex: "M", key: "boom_M" },
        { tex: "c", key: "boom_c", unit: "m/s" },
      ],
    },
    standard: {
      tex: String.raw`t = \int_0^H \sqrt{\frac{1}{c(z)^2} - \frac{1}{v^2}}\;\mathrm{d}z`,
      symbols: [
        { tex: "t", key: "boom_t", unit: "s" },
        { tex: "H", key: "boom_H", unit: "m" },
        { tex: "c(z)", key: "boom_c", unit: "m/s" },
        { tex: "v", key: "boom_v", unit: "m/s" },
        { tex: "z", key: "boom_z", unit: "m" },
      ],
    },
  },
  golfball: {
    men: {
      tex: String.raw`C_D = 0.24 + 0.18\,S + 0.06\,\sin\!\left(\pi\,\frac{\mathrm{Re} - 90\,000}{200\,000}\right), \qquad C_L = 0.54\,S^{0.4}`,
      symbols: [
        { tex: "C_D", key: "golfball_CD" },
        { tex: "C_L", key: "golfball_CL" },
        { tex: "S", key: "golfball_S" },
        { tex: String.raw`\mathrm{Re}`, key: "golfball_Re" },
      ],
    },
    women: {
      tex: String.raw`C_D = 0.24 + 0.18\,S + 0.06\,\sin\!\left(\pi\,\frac{\mathrm{Re} - 90\,000}{200\,000}\right), \qquad C_L = 0.54\,S^{0.4}`,
      symbols: [
        { tex: "C_D", key: "golfball_CD" },
        { tex: "C_L", key: "golfball_CL" },
        { tex: "S", key: "golfball_S" },
        { tex: String.raw`\mathrm{Re}`, key: "golfball_Re" },
      ],
    },
    half: {
      tex: String.raw`\frac{x_{\mathrm{s}}}{x_{\mathrm{d}}} \approx \tfrac{1}{2}`,
      symbols: [
        { tex: String.raw`x_{\mathrm{s}}`, key: "golfball_xs", unit: "m" },
        { tex: String.raw`x_{\mathrm{d}}`, key: "golfball_xd", unit: "m" },
      ],
    },
    tunnel: {
      tex: String.raw`D = \tfrac{1}{2}\,\rho\,C_D\,A\,v^2`,
      symbols: [
        { tex: "D", key: "golfball_D", unit: "N" },
        { tex: String.raw`\rho`, key: "golfball_rho", unit: "kg/m³" },
        { tex: "C_D", key: "golfball_CD" },
        { tex: "A", key: "golfball_A", unit: "m²" },
        { tex: "v", key: "golfball_v", unit: "m/s" },
      ],
    },
    decay: {
      tex: String.raw`\tau = \frac{r}{0.000\,02\,v}`,
      symbols: [
        { tex: String.raw`\tau`, key: "golfball_tau", unit: "s" },
        { tex: "r", key: "golfball_r", unit: "m" },
        { tex: "v", key: "golfball_v", unit: "m/s" },
      ],
    },
    steps: {
      tex: String.raw`\dot v = -\frac{D}{m} - g\sin\gamma\,, \qquad v\,\dot\gamma = \frac{L}{m} - g\cos\gamma`,
      symbols: [
        { tex: "v", key: "golfball_v", unit: "m/s" },
        { tex: String.raw`\gamma`, key: "golfball_gamma", unit: "rad" },
        { tex: "D", key: "golfball_D", unit: "N" },
        { tex: "L", key: "golfball_L", unit: "N" },
        { tex: "m", key: "golfball_m", unit: "kg" },
        { tex: "g", key: "golfball_g", unit: "m/s²" },
      ],
    },
  },
  weber: {
    equation: {
      tex: String.raw`p = 1 - \tfrac{1}{2}\operatorname{erfc}\frac{\Delta I}{\sqrt{2}\,w\sqrt{(I + \Delta I)^2 + I^2}}`,
      symbols: [
        { tex: "p", key: "weber_p", unit: "%" },
        { tex: String.raw`\Delta I`, key: "weber_dI", unit: "g" },
        { tex: "w", key: "weber_w" },
        { tex: "I", key: "weber_I", unit: "g" },
      ],
    },
    lines: {
      tex: String.raw`p(12 : 11) = 80.1\ \%`,
      symbols: [{ tex: "p", key: "weber_p", unit: "%" }],
    },
    light: {
      tex: String.raw`p(12.9\ \text{g} : 10\ \text{g}) = 85\ \%`,
      symbols: [{ tex: "p", key: "weber_p", unit: "%" }],
    },
    doubled: {
      tex: String.raw`\Delta I = k\,I = \frac{5\ \text{g}}{100\ \text{g}} \cdot 200\ \text{g}`,
      symbols: [
        { tex: String.raw`\Delta I`, key: "weber_dI", unit: "g" },
        { tex: "k", key: "weber_k" },
        { tex: "I", key: "weber_I", unit: "g" },
      ],
    },
    steps: {
      tex: String.raw`n = \frac{\ln 10}{\ln(1 + k)}, \qquad k \approx 0.6745\,\sqrt{2}\,w`,
      symbols: [
        { tex: "n", key: "weber_n" },
        { tex: "k", key: "weber_k" },
        { tex: "w", key: "weber_w" },
      ],
    },
    stairs: {
      tex: String.raw`p^2 = \tfrac{1}{2}, \qquad p = \sqrt{\tfrac{1}{2}}`,
      symbols: [{ tex: "p", key: "weber_p", unit: "%" }],
    },
  },
  samegrey: {
    middle: {
      tex: String.raw`L^* = 116 \cdot \frac{33}{58} - 16`,
      symbols: [{ tex: "L^*", key: "samegrey_L" }],
    },
    gilchrist: {
      tex: String.raw`D = 10\,\Delta V = 10 \cdot 0.64`,
      symbols: [
        { tex: "D", key: "samegrey_D" },
        { tex: String.raw`\Delta V`, key: "samegrey_V" },
      ],
    },
    grounds: {
      tex: String.raw`D = \frac{w\,(1 - P)\,\Delta U}{1 - w\,P}, \qquad P = 0.6827^2`,
      symbols: [
        { tex: "D", key: "samegrey_D" },
        { tex: "w", key: "samegrey_w" },
        { tex: "P", key: "samegrey_P" },
        { tex: String.raw`\Delta U`, key: "samegrey_dU" },
      ],
    },
    stripes: {
      tex: String.raw`D = \frac{w\,(2A - 1 - P)\,\Delta U}{1 - w\,P}, \qquad P = 0.6827 \cdot 0.9545, \quad A = 0.6827 + 0.0027`,
      symbols: [
        { tex: "D", key: "samegrey_D" },
        { tex: "w", key: "samegrey_w" },
        { tex: "P", key: "samegrey_P" },
        { tex: String.raw`\Delta U`, key: "samegrey_dU" },
        { tex: "A", key: "samegrey_A" },
      ],
    },
    whole: {
      tex: String.raw`D = U_L - U_D`,
      symbols: [
        { tex: "D", key: "samegrey_D" },
        { tex: "U_L", key: "samegrey_UL" },
        { tex: "U_D", key: "samegrey_UD" },
      ],
    },
  },
  timbre: {
    orchestra: {
      tex: String.raw`f_4 = 4 f = 4 \cdot 440\ \text{Hz}`,
      symbols: [
        { tex: "f_4", key: "timbre_f4", unit: "Hz" },
        { tex: "f", key: "timbre_f", unit: "Hz" },
      ],
    },
    missing: {
      tex: String.raw`f_{\text{rep}} = \gcd(2, 3, 4, 5) \cdot f`,
      symbols: [
        { tex: String.raw`f_{\text{rep}}`, key: "timbre_frep", unit: "Hz" },
        { tex: String.raw`\gcd`, key: "timbre_gcd" },
        { tex: "f", key: "timbre_f", unit: "Hz" },
      ],
    },
    overshoot: {
      tex: String.raw`\delta = \frac{1}{\pi} \int_0^{\pi} \frac{\sin x}{x}\,\mathrm{d}x - \frac{1}{2} = 0.0895`,
      symbols: [
        { tex: String.raw`\delta`, key: "timbre_delta" },
        { tex: "x", key: "timbre_x", unit: "rad" },
      ],
    },
    triangle: {
      tex: String.raw`s = \frac{1}{1 + \frac{1}{3^4} + \frac{1}{5^4} + \dots} = \frac{96}{\pi^4}`,
      symbols: [{ tex: "s", key: "timbre_s" }],
    },
    crests: {
      tex: String.raw`\hat p = 1 + \tfrac{1}{2} + \tfrac{1}{3} + \dots + \tfrac{1}{10} = \tfrac{7381}{2520}`,
      symbols: [{ tex: String.raw`\hat p`, key: "timbre_peak" }],
    },
    same_power: {
      tex: String.raw`p_{\text{rms}} = \sqrt{\tfrac{1}{2} \left(1 + \tfrac{1}{4} + \tfrac{1}{9} + \dots + \tfrac{1}{100}\right)}`,
      symbols: [{ tex: String.raw`p_{\text{rms}}`, key: "timbre_rms" }],
    },
  },
  areas: {
    nearest: {
      tex: String.raw`v_1 = \sqrt{\frac{GM}{a}\cdot\frac{1 + e}{1 - e}}`,
      symbols: [
        { tex: "v_1", key: "areas_v1", unit: "km/s" },
        { tex: "GM", key: "areas_GM", unit: "km³/s²" },
        { tex: "a", key: "areas_a", unit: "km" },
        { tex: "e", key: "areas_e" },
      ],
    },
    farthest: {
      tex: String.raw`v_2 = \sqrt{\frac{GM}{a}\cdot\frac{1 - e}{1 + e}}`,
      symbols: [
        { tex: "v_2", key: "areas_v2", unit: "km/s" },
        { tex: "GM", key: "areas_GM", unit: "km³/s²" },
        { tex: "a", key: "areas_a", unit: "km" },
        { tex: "e", key: "areas_e" },
      ],
    },
    millennium: {
      tex: String.raw`\frac{2\pi\,t}{T} = E - e\,\sin E\,, \qquad r = a\,(1 - e\cos E)`,
      symbols: [
        { tex: "r", key: "areas_r", unit: "au" },
        { tex: "t", key: "areas_t", unit: "d" },
        { tex: "T", key: "areas_T", unit: "d" },
        { tex: "E", key: "areas_E", unit: "rad" },
        { tex: "a", key: "areas_a", unit: "au" },
        { tex: "e", key: "areas_e" },
      ],
    },
    mercury: {
      tex: String.raw`v_1 = \sqrt{\frac{GM}{a}\cdot\frac{1 + e}{1 - e}}`,
      symbols: [
        { tex: "v_1", key: "areas_v1", unit: "km/s" },
        { tex: "GM", key: "areas_GM", unit: "km³/s²" },
        { tex: "a", key: "areas_a", unit: "km" },
        { tex: "e", key: "areas_e" },
      ],
    },
    winter: {
      tex: String.raw`t = \frac{T}{2\pi}\left[E - e\,\sin E\right]_{E_1}^{E_2}\,, \qquad \tan\frac{E}{2} = \sqrt{\frac{1 - e}{1 + e}}\,\tan\frac{\theta}{2}`,
      symbols: [
        { tex: "t", key: "areas_winter", unit: "d" },
        { tex: "T", key: "areas_T", unit: "d" },
        { tex: String.raw`E_1,\ E_2`, key: "areas_E12", unit: "rad" },
        { tex: String.raw`\theta`, key: "areas_theta", unit: "rad" },
        { tex: "e", key: "areas_e" },
      ],
    },
    piece: {
      tex: String.raw`A = \frac{\pi\,a^2\sqrt{1 - e^2}}{n}`,
      symbols: [
        { tex: "A", key: "areas_A", unit: "au²" },
        { tex: "a", key: "areas_a", unit: "au" },
        { tex: "e", key: "areas_e" },
        { tex: "n", key: "areas_n" },
      ],
    },
  },
  decibel: {
    one: {
      tex: String.raw`L = 10 \log_{10} \frac{6.37 \cdot 10^{-7}}{10^{-12}} = 58.04\ \text{dB}`,
      symbols: [{ tex: "L", key: "decibel_L", unit: "dB" }],
    },
    two: {
      tex: String.raw`\Delta L = 10 \log_{10} 2 = 3.01\ \text{dB}`,
      symbols: [{ tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" }],
    },
    far: {
      tex: String.raw`\Delta L = -20 \log_{10} \frac{r_2}{r_1}`,
      symbols: [
        { tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" },
        { tex: "r_1, r_2", key: "decibel_r12", unit: "m" },
      ],
    },
    ten: {
      tex: String.raw`k = 2^{\,\Delta L / D} = 2^{\,10/10} = 2`,
      symbols: [
        { tex: "k", key: "decibel_k" },
        { tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" },
        { tex: "D", key: "decibel_D", unit: "dB" },
      ],
    },
    warren: {
      tex: String.raw`k = 2^{\,\Delta L / D} = 2^{\,-6/6} = \tfrac{1}{2}`,
      symbols: [
        { tex: "k", key: "decibel_k" },
        { tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" },
        { tex: "D", key: "decibel_D", unit: "dB" },
      ],
    },
    eleventh: {
      tex: String.raw`\Delta L_{+1} = 10 \log_{10}\!\Big(1 + \frac{1}{n}\Big)`,
      symbols: [
        { tex: String.raw`\Delta L_{+1}`, key: "decibel_step", unit: "dB" },
        { tex: "n", key: "decibel_n" },
      ],
    },
  },
  flywheel: {
    train: {
      tex: String.raw`E = \tfrac12\,M\,u_0^2 = \tfrac12 \cdot 200\,000\ \text{kg} \cdot \left(\tfrac{38}{3.6}\ \text{m/s}\right)^2`,
      symbols: [
        { tex: "E", key: "flywheel_E", unit: "J" },
        { tex: "M", key: "flywheel_M", unit: "kg" },
        { tex: "u_0", key: "flywheel_u0", unit: "m/s" },
      ],
    },
    steel: {
      tex: String.raw`\frac{E}{m} = K\,\frac{\sigma}{\rho} = 0.5 \cdot \frac{505\ \text{MPa}}{8000\ \text{kg/m}^3}`,
      symbols: [
        { tex: "E/m", key: "flywheel_Em", unit: "kJ/kg" },
        { tex: "K", key: "flywheel_K" },
        { tex: String.raw`\sigma`, key: "flywheel_sigma", unit: "MPa" },
        { tex: String.raw`\rho`, key: "flywheel_rho", unit: "kg/m³" },
      ],
    },
    carbon: {
      tex: String.raw`\frac{E}{m} = K\,\frac{\sigma}{\rho} = 0.5 \cdot \frac{1240\ \text{MPa}}{1580\ \text{kg/m}^3}`,
      symbols: [
        { tex: "E/m", key: "flywheel_Em", unit: "kJ/kg" },
        { tex: "K", key: "flywheel_K" },
        { tex: String.raw`\sigma`, key: "flywheel_sigma", unit: "MPa" },
        { tex: String.raw`\rho`, key: "flywheel_rho", unit: "kg/m³" },
      ],
    },
    bus: {
      tex: String.raw`v = 2\pi\,r\,n = 2\pi \cdot 0.8\ \text{m} \cdot 50\ \tfrac{1}{\text{s}}`,
      symbols: [
        { tex: "v", key: "flywheel_v", unit: "m/s" },
        { tex: "r", key: "flywheel_r", unit: "m" },
        { tex: "n", key: "flywheel_n", unit: "1/s" },
      ],
    },
    whole: {
      tex: String.raw`m = \frac{\eta\,E}{a \cdot K\,\sigma/\rho} = \frac{\sqrt{0.85} \cdot 11.142\ \text{MJ}}{0.5 \cdot 31.56\ \text{kJ/kg}}`,
      symbols: [
        { tex: "m", key: "flywheel_m", unit: "kg" },
        { tex: String.raw`\eta`, key: "flywheel_eta" },
        { tex: "E", key: "flywheel_E", unit: "J" },
        { tex: "a", key: "flywheel_a" },
        { tex: "K", key: "flywheel_K" },
        { tex: String.raw`\sigma`, key: "flywheel_sigma", unit: "MPa" },
        { tex: String.raw`\rho`, key: "flywheel_rho", unit: "kg/m³" },
      ],
    },
    back: {
      tex: String.raw`u_1 = u_0\,\sqrt{\eta^2} = 38\ \text{km/h} \cdot \sqrt{0.85}`,
      symbols: [
        { tex: "u_1", key: "flywheel_u1", unit: "km/h" },
        { tex: "u_0", key: "flywheel_u0", unit: "km/h" },
        { tex: String.raw`\eta`, key: "flywheel_eta" },
      ],
    },
  },
  pulsar: {
    times: {
      tex: String.raw`n = \left(\frac{R_0}{R}\right)^2 = 112.5^2`,
      symbols: [
        { tex: "n", key: "pulsar_n" },
        { tex: "R_0", key: "pulsar_R0", unit: "m" },
        { tex: "R", key: "pulsar_R", unit: "m" },
      ],
    },
    simulated: {
      tex: String.raw`P = \frac{2\pi\,I}{J}`,
      symbols: [
        { tex: "P", key: "pulsar_P", unit: "s" },
        { tex: "I", key: "pulsar_I", unit: "kg·m²" },
        { tex: "J", key: "pulsar_J", unit: "kg·m²/s" },
      ],
    },
    breakup: {
      tex: String.raw`\nu_K = \frac{1}{2\pi}\sqrt{\frac{G M}{R^3}}`,
      symbols: [
        { tex: String.raw`\nu_K`, key: "pulsar_nuK", unit: "1/s" },
        { tex: "GM", key: "pulsar_GM", unit: "m³/s²" },
        { tex: "R", key: "pulsar_R", unit: "m" },
      ],
    },
    crab_age: {
      tex: String.raw`\tau = \frac{P}{2\dot P} = \frac{\nu}{2\,|\dot\nu|}`,
      symbols: [
        { tex: String.raw`\tau`, key: "pulsar_tau", unit: "s" },
        { tex: "P", key: "pulsar_P", unit: "s" },
        { tex: String.raw`\dot P`, key: "pulsar_Pdot", unit: "s/s" },
        { tex: String.raw`\nu`, key: "pulsar_nu", unit: "1/s" },
        { tex: String.raw`\dot\nu`, key: "pulsar_nudot", unit: "1/s²" },
      ],
    },
    longer: {
      tex: String.raw`\dot P = \frac{|\dot\nu|}{\nu^2}`,
      symbols: [
        { tex: String.raw`\dot P`, key: "pulsar_Pdot", unit: "s/s" },
        { tex: String.raw`\nu`, key: "pulsar_nu", unit: "1/s" },
        { tex: String.raw`\dot\nu`, key: "pulsar_nudot", unit: "1/s²" },
      ],
    },
    birth: {
      tex: String.raw`P_b = \sqrt{P^2 - 2\,P\dot P\,t}`,
      symbols: [
        { tex: "P_b", key: "pulsar_Pb", unit: "s" },
        { tex: "P", key: "pulsar_P", unit: "s" },
        { tex: String.raw`\dot P`, key: "pulsar_Pdot", unit: "s/s" },
        { tex: "t", key: "pulsar_t", unit: "s" },
      ],
    },
  },
  muscle: {
    usual: {
      tex: String.raw`\frac{F^*}{F_0} = \frac{a}{F_0}\left(\sqrt{1 + \frac{F_0}{a}} - 1\right)`,
      symbols: [
        { tex: "F^*", key: "muscle_best", unit: "g" },
        { tex: "F_0", key: "muscle_F0", unit: "g" },
        { tex: "a", key: "muscle_a", unit: "g" },
      ],
    },
    table: {
      tex: String.raw`\frac{F^*}{F_0} = \frac{a}{F_0}\left(\sqrt{1 + \frac{F_0}{a}} - 1\right)`,
      symbols: [
        { tex: "F^*", key: "muscle_best", unit: "g" },
        { tex: "F_0", key: "muscle_F0", unit: "g" },
        { tex: "a", key: "muscle_a", unit: "g" },
      ],
    },
    forty: {
      tex: String.raw`v = \frac{(F_0 + a)\,b}{F + a} - b`,
      symbols: [
        { tex: "v", key: "muscle_v", unit: "cm/s" },
        { tex: "F", key: "muscle_F", unit: "g" },
        { tex: "F_0", key: "muscle_F0", unit: "g" },
        { tex: "a", key: "muscle_a", unit: "g" },
        { tex: "b", key: "muscle_b", unit: "cm/s" },
      ],
    },
    circle: {
      tex: String.raw`v = \frac{(F_0 + a)\,b}{F + a} - b`,
      symbols: [
        { tex: "v", key: "muscle_v", unit: "cm/s" },
        { tex: "F", key: "muscle_F", unit: "g" },
        { tex: "F_0", key: "muscle_F0", unit: "g" },
        { tex: "a", key: "muscle_a", unit: "g" },
        { tex: "b", key: "muscle_b", unit: "cm/s" },
      ],
    },
    review: {
      tex: String.raw`\frac{F^*}{F_0} = \frac{a}{F_0}\left(\sqrt{1 + \frac{F_0}{a}} - 1\right)`,
      symbols: [
        { tex: "F^*", key: "muscle_best", unit: "g" },
        { tex: "F_0", key: "muscle_F0", unit: "g" },
        { tex: "a", key: "muscle_a", unit: "g" },
      ],
    },
    gear: {
      tex: String.raw`P^* = b\left(\sqrt{F_0 + a} - \sqrt{a}\right)^2`,
      symbols: [
        { tex: "P^*", key: "muscle_top", unit: "mW" },
        { tex: "b", key: "muscle_b", unit: "cm/s" },
        { tex: "F_0", key: "muscle_F0", unit: "g" },
        { tex: "a", key: "muscle_a", unit: "g" },
      ],
    },
  },
  bow: {
    stored: {
      tex: String.raw`W = \sum \tfrac12\,(F_i + F_{i+1})\,\Delta x`,
      symbols: [
        { tex: "W", key: "bow_W", unit: "J" },
        { tex: "F_i", key: "bow_F", unit: "N" },
        { tex: String.raw`\Delta x`, key: "bow_dx", unit: "m" },
      ],
    },
    speed: {
      tex: String.raw`v = \sqrt{\frac{2W}{m + K}}`,
      symbols: [
        { tex: "v", key: "bow_v", unit: "m/s" },
        { tex: "W", key: "bow_W", unit: "J" },
        { tex: "m", key: "bow_m", unit: "kg" },
        { tex: "K", key: "bow_K", unit: "kg" },
      ],
    },
    share: {
      tex: String.raw`\varepsilon = \frac{m}{m + K}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "bow_eps" },
        { tex: "m", key: "bow_m", unit: "kg" },
        { tex: "K", key: "bow_K", unit: "kg" },
      ],
    },
    time: {
      tex: String.raw`t \approx \frac{2D}{v}`,
      symbols: [
        { tex: "t", key: "bow_t", unit: "s" },
        { tex: "D", key: "bow_D", unit: "m" },
        { tex: "v", key: "bow_v", unit: "m/s" },
      ],
    },
    heavy: {
      tex: String.raw`\varepsilon = \frac{m}{m + K}`,
      symbols: [
        { tex: String.raw`\varepsilon`, key: "bow_eps" },
        { tex: "m", key: "bow_m", unit: "kg" },
        { tex: "K", key: "bow_K", unit: "kg" },
      ],
    },
  },
  lightsail: {
    mirror: {
      tex: String.raw`F = \frac{2\,I}{c}\,A`,
      symbols: [
        { tex: "F", key: "lightsail_F", unit: "mN" },
        { tex: "I", key: "lightsail_I", unit: "W/m²" },
        { tex: "c", key: "lightsail_c", unit: "m/s" },
        { tex: "A", key: "lightsail_A", unit: "m²" },
      ],
    },
    mars: {
      tex: String.raw`P = \frac{2\,I}{c\,R^2}`,
      symbols: [
        { tex: "P", key: "lightsail_P", unit: "µPa" },
        { tex: "I", key: "lightsail_I", unit: "W/m²" },
        { tex: "c", key: "lightsail_c", unit: "m/s" },
        { tex: "R", key: "lightsail_R" },
      ],
    },
    design: {
      tex: String.raw`a_c = \frac{\eta\cdot 9.08}{\sigma}`,
      symbols: [
        { tex: "a_c", key: "lightsail_ac", unit: "mm/s²" },
        { tex: String.raw`\eta`, key: "lightsail_eta" },
        { tex: String.raw`\sigma`, key: "lightsail_sigma", unit: "g/m²" },
      ],
    },
    tilt: {
      tex: String.raw`\alpha_{\mathrm{opt}} = \arctan\frac{1}{\sqrt{2}}`,
      symbols: [{ tex: String.raw`\alpha_{\mathrm{opt}}`, key: "lightsail_aopt", unit: "°" }],
    },
    facing: {
      tex: String.raw`R_{\max} = \frac{1}{1 - 2\beta}`,
      symbols: [
        { tex: String.raw`R_{\max}`, key: "lightsail_Rmax" },
        { tex: String.raw`\beta`, key: "lightsail_beta" },
      ],
    },
    spiral: {
      tex: String.raw`R = \left(1 + 6\pi\,\beta\cos^2\alpha\,\sin\alpha\;t\right)^{2/3}`,
      symbols: [
        { tex: "R", key: "lightsail_R" },
        { tex: String.raw`\beta`, key: "lightsail_beta" },
        { tex: String.raw`\alpha`, key: "lightsail_alpha", unit: "°" },
        { tex: "t", key: "lightsail_t" },
      ],
    },
  },
  gyrocompass: {
    equator: {
      tex: String.raw`T = \frac{2\pi}{\sqrt{2\,\omega\,\Omega}}`,
      symbols: [
        { tex: "T", key: "gyrocompass_T", unit: "s" },
        { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
        { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
      ],
    },
    latitude: {
      tex: String.raw`T = \frac{2\pi}{\sqrt{2\,\omega\,\Omega \cos\lambda}}`,
      symbols: [
        { tex: "T", key: "gyrocompass_T", unit: "s" },
        { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
        { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
        { tex: String.raw`\lambda`, key: "gyrocompass_lambda", unit: "rad" },
      ],
    },
    ship: {
      tex: String.raw`\tan\delta = \frac{v}{\Omega\,R \cos\lambda}`,
      symbols: [
        { tex: String.raw`\delta`, key: "gyrocompass_delta", unit: "rad" },
        { tex: "v", key: "gyrocompass_v", unit: "m/s" },
        { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
        { tex: "R", key: "gyrocompass_R", unit: "m" },
        { tex: String.raw`\lambda`, key: "gyrocompass_lambda", unit: "rad" },
      ],
    },
    fast: {
      tex: String.raw`\tan\delta = \frac{v}{\Omega\,R}`,
      symbols: [
        { tex: String.raw`\delta`, key: "gyrocompass_delta", unit: "rad" },
        { tex: "v", key: "gyrocompass_v", unit: "m/s" },
        { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
        { tex: "R", key: "gyrocompass_R", unit: "m" },
      ],
    },
    moment: {
      tex: String.raw`M = \tfrac{1}{2}\,m\,r^2\,\omega\,\Omega`,
      symbols: [
        { tex: "M", key: "gyrocompass_M", unit: "N·m" },
        { tex: "m", key: "gyrocompass_m", unit: "kg" },
        { tex: "r", key: "gyrocompass_r", unit: "m" },
        { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
        { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
      ],
    },
    damped: {
      tex: String.raw`\varphi = \varphi_0\,e^{-k T_d/2}, \qquad T_d = \frac{2\pi}{\sqrt{2\,\omega\,\Omega - k^2/4}}`,
      symbols: [
        { tex: String.raw`\varphi`, key: "gyrocompass_phi", unit: "rad" },
        { tex: String.raw`\varphi_0`, key: "gyrocompass_phi0", unit: "rad" },
        { tex: "k", key: "gyrocompass_k", unit: "1/s" },
        { tex: "T_d", key: "gyrocompass_Td", unit: "s" },
        { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
        { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
      ],
    },
  },
  hourglass: {
    landing: {
      tex: String.raw`t_1 = \frac{\sqrt{v_0^2 + 2\,g\,H} - v_0}{g}`,
      symbols: [
        { tex: "t_1", key: "hourglass_t1", unit: "s" },
        { tex: "v_0", key: "hourglass_v0", unit: "m/s" },
        { tex: "g", key: "hourglass_g", unit: "m/s²" },
        { tex: "H", key: "hourglass_H", unit: "m" },
      ],
    },
    steady: {
      tex: String.raw`\Delta N \approx \frac{2\,F^2}{\rho\,A}`,
      symbols: [
        { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
        { tex: "F", key: "hourglass_F", unit: "kg/s" },
        { tex: String.raw`\rho`, key: "hourglass_rho", unit: "kg/m³" },
        { tex: "A", key: "hourglass_A", unit: "m²" },
      ],
    },
    airborne: {
      tex: String.raw`m = \frac{F\,(u - v_0)}{g}`,
      symbols: [
        { tex: "m", key: "hourglass_m", unit: "kg" },
        { tex: "F", key: "hourglass_F", unit: "kg/s" },
        { tex: "u", key: "hourglass_u", unit: "m/s" },
        { tex: "v_0", key: "hourglass_v0", unit: "m/s" },
        { tex: "g", key: "hourglass_g", unit: "m/s²" },
      ],
    },
    measured: {
      tex: String.raw`\Delta N = F\,(w + h')`,
      symbols: [
        { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
        { tex: "F", key: "hourglass_F", unit: "kg/s" },
        { tex: "w", key: "hourglass_w", unit: "m/s" },
        { tex: "h'", key: "hourglass_h", unit: "m/s" },
      ],
    },
    lightest: {
      tex: String.raw`\Delta N = M\,\frac{\mathrm{d}^2 Z}{\mathrm{d}t^2}`,
      symbols: [
        { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
        { tex: "M", key: "hourglass_M", unit: "kg" },
        { tex: "Z", key: "hourglass_Z", unit: "m" },
      ],
    },
    bump: {
      tex: String.raw`\Delta N = M\,\frac{\mathrm{d}^2 Z}{\mathrm{d}t^2}`,
      symbols: [
        { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
        { tex: "M", key: "hourglass_M", unit: "kg" },
        { tex: "Z", key: "hourglass_Z", unit: "m" },
      ],
    },
  },
  iceage: {
    june_1950: {
      tex: String.raw`Q = \frac{S}{\pi}\left(\frac{R_0}{R}\right)^{2}\left(H\sin\varphi\sin\varepsilon + \cos\varphi\cos\varepsilon\sin H\right)`,
      symbols: [
        { tex: "Q", key: "iceage_Q", unit: "W/m²" },
        { tex: "S", key: "iceage_S", unit: "W/m²" },
        { tex: "R_0/R", key: "iceage_near" },
        { tex: "H", key: "iceage_H", unit: "rad" },
        { tex: String.raw`\varphi`, key: "iceage_phi", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "iceage_eps", unit: "°" },
      ],
    },
    cool: {
      tex: String.raw`Q = \frac{S}{\pi}\left(\frac{R_0}{R}\right)^{2}\left(H\sin\varphi\sin\varepsilon + \cos\varphi\cos\varepsilon\sin H\right)`,
      symbols: [
        { tex: "Q", key: "iceage_Q", unit: "W/m²" },
        { tex: "S", key: "iceage_S", unit: "W/m²" },
        { tex: "R_0/R", key: "iceage_near" },
        { tex: "H", key: "iceage_H", unit: "rad" },
        { tex: String.raw`\varphi`, key: "iceage_phi", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "iceage_eps", unit: "°" },
      ],
    },
    warm: {
      tex: String.raw`Q = \frac{S}{\pi}\left(\frac{R_0}{R}\right)^{2}\left(H\sin\varphi\sin\varepsilon + \cos\varphi\cos\varepsilon\sin H\right)`,
      symbols: [
        { tex: "Q", key: "iceage_Q", unit: "W/m²" },
        { tex: "S", key: "iceage_S", unit: "W/m²" },
        { tex: "R_0/R", key: "iceage_near" },
        { tex: "H", key: "iceage_H", unit: "rad" },
        { tex: String.raw`\varphi`, key: "iceage_phi", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "iceage_eps", unit: "°" },
      ],
    },
    stretched: {
      tex: String.raw`q = \left(\frac{1 + e}{1 - e}\right)^{2}`,
      symbols: [
        { tex: "q", key: "iceage_q" },
        { tex: "e", key: "iceage_e" },
      ],
    },
    tilt_beat: {
      tex: String.raw`B(T_{\max}) = \max_{T} B(T)`,
      symbols: [
        { tex: String.raw`T_{\max}`, key: "iceage_Tm", unit: "ka" },
        { tex: "B", key: "iceage_B", unit: "W/m²" },
        { tex: "T", key: "iceage_T", unit: "ka" },
      ],
    },
    ice_beat: {
      tex: String.raw`B(T_{\max}) = \max_{T} B(T)`,
      symbols: [
        { tex: String.raw`T_{\max}`, key: "iceage_Tm", unit: "ka" },
        { tex: "B", key: "iceage_B", unit: "‰" },
        { tex: "T", key: "iceage_T", unit: "ka" },
      ],
    },
  },
  precession: {
    rate: {
      tex: String.raw`p = p_S + p_M, \qquad p_{S,M} \approx \frac{3}{2}\,\frac{GM}{a^3(1 - e^2)^{3/2}}\,H\,\frac{\cos\varepsilon}{\omega}`,
      symbols: [
        { tex: "p", key: "precession_p", unit: "″/a" },
        { tex: "p_S", key: "precession_pS", unit: "″/a" },
        { tex: "p_M", key: "precession_pM", unit: "″/a" },
        { tex: "GM", key: "precession_GM", unit: "m³/s²" },
        { tex: "a", key: "precession_a", unit: "m" },
        { tex: "e", key: "precession_e" },
        { tex: "H", key: "precession_H" },
        { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
        { tex: String.raw`\omega`, key: "precession_omega", unit: "rad/s" },
      ],
    },
    sun: {
      tex: String.raw`p_S = \frac{3}{2}\,\frac{GM}{a^3(1 - e^2)^{3/2}}\,H\,\frac{\cos\varepsilon}{\omega}`,
      symbols: [
        { tex: "p_S", key: "precession_pS", unit: "″/a" },
        { tex: "GM", key: "precession_GM", unit: "m³/s²" },
        { tex: "a", key: "precession_a", unit: "m" },
        { tex: "e", key: "precession_e" },
        { tex: "H", key: "precession_H" },
        { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
        { tex: String.raw`\omega`, key: "precession_omega", unit: "rad/s" },
      ],
    },
    moon: {
      tex: String.raw`p_M = \frac{3}{2}\,\frac{GM\,(1 - \frac{3}{2}\sin^2 i)}{a^3(1 - e^2)^{3/2}}\,H\,\frac{\cos\varepsilon}{\omega}`,
      symbols: [
        { tex: "p_M", key: "precession_pM", unit: "″/a" },
        { tex: "GM", key: "precession_GM", unit: "m³/s²" },
        { tex: "i", key: "precession_i", unit: "°" },
        { tex: "a", key: "precession_a", unit: "m" },
        { tex: "e", key: "precession_e" },
        { tex: "H", key: "precession_H" },
        { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
        { tex: String.raw`\omega`, key: "precession_omega", unit: "rad/s" },
      ],
    },
    polaris: {
      tex: String.raw`d = |\sigma - \varepsilon|`,
      symbols: [
        { tex: "d", key: "precession_d", unit: "°" },
        { tex: String.raw`\sigma`, key: "precession_sigma", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
      ],
    },
    thuban: {
      tex: String.raw`t = \frac{\lambda_\ast - 90^\circ}{p}`,
      symbols: [
        { tex: "t", key: "precession_t", unit: "a" },
        { tex: String.raw`\lambda_\ast`, key: "precession_lstar", unit: "°" },
        { tex: "p", key: "precession_p", unit: "″/a" },
      ],
    },
    vega: {
      tex: String.raw`d = \sigma - \varepsilon`,
      symbols: [
        { tex: "d", key: "precession_d", unit: "°" },
        { tex: String.raw`\sigma`, key: "precession_sigma", unit: "°" },
        { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
      ],
    },
  },
  sweetspot: {
    two_thirds: {
      tex: String.raw`\ell = p + \frac{I}{p\,M} = \tfrac{2}{3}\,L`,
      symbols: [
        { tex: String.raw`\ell`, key: "sweetspot_ell", unit: "m" },
        { tex: "p", key: "sweetspot_p", unit: "m" },
        { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
        { tex: "M", key: "sweetspot_M", unit: "kg" },
        { tex: "L", key: "sweetspot_L", unit: "m" },
      ],
    },
    two_cm: {
      tex: String.raw`\ell = g + p + \frac{I}{p\,M}`,
      symbols: [
        { tex: String.raw`\ell`, key: "sweetspot_ell", unit: "m" },
        { tex: "g", key: "sweetspot_g", unit: "m" },
        { tex: "p", key: "sweetspot_p", unit: "m" },
        { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
        { tex: "M", key: "sweetspot_M", unit: "kg" },
      ],
    },
    thrown: {
      tex: String.raw`v = J \left( \frac{1}{M} - \frac{p\,b}{I} \right)`,
      symbols: [
        { tex: "v", key: "sweetspot_v", unit: "m/s" },
        { tex: "J", key: "sweetspot_J", unit: "N·s" },
        { tex: "M", key: "sweetspot_M", unit: "kg" },
        { tex: "p", key: "sweetspot_p", unit: "m" },
        { tex: "b", key: "sweetspot_b", unit: "m" },
        { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
      ],
    },
    node: {
      tex: String.raw`d = 0.2242\,L`,
      symbols: [
        { tex: "d", key: "sweetspot_d", unit: "m" },
        { tex: "L", key: "sweetspot_L", unit: "m" },
      ],
    },
    hand: {
      tex: String.raw`L - \ell = L - g - p - \frac{I}{p\,M}`,
      symbols: [
        { tex: "L", key: "sweetspot_L", unit: "m" },
        { tex: String.raw`\ell`, key: "sweetspot_ell", unit: "m" },
        { tex: "g", key: "sweetspot_g", unit: "m" },
        { tex: "p", key: "sweetspot_p", unit: "m" },
        { tex: "I", key: "sweetspot_I", unit: "kg·m²" },
        { tex: "M", key: "sweetspot_M", unit: "kg" },
      ],
    },
    held_pitch: {
      tex: String.raw`f = f_0 \left( \frac{\lambda}{\lambda_0} \right)^2`,
      symbols: [
        { tex: "f", key: "sweetspot_f", unit: "Hz" },
        { tex: "f_0", key: "sweetspot_f0", unit: "Hz" },
        { tex: String.raw`\lambda`, key: "sweetspot_lambda" },
        { tex: String.raw`\lambda_0`, key: "sweetspot_lambda0" },
      ],
    },
  },
  uncertainty: {
    band: {
      tex: String.raw`d = \frac{2\,\lambda L}{a} = \frac{2 \cdot 0.65\ \text{µm} \cdot 1\ \text{m}}{0.5\ \text{mm}}`,
      symbols: [
        { tex: "d", key: "uncertainty_d", unit: "mm" },
        { tex: String.raw`\lambda`, key: "uncertainty_lambda", unit: "m" },
        { tex: "L", key: "uncertainty_L", unit: "m" },
        { tex: "a", key: "uncertainty_a", unit: "m" },
      ],
    },
    product: {
      tex: String.raw`\frac{a \cdot \Delta p}{h} = 1`,
      symbols: [
        { tex: "a", key: "uncertainty_a", unit: "m" },
        { tex: String.raw`\Delta p`, key: "uncertainty_dp", unit: "kg·m/s" },
        { tex: "h", key: "uncertainty_h", unit: "J·s" },
      ],
    },
    half: {
      tex: String.raw`\frac{a \cdot \Delta p_{1/2}}{h} = 0.89`,
      symbols: [
        { tex: "a", key: "uncertainty_a", unit: "m" },
        { tex: String.raw`\Delta p_{1/2}`, key: "uncertainty_dphalf", unit: "kg·m/s" },
        { tex: "h", key: "uncertainty_h", unit: "J·s" },
      ],
    },
    vienna: {
      tex: String.raw`b = 0.886\,\frac{\lambda L}{a}, \qquad \lambda = \frac{h}{m\,v}`,
      symbols: [
        { tex: "b", key: "uncertainty_b", unit: "µm" },
        { tex: String.raw`\lambda`, key: "uncertainty_lambda", unit: "m" },
        { tex: "L", key: "uncertainty_L", unit: "m" },
        { tex: "a", key: "uncertainty_a", unit: "m" },
        { tex: "h", key: "uncertainty_h", unit: "J·s" },
        { tex: "m", key: "uncertainty_m", unit: "kg" },
        { tex: "v", key: "uncertainty_v", unit: "m/s" },
      ],
    },
    middle: {
      tex: String.raw`q = \int_{-1}^{1} \left(\frac{\sin \pi s}{\pi s}\right)^{2} \mathrm{d}s`,
      symbols: [
        { tex: "q", key: "uncertainty_q" },
        { tex: "s", key: "uncertainty_s" },
      ],
    },
    narrowest: {
      tex: String.raw`I(x) = \frac{1}{\lambda L}\left|\int_{-a/2}^{a/2} e^{i\pi (x-\xi)^2/(\lambda L)}\,\mathrm{d}\xi\right|^{2}, \qquad \int_{-b/2}^{b/2} I\,\mathrm{d}x = \frac{a}{2}`,
      symbols: [
        { tex: "I", key: "uncertainty_I" },
        { tex: "x", key: "uncertainty_x", unit: "m" },
        { tex: String.raw`\xi`, key: "uncertainty_xi", unit: "m" },
        { tex: "a", key: "uncertainty_a", unit: "m" },
        { tex: String.raw`\lambda`, key: "uncertainty_lambda", unit: "m" },
        { tex: "L", key: "uncertainty_L", unit: "m" },
        { tex: "b", key: "uncertainty_half", unit: "m" },
      ],
    },
  },
  massspec: {
    sodium: {
      tex: String.raw`m = \frac{q\,B^2 d^2}{8\,U}`,
      symbols: [
        { tex: "m", key: "massspec_m", unit: "kg" },
        { tex: "q", key: "massspec_q", unit: "C" },
        { tex: "B", key: "massspec_B", unit: "T" },
        { tex: "d", key: "massspec_d", unit: "m" },
        { tex: "U", key: "massspec_U", unit: "V" },
      ],
    },
    slit: {
      tex: String.raw`\frac{m}{\Delta m} = \frac{d}{2\,s}`,
      symbols: [
        { tex: "m", key: "massspec_m", unit: "kg" },
        { tex: String.raw`\Delta m`, key: "massspec_dm", unit: "kg" },
        { tex: "d", key: "massspec_d", unit: "m" },
        { tex: "s", key: "massspec_s", unit: "m" },
      ],
    },
    gap: {
      tex: String.raw`\Delta d = \frac{2}{B}\left(\sqrt{\frac{2\,m_{22}\,U}{q}} - \sqrt{\frac{2\,m_{20}\,U}{q}}\right)`,
      symbols: [
        { tex: String.raw`\Delta d`, key: "massspec_gap", unit: "m" },
        { tex: "B", key: "massspec_B", unit: "T" },
        { tex: "m_{20}", key: "massspec_m1", unit: "kg" },
        { tex: "m_{22}", key: "massspec_m2", unit: "kg" },
        { tex: "U", key: "massspec_U", unit: "V" },
        { tex: "q", key: "massspec_q", unit: "C" },
      ],
    },
    neon: {
      tex: String.raw`\bar m = \sum_i a_i\,m_i`,
      symbols: [
        { tex: String.raw`\bar m`, key: "massspec_mean", unit: "u" },
        { tex: "a_i", key: "massspec_a" },
        { tex: "m_i", key: "massspec_mi", unit: "u" },
      ],
    },
    chlorine: {
      tex: String.raw`\bar m = \sum_i a_i\,m_i`,
      symbols: [
        { tex: String.raw`\bar m`, key: "massspec_mean", unit: "u" },
        { tex: "a_i", key: "massspec_a" },
        { tex: "m_i", key: "massspec_mi", unit: "u" },
      ],
    },
    tube: {
      tex: String.raw`t = L\,\sqrt{\frac{m}{2\,q\,U}}`,
      symbols: [
        { tex: "t", key: "massspec_t", unit: "s" },
        { tex: "L", key: "massspec_L", unit: "m" },
        { tex: "m", key: "massspec_m", unit: "kg" },
        { tex: "q", key: "massspec_q", unit: "C" },
        { tex: "U", key: "massspec_U", unit: "V" },
      ],
    },
  },
  fusion: {
    wait: {
      tex: String.raw`\tau = \frac{1}{n\,\langle\sigma v\rangle}`,
      symbols: [
        { tex: String.raw`\tau`, key: "fusion_tau", unit: "10⁹ a" },
        { tex: "n", key: "fusion_n", unit: "1/m³" },
        { tex: String.raw`\langle\sigma v\rangle`, key: "fusion_sv", unit: "m³/s" },
      ],
    },
    peak: {
      tex: String.raw`E_0 = 122 \left(\tfrac{1}{2}\,T_9^2\right)^{1/3}`,
      symbols: [
        { tex: "E_0", key: "fusion_E0", unit: "keV" },
        { tex: "T_9", key: "fusion_T9", unit: "10⁹ K" },
      ],
    },
    heat: {
      tex: String.raw`p = \tfrac{1}{2}\,n^2\,\langle\sigma v\rangle\,Q`,
      symbols: [
        { tex: "p", key: "fusion_p", unit: "W/m³" },
        { tex: "n", key: "fusion_n", unit: "1/m³" },
        { tex: String.raw`\langle\sigma v\rangle`, key: "fusion_sv", unit: "m³/s" },
        { tex: "Q", key: "fusion_Q", unit: "J" },
      ],
    },
    steep: {
      tex: String.raw`p \propto T^{\nu}\,, \qquad \nu = \frac{1}{3}\left(\frac{33.7}{(1000\,T_9)^{1/3}} - 2\right)`,
      symbols: [
        { tex: "p", key: "fusion_p", unit: "W/m³" },
        { tex: String.raw`\nu`, key: "fusion_nu" },
        { tex: "T_9", key: "fusion_T9", unit: "10⁹ K" },
      ],
    },
    edge: {
      tex: String.raw`p = \tfrac{1}{2}\,n^2\,\langle\sigma v\rangle\,Q`,
      symbols: [
        { tex: "p", key: "fusion_p", unit: "W/m³" },
        { tex: "n", key: "fusion_n", unit: "1/m³" },
        { tex: String.raw`\langle\sigma v\rangle`, key: "fusion_sv", unit: "m³/s" },
        { tex: "Q", key: "fusion_Q", unit: "J" },
      ],
    },
    top: {
      tex: String.raw`\lg A = \lg\!\left(\frac{2}{\sqrt{\pi}}\sqrt{x}\right) - x \lg e`,
      symbols: [
        { tex: "A", key: "fusion_log" },
        { tex: "x", key: "fusion_x" },
      ],
    },
  },
  lithium: {
    graphite: {
      tex: String.raw`q = \frac{F}{3.6\,M_\mathrm{f}}`,
      symbols: [
        { tex: "q", key: "lithium_q", unit: "mAh/g" },
        { tex: "F", key: "lithium_F", unit: "C/mol" },
        { tex: String.raw`M_\mathrm{f}`, key: "lithium_Mf", unit: "g/mol" },
      ],
    },
    cobalt: {
      tex: String.raw`q = \frac{1}{2}\,\frac{F}{3.6\,M_\mathrm{f}}`,
      symbols: [
        { tex: "q", key: "lithium_q", unit: "mAh/g" },
        { tex: "F", key: "lithium_F", unit: "C/mol" },
        { tex: String.raw`M_\mathrm{f}`, key: "lithium_Mf", unit: "g/mol" },
      ],
    },
    gram: {
      tex: String.raw`Q = \frac{m\,F}{M}`,
      symbols: [
        { tex: "Q", key: "lithium_Q", unit: "C" },
        { tex: "m", key: "lithium_m", unit: "g" },
        { tex: "F", key: "lithium_F", unit: "C/mol" },
        { tex: "M", key: "lithium_M", unit: "g/mol" },
      ],
    },
    rest: {
      tex: String.raw`U = U_+(y) - U_-(x)`,
      symbols: [
        { tex: "U", key: "lithium_U", unit: "V" },
        { tex: "U_+(y)", key: "lithium_Up", unit: "V" },
        { tex: "U_-(x)", key: "lithium_Un", unit: "V" },
      ],
    },
    three_percent: {
      tex: String.raw`\frac{I_\mathrm{end}}{I_\mathrm{L}} = 0.03`,
      symbols: [
        { tex: String.raw`I_\mathrm{end}`, key: "lithium_Iend", unit: "A" },
        { tex: String.raw`I_\mathrm{L}`, key: "lithium_IL", unit: "A" },
      ],
    },
    whole_charge: {
      tex: String.raw`t = \frac{Q\,(z_1 - z_0)}{I_\mathrm{L}} + \int_{z_1}^{z_2} \frac{R\,Q}{V_\mathrm{max} - U(z)}\,\mathrm{d}z`,
      symbols: [
        { tex: "t", key: "lithium_t", unit: "s" },
        { tex: "Q", key: "lithium_Q", unit: "C" },
        { tex: String.raw`z_0,\ z_1,\ z_2`, key: "lithium_z012" },
        { tex: String.raw`I_\mathrm{L}`, key: "lithium_IL", unit: "A" },
        { tex: "R", key: "lithium_R", unit: "Ω" },
        { tex: String.raw`V_\mathrm{max}`, key: "lithium_Vmax", unit: "V" },
        { tex: "U(z)", key: "lithium_U", unit: "V" },
      ],
    },
  },
  positron: {
    energy: {
      tex: String.raw`\begin{gathered} E = m\,c^2 \\[0.4em] = \tfrac{9.109 \cdot 10^{-31} \cdot 299\,792\,458^2}{1.602 \cdot 10^{-19}}\ \text{eV} \end{gathered}`,
      symbols: [
        { tex: "E", key: "positron_E", unit: "eV" },
        { tex: "m", key: "positron_m", unit: "kg" },
        { tex: "c", key: "positron_c", unit: "m/s" },
      ],
    },
    bent: {
      tex: String.raw`\delta = \frac{D}{4}\,\alpha \approx 0.0022\,D`,
      symbols: [
        { tex: String.raw`\delta`, key: "positron_delta", unit: "mm" },
        { tex: "D", key: "positron_D", unit: "mm" },
        { tex: String.raw`\alpha`, key: "positron_alpha", unit: "rad" },
      ],
    },
    direct: {
      tex: String.raw`\Delta x = \frac{c\,\Delta t}{2}, \qquad \Delta t = 26\ \text{ps}`,
      symbols: [
        { tex: String.raw`\Delta x`, key: "positron_dx", unit: "m" },
        { tex: "c", key: "positron_c", unit: "m/s" },
        { tex: String.raw`\Delta t`, key: "positron_dt", unit: "s" },
      ],
    },
    spread: {
      tex: String.raw`\Delta x = \frac{c\,\Delta t}{2}, \qquad \Delta t = 179\ \text{ps}`,
      symbols: [
        { tex: String.raw`\Delta x`, key: "positron_dx", unit: "m" },
        { tex: "c", key: "positron_c", unit: "m/s" },
        { tex: String.raw`\Delta t`, key: "positron_dt", unit: "s" },
      ],
    },
    hill: {
      tex: String.raw`b(r) = \frac{N}{\pi\,r} \ \Rightarrow\ \frac{b(r)}{b(2r)} = 2`,
      symbols: [
        { tex: "b", key: "positron_b", unit: "1/mm" },
        { tex: "N", key: "positron_N" },
        { tex: "r", key: "positron_r", unit: "mm" },
      ],
    },
    ring: {
      tex: String.raw`\begin{gathered} f = \frac{N}{\pi\,(r_2^2 - r_1^2)} \\[0.4em] = \frac{10^6}{\pi\,(64^2 - 32^2)} \end{gathered}`,
      symbols: [
        { tex: "f", key: "positron_f", unit: "1/mm²" },
        { tex: "N", key: "positron_N" },
        { tex: "r_1, r_2", key: "positron_r12", unit: "mm" },
      ],
    },
  },
  roche: {
    still: {
      tex: String.raw`d = R\left(\frac{2\rho_M}{\rho_m}\right)^{1/3}`,
      symbols: [
        { tex: "d", key: "roche_d", unit: "km" },
        { tex: "R", key: "roche_R", unit: "km" },
        { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
        { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
      ],
    },
    earth: {
      tex: String.raw`d = 2.455\,R\left(\frac{\rho_M}{\rho_m}\right)^{1/3}`,
      symbols: [
        { tex: "d", key: "roche_d", unit: "km" },
        { tex: "R", key: "roche_R", unit: "km" },
        { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
        { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
      ],
    },
    torn: {
      tex: String.raw`\mu_{\max} = \frac{4}{3}\,\frac{\rho_M}{\rho_m}\left(\frac{R}{d}\right)^3`,
      symbols: [
        { tex: String.raw`\mu_{\max}`, key: "roche_mu" },
        { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
        { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
        { tex: "R", key: "roche_R", unit: "km" },
        { tex: "d", key: "roche_d", unit: "km" },
      ],
    },
    stones: {
      tex: String.raw`3\left(\frac{r}{d}\right)^3 = \frac{m}{M} \;\Rightarrow\; d = R\left(\frac{3\rho_M}{\rho_m}\right)^{1/3}`,
      symbols: [
        { tex: "r", key: "roche_r", unit: "km" },
        { tex: "d", key: "roche_d", unit: "km" },
        { tex: "m, M", key: "roche_masses", unit: "kg" },
        { tex: "R", key: "roche_R", unit: "km" },
        { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
        { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
      ],
    },
    pan: {
      tex: String.raw`T = 2\pi\sqrt{\frac{d^3}{G M}}`,
      symbols: [
        { tex: "T", key: "roche_T", unit: "s" },
        { tex: "d", key: "roche_away", unit: "m" },
        { tex: "G", key: "roche_G", unit: "m³/(kg·s²)" },
        { tex: "M", key: "roche_planet", unit: "kg" },
      ],
    },
    ring: {
      tex: String.raw`N = \frac{1}{q_- - q_+}, \qquad q_\pm = \left(\frac{2}{1 \pm \varepsilon} - (1 \pm \varepsilon)^2\right)^{3/2}`,
      symbols: [
        { tex: "N", key: "roche_N" },
        { tex: String.raw`q_-, q_+`, key: "roche_q" },
        { tex: String.raw`\varepsilon`, key: "roche_eps" },
      ],
    },
  },
  nim: {
    sum: {
      tex: String.raw`X = 3 \oplus 4 \oplus 5`,
      symbols: [
        { tex: "X", key: "nim_X" },
        { tex: String.raw`\oplus`, key: "nim_xor" },
      ],
    },
    move: {
      tex: String.raw`z = 12 - (7 \oplus 5)`,
      symbols: [
        { tex: "z", key: "nim_z" },
        { tex: String.raw`\oplus`, key: "nim_xor" },
      ],
    },
    count: {
      tex: String.raw`S = \frac{(2^{n-1} - 1)(2^n - 1)}{3}`,
      symbols: [
        { tex: "S", key: "nim_S" },
        { tex: "n", key: "nim_n" },
      ],
    },
    trying: {
      tex: String.raw`V = \#\{(a, b, c) : a \oplus b \oplus c = 0\}`,
      symbols: [
        { tex: "V", key: "nim_V" },
        { tex: "a, b, c", key: "nim_abc" },
        { tex: String.raw`\oplus`, key: "nim_xor" },
      ],
    },
    misere: {
      tex: "z = m - 1",
      symbols: [
        { tex: "z", key: "nim_z" },
        { tex: "m", key: "nim_m" },
      ],
    },
    guess: {
      tex: String.raw`W = \frac{G}{Z} = \frac{1}{4}`,
      symbols: [
        { tex: "W", key: "nim_W" },
        { tex: "G", key: "nim_G" },
        { tex: "Z", key: "nim_Z" },
      ],
    },
  },
  codon: {
    chain: {
      tex: String.raw`m = \sum_{k=1}^{20} [\,a_k = b_k\,]`,
      symbols: [
        { tex: "m", key: "codon_m" },
        { tex: "a_k", key: "codon_a" },
        { tex: "b_k", key: "codon_b" },
      ],
    },
    sickle: {
      tex: String.raw`k = \left\lceil \tfrac{20}{3} \right\rceil - 1`,
      symbols: [{ tex: "k", key: "codon_k" }],
    },
    third: {
      tex: String.raw`q_3 = \frac{126}{61 \cdot 3}`,
      symbols: [{ tex: "q_3", key: "codon_q" }],
    },
    silent: {
      tex: String.raw`N_{=} = 8 \cdot 4 \cdot 3 + 12 \cdot 2 + 3 \cdot 2 + 4 + 4`,
      symbols: [{ tex: "N_{=}", key: "codon_N" }],
    },
    cost: {
      tex: String.raw`\Delta^2 = \frac{\sum_{i,j} N_{ij}\,(x_i - x_j)^2}{\sum_{i,j} N_{ij}}`,
      symbols: [
        { tex: String.raw`\Delta^2`, key: "codon_D" },
        { tex: "x_i", key: "codon_x" },
        { tex: "N_{ij}", key: "codon_Nij" },
      ],
    },
    dealt: {
      tex: String.raw`\overline{\Delta^2} = \frac{392}{526} \cdot \frac{1}{20 \cdot 19} \sum_{a \ne b} (x_a - x_b)^2`,
      symbols: [
        { tex: String.raw`\overline{\Delta^2}`, key: "codon_D" },
        { tex: "x_a", key: "codon_x" },
      ],
    },
  },
  transformer: {
    pole: {
      tex: String.raw`\frac{U_1}{U_2} = \frac{N_1}{N_2} = \frac{12\,000\ \text{V}}{240\ \text{V}} = 50`,
      symbols: [
        { tex: "U_1, U_2", key: "transformer_U12", unit: "V" },
        { tex: "N_1, N_2", key: "transformer_N12" },
      ],
    },
    currents: {
      tex: String.raw`\frac{I_1}{I_2} = \frac{N_2}{N_1} = \frac{1200}{600}`,
      symbols: [
        { tex: "I_1, I_2", key: "transformer_I12", unit: "A" },
        { tex: "N_1, N_2", key: "transformer_N12" },
      ],
    },
    seen: {
      tex: String.raw`P = \frac{U_1^2}{(N_1/N_2)^2\,R} = \frac{(6\ \text{V})^2}{250\ \Omega}`,
      symbols: [
        { tex: "P", key: "transformer_P", unit: "W" },
        { tex: "U_1", key: "transformer_U1", unit: "V" },
        { tex: "N_1, N_2", key: "transformer_N12" },
        { tex: "R", key: "transformer_R", unit: "Ω" },
      ],
    },
    emf: {
      tex: String.raw`\hat{\Phi} = \frac{U_1}{4.44\,f\,N_1} = \frac{6\ \text{V}}{4.44 \cdot 50\ \text{Hz} \cdot 600}`,
      symbols: [
        { tex: String.raw`\hat{\Phi}`, key: "transformer_Phi", unit: "Wb" },
        { tex: "U_1", key: "transformer_U1", unit: "V" },
        { tex: "f", key: "transformer_f", unit: "Hz" },
        { tex: "N_1", key: "transformer_N1" },
      ],
    },
    idle: {
      tex: String.raw`I_1 = \frac{U_1}{\sqrt{R_1^2 + (2\pi f L_1)^2}}, \quad L_1 = N_1^2\left(\frac{\mu_0\,A}{l/\mu_r + 2\,g} + \Lambda_s\right)`,
      symbols: [
        { tex: "I_1", key: "transformer_I1", unit: "A" },
        { tex: "U_1", key: "transformer_U1", unit: "V" },
        { tex: "R_1", key: "transformer_R1", unit: "Ω" },
        { tex: "f", key: "transformer_f", unit: "Hz" },
        { tex: "L_1", key: "transformer_L1", unit: "H" },
        { tex: "N_1", key: "transformer_N1" },
        { tex: String.raw`\mu_0`, key: "transformer_mu0", unit: "H/m" },
        { tex: "A", key: "transformer_A", unit: "m²" },
        { tex: "l", key: "transformer_l", unit: "m" },
        { tex: String.raw`\mu_r`, key: "transformer_mur" },
        { tex: "g", key: "transformer_g", unit: "m" },
        { tex: String.raw`\Lambda_s`, key: "transformer_Ls", unit: "H" },
      ],
    },
    flash: {
      tex: String.raw`\Delta i_1 = \frac{L_2\,u_1 + M\,u_2}{L_1 L_2 - M^2}\,\Delta t, \qquad \Delta i_2 = \frac{M\,u_1 + L_1\,u_2}{L_1 L_2 - M^2}\,\Delta t`,
      symbols: [
        { tex: "i_1, i_2", key: "transformer_i12", unit: "A" },
        { tex: "u_1, u_2", key: "transformer_u12", unit: "V" },
        { tex: "L_1, L_2", key: "transformer_L12", unit: "H" },
        { tex: "M", key: "transformer_M", unit: "H" },
        { tex: String.raw`\Delta t`, key: "transformer_dt", unit: "s" },
      ],
    },
  },
  descent: {
    limit: {
      tex: String.raw`\eta_{\max} = \frac{2}{\lambda} = \frac{2}{10}`,
      symbols: [
        { tex: String.raw`\eta_{\max}`, key: "descent_etamax" },
        { tex: String.raw`\lambda`, key: "descent_lambda" },
      ],
    },
    heavy: {
      tex: String.raw`\eta_{\max} = \frac{2 + 2\beta}{\lambda} = \frac{2 + 1.8}{10}`,
      symbols: [
        { tex: String.raw`\eta_{\max}`, key: "descent_etamax" },
        { tex: String.raw`\beta`, key: "descent_beta" },
        { tex: String.raw`\lambda`, key: "descent_lambda" },
      ],
    },
    best: {
      tex: String.raw`q = \frac{\kappa - 1}{\kappa + 1} = \frac{9}{11}, \qquad \kappa = \frac{\lambda_{\max}}{\lambda_{\min}}`,
      symbols: [
        { tex: "q", key: "descent_q" },
        { tex: String.raw`\kappa`, key: "descent_kappa" },
        { tex: String.raw`\lambda_{\max}, \lambda_{\min}`, key: "descent_lambdas" },
      ],
    },
    line: {
      tex: String.raw`b = \frac{N\sum h_i m_i - \sum h_i \sum m_i}{N\sum h_i^2 - \left(\sum h_i\right)^2} = 61.272\ \tfrac{\text{kg}}{\text{m}}`,
      symbols: [
        { tex: "b", key: "descent_b", unit: "kg/m" },
        { tex: "h_i", key: "descent_h", unit: "m" },
        { tex: "m_i", key: "descent_m", unit: "kg" },
        { tex: "N", key: "descent_N" },
      ],
    },
    left: {
      tex: String.raw`E = \frac{N - 2}{2N}\,s^2 = \frac{13}{30} \cdot 0.5762\ \text{kg}^2`,
      symbols: [
        { tex: "E", key: "descent_E", unit: "kg²" },
        { tex: "s^2", key: "descent_s", unit: "kg²" },
        { tex: "N", key: "descent_N" },
      ],
    },
    ten: {
      tex: String.raw`|x_{10}| = |x_0|\,(1 - \eta\lambda)^{10} = 3.5 \cdot 0.95^{10}`,
      symbols: [
        { tex: "x_{10}, x_0", key: "descent_x" },
        { tex: String.raw`\eta`, key: "descent_eta" },
        { tex: String.raw`\lambda`, key: "descent_lambda" },
      ],
    },
  },
  quartz: {
    chain: {
      tex: String.raw`f_n = \frac{f}{2^n}`,
      symbols: [
        { tex: "f_n", key: "quartz_fn", unit: "Hz" },
        { tex: "f", key: "quartz_f", unit: "Hz" },
        { tex: "n", key: "quartz_n" },
      ],
    },
    real_fork: {
      tex: String.raw`f = \frac{1.875104^2}{2\pi}\,\frac{a}{l^2}\,\sqrt{\frac{E}{12\,\rho}}`,
      symbols: [
        { tex: "f", key: "quartz_f", unit: "Hz" },
        { tex: "a", key: "quartz_a", unit: "m" },
        { tex: "l", key: "quartz_l", unit: "m" },
        { tex: "E", key: "quartz_E", unit: "Pa" },
        { tex: String.raw`\rho`, key: "quartz_rho", unit: "kg/m³" },
      ],
    },
    example: {
      tex: String.raw`\frac{\Delta f}{f_0} = \beta\,(T - T_0)^2`,
      symbols: [
        { tex: String.raw`\Delta f/f_0`, key: "quartz_rel" },
        { tex: String.raw`\beta`, key: "quartz_beta", unit: "1/K²" },
        { tex: "T", key: "quartz_T", unit: "°C" },
        { tex: "T_0", key: "quartz_T0", unit: "°C" },
      ],
    },
    year: {
      tex: String.raw`G = \beta\,(T - T_0)^2\,D`,
      symbols: [
        { tex: "G", key: "quartz_G", unit: "s" },
        { tex: String.raw`\beta`, key: "quartz_beta", unit: "1/K²" },
        { tex: "T", key: "quartz_T", unit: "°C" },
        { tex: "T_0", key: "quartz_T0", unit: "°C" },
        { tex: "D", key: "quartz_D", unit: "s" },
      ],
    },
    cold_month: {
      tex: String.raw`G = \beta\,(T - T_0)^2\,D`,
      symbols: [
        { tex: "G", key: "quartz_G", unit: "s" },
        { tex: String.raw`\beta`, key: "quartz_beta", unit: "1/K²" },
        { tex: "T", key: "quartz_T", unit: "°C" },
        { tex: "T_0", key: "quartz_T0", unit: "°C" },
        { tex: "D", key: "quartz_D", unit: "s" },
      ],
    },
    micron: {
      tex: String.raw`G = \left(\frac{l_0^2}{l^2} - 1\right) D`,
      symbols: [
        { tex: "G", key: "quartz_G", unit: "s" },
        { tex: "l_0", key: "quartz_l0", unit: "m" },
        { tex: "l", key: "quartz_l", unit: "m" },
        { tex: "D", key: "quartz_D", unit: "s" },
      ],
    },
  },
  oximeter: {
    swing: {
      tex: String.raw`\ln\frac{I_0}{I} = 2.303\,\varepsilon\,c\,d`,
      symbols: [
        { tex: String.raw`\ln\frac{I_0}{I}`, key: "oximeter_dip" },
        { tex: String.raw`\varepsilon`, key: "oximeter_eps", unit: "l/(mol·cm)" },
        { tex: "c", key: "oximeter_c", unit: "mol/l" },
        { tex: "d", key: "oximeter_d", unit: "cm" },
      ],
    },
    full: {
      tex: String.raw`R(S = 1) \approx 0.4`,
      symbols: [
        { tex: "R", key: "oximeter_R" },
        { tex: "S", key: "oximeter_S" },
      ],
    },
    even: {
      tex: String.raw`S \approx 1.08 - 0.23\,R`,
      symbols: [
        { tex: "S", key: "oximeter_S" },
        { tex: "R", key: "oximeter_R" },
      ],
    },
    dark: {
      tex: String.raw`S_p = 1.10 - 0.25\,R`,
      symbols: [
        { tex: "S_p", key: "oximeter_Sp" },
        { tex: "R", key: "oximeter_R" },
      ],
    },
    law: {
      tex: String.raw`S_p = \frac{\varepsilon_{0,660} - R\,\varepsilon_{0,940}}{\varepsilon_{0,660} - \varepsilon_{\mathrm{O_2},660} + R\,(\varepsilon_{\mathrm{O_2},940} - \varepsilon_{0,940})}`,
      symbols: [
        { tex: "S_p", key: "oximeter_Sp" },
        { tex: "R", key: "oximeter_R" },
        { tex: String.raw`\varepsilon_{\mathrm{O_2}}`, key: "oximeter_epsO2", unit: "l/(mol·cm)" },
        { tex: String.raw`\varepsilon_{0}`, key: "oximeter_eps0", unit: "l/(mol·cm)" },
      ],
    },
    veins: {
      tex: String.raw`S_b = S - 0.25\,v\,, \qquad S_p = 1.10 - 0.25\,R(S_b)`,
      symbols: [
        { tex: "S_b", key: "oximeter_Sb" },
        { tex: "S", key: "oximeter_S" },
        { tex: "v", key: "oximeter_v" },
        { tex: "S_p", key: "oximeter_Sp" },
        { tex: "R", key: "oximeter_R" },
      ],
    },
  },
  snowflake: {
    first: {
      tex: String.raw`w_1 = \beta + \frac{3}{12}\,\beta + \gamma`,
      symbols: [
        { tex: "w_1", key: "snowflake_w1" },
        { tex: String.raw`\beta`, key: "snowflake_beta" },
        { tex: String.raw`\gamma`, key: "snowflake_gamma" },
      ],
    },
    plate: {
      tex: String.raw`N = 1 + 3\,n\,(n + 1), \qquad n = \gamma\,t`,
      symbols: [
        { tex: "N", key: "snowflake_N" },
        { tex: "n", key: "snowflake_n" },
        { tex: String.raw`\gamma`, key: "snowflake_gamma" },
        { tex: "t", key: "snowflake_t" },
      ],
    },
    water: {
      tex: String.raw`\sum w = (1 - \beta) + \sum\,(\beta - u) + \gamma\,Z`,
      symbols: [
        { tex: "w", key: "snowflake_w" },
        { tex: String.raw`\beta`, key: "snowflake_beta" },
        { tex: "u", key: "snowflake_u" },
        { tex: String.raw`\gamma`, key: "snowflake_gamma" },
        { tex: "Z", key: "snowflake_Z" },
      ],
    },
    corner: {
      tex: String.raw`\frac{a_\mathrm{c}}{a_\mathrm{m}}, \qquad a = \tfrac{1}{12}\sum_{i=1}^{6} u_i`,
      symbols: [
        { tex: String.raw`a_\mathrm{c}`, key: "snowflake_ac" },
        { tex: String.raw`a_\mathrm{m}`, key: "snowflake_am" },
        { tex: "u_i", key: "snowflake_ui" },
      ],
    },
    alike: {
      tex: String.raw`g = \frac{N_6}{N}`,
      symbols: [
        { tex: "g", key: "snowflake_g" },
        { tex: "N_6", key: "snowflake_N6" },
        { tex: "N", key: "snowflake_N" },
      ],
    },
  },
  siphon: {
    free: {
      tex: String.raw`v_0 = \sqrt{2\,g\,h}`,
      symbols: [
        { tex: "v_0", key: "siphon_v0", unit: "m/s" },
        { tex: "g", key: "siphon_g", unit: "m/s²" },
        { tex: "h", key: "siphon_h", unit: "m" },
      ],
    },
    metered: {
      tex: String.raw`\begin{gathered} Q = \frac{\pi D^2}{4}\,v, \\[0.4em] g\,h = \frac{v^2}{2}\left(1 + f\,\frac{L}{D}\right) \end{gathered}`,
      symbols: [
        { tex: "Q", key: "siphon_Q", unit: "m³/s" },
        { tex: "D", key: "siphon_D", unit: "m" },
        { tex: "v", key: "siphon_v", unit: "m/s" },
        { tex: "g", key: "siphon_g", unit: "m/s²" },
        { tex: "h", key: "siphon_h", unit: "m" },
        { tex: "f", key: "siphon_f" },
        { tex: "L", key: "siphon_L", unit: "m" },
      ],
    },
    highest: {
      tex: String.raw`H_{\max} = \frac{p_0 - p_v}{\rho\,g}`,
      symbols: [
        { tex: String.raw`H_{\max}`, key: "siphon_Hmax", unit: "m" },
        { tex: "p_0", key: "siphon_p0", unit: "Pa" },
        { tex: "p_v", key: "siphon_pv", unit: "Pa" },
        { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
        { tex: "g", key: "siphon_g", unit: "m/s²" },
      ],
    },
    waterfall: {
      tex: String.raw`\begin{gathered} p_0(z) = p_v + \rho\,g\,H \\[0.4em] {} + \frac{\rho\,v^2}{2}\left(1 + f\,\frac{L_1}{D}\right) \end{gathered}`,
      symbols: [
        { tex: "p_0", key: "siphon_p0", unit: "Pa" },
        { tex: "z", key: "siphon_z", unit: "m" },
        { tex: "p_v", key: "siphon_pv", unit: "Pa" },
        { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
        { tex: "g", key: "siphon_g", unit: "m/s²" },
        { tex: "H", key: "siphon_H", unit: "m" },
        { tex: "v", key: "siphon_v", unit: "m/s" },
        { tex: "f", key: "siphon_f" },
        { tex: "L_1", key: "siphon_L1", unit: "m" },
        { tex: "D", key: "siphon_D", unit: "m" },
      ],
    },
    parts: {
      tex: String.raw`p_0(z) = p_v + \rho\,g\,H`,
      symbols: [
        { tex: "p_0", key: "siphon_p0", unit: "Pa" },
        { tex: "z", key: "siphon_z", unit: "m" },
        { tex: "p_v", key: "siphon_pv", unit: "Pa" },
        { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
        { tex: "g", key: "siphon_g", unit: "m/s²" },
        { tex: "H", key: "siphon_H", unit: "m" },
      ],
    },
    smooth: {
      tex: String.raw`v = \frac{\rho\,g\,h\,D^2}{32\,\eta\,L}`,
      symbols: [
        { tex: "v", key: "siphon_v", unit: "m/s" },
        { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
        { tex: "g", key: "siphon_g", unit: "m/s²" },
        { tex: "h", key: "siphon_h", unit: "m" },
        { tex: "D", key: "siphon_D", unit: "m" },
        { tex: String.raw`\eta`, key: "siphon_eta", unit: "Pa·s" },
        { tex: "L", key: "siphon_L", unit: "m" },
      ],
    },
  },
  telescope: {
    forty: {
      tex: String.raw`M = -\frac{f_1}{f_2}`,
      symbols: [
        { tex: "M", key: "telescope_M" },
        { tex: "f_1", key: "telescope_f1", unit: "mm" },
        { tex: "f_2", key: "telescope_f2", unit: "mm" },
      ],
    },
    moon: {
      tex: String.raw`\beta = |M|\,\alpha`,
      symbols: [
        { tex: String.raw`\beta`, key: "telescope_beta", unit: "°" },
        { tex: "M", key: "telescope_M" },
        { tex: String.raw`\alpha`, key: "telescope_alpha", unit: "°" },
      ],
    },
    binoculars: {
      tex: String.raw`d = \frac{D}{|M|}`,
      symbols: [
        { tex: "d", key: "telescope_d", unit: "mm" },
        { tex: "D", key: "telescope_D", unit: "mm" },
        { tex: "M", key: "telescope_M" },
      ],
    },
    rayleigh: {
      tex: String.raw`\theta = 1.22\,\frac{\lambda}{D} \cdot 206\,265''`,
      symbols: [
        { tex: String.raw`\theta`, key: "telescope_theta", unit: "″" },
        { tex: String.raw`\lambda`, key: "telescope_lambda", unit: "m" },
        { tex: "D", key: "telescope_D", unit: "m" },
      ],
    },
    empty: {
      tex: String.raw`M_{\max} = 2\,D`,
      symbols: [
        { tex: String.raw`M_{\max}`, key: "telescope_Mmax" },
        { tex: "D", key: "telescope_D", unit: "mm" },
      ],
    },
    keyhole: {
      tex: String.raw`\varphi = \frac{p}{L}, \qquad L = f_1 - |f_2|`,
      symbols: [
        { tex: String.raw`\varphi`, key: "telescope_phi", unit: "rad" },
        { tex: "p", key: "telescope_p", unit: "mm" },
        { tex: "L", key: "telescope_L", unit: "mm" },
        { tex: "f_1", key: "telescope_f1", unit: "mm" },
        { tex: "f_2", key: "telescope_f2", unit: "mm" },
      ],
    },
  },
  mobius: {
    middle: {
      tex: String.raw`h = 2\,|U| = 2 \cdot 2`,
      symbols: [
        { tex: "h", key: "mobius_h" },
        { tex: "U", key: "mobius_U" },
      ],
    },
    third: {
      tex: String.raw`\ell = 2L = 2 \cdot 40\ \text{cm}`,
      symbols: [
        { tex: String.raw`\ell`, key: "mobius_l", unit: "cm" },
        { tex: "L", key: "mobius_L", unit: "cm" },
      ],
    },
    rings: {
      tex: "N = 2",
      symbols: [{ tex: "N", key: "mobius_N" }],
    },
    edge: {
      tex: String.raw`E = 2L = 2 \cdot 40\ \text{cm}`,
      symbols: [
        { tex: "E", key: "mobius_E", unit: "cm" },
        { tex: "L", key: "mobius_L", unit: "cm" },
      ],
    },
    surface: {
      tex: String.raw`r = \frac{L}{2\pi} + \frac{B}{2}\cos 60^\circ`,
      symbols: [
        { tex: "r", key: "mobius_r", unit: "cm" },
        { tex: "L", key: "mobius_L", unit: "cm" },
        { tex: "B", key: "mobius_B", unit: "cm" },
      ],
    },
    shortest: {
      tex: String.raw`L_\text{min} = \sqrt3\,B = \sqrt3 \cdot 5\ \text{cm}`,
      symbols: [
        { tex: String.raw`L_\text{min}`, key: "mobius_Lmin", unit: "cm" },
        { tex: "B", key: "mobius_B", unit: "cm" },
      ],
    },
  },
  thermos: {
    silver: {
      tex: String.raw`P_S = A\,\sigma\,\frac{T^4 - T_w^4}{2/\varepsilon - 1} = 0.0500 \cdot \sigma \cdot \frac{368.15^4 - 293.78^4}{99}`,
      symbols: [
        { tex: "P_S", key: "thermos_PS", unit: "W" },
        { tex: "A", key: "thermos_A", unit: "m²" },
        { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
        { tex: "T", key: "thermos_T", unit: "K" },
        { tex: "T_w", key: "thermos_Tw", unit: "K" },
        { tex: String.raw`\varepsilon`, key: "thermos_eps" },
      ],
    },
    glass: {
      tex: String.raw`P_S = A\,\sigma\,\frac{T^4 - T_w^4}{2/\varepsilon - 1} = 0.0500 \cdot \sigma \cdot \frac{368.15^4 - 326.39^4}{1.198}`,
      symbols: [
        { tex: "P_S", key: "thermos_PS", unit: "W" },
        { tex: "A", key: "thermos_A", unit: "m²" },
        { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
        { tex: "T", key: "thermos_T", unit: "K" },
        { tex: "T_w", key: "thermos_Tw", unit: "K" },
        { tex: String.raw`\varepsilon`, key: "thermos_eps" },
      ],
    },
    thin: {
      tex: String.raw`\frac{k}{k_0} = \frac{1}{1 + C\,T_L/(p\,d)}`,
      symbols: [
        { tex: "k", key: "thermos_k", unit: "W/(m·K)" },
        { tex: "k_0", key: "thermos_k0", unit: "W/(m·K)" },
        { tex: "C", key: "thermos_C", unit: "m·K/N" },
        { tex: "T_L", key: "thermos_TL", unit: "K" },
        { tex: "p", key: "thermos_p", unit: "Pa" },
        { tex: "d", key: "thermos_d", unit: "m" },
      ],
    },
    promise: {
      tex: String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = -(P_L + P_S + P_H)`,
      symbols: [
        { tex: "m", key: "thermos_m", unit: "kg" },
        { tex: "c", key: "thermos_c", unit: "J/(kg·K)" },
        { tex: "T", key: "thermos_T", unit: "K" },
        { tex: "t", key: "thermos_t", unit: "s" },
        { tex: "P_L", key: "thermos_PL", unit: "W" },
        { tex: "P_S", key: "thermos_PS", unit: "W" },
        { tex: "P_H", key: "thermos_PH", unit: "W" },
      ],
    },
    cold: {
      tex: String.raw`T = T_a + (T_0 - T_a)\,e^{-K\,t/(m\,c)}, \quad K = G + \frac{4\,A\,\sigma\,\bar T^3}{2/\varepsilon - 1}`,
      symbols: [
        { tex: "T", key: "thermos_T", unit: "K" },
        { tex: "T_a", key: "thermos_Ta", unit: "K" },
        { tex: "T_0", key: "thermos_T0", unit: "K" },
        { tex: "t", key: "thermos_t", unit: "s" },
        { tex: "m", key: "thermos_m", unit: "kg" },
        { tex: "c", key: "thermos_c", unit: "J/(kg·K)" },
        { tex: "K", key: "thermos_K", unit: "W/K" },
        { tex: "G", key: "thermos_G", unit: "W/K" },
        { tex: "A", key: "thermos_A", unit: "m²" },
        { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
        { tex: String.raw`\bar T`, key: "thermos_Tm", unit: "K" },
        { tex: String.raw`\varepsilon`, key: "thermos_eps" },
      ],
    },
    day: {
      tex: String.raw`T = T_a + (T_0 - T_a)\,e^{-K\,t/(m\,c)}, \quad K = G + \frac{4\,A\,\sigma\,\bar T^3}{2/\varepsilon - 1}`,
      symbols: [
        { tex: "T", key: "thermos_T", unit: "K" },
        { tex: "T_a", key: "thermos_Ta", unit: "K" },
        { tex: "T_0", key: "thermos_T0", unit: "K" },
        { tex: "t", key: "thermos_t", unit: "s" },
        { tex: "m", key: "thermos_m", unit: "kg" },
        { tex: "c", key: "thermos_c", unit: "J/(kg·K)" },
        { tex: "K", key: "thermos_K", unit: "W/K" },
        { tex: "G", key: "thermos_G", unit: "W/K" },
        { tex: "A", key: "thermos_A", unit: "m²" },
        { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
        { tex: String.raw`\bar T`, key: "thermos_Tm", unit: "K" },
        { tex: String.raw`\varepsilon`, key: "thermos_eps" },
      ],
    },
  },
  regression: {
    tenth_back: {
      tex: String.raw`E = m + r\,(x - m) = 80 + 0.9 \cdot (100 - 80)`,
      symbols: [
        { tex: "E", key: "regression_E" },
        { tex: "m", key: "regression_m" },
        { tex: "r", key: "regression_r" },
        { tex: "x", key: "regression_x" },
      ],
    },
    guessing: {
      tex: String.raw`E = m + 0 \cdot (x - m) = m = 50`,
      symbols: [
        { tex: "E", key: "regression_E" },
        { tex: "m", key: "regression_m" },
        { tex: "x", key: "regression_x" },
      ],
    },
    best_tenth: {
      tex: String.raw`M = m + \sigma\,\frac{\varphi(\alpha)}{p} = 50 + 10 \cdot \frac{\varphi(1.2816)}{0.1}`,
      symbols: [
        { tex: "M", key: "regression_M" },
        { tex: "m", key: "regression_m" },
        { tex: String.raw`\sigma`, key: "regression_sigma" },
        { tex: String.raw`\varphi`, key: "regression_phi" },
        { tex: String.raw`\alpha`, key: "regression_alpha" },
        { tex: "p", key: "regression_p" },
      ],
    },
    fifty: {
      tex: String.raw`\Delta = (1 - r)\,\sigma\,\frac{\varphi(\alpha)}{p} = 0.5 \cdot 10 \cdot \frac{\varphi(1.6449)}{0.05}`,
      symbols: [
        { tex: String.raw`\Delta`, key: "regression_delta" },
        { tex: "r", key: "regression_r" },
        { tex: String.raw`\sigma`, key: "regression_sigma" },
        { tex: String.raw`\varphi`, key: "regression_phi" },
        { tex: String.raw`\alpha`, key: "regression_alpha" },
        { tex: "p", key: "regression_p" },
      ],
    },
    children: {
      tex: String.raw`b = \frac{\sum n\,(e - \bar e)(k - \bar k)}{\sum n\,(e - \bar e)^2}`,
      symbols: [
        { tex: "b", key: "regression_b", unit: "cm/cm" },
        { tex: "n", key: "regression_n" },
        { tex: "e", key: "regression_e", unit: "cm" },
        { tex: "k", key: "regression_k", unit: "cm" },
        { tex: String.raw`\bar e, \bar k`, key: "regression_bar", unit: "cm" },
      ],
    },
    parents: {
      tex: String.raw`b' = \frac{\sum n\,(e - \bar e)(k - \bar k)}{\sum n\,(k - \bar k)^2}`,
      symbols: [
        { tex: "b'", key: "regression_bp", unit: "cm/cm" },
        { tex: "n", key: "regression_n" },
        { tex: "e", key: "regression_e", unit: "cm" },
        { tex: "k", key: "regression_k", unit: "cm" },
        { tex: String.raw`\bar e, \bar k`, key: "regression_bar", unit: "cm" },
      ],
    },
  },
};
