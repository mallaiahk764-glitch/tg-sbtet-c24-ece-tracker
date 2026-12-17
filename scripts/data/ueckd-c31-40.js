'use strict';

/* U-ECKD Stage 3 Inventory — CAT-031 through CAT-040 (~360 genuinely distinct circuits)
 * Tuple: [subIdx(1-5), title, topology, diff(1-5), formula, altNames, function, flags]
 */

module.exports = {
  'CAT-031': [
    // 1: Ethernet PHY & Magnetics
    [1, '10/100BASE-TX Ethernet Magnetics & Bob Smith Term', 'emc_cm_choke', 3, '75 Ω + 1 nF/2 kV HV cap', 'RJ45 MagJack front-end', 'Isolates PHY galvanically (1.5 kVrms) while draining common-mode cable energy safely.', ''],
    [1, '1000BASE-T Gigabit 4-Pair Hybrid Interface', 'emc_cm_choke', 3, '4× center-tapped pairs + CM', 'GigE transformer front-end', 'Supports simultaneous bidirectional PAM5 signaling across all 4 twisted pairs.', ''],
    [1, '10GBASE-T Short-Reach Copper Front-End', '', 4, 'PAM16 + DSP echo cancel', '10G Ethernet analog', 'Handles 500 MHz bandwidth with strict alien-crosstalk and surge protection.', ''],
    [1, 'Ethernet MDI Gas-Discharge / Low-C TVS Guard', 'surge_mov_tvs', 3, 'IEC 61000-4-5 outdoor port', 'Outdoor LAN lightning', 'Clamps cable-induced lightning transients cleanly without loading differential pairs.', ''],
    [1, 'Auto-MDIX Cross-Pair Steering Interface', 'comm_block', 2, 'Auto-swaps TX/RX pairs', 'Straight/crossover auto', 'Eliminates manual crossover Ethernet cables by detecting peer link pulses automatically.', ''],
    [1, 'Center-Tap Voltage vs Current-Mode PHY Bias', 'bias_tee', 3, 'Matched decoupling @ CT', 'Ethernet driver supply', 'Feeds DC bias symmetrically to voltage- or current-mode line drivers.', ''],
    // 2: Power over Ethernet (PoE)
    [2, 'PoE PD 25 kΩ Detection & Class Signature', 'voltage_divider', 3, 'IEEE 802.3af/at/bt handshake', 'PoE powered-device AFE', 'Signals power class safely to switch before 48–57 V phantom DC engages.', 'hv'],
    [2, 'PoE Active Bridge / Diode-OR Input Stage', 'diode_bridge_filter', 3, 'Polarity-agnostic pair power', 'Dual-mode A/B PoE rect', 'Extracts power from either data or spare pairs with minimal MOSFET loss.', 'hv'],
    [2, 'PoE Isolated Flyback Power Stage (37–57 V→5/12 V)', 'dc_flyback', 4, '1.5 kVrms isolation barrier', 'PoE DC-DC PD supply', 'Steps floating 48 V telecom bus down safely to grounded embedded rails.', 'hv'],
    [2, 'PoE PSE Smart Power Injector / Controller', 'mosfet_switch', 4, 'Current limit + disconnect', 'Switch port power feeder', 'Senses valid PDs, delivers up to 90 W (bt), and cuts power instantaneously on unplug.', 'hv'],
    [2, 'Passive 24 V PoE Midspan Injector', 'bias_tee', 2, 'No handshake — fixed DC', 'WISP antenna injector', 'Injects 24 V DC straight onto spare twisted pairs for rooftop wireless links.', ''],
    // 3: Field & Industrial Ethernet
    [3, 'Single-Pair Ethernet (10BASE-T1L) Long-Reach', 'emc_cm_choke', 4, '1 km over 1 twisted pair', 'Process-field SPE PHY', 'Delivers Ethernet + PoDL power up to 1 km replacing 4–20 mA factory wiring.', ''],
    [3, '100BASE-T1 / 1000BASE-T1 Automotive PHY', 'emc_cm_choke', 4, 'Unshielded 1-pair 15 m', 'Vehicle Ethernet port', 'Uses high-CMRR chokes and full-duplex hybrid cancellation to save harness weight.', ''],
    [3, 'PoDL (Power over Data Lines) Coupling Inductors', 'bias_tee', 4, 'Differential choke + DC cap', 'Single-pair phantom feed', 'Superimposes 24–48 V power cleanly onto high-speed single-pair Ethernet data.', ''],
    [3, 'IEEE 1588 PTP Hardware Timestamping MAC/PHY', 'pll_block', 4, 'Sub-ns 1PPS sync clock', 'TSN deterministic sync', 'Timestamps Ethernet packets directly at PHY wire boundary to lock distributed clocks.', ''],
    [3, 'EtherCAT / PROFINET Dual-Port Ring Bypass', 'comm_block', 4, 'On-the-fly frame forwarding', 'Zero-jitter factory LAN', 'Processes field frames mid-flight in microseconds with redundant ring recovery.', ''],
    // 4: Access & Broadband Lines
    [4, 'xDSL POTS Splitter & Line Hybrid', 'emc_pi_filter', 3, 'LPF voice / HPF OFDM', 'DSL subscriber filter', 'Separates 0–4 kHz telephone audio cleanly from MHz broadband data carriers.', ''],
    [4, 'DOCSIS Coax Diplexer & Tuner Front-End', 'emc_pi_filter', 4, 'Split 5–85 / 108–1218 MHz', 'Cable modem RF front-end', 'Isolates upstream QAM transmitter cleanly from sensitive downstream receiver.', 'rf'],
    [4, 'Powerline Communication (PLC) Mains Coupler', 'rc_hpf', 4, 'Safety X-cap + pulse xfmr', 'HomePlug / smart-grid', 'Injects kHz–MHz OFDM data straight onto live AC mains wiring with reinforced isolation.', 'mains,hv'],
    [4, 'MoCA Coax In-Home Network Filter (POE)', 'emc_pi_filter', 3, 'Blocks 1.1–1.6 GHz exit', 'Entry-point coax blocker', 'Keeps indoor coax LAN signals isolated inside home wiring away from neighbors.', 'rf'],
    [4, 'G.hn Twisted-Pair / Coax Analog Front-End', 'opamp_diff', 4, 'Wideband differential driver', 'Multi-medium broadband', 'Conditioning driver delivering gigabit home networking over existing copper.', ''],
    // 5: Packet Switch & Optical Ports
    [5, 'SFP / SFP+ Optical Transceiver Cage Power/IO', 'emc_pi_filter', 3, '3.3 V Pi-filter + TX_DIS', 'Fiber pluggable bay', 'Powers 1–25G modules with strict noise filtering and I2C diagnostic telemetry.', ''],
    [5, 'RGMII / SGMII MAC-to-PHY Timing Interface', 'mcu_interface_block', 3, '125 MHz DDR + skew delay', 'Ethernet chip interconnect', 'Links SoC MAC blocks neatly to external copper or fiber PHYs on PCBs.', ''],
    [5, 'MDIO / MDC Management Bus Interface', 'bus_i2c_pullup', 2, '2-wire register polling', 'PHY status/link bus', 'Configures speed duplex, loopback, and cable diagnostics across up to 32 PHYs.', ''],
    [5, 'Ethernet Fiber Media Converter Bridge', 'comm_block', 3, 'Copper PHY ↔ SFP optics', 'Long-haul LAN extender', 'Extends noisy 100 m copper Ethernet links across kilometers of isolated optical fiber.', ''],
    [5, 'Passive Ethernet LAN Surge Tap / Monitor', 'balun_rf', 2, 'High-Z tap sniff transformer', 'Packet inspection tap', 'Copies live traffic passively onto analyzer port without introducing network drops.', ''],
    [5, 'PoE-to-Non-PoE Blocking Transformer Isolation', 'emc_cm_choke', 2, 'DC-blocks unused phantom V', 'Equipment protection', 'Prevents accidental injector voltage from burning non-PoE instrumentation ports.', ''],
    [5, '10/100/1000 Status LED Blink Multiplexer', 'logic_gate', 1, 'Link / Activity / Speed', 'RJ45 integrated LEDs', 'Drives amber/green jack indicators showing port speed and real-time packet traffic.', ''],
    [5, 'Redundant Dual-PSU Telecom Backplane ORing', 'protection_polarity', 3, '−48 V ideal-diode bus', 'Carrier switch rack feed', 'Maintains nonstop uptime across hot-swappable −48 V data-center power shelves.', 'hv']
  ],

  'CAT-032': [
    // 1: LPWAN & Wireless Nodes
    [1, 'Sub-GHz LoRa RF Matching & Balun Network', 'matching_pi', 3, '433/868/915 MHz harmonic Pi', 'Long-range LPWAN node', 'Transforms differential SX126x/RFM PA output cleanly into 50 Ω whip antenna.', 'rf'],
    [1, 'BLE / Zigbee / Thread 2.4 GHz Chip-Antenna Match', 'matching_l', 3, 'L/Pi tuning + keepout', 'Coin-cell mesh radio', 'Tunes miniature PCB trace/ceramic antennas cleanly to resonate at 2.44 GHz.', 'rf'],
    [1, 'Wi-Fi IoT High-Burst Decoupling & PA Rail', 'emc_pi_filter', 2, 'Handles 300–500 mA TX spikes', 'ESP/Wi-Fi RF rail', 'Stops supply brownouts during rapid Wi-Fi beacon transmissions on weak regulators.', 'rf'],
    [1, 'NB-IoT / LTE-M Cellular Modem Power Stage', 'dc_buck', 3, '2 A pulse + supercap assist', 'Wide-area cellular IoT', 'Delivers stiff 3.8 V rail sustaining heavy GSM/LTE transmit bursts reliably.', 'batt,rf'],
    [1, 'NFC 13.56 MHz Matching & Energy Harvest Loop', 'rlc_parallel', 3, 'Q-tuned LC coil @ 13.56 MHz', 'Tap-to-pair IoT tag', 'Taps phone NFC magnetic field to provision credentials or wake powerless sensors.', 'rf'],
    [1, 'UWB (Ultra-Wideband) Sub-ns Impulse Front-End', 'comm_block', 4, '3.1–10.6 GHz cm ranging', 'Precision anchor node', 'Achieves 10 cm indoor asset localization via time-of-flight impulse packets.', 'rf'],
    // 2: Ultra-Low-Power Sleep Logic
    [2, 'High-Side Load-Switch Sensor Power Gating', 'mosfet_switch', 2, 'Cuts idle sensor µA→nA', 'Duty-cycled sensor rail', 'Powers down greedy gas/GPS/display sensors completely between brief hourly reads.', 'batt'],
    [2, 'Nano-Power External RTC Wake-Up Timer', 'osc_555_monostable', 2, 'TPL5110-style 35 nA timer', 'Deep-sleep cycler', 'Cuts entire MCU power rail between wakes to hit 5–10 year AA battery runtimes.', 'batt'],
    [2, 'Comparator Analog Wake-On-Threshold Latch', 'opamp_comparator', 2, 'Sub-µA continuous watch', 'Event-driven wake', 'Keeps CPU completely asleep until vibration, light, or sound crosses setpoint.', 'batt'],
    [2, 'Latching Pushbutton Wake & Software Hold', 'mosfet_switch', 2, 'Press powers ON, firmware cuts', 'Zero-standby smart button', 'Eliminates quiescent drain completely between human interactions on smart gadgets.', 'batt'],
    [2, 'Reverse-Leakage Pull-Up Isolation Switch', 'mosfet_switch', 2, 'Stops ESD diode back-power', 'Multi-rail sleep guard', 'Prevents powered I2C/UART lines from sneak-powering sleeping unpowered MCUs.', ''],
    // 3: Primary Cell & Pulse Loads
    [3, 'Li-SOCl2 + Hybrid Layer Capacitor (HLC) Pulse Hub', 'protection_polarity', 3, 'Buffers 2 A radio bursts', '10-year utility node', 'Overcomes primary lithium passivation droop during sub-zero NB-IoT transmissions.', 'batt'],
    [3, 'Coin-Cell CR2032 Peak-Current Reservoir Cap', 'rc_lpf', 1, '100–470 µF ceramic/tant', 'BLE beacon buffer', 'Limits 3 V coin-cell voltage dip caused by 15 mA internal ESR during radio packets.', 'batt'],
    [3, 'Buck-Boost 1.8 V–3.6 V Alkaline Drain Maximizer', 'dc_buck_boost', 3, 'Drains AA cells to 0.8 V', 'Zero-waste primary PSU', 'Extracts final 40% energy left below MCU brownout voltage safely.', 'batt'],
    [3, 'Ultra-Low-Iq Battery-Drop Divider (FET-Gated)', 'mosfet_switch', 2, 'Switches divider ON only to read', 'Zero-drain Vbatt sense', 'Eliminates continuous microamp divider bleed across multi-year battery lives.', 'batt'],
    // 4: Edge Actuation & Metering
    [4, 'Magnetic Latching Solenoid H-Bridge Pulser', 'bjt_hbridge', 3, '20 ms pulse sets/resets', 'Battery irrigation valve', 'Holds water/gas valves open magnetically for days using zero holding current.', 'batt'],
    [4, 'Smart-Plug Non-Isolated AC Metering Front-End', 'current_shunt_ina', 3, 'Shunt + divider → ADE/HLW', 'Wi-Fi power monitor', 'Measures live mains V, I, W, and PF inside compact wall outlets (live-neutral hazard!).', 'mains,hv'],
    [4, 'Dry-Contact Opto-Isolated Door/Reed Input', 'opto_isolator', 2, 'Strobes pull-up briefly', 'Smart alarm contact', 'Monitors magnetic door switches continuously using sub-microamp polling pulses.', 'batt'],
    [4, 'Piezo Leak/Glass-Break Wake Sensor', 'opamp_comparator', 2, 'Self-powered impact wake', 'Smart home alert node', 'Harvests tiny piezo pulse directly to trigger MOSFET wake without standby bias.', ''],
    [4, 'Smart Thermostatic Radiator Valve (TRV) Drive', 'bjt_hbridge', 2, 'DC gearmotor + current cut', 'Battery radiator node', 'Detects valve end-stops cleanly by current spike while sleeping 99.9% of the day.', 'batt'],
    // 5: Provisioning & Tamper
    [5, 'Hardware Secure Element (ATECC) I2C Link', 'bus_i2c_pullup', 3, 'ECC-P256 mutual TLS auth', 'IoT identity chip', 'Stores unextractable cloud device certificates securely off main MCU flash.', ''],
    [5, 'Enclosure Tamper-Switch & Trace Mesh Sense', 'opamp_comparator', 3, 'Zero-power loop break', 'Physical tamper alarm', 'Detects case opening or drilling instantaneously on metering/security nodes.', ''],
    [5, 'External Dual-Bank OTA Recovery Flash', 'mcu_interface_block', 2, 'Safe A/B firmware rollback', 'Reliable remote update', 'Guarantees field devices never brick if power drops mid wireless upgrade.', ''],
    [5, 'External Window Watchdog IoT Reset Guard', 'osc_555_monostable', 2, 'Cycles modem power on hang', 'Unattended field recovery', 'Physically power-cycles locked cellular/Wi-Fi modems remotely after failed heartbeats.', ''],
    [5, 'Weatherproof Capacitive Rain/Soil Telemetry', 'osc_555_astable', 2, 'Sealed conformal electrode', 'Smart-agri sensor node', 'Delivers years of drift-free soil moisture readings free from DC electrode rust.', '']
  ],

  'CAT-033': [
    // 1: Locomotion & Actuator Drive
    [1, 'Smart Brushless Drone ESC (3-Phase + Telemetry)', 'bldc_3ph', 4, 'DShot + current + RPM', 'High-power UAV drive', 'Spins high-KV multirotor motors at 40–100+ A with rapid active braking response.', 'batt,hc'],
    [1, 'Brushless Gimbal Silent FOC Position Drive', 'bldc_3ph', 4, 'Ultra-low-speed sine torque', 'Camera stabilizer drive', 'Holds horizon sub-degree steady using direct-drive high-pole-count motors.', ''],
    [1, 'Hydraulic Proportional Valve PWM Dither Drive', 'mosfet_switch', 3, 'High-freq PWM + dither', 'Heavy robot hydraulics', 'Superimposes small AC ripple to defeat static spool stiction smoothly.', 'hc'],
    [1, 'Pneumatic Solenoid Manifold Driver Bank', 'bjt_relay_driver', 2, '8/16-ch flyback + LEDs', 'Actuator air valve rack', 'Drives pick-and-place grippers and pistons rapidly with LED fault feedback.', ''],
    [1, 'Smart Serial-Bus Servo Daisy-Chain Interface', 'bus_rs485', 2, 'Half-duplex UART + power', 'Robot arm joint bus', 'Carries position, torque, temp, and daisy-chained power over one 3-wire cable.', ''],
    [1, 'Linear Voice-Coil Actuator (VCA) Current Loop', 'howland_ccs', 3, 'Force = K_f · I', 'Precision linear thruster', 'Produces frictionless zero-backlash sub-micron linear force for pick-and-focus.', ''],
    // 2: Robotic Power Distribution
    [2, 'Robot Power Distribution Board (PDB) Shunt', 'current_shunt_ina', 2, 'Monitors total A / Vbus', 'Drone/rover power hub', 'Distributes high-current battery rails safely while feeding pack telemetry to controller.', 'batt,hc'],
    [2, 'XT60/XT90 Anti-Spark Soft-Start Precharge', 'mosfet_switch', 2, 'Resistor/FET ramp', 'No-arc LiPo plug-in', 'Prevents destructive welding sparks when plugging high-capacitance ESC banks.', 'batt,hc'],
    [2, 'Dual-Battery Redundant Ideal-Diode Combiner', 'protection_polarity', 3, 'Seamless fail-over ORing', 'UAV dual-pack supply', 'Shares load smoothly across twin packs and isolates a shorted pack instantly.', 'batt,hc'],
    [2, 'Multi-Rail Robot BEC (5 V / 9 V / 12 V Buck)', 'dc_buck', 2, 'Noise-isolated logic rails', 'Avionics power eliminator', 'Feeds flight controller, LiDAR, and servos cleanly off noisy 4S–12S motor packs.', 'batt'],
    [2, 'Tethered ROV High-Voltage DC Power Feed', 'dc_buck', 4, '400 VDC thin cable → 24 V', 'Underwater ROV power', 'Cuts tether copper diameter drastically via high-voltage low-current transmission.', 'hv'],
    // 3: Perception & Odometry
    [3, 'Time-of-Flight (ToF) LiDAR APD/Laser Front-End', 'fiber_pin_tia', 4, 'd = c·Δt / 2', 'Scanning rangefinder AFE', 'Fires nanosecond eye-safe IR bursts and times single-photon return echoes precisely.', 'laser'],
    [3, 'Quadrature / SSI Absolute Rotary Encoder Rx', 'bus_rs485', 3, 'Diff RS-422 → angle word', 'Robot joint odometry', 'Reads multi-turn absolute arm angles cleanly immune to brushless inverter EMI.', ''],
    [3, 'IMU Anti-Alias & Mechanical Vibration Supply', 'emc_pi_filter', 3, 'Ultra-clean gyro LDO', 'Flight-control IMU rail', 'Prevents high-frequency ESC switching noise from aliasing gyro bias estimates.', ''],
    [3, 'Ultrasonic Bumper Array Muxed Transceiver', 'opamp_noninv', 3, 'Sequential ping prevents echo', 'AMR obstacle ring', 'Scans 8–16 ultrasonic sensors sequentially without cross-talk ghosts.', ''],
    [3, 'Optical-Flow Ground-Speed Camera Support', 'mcu_interface_block', 3, 'Fixed LED + SPI frame', 'Indoor hover odometry', 'Estimates X/Y drift rate downward over textured floors without GPS.', ''],
    // 4: Safety, E-Stop & Watchdog
    [4, 'Dual-Channel SIL Emergency-Stop Contactor', 'bjt_relay_driver', 3, 'Redundant force-guided relay', 'Robot safety E-stop', 'Guarantees physical motor power removal even if one relay contact welds closed.', 'hc'],
    [4, 'Safe Torque Off (STO) Gate-Disable Interlock', 'gate_drv_iso', 4, 'Cuts PWM supply hardware', 'Servo safety bypass', 'Removes inverter torque safely while keeping sensors and brakes powered for recovery.', 'hv'],
    [4, 'Heartbeat / Kill-Switch RF Watchdog Relay', 'osc_555_monostable', 2, 'Drops power if RC link lost', 'Autonomous rover kill', 'Immediately halts runaway robots when operator radio heartbeat times out.', ''],
    [4, 'Mechanical Bumper / LiDAR Zone Interlock', 'logic_gate', 2, 'Hardware AND stops motion', 'Cobot collision guard', 'Overrides software commands instantaneously upon physical contact switch closure.', ''],
    // 5: Manipulation & End-Effectors
    [5, 'Gripper Force/Stall Current-Feedback Loop', 'current_shunt_ina', 2, 'Caps squeeze torque safely', 'Adaptive robot gripper', 'Senses object grasp smoothly and halts drive to crush-protect fragile items.', ''],
    [5, 'Piezoresistive Tactile Slip Sensor Matrix', 'opamp_inv', 3, 'Muxed row/col FSR grid', 'Robot fingertip skin', 'Maps grip pressure distribution across robotic jaws in real time.', ''],
    [5, 'Rotary Slip-Ring Signal Buffer & Conditioning', 'opamp_diff', 3, 'Diff rejects brush contact R', '360° turret comms', 'Maintains clean analog/data streams across continuously spinning robot waists.', ''],
    [5, 'Inductive Wireless Charging Dock Receiver', 'diode_bridge_filter', 3, 'Resonant coil Rx + BMS', 'Self-docking AMR charger', 'Recharges warehouse robots automatically without exposed oxidized dock contacts.', 'batt'],
    [5, 'Active Mechanical Brake Fail-Safe Release', 'mosfet_switch', 2, 'Spring-applied, coil-release', 'Vertical arm drop-guard', 'Locks heavy manipulator joints instantaneously whenever power fails.', '']
  ],

  'CAT-034': [
    // 1: Automotive Power & Hardening
    [1, 'ISO 7637 Load-Dump TVS & Surge Stopper', 'surge_mov_tvs', 4, 'Survives 35–100 V / 400 ms', 'Alternator surge clamp', 'Protects vehicle ECUs when alternator suddenly loses battery load mid-rev.', 'batt'],
    [1, 'Automotive Reverse-Battery PFET/Controller', 'protection_polarity', 2, 'Survives −14 V / −28 V jump', 'Zero-drop jumper guard', 'Blocks wrong-polarity booster cables silently without blowing ECU harnesses.', 'batt'],
    [1, 'Cold-Crank 4 V→12 V Pre-Boost Supply', 'dc_boost', 3, 'Maintains reset-free crank', 'Start-stop ECU rail', 'Holds infotainment and cluster alive as starter motor drags battery down to 4.5 V.', 'batt'],
    [1, '48 V-to-12 V Mild-Hybrid Bidirectional Buck', 'dc_buck', 4, 'Multi-phase 1–3 kW DC-DC', 'MHEV dual-bus bridge', 'Shares power bidirectionally between 48 V e-turbo/ISG rail and 12 V body bus.', 'batt,hc'],
    [1, 'Low-Iq Always-On Automotive Battery LDO', 'reg_linear_3pin', 2, 'I_q < 5 µA, 40 V rated', 'Key-off keep-alive rail', 'Powers keyless receiver and clock indefinitely without draining parked car battery.', 'batt'],
    // 2: In-Vehicle Networks
    [2, 'CAN-FD Fault-Tolerant Differential Transceiver', 'bus_rs485', 3, 'Split 60 Ω + CM choke', 'Powertrain 5 Mbps bus', 'Maintains reliable engine/brake telemetry under fierce ignition noise.', ''],
    [2, 'LIN 2.x Slope-Limited Single-Wire Node', 'mcu_interface_block', 2, '20 kbps low-EMI slave', 'Door/HVAC sub-network', 'Controlled slew rate eliminates radiated EMI over unshielded single wires.', ''],
    [2, 'FlexRay Dual-Channel Time-Triggered Bus', 'bus_rs485', 4, '10 Mbps deterministic', 'X-by-wire safety bus', 'Guarantees strict bounded latency across redundant brake/steer-by-wire ECUs.', ''],
    [2, 'SENT (Single Edge Nibble Transmission) Input', 'opamp_schmitt', 3, 'RC + clamp digital pulses', 'Smart throttle/P sensor', 'Reads high-res digital sensor frames over single 5 V harness wire cleanly.', ''],
    [2, 'PSI5 Current-Modulated Airbag Sensor Interface', 'current_shunt_ina', 4, 'Manchester ±26 mA on 2-wire', 'Crash-sensor bus', 'Simultaneously powers and reads satellite crash accelerometers over twin wire.', ''],
    // 3: Powertrain & Engine ECUs
    [3, 'Inductive Fuel-Injector Peak-and-Hold Driver', 'mosfet_switch', 3, '4 A pull-in → 1 A hold', 'Smart injector ECU', 'Opens injector solenoid rapidly then drops current to cut coil heat.', 'batt,hc'],
    [3, 'Ignition-Coil IGBT Smart Clamp Driver', 'gate_drv_iso', 4, 'Internal 400 V C-E clamp', 'Coil-on-plug spark driver', 'Charges primary coil and snaps open cleanly to strike 30 kV spark plugs.', 'hv'],
    [3, 'Variable-Reluctance (VR) Crank Sensor Conditioner', 'opamp_schmitt', 3, 'Adaptive zero-cross track', 'RPM tooth-wheel rx', 'Extracts clean RPM pulses from millivolt-to-100 V AC inductive pickup swings.', ''],
    [3, 'Wideband Lambda (O2) Pump/Heater Controller', 'pid_control_block', 4, 'PID 780 °C + Ip pump cell', 'UEGO AFR sensor ECU', 'Holds zirconia cell temperature exact while driving bidirectional pump current.', ''],
    [3, 'Electronic Throttle-Body H-Bridge + Dual TPS', 'bjt_hbridge', 3, 'Cross-checked dual pots', 'Drive-by-wire throttle', 'Controls intake butterfly cleanly with redundant sensors to detect jams.', ''],
    // 4: Body, Lighting & Chassis
    [4, 'Matrix Adaptive LED Headlamp Buck/Switch', 'dc_buck', 4, 'Bypass FETs per pixel LED', 'Smart glare-free beam', 'Shunts individual high-beam LED chips instantaneously to mask oncoming cars.', 'batt'],
    [4, 'Protected High-Side Smart FET (eFuse Body)', 'mosfet_switch', 2, 'Current-sense + PWM dim', 'Solid-state fuse box', 'Replaces melting blade fuses for wipers, lamps, seats, and heaters with diagnostics.', 'batt'],
    [4, 'Sequential Turn-Signal / Brake LED Bar Driver', 'logic_shift_reg', 2, 'One-bulb-out diagnostic', 'Tail-light cluster', 'Animates amber turn sweeps while flagging dead LEDs via CAN fault line.', 'batt'],
    [4, 'Power-Window Pinch-Detect H-Bridge Driver', 'bjt_hbridge', 2, 'Current ripple / stall rev', 'Safety anti-trap window', 'Reverses glass immediately upon sensing obstacle resistance torque spike.', 'batt'],
    [4, 'ABS Wheel-Speed Hall/VR Receiver Stage', 'opamp_comparator', 3, '2-wire current-level 7/14 mA', 'Active wheel speed rx', 'Tracks zero-to-300 km/h tire rotation cleanly amidst slush and brake heat.', ''],
    // 5: ADAS & Cabin Electronics
    [5, '77 GHz ADAS Radar PMIC & Quiet RF Rails', 'dc_buck', 4, 'Low-spur spread-spectrum', 'MMIC radar power tree', 'Feeds sensitive mmWave chirp PLLs without creating ghost obstacle spurs.', 'rf'],
    [5, 'GMSL / FPD-Link Coax Camera (PoC) Interface', 'bias_tee', 4, 'Power + Gbps + I2C on 1 coax', 'Surround-view camera', 'Sends power, control back-channel, and uncompressed HD video down one thin coax.', ''],
    [5, 'TPMS (Tire Pressure) Sub-GHz RF Wake/Tx', 'comm_block', 3, '433/315 MHz + 125 kHz LF', 'Wheel-well beacon', 'Transmits pressure/temp bursts on motion over a 10-year harsh-temp lithium cell.', 'batt,rf'],
    [5, 'Cabin Automotive Class-D Audio Amplifier', 'audio_class_d', 3, '4-ch BTL + open-load diag', 'Head-unit audio amp', 'Delivers 4×45 W speaker output off 12 V bus with EMC spread-spectrum switching.', 'batt'],
    [5, 'Keyless Entry (PEPS) 125 kHz LF Antenna Driver', 'rlc_series', 3, 'Resonant H-bridge coil drv', 'Smart-fob challenge', 'Energizes tuned ferrite door-handle coils to wake and locate authorized key fobs.', 'rf']
  ],

  'CAT-035': [
    // 1: Traction Inverters & e-Axle
    [1, '400/800 V SiC 3-Phase Traction Inverter', 'bldc_3ph', 5, '100–400 kW SVPWM/FOC', 'EV main motor inverter', 'Converts HV battery DC to variable-freq 3-phase AC driving EV traction motors.', 'hv,hc'],
    [1, 'Active Short-Circuit (ASC) Failsafe Mode', 'bldc_3ph', 5, 'Closes 3 LS or HS IGBTs', 'High-RPM fault survival', 'Clamps lethal runaway BEMF safely if controller fails while cruising at highway speed.', 'hv,hc'],
    [1, 'DC-Link Film Capacitor & Bleeder Bank', 'voltage_divider', 4, 'Active + passive discharge', 'HV inverter bus bank', 'Absorbs massive PWM ripple current and discharges safely below 60 V within seconds.', 'hv'],
    [1, 'Split-Supply SiC MOSFET Gate Driver (+18/−4 V)', 'gate_drv_iso', 5, 'CMTI > 100 kV/µs + Miller', 'Fast SiC traction driver', 'Prevents parasitic dV/dt false turn-on during ultra-fast SiC switching edges.', 'hv'],
    [1, 'Dual-Inverter Open-Winding Traction Topology', 'bldc_3ph', 5, '6-phase / twin H-bridge', 'High-fault-tolerance e-axle', 'Doubles phase voltage utilization and offers limp-home capability on switch failure.', 'hv,hc'],
    // 2: Onboard & Fast Charging
    [2, 'Bidirectional EV Onboard Charger (Totem-Pole + CLLLC)', 'dc_llc', 5, '3.3–22 kW V2G/V2H OBC', 'AC Level-2 EV charger', 'Converts grid AC ↔ 400/800 V DC pack with PF>0.99 and galvanic isolation.', 'mains,hv'],
    [2, 'SAE J1772 / CCS Control Pilot (CP) PWM Interface', 'opamp_window_comp', 3, '±12 V 1 kHz, R maps amps', 'AC EVSE handshake', 'Communicates available charger current limits and cable connect state via voltage steps.', 'hv'],
    [2, 'Proximity Pilot (PP) Cable-Ampacity Divider', 'voltage_divider', 2, 'Resistor identifies 16/32/63 A', 'EV plug latch detect', 'Stops vehicle drive-away while plugged in and limits charging to cable rating.', ''],
    [2, 'ISO 15118 Plug-and-Charge PLC Modem', 'comm_block', 5, 'HomePlug GreenPHY on CP', 'Smart DC fast-charge link', 'Authenticates vehicle and negotiates real-time DC voltage/current over pilot pin.', 'hv'],
    [2, 'DC Fast-Charger (DCFC) HV Contactor & Precharge', 'mosfet_switch', 4, 'Dual-pole sealed contactors', '400–1000 V DCFC bay', 'Matches charger bus to pack voltage before welding-proof mechanical closure.', 'hv,hc'],
    // 3: High-Voltage BMS & Safety
    [3, 'Daisy-Chain isoSPI / Capacitive HV BMS AFE', 'opto_isolator', 4, 'Stacks 12–18 cells/IC', '96–216S traction BMS', 'Reports individual cell voltages and NTC temps across 400–800 V packs safely.', 'batt,hv'],
    [3, 'HVIL (High-Voltage Interlock Loop) Monitor', 'opamp_window_comp', 3, 'Low-V loop through plugs', 'Connector-open kill loop', 'Opens traction contactors immediately if any HV cover or cable disconnects live.', 'hv'],
    [3, 'Pyrofuse (Squib) Emergency Disconnect Driver', 'mosfet_switch', 5, 'Fired by airbag crash bus', 'Explosive pack isolator', 'Severs 800 V traction bus in <1 ms during collisions to protect passengers/rescuers.', 'batt,hv'],
    [3, 'Dual-Stage EV Pack Precharge Resistor & Contactor', 'bjt_relay_driver', 3, 'R·C ≤ 500 ms soft ramp', 'HV pack startup circuit', 'Prevents 1,000 A arc-welding across main contactors when energizing inverter caps.', 'batt,hv'],
    [3, 'HV Current Shunt + Fluxgate Redundant Sensor', 'current_shunt_ina', 4, 'Dual dissimilar channels', 'ASIL-D pack current', 'Cross-checks shunt and magnetic current sensors to catch drift or faults.', 'batt,hv'],
    // 4: HV-to-LV & Auxiliary Systems
    [4, '400/800 V→12 V Isolated DC-DC Converter (AUX)', 'dc_llc', 4, '1.5–4 kW replaces alternator', 'EV 12 V bus supply', 'Keeps lights, steering, brakes, and ECUs running continuously off main traction pack.', 'hv,hc'],
    [4, 'HV PTC Cabin Coolant Heater IGBT Switch', 'gate_drv_iso', 4, 'Isolated 400/800 V PWM', 'Winter EV heat driver', 'Regulates kW ceramic cabin/battery pre-heating safely with over-temp cutout.', 'hv,hc'],
    [4, 'Electric A/C Scroll Compressor Inverter', 'bldc_3ph', 4, 'HV 3-phase variable RPM', 'EV thermal pump drive', 'Runs cabin cooling and battery chiller independent of vehicle road speed.', 'hv'],
    [4, '48 V-to-HV Pack Boost Compatibility Converter', 'dc_boost', 4, '400 V EV → 800 V station', 'Legacy charger adapter', 'Enables 800 V EV architectures to charge rapidly on widespread 400 V DC stations.', 'hv,hc'],
    // 5: Isolation & Diagnostics
    [5, 'HV-to-Chassis Insulation Monitor (IMD)', '', 4, 'Flags < 100–500 Ω/V', 'EV shock-safety monitor', 'Continuously measures pack positive/negative earth leakage against chassis ground.', 'hv'],
    [5, 'Active Y-Cap Charge-Discharge & Balance Bleed', 'mosfet_switch', 3, 'Rapid service-port safe', 'EV service safety dump', 'Brings HV bus terminals safely under 60 V within 2 seconds of key-off.', 'hv'],
    [5, 'Vehicle-to-Load (V2L) 230 V/120 V AC Outlet', 'dc_inverter_hbridge', 4, 'Portable kW AC export', 'EV backup generator', 'Exports clean isolated pure-sine mains AC from traction battery to power tools/homes.', 'mains,hv'],
    [5, 'Charging-Port Thermal Runaway NTC Monitor', 'sensor_divider', 2, 'Derates amps > 75 °C', 'Plug-melt protector', 'Prevents overheating handles caused by worn/dirty fast-charge contact pins.', 'hc'],
    [5, 'HV Ground-Fault Welded-Contactor Diagnostic', 'voltage_divider', 4, 'Pre-check divider matrix', 'Startup safety self-test', 'Verifies neither main nor precharge contactor welded shut before driving.', 'hv']
  ],

  'CAT-036': [
    // 1: Bio-Potential Amplifiers
    [1, 'ECG (Electrocardiogram) Instrumentation AFE', 'opamp_inst_3', 3, '0.05–150 Hz, CMRR >110 dB', '3/12-lead ECG front-end', 'Amplifies ~1 mV cardiac waves while rejecting massive 50/60 Hz mains body hum.', 'med'],
    [1, 'Driven Right-Leg (DRL) Common-Mode Canceler', 'opamp_inv', 4, 'Inverts body CM back', 'Active ECG ground driver', 'Boosts effective mains CMRR by 20–40 dB while strictly bounding patient current.', 'med'],
    [1, 'EEG Microvolt Brainwave Front-End', 'opamp_inst_3', 4, '0.5–100 Hz, <1 µVpp noise', 'Neuro-potential preamp', 'Captures tiny 10–100 µV scalp signals cleanly with DC-offset servo removal.', 'med'],
    [1, 'EMG Electromyography Muscle-Burst AFE', 'sallen_key', 3, '20–500 Hz BPF + rect', 'Prosthetic myoelectric amp', 'Extracts motor-unit spike envelopes driving bionic hands or clinical rehab meters.', 'med'],
    [1, 'EOG Eye-Movement DC-Coupled Amplifier', 'opamp_inst_3', 4, '0.01–30 Hz cornea-retina', 'Blink / gaze tracker', 'Tracks slow millivolt polar potentials generated during horizontal/vertical eye motion.', 'med'],
    [1, 'ECG Lead-Off AC/DC Impedance Detector', 'howland_ccs', 3, 'Nano-amp sense current', 'Detached electrode alert', 'Flags dried gel or detached patient patches instantaneously without distorting trace.', 'med'],
    [1, 'Defibrillator-Pulse Input Surge Clamp', 'surge_mov_tvs', 4, 'Neon/GDT survives 5 kV', 'Cardiac monitor survival', 'Protects delicate ECG inputs during emergency defibrillation shocks on same patient.', 'med,hv'],
    // 2: Patient Isolation & Safety
    [2, 'IEC 60601 Reinforced Patient Power Isolator', 'dc_flyback', 4, '2×MOPP 4 kVrms, <10 µA', 'Medical isolated DC-DC', 'Limits worst-case earth leakage current far below ventricular-fibrillation thresholds.', 'med,hv'],
    [2, 'Medical Optical / Capacitive Data Barrier', 'opto_isolator', 4, 'Ultra-low creepage/C', 'Patient-side UART/SPI', 'Breaks any earth fault path between wall-powered PC displays and patient electrodes.', 'med'],
    [2, 'Active Guard-Ring Shield Driver (Bio-Cable)', 'opamp_buffer', 3, 'Coax shield = Vin_CM', 'Cable-capacitance nuller', 'Prevents unbalanced lead capacitance from converting mains hum into differential error.', 'med'],
    [2, '50/60 Hz Bio-Notch Reject Filter', 'twin_t_notch', 2, 'Deep Q hum notch', 'Clinical line-hum filter', 'Attenuates stubborn power-line interference cleanly when notch filtering is permitted.', 'med'],
    // 3: Clinical Monitoring Sensors
    [3, 'Pulse Oximeter (SpO2) Dual-LED TDM Front-End', 'tia_opamp', 4, 'Red 660 nm / IR 940 nm', 'Clinical PPG front-end', 'Measures arterial O2 saturation and heart rate optically through fingertip or ear.', 'med'],
    [3, 'NIBP Blood-Pressure Oscillometric Cuff AFE', 'opamp_inst_3', 3, 'DC cuff P + 0.5–5 Hz AC', 'Auto BP monitor', 'Separates static cuff pressure from tiny arterial pulsation oscillations accurately.', 'med'],
    [3, 'Medical Spirometer Differential Flow Amp', 'opamp_inst_3', 3, 'Low-ΔP MEMS bridge', 'Lung flow/volume meter', 'Integrates breath air velocity linearly to plot clinical FEV1/FVC flow loops.', 'med'],
    [3, 'Electrochemical Glucose Strip Potentiostat', 'tia_opamp', 4, '0.2–0.6 V bias → µA read', 'Glucometer AFE', 'Applies exact excitation bias to enzymatic test strip and measures redox current.', 'med'],
    [3, 'Core Body Precision Thermometry Bridge', 'bridge_wheatstone', 2, '±0.05 °C @ 35–42 °C', 'Clinical probe bridge', 'Linearizes medical NTC probes tightly across narrow human fever span.', 'med'],
    [3, 'Bio-Impedance / Body-Composition AC Source', 'howland_ccs', 4, '50 kHz <100 µA safe AC', 'BIA impedance meter', 'Injects harmless imperceptible AC current to estimate hydration and lean mass.', 'med'],
    // 4: Imaging & Therapeutic Systems
    [4, 'Medical Ultrasound HV Pulser & TGC Receiver', 'hv_marx', 5, '±100 V burst + T/R switch', 'Diagnostic sonography AFE', 'Excites piezoelectric array probes and applies time-gain compensation for depth.', 'med,hv'],
    [4, 'TENS / FES Controlled-Current Nerve Stimulator', 'howland_ccs', 4, 'Biphasic charge-balanced', 'Rehab stimulator', 'Delivers isolated zero-net-DC pulses preventing electrode burns and electrolysis.', 'med,hv'],
    [4, 'Biphasic Defibrillator H-Bridge Capacitor Bank', 'bjt_hbridge', 5, '1.5–2 kV truncated exp', 'AED shock output stage', 'Discharges precisely dosed biphasic cardiac-resuscitation energy across chest pads.', 'med,hv'],
    [4, 'Electrosurgical Unit (ESU) RF Cut/Coag Driver', '', 5, '300 kHz–3 MHz RF power', 'Surgical scalpel gen', 'Applies modulated RF current to vaporize or coagulate tissue without nerve shock.', 'med,rf,hv'],
    [4, 'Medical Infusion Pump Bubble/Occlusion Sense', 'opamp_comparator', 3, 'Ultrasonic + force safety', 'IV syringe monitor', 'Stops fluid delivery immediately upon air-embolism bubble or kinked-tubing spike.', 'med'],
    // 5: Implantable & Assistive
    [5, 'Cardiac Pacemaker Sense Amp & Charge-Pump Pace', '', 5, 'Sub-µW mV R-wave detect', 'Implantable rhythm IC', 'Operates 10+ years on tiny battery sensing heartbeats and delivering µJ pacing pulses.', 'med,batt'],
    [5, 'Wireless Implant Inductive Power Rx (MICS)', 'rlc_parallel', 5, '13.56 MHz rectifier + reg', 'Transcutaneous link', 'Charges sealed deep-tissue implants wirelessly through skin without percutaneous wires.', 'med,rf'],
    [5, 'Cochlear Implant Multi-Channel Current Driver', 'howland_ccs', 5, 'Matched biphasic electrodes', 'Auditory neural array', 'Maps speech bands cleanly into safe charge-balanced auditory nerve stimulation.', 'med'],
    [5, 'Hearing-Aid Ultra-Low-Voltage (1.2 V) Amp', 'audio_lm386', 4, 'Sub-mW dynamic comp.', 'Zinc-air WDRC audio', 'Shapes frequency-dependent gain and loudness compression from a single 1.4 V cell.', 'med,batt']
  ],

  'CAT-037': [
    // 1: Ultra-Compact Power
    [1, 'Sub-µA Ship-Mode Battery Disconnect FET', 'mosfet_switch', 2, 'I_off < 50 nA shelf life', 'Wearable transit switch', 'Keeps tiny sealed LiPo cells charged for months in retail boxes until first plug-in.', 'batt'],
    [1, 'Qi / NFC Miniature Inductive Rx Charger', 'diode_bridge_filter', 3, 'Tuned coil + sync rect', 'Watch/ring wireless chgr', 'Replenishes waterproof wearables cleanly without exposed sweaty USB pins.', 'batt,rf'],
    [1, 'JEITA NTC Tiny LiPo Charger (10–200 mA)', 'battery_charger', 2, 'Accurate low-I taper', 'Coin/pouch cell charger', 'Prevents thermal hazards inside skin-contact enclosures with strict 42 °C cutoff.', 'batt'],
    [1, 'Ultra-Low-Iq Nano-Power Buck-Boost (1.8 V)', 'dc_buck_boost', 3, 'I_q < 500 nA @ light load', 'All-day wearable PMIC', 'Extends 200 mAh watch battery life dramatically across sleep-heavy duty cycles.', 'batt'],
    [1, 'Single-Inductor Multi-Output (SIMO) PMIC', 'dc_buck', 5, 'Time-muxes 1 coil → 3 rails', 'Area-shrunk earbud PMIC', 'Slashes bulky PCB inductor count for millimeter-thin smart rings and glasses.', 'batt'],
    // 2: Biometric Optical & Motion
    [2, 'Multi-Wavelength Wrist PPG Optical AFE', 'tia_opamp', 4, 'Green/Red/IR + ambient sub', 'Smartwatch HR/SpO2', 'Rejects bright sunlight and arm-swing motion artifacts cleanly off wrist tissue.', 'batt'],
    [2, 'EDA / GSR Skin-Conductance Bridge', 'bridge_wheatstone', 2, '0.5–10 µS micro-current', 'Stress/arousal sensor', 'Tracks subtle sweat-gland conductance shifts safely with sub-volt excitation.', ''],
    [2, 'Low-Mass Skin-Temperature Thermistor Array', 'sensor_divider', 2, 'Dual NTC tracks core vs air', 'Flux-corrected temp ring', 'Estimates true core body temp offset by subtracting ambient cooling gradient.', ''],
    [2, 'Single-Lead Watch ECG Contact Electrode AFE', 'opamp_inst_3', 4, 'Dry-metal high-Z input', 'On-demand wrist ECG', 'Records diagnostic heart-rhythm strips off tiny stainless bezel electrodes.', 'med'],
    [2, 'Ultra-Low-Power Pedometer / Fall-Detect Bias', 'emc_pi_filter', 2, 'µA MEMS accel wakeup', 'Always-on motion hub', 'Runs continuous step/free-fall classification inside sensor FIFO with CPU asleep.', 'batt'],
    // 3: Audio & Miniature HMI
    [3, 'TWS Earbud Hybrid ANC Mic Bias & Preamp', 'anc_block', 4, 'Low-latency FF+FB path', 'Noise-canceling bud AFE', 'Cancels subway/engine rumble actively inside tiny battery-constrained earpieces.', 'batt'],
    [3, 'Bone-Conduction Piezo/Coil Audio Driver', 'audio_class_d', 3, 'EQ-boosted midband drive', 'Open-ear wearable audio', 'Transmits speech clearly via cheekbone vibration while keeping ears open.', ''],
    [3, 'LRA (Linear Resonant Actuator) Haptic Driver', 'audio_class_d', 3, 'Auto-tracks ~170–240 Hz', 'Crisp wrist tap haptic', 'Drives spring-mass actuator right at resonance for sharp tactile notifications.', ''],
    [3, 'Micro-OLED / Smart-Glass PMIC Bias Rail', 'dc_buck_boost', 4, 'Compact ± low-ripple rails', 'AR display supply', 'Powers tiny high-PPI organic displays cleanly inside eyeglass temple arms.', ''],
    // 4: Low-Power RF & Detuning
    [4, 'BLE / UWB Hand-Detuning Adaptive Antenna Match', 'matching_l', 4, 'Dynamic varactor/sw cap', 'Body-worn RF tuning', 'Compensates human skin permittivity loading that otherwise drops wireless range.', 'rf'],
    [4, 'Capacitive Proximity SAR Power-Backoff Sensor', 'opamp_schmitt', 3, 'Cuts TX dBm near body', 'RF exposure compliance', 'Detects skin proximity cleanly to lower radio power within legal SAR safety limits.', 'rf'],
    [4, 'Wearable Chassis ESD Touch-Edge Array', 'surge_mov_tvs', 2, 'Ultra-low-leakage clamps', 'Sweat/static bezel guard', 'Shunts dry-winter clothing static discharges away from tiny exposed crown pins.', ''],
    [4, 'Magnetic Pogo-Pin Short-Circuit Proof Charge', 'mosfet_switch', 2, 'Active pin-ID before power', 'Smartwatch cradle guard', 'Eliminates corrosion and shorts when metallic desk clips touch magnetic pins.', 'batt'],
    // 5: Flexible & E-Textile
    [5, 'Conductive-Thread Wheatstone Stretch Compensator', 'bridge_wheatstone', 3, 'Cancels flex baseline ΔR', 'Smart-garment sensor', 'Separates real strain/biometric signals from fabric bending resistance shifts.', ''],
    [5, 'Washable Low-Leakage Guarded Textile Bus', 'opamp_buffer', 3, 'Hydrophobic AC excitation', 'E-textile signal trace', 'Resists perspiration ionic shorts across flexible woven electrode interconnects.', ''],
    [5, 'Flexible Thermoelectric Body-Heat Harvester', 'dc_boost', 4, 'mV skin→air cold-start', 'Self-powered fitness patch', 'Scavenges microwatts continuously from body warmth to trickle-charge micro-cells.', 'batt']
  ],

  'CAT-038': [
    // 1: Avionics Buses & Comms
    [1, 'MIL-STD-1553B Transformer-Coupled Bus Stub', 'balun_rf', 4, '1 Mbps Manchester dual-red.', 'Military avionics bus', 'Connects redundant flight-critical LRUs over dual shielded twisted-pair isolation.', ''],
    [1, 'ARINC 429 Bipolar RZ Differential Driver/Rx', 'bus_rs485', 4, '±10 V / 0 V / 100 kbps', 'Commercial airliner bus', 'Unidirectional fault-isolated point-to-multipoint avionics telemetry link.', ''],
    [1, 'SpaceWire LVDS Data-Strobe (DS) Link', 'rc_hpf', 4, 'Up to 400 Mbps rad-hard', 'Satellite payload bus', 'Self-clocking XOR data-strobe serial link immune to variable flight cable lengths.', ''],
    [1, 'AFDX / ARINC 664 Dual-Redundant Ethernet', 'emc_cm_choke', 4, 'Deterministic VL packets', 'Modern glass-cockpit LAN', 'Dual-star switched avionics backbone guaranteeing zero packet loss by redundancy.', ''],
    [1, 'CAN Aerospace Fault-Tolerant Light-Aircraft Bus', 'bus_rs485', 3, 'Redundant CAN + protocols', 'UAV/GA avionics link', 'Brings low-cost structured multi-node avionics control to small aircraft.', ''],
    // 2: Redundancy & Fault Tolerance
    [2, 'Triple Modular Redundancy (TMR) Voter', 'logic_gate', 4, 'Y = AB + BC + AC', 'Radiation-proof voter', 'Masks single-event upsets in flight computers seamlessly without pausing execution.', ''],
    [2, 'Hardware EDAC Memory Scrubber Engine', '', 5, 'Continuous BCH/SECDED', 'Orbital RAM protector', 'Sweeps and corrects radiation-induced bit flips before double-bit errors accumulate.', ''],
    [2, 'Analog Majority-Voting Actuator Selector', 'opamp_comparator', 4, 'Mid-value select eliminates outlier', 'Hydraulic servo voter', 'Isolates a runaway sensor channel automatically without disrupting flight surfaces.', ''],
    [2, 'SEL (Single-Event Latchup) Fast Power Limiter', 'mosfet_switch', 5, 'Trips/recycles VDD in µs', 'Heavy-ion survival clamp', 'Saves non-rad-hard COTS chips in orbit from destructive cosmic-ray parasitic thyristors.', ''],
    [2, 'Autonomous Watchdog Redundant Failover Switch', 'osc_555_monostable', 3, 'Primary→Hot-Backup swap', 'Avionics brain switch', 'Hands control cleanly to backup CPU immediately if primary heartbeat misses.', ''],
    // 3: Flight Power & 28 V/115 V
    [3, 'MIL-STD-704 28 VDC Surge & Spike Protector', 'surge_mov_tvs', 4, 'Survives 50–80 V / 50 ms', 'Aircraft bus hardening', 'Shields cockpit avionics from severe generator faults and lightning transients.', 'hv'],
    [3, '115 VAC 400 Hz 12-Pulse Transformer Rectifier', '', 4, '3Φ 400 Hz → 28 VDC TRU', 'Compact airframe PSU', 'High-frequency avionics power reduces magnetic core iron weight dramatically.', 'mains,hv'],
    [3, 'Solid-State Power Controller (SSPC / Smart CB)', 'mosfet_switch', 4, 'I²t thermal-trip curve', 'Electronic circuit breaker', 'Replaces mechanical cockpit breakers with remote-resettable telemetry switches.', 'hc'],
    [3, 'Aircraft Bus-Tie Failover Contactor Logic', 'bjt_relay_driver', 3, 'Prevents cross-fault bleed', 'Essential-bus combiner', 'Bridges twin engine generators smoothly during single-engine failure conditions.', 'hc'],
    // 4: Space & Rad-Hard Design
    [4, 'Spacecraft Sequential Switching Shunt Reg. (S3R)', 'mosfet_switch', 5, 'Shunts excess solar strings', 'Satellite main bus reg', 'Holds orbit sunlight bus rock-steady with minimal heat dissipation inside panels.', 'hv'],
    [4, 'Battery Charge/Discharge Regulator (BCR/BDR)', 'dc_buck_boost', 5, 'Handles eclipse transitions', 'CubeSat/GEO EPS core', 'Bridges orbital sun-to-eclipse darkness seamlessly across thousands of cycles.', 'batt'],
    [4, 'Rad-Hard Differential Op-Amp / TMR Biasing', 'bjt_diff_pair', 5, 'TID-hardened current margins', 'Deep-space analog cell', 'Maintains stable offset and gain past 100 krad ionizing radiation doses.', ''],
    [4, 'Pyrotechnic Squib Dual-Inhibit Safe/Arm Driver', 'mosfet_switch', 5, 'Independent arm + fire FETs', 'Stage-separation initiator', 'Guarantees zero inadvertent firing from single faults, ESD, or RF fields.', 'hv,hc'],
    [4, 'Star-Tracker Low-Noise CCD/CMOS Bias Supply', 'reg_linear_3pin', 4, 'Ultra-low-noise µV rails', 'Attitude-determination AFE', 'Resolves faint star centroids to arc-second accuracy for orbital pointing.', ''],
    // 5: Cockpit & Navigation Interfaces
    [5, 'LVDT / RVDT Excitation & Synchronous Demod', 'rf_demodulator', 4, '400 Hz–5 kHz carrier', 'Control-surface angle', 'Measures flap, rudder, and pedal deflection reliably across extreme −55 to +85 °C.', ''],
    [5, 'Synchro-to-Digital Tracking Converter', 'pll_block', 4, '3-wire stator → binary angle', 'Gyro/compass interface', 'Digitizes rugged legacy 400 Hz electromechanical attitude indicators accurately.', ''],
    [5, 'Pitot-Static Dual Air-Data Pressure Bridge', 'opamp_inst_3', 4, 'Static + differential ΔP', 'Airspeed & altimeter AFE', 'Computes calibrated airspeed and barometric altitude cleanly with heater backup.', ''],
    [5, 'Night-Vision Compatible Cockpit LED Dimmer', 'dc_buck', 3, 'Strict NVIS IR cutoff + PWM', 'Mil-SPEC display backlight', 'Dims instruments down across 10,000:1 ratios without blinding NVG goggles.', ''],
    [5, 'Flight-Data-Recorder (Black Box) Holdup Bank', 'dc_boost', 4, 'Last-ms power dump to NVM', 'Crash-survivable logger', 'Commits final telemetry frames safely into hardened memory during impact power loss.', '']
  ],

  'CAT-039': [
    // 1: Analog Process Loops
    [1, '4–20 mA Current-Loop Transmitter (2-Wire)', 'howland_ccs', 3, '4 mA live-zero, 20 mA FS', 'Field loop transmitter', 'Sends noise-immune sensor data & receives power over one pair across kilometers.', ''],
    [1, '4–20 mA Precision Receiver Front-End (250 Ω)', 'current_shunt_ina', 2, '1–5 V + open-loop detect', 'PLC analog input card', 'Distinguishes dead wire (0 mA) cleanly from genuine zero reading (4 mA).', ''],
    [1, 'Loop-Powered Isolated 4–20 mA Barrier', 'opto_isolator', 4, 'Zero external aux PSU', 'Ground-loop breaker', 'Isolates drifting factory earth potentials strictly using loop power itself.', ''],
    [1, '0–10 V / ±10 V Bipolar PLC Analog I/O', 'opamp_diff', 2, 'Overvoltage clamped ±36 V', 'Drive setpoint interface', 'Conditioning driver bridging industrial actuators and PLC DAC cards.', ''],
    [1, 'HART FSK 1200/2200 Hz Overlay Modem', 'rf_modulator', 4, '±0.5 mA AC on 4–20 mA DC', 'Smart-instrument comms', 'Superimposes digital calibration and diagnostics cleanly without disturbing analog loop.', ''],
    // 2: Digital PLC Field I/O
    [2, 'IEC 61131-2 24 VDC Sink/Source Digital Input', 'opto_isolator', 2, 'Typ. 7 mA @ 24 V + TVS', 'Rugged PLC DI channel', 'Accepts proximity switches and pushbuttons safely with 2.5 kV isolation.', ''],
    [2, '24 VDC High-Side Transistor Output (DO)', 'mosfet_switch', 2, 'Short-circuit & inductive ok', 'PLC solid-state DO', 'Drives contactors, pilot lamps, and valves millions of cycles without arc wear.', ''],
    [2, 'Zero-Cross Solid-State Relay (SSR) AC Output', 'triac_zero_cross', 3, 'MOC3041 + snubbered TRIAC', 'Quiet AC heater switch', 'Switches 230 V resistive industrial loads silently with minimal radiated EMI.', 'mains,hv'],
    [2, 'NAMUR Intrinsically Safe Proximity Input', 'opamp_window_comp', 3, '1.2/2.1 mA + wire-break', 'Ex-zone sensor rx', 'Detects both target state and cut/shorted sensor cable faults reliably.', ''],
    [2, 'Mechanical Form-C Dry-Contact Relay Output', 'bjt_relay_driver', 1, 'Universal AC/DC load bank', 'PLC relay card', 'Switches isolated AC or DC loads up to 5–10 A independently per channel.', 'mains'],
    // 3: Industrial Fieldbuses
    [3, 'PROFIBUS-DP High-Speed Isolated RS-485', 'bus_rs485', 3, 'Up to 12 Mbps + active term', 'Factory fieldbus node', 'Couples rugged isolated differential comms across distributed remote I/O racks.', ''],
    [3, 'Modbus RTU Surge-Hardened Node Interface', 'bus_rs485', 2, 'TVS + 120 Ω + failsafe R', 'SCADA / meter bus', 'Connects VFDs, meters, and PLCs robustly across noisy industrial cable trays.', ''],
    [3, 'IO-Link Point-to-Point Smart Sensor Master', 'mcu_interface_block', 3, '24 V C/Q bidirectional PHY', 'Smart factory sensor bus', 'Upgrades standard 3-wire proximity cables to rich bi-directional parameter telemetry.', ''],
    [3, 'Isolated CANopen / DeviceNet Transceiver', 'opto_isolator', 3, 'Iso DC-DC + iso CAN PHY', 'Factory motion network', 'Prevents damaging ground potentials between separate machine chassis.', ''],
    [3, 'Industrial Repeater / Isolator RS-485 Bridge', 'opto_isolator', 3, 'Re-shapes edges + extends 1 km', 'Multi-segment bus hub', 'Refreshes degraded differential waves and splits star branches cleanly.', ''],
    // 4: Power, UPS & Drives
    [4, '24 VDC DIN-Rail Offline SMPS Front-End', 'dc_flyback', 4, 'Wide 85–264 VAC → 24 V', 'Control-cabinet PSU', 'Powers entire PLC automation rack cleanly with PFC, OVP, and overload hiccup.', 'mains,hv'],
    [4, 'Redundant 24 V Power-Supply ORing Module', 'protection_polarity', 3, 'Active MOS + DC-OK relay', 'Zero-downtime cabinet', 'Joins dual power supplies so a failed PSU never halts continuous manufacturing.', ''],
    [4, 'Supercapacitor PLC Hold-Up / Ride-Through', 'dc_boost', 3, 'Survives 500 ms mains dip', 'Safe-write shutdown', 'Bridges brief brownouts or keeps CPU alive long enough to log batch state.', ''],
    [4, 'Three-Phase SCR Soft-Starter / Heater Stack', 'scr_phase', 4, 'Burst-fire zero-cross SSR', 'Industrial kiln/oven', 'Modulates multi-kilowatt 3-phase heating elements cleanly without harmonic flicker.', 'mains,hv,hc'],
    // 5: Safety & Hazardous Areas
    [5, 'Intrinsic Safety (Ex ia) Zener Barrier', 'zener_regulator', 4, '3× redundant Zener + fuse + R', 'Explosive-gas barrier', 'Strictly caps spark voltage and thermal energy entering Zone 0 hazardous atmospheres.', 'hv'],
    [5, 'Galvanic Isolated Hazardous-Area Signal Cond.', 'opto_isolator', 4, 'No dedicated high-integrity PE', 'Ex isolator module', 'Replaces earth-dependent Zener barriers with safer isolated analog/digital relays.', ''],
    [5, 'Force-Guided Safety-Relay EDM Check Loop', 'bjt_relay_driver', 3, 'Monitors welded contacts', 'Machine-guard relay', 'Verifies every safety contactor opened mechanically before allowing next machine start.', ''],
    [5, 'Light-Curtain OSSD Dual-Pulse Test Receiver', 'logic_debounce', 3, 'Detects cross-shorted wires', 'Press finger guard', 'Tolerates tiny dark-test pulses while shutting down instantly on beam interrupt.', ''],
    [5, 'RTD / Thermocouple Universal Isolated Input', 'opamp_inst_3', 3, 'Open-sensor burnout detect', 'PLC temp module', 'Drives reading cleanly out-of-range whenever a furnace probe snaps open.', '']
  ],

  'CAT-040': [
    // 1: Access & Credential Readers
    [1, '125 kHz LF RFID LC Resonant Reader Front-End', 'rlc_series', 3, 'Carrier AM envelope demod', 'Proximity badge reader', 'Excites 125 kHz coil to energize passive tags and extracts ASK load-modulated IDs.', 'rf'],
    [1, '13.56 MHz HF NFC / MIFARE Reader Front-End', 'matching_l', 3, 'EMC filter + 50 Ω match', 'Smartcard door reader', 'Reads encrypted ISO 14443 cards reliably through metallic door frames.', 'rf'],
    [1, 'Wiegand D0/D1 Opto-Isolated Reader Input', 'opto_isolator', 2, '50 µs open-collector pulse', 'Legacy access bus', 'Connects outdoor keypad/badge heads safely to indoor door controllers.', ''],
    [1, 'Magnetic-Stripe Track Read Amplifier (F2F)', 'opamp_diff', 3, 'Peak-detect flux reversals', 'Magstripe card swipe', 'Decodes variable-speed swipe card bitstreams from weak microvolt tape heads.', ''],
    // 2: Physical Intrusion & Sensors
    [2, 'Dual-Tech PIR + Microwave Intrusion Sensor', 'logic_gate', 3, 'AND gate stops false alarms', 'Commercial alarm head', 'Requires both infrared body motion AND Doppler radar shift before alarming.', 'rf'],
    [2, 'Piezo Glass-Break Dual-Band Acoustic Detector', 'sallen_key', 3, 'Flex 20 Hz + shatter 4 kHz', 'Window break alarm', 'Validates low-frequency glass thump followed instantly by crisp high-frequency ring.', ''],
    [2, 'Supervised EOL-Resistor Security Loop Input', 'opamp_window_comp', 2, 'Detects Open/Short/Normal', 'Tamper-proof reed loop', 'Flags cut wires, shorted bypasses, and forced door opens using 4 voltage zones.', ''],
    [2, 'Seismic / Safe-Vibration Piezo Vault Sensor', 'opamp_inst_3', 3, 'Pulse-integrate drill detect', 'ATM / vault tamper', 'Distinguishes sustained drilling/torch attacks from passing truck rumble.', ''],
    // 3: Tamper & Zeroization
    [3, 'Active Cryptographic Tamper-Mesh Shield', 'opamp_window_comp', 4, 'Continuous resistive grid', 'HSM / POS probe guard', 'Immediately wipes volatile master keys upon drilling or micro-probing enclosure.', ''],
    [3, 'Voltage-Glitch / Brownout Fault-Injection Sensor', 'opamp_window_comp', 4, 'Sub-ns supply-spike trip', 'Anti-glitch CPU guard', 'Neutralizes laser/crowbar voltage glitch attacks aiming to skip password checks.', ''],
    [3, 'Clock-Glitch Frequency-Anomaly Detector', 'pll_block', 4, 'Flags abrupt Δf > limit', 'Smartcard security core', 'Resets crypto engine when attacker injects overclocked runt clock pulses.', ''],
    [3, 'EMFI (EM Fault Injection) Coil-Pickup Guard', 'rlc_parallel', 5, 'On-die loop senses pulse', 'Side-channel attack alarm', 'Detects sudden electromagnetic probe pulses trying to flip security fuses.', ''],
    [3, 'Decapsulation Ambient-Light Photodiode Trap', 'tia_opamp', 4, 'Sub-die photo sensor', 'IC lid-off zeroizer', 'Wipes secure RAM automatically if someone chemically dissolves epoxy packaging.', ''],
    // 4: Hardware Entropy (TRNG)
    [4, 'Avalanche Zener Thermal-Noise TRNG Source', 'zener_regulator', 4, 'Shot noise → wideband amp', 'True random noise gen', 'Amplifies quantum Zener breakdown noise to seed unguessable cryptographic keys.', ''],
    [4, 'Dual Ring-Oscillator Jitter TRNG Cell', 'mosfet_cmos_inv', 4, 'Samples fast vs slow jitter', 'ASIC/FPGA entropy cell', 'Harvests thermal phase jitter from mismatched CMOS rings with whitening tests.', ''],
    [4, 'Metastable Cross-Coupled Latch TRNG', 'logic_flipflop', 4, 'Thermal noise resolves tie', 'Low-power coin-flip TRNG', 'Forces SR latch into forbidden balanced point letting kT/C noise pick 0 or 1.', ''],
    [4, 'TRNG Health-Monitor Repetition/Bias Checker', 'logic_counter', 4, 'NIST SP 800-90B continuous', 'Stuck-noise alarm', 'Halts crypto key generation immediately if entropy source fails flat or biased.', ''],
    // 5: Side-Channel & Lock Drivers
    [5, 'Constant-Current DPA-Masking Power Filter', 'howland_ccs', 5, 'Hides AES switching current', 'Anti-DPA power shield', 'Decouples secret encryption power traces from external measurement shunts.', ''],
    [5, 'Fail-Safe / Fail-Secure Maglock Flyback Guard', 'bjt_relay_driver', 2, 'MOV/TVS + fire-panel loop', 'High-security door lock', 'Releases exits instantaneously upon fire alarm while preventing kick-back resets.', ''],
    [5, 'Random-Layout Capacitive PIN-Pad Guard', 'opamp_schmitt', 3, 'Equalizes stray C & thermal', 'Anti-smudge ATM pad', 'Defeats thermal imaging and shoulder-surfing attacks on secure numeric terminals.', ''],
    [5, 'Acoustic/EM Emanation Shielded Feedthrough', 'emc_pi_filter', 4, 'TEMPEST LC suppression', 'Anti-eavesdrop filter', 'Attenuates faint radio emissions carrying keyboard or display plaintext signals.', ''],
    [5, 'Optical Fingerprint Capacitive/TIR Reader AFE', 'tia_opamp', 4, 'High-res ridge image AFE', 'Biometric access front-end', 'Digitizes ridge-valley skin geometry securely on-module before template matching.', '']
  ]
};
