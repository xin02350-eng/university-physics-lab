(()=>{const rows=String.raw`
初速度 :: Initial speed
仰角 :: Launch angle
发射高度 :: Launch height
轨道半径 :: Orbit radius
周期 :: Period
船相对水速 :: Boat speed relative to water
水流速度 :: Current speed
船首偏角 :: Heading angle
河宽 :: River width
物块质量 :: Block mass
坡角 :: Incline angle
摩擦系数 :: Friction coefficient
斜面长度 :: Incline length
位移 :: Displacement
左侧质量 :: Left mass
右侧质量 :: Right mass
左物块质量 :: Left-block mass
右物块质量 :: Right-block mass
左物块初速 :: Initial left velocity
右物块初速 :: Initial right velocity
恢复系数 :: Coefficient of restitution
坡长 :: Slope length
刚体半径 :: Body radius
惯量系数 β :: Inertia coefficient β
入口半径 :: Inlet radius
喉部半径 :: Throat radius
体积流量 :: Volume flow rate
流体密度 :: Fluid density
入口表压 :: Inlet gauge pressure
左电荷 :: Left charge
右电荷 :: Right charge
电荷间距 :: Charge separation
探针中垂线高度 :: Probe height on the bisector
总电荷 :: Total charge
带电球半径 :: Charged-sphere radius
高斯面半径 :: Gaussian-surface radius
电荷分布 :: Charge distribution
均匀实心球 :: Uniform solid sphere
均匀薄球壳 :: Uniform thin shell
极板面积 :: Plate area
极板间距 :: Plate separation
初始/电源电压 :: Initial / supply voltage
相对介电常数 :: Relative permittivity
边界条件 :: Boundary condition
连接理想电源 :: Connected: fixed voltage
断开电源，固定电荷 :: Disconnected: fixed charge
电容 :: Capacitance
电阻 :: Resistance
电源/初始电压 :: Supply / initial voltage
过程 :: Process
从零充电 :: Charge from zero
从初始电压放电 :: Discharge from initial voltage
左导线电流 :: Left-wire current
右导线电流 :: Right-wire current
导线间距 :: Wire separation
右导线方向 :: Right-wire direction
同向电流 :: Parallel currents
反向电流 :: Opposite currents
粒子 :: Particle
电子 e⁻ :: Electron e⁻
质子 p⁺ :: Proton p⁺
导体棒长度 :: Rod length
匀速拉动速度 :: Constant pulling speed
回路电阻 :: Circuit resistance
电感 :: Inductance
总电阻 :: Total resistance
电源电压 :: Supply voltage
开关过程 :: Switching process
接通电源 :: Switch on
断开电源并续流 :: Switch off with a freewheel path
线圈匝数 :: Number of turns
线圈面积 :: Coil area
旋转频率 :: Rotation frequency
质量 :: Mass
劲度系数 :: Spring constant
振幅 :: Amplitude
初相位 :: Initial phase
曲线 :: Curve
速度 :: Velocity
加速度 :: Acceleration
单个振幅 :: Individual amplitude
频率 f₁ :: Frequency f₁
频率 f₂ :: Frequency f₂
相位差 :: Phase difference
合成方向 :: Superposition directions
同向：拍 :: Collinear: beats
垂直：李萨如 :: Orthogonal: Lissajous
阻尼系数 :: Damping coefficient
初始伸长 :: Initial extension
外力振幅 :: Driving-force amplitude
驱动/固有频率 :: Drive / natural frequency
波长 :: Wavelength
频率 :: Frequency
传播方向 :: Propagation direction
向右 :: Rightward
向左 :: Leftward
弦长 :: String length
张力 :: Tension
线密度 :: Linear density
模态阶数 :: Mode number
波腹振幅 :: Antinode amplitude
源间距 :: Source separation
屏距 :: Screen distance
源相位差 :: Source phase difference
发射频率 :: Emitted frequency
声速 :: Sound speed
声源朝向观察者速度 :: Source velocity towards observer
观察者朝向声源速度 :: Observer velocity towards source
孔径模式 :: Aperture configuration
单缝 :: Single slit
双缝 :: Double slit
多缝光栅 :: Multi-slit grating
缝宽 :: Slit width
缝中心间距 :: Slit-centre separation
光栅缝数 :: Number of grating slits
几何 :: Geometry
平行薄膜 :: Parallel film
球面薄隙：牛顿环 :: Spherical gap: Newton's rings
真空波长 :: Vacuum wavelength
入射介质折射率 :: Incident-medium index
膜折射率 :: Film index
基底折射率 :: Substrate index
膜厚/中心隙 :: Film thickness / central gap
球面曲率半径 :: Radius of curvature
光路 :: Optical configuration
线偏振光与检偏器 :: Linear polarisation and analyser
非偏振光与三片 :: Unpolarised input, three polarisers
入射强度 :: Incident intensity
中片/检偏器角 :: Middle / analyser angle
第三片角 :: Third-polariser angle
透镜类型 :: Lens type
会聚透镜 f>0 :: Converging lens, f>0
发散透镜 f<0 :: Diverging lens, f<0
焦距绝对值 :: Focal-length magnitude
物距 :: Object distance
物高 :: Object height
物质的量 :: Amount of substance
温度 :: Temperature
体积 :: Volume
摩尔质量 :: Molar mass
状态曲线 :: State plot
等温 p–V :: Isothermal p–V
等容 p–T :: Isochoric p–T
比较温度 :: Comparison temperature
速率阈值 :: Speed threshold
过程类型 :: Process type
等温 :: Isothermal
等压 :: Isobaric
等容 :: Isochoric
可逆绝热 :: Reversible adiabatic
初温 :: Initial temperature
初体积 :: Initial volume
末体积（等容忽略） :: Final volume (unused at fixed V)
末温（仅等容） :: Final temperature (fixed V only)
有效自由度 :: Effective degrees of freedom
单原子：3 :: Monatomic: 3
双原子：5 :: Diatomic: 5
热库温度 :: Hot-reservoir temperature
冷库温度 :: Cold-reservoir temperature
工质物质的量 :: Working-gas amount
起点体积 :: Starting volume
等温膨胀比 :: Isothermal expansion ratio
不可逆过程 :: Irreversible process
有限热体热接触 :: Two finite bodies in thermal contact
理想气体自由膨胀 :: Ideal-gas free expansion
气体/热体 1 物质的量 :: Amount in gas / body 1
热体 2 物质的量 :: Amount in body 2
初温 T₁ :: Initial temperature T₁
初温 T₂ :: Initial temperature T₂
初体积（自由膨胀） :: Initial volume (free expansion)
自由膨胀体积比 :: Free-expansion volume ratio
相对速度 β :: Relative speed β
事件位置 x :: Event position x
事件时刻 t :: Event time t
速度 β :: Speed β
静止能 m₀c² :: Rest energy m₀c²
温度 T :: Temperature T
灰体发射率 ε :: Grey-body emissivity ε
探测波长 λ :: Probe wavelength λ
逸出功 W :: Work function W
入射波长 λ :: Incident wavelength λ
光子散射角 θ :: Photon scattering angle θ
终止能级 nₗ :: Lower level nₗ
能级阶差 nᵤ−nₗ :: Level difference nᵤ−nₗ
质心动能 K :: Centroid kinetic energy K
初始位置标准差 σ₀ :: Initial position spread σ₀
势阱宽度 L :: Well width L
低能态量子数 n :: Lower-state quantum number n
高能态权重 a :: Higher-state probability a
入射动能 E :: Incident kinetic energy E
势垒高度 U₀ :: Barrier height U₀
势垒宽度 a :: Barrier width a
初始母核数 N₀ :: Initial parent population N₀
个 :: nuclei
母核半衰期 :: Parent half-life
子核半衰期 :: Daughter half-life
质子数 Z :: Proton number Z
中子数 N :: Neutron number N
候选末态 :: Candidate final state
μ⁻ + μ⁺（轻子对） :: μ⁻ + μ⁺ (lepton pair)
π⁻ + π⁺（介子对） :: π⁻ + π⁺ (meson pair)
γ + γ（光子对） :: γ + γ (photon pair)
p + π⁻（守恒反例） :: p + π⁻ (conservation counterexample)
每束总能量 :: Total energy per beam
水平射程 :: Horizontal range
飞行时间 :: Flight time
最高点 :: Maximum height
当前速度 :: Current speed
水平位移 :: Horizontal displacement
高度 :: Height
弹道 :: Trajectory
向心加速度 :: Centripetal acceleration
线速度 :: Tangential speed
角速度 :: Angular speed
位置分量 :: Position component
登陆漂移 :: Landing drift
渡河时间 :: Crossing time
对岸分速度 :: Cross-river velocity
沿岸分速度 :: Along-bank velocity
沿岸位置 :: Along-bank position
横渡位置 :: Cross-river position
岸上航迹 :: Shore-frame trajectory
沿坡加速度 :: Acceleration down the slope
支持力 :: Normal force
实际摩擦力 :: Actual friction force
临界坡角 :: Critical slope angle
沿坡位移 :: Displacement down the slope
右侧向下加速度 :: Right-downward acceleration
绳张力 :: Rope tension
左侧重力 :: Left weight
右侧重力 :: Right weight
相对初始位移 :: Displacement from the initial position
右侧向下 :: Right downward
左侧向下 :: Left downward
碰后左物块速度 :: Final left velocity
碰后右物块速度 :: Final right velocity
动量守恒误差 :: Momentum residual
动能损失 :: Kinetic-energy loss
左物块 :: Left block
右物块 :: Right block
制动距离 :: Stopping distance
停止时间 :: Stopping time
滑动时摩擦力 :: Sliding friction
当前动能 :: Current kinetic energy
制动位移 :: Braking displacement
剩余动能 :: Remaining kinetic energy
摩擦耗散 :: Frictional dissipation
能量 :: Energy
坡底线速度 :: Speed at the bottom
质心加速度 :: Centre-of-mass acceleration
坡底角速度 :: Angular speed at the bottom
转动能占比 :: Rotational-energy fraction
下坡距离 :: Distance down the slope
单位质量能量 :: Energy per unit mass
平动能/m :: Translational energy / m
转动能/m :: Rotational energy / m
入口—喉部压差 :: Inlet–throat pressure difference
入口流速 :: Inlet speed
喉部流速 :: Throat speed
喉部表压 :: Throat gauge pressure
管半径 :: Tube radius
静表压 :: Static gauge pressure
固定流量的静压 :: Static pressure at fixed flow
探针场强 :: Field at probe
探针电势 :: Potential at probe
水平场分量 :: Horizontal field component
竖直场分量 :: Vertical field component
中垂线高度 :: Height on perpendicular bisector
电场分量 :: Electric-field component
高斯面上的场强 :: Field at the Gaussian surface
包围电荷 :: Enclosed charge
电通量 :: Electric flux
Q内 :: Q enclosed
径向距离 :: Radial distance
径向电场 :: Radial electric field
实际电压 :: Actual voltage
自由电荷 :: Free charge
储存能量 :: Stored energy
固定电压 :: Fixed voltage
固定电荷 :: Fixed charge
时间常数 :: Time constant
当前电容电压 :: Current capacitor voltage
当前电流 :: Current
当前储能 :: Stored energy
电容电压 :: Capacitor voltage
单位长度作用力 :: Force per unit length
中点磁场 :: Midpoint magnetic field
左电流产生于右线的场 :: Left-wire field at the right wire
距左导线距离 :: Distance from left wire
单根左导线磁场 :: Single left-wire field
回旋半径 :: Cyclotron radius
回旋周期 :: Cyclotron period
动能 :: Kinetic energy
磁场做功 :: Magnetic work
感应电动势 :: Induced emf
感应电流 :: Induced current
所需外力 :: Required external force
机械输入 = 热功率 :: Mechanical input = heating power
拉动速度 :: Pulling speed
功率 :: Power
机械输入功率 :: Mechanical input power
电阻热功率 :: Joule-heating power
自感电动势 :: Self-induced emf
当前磁场能 :: Magnetic-field energy
电流 :: Current
电动势峰值 :: Peak emf
正弦有效值 :: Sinusoidal RMS value
当前磁通链 :: Flux linkage
当前电动势 :: Instantaneous emf
角频率 :: Angular frequency
当前位移 :: Current displacement
总机械能 :: Total mechanical energy
势能 :: Potential energy
最大速率 :: Maximum speed
总能量 :: Total energy
拍频 :: Beat frequency
频率比 :: Frequency ratio
最大合成振幅上界 :: Upper bound on resultant amplitude
合位移 :: Resultant displacement
合振动 :: Resultant oscillation
正包络 :: Upper envelope
负包络 :: Lower envelope
参数轨迹 :: Parametric trajectory
阻尼比 :: Damping ratio
临界阻尼系数 :: Critical damping coefficient
当前机械能 :: Mechanical energy
当前耗散功率 :: Dissipated power
精确阻尼解 :: Exact damped solution
稳态振幅 :: Steady-state amplitude
相位滞后 :: Phase lag
平均吸收功率 :: Mean absorbed power
位移峰频率比 :: Displacement-peak frequency ratio
驱动频率 :: Drive frequency
幅频响应 :: Amplitude response
波速 :: Wave speed
波数 :: Wave number
最大质点速率 :: Maximum medium-particle speed
位置 :: Position
横向位移 :: Transverse displacement
当前波形 :: Instantaneous waveform
模态频率 :: Mode frequency
波节数量 :: Number of nodes
弦上位置 :: Position on string
瞬时驻波 :: Instantaneous standing wave
振幅包络 :: Amplitude envelope
中央相对强度 :: Central relative intensity
远场条纹间距近似 :: Far-field fringe spacing
间距/波长 :: Separation / wavelength
屏上坐标 :: Screen coordinate
平均强度 :: Mean intensity
精确路径差强度 :: Exact path-difference intensity
接收频率 :: Received frequency
前方波长 :: Forward wavelength
后方波长 :: Backward wavelength
声源马赫数 :: Source Mach number
多普勒频移 :: Doppler shift
单缝首暗纹角 :: First single-slit minimum
有效缝距 :: Effective slit separation
有效缝数 :: Effective slit count
衍射角 :: Diffraction angle
归一化强度 :: Normalised intensity
衍射强度 :: Diffraction intensity
单缝包络 :: Single-slit envelope
当前/中心反射率 :: Current / central reflectance
厚度周期 :: Thickness period
四分之一波厚度 :: Quarter-wave thickness
膜厚 :: Film thickness
反射率 :: Reflectance
完整薄膜反射 :: Full thin-film reflectance
离轴半径 :: Off-axis radius
透射强度 :: Transmitted intensity
透射比例 :: Transmission
首片后强度 :: Intensity after the first polariser
检偏器/中片角 :: Analyser / middle angle
马吕斯透射 :: Malus-law transmission
像距（焦点处用状态说明） :: Image distance (status at focus)
横向放大率 :: Lateral magnification
带符号焦距 :: Signed focal length
像在无穷远 :: Image at infinity
像距 :: Image distance
虚像分支 :: Virtual-image branch
实像分支 :: Real-image branch
气体压强 :: Gas pressure
方均根速率 :: RMS speed
单分子平均平动能 :: Mean translational energy per molecule
质量密度 :: Mass density
压强 :: Pressure
等温线 :: Isotherm
等容线 :: Isochore
最概然速率 :: Most probable speed
平均速率 :: Mean speed
阈值以上概率（数值积分） :: Probability above threshold (numerical)
速率概率密度 :: Speed probability density
速率 :: Speed
末态累计对外做功 :: Final cumulative work by gas
末态累计吸热 :: Final cumulative heat absorbed
末态内能变化 :: Final internal-energy change
末温 :: Final temperature
当前温度 :: Current temperature
当前压强 :: Current pressure
准静态路径 :: Quasistatic path
可逆热机效率 :: Reversible-engine efficiency
每循环净功 :: Net work per cycle
从热库吸热 :: Heat from hot reservoir
向冷库放热量 :: Heat to cold reservoir
热库总熵变化 :: Total reservoir entropy change
高温等温膨胀 :: Hot isothermal expansion
绝热膨胀 :: Adiabatic expansion
低温等温压缩 :: Cold isothermal compression
绝热压缩 :: Adiabatic compression
末态整体熵变 :: Final total entropy change
末态部分 1 熵变 :: Final entropy change of part 1
末态部分 2 熵变 :: Final entropy change of part 2
平衡/末态温度 :: Equilibrium / final temperature
末态热体 1 吸热 :: Final heat absorbed by body 1
当前整体熵变 :: Current total entropy change
状态演示进度 u（非时间） :: State progress u (not physical time)
熵变 :: Entropy change
整体 :: Total
部分 1 :: Part 1
部分 2 :: Part 2
洛伦兹因子 :: Lorentz factor
运动系位置 :: Moving-frame position
运动系时刻 :: Moving-frame time
不变间隔 :: Invariant interval
时间坐标 :: Time coordinate
向右光线 :: Rightward light ray
向左光线 :: Leftward light ray
运动系空间轴 t′=0 :: Moving-frame spatial axis t′=0
动量乘光速 :: Momentum times c
经典动能 :: Classical kinetic energy
相对论动能 :: Relativistic kinetic energy
峰值波长 :: Peak wavelength
总辐射出射度 :: Total radiant exitance
探测谱辐亮度 :: Spectral radiance at probe
谱辐亮度 :: Spectral radiance
灰体波长谱 :: Grey-body wavelength spectrum
光子能量 :: Photon energy
遏止电压 :: Stopping potential
截止波长 :: Cutoff wavelength
理想饱和电流密度 :: Ideal saturation-current density
最大动能 :: Maximum kinetic energy
逸出功 :: Work function
波长增加 :: Wavelength shift
出射波长 :: Scattered wavelength
反冲电子动能 :: Recoil-electron kinetic energy
入射光子能量 :: Incident photon energy
出射光子能量 :: Scattered photon energy
跃迁波长 :: Transition wavelength
上能级能量 :: Upper-level energy
下能级能量 :: Lower-level energy
电离能 :: Ionisation energy
谱线位置示意 :: Spectral-line positions
归一化 :: Normalised
六条跃迁的等高位置标记 :: Equal-height markers for six transitions
德布罗意波长 :: de Broglie wavelength
当前位置标准差 :: Current position spread
动量标准差 :: Momentum spread
展宽时间尺度 :: Spreading time scale
相对质心位置 :: Position relative to centroid
概率密度 :: Probability density
当前高斯概率密度 :: Current Gaussian density
平均能量 :: Mean energy
低态能量 :: Lower-state energy
高态能量 :: Higher-state energy
相对相位周期 :: Relative-phase period
总概率（解析） :: Total probability (analytic)
阱内位置 :: Position in well
相干叠加态 :: Coherent superposition
低态本征概率密度 :: Lower eigenstate density
精确透射率 :: Exact transmission
反射率 R :: Reflection R
衰减指数 :: Decay exponent
入射能量 / 势垒高度 :: Incident energy / barrier height
透射概率 :: Transmission probability
精确边界匹配 :: Exact boundary matching
指数近似（仅 E<U₀） :: Exponential approximation (E<U₀ only)
内区相位 :: Internal phase
母核期望数 :: Expected parent population
子核期望数 :: Expected daughter population
稳定终核期望数 :: Expected stable population
总活度 :: Total activity
期望核数量 :: Expected nuclei
母核 A :: Parent A
子核 B :: Daughter B
稳定核 C :: Stable C
每核子结合能（估算） :: Estimated binding energy per nucleon
总结合能（估算） :: Estimated total binding energy
核质量（估算） :: Estimated nuclear mass
质量亏损 :: Mass defect
不对称能代价 :: Asymmetry-energy cost
质量数 :: Mass number
每核子结合能 :: Binding energy per nucleon
近似稳定线上的液滴模型 :: Liquid-drop estimate near the stability line
质心能量 :: Centre-of-mass energy
末态静止能阈值 :: Final-state rest-energy threshold
运动学候选末态 pc :: Kinematic candidate momentum pc
电荷差 :: Charge difference
重子数差 :: Baryon-number difference
轻子数差 :: Lepton-number difference
两体末态动量乘光速 :: Two-body final-state momentum times c
μ 子对 :: Muon pair
π 介子对 :: Pion pair
`.trim().split('\n');for(const row of rows){const [a,b]=row.split(' :: ');window.PhysicsEnglish[a]=b;}window.PhysicsEnglishTerms=Object.entries(window.PhysicsEnglish).filter(([k])=>k.length<=55).sort((a,b)=>b[0].length-a[0].length);})();
