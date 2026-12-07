(()=>{const rows=`
返回实验展廊 :: Back to the exhibition
实验装置 :: Apparatus
调节参数 :: Adjust parameters
数据分析 :: Data analysis
选择范例 :: Choose preset
实验展台 :: Experiment display
正在准备三维展台 :: Preparing the 3D display
重力方向 :: Gravity direction
机械球止于首次接触；曲线及读数为理想解 :: Ball stops at first contact; curves and readouts retain the ideal solution
三维器件 · 尺寸按展示缩放 :: 3D apparatus · Display-scaled dimensions
保存图表 :: Save chart
实验页内导航 :: Experiment navigation
分析方式 :: Analysis mode
数值结果曲线 :: Numerical result curves
调节实验参数 :: Adjust experimental parameters
三维模型。方向键旋转，加减键缩放，Home 恢复视角。 :: 3D model. Arrow keys rotate, plus/minus zoom, and Home resets the view.
正在载入精细模型… :: Loading detailed model…
局部近看 :: Close-up
模型部件标注 :: Apparatus labels
弹簧发射器与观察窗 :: Spring launcher and viewing window
落点与水平射程 :: Landing point and horizontal range
拖动旋转 · 滚轮缩放 · 精细装配 :: Drag to rotate · Scroll to zoom · Detailed assembly
运行 :: Run
正在更新器件… :: Updating apparatus…
抛体运动 · 轨迹与瞬时速度 :: Projectile motion · Trajectory and instantaneous velocity
空间坐标采用相同长度比例 :: Spatial axes use one length scale
模型假设与适用范围 :: Assumptions and scope
内置物理基准检查 :: Built-in physics reference checks
以下为模型的固定基准与不变量检查，不代表任意参数下的实测误差。 :: These fixed reference and invariant checks do not represent measured errors for arbitrary parameter settings.
等高 45° 射程 v²/g :: Equal-height 45° range v²/g
落地高度为零 :: Landing height is zero
当前实验时刻 :: Current experiment time
初始时刻 t = 0 :: Initial time t = 0
运行扫描 :: Run scan
扫描参数 :: Scan parameter
扫描输出量 :: Scan output
扫描时刻 :: Scan time
运行时锁定所选时刻与其他参数，在可调刻度上取最多 61 个样点。 :: A scan holds time and all other parameters fixed, sampling up to 61 adjustable settings.
线性拟合 y = ax + b :: Linear fit y = ax + b
幂律拟合 y = axᵇ :: Power fit y = axᵇ
指数拟合 y = a·exp(bx) :: Exponential fit y = a·exp(bx)
拟合扫描数据 :: Fit scan data
两列 CSV :: Two-column CSV
含条件的记录 :: Record with conditions
拟合模型 :: Fit model
将当前方案设为基准 :: Set current configuration as reference
先留下一个基准，再改变条件。 :: Capture a reference, then change the conditions.
点击“记录对比”，然后修改参数或选择另一个范例，就能比较两组曲线与结果。 :: Select “Capture comparison”, then change parameters or choose another preset to compare both curves and results.
当前模型曲线数据 :: Current model curve data
表格在进入此页时取样；导出保存此刻模型输出。不同曲线按各自采样点独立记录。 :: The table is sampled when this tab opens; export saves the current model output. Each curve retains its own sample points.
探究记录 :: Lab record
保存项目与笔记 :: Save project and notes
笔记随项目保存。摘要包含当前模型、参数、数值结果、适用条件和你的记录。 :: Notes are saved with the project. The report includes the model, parameters, numerical results, assumptions and your notes.
研究问题、改变的条件、观察到的结果、尚待验证的解释… :: Research question, changed conditions, observations, and explanations to test…
轨道参考线 :: Orbit reference
切向速度 :: Tangential velocity
轨道半径示意缩放；向量仍采用实际半径 :: Display-scaled orbit radius; vectors use the physical radius
角度编码环 :: Angular encoder ring
旋转半径（示意缩放） :: Rotation radius (display scale)
速度沿切线 · 加速度指向圆心 :: Tangential velocity · Inward acceleration
蓝色：速度  /  珊瑚色：向心加速度 :: Blue: velocity / Coral: centripetal acceleration
矢量长度示意 :: Illustrative vector lengths
r=1,T=2π 时 a=1 :: At r=1, T=2π: a=1
周期加倍使加速度变为 1/4 :: Doubling period reduces acceleration to 1/4
水流示踪 :: Flow markers
对地航迹 :: Shore-frame track
船体 :: Boat
统一比例；岸参考截面不等于水槽壁 :: Common scale; bank reference planes are not tank walls
流场整流栅 :: Flow-straightening grid
对岸观测尺 :: Far-bank scale
起始岸参考截面（非槽壁） :: Starting-bank reference plane (not tank wall)
船参考点与对水航向（统一比例） :: Boat reference point and water-frame heading (common scale)
目标岸参考截面（非槽壁） :: Target-bank reference plane (not tank wall)
统一比例映射；到岸按船参考点跨越岸参考截面定义，箱壁不代表河岸 :: Common-scale mapping. Arrival is defined by the boat reference point crossing the bank plane; tank walls are not banks.
渡河实验 · 相对速度的矢量合成 :: River crossing · Vector addition of relative velocities
船首指向与对岸航迹分开显示 :: Heading and shore-frame track are shown separately
30° 上游补偿零漂移 :: Zero drift with 30° upstream compensation
无偏角渡河 t=W/v :: Normal-heading crossing t=W/v
重力 :: Weight
摩擦力 :: Friction
力箭头按固定比例绘制；接触面为实体 :: Force arrows use a fixed scale; contact surfaces are solid
可调斜面 :: Adjustable incline
摩擦接触面 :: Frictional contact surface
倾角调节 :: Angle adjustment
斜面实验 · 重力、支持力与摩擦 :: Inclined plane · Weight, normal force and friction
克服静摩擦 · 向下滑动 :: Static-friction threshold exceeded · Sliding downhill
重力 mg :: Weight mg
摩擦 f :: Friction f
坡角与位移采用几何比例 :: Geometric slope-angle and displacement scales
光滑 30° 斜面 a=g/2 :: Smooth 30° incline: a=g/2
质量不改变加速度 :: Acceleration is independent of mass
静摩擦按需平衡 :: Static friction adjusts to balance force
无量纲 :: Dimensionless
连接绳 :: Connecting rope
悬挂砝码 :: Hanging masses
槽轮 :: Grooved pulley
两端同尺度位移；显示行程具有端点限制 :: Equal displacement scales at both ends; displayed travel has endpoints
低摩擦滑轮 :: Low-friction pulley
左侧悬挂质量 :: Left hanging mass
右侧悬挂质量 :: Right hanging mass
阿特伍德机 · 理想滑轮 :: Atwood machine · Ideal pulley
绳长固定 · 两侧位移相反 :: Fixed rope length · Opposite displacements
右物块牛顿第二定律 :: Newton’s second law, right mass
左物块牛顿第二定律 :: Newton’s second law, left mass
等质量时平衡 :: Equilibrium at equal masses
左车速度 :: Left-cart velocity
右车速度 :: Right-cart velocity
橡胶缓冲面 :: Rubber buffer surface
碰撞前后共用位置比例；缓冲面在碰撞时相接 :: Common position scale before and after impact; buffer faces meet at impact
一号碰撞小车 :: Collision cart 1
二号碰撞小车 :: Collision cart 2
光电门测速 :: Photogate speed sensor
一维碰撞 · 动量与能量 :: One-dimensional collision · Momentum and energy
碰撞前 / APPROACH :: Before impact / APPROACH
无外部水平冲量 :: No external horizontal impulse
碰撞发生于 :: Collision at
任意恢复系数下动量守恒 :: Momentum conserved for any restitution coefficient
恢复系数定义 :: Restitution-coefficient definition
等质量弹性碰撞交换速度 :: Equal-mass elastic collision exchanges velocities
制动力 :: Braking force
制动终点映射到轨道末端；数值采用理想模型 :: Stopping point mapped to track end; readouts use the ideal model
制动摩擦衬片 :: Brake friction pad
法向载荷 :: Normal load
位移测量尺 :: Displacement scale
摩擦制动 · 机械能耗散 :: Friction braking · Mechanical-energy dissipation
耗散 :: Dissipated
停止距离 :: Stopping distance
摩擦功耗尽初始动能 :: Frictional work dissipates initial kinetic energy
速度翻倍停止距离为四倍 :: Doubling speed quadruples stopping distance
质量不影响停止距离 :: Stopping distance is independent of mass
滚动试件 :: Rolling specimen
可调重块 :: Adjustable ballast
接触斜面 :: Contact incline
β是理想惯量参数；重块行程仅作结构示意 :: β is an ideal inertia parameter; ballast travel is a structural illustration
可换刚体与质量分布 :: Interchangeable body and mass distribution
刚体纯滚动 · 平动与转动 :: Pure rolling · Translation and rotation
平动能占比 :: Translational-energy fraction
轮缘接触点无滑移 · s = Rθ :: No slip at rim contact · s = Rθ
平动加转动能等于势能 :: Translational plus rotational energy equals initial potential energy
圆环加速度 gsinθ/2 :: Ring acceleration gsinθ/2
半径不影响质心速度 :: Centre-of-mass speed is independent of radius
惯量系数 β :: Inertia coefficient β
流体示踪 :: Fluid markers
测压液柱 :: Manometer columns
空心流道 :: Hollow flow channel
两色粒子同为流体示踪；管径作共同归一化 :: Both marker colours trace fluid; tube diameters use a common normalisation
入口测压柱 :: Inlet manometer
喉部测压柱 :: Throat manometer
渐缩流道与窄管出口 :: Converging channel and narrow outlet
文丘里管 · 连续性与伯努利方程 :: Venturi tube · Continuity and Bernoulli’s equation
示踪粒子按体积流量推进 · 管径比例保留 :: Markers follow volume flow rate · Diameter ratios preserved
体积流量连续 :: Volume-flow continuity
伯努利总压守恒 :: Bernoulli total-pressure conservation
半径减半流速变四倍 :: Halving radius quadruples flow speed
正端播种场线 :: Field lines seeded at positive charge
负端播种场线 :: Field lines seeded at negative charge
探针电场 :: Probe field
两色区分播种电荷；所有箭头均沿电场方向 :: Colours distinguish seed charges; all arrows follow field direction
正负点电荷 :: Positive and negative point charges
三维电场线 :: 3D field lines
电场探针 :: Electric-field probe
电学实时观测 :: Live electrical readouts
异号电荷 · 场线由正指向负 :: Opposite charges · Field lines from positive to negative
同号电荷 · 比较叠加后的场 :: Like charges · Compare the superposed field
电场扫描 · 双电荷与测量探针 :: Field scan · Two charges and a measurement probe
箭头表示场方向，长度不代表场强 :: Arrows show direction; their lengths do not encode field strength
偶极子中点电势为零 :: Zero potential at dipole midpoint
偶极子中点电场叠加 :: Fields add at dipole midpoint
等量同号电荷中点电场相消 :: Equal like charges cancel midpoint fields
电荷示意 :: Charge illustration
高斯积分面 :: Gaussian integration surface
高斯面是数学积分面，非实体外壳 :: A Gaussian surface is a mathematical integration surface, not a solid shell
球对称电荷分布 :: Spherically symmetric charge
径向场强探测 :: Radial-field probe
球内积分面 · 包围部分电荷 :: Interior Gaussian surface · Partial enclosed charge
壳内场强为零 · 包围电荷为零 :: Zero field inside shell · Zero enclosed charge
球外积分面 · 包围全部电荷 :: Exterior Gaussian surface · All charge enclosed
高斯定律 · 球面电通量 :: Gauss’s law · Electric flux through a sphere
均匀带电实心球 :: Uniformly charged solid sphere
高斯面 :: Gaussian surface
带电区域 :: Charged region
两球面共用半径比例 :: Both spheres share a radius scale
实心球内部高斯通量 :: Gaussian flux inside solid sphere
表面电场连续 :: Field continuity at solid-sphere surface
球壳内部零场 :: Zero field inside spherical shell
介质板 :: Dielectric slab
板间电场 :: Field between plates
金属极板 :: Metal plates
极板与介质面积示意缩放；读数使用实际参数 :: Plate and dielectric areas are display-scaled; readouts use physical parameters
平行极板 :: Parallel plates
插入介质 :: Inserted dielectric
电源接入 · 固定电压，电荷随介质变化 :: Source connected · Fixed voltage, charge varies with dielectric
固定电荷 · 电压随介电常数变化 :: Fixed charge · Voltage varies with permittivity
平行板电容器 · 电介质与储能 :: Parallel-plate capacitor · Dielectric and stored energy
恒定电压边界 :: Fixed-voltage boundary
场强 :: Field strength
极板和介质尺寸示意 · 忽略边缘场 :: Illustrative plate/dielectric dimensions · Fringing neglected
介质使电容变为 εr 倍 :: Dielectric multiplies capacitance by εr
固定电荷时电压为 V0/εr :: At fixed charge, voltage is V0/εr
电容储能两公式之比 = 1 :: Ratio of the two capacitor-energy formulas = 1
充放电时电流反向；分段指示对应 Vc / 初始电压 :: Current reverses between charge and discharge; the indicator shows Vc / initial voltage
电源隔离 · 电容经电阻放电 :: Source isolated · Capacitor discharges through resistor
RC 电路 · 电荷的积累与释放 :: RC circuit · Charge accumulation and release
电源接入 · 电流建立 :: Source connected · Current builds
亮点表示约定电流方向 :: Markers show conventional current direction
一个时间常数充电 63.2% :: Charging reaches 63.2% after one time constant
充放电电压之和恒为 V0 :: Charging and discharging voltages sum to V0
磁场参考圈 :: Magnetic-field reference circles
电流方向 :: Current direction
安培力 :: Ampère force
磁场圈是辅助示意，非真实导线 :: Field circles are visual aids, not physical wires
平行载流导线 :: Parallel current-carrying wires
环绕磁场 :: Circulating magnetic field
安培力方向 :: Ampère-force direction
同向电流 · 相互吸引 :: Parallel currents · Attraction
反向电流 · 相互排斥 :: Opposite currents · Repulsion
平行电流 · 磁场与相互作用 :: Parallel currents · Fields and interaction
截面视图 · 圆点向外，叉号向内 :: Cross-section · Dot outward, cross inward
同向等电流中点零场 :: Equal parallel currents give zero midpoint field
反向中点磁场叠加 :: Opposite-current midpoint fields add
单导线安培环路定律 :: Ampère’s circuital law for one wire
可见细束 :: Visible fine beam
电子光斑 :: Electron spot
质子光斑 :: Proton marker
发光短迹为连续束流示踪；电子观察剖开玻璃，半径仍按对数映射 :: Short luminous trails trace a continuous beam. Electron close-up sections the glass; radius remains logarithmically mapped.
带电粒子轨道 :: Charged-particle orbit
电子 · 半径按对数映射展示 :: Electron · Logarithmic radius mapping
质子 · 半径按对数映射展示 :: Proton · Logarithmic radius mapping
速度方向 :: Velocity direction
磁力方向 :: Magnetic-force direction
磁场方向 :: Magnetic-field direction
展品显示方式 :: Exhibit view
现象讲解与操作 :: Explanation and controls
暂停并按理论时钟推进四分之一回旋周期 :: Pause and advance by one quarter of the theoretical cyclotron period
放大电子路径并剖开玻璃包壳 :: Enlarge electron path and section the glass envelope
观察电子 :: Inspect electron path
细束返回枪体后吸收；完整圆与T为理想参考 :: Beam absorbed on return to the gun; full circle and T are ideal references
带电粒子 · 匀强磁场中的回旋 :: Charged particle · Cyclotron motion in a uniform field
磁场垂直屏幕向外 · 磁力不做功 :: Field out of the screen · Magnetic force does no work
向心力/洛伦兹力 = 1 :: Centripetal/Lorentz force = 1
磁力与速度正交，功率为零 :: Magnetic force perpendicular to velocity: zero power
回旋周期与速度无关 :: Cyclotron period is independent of speed
运动速度 :: Motion velocity
磁阻力 :: Magnetic drag
示踪沿闭合导体，不表示真实电子漂移速度 :: Markers follow the closed conductor, not actual electron drift speed
导体切割磁场 · 磁阻力反向 :: Conductor crosses field · Magnetic drag opposes motion
滑动导体棒 :: Sliding conductor rod
闭合导电轨道 :: Closed conducting rails
外接电阻 :: External resistor
滑动导体棒 · 动生电动势 :: Sliding rod · Motional emf
导轨长度随速度缩放；演示前 8 s 后保持 :: Rails scale with speed; display holds after the first 8 s
机械功率等于焦耳热 :: Mechanical power equals Joule-heating power
磁通变化率等于动生电动势 :: Flux-change rate equals motional emf
速度翻倍功率四倍 :: Doubling speed quadruples power
线圈磁场 :: Coil magnetic field
实体绕组 :: Physical winding
显示36匝为结构示意；L采用独立理想参数 :: 36 displayed turns illustrate structure; L is an independent ideal parameter
多匝自感线圈 :: Multi-turn inductor
铁芯与绕组 :: Core and winding
暂态开关 :: Transient switch
电源隔离 · 电感续流 :: Source isolated · Inductor freewheeling
RL 电路 · 自感与电流响应 :: RL circuit · Self-inductance and current response
接通过程满足 Kirchhoff 方程 :: Switch-on satisfies Kirchhoff’s equation
续流总耗散能等于初始磁能 :: Freewheel dissipation equals initial magnetic energy
稳态电流 V/R :: Steady current V/R
外加磁场 :: Applied magnetic field
线圈法向 :: Coil normal
绕组8匝为结构示意，计算N按匝数控件 :: Eight displayed turns illustrate structure; calculation uses the turn-count control N
旋转线圈 :: Rotating coil
剖视磁极与磁场间隙 :: Sectioned poles and field gap
滑环与电刷 :: Slip rings and brushes
开路电动势 · 显示绕组8匝，计算采用设定N :: Open-circuit emf · Eight displayed turns; calculation uses specified N
磁极剖开展示 · 几何按展示缩放 :: Sectioned poles · Display-scaled geometry
绕组显示8匝为结构示意；计算采用N= :: Eight turns illustrate structure; calculation uses N=
交流发电 · 旋转线圈与磁通 :: AC generation · Rotating coil and flux
瞬时电动势 :: Instantaneous emf
磁通链 :: Flux linkage
线圈法向与磁场夹角 θ = ωt :: Coil-normal angle to field θ = ωt
电动势等于负磁通链导数 :: Emf equals the negative flux-linkage derivative
磁通极大时电动势为零 :: Zero emf at maximum flux
频率加倍峰值加倍 :: Doubling frequency doubles peak emf
线圈匝数 :: Winding turn count
金属弹簧 :: Metal spring
相位向量 :: Phase vector
振幅采用展示尺度，周期按理想弹簧振子计算。 :: Amplitude uses a display scale; period uses the ideal spring-oscillator model.
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
})();
