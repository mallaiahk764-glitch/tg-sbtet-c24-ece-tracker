'use strict';

/* U-ECKD Stage 3 Inventory — CAT-041 through CAT-050 (~260 genuinely distinct circuits)
 * Tuple: [subIdx(1-5), title, topology, diff(1-5), formula, altNames, function, flags]
 */

module.exports = {
  'CAT-041': [
    // 1: Distributed Matching & Stubs
    [1, 'Quarter-Wave Impedance Transformer', 'matching_l', 3, 'Z_T = √(Z0 · ZL)', 'λ/4 microstrip match', 'Matches real load impedances cleanly along a quarter-wavelength transmission line.', 'rf'],
    [1, 'Single-Stub Shunt Microstrip Matcher', '', 3, 'Zero reflection @ design f0', 'Smith-chart stub match', 'Cancels load susceptance via open or shorted shunt stub placed at exact distance d.', 'rf'],
    [1, 'Double-Stub Broadband Matching Tuner', '', 4, 'Two stubs spaced λ/8 or 3λ/8', 'Fixed-spacing tuner', 'Matches variable antenna impedances continuously without moving physical stub taps.', 'rf'],
    [1, 'Klopfenstein Tapered Transmission Line', '', 5, 'Optimal Chebyshev taper', 'Ultra-wideband match', 'Transforms impedance smoothly across multi-octave microwave bands in minimal length.', 'rf'],
    [1, 'Radial Bias Stub DC-Isolation Network', 'bias_tee', 4, 'Wideband virtual RF short', 'Butterfly RF bias choke', 'Provides low-impedance RF ground across octave bandwidths for MMIC bias feeds.', 'rf'],
    // 2: Microwave Filters & Resonators
    [2, 'Coupled-Line Microstrip Bandpass Filter', '', 4, 'Even/odd mode Z0e, Z0o', 'Edge-coupled PCB BPF', 'Realizes compact GHz bandpass selectivity directly on low-loss RF PCB laminate.', 'rf'],
    [2, 'Hairpin Folded-Resonator Microwave BPF', '', 4, 'U-shaped λ/2 resonators', 'Compact planar BPF', 'Folds coupled-line segments into compact U-shapes cutting board length roughly in half.', 'rf'],
    [2, 'Interdigital / Combline Microwave Filter', '', 4, 'Quarter-wave grounded bars', 'Wideband cavity/PCB BPF', 'High-power compact filters common in cellular base stations and radar front-ends.', 'rf'],
    [2, 'Stepped-Impedance Low-Pass Microstrip Filter', 'emc_pi_filter', 3, 'High-Z (L) / Low-Z (C) lines', 'Stubless planar LPF', 'Implements compact harmonic-blocking low-pass filters purely with line width changes.', 'rf'],
    [2, 'Dielectric Resonator (DRO) Cavity Filter', '', 5, 'Q_u > 5,000–20,000', 'Puck microwave resonator', 'Ultra-low-loss compact ceramic cavity filter/oscillator stabilizer up to 40 GHz.', 'rf'],
    // 3: Couplers, Hybrids & Ferrites
    [3, 'Branch-Line 90° Quadrature Hybrid Coupler', '', 4, 'Z0/√2 series, Z0 shunt', '3 dB 90° microstrip hybrid', 'Splits signal equally with exact 90° phase shift for balanced amps and I/Q mixers.', 'rf'],
    [3, 'Rat-Race (180° Ring) Hybrid Coupler', '', 4, '1.5 λ circumference ring', 'Sum/difference RF hybrid', 'Generates simultaneous in-phase Σ and anti-phase Δ outputs for monopulse/mixers.', 'rf'],
    [3, 'Lange Interdigitated Octave 90° Coupler', '', 5, 'Wire-bonded 4-finger strip', 'Wideband MMIC coupler', 'Achieves tight 3 dB octave-wide quadrature coupling in balanced GaAs/GaN PAs.', 'rf'],
    [3, 'N-Way Wilkinson Equal/Unequal Divider', '', 3, 'λ/4 legs + isolation R', 'Planar RF combiner', 'Combines or splits RF channels symmetrically with high port-to-port isolation.', 'rf'],
    [3, 'Ferrite Y-Junction Circulator / Isolator', '', 4, 'Non-reciprocal S21 ≠ S12', 'Magnetic RF isolator', 'Protects expensive RF power amplifiers from high-VSWR reflected antenna loads.', 'rf'],
    // 4: Phased Arrays & Beamforming
    [4, 'Vector-Modulator Active Phase Shifter', '', 5, 'w = I + jQ gain weighting', '5G/radar beamformer IC', 'Steers RF beam angle smoothly across 360° using orthogonal weighted I/Q paths.', 'rf'],
    [4, 'Switched-Line Digital Phase Shifter (5/6-Bit)', '', 4, 'ΔL sets 5.625°..180°', 'PIN/FET delay shifter', 'Steers phased-array antennas discretely with stable amplitude across states.', 'rf'],
    [4, 'Active Electronically Scanned T/R Module', 'comm_block', 5, 'PA + LNA + PS + ATT + SW', 'AESA array tile', 'Integrates transmit, receive, amplitude taper, and phase steering per antenna element.', 'rf'],
    [4, 'Rotman Lens Passive Multi-Beamformer', '', 5, 'True-time-delay PCB lens', 'Squint-free wideband beam', 'Forms multiple simultaneous steerable beams across wide GHz spans without active chips.', 'rf'],
    // 5: Waveguide & mmWave Stages
    [5, 'Microstrip-to-Waveguide Probe Transition', '', 4, 'λ/4 E-field launch pin', 'WR-guide PCB launcher', 'Couples planar mmWave PCB traces cleanly into low-loss rectangular metal waveguide.', 'rf'],
    [5, 'E-Plane / Iris-Coupled Waveguide Filter', '', 5, 'Handles kW peak @ low loss', 'Satellite waveguide BPF', 'Ultra-high-Q metal cavity filter withstanding megawatt radar pulses.', 'rf'],
    [5, 'SPDT Waveguide / PIN Millimeter Switch', '', 4, 'Low IL up to 90+ GHz', 'mmWave front-end switch', 'Steers high-frequency transceiver bands cleanly with >30 dB isolation.', 'rf'],
    [5, 'RF Varactor Electronic Antenna Tuner', 'matching_l', 3, 'Closed-loop VSWR trim', 'Auto-tuned handset ant.', 'Re-tunes compact mobile/IoT antennas live across cellular bands and hand proximity.', 'rf'],
    [5, 'SIW (Substrate Integrated Waveguide) Cavity', '', 5, 'Via-fence PCB waveguide', 'Low-cost mmWave guide', 'Emulates rectangular metal waveguide inside ordinary multilayer PCB fabrication.', 'rf'],
    [5, 'Gunn / IMPATT Millimeter Harmonic Multiplier', '', 5, 'Doubles/triples to >100 GHz', 'Sub-THz source chain', 'Generates coherent millimeter and terahertz local-oscillator tones from X/Ka drives.', 'rf'],
    [5, 'Orthomode Transducer (OMT) Polarization Split', '', 5, 'Separates H and V polarities', 'Satcom dual-pol feed', 'Combines orthogonal TX and RX beams cleanly inside one shared parabolic dish feed.', 'rf']
  ],

  'CAT-042': [
    // 1: Pulsed Radar Hardware
    [1, 'Pulsed Radar High-Power Modulator', 'hv_marx', 5, 'D = τ · PRF, P_avg = P_t·D', 'Magnetron/klystron pulser', 'Fires microsecond megawatt DC pulses to excite radar transmitter tubes cleanly.', 'hv,rf'],
    [1, 'Branch-Type T/R & ATR Radar Duplexer', 'comm_block', 4, 'λ/4 gas/PIN isolation', 'Shared-dish switch', 'Protects microvolt receiver LNA during megawatt transmit pulse on identical antenna.', 'rf'],
    [1, 'STC (Sensitivity Time Control) Ramp Amp', 'opamp_integrator', 4, 'Gain ∝ R⁴ post-pulse', 'Close-clutter attenuator', 'Ramps receiver gain up over echo delay so nearby buildings never saturate the LNA.', 'rf'],
    [1, 'CFAR (Constant False Alarm Rate) Detector', 'dsp_filter_block', 5, 'Adaptive cell-avg threshold', 'Noise-tracking radar det.', 'Maintains steady false-alarm rate automatically amidst shifting sea/rain clutter.', 'rf'],
    [1, 'MTI Delay-Line Clutter Canceler', 'dsp_filter_block', 4, 'y[n] = x[n] − x[n−1]', 'Doppler stationary cancel', 'Subtracts consecutive echo sweeps so fixed hills cancel out while moving aircraft pop.', 'rf'],
    [1, 'A-Scope / PPI Radar Sweep Deflection Gen', 'opamp_integrator', 3, 'R = c·t / 2, θ = azimuth', 'Polar range sweep', 'Synchronizes linear timebase ramps and sin/cos bearing coils to plot target echoes.', ''],
    // 2: FMCW & Automotive Radar
    [2, 'FMCW Fast-Chirp PLL Synthesizer', 'pll_block', 5, 'ΔR = c / (2·BW)', '77 GHz chirp generator', 'Sweeps RF carrier linearly across 1–4 GHz to resolve centimeter target range.', 'rf'],
    [2, 'FMCW Deramp / Dechirp Beat-Note Mixer', 'rf_mixer_dbm', 5, 'f_beat = (2R/c)·slope', 'Range-to-freq mixer', 'Mixes delayed echo against live transmit chirp converting range straight to kHz/MHz.', 'rf'],
    [2, 'FMCW Baseband HPF + Anti-Alias IF Strip', 'sallen_key', 4, 'Blocks close-bumper leakage', 'Automotive radar AFE', 'Attenuates strong TX-RX direct coupling while passing distant weak target beat tones.', 'rf'],
    [2, 'TDM-MIMO Radar Virtual-Array TX Switch', 'comm_block', 5, 'Toggles N_tx × N_rx beams', 'High-res angle radar', 'Synthesizes large virtual antenna aperture cheaply using rapid transmit multiplexing.', 'rf'],
    // 3: GNSS / GPS / NavIC Front-Ends
    [3, 'Active GNSS L1/L2/L5 Ceramic Patch LNA', 'rf_lna', 3, 'NF < 1 dB + SAW select', 'GPS/NavIC antenna amp', 'Boosts ultra-weak −130 dBm satellite spreads before coax loss destroys SNR.', 'rf'],
    [3, 'GNSS Active Antenna Bias-Tee & Current Sense', 'bias_tee', 2, 'Detects open/short coax', 'Roof antenna feed guard', 'Supplies 3.3–5 V phantom DC over coax while alerting receiver to cut cables.', 'rf'],
    [3, 'Dual-Band GNSS Preselector SAW + Diplexer', 'emc_pi_filter', 4, 'Rejects cellular blockers', 'Multi-constellation AFE', 'Splits L1 and L2/L5 bands cleanly immune to adjacent LTE/Wi-Fi transmitters.', 'rf'],
    [3, '1PPS Disciplined Precision Timing Buffer', 'pll_block', 4, 'Jitter < 10 ns UTC lock', 'GPSDO clock reference', 'Locks local OCXO tightly to GNSS atomic satellite ticks for telecom/lab timing.', ''],
    // 4: Inertial & Acoustic Nav
    [4, 'Fiber-Optic Gyroscope (FOG) Sagnac Readout', 'fiber_pin_tia', 5, 'Δφ = 2πLDΩ / (λc)', 'Closed-loop optical gyro', 'Measures rotation rate drift-free via counter-propagating laser phase shift.', 'laser'],
    [4, 'Fluxgate Three-Axis Magnetometer Drive/Demod', 'rf_demodulator', 4, '2nd-harmonic core detect', 'Precision heading compass', 'Measures sub-nanotesla geomagnetic vector cleanly unaffected by MEMS bias drift.', ''],
    [4, 'Doppler Velocity Log (DVL) Sonar Transceiver', 'comm_block', 4, 'Janus 4-beam acoustic shift', 'Subsea AUV speedometer', 'Tracks seabed Doppler shift across four angled beams for GPS-denied navigation.', ''],
    [4, 'Laser Altimeter / Airborne LiDAR Timing AFE', 'fiber_pin_tia', 5, 'Time-walk CFD discriminator', 'Terrain rangefinder', 'Measures sub-meter elevation across varying tree/ground reflectance strengths.', 'laser'],
    // 5: Direction Finding & Altimetry
    [5, 'Monopulse Sum-Difference Hybrid Comparator', '', 5, 'Az/El err from 1 single pulse', 'Precision tracking radar', 'Measures exact boresight angle offset within a single radar pulse eliminating glint.', 'rf'],
    [5, 'Watson-Watt Crossed-Loop DF Receiver', 'rf_demodulator', 4, 'atan(V_NS / V_EW) bearing', 'Radio direction finder', 'Determines incoming transmitter azimuth immediately from orthogonal loop amplitudes.', 'rf'],
    [5, 'FMCW Radio Altimeter Low-Altitude Loop', 'comm_block', 4, '4.2–4.4 GHz terrain height', 'Aircraft flare altimeter', 'Reads exact height above runway reliably through dense fog and snow.', 'rf'],
    [5, 'ILS / VOR Aviation Navigation Receiver AFE', 'rf_demodulator', 4, '90/150 Hz depth-mod ratio', 'Instrument landing rx', 'Compares paired tone depths cleanly to guide aircraft centerline and glide slope.', 'rf'],
    [5, 'Pseudo-Doppler VHF Direction-Finding Array', 'comm_block', 4, 'Commutates 4-dipole ring', 'Low-cost radio DF', 'Creates artificial cyclic FM Doppler tone whose phase equals transmitter bearing.', 'rf'],
    [5, 'Passive Radar Cross-Correlator Front-End', 'comm_block', 5, 'Ref + surveillance dual rx', 'Illuminator-of-opportunity', 'Detects stealth/quiet aircraft exploiting ambient FM/DVB broadcast transmissions.', 'rf']
  ],

  'CAT-043': [
    // 1: Optical Transmitter Drivers
    [1, 'High-Speed VCSEL / DFB Laser Modulator Driver', 'bjt_diff_pair', 4, 'I_bias + I_mod differential', '10–56G laser driver', 'Modulates optical power cleanly above lasing threshold with minimal rise-time chirp.', 'laser'],
    [1, 'Mach-Zehnder Modulator (MZM) RF + Bias Driver', 'bias_tee', 5, 'V_π quadrature auto-bias', 'Long-haul 100G+ modulator', 'External electro-optic intensity modulator eliminating direct-laser wavelength chirp.', 'laser'],
    [1, 'Laser Extinction-Ratio & APC Dual Loop', 'tia_opamp', 4, 'Locks average P & ER', 'Stabilized fiber TX', 'Prevents temperature swings from collapsing optical eye opening over years.', 'laser'],
    [1, 'Burst-Mode OLT/ONU PON Laser Driver', 'mosfet_switch', 4, 'ns turn-on / zero tail off', 'FTTH GPON/XGS-PON TX', 'Turns fiber TX completely dark outside assigned TDMA slot so users never collide.', 'laser'],
    [1, 'LED POF (Plastic Optical Fiber) Driver', 'bjt_relay_driver', 2, '650 nm visible red link', 'Industrial/car MOST link', 'Drives rugged large-core polymer fiber cleanly for EMI-immune short control buses.', ''],
    // 2: Optical Receiver Front-Ends
    [2, 'Fiber-Optic PIN Photodiode + TIA Receiver', 'fiber_pin_tia', 3, 'Vout = −I_pd · Z_T', 'Core optical receiver', 'Converts microwatt fiber pulses cleanly into low-noise broadband differential voltages.', 'txt'],
    [2, 'APD High-Sensitivity Long-Haul Receiver', 'fiber_pin_tia', 4, 'M = 10–100× internal gain', '40–80 km metro RX', 'Adds avalanche gain and temp-tracked HV bias to stretch link budget by 8–12 dB.', 'hv'],
    [2, 'Post-TIA Limiting Amplifier (LA) Slicer', 'bjt_diff_pair', 4, 'Flat rail swing over 30 dB', 'Optical CDR slicer', 'Amplifies weak mV TIA swings into crisp fixed-amplitude CML bits for clock recovery.', ''],
    [2, 'Optical RSSI Linear Current-Mirror Monitor', 'bjt_current_mirror', 3, 'Reports received dBm live', 'DDM fiber diagnostics', 'Mirrors tiny average photocurrent proportionally to track fiber bends and aging.', ''],
    [2, 'Burst-Mode Fast-AGC PON Optical Receiver', 'fiber_pin_tia', 5, 'Settles < 100 ns per frame', 'FTTH central-office RX', 'Re-centers DC threshold instantly between loud nearby and faint distant homes.', ''],
    // 3: Transceiver & Plug Modules
    [3, 'SFP+ / QSFP DDM/DOM I2C Telemetry Monitor', 'bus_i2c_pullup', 3, 'Temp / Vcc / I_tx / P_rx', 'Optical health interface', 'Exposes real-time optical diagnostics safely via standardized 2-wire SFF-8472 map.', ''],
    [3, 'Class-1 Laser Eye-Safety Interlock & TX_DIS', 'logic_debounce', 3, 'Shuts laser < 1 ms on pull', 'Optical fault shutdown', 'Forces emitted milliwatts dark immediately on connector unplug or bias runaway.', 'laser'],
    [3, 'Fiber-Optic Analog Isolation Transmitter/Rx', 'fiber_pin_tia', 3, 'DC–MHz EMI-free probe', 'HV bench isolation link', 'Carries precision analog waveforms safely across MV substation switchyards.', ''],
    [3, 'PAM4 Linear Optical Modulator/TIA Driver', '', 5, 'Linear AGC (no limiter)', '400G/800G DR4/FR4 link', 'Preserves 4-level eye linearity end-to-end replacing binary limiting slicing.', 'laser'],
    // 4: Amplifiers & WDM Control
    [4, 'EDFA (Erbium-Doped Fiber Amp) 980/1480 Pump', 'howland_ccs', 5, 'Constant optical gain clamp', 'All-optical C-band amp', 'Boosts multi-wavelength DWDM channels simultaneously without O-E-O conversion.', 'laser'],
    [4, 'VOA (Variable Optical Attenuator) Control', 'howland_ccs', 4, 'Balances WDM channel power', 'MEMS/thermo-optic VOA', 'Equalizes per-channel optical tilt across cascaded metro fiber spans.', ''],
    [4, 'Wavelength-Locker Etalon Feedback PID', 'pid_control_block', 5, 'Locks λ to ITU 50 GHz grid', 'DWDM laser stabilizer', 'Splits tiny beam across optical etalon locking laser drift under ±1 pm.', 'laser'],
    [4, 'Raman Pump Laser Fiber-Break Auto-Shutdown', 'opamp_comparator', 5, 'ALS drops watt pump fast', 'High-power fiber safety', 'Senses connector disconnect reflex and kills multi-watt pump instantly before burns.', 'laser,hv'],
    // 5: Coherent & Specialty Fiber
    [5, 'Dual-Polarization IQ Coherent Optical RX', '', 5, '90° hybrid + 4× balanced TIA', '100G–1.2T subsea optic', 'Extracts phase, amplitude, and polarization across 4 balanced detectors per symbol.', 'laser'],
    [5, 'OTDR Pulsed-Laser & Gated APD Front-End', 'fiber_pin_tia', 5, 'Rayleigh backscatter plot', 'Fiber fault locator', 'Maps splices, bends, and breaks to meter resolution across 100+ km buried glass.', 'laser,hv'],
    [5, 'Fiber Bragg Grating (FBG) Interrogator AFE', 'tia_opamp', 5, 'Tracks Δλ from strain/temp', 'Structural bridge sensor', 'Reads multiplexed optical-reflection notches unaffected by lightning or HV noise.', ''],
    [5, 'Power-over-Fiber (PoF) Photovoltaic RX', 'solar_mppt_block', 4, 'Laser→GaAs cell→isolated DC', 'HV probe power feed', 'Powers floating high-voltage current probes purely through dielectric glass fiber.', 'laser,hv'],
    [5, 'Single-Photon Avalanche Diode (SPAD) Quench', 'hv_marx', 5, 'Active reset < 10 ns dead', 'Quantum QKD optical rx', 'Quenches Geiger avalanche quickly to detect individual encrypted photon qubits.', 'hv']
  ],

  'CAT-044': [
    // 1: Image Sensor Readout
    [1, 'CMOS Active Pixel Sensor (APS) 4T Readout', '', 4, 'TX/RST/SEL + column CDS', 'Modern camera pixel', 'Transfers pinned-photodiode charge cleanly removing reset kTC noise via CDS.', ''],
    [1, 'Correlated Double Sampling (CDS) Clamp-Amp', 'opamp_sample_hold', 4, 'V_sig − V_reset cancels noise', 'Low-noise image AFE', 'Subtracts reset reference sample from signal sample boosting dynamic range sharply.', ''],
    [1, 'CCD Vertical/Horizontal Phase Clock Driver', 'gate_drv_iso', 4, 'Tri-level −7 / 0 / +15 V', 'Scientific CCD readout', 'Shifts charge packets row-by-row with ultra-low read noise across imaging arrays.', ''],
    [1, 'Low-Noise Analog Pixel Column PGA + ADC', 'adc_sar_block', 4, '10–16 bit column-parallel', 'Image sensor readout IC', 'Digitizes thousands of image columns simultaneously with matched dark offsets.', ''],
    [1, 'HDR Multi-Rail Sensor Bias Supply (2.8/1.8/1.2 V)', 'reg_linear_3pin', 3, 'PSRR > 70 dB eliminates bands', 'Rolling-shutter quiet PSU', 'Suppresses horizontal stripe noise caused by power-supply ripple during line reads.', ''],
    // 2: Camera Module Support
    [2, 'VCM (Voice-Coil Motor) Autofocus Driver', 'howland_ccs', 3, '10–12 bit DAC + ringing damp', 'Lens actuator driver', 'Moves delicate smartphone/camera lens groups smoothly with silent damped settling.', ''],
    [2, 'IR-Cut Mechanical Filter H-Bridge Driver', 'bjt_hbridge', 2, 'Short pulse flips day/night', 'Auto night-vision shutter', 'Swaps infrared-blocking glass in and out smoothly for crisp color day / sensitive night.', ''],
    [2, 'Camera LED/Xenon Strobe Sync Flash Driver', 'dc_boost', 3, 'High-I_pk flash + pre-flash', 'Rolling-sync photo flash', 'Synchronizes intense brief illumination cleanly to frame exposure window.', ''],
    [2, 'OIS (Optical Image Stabilization) Gyro Loop', 'pid_control_block', 4, 'Closed-loop lens shift', 'Anti-shake camera hub', 'Drives X/Y micro-actuators countering hand tremor in real time via Hall/gyro feedback.', ''],
    // 3: Analog Video Conditioning
    [3, 'Composite Video (CVBS) 75 Ω Buffer & Clamp', 'opamp_buffer', 2, 'Back-porch DC restore + 6 dB', 'NTSC/PAL line driver', 'Drives double-terminated 75 Ω coax cables flat to 6 MHz preserving sync tip level.', ''],
    [3, 'Video Sync Separator (LM1881 Class)', 'opamp_comparator', 2, 'Extracts H-Sync, V-Sync, Odd', 'Genlock sync stripper', 'Slices composite sync cleanly beneath video black level ignoring picture brightness.', ''],
    [3, 'S-Video (Y/C) Dual-Channel Active Filter', 'sallen_key', 3, 'Separate luma / chroma', 'Anti-dot-crawl driver', 'Keeps luminance and color subcarrier isolated minimizing cross-color artifacts.', ''],
    [3, 'RGB / YPbPr Component Reconstruction Filter', 'sallen_key', 3, '5–30 MHz flat Butterworth', 'Analog HD video output', 'Removes DAC pixel-clock aliasing cleanly on broadcast and retro console outputs.', ''],
    // 4: Digital Video Interfaces
    [4, 'HDMI / DVI TMDS Adaptive Equalizer & ESD', 'bus_rs485', 3, 'DDC I2C + HPD + <0.3 pF', 'Digital display front-end', 'Restores crisp 4K video eye diagrams across long passive copper HDMI cables.', ''],
    [4, '3G/12G-SDI Broadcast Coax Cable Driver', 'bjt_diff_pair', 4, '75 Ω 800 mVpp + reclock', 'Studio camera serial link', 'Sends uncompressed broadcast HD/4K over 100 m single coax locking studio timing.', ''],
    [4, 'Tri-Level Genlock / Frame-Sync Timing Hub', 'pll_block', 4, 'Locks multi-cam shutters', 'Broadcast studio sync', 'Aligns frame boundaries across dozens of cameras so live cuts never tear or roll.', ''],
    [4, 'LVDS / eDP LCD Panel TCON Power & Timing', 'dc_buck_boost', 3, 'VGH/VGL/VCOM gamma rails', 'Display timing bridge', 'Generates panel column reference ladders and row gate biases sequentially.', ''],
    [4, 'Camera Link / CoaXPress Industrial Interface', 'comm_block', 4, 'High-FPS machine vision', 'Factory inspection link', 'Delivers power, trigger, and multi-Gbps raw frame bursts over rugged coax/MDR.', ''],
    // 5: Thermal & Scientific Imaging
    [5, 'LWIR Microbolometer Thermal Bolometer Bias', 'bridge_wheatstone', 5, 'Nulls blind reference pixel', 'Infrared thermal camera', 'Detects sub-50 mK scene temperature shifts from vanadium-oxide pixel resistance.', ''],
    [5, 'SWIR InGaAs Focal-Plane Array Readout', 'tia_opamp', 5, '900–1700 nm CTIA pixels', 'Night/silicon inspection', 'Integrates tiny shortwave IR photocurrents on capacitive TIA pixel cells.', ''],
    [5, 'X-Ray Scintillator Flat-Panel PD Readout', 'tia_opamp', 5, 'Low-leakage TFT charge amp', 'Digital radiography AFE', 'Collects faint scintillator flashes converting clinical/industrial X-rays to digital frames.', 'med,hv'],
    [5, 'Global-Shutter Machine-Vision Trigger Sync', 'opto_isolator', 3, 'Isolated µs exposure strobe', 'Factory strobe camera', 'Freezes high-speed conveyor objects synchronously with external LED ring lights.', ''],
    [5, 'Analog Video OSD (On-Screen Display) Overlay', 'logic_mux', 2, 'Pixel-rate fast mux switch', 'FPV/CCTV text overlay', 'Inserts telemetry numbers sharply over live composite video synchronized to H/V sync.', '']
  ],

  'CAT-045': [
    // 1: Capacitive & Resistive Touch
    [1, 'Self-Capacitance Touch Slider / Button AFE', 'opamp_schmitt', 2, 'Charge-transfer ΔC sense', 'Touch keypad interface', 'Detects finger capacitance shift reliably behind glass, wood, or acrylic bezels.', ''],
    [1, 'Mutual-Capacitance Multi-Touch Matrix', '', 3, 'TX/RX crossed-node ΔCm', 'Smartphone touch screen', 'Tracks 10+ simultaneous touch coordinates cleanly immune to ghosting.', ''],
    [1, 'Driven-Shield Active Water/Wet-Touch Guard', 'opamp_buffer', 3, 'Follows sense trace voltage', 'Rainproof touch controller', 'Cancels parasitic ground & droplet capacitance so wet screens keep responding.', ''],
    [1, '4-Wire / 5-Wire Resistive Touch ADC Hub', 'voltage_divider', 2, 'Alternates X/Y bias rails', 'Glove-safe industrial HMI', 'Reads stylus or gloved fingertip coordinates via ratiometric voltage divider layers.', ''],
    [1, 'Active Capacitive Stylus High-V TX/RX Tip', 'dc_boost', 4, 'Tilt + 4096-level pressure', 'Tablet digital pen AFE', 'Injects narrow electrostatic sync pulses read directly by panel mutual-cap grid.', ''],
    // 2: Haptic Actuator Drivers
    [2, 'ERM (Eccentric Rotating Mass) DC Haptic Driver', 'bjt_hbridge', 2, 'Overdrive start + active brake', 'Phone buzz motor', 'Applies brief braking reversal to turn sluggish spinning weights into crisp taps.', ''],
    [2, 'LRA (Linear Resonant Actuator) Auto-Track Drv', 'audio_class_d', 3, 'BEMF locks ~170–240 Hz', 'Crisp click haptic IC', 'Tracks mechanical spring resonance automatically across temp for snappy clicks.', ''],
    [2, 'High-Voltage Piezo Haptic Boost Driver', 'dc_boost', 4, '100–200 Vpp crisp waveform', 'Solid-state button click', 'Deforms ceramic piezo layers fast enough to mimic mechanical button detents cleanly.', 'hv'],
    [2, 'Voice-Coil Wideband Tactile Surface Driver', 'audio_class_d', 3, '50–500 Hz audio-haptic', 'VR / console trigger amp', 'Synthesizes realistic road texture, gun recoil, or instrument plucks directly.', ''],
    // 3: Force, Strain & Proximity
    [3, 'FSR (Force-Sensing Resistor) Divider/Op-Amp', 'opamp_inv', 1, 'R drops exponentially w/ N', 'Pressure pad / MIDI pad', 'Linearizes variable-pressure polymer film force smoothly into clean ADC voltage.', ''],
    [3, '3D Force-Touch Corner Strain-Gauge Bridge', 'bridge_wheatstone', 3, 'Measures both X/Y & Z press', 'Trackpad clickless sense', 'Turns rigid aluminum glass trackpad into virtual force-clicking tactile button.', ''],
    [3, 'Ultra-Low-Power Piezo Wake-Button Front-End', 'diode_clipper', 2, 'Zero standby bias power', 'Sealed metal button', 'Senses microscopic finger bend on solid waterproof steel with zero moving gaps.', ''],
    [3, 'Capacitive Hover / Air-Gesture E-Field Sensor', '', 4, '3D electrode MHz phase', 'Touchless swipe console', 'Detects approaching hands 10–15 cm above panel in kitchens, cars, or sterile ORs.', ''],
    // 4: Voice, Gesture & Biometric
    [4, 'Dual-Mic Acoustic Beamforming Preamp Array', 'opamp_diff', 3, 'Matched gain/phase pair', 'Smart-speaker voice AFE', 'Steers virtual acoustic cone toward speaker while suppressing off-axis TV echo.', ''],
    [4, 'Ultrasonic Hand-Gesture Doppler Front-End', 'rf_demodulator', 4, '20–40 kHz inaudible shift', 'Contactless wave ctrl', 'Uses speaker + mic to sense wave-left/right speed via acoustic Doppler shift.', ''],
    [4, 'Capacitive Fingerprint Ridge Matrix AFE', '', 4, 'Sub-50 µm pitch pixels', 'Phone unlock sensor', 'Images microscopic ridge-valley capacitance patterns across living skin ridges.', ''],
    [4, 'Optical IR Gaze / Eye-Tracking LED & Camera', 'bjt_relay_driver', 3, '850/940 nm corneal glint', 'VR foveated / assistive', 'Tracks pupil center against safe IR illuminator glints for hands-free control.', ''],
    // 5: Accessibility & Controls
    [5, 'Dual-Axis Hall-Effect Drift-Free Joystick', 'opamp_buffer', 2, 'Contactless X/Y magnet', 'Gamepad / crane stick', 'Eliminates wiper wear drift forever by reading 3D magnetic angle linearly.', ''],
    [5, 'Brushless Force-Feedback Steering Wheel Drive', 'bldc_3ph', 4, 'Direct-drive torque servo', 'Sim-racing / tele-op HMI', 'Renders road bumps and steering resistance crisply straight through operator hands.', 'hc'],
    [5, 'Refreshable Braille Piezo Cell Array Driver', 'hv_cockcroft_walton', 4, '200 V low-I multiplexed pins', 'Accessible tactile display', 'Lifts individual tactile reading dots crisply for blind computer/instrument users.', 'hv'],
    [5, 'Programmable Magnetic Rotary Detent Motor', 'bldc_3ph', 4, 'Virtual clicks/end-stops', 'Smart knob haptic dial', 'Dynamically changes detent count, stiffness, and limits in software on one dial.', ''],
    [5, 'Sip-and-Puff Assistive Pressure Switch AFE', 'opamp_window_comp', 2, 'Light/hard inhale/exhale', 'Adaptive chair/PC input', 'Maps gentle breath pressure levels reliably into four crisp assistive control commands.', ''],
    [5, 'Foot-Pedal Hall/Optical Analog Expression', 'opamp_buffer', 1, 'Smooth sealed sweep', 'Medical / sewing / audio', 'Provides durable dirt-proof proportional hands-free speed or volume control.', '']
  ],

  'CAT-046': [
    // 1: Conducted EMI Line Filters
    [1, 'Single-Stage Common-Mode Choke + X/Y Filter', 'emc_cm_choke', 3, 'L_CM + Cx(X2) + Cy(Y2)', 'Mains EMI input filter', 'Attenuates both differential and common-mode switching noise exiting equipment.', 'mains,hv'],
    [1, 'Multi-Stage Dual-CM Choke Medical EMI Filter', 'emc_cm_choke', 4, 'Low Y-cap leakage <100 µA', 'Low-leakage IEC filter', 'Meets strict CISPR 11/32 conducted limits without unsafe patient earth current.', 'mains,med,hv'],
    [1, 'Conducted Pi / T DC-Input LC EMI Filter', 'emc_pi_filter', 2, '−60 dB/dec attenuation', 'SMPS buck input trap', 'Keeps pulsed converter ripple currents inside local loop instead of radiating down leads.', ''],
    [1, 'Differential-Mode Rod-Core Line Choke', 'emc_pi_filter', 3, 'High-I_sat powder core', 'PFC/inverter DM filter', 'Blocks strong line-to-neutral switching noise without saturating under full load amps.', 'mains,hv'],
    [1, 'Damped Bulk Input Filter (Middlebrook Safe)', 'emc_pi_filter', 4, 'R_d‖C_d prevents neg-R osc', 'Anti-oscillation SMPS', 'Adds damping branch so LC output impedance stays safely below converter |Z_in|.', ''],
    // 2: Active EMI & Ripple Filters
    [2, 'Active Common-Mode EMI Canceler', 'opamp_inv', 4, 'Sense CT → inject −V_cm', 'Shrinks bulky mains choke', 'Measures ground-bound CM current and injects opposite-phase canceling signal.', 'mains,hv'],
    [2, 'Active Differential Ripple Suppressor', 'opamp_inv', 4, 'Low-loss wideband cancel', 'Compact DC bus cleaner', 'Replaces oversized passive LC filter banks in high-density EV/server converters.', 'hv'],
    [2, 'Spread-Spectrum Frequency-Dithered Clock', 'pll_block', 3, 'FM dithers ±2–5% f_sw', 'EMC peak-shaver', 'Spreads sharp narrowband clock harmonics smoothly across RBW lowering peak dBµV.', ''],
    [2, 'Active Output dv/dt Sinusoidal Motor Filter', 'emc_pi_filter', 4, 'LC slope limits cable rings', 'Long-cable VFD guard', 'Eliminates reflected voltage doubling that otherwise punches through motor insulation.', 'hv'],
    // 3: RF & Board Decoupling
    [3, 'Ferrite-Bead + MLCC High-Freq Island Filter', 'emc_pi_filter', 2, 'Damp Z_bead > 100 Ω @ 100 MHz', 'Quiet analog/RF supply', 'Absorbs GHz IC switching trash as tiny heat instead of letting rails ring.', ''],
    [3, 'Feedthrough 3-Terminal Capacitor Bypass', 'emc_pi_filter', 3, 'Ultra-low ESL (<0.1 nH)', 'GHz enclosure bulkhead', 'Maintains effective bypassing cleanly into multi-GHz ranges past leaded cap SRF.', 'rf'],
    [3, 'RC-Snubbed Switching-Node Ringing Damper', 'snubber_rc', 2, 'C_s ≈ 3·C_oss, R_s ≈ √(L/C)', 'Buck/boost ring killer', 'Tames 100–300 MHz parasitic MOSFET switch-node ringing at source before it radiates.', ''],
    [3, 'Slot-Free Return-Plane Star Ground Bridge', '', 3, 'Single-point Kelvin tie', 'Mixed-signal PCB tie', 'Prevents noisy high-current digital return loops from elevating sensitive analog ground.', ''],
    [3, 'Anti-Resonant Parallel MLCC Decoupling Bank', '', 3, 'Staggered SRF values', 'Broadband PDN flat-Z', 'Pairs varied capacitor sizes thoughtfully (damping ESR peaks) to squash PDN impedance.', ''],
    // 4: Signal & Cable Suppression
    [4, 'CAN Split-Termination CM Noise Filter', 'bus_rs485', 2, '60 Ω + 60 Ω + 4.7 nF GND', 'Automotive bus EMI trap', 'Drains symmetric common-mode RF cleanly straight to chassis preserving differential edges.', ''],
    [4, 'Clamp-On Ferrite Cable-Shield Sleeve Trap', 'emc_cm_choke', 1, 'Chokes external sheath I', 'Fast EMC retrofit fix', 'Boosts common-mode impedance around stray antennas without touching internal wiring.', ''],
    [4, '360° Shielded Enclosure Pigtail-Free Bond', '', 3, 'Continuous perimeter gasket', 'Faraday RF chassis', 'Avoids radiating inductance of long ground pigtails maintaining >60 dB shielding.', 'rf'],
    [4, 'Filtered D-Sub / Circular Bulkhead Connector', 'emc_pi_filter', 3, 'Integrated Pi caps/pins', 'Mil/aero cable entry', 'Stops external lightning/RF from penetrating directly into shielded avionics bays.', ''],
    // 5: Test & Immunity Networks
    [5, '50 µH LISN / AMN Conducted Emissions Network', '', 4, 'CISPR 16/22 standard Z', 'EMC pre-compliance jig', 'Isolates DUT from wall impedance while routing conducted noise cleanly to spectrum port.', 'mains,hv'],
    [5, 'BCI (Bulk Current Injection) Immunity Probe', '', 4, 'Inductive RF clamp injector', 'ISO 11452 automotive test', 'Couples strong RF stress currents directly onto harnesses to prove real-world immunity.', 'rf'],
    [5, 'EFT / Burst Capacitive Coupling Clamp', '', 4, '±2–4 kV 5/50 ns bursts', 'IEC 61000-4-4 stress', 'Tests industrial controllers against rapid contactor chatter arcing onto cables.', 'hv'],
    [5, 'Near-Field H/E-Field Sniffer Loop Probe', 'rlc_parallel', 2, 'Shielded micro-loop tip', 'PCB hotspot locator', 'Pinpoints exact radiating IC pins, traces, and slots directly on bench scopes.', 'rf'],
    [5, 'Three-Phase Sine-Filter for Long VFD Runs', '', 4, 'LCL + common-mode core', '500 m pump drive filter', 'Converts PWM inverter pulses into smooth grid-quality sine waves protecting cables.', 'hv']
  ],

  'CAT-047': [
    // 1: Gate Driver Topologies
    [1, 'Low-Side Totem-Pole Complementary BJT Driver', 'bjt_pushpull', 2, 'I_pk = 1–5 A fast charge', 'Discrete gate booster', 'Charges large MOSFET gate capacitance rapidly cutting switching overlap loss.', ''],
    [1, 'Bootstrap High-Side Gate Driver (IR2110 Class)', 'gate_drv_iso', 3, 'Boot diode + cap floats V_s', 'Half-bridge HS driver', 'Refreshes floating high-side rail automatically every time low-side switch pulls low.', 'hv'],
    [1, 'Continuous Charge-Pump 100%-Duty HS Driver', 'voltage_doubler', 3, 'Keeps HS FET ON forever', 'Static relay replacement', 'Eliminates bootstrap refresh requirement for 100% duty-cycle high-side switches.', ''],
    [1, 'Split Turn-On / Turn-Off Diode Gate Resistor', 'gate_drv_iso', 2, 'Independent R_gon / R_goff', 'dV/dt asymmetric driver', 'Slows turn-on to tame EMI/ringing while slamming turn-off fast to cut losses.', ''],
    [1, 'Speed-Up PNP Turn-Off Pull-Down Assist', 'bjt_pushpull', 2, 'Shorts gate straight to source', 'Fast Miller-immune off', 'Bypasses gate resistor locally near MOSFET to stop parasitic gate bounce.', ''],
    // 2: Isolated Gate Drivers
    [2, 'Optocoupler Isolated Power-Switch Driver', 'gate_drv_iso', 3, '2.5–5 kVrms optical gap', 'Isolated IGBT/MOS driver', 'Separates MCU logic cleanly from dangerous floating mains bridge potentials.', 'hv'],
    [2, 'Capacitive SiO2 Digital Isolated Gate Driver', 'gate_drv_iso', 4, 'CMTI > 100 kV/µs, <30 ns', 'Fast GaN/SiC driver', 'Replaces aging LEDs with long-life differential RF-modulated capacitor barrier.', 'hv'],
    [2, 'Pulse-Transformer Isolated Gate Drive (GDT)', 'balun_rf', 3, 'Zero aux PSU required', 'Tesla/SMPS gate xfmr', 'Transfers both signal and switching energy magnetically with matched symmetric delays.', 'hv'],
    [2, 'Active Miller-Clamp Gate Driver Stage', 'gate_drv_iso', 4, 'Shorts gate < 2 V post-off', 'Anti-shoot-through clamp', 'Anchors gate firmly low during brutal opposing-bridge dV/dt spikes without −V rail.', 'hv'],
    [2, 'Dual-Channel Reinforced Half-Bridge Driver', 'gate_drv_iso', 3, 'Built-in interlock deadtime', 'Matched HS/LS iso driver', 'Guarantees shoot-through prevention and matched propagation skew under 5 ns.', 'hv'],
    // 3: SiC, GaN & Protection Drives
    [3, 'Bipolar +18 V / −4 V SiC MOSFET Driver', 'gate_drv_iso', 4, 'Full RDS(on) + zero false ON', 'SiC traction gate stage', 'Overdrives silicon-carbide gate cleanly while negative off-bias blocks Miller bounce.', 'hv'],
    [3, 'Clamped +5 V eGaN HEMT Ultra-Fast Driver', 'gate_drv_iso', 5, 'Absolute Vgs_max ≈ 6–7 V', 'Sub-ns GaN driver', 'Guards ultra-fragile GaN gates against even 1 V inductive overshoot rings.', 'hv'],
    [3, 'Desaturation (Desat) + Soft-Turn-Off Driver', 'gate_drv_iso', 4, 'Slow bleed cuts L·di/dt spike', 'IGBT short-circuit saver', 'Detects Vce surge on fault then turns IGBT off gently to avoid destructive V_bus spike.', 'hv'],
    [3, 'Active Gate-Control (AGC) Dynamic Slew Driver', 'gate_drv_iso', 5, 'Multi-step R_g switches', 'EMI-vs-loss optimizer', 'Modulates gate current mid-transition to shave switching loss and EMI together.', 'hv'],
    [3, 'Thyristor / SCR Hard-Drive Pulse Train Gate', 'scr_phase', 3, 'Sustained kHz burst pulse', 'Safe phase-angle trigger', 'Re-triggers SCR reliably across inductive load current lags preventing misfires.', 'mains,hv'],
    // 4: Signal & Data Isolators
    [4, 'Multi-Channel Capacitive Digital Isolator', 'opto_isolator', 3, 'DC–150 Mbps reinforced', 'Isolated SPI/UART/CAN', 'Bridges high-speed digital logic reliably across 3–5 kVrms working voltages.', ''],
    [4, 'Magnetic Coreless Transformer Data Isolator', 'opto_isolator', 3, 'OOK / edge-encoded micro-coil', 'Compact iso bus IC', 'Replaces optocouplers with zero LED wear-out and low power across industrial buses.', ''],
    [4, 'Isolated Sigma-Delta (ΔΣ) Current Modulator', 'opto_isolator', 4, '1-bit stream across barrier', 'HV shunt motor sense', 'Measures phase current straight across milliohm shunt floating at 600–1200 V.', 'hv'],
    [4, 'Reinforced Isolated Analog Voltage Amplifier', 'opto_isolator', 4, 'Monitors HV DC-link bus', 'Isolated diff amp', 'Reports exact floating battery/mains voltage linearly without resistor-divider leak.', 'hv'],
    [4, 'Isolated I2C Bidirectional Dual-Level Bridge', 'bus_i2c_pullup', 3, 'Eliminates latch-up offset', 'Iso SMBus/PMBus link', 'Splits SDA into unidirectional isolated paths while stopping re-trigger lockups.', ''],
    // 5: Isolated Bias Supplies
    [5, 'Miniature Push-Pull Isolated Gate Bias (SN6505)', 'dc_half_bridge', 3, 'Low-EMI 1–5 W floating rail', 'Clean +15/−4 V bias', 'Powers multiple floating gate drivers cleanly with sub-2 pF inter-winding capacitance.', 'hv'],
    [5, 'Ultra-Low-C_iso Isolated Flyback Bias Supply', 'dc_flyback', 3, 'Minimal common-mode dV/dt', 'SiC/GaN floating PSU', 'Prevents brutal switching-node transients from pumping CM noise back to MCU ground.', 'hv'],
    [5, 'Integrated Planar-Transformer Iso DC-DC', 'dc_half_bridge', 4, 'Chip-scale 5 kVrms supply', 'Compact sensor iso PSU', 'Shrinks isolated data + power completely into one single SOIC-16 footprint.', '']
  ],

  'CAT-048': [
    // 1: HV DC Multipliers & Supplies
    [1, 'Pelletron Electrostatic Chain Accelerator PSU', '', 5, 'Inductive metal pellets', 'MV ion-accelerator supply', 'Replaces noisy rubber belts with insulated pellet chains for steady megavolt charging.', 'hv'],
    [1, 'Van de Graaff Electrostatic Belt Generator', '', 3, 'Charge spray → Faraday dome', 'MV teaching/accelerator', 'Transports static charge mechanically onto an insulated dome reaching megavolts.', 'hv'],
    [1, 'CRT / Flyback High-Voltage Anode Supply', 'dc_flyback', 4, '10–30 kV + diode splitter', 'TV/oscilloscope HV', 'Rectifies resonant transformer flyback spikes to accelerate cathode-ray electrons.', 'hv'],
    [1, 'PMT Cockcroft-Walton Active Dynode Base', 'hv_cockcroft_walton', 4, 'Stable 1–2 kV tapered chain', 'Low-heat PMT HV base', 'Replaces hot resistive divider strings with regulated ladder stages inside tube sockets.', 'hv'],
    [1, 'Geiger-Müller (GM) Tube 400–500 V Bias & Quench', 'dc_boost', 3, 'High-Z anode + pulse cap', 'Radiation click detector', 'Biases gas tube in Geiger plateau and couples sharp ionizing discharge spikes safely.', 'hv'],
    [1, 'Electrostatic Precipitator Transformer-Rectifier', '', 5, '40–100 kV DC + arc quench', 'Smokestack dust trap', 'Maintains intense corona field while instantly blanking flashover arcs in flue gases.', 'hv,hc'],
    // 2: Impulse & Marx Generators
    [2, 'Spark-Gap Marx Impulse Generator', 'hv_marx', 5, 'Parallel charge → series N·V', 'Lightning lab generator', 'Charges capacitors in parallel then fires spark gaps to discharge megavolt pulses.', 'hv'],
    [2, 'Solid-State IGBT/SiC Marx Modulator', 'hv_marx', 5, 'Electronic programmable width', 'Repetitive HV pulser', 'Replaces noisy wearing spark gaps with precision semiconductor-switched Marx stages.', 'hv'],
    [2, '1.2/50 µs Standard Lightning Impulse Gen', 'hv_marx', 5, 'Wavefront R_f + wavetail R_t', 'IEC 60060 test rig', 'Synthesizes standardized lightning surge shapes to certify transformers and insulators.', 'hv'],
    [2, '250/2500 µs Switching Impulse Generator', 'hv_marx', 5, 'Slower utility switching wave', 'EHV grid test rig', 'Tests air-clearance flashover strength of high-voltage transmission towers.', 'hv'],
    [2, 'Type-E Pulse-Forming Network (PFN)', '', 5, 'LC ladder → flat-top pulse', 'Radar square pulser', 'Discharges matched lumped LC line into load to deliver flat rectangular HV pulses.', 'hv'],
    [2, 'Blumlein Dual-Line High-Voltage Pulser', '', 5, 'Full V_chg into matched load', 'Laser/X-ray ns pulser', 'Doubles matched pulse amplitude relative to single transmission-line discharge.', 'hv'],
    // 3: High-Power Pulse Switches
    [3, 'Triggered Spark-Gap (Trigatron) Driver', '', 5, 'Aux HV pin ionizes gap', 'kA synchronized switch', 'Triggers multi-kilovolt arc conduction with nanosecond jitter on external command.', 'hv,hc'],
    [3, 'Hydrogen Thyratron Pulse Modulator', '', 5, 'Sub-µs kA hot-cathode switch', 'Linac/radar modulator', 'Legacy ultra-rugged gas tube switching tens of kilovolts at kilohertz rep rates.', 'hv,hc'],
    [3, 'Series-Stacked IGBT Solid-State HV Switch', 'gate_drv_iso', 5, 'R-C dynamic V-sharing', '10–50 kV solid-state sw', 'Chains identical power switches with precision fiber triggers and snubber balancing.', 'hv'],
    [3, 'Magnetic Pulse Compressor (MPC)', '', 5, 'Saturable-core sharpening', 'Excimer laser pulser', 'Compresses microsecond capacitor dumps into intense nanosecond pulses magnetically.', 'hv,hc'],
    [3, 'High-Power Capacitive Discharge Spot Welder', 'mosfet_switch', 4, 'Controlled dual-pulse ms', 'Battery tab welder', 'Delivers thousands of amps briefly without heating adjacent lithium cell separators.', 'hc,batt'],
    // 4: Plasma, Discharge & RF HV
    [4, 'Classic Spark-Gap Tesla Coil (SGTC)', 'rlc_parallel', 4, 'Coupled double-resonant LC', 'HV resonant transformer', 'Excites high-Q air-core secondary magnetically to produce spectacular RF streamers.', 'hv,rf'],
    [4, 'Solid-State Tesla Coil (SSTC)', 'dc_half_bridge', 4, 'Interrupter-gated MOS/IGBT', 'Musical plasma coil', 'Drives primary coil phase-locked at resonance enabling PWM audio-modulated plasma arcs.', 'hv,rf'],
    [4, 'Dual-Resonant SSTC (DRSSTC)', 'dc_inverter_hbridge', 5, 'Primary series-resonant ZCS', 'High-power arc coil', 'Tunes both primary and secondary for multi-meter arcs with soft-switched IGBTs.', 'hv,rf,hc'],
    [4, 'Dielectric Barrier Discharge (DBD) Plasma Drv', 'dc_half_bridge', 4, 'Insulated kV AC filaments', 'Ozone / surface plasma', 'Generates uniform cold non-thermal plasma without destructive hot runaway arcs.', 'hv'],
    [4, 'Corona Discharge Negative Air Ionizer', 'hv_cockcroft_walton', 3, '−5 to −12 kV microamp tip', 'Air-purifier HV module', 'Current-limited tiny multiplier safely ionizing dust particulates without ozone spike.', 'hv'],
    [4, 'Electroporation High-Voltage Pulse Generator', 'hv_marx', 5, '1–3 kV µs–ms cell pulse', 'Biotech gene-transfer rig', 'Delivers calibrated exponential/square shocks to open transient cell-membrane pores.', 'hv,med'],
    // 5: HV Dividers & Safety
    [5, 'Compensated RC High-Voltage Impulse Divider', 'voltage_divider', 4, 'Matches R1C1 = R2C2 @ kV', 'Fast kV scope divider', 'Measures steep lightning and nanosecond switching edges faithfully without overshoot.', 'hv'],
    [5, 'High-Voltage Bleeder & Grounding Stick Bank', 'voltage_divider', 2, 'Safe τ = 5·RC < 10 s dump', 'Stored-energy safety', 'Drains dangerous residual charge safely from high-voltage capacitor banks after shutoff.', 'hv'],
    [5, 'Dielectric Withstand (Hipot) Tester Source', '', 4, '0.5–5 kV AC/DC + µA trip', 'Safety compliance tester', 'Verifies reinforced mains/medical insulation integrity without burning through weak spots.', 'mains,hv'],
    [5, 'Pockels / Kerr Electro-Optic HV Modulator', 'hv_marx', 5, 'Sub-ns kV Q-switch gate', 'Laser cavity shutter', 'Applies rapid kilovolt step across birefringent crystal to rotate laser polarization.', 'hv,laser'],
    [5, 'X-Ray Tube Filament & Anode HV Generator', 'hv_cockcroft_walton', 5, '40–150 kVp + mA filament', 'Radiography HV tank', 'Independently controls electron emission (mA) and accelerating energy (kVp).', 'hv,med']
  ],

  'CAT-049': [
    // 1: Grid-Tie & Storage Inverters
    [1, 'Grid-Following (GFL) VSC Inverter', 'dc_inverter_hbridge', 4, 'PLL tracks V_grid → I_ref', 'Standard solar/BESS inv', 'Injects active/reactive current synchronized tightly to utility voltage angle.', 'mains,hv'],
    [1, 'Grid-Forming (GFM) Virtual-Synchronous Inv.', 'dc_inverter_hbridge', 5, 'Emulates inertia H & droop', 'Microgrid anchor inverter', 'Establishes stable voltage and frequency independently for black-start weak grids.', 'mains,hv'],
    [1, 'Three-Level T-Type / NPC Grid Inverter', '', 5, 'Lower THD + half dV/dt', 'Utility solar/UPS stack', 'Industry workhorse above 20 kW reducing inductor size and switching losses sharply.', 'mains,hv'],
    [1, 'Modular Multilevel Converter (MMC / HVDC)', '', 5, 'Dozens/hundreds submodules', 'Subsea HVDC power link', 'Synthesizes megavolt near-zero-THD utility AC waveforms directly without bulky filters.', 'mains,hv,hc'],
    [1, 'LCL Grid-Tie Active-Damped Output Filter', 'emc_pi_filter', 4, 'Attenuates f_sw −60 dB/dec', 'Low-THD inverter choke', 'Meets strict IEEE 519 current harmonic distortion limits with much smaller iron.', 'mains,hv'],
    // 2: Power Quality & FACTS
    [2, 'STATCOM Dynamic Reactive Power Compensator', '', 5, 'VSC leads/lags grid V', 'Utility voltage support', 'Injects or absorbs kVARs instantaneously to stabilize sagging transmission buses.', 'mains,hv'],
    [2, 'Shunt Active Power Filter (SAPF)', 'dc_inverter_hbridge', 5, 'Injects −I_harmonics live', 'Harmonic canceler', 'Cancels non-linear rectifier 5th/7th/11th currents keeping facility PF ≈ 1.0.', 'mains,hv'],
    [2, 'Dynamic Voltage Restorer (DVR)', '', 5, 'Series injection xfmr', 'Fab sag/swell shield', 'Inserts compensating AC voltage in milliseconds saving wafer fabs from utility dips.', 'mains,hv'],
    [2, 'SVC Thyristor-Switched Capacitor/Reactor', 'scr_phase', 4, 'TSC + TCR stepped VAR', 'Grid VAR stabilizer', 'Modulates large shunt reactive banks rapidly to stop arc-furnace voltage flicker.', 'mains,hv,hc'],
    [2, 'Unified Power Quality Conditioner (UPQC)', '', 5, 'Back-to-back series + shunt', 'Complete PQ stabilizer', 'Simultaneously eliminates source voltage sags and load harmonic currents.', 'mains,hv'],
    // 3: Microgrid & Protection
    [3, 'IEEE 1547 Anti-Islanding Transfer Switch', 'bjt_relay_driver', 4, 'Auto islanding & resync', 'Smart microgrid PCC', 'Isolates community microgrid instantaneously during storms then re-syncs seamlessly.', 'mains,hv'],
    [3, 'Synchrocheck Phase/Freq/Volt Match Relay', 'pll_block', 4, 'ΔV, Δf, Δφ inside window', 'Generator breaker sync', 'Permits breaker closure solely when generator and utility waveforms match in phase.', 'mains,hv'],
    [3, 'Autonomous Droop Load-Sharing Controller', 'pid_control_block', 4, 'f = f0 − mp·P, V = V0 − mq·Q', 'Comms-free parallel inv', 'Balances active and reactive power across parallel microgrid inverters automatically.', 'mains,hv'],
    [3, 'HV DC Microgrid Bus (380 V) Solid-State Hub', 'mosfet_switch', 4, 'Eliminates AC-DC hops', 'Data-center DC microgrid', 'Couples solar, battery, and server racks directly at higher efficiency with eFuse speed.', 'hv'],
    // 4: Smart Metering & Monitoring
    [4, 'CT / PT Burden Resistor & Protection AFE', 'current_shunt_ina', 3, 'TVS guards open-CT HV!', 'Utility substation meter', 'Scales 100s–1000s of amps and kV utility feeders safely to 24-bit revenue ADCs.', 'mains,hv'],
    [4, 'Three-Phase Harmonic Power Quality Analyzer', 'dsp_filter_block', 4, 'FFT up to 50th harmonic', 'IEEE 519 PQ logger', 'Quantifies THD, flicker, unbalance, and transients continuously across utility phases.', 'mains,hv'],
    [4, 'Phasor Measurement Unit (PMU) Sync Front-End', 'pll_block', 5, 'GPS 1PPS 60 frames/sec', 'Wide-area synchrophasor', 'Reports exact grid voltage angle across continents to predict blackouts early.', 'mains,hv'],
    [4, 'Three-Phase Rogowski Coil Integrator Meter', 'opamp_integrator', 3, 'Non-saturating kA sensor', 'Smart-panel clamp meter', 'Measures wide-dynamic-range AC fault currents cleanly with clip-on flexible coils.', 'mains'],
    // 5: V2G & Large-Scale Storage
    [5, 'Redox-Flow Battery Stack Power & BMS Hub', 'dc_buck_boost', 4, 'Pump flow + shunt stack V', 'Utility long-duration BESS', 'Coordinates electrolyte pumps, stack voltage balancing, and bidirectional inverter.', 'batt,hv'],
    [5, 'Flywheel Kinetic Energy Storage Inverter', 'bldc_3ph', 5, 'High-RPM vacuum PMSM', 'Grid frequency buffer', 'Spins composite rotor in magnetic bearings exchanging MW bursts in milliseconds.', 'hv,hc'],
    [5, 'BESS Container Thermal/Gas-Vent Safety Hub', 'opamp_comparator', 3, 'H2/CO off-gas + E-stop', 'Pack fire-prevent panel', 'Triggers HVAC purge and DC contactor isolation before thermal runaway cascades.', 'batt,hv'],
    [5, 'Bidirectional V2G Smart Aggregator Gateway', 'comm_block', 4, 'IEEE 2030.5 / OCPP control', 'EV grid-support node', 'Coordinates parked EV fleets to shave utility evening peak demand profitably.', 'mains,hv'],
    [5, 'Smart Automatic Recloser Protective Relay', 'logic_flipflop', 4, 'Auto-retry clears twigs', 'Overhead feeder saver', 'Distinguishes fleeting tree-branch flashes from permanent faults to cut outage minutes.', 'hv']
  ],

  'CAT-050': [
    // 1: Ultra-Low-Current & Voltage
    [1, 'Femtoamp Guarded Electrometer TIA', 'tia_opamp', 5, 'I_b < 1 fA, PTFE standoffs', 'Ultra-low-I lab preamp', 'Resolves sub-picoamp biological, dielectric, and ionization currents using air-wiring.', ''],
    [1, 'Low-Thermal-EMF Chopper Nanovoltmeter', 'opamp_inst_3', 5, 'Copper-only < 10 nV joints', 'Superconductor µΩ meter', 'Measures nanovolt signals down near Johnson thermal noise floors without drift.', ''],
    [1, 'Capacitive Resettable Charge Integrator', 'opamp_integrator', 4, 'V = Q / C_f (low leak)', 'Ion-beam dosimeter', 'Accumulates tiny total radiation or beam charge cleanly down to femtocoulombs.', ''],
    [1, 'Zero-Bias Precision Kelvin Current Source', 'howland_ccs', 4, 'pA–mA guarded force', 'High-R material tester', 'Excites teraohm insulators stably to compute volume and surface resistivity.', ''],
    // 2: Nuclear & Particle Detection
    [2, 'Charge-Sensitive Preamplifier (CSA)', 'tia_opamp', 5, 'V_step = Q_det / C_f', 'Semiconductor detector AFE', 'Collects electron-hole pairs inside Si/HPGe detectors yielding low-noise tail pulses.', ''],
    [2, 'Gaussian CR-(RC)ⁿ Shaping Amplifier', 'sallen_key', 5, 'Maximizes energy SNR', 'Pulse-height spectroscopy', 'Shapes noisy detector tails into smooth Gaussians preserving exact photon energy.', ''],
    [2, 'Constant-Fraction Discriminator (CFD)', 'opamp_comparator', 5, 'Time-walk-free zero cross', 'Sub-ns coincidence timing', 'Triggers at exact fractional pulse height regardless of amplitude across 100:1 range.', ''],
    [2, 'Pole-Zero Cancellation Baseline Restorer', 'rc_hpf', 4, 'Kills undershoot pileup', 'High-rate nuclear front-end', 'Eliminates long exponential undershoot so high event rates stay energy-accurate.', ''],
    [2, 'Time-to-Amplitude Converter (TAC)', 'opamp_integrator', 5, 'Vout ∝ Δt (ps–µs)', 'Lifetime/ToF spectrometer', 'Charges capacitor linearly between Start and Stop events for MCA histogramming.', ''],
    [2, 'MCA Peak-Detect & Stretcher Hold Stage', 'opamp_peak_det', 5, 'Freezes peak for ADC', 'Gamma spectrum analyzer', 'Holds narrow microsecond shaped pulse peak steady during multi-channel binning.', ''],
    // 3: Cryogenic & Quantum Electronics
    [3, 'SQUID Flux-Locked Loop (FLL) Readout', '', 5, 'Sens. ~ fT magnetic field', 'MEG / cryo magnetometer', 'Linearizes superconducting quantum interference periodicity via flux-feedback coil.', ''],
    [3, '4 K Cryogenic HEMT Ultra-Low-Noise LNA', 'rf_lna', 5, 'T_noise ≈ 2–5 K @ GHz', 'Quantum qubit readout amp', 'Amplifies single-photon microwave qubit reflections at cryogenic temperatures.', 'rf'],
    [3, 'Qubit XY/Z Shaped Arbitrary Pulse DAC', 'adc_r2r_dac', 5, 'Gaussian ns envelopes', 'Superconducting qubit ctrl', 'Generates low-phase-noise microwave pulses steering Bloch-sphere quantum states.', 'rf'],
    [3, 'Superconducting Bias-Current Precision Source', 'howland_ccs', 5, 'Sub-nV/√Hz battery-quiet', 'Transition-edge sensor bias', 'Biases Josephson junctions and bolometers without heating millikelvin stages.', ''],
    [3, 'Cryogenic RuO2 / Cernox Thermometry Bridge', 'bridge_wheatstone', 5, 'nW AC lock-in avoids heat', 'Millikelvin temp readout', 'Measures 10 mK dilution refrigerators using picowatt excitation to prevent self-heating.', ''],
    // 4: Vacuum, Beam & Spectroscopy
    [4, 'Ion-Gauge Logarithmic Vacuum Pressure Amp', 'opamp_log', 4, '10⁻¹¹ to 10⁻³ Torr span', 'UHV chamber gauge', 'Compresses eight decades of collector ion current into one continuous readout.', ''],
    [4, 'Quadrupole Mass-Spec RF/DC Rod Supply', '', 5, 'V = U + V_rf·cos(ωt)', 'M/Z mass filter driver', 'Stabilizes kilovolt RF + DC ratio to <10 ppm so exact molecular masses transmit.', 'hv,rf'],
    [4, 'Faraday-Cup Ion-Beam Electrometer', 'tia_opamp', 4, 'Secondary-e⁻ guard bias', 'Accelerator beam monitor', 'Captures charged particle beams cleanly with suppressor ring preventing error counts.', ''],
    [4, 'NMR / ESR Pulsed RF TX/RX Probe Duplexer', 'comm_block', 5, 'µs recovery post kW pulse', 'Spin-resonance preamp', 'Switches instantly from high-power spin tip pulse to nanovolt free-induction decay.', 'rf,hv'],
    [4, 'Electron-Multiplier / Channeltron HV Supply', 'hv_cockcroft_walton', 4, '−1 to −3 kV floatable', 'Mass-spec ion counter', 'Powers continuous dynode multipliers converting single ions into measurable pulses.', 'hv'],
    // 5: Optical Physics & Precision Lab
    [5, 'Pound-Drever-Hall (PDH) Laser Locking Loop', 'rf_mixer_dbm', 5, 'Hz-linewidth cavity lock', 'Atomic/LIGO laser lock', 'Mixes FM sideband cavity reflection producing ultra-steep phase error to lock wavelength.', 'laser,rf'],
    [5, 'Piezo Nanopositioner HV Amplifier & Cap Servo', 'hv_cockcroft_walton', 4, '0–150 V sub-nm closed loop', 'AFM / interferometer stage', 'Eliminates piezo hysteresis/creep to hold optical mirrors steady to sub-nanometers.', 'hv'],
    [5, 'Rubidium / Cesium Atomic Clock Lock Loop', 'pll_block', 5, '10⁻¹²–10⁻¹⁴ frequency stab.', 'Primary timing standard', 'Steers crystal OCXO continuously onto hyperfine atomic microwave resonance dip.', 'rf'],
    [5, 'Balanced Homodyne Optical Quantum Detector', 'fiber_pin_tia', 5, 'Subtracted twin PDs', 'Squeezed-light / shot noise', 'Cancels local-oscillator laser intensity noise cleanly to measure quantum vacuum noise.', 'laser'],
    [5, 'Dual-Phase Digital Lock-In Reference Synth.', 'pll_block', 4, 'X = Rcosθ, Y = Rsinθ', 'Phase-independent PSD', 'Eliminates phase-drift adjustments when measuring tiny signals buried deep in noise.', ''],
    [5, 'Bolometer / Calorimeter Precision Bridge', 'bridge_wheatstone', 4, 'Constant-temp feedback', 'Laser power / THz meter', 'Measures total absorbed radiation power absolutely by electrical substitution heat.', ''],
    [5, 'Active Vibration-Isolation Feedback Controller', 'pid_control_block', 4, 'Geophone → voice-coil', 'Electron-microscope table', 'Cancels floor micro-vibrations at 0.5–100 Hz actively for atomic-scale imaging.', '']
  ]
};
