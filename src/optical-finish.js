/* Real-time thin-wall display of the existing editable optical shell.
 * Angular coverage keeps the silhouette readable without a milky solid tube.
 * It is an exhibition approximation, not a refraction/path-tracing solver. */
export function finishThinVessel(m,T){
 if(/semitransparent photoemissive film/i.test(m.name)){
  m.color.set('#a18d5c');m.metalness=.12;m.roughness=.26;m.transmission=.25;
  m.thickness=.001;m.attenuationDistance=.01;m.attenuationColor.set('#b59d63');
  m.clearcoat=0;m.specularIntensity=.5;
 }
 if(!m.userData.galleryThinVessel)return m;
 m.transmission=0;m.transparent=true;m.opacity=.08;m.depthWrite=false;
 m.side=T.FrontSide;m.roughness=.035;m.metalness=0;
 // Suppress the opaque diffuse lobe that made a clear shell look milk-white.
 // Reflection and angle-dependent coverage retain its edge and wall shape.
 m.color.set('#273834');m.envMapIntensity=1.0;
 m.specularIntensity=1;m.clearcoat=0;
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float galleryNdotV = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
   diffuseColor.a = 0.004 + 0.55 * pow(1.0 - galleryNdotV, 6.0);
   #include <opaque_fragment>
  `);
 };
 m.customProgramCacheKey=()=> 'gallery-thin-vessel-33';
 return m;
}
