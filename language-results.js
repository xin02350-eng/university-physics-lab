(()=>{const rows=`
重力沿坡分量超过摩擦阈值。 :: The downslope weight component exceeds the friction threshold.
静摩擦平衡：物块保持静止。 :: Static friction balances the force; the block remains at rest.
理想瞬时碰撞发生在图中 t = 1.6 s；速度的跳变对应碰撞冲量。 :: The ideal instantaneous collision occurs at t = 1.6 s; the velocity jump corresponds to the collision impulse.
同向电流：相互吸引。 :: Parallel currents attract.
反向电流：相互排斥。 :: Opposite currents repel.
画面显示真实周期；不同粒子轨道自动缩放，时间以 ns 计。 :: The display uses the physical period and time in ns. Different particle species have separately scaled orbits.
磁通链与电动势相差四分之一个周期。 :: Flux linkage and emf differ in phase by a quarter-cycle.
欠阻尼：振荡衰减 :: Underdamped: decaying oscillations
临界阻尼：两特征根重合 :: Critical damping: coincident characteristic roots
过阻尼：非振荡回归 :: Overdamped: nonoscillatory return
仅显示稳态；位移峰与功率峰一般不重合。 :: Steady state only; displacement and power peaks generally occur at different frequencies.
波速由本参数组 fλ 指定。同一无色散介质的波速固定；固定 f 改 λ 表示比较不同波速条件。 :: This parameter set specifies wave speed fλ. Speed is fixed within one nondispersive medium; changing λ at fixed f compares different wave speeds.
强度相对于单源强度；忽略距离导致的振幅衰减。 :: Intensity is relative to one source; distance-dependent amplitude attenuation is neglected.
示意波前按每若干声学周期抽样绘制；未绘出全部声波周期。 :: Illustrative wavefronts are sampled every several acoustic cycles; not every cycle is drawn.
以轴上峰值归一化；角度使用精确正弦。多缝角窗随缝数与间距聚焦，以解析中央主峰。 :: Normalised to the axial peak, using exact sines of angles. The multi-slit angular window adapts to slit count and spacing to resolve the central principal peak.
含两界面及膜内多次反射；牛顿环使用局部薄隙近似。 :: Both interfaces and internal multiple reflections are included; Newton’s rings use a local thin-gap approximation.
右侧倒立实像；曲线分支在 |v|=250 cm 截止，近焦点的像可能在画面外。 :: An inverted real image forms on the right. Curve branches stop at |v|=250 cm; images near focus may lie outside the display.
左侧正立虚像，虚线为光线的反向延长线；曲线分支在 |v|=250 cm 截止。 :: An upright virtual image forms on the left; dashed lines are backward ray extensions. Curve branches stop at |v|=250 cm.
粒子动画为示意，未模拟实际分子碰撞。 :: Particle motion is illustrative; actual molecular collisions are not simulated.
分布函数为三维速率分布；概率用中点积分，绘图区截在较高温度最概然速率的 4.5 倍。 :: This is a three-dimensional speed distribution. Probability uses midpoint integration; the plot ends at 4.5 times the most probable speed of the hotter gas.
当前过程使用 V₂；T₂ 参数不参与，末温由过程方程确定。 :: This process uses V₂; T₂ is inactive. Final temperature follows the process equation.
等容过程使用 T₂；V₂ 参数不参与。W>0 表示气体对外做功。 :: The isochoric process uses T₂; V₂ is inactive. W>0 denotes work by the gas.
仅交换热、不混合；V₁ 与体积比不参与。进度只是满足能量守恒的状态插值。 :: Heat exchange only, without mixing; V₁ and volume ratio are inactive. Progress interpolates states while conserving energy.
自由膨胀使用 n₁、T₁、V₁ 和体积比；其他热体参数不参与。中间进度不是瞬态流场。 :: Free expansion uses n₁, T₁, V₁ and volume ratio; other-body parameters are inactive. Intermediate progress is not a transient flow field.
事件点由输入坐标指定；s² 的正、零、负分别对应类时、类光、类空间隔。 :: Event coordinates are inputs. Positive, zero and negative s² indicate timelike, lightlike and spacelike intervals respectively.
图中 pc 的单位为 MeV；动量本身的单位为 MeV/c。 :: The diagram gives pc in MeV; momentum itself is in MeV/c.
总出射度 M=επ∫Bλdλ；π 来自半球方向积分，不能直接用曲线的有限区间面积替代。 :: Total exitance M=επ∫Bλdλ. The factor π comes from hemispherical angular integration; the finite plotted area cannot replace the full integral.
理想量子效率设为 100%；实际材料电流通常更小。 :: Ideal quantum efficiency is 100%; real materials usually give smaller currents.
低于或等于逸出阈值：无正动能逸出电子，理想收集电流取零。 :: At or below threshold, no positive-energy photoelectrons are emitted; ideal collected current is set to zero.
自由静止电子模型；波长变化最大为 4.8526 pm。 :: Initially stationary free-electron model; maximum wavelength shift is 4.8526 pm.
窄峰宽度与等高强度是显示约定；量子数 nᵤ = nₗ + 阶差，始终满足 nᵤ>nₗ。 :: Narrow peak widths and equal heights are display conventions. nᵤ = nₗ + level difference, with nᵤ>nₗ throughout.
t 为真实自由传播时间（fs）；视野随当前宽度缩放。初态乘积为 ℏ/2，展宽后乘积增大。 :: t is physical free-propagation time in fs; the view scales with current width. The initial uncertainty product is ℏ/2 and increases as the packet spreads.
两条曲线均为概率密度；叠加态包含随时间变化的交叉干涉项。 :: Both curves are probability densities. The superposition includes a time-dependent interference cross term.
精确解析模型；指数近似在势垒顶附近失效。等高极限 T=[1+mU₀a²/(2ℏ²)]⁻¹。 :: Exact analytical model; the exponential approximation fails near the barrier top. At equal energy, T=[1+mU₀a²/(2ℏ²)]⁻¹.
这是统计期望的解析解；图中小数计数不是半个原子核。每个母核最终对应一个稳定终核。 :: This analytical solution gives expected populations; fractional values do not represent fractions of a nucleus. Each parent ultimately produces one stable nucleus.
所有核能量均来自所列半经验公式；采用核质量而非中性原子质量。 :: All nuclear energies use the stated semi-empirical formula and nuclear masses, not neutral-atom masses.
μ 子：轻子，Lμ 成对抵消。所列必要条件通过；未计算实际反应概率。 阈值以下曲线记为 0（未产生），而非静止末态事件。 :: Muons are leptons; the pair’s muon lepton numbers cancel. The listed necessary checks pass; reaction probability is not calculated. Below threshold the curve is zero for no production, not a final state at rest.
π 介子：强子中的介子，B=0。所列必要条件通过；未计算实际反应概率。 阈值以下曲线记为 0（未产生），而非静止末态事件。 :: Pions are mesons within the hadron family, with B=0. The listed necessary checks pass; reaction probability is not calculated. Below threshold zero means no production, not a final state at rest.
质子：重子；该末态违反重子数守恒。量子数不守恒：运动学候选动量不能解释为可实现反应。 阈值以下曲线记为 0（未产生），而非静止末态事件。 :: Protons are baryons; this final state violates baryon-number conservation. Candidate kinematic momentum does not imply a realisable reaction. Below threshold zero means no production, not a final state at rest.
水平位移 x :: Horizontal displacement x
高度 y :: Height y
时间 t :: Time t
速度 · 加速度 :: Velocity · Acceleration
位置分量 :: Position components
沿岸位置 x :: Along-bank position x
横渡位置 y :: Cross-river position y
沿坡位移 s :: Downslope displacement s
相对初始位移 :: Displacement from initial position
制动位移 s :: Braking displacement s
下坡距离 s :: Distance down slope s
单位质量能量 :: Energy per unit mass
管半径 r :: Tube radius r
静表压 p :: Static gauge pressure p
中垂线高度 y :: Perpendicular-bisector height y
电场分量 :: Electric-field components
Q内 :: Q(enclosed)
径向距离 r :: Radial distance r
径向电场 E :: Radial field E
相对介电常数 εᵣ :: Relative permittivity εᵣ
储存能量 U :: Stored energy U
时间常数 τ :: Time constant τ
距左导线距离 r :: Distance from left wire r
单根左导线磁场 :: Left-wire field
拉动速度 v :: Pulling speed v
势能 U :: Potential energy U
动能 K :: Kinetic energy K
总能量 E :: Total energy E
频率比 f₂/f₁ :: Frequency ratio f₂/f₁
合位移 :: Resultant displacement
水平位移 x₁ :: Horizontal displacement x₁
竖直位移 x₂ :: Vertical displacement x₂
阻尼比 ζ :: Damping ratio ζ
位移 x :: Displacement x
驱动频率 Ω :: Driving angular frequency Ω
稳态振幅 :: Steady-state amplitude
位置 x :: Position x
横向位移 y :: Transverse displacement y
弦上位置 x :: Position along string x
波源相位周期 :: Source phase period
屏上坐标 y :: Screen coordinate y
平均强度 I/I₀ :: Mean intensity I/I₀
声源朝向观察者速度 :: Source velocity towards observer
衍射角 θ :: Diffraction angle θ
归一化强度 I/I(0) :: Normalised intensity I/I(0)
膜厚 t :: Film thickness t
离轴半径 r :: Off-axis radius r
检偏器/中片角 α :: Analyser/middle-axis angle α
透射强度 :: Transmitted intensity
物距 u :: Object distance u
像距 v :: Image distance v
体积 V :: Volume V
压强 p :: Pressure p
温度 T :: Temperature T
速率 v :: Speed v
速率概率密度 :: Speed probability density
演示进度 :: Demonstration progress
末态累计对外做功 W :: Final cumulative work by gas W
末态累计吸热 Q :: Final cumulative heat absorbed Q
末态内能变化 ΔU :: Final internal-energy change ΔU
循环进度 :: Cycle progress
熵变 :: Entropy change
示意相位 :: Illustrative phase
洛伦兹因子 γ :: Lorentz factor γ
运动系位置 x′ :: Moving-frame position x′
运动系时刻 t′ :: Moving-frame time t′
不变间隔 s² :: Invariant interval s²
时间坐标 ct :: Time coordinate ct
动量乘光速 pc :: Momentum times c, pc
速度 β = v/c :: Speed β = v/c
波长 λ :: Wavelength λ
谱辐亮度 :: Spectral radiance
入射波长 λ :: Incident wavelength λ
波长增加 Δλ :: Wavelength shift Δλ
出射波长 λ′ :: Outgoing wavelength λ′
光子散射角 θ :: Photon scattering angle θ
电离能 |E₁| :: Ionisation energy |E₁|
真空波长 λ :: Vacuum wavelength λ
谱线位置示意 / 归一化 :: Line-position illustration / Normalised
动量标准差 σp :: Momentum standard deviation σp
相对质心位置 x :: Position relative to centroid x
低态能量 En :: Lower-state energy En
高态能量 En+1 :: Higher-state energy En+1
阱内位置 x :: Position in well x
相干叠加态 |ψ|² :: Coherent-superposition density |ψ|²
精确透射率 T :: Exact transmission T
衰减指数 κa :: Decay exponent κa
入射动能 E :: Incident kinetic energy E
透射概率 T :: Transmission probability T
内区相位 qa :: Interior phase qa
期望核数量 / 个 :: Expected number of nuclei
质量数 A :: Mass number A
每核子结合能 :: Binding energy per nucleon
质心能量 √s :: Centre-of-mass energy √s
电荷差 ΔQ :: Charge difference ΔQ
重子数差 ΔB :: Baryon-number difference ΔB
轻子数差 ΔL :: Lepton-number difference ΔL
每束总能量 :: Total energy per beam
两体末态动量乘光速 pc :: Two-body final-state momentum times c, pc
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
})();
