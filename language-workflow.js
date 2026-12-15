(()=>{const rows=`
细节未完整载入，可刷新重试 :: Fine detail unavailable. Refresh to retry.
离线演示 :: Offline presentation
转动线圈，观察磁通量与感应电动势的相位关系。 :: Rotate the coil to compare the phases of magnetic flux and induced EMF.
沿探测器中的粒子轨迹，检验碰撞前后的守恒关系。 :: Trace particles through the detector and test conservation laws.
调节空气隙，观察明暗环的位置与间距。 :: Vary the air gap to observe the positions and spacing of the fringes.
追踪一个振动周期内动能与势能的转化。 :: Track the exchange of kinetic and potential energy over one cycle.
从力学到近代物理，探索器件、现象与定律。 :: Explore instruments and physical laws, from mechanics to modern physics.
光学　／　三棱镜色散示意 :: Optics / Prism dispersion · illustration
轨道对照 :: Compare orbits
精确数值 ::  — exact value
质子位置 :: Proton positions
质子与中子紧密堆积 :: Proton and neutron composition
分离核子质量参照 :: Separated-nucleon mass reference
质量亏损对应结合能 :: Mass defect and binding energy
该配比不形成模型束缚态 :: No bound state for this composition in the model
清除基准 :: Clear reference
已记录基准方案；现在可以修改参数进行对比 :: Reference captured; change parameters to compare
基准记录于 :: Reference captured at
；当前曲线按相同时间计算。虚线为基准，实线为当前方案。 :: ; current curves use the same time. Dashed: reference; solid: current configuration.
从此浏览器移除“ :: Remove “
”？已下载的项目文件不受影响。 :: ” from this browser? Downloaded project files are unaffected.
绕组示意 :: Schematic winding: 
；计算N= :: ; calculation N=
第一次使用 Physics Studio :: First steps in Physics Studio
01 / 从范例开始 :: 01 / Start with a preset
选择一个模型，右侧有“快速体验、对比实验、自由探究”三组预设。场景和曲线已为你配置好。 :: Choose a model and one of its three guided presets. The apparatus and curves are configured for you.
02 / 改变一个条件 :: 02 / Change one condition
使用滑块或输入具体数值。参数修改后从初始条件重新计算。 :: Use a slider or enter an exact value. Parameter changes recalculate from the initial conditions.
03 / 留下基准，再比较 :: 03 / Capture a reference, then compare
点击“记录对比”，改变参数，查看曲线和数值的差别。 :: Select “Capture comparison”, change a parameter, and compare the curves and readouts.
04 / 扫描与保存 :: 04 / Scan and save
批量扫描参数，尝试拟合；保存项目、数据、图片或实验摘要。 :: Scan a parameter, try a fit, and save the project, data, image or report.
快捷键： :: Shortcuts: 
搜索， ::  search, 
空格 :: Space
运行/暂停， ::  play/pause, 
退出演示。输入文字时快捷键不会触发。 ::  exit presentation. Shortcuts are disabled while typing.
开始探索 :: Start exploring
查找实验与范例 :: Find experiments and presets
输入实验、范例或物理概念 :: Enter an experiment, preset or physics concept
查找模型 :: Find model
没有匹配的实验，请缩短关键词。 :: No matches. Try a shorter search term.
输出量 :: Output
基准 :: Reference
当前 :: Current
变化 :: Change
已改变： :: Changed: 
两组参数相同，曲线应重合。 :: Both configurations are identical; their curves should coincide.
已记录当前方案，修改条件后可在“方案对比”中查看 :: Reference captured. Change conditions and open Compare configurations.
所选输出量在此范围内无法计算 :: The selected output cannot be calculated throughout this range
扫描失败， :: Scan failed: 
分析组件未加载 :: Analysis component not loaded
导入测量数据 :: Import measured data
导入两列数据：第一列为 x，第二列为 y。第一行可以填写带单位的列名；其余行必须为有限数值。支持逗号、制表符或分号分隔，文件上限 1 MB。 :: Import two columns: x first, y second. An optional header may include units; remaining entries must be finite numbers. Comma, tab and semicolon delimiters are supported; file limit 1 MB.
例如： :: Example:
质量 m (kg),周期 T (s) :: Mass m (kg),Period T (s)
导入数据会替换当前扫描结果，可直接选择拟合方式。修改模型参数会清除此分析，原始文件不受影响。 :: Import replaces the current scan and can be fitted directly. Changing model parameters clears this analysis; the original file is unaffected.
选择数据文件 :: Choose data file
幂律与指数拟合在对数域优化；R²、RMSE按原始输出量计算。拟合关系仅对当前数据范围有意义。 :: Power and exponential fits optimise in the log domain. R² and RMSE use the original output scale. The fitted relation applies only to the current data range.
查看残差（原始 y 单位） :: Residuals (original y units)
观测 − 拟合 :: Observed − fitted
导入数据 :: Imported data
删除项目 :: Delete project
已删除本地记录 :: Local record deleted
无法修改本地存储 :: Unable to modify browser storage
项目文件应小于2 MB :: Project files must be smaller than 2 MB
项目格式不匹配 :: Unsupported project format
项目引用了未知模型 :: Project references an unknown model
项目已载入，可继续运行 :: Project loaded; resume the experiment
无法导入： :: Import unavailable: 
CSV文件应小于1 MB :: CSV files must be smaller than 1 MB
导入失败： :: Import failed: 
未知拟合类型，请选择线性、幂律或指数拟合。 :: Unknown fit type. Choose linear, power or exponential.
拟合至少需要两个有效数据点。 :: Fitting requires at least two valid points.
数据点必须包含有限数值 x、y。 :: Every point must contain finite numeric x and y values.
幂律拟合要求所有 x、y 严格大于零。 :: Power fitting requires all x and y values to be strictly positive.
指数拟合要求所有 y 严格大于零。 :: Exponential fitting requires all y values to be strictly positive.
横坐标没有可辨识的变化，无法确定拟合参数。 :: The x values have no identifiable variation; fit parameters cannot be determined.
参数超出数值表示范围，请调整数据尺度。 :: Parameters exceed the numerical range. Rescale the data.
预测横坐标必须是有限数值。 :: Prediction x must be a finite number.
幂律预测横坐标必须严格大于零。 :: Power-model prediction x must be strictly positive.
预测值超出数值表示范围，请缩小横坐标范围。 :: Prediction exceeds the numerical range. Reduce the x range.
残差超出数值表示范围，请调整数据尺度。 :: Residuals exceed the numerical range. Rescale the data.
CSV 内容必须是文本。 :: CSV content must be text.
第 1 行为空：请提供两列及至少两行数值数据。 :: Line 1 is empty: provide two columns and at least two numeric rows.
第 1 行为空：请提供两列数值数据。 :: Line 1 is empty: provide two numeric columns.
`;
for(const line of rows.trim().split('\n')){const i=line.indexOf(' :: ');if(i>0)window.PhysicsEnglish[line.slice(0,i)]=line.slice(i+4);}
window.PhysicsEnglish["间接加热阴极，独立聚焦与加速电极。H1/H2 为加热端，K 为阴极，G 为聚焦电极，A 为阳极。入射速度直接给定，未求解枪内电场；可见束迹采用稀薄气体辉光的示踪表达。"]="An indirectly heated cathode with separate focusing and accelerating electrodes. H1/H2 heat the cathode; K is the cathode, G the focusing electrode, and A the anode. Incident speed is prescribed; the gun’s internal electric field is not solved. The visible trace represents the glow of a low-pressure gas.";
window.PhysicsEnglish['请在模型更新完成后导出图像。']='Export is available after the model finishes updating.';
Object.assign(window.PhysicsEnglish,{"范例引导":"Preset guide","上一步":"Previous","完成引导":"Finish guide","退出引导":"Exit guide","已退出引导":"Guide exited","已退出范例引导":"Preset guide exited","全部观测量":"All observations","观测量":"Observation","曲线采样":"Curve samples","取样时刻":"Sample time","刷新取样":"Refresh sample","本页固定取样，刷新可读取新时刻；导出的观测量与曲线均对应本次取样。":"This page holds a fixed sample. Refresh to read a new time; exported observations and curves match this sample.","母核活度":"Parent activity","子核活度":"Daughter activity"});
// Keep a word separator where a responsive line break is hidden.
window.PhysicsEnglish['观察器件结构，调节实验条件，']='Examine the apparatus and adjust the conditions. ';
Object.assign(window.PhysicsEnglish,{
'二维图说明':'2D figure notes','拍现象 · 两个频率的叠加':'Beats · Superposition of two frequencies','窗口随真实时间平移；纵向按单振幅 A 归一化':'The window follows elapsed time; displacement is normalised by the single-wave amplitude A','热流方向':'Heat flow','薄膜反射 · 光程与相位':'Thin-film reflection · Optical path and phase','亮度相对显示；器件厚度示意':'Relative brightness; apparatus thickness is illustrative','会聚透镜':'Converging lens','发散透镜':'Diverging lens','实像':'Real image','虚像':'Virtual image','波节':'Node','波腹':'Antinode','阈值与所列守恒量通过':'Threshold and listed conservation checks passed','拍周期':'Beat period','中心反射率':'Central reflectance'
});
Object.assign(window.PhysicsEnglish,{'均匀带电球壳':'Uniformly charged spherical shell','低于截止频率 · 无光电子':'Below threshold frequency · No photoelectrons'});
Object.assign(window.PhysicsEnglish,{'自由膨胀 · 状态与熵变':'Free expansion · State and entropy','初始隔板位置':'Initial partition','恒定电荷边界':'Fixed-charge boundary','断源闭合':'Source isolated','电源已断开':'Source disconnected','电源断开 · 储能释放':'Source disconnected · Stored energy released','像超出当前视野':'Image outside the current view','不变':'unchanged','ΔS整体':'ΔS_total'});
window.PhysicsEnglish['闭合放电回路']='Closed discharge loop';
window.PhysicsEnglish['碰撞动能损失：']='Kinetic energy lost in collision: ';
Object.assign(window.PhysicsEnglish,{'已到达坡底':'End of the ramp reached','碰撞后 / SEPARATION':'After impact / SEPARATION','已停止':'Stopped','演示位移为 0—7.2 m；末帧读数仍对应匀速条件':'Display travel: 0–7.2 m. Final-frame readings retain the prescribed constant-speed conditions.'});
Object.assign(window.PhysicsEnglish,{'拖动旋转 · 点编号看标注':'Drag to rotate · Select a number for its label','速度 v':'Velocity v','感应电流 I':'Induced current I','磁阻力 F':'Magnetic drag F'});
window.PhysicsEnglish['项目已载入，时间已定位到演示区间末帧']='Project loaded; the saved time was moved to the end of the display interval.';
Object.assign(window.PhysicsEnglish,{
'三维显示暂时中断，正在恢复。你可以继续二维分析。':'3D display was interrupted and is recovering. You can continue with 2D analysis.',
'器件资源未能完整载入，可以重试或继续二维分析。':'The apparatus could not finish loading. Retry or continue with 2D analysis.',
'此设备暂不能打开交互三维，已为你显示可操作的二维分析。':'Interactive 3D is currently unavailable on this device. You can use the working 2D analysis.',
'重新尝试三维':'Retry 3D','查看器件图库':'Apparatus gallery','继续二维分析':'Continue in 2D','器件结构预览':'Apparatus preview',
'正在载入交互三维，实验参数已准备好':'Loading interactive 3D. Experiment parameters are ready.','先看二维分析':'Open 2D analysis',
'三维图形尚未就绪，请稍候或使用二维分析':'3D is not ready yet. Please wait or use 2D analysis.','正在恢复三维显示':'Recovering the 3D display','实验条件与当前时刻已保留':'Experiment conditions and current time are retained','重试三维':'Retry 3D'
});
})();
