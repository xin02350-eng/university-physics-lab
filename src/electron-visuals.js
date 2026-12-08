/* Finite display glyphs and short persistence traces. Geometry is illustrative;
 * trajectories and activation are supplied by each numerical model adapter. */
export function carrierVisual(A, name, color, radius = .014) {
 const {T} = A;
 const hue=new T.Color(color);
 const ink = new T.MeshBasicMaterial({color:hue.clone().multiplyScalar(1.2), toneMapped:false});
 const glowInk = new T.ShaderMaterial({
  uniforms:{hue:{value:hue.clone().multiplyScalar(.8)}},
  vertexShader:`
   varying vec2 glowUV;
   void main(){
    glowUV=uv;
    vec4 center=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
    vec2 extent=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
    center.xy+=position.xy*extent;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   uniform vec3 hue;
   varying vec2 glowUV;
   void main(){
    float r=length(glowUV-0.5)*2.0;
    float corona=exp(-r*r*7.0)*0.70+exp(-r*r*25.0)*0.30;
    gl_FragColor=vec4(hue,corona*.24*(1.0-smoothstep(0.75,1.0,r)));
   }`,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
 });
 const core = A.sphere(radius, ink);
 const glow = A.mesh(new T.PlaneGeometry(1,1),glowInk);
 glow.scale.setScalar(radius*5);
 const tail = A.tube([[0,0,0],[.001,0,0]], radius * .38,
  new T.MeshBasicMaterial({color:hue.clone().multiplyScalar(1.0), transparent:true, opacity:.24, depthWrite:false, blending:T.AdditiveBlending,toneMapped:false}));
 const tailGlow = A.tube([[0,0,0],[.001,0,0]], radius * 1.15,
  new T.MeshBasicMaterial({color:hue.clone().multiplyScalar(1.2), transparent:true, opacity:.025, depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
 core.name = name;
 glow.name = 'carrier-visual-halo';
 tail.name = 'carrier-persistence-trace';
 tailGlow.name = 'carrier-trace-envelope';
 for (const part of [core,glow,tail,tailGlow]) {
  part.castShadow = part.receiveShadow = false;
  part.userData.noAO = true;
  part.userData.illustrativeCarrier = true;
 }
 const trailPoints = [[0,0,0],[.001,0,0]];
 return {core, glow, tail,
  set(point, previous, visible = true) {
   core.visible = glow.visible = tail.visible = tailGlow.visible = visible;
   if (!visible) return;
   core.position.set(...point);
   glow.position.copy(core.position);
   for (let axis=0;axis<3;axis++) {
    trailPoints[0][axis] = previous[axis];
    trailPoints[1][axis] = point[axis];
   }
   A.setTube(tail,trailPoints);
   A.setTube(tailGlow,trailPoints);
  }
 };
}
