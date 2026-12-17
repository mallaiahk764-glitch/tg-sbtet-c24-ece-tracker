'use strict';

/* U-ECKD Stage 3 Inventory — CAT-021 through CAT-030 (~400 genuinely distinct circuits)
 * Tuple: [subIdx(1-5), title, topology, diff(1-5), formula, altNames, function, flags]
 */

module.exports = {
  'CAT-021': [
    // 1: Multimeter & LCR Front-Ends
    [1, 'Autoranging Digital Voltmeter Front-End', 'voltage_divider', 2, '10 MΩ decade tap ladder', 'DMM DC/AC attenuator', 'Scales millivolt-to-kilovolt test inputs safely onto a fixed ADC input range.', 'txt'],
    [1, 'Shunt Ammeter Current-Sense Amplifier', 'current_shunt_ina', 2, 'V = I · R_shunt (4-wire)', 'DMM current front-end', 'Amplifies millivolt shunt drop across µA, mA, and 10 A ranges with clamp diodes.', 'txt'],
    [1, 'Ohmmeter Constant-Current Excitation Source', 'howland_ccs', 2, 'Rx = V_meas / I_exc', 'Precision resistance source', 'Forces calibrated DC current across unknown resistance to measure voltage linearly.', 'txt'],
    [1, 'RC Charge-Time Capacitance Meter Front-End', 'opamp_comparator', 2, 't = R·C·ln(Vref)', 'Autoranging C-meter', 'Times capacitor charging between fixed thresholds to read pF to mF accurately.', 'txt'],
    [1, 'LC Oscillator Inductance Meter Front-End', 'osc_colpitts', 3, 'Lx = 1/(4π²f²C) − L_ref', 'Resonant L-meter', 'Measures frequency shift when unknown coil connects to a calibrated tank capacitor.', 'txt'],
    [1, 'ESR (Equivalent Series Resistance) Meter', 'opamp_precision_rect', 3, '100 kHz small-signal <20 mV', 'In-circuit cap tester', 'Tests electrolytic capacitor health in-circuit below semiconductor junction turn-on.', 'txt'],
    [1, 'Auto-Balancing LCR Impedance Bridge', 'opamp_inv', 4, 'Z_x = −R_ref · (V_DUT / V_ref)', 'Vector LCR analyzer', 'Nulls virtual ground via I/Q synchronous detection to read L, C, R, Q, and ESR.', 'txt'],
    [1, 'Four-Point Probe Sheet-Resistance Meter', 'kelvin_bridge', 4, 'R_s = (π/ln2)·(V/I)', 'Wafer resistivity tester', 'Measures thin-film and semiconductor sheet resistance removing probe contact error.', ''],
    // 2: Time, Frequency & Logic Test
    [2, 'Frequency Counter Schmitt Input Conditioner', 'opamp_schmitt', 2, 'High-Z + AC clamp + hyst.', 'Universal counter front-end', 'Squares weak mV sine waves cleanly up to hundreds of MHz without double-triggering.', 'txt'],
    [2, 'Reciprocal Period / Time-Interval Meter', 'logic_counter', 3, 'f = N_ref / T_gate', 'High-res low-freq counter', 'Counts reference clock ticks inside unknown signal periods for fine resolution at Hz.', 'txt'],
    [2, 'Three-State TTL/CMOS Logic Probe', 'opamp_window_comp', 1, 'High / Low / Hi-Z / Pulse', 'Digital debug pen', 'Visually flags logic levels and stretches brief nanosecond pulses onto LEDs.', 'txt'],
    [2, 'CMOS Current-Limited Logic Pulser', 'osc_555_monostable', 2, 'Brief high-drive override', 'Node-injection pulser', 'Injects narrow safe high/low pulses into live nodes to verify downstream gate toggles.', 'txt'],
    [2, 'Audible Low-Threshold Continuity Tester', 'opamp_comparator', 1, 'Beeps if R < 50 Ω', 'Short/trace buzzer', 'Detects closed circuit paths swiftly with <0.5 V probe voltage protecting silicon.', 'txt'],
    [2, 'Diode Forward-Drop & Polarity Tester', 'howland_ccs', 1, 'Forces 1 mA → reads Vf', 'PN/Schottky/LED tester', 'Identifies diode orientation, Vf drop, open/short status, and Zener knee voltages.', 'txt'],
    [2, 'BJT Transistor hFE / Gain Tester', 'bjt_ce', 2, 'β = Ic / Ib at fixed Ib', 'Transistor curve checker', 'Measures DC current gain and leakage Iceo for NPN and PNP devices.', 'txt'],
    [2, 'Curve Tracer Staircase V-I Sweep', 'opamp_integrator', 3, 'X = Vce, Y = Ic family', 'Semiconductor curve tracer', 'Steps base current while sweeping collector voltage to plot live I-V curves.', ''],
    [2, 'Cable TDR (Time-Domain Reflectometer)', 'rc_hpf', 4, 'd = v_p · Δt / 2', 'Fault-locating step pulser', 'Launches fast edge down coax/twisted pair and times reflections to locate opens/shorts.', ''],
    [2, 'Audio THD+N Distortion Analyzer Notch', 'twin_t_notch', 4, 'Removes f0 → measures residual', 'Harmonic distortion meter', 'Deeply notches pure fundamental test tone leaving strictly harmonics and noise.', ''],
    // 3: Scope, Generator & Analyzer
    [3, 'Oscilloscope 1 MΩ/50 Ω Input Attenuator', '', 3, 'Switchable 1×/10×/100×', 'Compensated scope AFE', 'Provides flat DC–500 MHz attenuation, AC/DC coupling, and high overload immunity.', 'txt'],
    [3, 'FET High-Speed Active Oscilloscope Probe', 'jfet_cs', 4, 'Cin < 1 pF, BW > 1 GHz', 'Low-loading active probe', 'Buffers delicate high-frequency nodes with sub-picofarad capacitive loading.', ''],
    [3, 'High-Voltage Differential Scope Probe', 'opamp_diff', 4, '100:1 / 1000:1 CMRR', 'Floating SMPS probe', 'Measures gate-drive or mains nodes safely with earth-grounded oscilloscopes.', 'hv'],
    [3, 'Function Generator Output Buffer (50 Ω)', 'opamp_noninv', 2, '±10 Vpp into 50 Ω back-term', 'Signal generator driver', 'Drives matched coax loads with flat slew, DC offset, and short-circuit survival.', 'txt'],
    [3, 'Sweep-Frequency RF Wobbulator Generator', 'pll_block', 3, 'Log/linear ramp → VCO', 'Filter response sweeper', 'Sweeps sine frequency smoothly across a band to display live bandpass curves.', ''],
    [3, 'Spectrum Analyzer Swept Superhet IF Chain', 'comm_block', 4, 'RBW crystal filter + log amp', 'RF spectral analyzer', 'Downconverts swept RF bins through sharp RBW filters into logarithmic dBm display.', 'txt,rf'],
    [3, 'Vector Network Analyzer (VNA) Bridge Coupler', 'bridge_wheatstone', 5, 'Measures S11, S21 mag/phase', 'S-parameter reflectometer', 'Separates incident, reflected, and transmitted waves for complex impedance plots.', 'rf'],
    [3, 'Low-Noise Preamplifier for Audio Measurement', 'opamp_inst_3', 3, 'EIN < 1 nV/√Hz', 'Residual-noise analyzer pre', 'Magnifies microvolt regulator/DAC noise floors cleanly above scope quantization.', ''],
    // 4: Low-Level & Lock-In Precision
    [4, 'Analog Lock-In Phase-Sensitive Amplifier', 'rf_mixer_dbm', 4, 'Recovers signal @ SNR < −60 dB', 'PSD synchronous detector', 'Multiplies noisy sensor output by ref carrier + tight LPF to reject broadband noise.', 'txt'],
    [4, 'Boxcar Gated Integrator / Averager', 'opamp_sample_hold', 4, 'Samples narrow pulse window', 'Pulsed-optics recoverer', 'Captures repeatable brief fluorescence/radar pulses while rejecting off-time noise.', ''],
    [4, 'Picoammeter Guarded Electrometer TIA', 'tia_opamp', 5, 'Ib < 10 fA, R_f = 1–100 GΩ', 'Ultra-low-I lab meter', 'Measures sub-picoamp diode leakages and ionization currents inside guarded shields.', ''],
    [4, 'Chopper-Stabilized Nanovolt Preamplifier', 'opamp_inst_3', 5, 'Thermal EMF < 10 nV', 'Zero-drift µV preamp', 'Nulls thermoelectric offset and 1/f noise to resolve nanovolt bridge imbalances.', ''],
    [4, 'Kelvin AC Milliohmmeter (1 kHz)', 'kelvin_bridge', 3, 'Cancels Seebeck contact EMF', 'Battery/PCB low-R meter', 'Measures contact and weld resistances cleanly independent of thermal EMF offsets.', ''],
    [4, 'Active Differential Current Clamp Probe', 'current_shunt_ina', 4, 'Hall + AC CT split core', 'DC–100 MHz current probe', 'Combines Hall DC sensor with HF winding for seamless broadband waveform capture.', ''],
    // 5: Power, Energy & Calibration
    [5, 'Analog Wattmeter Multiplier Sampling Front-End', 'opamp_diff', 3, 'P_avg = (1/T)∫v(t)·i(t) dt', 'Real-power meter AFE', 'Captures instantaneous voltage and current phase together to measure true Watts.', 'txt'],
    [5, 'Digital AC Energy Meter Sampling AFE', 'opamp_diff', 3, 'kWh via dual Σ-Δ ADC', 'Revenue utility meter', 'Measures voltage divider + shunt/CT channels simultaneously for tamper-proof billing.', 'txt,mains'],
    [5, 'True-RMS-to-DC Thermal / Implicit Converter', '', 4, 'V_rms = √(mean(v²))', 'Crest-factor RMS IC', 'Reads exact RMS heating power of distorted PWM/SCR/noise waveforms accurately.', ''],
    [5, 'Rogowski Coil Active Integrator', 'opamp_integrator', 3, 'v = M·di/dt → ∫ → I(t)', 'Coreless AC current sensor', 'Converts air-core derivative pickup linearly into high-current AC waveforms without saturation.', ''],
    [5, 'Phase-Angle / Power-Factor Meter Front-End', 'pll_block', 3, 'PF = cos(φ_V − φ_I)', 'V-I zero-cross timer', 'Measures lead/lag angle between utility voltage and current zero crossings.', 'mains'],
    [5, 'Precision DC Voltage Calibrator (PWM/Kelvin)', 'reg_tl431', 4, 'Traceable ppm step source', 'Lab bench standard', 'Generates ultra-stable programmable mV–100 V standards for verifying DMMs.', ''],
    [5, 'Automated IC Test Pin Electronics (PMU)', 'howland_ccs', 5, 'Force-V/Meas-I & Force-I/V', 'ATE parametric unit', 'Drives and measures semiconductor device pin leakage, clamp, and logic margins.', ''],
    [5, 'Impedance Spectroscopy (EIS) Sweep Front-End', 'tia_opamp', 5, 'mHz–MHz complex Z(ω)', 'Battery/corrosion analyzer', 'Sweeps tiny AC excitation across electrochemical cells to plot Nyquist semicircles.', '']
  ],

  'CAT-022': [
    // 1: Serial & Field Bus
    [1, 'UART TTL Level Shifter Interface', 'logic_level_shift', 1, '1.8 / 3.3 / 5 V async TX/RX', 'Serial voltage bridge', 'Safely translates CMOS serial TX/RX lines across mixed-voltage MCU/module rails.', 'txt'],
    [1, 'RS-232 Line Driver / Receiver (MAX232)', 'voltage_doubler', 2, '±5 to ±15 V charge pump', 'Legacy COM transceiver', 'Generates bipolar ±10 V RS-232 signaling directly from a single 5 V/3.3 V supply.', 'txt'],
    [1, 'RS-485 Half-Duplex Differential Transceiver', 'bus_rs485', 2, '120 Ω term + failsafe bias', 'Multi-drop differential bus', 'Communicates reliably up to 1.2 km across noisy factory floors with up to 32+ nodes.', 'txt'],
    [1, 'RS-422 Full-Duplex Differential Link', 'bus_rs485', 2, 'Separate TX± and RX± pairs', 'Noise-immune point-to-point', 'Delivers simultaneous bidirectional high-speed links immune to common-mode hum.', ''],
    [1, 'CAN / CAN-FD Bus Transceiver Node', 'bus_rs485', 2, 'Split 60 Ω + 4.7 nF term', 'Automotive/robotic bus', 'Drives dominant/recessive differential frames with arbitration and fault tolerance.', 'txt'],
    [1, 'LIN Single-Wire Automotive Transceiver', 'mcu_interface_block', 2, '12 V open-collector slope', 'Low-cost vehicle sub-bus', 'Connects mirrors, seats, and HVAC nodes cheaply over one protected 12 V wire.', 'txt'],
    [1, 'I2C Open-Drain Pull-Up & Level Shifter', 'bus_i2c_pullup', 1, 'Rp = (V−Vol)/Iol, tr ≤ 300 ns', 'Bidirectional 2-wire bus', 'Shares SDA/SCL across multiple chips safely while handling mixed 1.8/3.3/5 V domains.', 'txt'],
    [1, 'SPI High-Speed Level Shifter & Termination', 'logic_level_shift', 2, 'Series 22–33 Ω damping', 'Clocked 4-wire bus', 'Matches fast MHz serial clock edges to prevent overshoot/ringing on ribbon cables.', 'txt'],
    [1, '1-Wire Single-Pin Parasitic Bus Interface', 'bus_i2c_pullup', 2, 'Strong pull-up for convert', 'DS18B20 single-wire link', 'Carries both bidirectional data and sensor operating power over one wire plus ground.', 'txt'],
    [1, 'I3C Mixed SDR/HDR Bus Front-End', 'bus_i2c_pullup', 3, 'Push-pull + open-drain mux', 'Next-gen sensor bus', 'Upgrades I2C speed 10× while keeping dynamic addressing and in-band interrupts.', ''],
    // 2: USB, Level Shifting & Power
    [2, 'USB-to-UART Bridge Interface', 'mcu_interface_block', 2, '90 Ω D± + ESD array', 'FTDI/CP2102/CH340 link', 'Bridges laptop USB enumerations smoothly to embedded MCU bootloaders and consoles.', 'txt'],
    [2, 'USB-C CC / Power Delivery (PD) Negotiation', 'mcu_interface_block', 3, '5.1 kΩ Rd / BMC protocol', 'USB-C sink/source port', 'Detects cable orientation and negotiates 5–48 V programmable power contracts safely.', 'txt'],
    [2, 'MOSFET Bidirectional I2C Level Shifter', 'logic_level_shift', 1, 'N-FET gate tied to V_low', 'Philips AN10441 shifter', 'Translates open-drain signals both directions automatically with zero direction pin.', ''],
    [2, 'USB VBUS Load-Switch & Overcurrent Guard', 'mosfet_switch', 2, 'Limits port surge to 500 mA+', 'USB host port guard', 'Protects laptop/SBC regulators from shorted downstream cables and hot-plug dips.', ''],
    [2, 'MCU Low-Power Decoupling & Ferrite Island', 'emc_pi_filter', 2, '100 nF/pin + AVDD LC', 'Clean MCU power tree', 'Prevents digital core switching transients from corrupting on-chip ADC readings.', ''],
    // 3: Digital I/O & Load Drivers
    [3, 'Opto-Isolated 24 V Digital Input Stage', 'opto_isolator', 2, 'Current-limit R + TVS + opto', 'PLC-grade GPIO input', 'Accepts industrial field signals cleanly while blocking ground-potential faults.', 'txt'],
    [3, 'General-Purpose GPIO Output Buffer Driver', 'bjt_relay_driver', 1, 'Extends pin drive >20 mA', 'MCU pin booster', 'Drives buzzers, LEDs, and external logic safely beyond MCU pad current limits.', 'txt'],
    [3, 'Flyback-Protected Relay Output Driver', 'bjt_relay_driver', 1, 'NPN/NFET + 1N4148/SS14', 'MCU relay module', 'Interfaces delicate 3.3 V GPIOs safely to high-current inductive electromechanical relays.', 'txt'],
    [3, 'Solenoid / Valve Inductive Driver Stage', 'mosfet_switch', 2, 'TVS fast decay clamp', 'Proportional coil drive', 'Switches heavy solenoid valves with fast turn-off freewheeling suppression.', 'txt'],
    [3, 'High-Side Smart Load Switch (Diagnostic)', 'mosfet_switch', 3, 'Current sense + open-load', 'Automotive/MCU HS switch', 'Switches resistive or lamp loads on positive rail with built-in fault flags.', ''],
    [3, 'Dedicated Optocoupler Input Filter Stage', 'opto_isolator', 2, 'RC + Schmitt cleans edge', 'Noise-reject opto input', 'Rejects coupled EMI bursts across industrial field wiring before MCU interrupts.', 'txt'],
    [3, 'Open-Drain Interrupt / Alert Combiner', 'bus_i2c_pullup', 1, 'Multiple ICs share 1 IRQ', 'Wired-OR alert bus', 'Allows dozens of peripherals to wake a sleeping MCU using one interrupt pin.', ''],
    // 4: Timing, Memory & Expansion
    [4, 'MCU Quartz Crystal Load Network', 'osc_crystal', 2, 'CL = C1·C2/(C1+C2) + Cstray', 'Pierce clock layout', 'Matches crystal resonant load capacitance cleanly for reliable startup and ppm accuracy.', ''],
    [4, 'External I2C/SPI EEPROM Interface', 'bus_i2c_pullup', 1, 'WP pin + pull-up + decoupling', 'Non-volatile config store', 'Preserves calibration constants and logs cleanly across power cycles.', 'txt'],
    [4, 'Real-Time Clock (RTC) + Supercap/Coin Backup', 'bus_i2c_pullup', 2, '32.768 kHz + diode switch', 'Calendar timekeeper', 'Maintains accurate wall-clock time autonomously while main system sleeps or unpowers.', 'txt'],
    [4, 'MicroSD / eMMC High-Speed Card Interface', 'mcu_interface_block', 2, 'Pull-ups + ESD + load SW', 'Removable flash slot', 'Adds gigabytes of removable logging storage with controlled power-cycle recovery.', ''],
    [4, 'External QSPI Flash XIP Interface', 'mcu_interface_block', 2, 'Matched lengths + Hold/WP', 'Execute-in-place flash', 'Expands MCU code memory transparently via 4-lane serial clock lines.', ''],
    [4, 'Parallel SRAM/LCD Bus (FSMC/EBI) Interface', 'mcu_interface_block', 3, 'Addr/Data latches + CE/OE/WE', 'External memory bridge', 'Connects fast parallel displays, FPGAs, or SRAM banks straight to MCU memory map.', ''],
    // 5: Embedded HMI & Sensing
    [5, 'Rotary Quadrature Encoder Hardware Filter', 'logic_debounce', 1, 'RC + Schmitt A/B/Push', 'Clean knob input', 'Stops erratic reverse counts caused by worn mechanical contact bounce.', 'txt'],
    [5, 'Row/Column Keypad Matrix Scanner', 'logic_gate', 1, 'Pull-ups + anti-ghost diodes', 'N×M button matrix', 'Reads up to N×M switches using only N+M GPIOs with multi-key rollover.', 'txt'],
    [5, 'MCU ADC Anti-Alias & Clamp Front-End', 'rc_lpf', 2, 'R + C + Schottky to rails', 'Rugged analog input', 'Protects ADC multiplexers against overshoot while attenuating high-freq noise.', ''],
    [5, 'Digital Potentiometer MCU Trim Driver', 'bus_i2c_pullup', 2, 'SPI/I2C wiper control', 'Firmware gain/offset trim', 'Automates factory calibration and dynamic gain settings straight from firmware.', 'txt'],
    [5, 'SWD / JTAG Debug & ISP Programming Header', 'mcu_interface_block', 1, 'VTref + pull-up/down + ESD', 'Firmware debug port', 'Provides safe in-circuit flashing, single-stepping, and reset control.', ''],
    [5, 'Boot-Mode / Strap Resistor Configuration', 'voltage_divider', 1, 'Weak pull vs flash load', 'Safe MCU boot pin', 'Guarantees deterministic startup mode (Flash vs UART/DFU) without accidental bricks.', ''],
    [5, 'Piezo Buzzer / PWM Audio Alert Driver', 'bjt_relay_driver', 1, 'Shunt R drains piezo charge', 'MCU acoustic alert', 'Drives passive or active sounders brightly from 3.3 V pins without stressing GPIO.', ''],
    [5, 'External Watchdog + Manual Reset Supervisor', 'osc_555_monostable', 2, 'Pushbutton + WDI kick', 'Fail-safe MCU supervisor', 'Combines brownout hold, manual reset debounce, and firmware hang recovery.', ''],
    [5, 'I/O Expander (I2C/SPI 16-Bit GPIO)', 'bus_i2c_pullup', 1, 'Address straps A0–A2', 'PCF8575 / MCP23017 hub', 'Multiplies available MCU digital inputs and outputs cheaply over two bus wires.', ''],
    [5, 'Isolated Analog Input Daughter Interface', 'opto_isolator', 3, 'Iso power + Σ-Δ bitstream', 'Floating MCU sensor pod', 'Lets an embedded board sample sensors sitting hundreds of volts off ground.', '']
  ],

  'CAT-023': [
    // 1: IR Links & Proximity
    [1, 'Pulsed IR LED Transmitter Driver', 'bjt_relay_driver', 1, 'High-I_pk @ 10% duty', '38 kHz IR emitter', 'Boosts remote-control LED range using short high-current modulated pulses safely.', 'txt'],
    [1, 'IR Photodiode Transimpedance Receiver', 'tia_opamp', 2, 'Ambient-DC blocking + BPF', 'Fast IR link rx', 'Extracts weak modulated infrared pulses cleanly despite bright room lamps.', 'txt'],
    [1, '38 kHz IR Remote Decoder Front-End', 'opamp_noninv', 2, 'BPF + AGC + demodulator', 'TSOP-style IR rx', 'Strips 38 kHz carrier to output clean baseband NEC/RC5 logic bitstreams.', 'txt'],
    [1, 'Optical Slot Break-Beam Interrupter', 'opto_isolator', 1, 'Emitter + Schmitt rx', 'Object gate detector', 'Detects passing parts, coins, or limit flags reliably contactless.', 'txt'],
    [1, 'Reflective IR Object / Line Sensor', 'opamp_comparator', 1, 'Paired IR LED + photo-BJT', 'Robot line follower', 'Distinguishes dark/light tracks or short-range obstacles via reflected intensity.', 'txt'],
    [1, 'Ambient-Light-Canceling Pulsed IR Proxy', 'rf_demodulator', 3, 'Sync ON−OFF subtraction', 'Sunlight-immune proxy', 'Subtracts ambient sunlight sample from lit sample to sense reliably outdoors.', ''],
    [1, 'IrDA Short-Range Optical Data Transceiver', 'comm_block', 3, '3/16 pulse-width IR phy', 'Cable-free optical UART', 'Short-distance eye-safe point-to-point data link immune to RF interference.', ''],
    // 2: Laser & High-Power Emitters
    [2, 'Constant-Current Laser Diode Driver', 'howland_ccs', 3, 'Soft-start + ESD shunt', 'CW laser diode PSU', 'Prevents instant facet blowout from current spikes, transients, and static.', 'txt,laser'],
    [2, 'APC (Auto Power Control) Laser Feedback Loop', 'tia_opamp', 4, 'Monitor PD → servo I_ld', 'Constant-optical-power', 'Stabilizes emitted milliwatts tightly against laser aging and heating.', 'txt,laser'],
    [2, 'Pulsed Nanosecond Laser Diode Driver (LiDAR)', 'mosfet_switch', 4, 'GaN FET + low-L loop', 'ToF laser pulser', 'Discharges capacitor in <5 ns for sharp centimeter-resolution range pulses.', 'laser'],
    [2, 'TEC (Peltier) Bidirectional Laser Temp Controller', 'bjt_hbridge', 4, 'PID ±0.01 °C wavelength', 'DFB laser thermal lock', 'Heats or cools optical emitter to hold exact nm wavelength in WDM/spectroscopy.', 'laser'],
    [2, 'Modulated High-Speed Bias-Tee Laser Driver', 'bias_tee', 4, 'DC threshold + AC data', 'MHz–Gbps direct-mod laser', 'Biases laser above lasing threshold while overlaying fast data modulation.', 'laser'],
    [2, 'Xenon Optical Pump Flash Trigger', 'hv_cockcroft_walton', 4, 'Simmer + kV trigger arc', 'Solid-state laser pump', 'Ionizes flashlamp gas to deliver intense microsecond optical pump bursts.', 'hv,laser'],
    // 3: Optical Detectors & Bias
    [3, 'Zero-Bias Photovoltaic Photodiode Amplifier', 'tia_opamp', 2, 'Ultra-low 1/f dark noise', 'Precision lux / lab PD', 'Eliminates dark current completely for slow precision optical power meters.', ''],
    [3, 'Reverse-Biased Photoconductive PIN TIA', 'fiber_pin_tia', 3, 'Low Cj → wide MHz BW', 'High-speed optical rx', 'Widens depletion region to slash junction capacitance for rapid optical edges.', ''],
    [3, 'APD (Avalanche Photodiode) HV Bias Supply', 'dc_boost', 4, '50–400 V temp-comp Vbr', 'High-gain optical bias', 'Tracks temperature drift of avalanche gain to maximize weak-light sensitivity.', 'txt,hv'],
    [3, 'PMT (Photomultiplier Tube) HV Divider Base', 'hv_cockcroft_walton', 4, '−800 to −1500 V dynodes', 'Single-photon detector', 'Provides stabilized ladder bias across dynodes for million-fold electron gain.', 'txt,hv'],
    [3, 'SiPM (Silicon Photomultiplier) Readout AFE', 'tia_opamp', 4, 'Fast pole-zero + HV trim', 'Solid-state photon counter', 'Amplifies fast Geiger-mode microcell pulses for PET imaging and LiDAR.', ''],
    [3, 'RGB Color Sensor (XYZ / Clear) Interface', 'bus_i2c_pullup', 2, 'Filtered photodiode array', 'Spectral color meter', 'Quantifies hue, CCT color temp, and illuminance digitally under white lighting.', 'txt'],
    [3, 'UV Index Photodiode (UV-A/B/C) Amplifier', 'tia_opamp', 3, 'Sub-nA low-Ib CMOS TIA', 'UV radiometer AFE', 'Reads picoamp solar/germicidal UV photocurrent cleanly with solar-blind diode.', 'txt'],
    [3, 'IR Thermopile Non-Contact Temp Amplifier', 'opamp_inst_3', 3, 'µV Seebeck + CJC NTC', 'Ear/IR thermometer AFE', 'Amplifies microvolt blackbody radiation voltage linearly with package temp compensation.', 'txt'],
    // 4: Optocouplers & Optical Encoders
    [4, 'Digital Transistor Optocoupler Isolator', 'opto_isolator', 2, 'CTR = Ic / If', 'Galvanic digital isolator', 'Bridges control signals across kV barriers using internal LED and phototransistor.', 'txt'],
    [4, 'High-Speed Logic-Gate Optocoupler (6N137)', 'opto_isolator', 2, '10–50 Mbps CMRR > 15 kV/µs', 'Fast isolated UART/SPI', 'Overcomes slow phototransistor Miller lag via integrated photodiode + preamp.', ''],
    [4, 'Linear Analog Optocoupler (IL300)', 'opto_isolator', 4, 'Servo PD linearizes CTR', 'Isolated analog feedback', 'Cancels LED nonlinearity via matched internal feedback photodiode inside op-amp loop.', ''],
    [4, 'Incremental Optical Quadrature Encoder Reader', 'logic_debounce', 2, 'A/B/Z differential slots', 'Precision motion encoder', 'Detects direction and micron/arc-second steps via phase-shifted light slits.', 'txt'],
    [4, 'Transmissive Rotary Tachometer RPM Sensor', 'opto_isolator', 1, 'Slotted disc → pulse train', 'Non-contact RPM counter', 'Counts wheel revolutions accurately without magnetic drag or dust sensitivity.', ''],
    // 5: Specialized Photonics
    [5, 'Optical Smoke Detector Scatter Chamber AFE', 'tia_opamp', 3, 'LED pulsed scatter + dark', 'Photoelectric fire alarm', 'Detects smoke particulates scattering angled IR light inside baffled dark chamber.', 'txt'],
    [5, 'Optical Pulse / Heart-Rate (PPG) Sensor AFE', 'tia_opamp', 3, 'AC/DC ratio + motion LPF', 'Finger/wrist pulse ox', 'Extracts faint pulsatile blood-absorption waves from massive static skin reflection.', 'txt'],
    [5, 'Dual-Wavelength Red/IR SpO2 Ratio Front-End', 'tia_opamp', 4, '660 nm / 940 nm TDM LED', 'Pulse oximeter front-end', 'Computes arterial oxygen saturation via ratio-of-ratios absorbance modulation.', 'med'],
    [5, 'Ambient Lux Meter (Log-Response Photodiode)', 'opamp_log', 3, 'Spans 0.01 to 100,000 lux', 'Wide-range luxmeter', 'Measures starlight to direct sunlight on one continuous logarithmic scale.', 'txt'],
    [5, 'Logarithmic Optical Density / Absorbance Reader', 'opamp_log', 3, 'A = −log10(I / I0)', 'Spectrophotometer AFE', 'Implements Beer-Lambert law directly in analog hardware for colorimeters.', ''],
    [5, 'Solar-Cell / LED Optical Audio Link (Li-Fi)', 'audio_lm386', 2, 'Analog AM visible light', 'Free-space optical audio', 'Demonstrates wireless sound transmission over a simple modulated flashlight/LED beam.', ''],
    [5, 'Fiber-Optic Analog Sensor Bridge (Intensity)', 'fiber_pin_tia', 3, 'EMI-free HV current probe', 'Optical isolation probe', 'Carries sensor amplitude safely through harsh MRI or megavolt switchyards.', ''],
    [5, 'Optical Dust / PM2.5 Scattering Sensor AFE', 'tia_opamp', 3, 'Gated LED pulse + sample', 'Air-quality particle meter', 'Reads sub-millisecond scattering pulses proportional to airborne particulate mass.', ''],
    [5, 'Optical Flame / Flicker (UV-IR) Detector', 'sallen_key', 3, '3–15 Hz flicker BPF + UV', 'Boiler/industrial flame', 'Distinguishes true hydrocarbon combustion flicker from static lamps and sunlight.', ''],
    [5, 'Quadrant Photodiode Beam-Position Tracker', 'opamp_diff', 4, 'ΔX=(A+D−B−C)/Σ', 'Laser alignment PSD', 'Computes micron-level X/Y beam centroid offset independent of total laser brightness.', '']
  ],

  'CAT-024': [
    // 1: PV Array & Charge Control
    [1, 'Solar Panel MPPT Buck/Boost Converter', 'solar_mppt_block', 3, 'P&O tracks V_mp · I_mp', 'Max power point tracker', 'Matches panel impedance continuously to extract 20–30% more energy than direct tie.', 'txt'],
    [1, 'Solar Panel Blocking Diode (Night Discharge)', 'solar_pv_bypass', 1, 'Schottky stops reverse I', 'Reverse-night blocker', 'Prevents charged battery banks from draining backward through dark solar panels.', 'txt'],
    [1, 'Solar Panel Bypass Diode String Guard', 'solar_pv_bypass', 1, 'Shunts shaded cells', 'Hotspot bypass diode', 'Stops shaded PV cells from overheating and dragging down entire series string current.', 'txt'],
    [1, 'PWM Solar Battery Charge Controller', 'mosfet_switch', 2, 'Low-cost bulk/float PWM', 'Off-grid 12/24 V PV chgr', 'Connects PV directly to battery via pulsed duty taper when panel matches battery V.', 'txt,batt'],
    [1, 'Solar Automatic Street-Light Controller', 'sensor_divider', 2, 'PV Voc = 0 triggers LED', 'Dusk-dawn PV lamp', 'Detects sunset straight from panel voltage drop to drive battery LED lamps automatically.', 'txt,batt'],
    [1, 'Solar Garden Light Boost Driver (QX5252)', 'dc_boost', 1, '1.2 V NiMH → white LED', 'Micro solar lamp', 'Harvests daylight into single NiMH cell and boosts automatically in darkness.', 'txt'],
    [1, 'Solar Panel I-V Curve Tracer Load', 'mosfet_switch', 3, 'Sweeps 0→Voc, logs Isc/Pmp', 'PV diagnostic sweeper', 'Applies electronically swept load to characterize shading, degradation, and Voc/Isc.', 'txt'],
    [1, 'Dual-Axis Solar Heliostat / Tracker Bridge', 'opamp_diff', 2, 'Compares East/West LDRs', 'Sun-following actuator', 'Drives actuator toward zero differential illumination keeping PV normal to sunlight.', ''],
    // 2: Solar Inverters & Grid-Tie
    [2, 'Solar Microinverter (Module-Level AC)', 'dc_flyback', 4, 'MPPT + flyback + unfold', 'Per-panel grid inverter', 'Converts single-panel DC cleanly to synchronized 50/60 Hz AC eliminating shade mismatch.', 'txt,mains,hv'],
    [2, 'PV Grid-Tie String Inverter (H-Bridge/NPC)', 'dc_inverter_hbridge', 5, 'PLL sync + LCL + MPPT', 'Rooftop grid inverter', 'Injects low-THD sinusoidal power locked to utility voltage phase and frequency.', 'txt,mains,hv'],
    [2, 'PV DC Power Optimizer (Series Boost/Buck)', 'dc_buck_boost', 4, 'Per-panel MPPT on string', 'MLPE optimizer', 'Allows shaded panels in a long HV string to run independently at peak power.', 'hv'],
    [2, 'Active Anti-Islanding Detection Loop', 'pll_block', 5, 'AFD/SMS frequency drift', 'IEEE 1547 grid safety', 'Disconnects PV inverter immediately when utility fails to protect line workers.', 'mains,hv'],
    [2, 'Solar Irradiance Reference Cell Readout', 'current_shunt_ina', 2, 'I_sc ∝ W/m² irradiance', 'Pyranometer AFE', 'Reads calibrated short-circuit photocurrent linearly proportional to solar insolation.', 'txt'],
    [2, 'String-Level DC Arc-Fault Detector (PV)', 'dsp_filter_block', 4, 'NEC 690.11 RF detector', 'Solar fire-safety AFCI', 'Spots dangerous sustained high-voltage DC arcs inside rooftop conduit runs.', 'hv'],
    [2, 'Rapid-Shutdown Module Disconnect Switch', 'mosfet_switch', 3, 'Drops rooftop V < 30 V/30s', 'Firefighter PV cutoff', 'Depowering rooftop strings rapidly on heartbeat loss or emergency pull switch.', 'hv'],
    // 3: Ambient Micro-Harvesters
    [3, 'Thermoelectric Generator (TEG) Harvester', 'dc_boost', 4, 'mV Seebeck → 3.3 V boost', 'Peltier heat harvester', 'Extracts usable power from tiny 1–20 °C temperature gradients across industrial pipes.', 'txt'],
    [3, 'Piezoelectric Vibration Energy Harvester', 'diode_bridge_filter', 3, 'Low-Vf rectifier + buck', 'Piezo AC-DC harvester', 'Rectifies mechanical flex/vibration AC bursts cleanly into storage capacitors.', 'txt'],
    [3, 'SSHI (Sync Switch Harvesting on Inductor)', '', 5, 'Flips piezo cap voltage', 'High-eff piezo harvester', 'Increases harvested piezo power 3–5× by cancelling internal electrode capacitance loss.', ''],
    [3, 'Electromagnetic Micro-Generator Harvester', 'diode_bridge_filter', 3, 'Sync MOS bridge + boost', 'Shaker/turbine harvester', 'Rectifies low-voltage coil oscillations from structural or machine vibration.', 'txt'],
    [3, 'RF Ambient Energy Harvester (Rectenna)', 'voltage_doubler', 4, 'Schottky Dickson + match', 'Wireless RF harvester', 'Converts milliwatt Wi-Fi/UHF/RFID ambient RF fields directly into DC trickle power.', 'txt,rf'],
    [3, 'Indoor Dim-Light Organic/a-Si PV Harvester', 'solar_mppt_block', 3, 'Nano-amp MPPT @ 100 lux', 'Indoor sensor harvester', 'Sustains BLE beacons indefinitely under ordinary office fluorescent/LED illumination.', ''],
    // 4: Ultra-Low-Power Path
    [4, 'Sub-50 mV Cold-Start Oscillator Harvester', 'dc_boost', 4, 'Meissner/xfmr self-start', 'Dead-battery cold start', 'Boots a harvesting PMIC from zero storage charge using mere tens of millivolts input.', 'txt'],
    [4, 'Nano-Power Energy-Harvesting Power-Path Mux', 'protection_polarity', 3, 'I_q < 300 nA source select', 'Harvester→cap→load mux', 'Prioritizes ambient energy, stores surplus, and switches seamlessly to backup coin cell.', 'txt'],
    [4, 'Energy-Aware Undervoltage Burst Release', 'opamp_schmitt', 3, 'Charges to 3.6 V → fires MCU', 'Intermittent compute latch', 'Prevents wireless node from brownout-looping while slowly banking µW trickle energy.', ''],
    [4, 'Fractional Open-Circuit-Voltage (FOCV) MPPT', 'opamp_sample_hold', 4, 'Samples Voc, holds 0.76·Voc', 'Zero-MCU analog MPPT', 'Tracks solar/TEG peak power continuously using µW periodic sample-and-hold.', ''],
    // 5: Supercap & Micro-Wind
    [5, 'Supercapacitor Constant-Current Charger', 'dc_buck', 2, 'Zero-V safe soft-charge', 'EDLC charge regulator', 'Charges multi-farad supercapacitors safely from empty (0 V short-like) to rated V.', 'txt'],
    [5, 'Supercapacitor Series Cell Balancer', 'bms_balancer', 2, 'Active/passive R or op-amp', '2.7 V EDLC equalizer', 'Prevents mismatched leakage currents from overvoltaging individual 2.7 V supercaps.', 'txt'],
    [5, 'Small Wind Turbine 3-Phase Rectifier', '', 3, '3-phase Schottky B6', 'PM alternators → DC', 'Converts variable-frequency 3-phase AC from micro-wind blades into DC charging bus.', 'txt'],
    [5, 'Wind Turbine Diversion Dump-Load Controller', 'mosfet_switch', 3, 'Shunts overspeed to heater', 'Brake/OVP wind controller', 'Prevents turbine overspeed and battery overcharge by switching excess power to dummy load.', 'txt,hc'],
    [5, 'Micro-Hydro Permanent-Magnet Charge Reg.', 'dc_buck', 3, 'Wide-Vin continuous MPPT', 'Stream turbine regulator', 'Regulates continuous 24/7 waterwheel flow while clamping unloaded run-away voltage.', ''],
    [5, 'Dual-Input Hybrid Solar + Wind Combiner', 'protection_polarity', 3, 'ORed independent MPPTs', 'Off-grid hybrid controller', 'Merges day-peaking solar and night-peaking wind seamlessly onto one battery bank.', 'batt'],
    [5, 'Hydrogen Fuel-Cell Boost Conditioner', 'dc_boost', 4, 'Low-ripple current draw', 'PEM fuel-cell DC-DC', 'Draws smooth ripple-free current matching soft fuel-cell V-I droop curve.', 'hc'],
    [5, 'Solar-Powered MPPT Pump Inverter (VFD)', 'bldc_3ph', 4, 'No-battery PV direct drive', 'Agricultural pump drive', 'Matches borehole pump RPM straight to available live sunshine without lead batteries.', 'hv']
  ],

  'CAT-025': [
    // 1: Analog & PID Controllers
    [1, 'Op-Amp Proportional-Integral-Derivative (PID)', 'pid_control_block', 3, 'u = Kp·e + Ki∫e + Kd·ė', 'Analog 3-term controller', 'Combines instant, integral, and derivative error paths for fast zero-offset regulation.', 'txt'],
    [1, 'Analog Lead-Lag Dynamic Compensator', 'opamp_inv', 3, 'Adds phase margin at ω_c', 'Loop stability shaper', 'Stabilizes feedback plants against oscillation and sluggish settling.', ''],
    [1, 'Heater Proportional-PWM PID Controller', 'pid_control_block', 3, 'SSR time-proportioned duty', 'Thermal zone PID', 'Holds soldering iron, incubator, or reflow oven within ±0.2 °C of setpoint.', 'txt'],
    [1, 'Cascade Inner-Current / Outer-Voltage Loop', 'pid_control_block', 4, 'Fast inner slave loop', 'Dual-loop servo/SMPS', 'Rejects input/supply disturbances instantly before they disturb outer variable.', ''],
    [1, 'Bang-Bang Hysteretic Relay Controller', 'opamp_schmitt', 1, 'Switches ON < T1, OFF > T2', 'Deadband thermostat', 'Simplest oscillation-safe on/off regulation minimizing relay contact chatter.', ''],
    [1, 'Feedforward + Feedback Composite Control', 'pid_control_block', 4, 'Anticipates measured load', 'Disturbance-reject loop', 'Measures input disturbances proactively to correct output before error accumulates.', ''],
    // 2: Level, Flow & Irrigation
    [2, 'Overhead Water-Tank Level Controller', 'logic_flipflop', 1, 'Low-ON / High-OFF latch', 'Auto pump controller', 'Starts pump automatically when tank empties and stops cleanly at full mark.', 'txt'],
    [2, 'Pump Dry-Run Sump Protection Cutoff', 'opamp_comparator', 2, 'Cuts pump on zero flow/I', 'Dry-run guard', 'Shuts down water pumps swiftly when borewell/source runs dry to stop seal burnout.', 'txt'],
    [2, 'Water Overflow / Flood Alarm', 'opamp_comparator', 1, 'AC electrode → buzzer', 'Moisture alarm', 'Alerts occupants instantly upon rising sump water or plumbing leak contact.', 'txt'],
    [2, 'Soil-Moisture Automated Irrigation Valve', 'sensor_divider', 2, 'Cap probe + hysteresis', 'Smart drip controller', 'Energizes solenoid watering valve strictly while root-zone moisture falls below threshold.', 'txt'],
    [2, 'Conductive Non-Plating AC Level Probe', 'osc_555_astable', 2, 'AC square avoids electrolysis', 'Corrosion-free probe', 'Alternates electrode polarity rapidly so stainless tank probes never corrode or plate.', ''],
    [2, 'Float-Switch Latching Industrial Pump Starter', 'bjt_relay_driver', 1, 'Dual-float hysteresis', 'Sump/tank contactor', 'Rugged electromechanical control preventing rapid pump short-cycling.', ''],
    // 3: HVAC, Light & Climate
    [3, 'Electronic Temperature Thermostat', 'sensor_divider', 1, 'NTC/LM35 + Schmitt + relay', 'HVAC setpoint controller', 'Switches cooling or heating equipment cleanly with adjustable hysteresis band.', 'txt'],
    [3, 'Relative-Humidity Dehumidifier Controller', 'opamp_schmitt', 2, 'RH% threshold latch', 'Greenhouse/storage RH', 'Drives exhaust fans or misting solenoids based on calibrated humidity sensors.', 'txt'],
    [3, 'Temperature-Controlled Variable Fan Curve', 'mosfet_switch', 2, 'PWM rises smoothly w/ °C', 'Silent thermal fan ctrl', 'Keeps heatsinks cool while silencing fans during light ambient loads.', 'txt'],
    [3, 'Day-Night Dusk-to-Dawn Light Switch', 'sensor_divider', 1, 'LDR + delay + hysteresis', 'Auto outdoor lamp', 'Ignores brief car headlights or lightning flashes using RC delay before switching.', 'txt'],
    [3, 'Motion-Activated PIR Security Lighting', 'osc_555_monostable', 2, 'PIR + LDR inhibit + timer', 'Occupancy lamp switch', 'Triggers lights solely at night when movement is sensed and holds on for adjustable T.', 'txt'],
    [3, 'Presence/Occupancy Relay Controller', 'bjt_relay_driver', 2, 'Dual-tech PIR + radar', 'HVAC/office energy saver', 'Cuts lighting and climate power reliably once rooms remain vacant past hold timer.', 'txt'],
    [3, 'Greenhouse Climate Multi-Loop Controller', 'pid_control_block', 3, 'Temp + RH + CO2 + vent', 'Agri-climate hub', 'Coordinates shade curtains, vents, heaters, and misting nozzles harmoniously.', 'txt'],
    [3, 'Automatic Ventilation / CO2 Exhaust Ctrl', 'opamp_schmitt', 2, 'VOC/CO2 ppm threshold', 'IAQ fresh-air damper', 'Modulates air exchange automatically to maintain safe indoor air quality.', 'txt'],
    // 4: Access, Doors & Traffic
    [4, 'Automatic Sliding Door Controller', 'bjt_hbridge', 2, 'Radar trigger + safety beam', 'Auto-door actuator', 'Opens door gently, reverses immediately if IR curtain breaks, and latches softly.', 'txt'],
    [4, 'Electronic Access-Control Maglock Driver', 'bjt_relay_driver', 2, 'Fail-safe/fail-secure + exit', 'Card/keypad door strike', 'Energizes 12/24 V magnetic lock safely with fire-alarm release and REX push override.', 'txt'],
    [4, 'Sequential Traffic-Light Controller', 'logic_counter', 2, 'CD4017 / FSM timed phases', '4-way signal controller', 'Cycles R-Y-G intersection states reliably with pedestrian-walk interlock.', 'txt'],
    [4, 'Parking Boom-Barrier Loop Controller', 'osc_colpitts', 3, 'Inductive vehicle loop', 'Gate barrier controller', 'Detects vehicle metal mass buried under pavement to trigger lift and prevent crush.', ''],
    [4, 'Elevator Floor-Limit & Interlock Logic', 'logic_gate', 3, 'Door-closed AND limit OK', 'Safety interlock chain', 'Prevents hoist motor energization unless landing/car doors are fully locked.', ''],
    // 5: Sequencers & Process Alarms
    [5, 'Timed Industrial Relay Sequencer', 'logic_counter', 2, 'Step-by-step T1..Tn', 'Multi-stage batch timer', 'Starts blowers, heaters, and conveyors in safe staggered order to cap peaks.', 'txt'],
    [5, 'Conveyor Optical Object Counter', 'logic_counter', 2, 'Break-beam + BCD display', 'Factory piece counter', 'Counts moving boxes/bottles reliably while ignoring double-bounce shadows.', 'txt'],
    [5, 'Production-Line Jam & Fault Alarm', 'osc_555_monostable', 2, 'Stalled belt → beacon/siren', 'Conveyor downtime alarm', 'Triggers flashing strobe and buzzer if product flow ceases past expected cycle.', 'txt'],
    [5, 'Motorized Quarter-Turn Valve Controller', 'bjt_hbridge', 2, 'End-stop limit switches', 'HVAC / pipe actuator', 'Drives reversing actuator cleanly until open/close microswitches drop coil power.', 'txt'],
    [5, 'Two-Hand Anti-Tie-Down Press Safety Ctrl', 'osc_555_monostable', 3, 'Both hands < 0.5 s sync', 'Industrial pinch guard', 'Requires simultaneous dual-button press within 500 ms so operator hands stay clear.', ''],
    [5, 'Star-Delta Three-Phase Motor Timer Starter', 'bjt_relay_driver', 3, 'Start Wye → Run Delta', 'Heavy induction starter', 'Cuts starting inrush current to ⅓ before switching seamlessly into full-torque delta.', 'mains,hv'],
    [5, 'Pump Lead-Lag Alternation Sequencer', 'logic_flipflop', 2, 'Swaps Duty/Standby each run', 'Dual-pump equalizer', 'Balances mechanical wear evenly across paired booster or sewage pumps.', ''],
    [5, 'Batch Process Weighing Cutoff Controller', 'opamp_comparator', 2, 'Fast/dribble dual setpoint', 'Hopper fill controller', 'Closes coarse valve near target weight then finishes trickle fill for exact mass.', '']
  ],

  'CAT-026': [
    // 1: CMOS Standard Cells
    [1, 'Static CMOS Inverter Cell (Sizing βp/βn)', 'mosfet_cmos_inv', 2, 'tp ≈ 0.69·Req·Cload', 'NOT standard cell', 'Fundamental matched-rise/fall silicon inverter optimizing switching point Vdd/2.', ''],
    [1, 'Static CMOS 2-Input NAND / NOR Cell', 'cmos_nand', 2, 'Universal pull-up/down net', 'Foundational ASIC cell', 'Compact 4-transistor logic primitives forming standard-cell library backbones.', ''],
    [1, 'AOI / OAI Complex CMOS Compound Gate', 'mosfet_cmos_gate', 3, 'Y = ¬(AB + CD) in 1 stage', 'Multi-function logic cell', 'Merges AND-OR-INV into single delay stage saving area, power, and capacitance.', ''],
    [1, 'CMOS Transmission-Gate Multiplexer Cell', 'mosfet_cmos_gate', 3, 'Compact 6T 2:1 MUX', 'Pass-transistor mux', 'Implements fast low-area multiplexers and latches inside high-speed datapaths.', ''],
    [1, 'Dynamic Domino Logic Gate', '', 4, 'Precharge + evaluate phases', 'High-speed CPU datapath', 'Drops pull-up stack capacitance for ultra-fast adders and register-file bitlines.', ''],
    [1, 'CMOS Schmitt-Trigger Pad Cell', 'opamp_schmitt', 3, '6-transistor hysteresis', 'Noise-immune IC input', 'Adds regenerative feedback inside silicon input cell to square slow external edges.', ''],
    [1, 'Clocked CMOS (C²MOS) Latch Cell', '', 4, 'Race-free pulsed latch', 'Low-power ASIC FF core', 'Immune to modest clock skew overlap without full transmission-gate routing.', ''],
    // 2: Biasing, Bandgap & Analog IC
    [2, 'Brokaw Silicon Bandgap Reference Cell', '', 4, 'Vbg = Vbe + (kT/q)K·ln(N)', 'Zero-TC 1.2 V IC ref', 'Balances negative-TC Vbe against PTAT ΔVbe inside ASICs and LDOs.', ''],
    [2, 'Constant-gm Self-Biased Reference Cell', 'bjt_current_mirror', 4, 'gm = 2(1−1/√K) / R', 'Supply-independent bias', 'Stabilizes IC amplifier transconductance and gain across VDD swings.', ''],
    [2, 'Two-Stage Miller-Compensated CMOS OTA', '', 4, 'Rz + Cc splits poles', 'Core analog IC op-amp', 'Standard rail-to-rail IC operational amplifier combining diff pair and CS stage.', ''],
    [2, 'Folded-Cascode High-Swing CMOS OTA', '', 4, 'Dominant pole at output cap', 'Self-compensated OTA', 'Achieves high gain and single-pole stability suited to fast switched-cap ADCs.', ''],
    [2, 'Rail-to-Rail Constant-gm Complementary Input', 'bjt_diff_pair', 5, 'NMOS + PMOS parallel pairs', 'R2R IO op-amp cell', 'Maintains flat loop gain and compensation across the entire 0–VDD input range.', ''],
    [2, 'Current-Feedback Operational Amplifier (CFA)', '', 4, 'BW nearly independent of gain', 'Wideband video/RF amp', 'Replaces high-Z voltage summing with low-Z inverting current input for >1 GHz slew.', ''],
    [2, 'PTAT / CTAT On-Die Thermal Sensor Core', '', 4, 'V_PTAT ∝ T (Kelvin)', 'Silicon die temp monitor', 'Tracks chip hotspot temperatures directly on die to trigger thermal throttling.', ''],
    [2, 'Chopper-Stabilized Auto-Zero IC Op-Amp', '', 5, 'Vos < 1–5 µV drift', 'Precision zero-drift cell', 'Continuously samples/cancels input offset voltage using switched-cap modulation.', ''],
    // 3: IC Clocking & Power Grid
    [3, 'Delay-Locked Loop (DLL) Deskew Block', 'pll_block', 4, 'Aligns clock edges, zero jitter accum', 'DDR/ASIC clock deskew', 'Uses voltage-controlled delay line instead of VCO to eliminate jitter accumulation.', ''],
    [3, 'Charge-Pump Integer-N CMOS PLL', 'pll_block', 4, 'PFD → CP → LPF → VCO → ÷N', 'On-chip clock multiplier', 'Multiplies low-frequency board crystal up to multi-GHz CPU/SerDes clocks cleanly.', ''],
    [3, 'Balanced H-Tree Clock Distribution Network', '', 4, 'Equal RC skew to every FF', 'Low-skew clock grid', 'Routes buffered clock hierarchically symmetrically across large multi-million-gate dies.', ''],
    [3, 'Power-Gating Header / Footer Sleep Switch', 'mosfet_switch', 4, 'High-Vth cutoff cuts I_leak', 'Sub-domain power island', 'Isolates idle CPU/AI cores from VDD/GND to eliminate static leakage power.', ''],
    [3, 'Multi-VDD Voltage Level-Shifter Cell (DCVS)', 'logic_level_shift', 4, 'Cross-coupled PMOS restore', 'Low-Vcore → I/O bridge', 'Translates 0.7 V core logic seamlessly up to 1.8 V/3.3 V I/O rails with zero static I.', ''],
    [3, 'Adaptive Body-Biasing (FBB/RBB) Substrate Gen', '', 5, 'Shifts Vth dynamically', 'Leakage vs speed knob', 'Modulates MOSFET well voltage to speed critical paths or freeze sleep leakage.', ''],
    [3, 'On-Chip Integrated Decoupling Cap Array', '', 3, 'MOS/MIM local charge bank', 'IR-drop suppressor', 'Absorbs picosecond switching dI/dt spikes directly next to clock and ALU rows.', ''],
    // 4: On-Chip I/O & ESD
    [4, 'Slew-Rate-Controlled Bidirectional Pad Driver', '', 4, 'Pre-driver staged fingers', 'ASIC GPIO pad ring', 'Controls output rise/fall slopes to reduce ground bounce and package ringing.', ''],
    [4, 'GGNMOS (Grounded-Gate NMOS) ESD Clamp', 'surge_mov_tvs', 4, 'Parasitic NPN snapback', 'On-chip pad ESD guard', 'Shunts multi-amp HBM/CDM static discharge safely off fragile nanometer gate oxides.', ''],
    [4, 'Power-Rail RC-Triggered BigFET ESD Clamp', 'mosfet_switch', 4, 'Transient RC turns on 1 ms', 'Active VDD-VSS ESD', 'Provides low-resistance rail discharge path during ESD while staying off normally.', ''],
    [4, 'LVDS Differential Transmitter/Receiver Pad', '', 4, '3.5 mA ±350 mV @ 1.25 V', 'High-speed IC link pad', 'Low-swing constant-current differential pad reducing power and EMI dramatically.', ''],
    [4, 'On-Chip eFuse / Laser-Trim Calibration Bank', '', 4, 'One-time programmable bits', 'Analog wafer trim', 'Stores post-fab offset, reference, and RC oscillator calibration permanently.', ''],
    // 5: Silicon Test & DFT
    [5, 'MUX-D Scan-Chain Flip-Flop Cell', 'logic_flipflop', 4, 'Shift mode tests internal FFs', 'DFT scan cell', 'Links thousands of internal registers into serial test chains for stuck-at fault coverage.', ''],
    [5, 'JTAG IEEE 1149.1 Boundary-Scan Cell', '', 4, 'Controls/observes I/O pins', 'Board-level DFT ring', 'Tests solder opens/shorts beneath dense BGA packages without physical bed-of-nails.', ''],
    [5, 'Built-In Self-Test (BIST) LFSR/MISR Wrapper', 'logic_shift_reg', 5, 'On-chip vector gen + hash', 'Autotest silicon block', 'Runs millions of memory/logic test cycles autonomously at full native clock speed.', ''],
    [5, 'Ring-Oscillator Process/Temp/Voltage Monitor', 'mosfet_cmos_inv', 4, 'Freq tracks TT/SS/FF corner', 'PVT canary sensor', 'Reports live silicon speed grade, voltage droop, and aging wear-out internally.', ''],
    [5, 'Current-Mirror Supply IDDQ Leakage Monitor', 'bjt_current_mirror', 5, 'Flags CMOS bridging defects', 'Quiescent defect screen', 'Spots microscopic oxide shorts via abnormally elevated static supply current.', '']
  ],

  'CAT-027': [
    // 1: SRAM Cell & Periphery
    [1, '6T Static RAM (SRAM) Bitcell', 'vlsi_sram6t', 3, '2 cross-inv + 2 NMOS acc', 'Standard cache cell', 'Fast volatile static cell storing 1 bit indefinitely without periodic refresh.', ''],
    [1, '8T Dual-Port / Read-Decoupled SRAM Cell', 'vlsi_sram6t', 4, 'Separate read port eliminates SNM upset', 'Low-Vdd stable SRAM', 'Decouples read disturbances so nanometer caches operate down to near-threshold Vdd.', ''],
    [1, '10T Ultra-Low-Voltage Subthreshold SRAM', 'vlsi_sram6t', 5, 'Full read/write margin @ 0.4 V', 'IoT leakage-cut SRAM', 'Maintains static noise margin cleanly inside ultra-low-energy wearable SoCs.', ''],
    [1, 'Differential Latch-Type SRAM Sense Amplifier', '', 4, 'Amplifies 50 mV ΔBL → rail', 'Fast bitline readout', 'Resolves tiny bitline discharge swings swiftly to halve array read energy & latency.', ''],
    [1, 'Bitline Precharge & Equalize Circuit', '', 3, 'Sets BL = BL̅ = VDD/2 or VDD', 'SRAM/DRAM precharge', 'Resets paired bitlines rapidly between accesses to ensure deterministic differential reads.', ''],
    // 2: DRAM & Refresh
    [2, '1T1C Dynamic RAM (DRAM) Bitcell', '', 3, '1 access FET + trench/stack C', 'High-density main RAM', 'Stores charge representing 1 bit compactly; requires periodic ms-scale refresh.', ''],
    [2, 'DRAM Folded-Bitline Cross-Coupled Sense Amp', '', 4, 'Restores destructive read', 'Regenerative DRAM SA', 'Amplifies charge-shared mV signal back to full rails rewriting cell automatically.', ''],
    [2, 'DRAM Row-Address / Refresh Timer Controller', 'logic_counter', 4, 'tREFI = 7.8 µs burst', 'Auto-refresh scheduler', 'Cycles wordlines invisibly before leakage decays stored charge below sense margin.', ''],
    [2, 'HBM / DDR Bank Precharge & Row-Hammer Guard', '', 5, 'Target-row refresh counter', 'Security-hardened DRAM', 'Tracks repeatedly hammered rows to refresh victims before adjacent bit flips occur.', ''],
    [2, 'eDRAM (1T1C / 3T) Embedded Cache Cell', '', 4, 'Logic-compatible dense RAM', 'On-die L4 cache', 'Trades slow refresh overhead for 3× density over 6T SRAM on processor dies.', ''],
    // 3: Non-Volatile Flash & EEPROM
    [3, 'Floating-Gate NOR Flash Cell', '', 4, 'CHE program / FN erase', 'XIP random-access flash', 'Supports fast byte-random read for executing boot firmware directly from non-volatile array.', ''],
    [3, 'Floating-Gate / Charge-Trap NAND Flash Cell', '', 4, 'Series string high density', 'SSD / mass-storage cell', 'Stacks cells in 3D vertical channels to reach terabit non-volatile storage per die.', ''],
    [3, 'EEPROM 2T Select+Memory Byte Cell', '', 4, 'Byte-granularity erase/write', 'Config NVM cell', 'Allows individual byte updates over 1M+ endurance cycles for calibration data.', ''],
    [3, 'Flash High-Voltage Wordline Charge Pump', 'voltage_doubler', 4, 'Generates 15–22 V on chip', 'Fowler-Nordheim pump', 'Produces tunnel programming/erasing high voltage strictly from 1.8–3.3 V core supply.', 'hv'],
    [3, 'Wordline Row Decoder with HV Level Shifter', '', 4, 'Steers V_pgm / V_read cleanly', 'Flash array decoder', 'Safely routes kilohertz high-voltage program pulses strictly to target memory page.', 'hv'],
    [3, 'ROM Mask / Diode-Matrix Lookup Array', '', 2, 'Hard-wired permanent bits', 'Boot ROM / LUT', 'Smallest area immutable non-volatile table storing initial chip bootloaders.', ''],
    // 4: Emerging Memories
    [4, 'STT-MRAM (1T-1MTJ) Magnetic Cell', '', 5, 'TMR high/low spin resistance', 'Non-volatile RAM speed', 'Stores bits via magnetic tunnel junction orientation for near-unlimited endurance.', ''],
    [4, 'ReRAM / OxRAM Filamentary Crossbar Cell', '', 5, 'Conductive filament R_on/off', 'Memristive NVM/AI array', 'Compact two-terminal resistive switch doubling as analog matrix-multiply synapse.', ''],
    [4, 'PCM (Phase-Change Memory) Chalcogenide Cell', '', 5, 'Amorphous vs crystalline R', 'Fast-write dense NVM', 'Uses controlled joule-heating pulses to toggle material resistance states reversibly.', ''],
    [4, 'FeRAM (1T1C / 2T2C) Ferroelectric Cell', '', 5, 'Polarization switching <10 ns', 'Ultra-low-energy NVM', 'Writes instantly at low voltage without charge pumps for medical/smart-meter logs.', ''],
    [4, 'Ternary Content-Addressable Memory (TCAM)', '', 5, 'Parallel 0/1/X matchline', 'Router lookup memory', 'Searches entire table in one clock cycle for IP routing tables and TLB caches.', ''],
    [4, 'OTP Antifuse Bitcell (Oxide Breakdown)', '', 4, 'Irreversible permanent short', 'Secure key storage', 'Provides tamper-resistant one-time programmable keys invisible to optical microscopy.', ''],
    // 5: Storage Controllers & Interfaces
    [5, 'DDR VTT Active Termination Regulator', 'reg_linear_3pin', 3, 'Sources/sinks ±1.5 A @ VDDQ/2', 'SSTL bus terminator', 'Eliminates transmission-line reflections on high-speed bidirectional DDR memory buses.', ''],
    [5, 'SSD Power-Loss-Protection (PLP) Holdup Bank', 'dc_boost', 4, 'Super/tantalum cap bank', 'Flush-cache energy reserve', 'Powers SSD controller long enough after AC cut to flush volatile DRAM write caches.', ''],
    [5, 'ECC Scrubbing & SECDED Memory Wrapper', '', 4, 'Background flip repair', 'Server/space RAM guard', 'Detects and corrects single-bit cosmic upsets automatically while logging multi-bit faults.', ''],
    [5, 'Multi-Bank Memory Interleaving Arbiter', 'logic_mux', 4, 'Hides precharge latency', 'High-BW DRAM controller', 'Pipelines row activations across independent banks to saturate bus bandwidth.', ''],
    [5, 'Differential Write-Driver & Column Mux', '', 3, 'Forces BL/BL̅ rail-to-rail', 'Array write path', 'Overrides stored latch state reliably across wide bitline RC loads.', ''],
    [5, 'Magnetic Disk / Tape Read-Channel Preamp', 'opamp_diff', 4, 'Low-noise head amp + PRML', 'HDD analog front-end', 'Amplifies microvolt inductive/TMR head pulses moving beneath spinning platters.', ''],
    [5, 'Dual-Supply Retention LDO for Deep-Sleep SRAM', 'reg_linear_3pin', 3, 'Drops VDD → 0.6 V idle', 'Data-retention rail', 'Cuts standby leakage 5× while keeping register/cache state intact overnight.', ''],
    [5, 'Write-Protect & Hardware Lockout Gate', 'logic_gate', 1, 'WP# hardware strap', 'Anti-brick flash guard', 'Blocks accidental software erases on boot sectors and calibration partitions.', '']
  ],

  'CAT-028': [
    // 1: Core Fabric Primitives
    [1, 'N-Input SRAM-Based LUT Logic Tile', 'logic_mux', 3, '2^N SRAM bits → MUX tree', 'FPGA configurable LUT', 'Implements any Boolean function of 4–6 variables via fast lookup multiplexer.', ''],
    [1, 'Dedicated Fast Carry-Chain Adder Slice', 'logic_adder', 3, 'Dedicated ripple/lookahead', 'FPGA arithmetic fabric', 'Eliminates general routing delay for wide counters, ALUs, and accumulators.', ''],
    [1, 'Switchbox / Routing Matrix Pass-MUX', 'logic_mux', 4, 'Segmented L/H wire hops', 'Programmable interconnect', 'Links logic tiles dynamically across chip using SRAM-controlled buffered muxes.', ''],
    [1, 'DSP48 / MAC Multiply-Accumulate Slice', '', 4, 'A×B + C pipelined ALU', 'FPGA math engine', 'Hardened multiplier-adder executing hundreds of GMAC/s for FIR, FFT, and AI.', ''],
    [1, 'Block RAM (BRAM) Dual-Port Tile', 'vlsi_sram6t', 3, 'True dual-port ECC tile', 'Embedded FPGA SRAM', 'Provides fast synchronous frame buffers, FIFOs, and ROM lookup tables.', ''],
    [1, 'Shift-Register LUT (SRL) Delay Cell', 'logic_shift_reg', 3, '1 LUT → 32-bit pipeline', 'Compact FPGA delay', 'Repurposes LUT SRAM bits into variable-tap serial shift registers.', ''],
    // 2: Configuration & Boot
    [2, 'JTAG Configuration & Debug Tap Chain', 'mcu_interface_block', 2, 'TMS/TCK/TDI/TDO ring', 'FPGA download port', 'Loads volatile bitstream and runs integrated logic analyzer cores in real time.', ''],
    [2, 'Active-Serial QSPI Flash Boot Circuit', 'mcu_interface_block', 2, 'Dual/Quad SPI bitstream', 'Auto-boot FPGA flash', 'Loads FPGA configuration automatically on power-up with CRC check and retry.', ''],
    [2, 'BPI Parallel NOR Fast-Boot Interface', 'mcu_interface_block', 3, '16-bit bus <100 ms PCIe boot', 'Rapid-boot FPGA store', 'Meets strict PCIe 100 ms enumeration window via high-bandwidth parallel boot.', ''],
    [2, 'Dual-Image Fallback / Golden Boot Guard', 'mcu_interface_block', 3, 'Auto-reverts on bad CRC', 'Fail-safe remote update', 'Recovers gracefully to factory golden bitstream if field OTA update corrupts.', ''],
    [2, 'INIT_B / DONE / PROGRAM_B Reset Hub', 'logic_debounce', 2, 'Open-drain status LEDs', 'Config status monitor', 'Coordinates external MCU reset release until FPGA fabric finishes configuring.', ''],
    // 3: Multi-Rail Power & Sequencing
    [3, 'Monotonic Core/Aux/IO Power Sequencer', 'logic_debounce', 3, 'VCCINT → VCCAUX → VCCO', 'FPGA startup supervisor', 'Prevents latch-up and excessive boot surge by bringing rails up in strict order.', ''],
    [3, 'High-dI/dt Point-of-Load (POL) Core Buck', 'dc_buck', 4, '0.7–1.0 V @ 10–100 A', 'FPGA core supply', 'Maintains ±3% regulation during abrupt DSP burst switching transients.', ''],
    [3, 'Ultra-Low-Noise MGT SerDes Analog Filter', 'emc_pi_filter', 4, 'Ferrite + LDO < 10 mVpp', 'Transceiver power island', 'Isolates multi-Gbps PLL clocks from noisy switching fabric ground bounce.', ''],
    [3, 'Low-ESR Multi-Decade PDN Cap Network', 'emc_pi_filter', 3, 'MLCC + bulk poly-tantalum', 'Target-Z decoupling', 'Flattens power-distribution impedance from kHz to hundreds of MHz.', ''],
    [3, 'Dynamic Voltage Scaling (DVS) PMBus Rail', 'dc_buck', 4, 'SmartVID trims Vcore', 'Power-adaptive FPGA', 'Adjusts core voltage down per individual silicon speed-grade fuse to save Watts.', ''],
    // 4: Clocking & SerDes Support
    [4, 'Low-Jitter LVDS / HCSL Crystal Diff Clock', 'osc_crystal', 3, 'RMS jitter < 150 fs', 'Transceiver ref clock', 'Supplies ultra-clean clock reference to FPGA multi-gigabit transceiver PLLs.', ''],
    [4, 'MMCM / PLL Clock Fanout & Phase Shift', 'pll_block', 3, 'Zero-delay skew alignment', 'Multi-clock synth tile', 'Generates exact unrelated bus, DDR, and pixel clocks from one input oscillator.', ''],
    [4, 'AC-Coupled SerDes Differential Lane', 'rc_hpf', 4, '100 nF 0402 matched pair', '10–56 Gbps FPGA lane', 'Bridges differing common-mode biases across optical cages, PCIe, and backplanes.', ''],
    [4, 'External Jitter-Cleaner PLL (Si5345) Tree', 'pll_block', 4, 'Attenuates recovered-clk jitter', 'Synchronous telecom clk', 'Cleans noisy recovered Ethernet/CPRI clocks before feeding back out to SerDes TX.', ''],
    [4, 'Global / Regional Clock Buffer Spine (BUFG)', '', 3, 'Low-skew dedicated route', 'Fabric clock backbone', 'Drives tens of thousands of flip-flops simultaneously within picosecond skew.', ''],
    // 5: I/O Banks & Expansion
    [5, 'Selectable VCCO Bank Level Translation', 'logic_level_shift', 2, '1.2 / 1.8 / 2.5 / 3.3 V banks', 'Multi-standard FPGA I/O', 'Interfaces legacy TTL, modern MIPI/LVDS, and DDR buses on one single package.', ''],
    [5, 'FMC / HSMC Mezzanine Expansion Carrier', 'mcu_interface_block', 4, 'VADJ negotiates via EEPROM', 'High-speed FPGA slot', 'Connects interchangeable ADC/DAC/RF cards with matched differential pairs.', ''],
    [5, 'On-Die Selectable LVDS 100 Ω Termination', '', 3, 'DIFF_TERM saves board R', 'Differential receiver pad', 'Places calibrated impedance termination straight at silicon pad minimizing stubs.', ''],
    [5, 'PMOD Protected Hobby Expansion Header', 'surge_mov_tvs', 1, 'Series 200 Ω + ESD clamp', 'Rugged 3.3 V breakout', 'Prevents accidental shorts on breadboard addons from damaging expensive FPGA pins.', ''],
    [5, 'DDR3/DDR4 VREF & VTT Memory Bank Support', 'voltage_divider', 3, '0.5% VDDQ/2 precision ref', 'FPGA DRAM channel', 'Biases high-speed SSTL/POD input slicing thresholds squarely at signal eye center.', ''],
    [5, 'Soft-Error SEU Configuration Scrubber', '', 5, 'CRC/Readback auto-repair', 'Spacecraft FPGA guard', 'Detects and repairs radiation-induced SRAM configuration bit flips continuously.', ''],
    [5, 'Single-Chip CPLD Instant-On Glue Logic', 'logic_gate', 2, 'NVM flash < 5 ms boot', 'Board power sequencer', 'Controls FPGA power sequencing, resets, and fan PWM before main rails wake.', ''],
    [5, 'Hardware-In-The-Loop DAC/ADC Test Bridge', 'adc_sar_block', 3, 'Deterministic μs loop', 'Real-time plant emulator', 'Runs digital twin motor/power models fast enough to stress real ECU firmware.', ''],
    [5, 'AXI-Stream DMA Scatter-Gather Interface', '', 4, 'Zero-copy CPU↔FPGA bus', 'SoC acceleration bridge', 'Transfers high-throughput camera/RF bursts seamlessly between fabric and DRAM.', '']
  ],

  'CAT-029': [
    // 1: CPU/GPU Power Delivery (VRM)
    [1, 'Multi-Phase CPU Vcore Sync Buck VRM', 'dc_buck', 4, '6–16 phases interleaved', 'Motherboard VRM', 'Converts 12 V ATX down to 0.6–1.35 V at hundreds of amps with ultra-fast transients.', 'hc'],
    [1, 'Integrated DrMOS Power Stage', 'dc_half_bridge', 4, 'Driver + HS/LS FET co-pack', 'Compact smart stage', 'Minimizes parasitic gate/source loop inductance to run 1 MHz+ CPU VRMs coolly.', 'hc'],
    [1, 'SVID / SVI3 / PMBus Voltage Telemetry Bus', 'bus_i2c_pullup', 4, 'Dynamic VID step commands', 'Digital VRM control', 'Lets processor request exact millivolt rails dynamically per turbo/sleep state.', ''],
    [1, 'Active Voltage Positioning (Load-Line Droop)', 'pid_control_block', 5, 'Vout = V_nom − R_LL · I', 'Transient-window saver', 'Lowers steady load voltage slightly so sudden release spikes stay below max spec.', ''],
    [1, 'GPU High-Current Transient Polymer Cap Bank', 'emc_pi_filter', 3, 'MLCC + POSCAP decoupling', 'Di/dt charge reservoir', 'Supplies sub-microsecond 500 A GPU shader bursts before VRM inductors respond.', 'hc'],
    // 2: System Clocking & Reset
    [2, 'Motherboard RTC / CMOS Battery Backup', 'protection_polarity', 1, 'CR2032 diode OR + 32 kHz', 'BIOS retention rail', 'Keeps timekeeping and BIOS configuration alive when mains AC is unplugged.', 'batt'],
    [2, 'PCIe / Chipset 100 MHz HCSL Clock Generator', 'pll_block', 3, 'SSC spread-spectrum 0.5%', 'PC system clock chip', 'Spreads clock energy gently across kHz to clear FCC radiated EMI limits.', ''],
    [2, 'ACPI Power-State Sequencer (S0/S3/S5)', 'logic_flipflop', 3, 'RSMRST# → SLP_S3# → PG', 'PC power-button logic', 'Orchestrates standby, sleep, hibernate, and clean active rail shutdown sequences.', ''],
    [2, 'ATX PSU PS_ON# / PWR_OK Handshake', 'logic_debounce', 2, 'Active-low start, 100–500 ms PG', 'Desktop PSU interface', 'Delays CPU reset release until all +12/+5/+3.3 V ATX rails stabilize inside spec.', ''],
    [2, 'Hardware Reset-Button Debounce & Delay', 'logic_debounce', 1, 'RC + supervisor IC', 'Clean cold-boot reset', 'Prevents double-reset glitches while guaranteeing minimum reset pulse assertion.', ''],
    // 3: Expansion & Bus Support
    [3, 'PCIe Lane AC-Coupling & Equalization', 'rc_hpf', 4, '220 nF 0402 matched caps', 'PCIe Gen3–5 serial lane', 'Decouples TX/RX common-mode levels across add-in GPUs and NVMe slots.', ''],
    [3, 'M.2 NVMe Slot Power & Hot-Swap eFuse', 'mosfet_switch', 3, '3.3 V / 3 A + PERST#', 'NVMe SSD interface', 'Provides regulated current-limited rails, CLKREQ#, and ESD protection for SSDs.', ''],
    [3, 'SMBus / I2C SPD Memory Telemetry Bus', 'bus_i2c_pullup', 2, 'Reads DDR timings/temp', 'DIMM EEPROM bus', 'Queries RAM speed profiles and thermal sensor alerts during POST training.', ''],
    [3, 'LPC / eSPI Super-I/O Legacy Bridge', 'mcu_interface_block', 3, 'Low-pin chipset bus', 'EC / keyboard / fan hub', 'Links embedded controller, BIOS flash, UART, and power buttons over few pins.', ''],
    [3, 'BMC / IPMI Server Out-of-Band Management', 'mcu_interface_block', 4, 'Separate standby MCU', 'Lights-out server ctrl', 'Monitors rails, fans, thermal logs, and remote KVM power cycles even while host sleeps.', ''],
    // 4: Thermal & Acoustic Control
    [4, '4-Pin PWM CPU Fan + Tachometer Circuit', 'mosfet_switch', 2, '25 kHz PWM + open-drain tach', 'Smart cooler header', 'Adjusts fan RPM linearly with die temp while reporting stalls cleanly.', ''],
    [4, 'CPU Remote Thermal Diode (PECI) Interface', '', 3, 'ΔVbe ideality-factor comp', 'Precision heatsink sensor', 'Reads real-time junction temperature inside processor die well before external case warms.', ''],
    [4, 'PROCHOT# Bi-Directional Thermal Throttle', 'bus_i2c_pullup', 2, 'Open-drain VRM/CPU wire', 'Emergency slowdown bus', 'Signals CPU instantly to drop clock frequency if VRM MOSFETS or cooler overheat.', ''],
    [4, 'AIO Liquid-Cooling Pump Speed Supervisor', 'osc_555_monostable', 2, 'Missing tach alarms CPU', 'Pump-fail safeguard', 'Halts machine immediately upon water-pump stoppage before thermal shutdown.', ''],
    // 5: Audio, Boot & Platform IO
    [5, 'POST Hex Debug Code Display Interface', 'logic_shift_reg', 2, '2-digit 7-seg latched port', 'Motherboard diagnostic', 'Displays live BIOS boot-phase codes to pinpoint RAM/CPU/GPU initialization faults.', ''],
    [5, 'SPI NOR BIOS Flash + Dual-ROM Recovery', 'mcu_interface_block', 2, 'SoIC-8 + write-protect', 'Firmware boot memory', 'Stores UEFI/BIOS firmware with optional hardware jumper swap to backup chip.', ''],
    [5, 'TPM 2.0 Hardware Security Module Bus', 'mcu_interface_block', 3, 'SPI/LPC encrypted keys', 'Measured-boot root', 'Safeguards OS disk encryption keys and verifies firmware cryptographic signatures.', ''],
    [5, 'HD-Audio Isolated Analog Island (Codec)', 'emc_pi_filter', 3, 'Split ground moat + LC', 'Quiet motherboard audio', 'Keeps CPU/PCIe high-frequency digital hiss out of headphone and mic jacks.', ''],
    [5, 'ATX 12VHPWR / Sense-Pin Power Negotiation', 'logic_gate', 3, 'SENSE0/1 pins set 150–600 W', 'High-power GPU header', 'Prevents overloaded cables by communicating PSU wattage limits to graphics cards.', 'hc'],
    [5, 'Thunderbolt / USB4 Retimer Sideband Ctrl', 'mcu_interface_block', 4, 'PD + I2C + high-speed mux', '40 Gbps combo port', 'Routes PCIe, DisplayPort, and USB4 dynamically across one reversible cable.', ''],
    [5, 'Bifurcated PCIe Clock Buffer / Mux', 'pll_block', 4, 'Splits ×16 → ×8/×8 or ×4×4', 'Server riser clock tree', 'Feeds phase-aligned 100 MHz clocks cleanly to independent multi-drive risers.', ''],
    [5, 'CMOS Clear / Recovery Jumper Circuit', 'logic_debounce', 1, 'Shorts VBATT to cap dump', 'BIOS reset switch', 'Restores corrupted overclock/boot settings safely back to factory defaults.', ''],
    [5, 'Platform Thermal Trip (THERMTRIP#) Latch', 'logic_flipflop', 2, 'Cuts ATX PSU instant', 'Silicon meltdown guard', 'Unconditionally shuts down ATX supply if CPU exceeds critical destructive temp.', '']
  ],

  'CAT-030': [
    // 1: Differential Signaling & SerDes
    [1, 'LVDS Differential Driver & 100 Ω Receiver', 'bus_rs485', 3, '3.5 mA → ±350 mV swing', 'Low-voltage diff signal', 'Drives hundreds of Mbps to Gbps with tiny EMI and steady supply current.', ''],
    [1, 'CML (Current-Mode Logic) Differential Stage', 'bjt_diff_pair', 4, '50 Ω pull-up to VDD', 'Multi-GHz SerDes buffer', 'Fast non-saturating logic stage powering 10–112 Gbps SerDes TX/RX front-ends.', ''],
    [1, 'PECL / LVPECL Differential Clock Driver', 'bjt_diff_pair', 4, 'Emit-follower 50 Ω to VTT', 'Ultra-low-jitter clock', 'Lowest additive jitter differential clock driver across telecom and test boards.', ''],
    [1, 'HCSL (High-Speed Current Steering) Driver', 'bjt_diff_pair', 3, '14 mA switched → 50 Ω GND', 'PCIe ref-clock driver', 'Ground-referenced differential clock requiring zero negative supply rails.', ''],
    [1, '8b/10b DC-Balanced Line Coder Logic', '', 4, 'Max run length = 5 bits', 'Embedded-clock encoder', 'Guarantees frequent edge transitions for CDR sync and zero DC wander across AC caps.', ''],
    [1, '64b/66b & PAM4 Gray Symbol Mapper', '', 5, '2 bits/baud, 4-level eye', '56–112 Gbps SerDes PHY', 'Doubles throughput inside identical channel Nyquist bandwidth over 4 voltage levels.', ''],
    // 2: Equalization & Integrity
    [2, 'CTLE (Continuous-Time Linear Equalizer)', 'bjt_diff_pair', 5, 'High-freq RC source peaking', 'Analog cable/PCB EQ', 'Boosts high-frequency attenuation lost to dielectric skin-effect before slicer.', ''],
    [2, 'DFE (Decision-Feedback Equalizer) Loop', '', 5, 'Cancels post-cursor ISI', 'Zero-noise-boost EQ', 'Subtracts delayed decoded symbol tails without amplifying high-frequency crosstalk.', ''],
    [2, 'TX FFE Pre-Emphasis / De-Emphasis Driver', '', 5, '3-tap FIR edge boost', 'High-speed pre-distortion', 'Boosts transitions relative to steady runs to open eye diagram at far receiver.', ''],
    [2, 'Active Protocol Redriver / Repeater', '', 4, 'Analog gain + CTLE boost', 'Long-trace extender', 'Extends USB/HDMI/PCIe reach cheaply across backplanes without full CDR re-timing.', ''],
    [2, 'CDR-Based Signal Retimer IC Stage', 'pll_block', 5, 'Resets jitter budget', 'Gen5/USB4 active cable', 'Recovers bitstream completely and re-transmits crisp edges clearing accumulated jitter.', ''],
    [2, 'Source-Series vs Thevenin Split Termination', 'voltage_divider', 3, 'Eliminates stub reflections', 'Matched line termination', 'Absorbs traveling electromagnetic waves completely at boundary matching Z0.', ''],
    // 3: Consumer High-Speed Buses
    [3, 'USB 3.x SuperSpeed Differential Link', 'rc_hpf', 3, '90 Ω diff + TX AC caps', '5–20 Gbps USB lane', 'Pairs full-duplex SuperSpeed SerDes lanes alongside legacy USB 2.0 compatibility.', ''],
    [3, 'HDMI / TMDS Differential Video Channel', 'bus_rs485', 3, '3 data + clk, 100 Ω diff', 'Digital display link', 'Transmits uncompressed HD/4K pixel streams with ultra-low-capacitance ESD clamps.', ''],
    [3, 'DisplayPort Main Link + AUX Channel', 'rc_hpf', 4, 'AC-coupled packetized lane', 'Embedded/external eDP', 'Eliminates separate pixel clock wire using embedded CDR and training handshakes.', ''],
    [3, 'MIPI CSI-2 / DSI D-PHY Hybrid Interface', '', 4, 'LP 1.2 V ↔ HS 200 mV mux', 'Camera / mobile display', 'Switches dynamically between low-power control mode and Gbps bursts per frame line.', ''],
    [3, 'SATA / SAS High-Speed Storage Link', 'rc_hpf', 3, '10 nF AC caps + OOB wake', 'Drive backplane SerDes', 'Carries 6–24 Gbps differential storage frames with staggered spin-up signaling.', ''],
    // 4: Memory & Board Interfaces
    [4, 'DDR4/DDR5 Fly-By Topology & VREF DQ', 'voltage_divider', 4, 'Write leveling deskews', 'Multi-DIMM clock/addr', 'Chains address/command pins past DIMMs sequentially to minimize reflections.', ''],
    [4, 'LPDDR4/5 Low-Swing Mobile DRAM Link', '', 4, '0.5–1.1 V VSSQ termination', 'Low-power wide memory', 'Cuts I/O dynamic switching energy drastically for phones, laptops, and AI edge.', ''],
    [4, 'PCIe Gen4/Gen5 High-Speed SerDes Channel', 'rc_hpf', 5, '85 Ω diff + low-Dk PCB', '16–32 GT/s expansion', 'Balances insertion loss, crosstalk, and vialess pad transitions across connectors.', ''],
    [4, 'CXL / UPI Cache-Coherent High-Speed Link', '', 5, 'Low-latency PCIe-phy mem', 'Data-center memory pool', 'Shares coherent accelerator/host memory across separate sockets with minimal overhead.', ''],
    [4, 'HyperBus / Octal-SPI DDR XIP Channel', 'mcu_interface_block', 3, '8-lane + DQS strobe', 'Fast low-pin flash/RAM', 'Reaches 400 MB/s memory bandwidth using only 12 compact microcontroller pins.', ''],
    // 5: Clock-Data Recovery & Jitter
    [5, 'Bang-Bang (Alexander) Phase-Detector CDR', 'pll_block', 5, 'Samples edge & data center', 'Half-rate SerDes CDR', 'Locks receiver clock directly onto incoming bitstream transitions without external clock.', ''],
    [5, 'Phase Interpolator (PI) Fine Timing Shifter', '', 5, '360° in 64/128 steps', 'Eye-centering Vernier', 'Blends quadrature I/Q clocks smoothly to steer sampling instant right into eye center.', ''],
    [5, 'Fractional-N Ultra-Low-Jitter Clock Cleaner', 'pll_block', 4, 'Sub-50 fs RMS jitter', '25G/100G telecom sync', 'Filters wandering reference noise using narrow-BW loop + ultra-clean LC-VCO.', ''],
    [5, 'Ultra-Low-C Common-Mode ESD Array (<0.3 pF)', 'surge_mov_tvs', 3, 'Preserves multi-GHz eye', 'USB4/HDMI2.1 ESD guard', 'Protects delicate SerDes transceivers without rounding picosecond edge times.', ''],
    [5, 'Common-Mode Choke for Differential SerDes', 'emc_cm_choke', 3, 'Blocks radiated skew noise', 'USB/HDMI EMI filter', 'Suppresses common-mode RF emissions caused by intra-pair P/N length skew.', ''],
    [5, 'Controlled-Impedance Via Back-Drill Transition', '', 4, 'Removes resonant stub', 'High-layer PCB SI block', 'Drills unused copper barrels away so multi-GHz signals suffer zero quarter-wave notches.', '']
  ]
};
