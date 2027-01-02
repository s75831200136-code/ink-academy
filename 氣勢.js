/* 所有魔法共用的氣勢：蓄力聚光 → 打中（強光、地裂、光柱、火花、碎石）→ 餘燼。
   東西只建一次、重複使用；動作都在顯示卡上算，iPad 才順。最多多 7 次繪製。 */
import * as THREE from 'three';
const 夾 = (v, a, b) => Math.max(a, Math.min(b, v)), 噪 = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}vec2 h2(vec2 p){return vec2(h(p),h(p+37.7));}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
/* 地面的樣子：0 裂縫、1 水紋、2 冰晶、3 旋風、4 星芒法陣 */
const 地樣 = { 火: 0, 土: 0, 力: 0, 雷: 0, 水: 1, 聲: 1, 冰: 2, 金: 4, 風: 3, 木: 3, 獸: 3, 光: 4, 心: 4 };
const 料 = (vs, fs, u, 其他 = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 噪 + fs, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...其他 });
const 平 = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export function 建氣勢(S) {
  const g = new THREE.Group(), c1 = { value: new THREE.Color() }, c2 = { value: new THREE.Color() }, 值 = v => ({ value: v }); S.add(g);
  /* 地面：衝擊環＋紋路 */
  const 地 = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 料(平, `varying vec2 u;uniform vec3 a,b;uniform float t,m,k,s;
    vec3 vo(vec2 p){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),q=o+h2(i+o)-f;float d=length(q);if(d<d1){d2=d1;d1=d;id=h(i+o);}else if(d<d2)d2=d;}return vec3(d1,d2-d1,id);}
    void main(){vec2 p=(u-.5)*2.;float r=length(p);if(r>1.)discard;float R=1.-pow(1.-min(t/.45,1.),3.),w=atan(p.y,p.x),e=0.,f=0.;float 環=exp(-pow((r-R)/.035,2.))*(1.-min(t/.5,1.))*2.;
    if(m<.5){vec3 v=vo(p*4.2+s);vec3 v2=vo(p*9.+s);float 範=smoothstep(.95,.1,r+n(p*5.+s)*.35);e=(smoothstep(.09,.0,v.y)+smoothstep(.07,.0,v2.y)*.45)*範;f=範*.22;}
    else if(m<1.5){e=pow(clamp(.5+.5*sin(r*34.-t*13.+n(p*6.)*2.),0.,1.),6.)*smoothstep(1.,.3,r);f=n(p*7.+t*2.)*.3*smoothstep(.8,0.,r);}
    else if(m<2.5){vec3 v=vo(p*6.+s);float 刺=pow(abs(cos(w*6.+s)),14.)*smoothstep(1.,.2,r);e=(smoothstep(.1,0.,v.y)*.9+v.z*.25)*smoothstep(.85,.2,r)+刺*.9;f=.15*smoothstep(.8,0.,r);}
    else if(m<3.5){e=pow(clamp(.5+.5*sin(w*4.+log(r+.04)*9.+t*9.),0.,1.),5.)*smoothstep(1.,.35,r)*smoothstep(0.,.25,r);f=n(vec2(w*2.,r*6.-t*5.))*.25*smoothstep(.9,.2,r);}
    else{float x=exp(-pow((r-.82)/.012,2.))+exp(-pow((r-.72)/.008,2.))+exp(-pow((r-.4)/.01,2.));float 刻=step(.73,r)*step(r,.81)*step(.62,fract(w*7.64+t*.2))*.7;float q=abs(fract((w+t*.3)*1.2732)-.5)*2.;float 星=smoothstep(.06,0.,abs(r*(1.+q*1.1)-.78))+pow(abs(cos(w*4.+t*.6)),30.)*smoothstep(.8,.1,r);e=x+刻+星*.8;f=.16*smoothstep(.85,0.,r);}
    float 現=step(r,R)*smoothstep(2.1,.9,t);vec3 c=mix(a,b,clamp(e*.45,0.,1.));gl_FragColor=vec4(clamp((c*(e*2.2+f)*現+mix(a,b,.35)*環)*k,0.,5.),1.);}`, { a: c1, b: c2, t: 值(9), m: 值(0), k: 值(1), s: 值(0) })); 地.renderOrder = 2;
  /* 銀、金字靈的光環：打中時繞著敵人張開 */
  const 冠色 = { value: new THREE.Color() }, 冠 = new THREE.Mesh(地.geometry, 地.material.clone()); 冠.material.uniforms = { a: 冠色, b: { value: new THREE.Color('#ffffff') }, t: 值(9), m: 值(4), k: 值(1), s: 值(0) }; 冠.renderOrder = 7;
  /* 光柱 */
  const 柱 = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0), 料('varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 N=normalize(normalMatrix*normal);f=abs(dot(N,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', `varying vec2 u;varying float f;uniform vec3 a,b;uniform float t,k;void main(){float x=u.x*20.,v=n(vec2(x,u.y*5.-t*11.))*n(vec2(x*.5+4.,u.y*2.6-t*7.))*2.4;float 身=pow(clamp(f,0.,1.),1.6);float 上=smoothstep(1.,.25,u.y)*smoothstep(0.,.03,u.y);v=clamp(v,0.,1.6);gl_FragColor=vec4(clamp(mix(a,b,min(1.,v*v*.5))*(v*v*1.1+.05)*身*上*k,0.,6.),1.);}`, { a: c1, b: c2, t: 值(0), k: 值(0) }));
  const 芯 = new THREE.Mesh(柱.geometry, 柱.material);
  /* 強光：放射光芒＋一道橫光 */
  const 閃 = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), 料(平, `varying vec2 u;uniform vec3 a,b;uniform float k,s;void main(){vec2 p=(u-.5)*2.;float r=length(p),w=atan(p.y,p.x);float 邊=smoothstep(1.,.55,r);vec2 q=p/max(r,1e-3);float 芒=pow(n(q*4.+s),3.)*2.2+pow(n(q*10.+s+9.),4.)*1.6;float 心=exp(-r*r*60.)*1.8+exp(-r*5.5)*.3;float 橫=exp(-abs(p.y)*70.)*exp(-abs(p.x)*2.4)*1.3;gl_FragColor=vec4(clamp((mix(a,b,exp(-r*7.))*(心+芒*exp(-r*2.6)*1.5)+mix(a,b,.4)*橫)*邊*k,0.,6.),1.);}`, { a: c1, b: c2, k: 值(0), s: 值(0) }, { depthTest: false })); 閃.renderOrder = 8;
  /* 拉長的光絲：聚（往字裡收）、濺（打中飛散）、燼（慢慢往上飄） */
  const 絲 = n => {
    const G = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); G.index = q.index; G.setAttribute('position', q.attributes.position); G.setAttribute('uv', q.attributes.uv); const d = new Float32Array(n * 3), e = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, y = Math.random() * 1.5 - .45, l = Math.hypot(1, y); d.set([Math.cos(w) / l, y / l, Math.sin(w) / l], i * 3); e.set([Math.random(), Math.random(), Math.random()], i * 3); } G.setAttribute('d', new THREE.InstancedBufferAttribute(d, 3)); G.setAttribute('e', new THREE.InstancedBufferAttribute(e, 3));
    const m = new THREE.Mesh(G, 料(`attribute vec3 d,e;uniform float t,式,大,k;varying vec2 u;varying float z,w;
      vec3 位(float x){if(式<.5){float q=clamp(x/.42-e.y*.35,0.,1.);return d*(2.6*大*(.5+e.x*.6))*pow(1.-q,2.);}
      if(式<1.5){float q=(1.-exp(-2.6*x))*(2.4+e.x*4.6)*大;return d*q+vec3(0.,-3.4*x*x,0.);}
      return vec3(d.x,0.,d.z)*(.3+e.x*1.9)*大+vec3(sin(x*2.+e.y*9.)*.3,x*(.5+e.z*1.3)+e.y*1.2*大,cos(x*1.7+e.z*9.)*.3);}
      void main(){u=uv;w=e.z;vec3 p=位(t),p2=位(t+.022);vec4 a=modelViewMatrix*vec4(p,1.),b=modelViewMatrix*vec4(p2,1.);vec2 v=b.xy-a.xy;float L=length(v);vec2 f=L>1e-4?v/L:vec2(0.,1.);float 命=式<.5?1.-clamp(t/.45,0.,1.)*.2:式<1.5?1.-smoothstep(.25,.55+e.y*.6,t):smoothstep(0.,.25,t)*(1.-smoothstep(.9,1.3+e.x*.8,t));float 寬=(式<1.5?.05:.07)*(.6+e.x)*mix(1.,大,.5);a.xy+=f*position.y*(寬+L*(式<1.5?2.2:1.))+vec2(-f.y,f.x)*position.x*寬;z=命*k;gl_Position=projectionMatrix*a;}`, `varying vec2 u;varying float z,w;uniform vec3 a,b;void main(){vec2 p=(u-.5)*2.;float v=pow(max(0.,1.-abs(p.x)),1.6)*pow(max(0.,1.-p.y*p.y),1.4);gl_FragColor=vec4(clamp(mix(a,b,clamp(v*v*.6+w*.2,0.,1.))*v*2.6*z,0.,6.),1.);}`, { a: c1, b: c2, t: 值(9), 式: 值(0), 大: 值(1), k: 值(1) })); for (const s of ['vertexShader']) m.material[s] = m.material[s].replace(/式/g, 'sm').replace(/大/g, 'sz').replace(/位/g, 'pos').replace(/命/g, 'lf').replace(/寬/g, 'wd'); const U = m.material.uniforms; U.sm = U.式; U.sz = U.大; delete U.式; delete U.大; m.frustumCulled = false; return m;
  };
  for (const m of [地, 冠, 柱, 閃]) for (const s of ['fragmentShader']) m.material[s] = m.material[s].replace(/環/g, 'rg').replace(/範/g, 'fa').replace(/刺/g, 'sp').replace(/刻/g, 'tk').replace(/星/g, 'st').replace(/現/g, 'vis').replace(/身/g, 'bd').replace(/上/g, 'tp').replace(/邊/g, 'ed').replace(/芒/g, 'ry').replace(/心/g, 'co').replace(/橫/g, 'hz');
  const 聚 = 絲(70), 濺 = 絲(120), 燼 = 絲(60); 濺.material.uniforms.sm.value = 1; 燼.material.uniforms.sm.value = 2;
  /* 飛起來的碎塊 */
  const 塊 = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x4a3f36, roughness: .9, flatShading: true, emissive: 0x000000 }), 18), D = new THREE.Object3D(), 塊資 = Array.from({ length: 18 }, () => ({})); 塊.frustumCulled = false;
  const 全 = [地, 冠, 柱, 芯, 閃, 聚, 濺, 燼, 塊]; 全.forEach(m => { m.visible = false; g.add(m); });
  const 態 = { 聚t: 9, t: 9, 力: 1, 大: 1, 目暗: 0, 暗: 0, 柱力: 0, 閃力: 0, 衝: 0, 波: 0, 波t: 9, 心: new THREE.Vector3(), 頓: 0 };
  return {
    態,
    /* 開始施法：四周變暗、光絲往字裡收 */
    起(p, 色, 色2, 力, 大, 大招, 階 = 0) { 態.大招 = 大招; 態.階 = 階; c1.value.set(色); c2.value.set(色2); Object.assign(態, { 聚t: 0, 力, 大, 目暗: 夾(.35 + 力 * .25, 0, .75) }); 聚.position.copy(p); 聚.material.uniforms.sz.value = .8; 聚.visible = true; },
    /* 打中。頭＝這次魔法的第一下；後面幾下比較小 */
    中(心, 底, 屬, 頭, k = 1) {
      const { 力, 大 } = 態, f = 力 * k; 態.心.copy(心); 態.波t = 0; 態.波 = (頭 ? .05 : .022) * Math.min(1.5, f); 態.衝 = Math.max(態.衝, (頭 ? .075 : .03) * f); 態.閃力 = Math.max(態.閃力, (頭 ? .8 : .3) * f); 閃.position.copy(心); 閃.scale.setScalar(大 * (2.2 + f * 1.5)); 閃.material.uniforms.s.value = Math.random() * 50; 閃.visible = true;
      if (!頭) return; 態.t = 0; 態.頓 = f > .9 ? .075 : .04; 態.柱力 = 態.大招 ? 1.1 : 態.階 === 3 ? .5 : 0; 冠.visible = 態.階 > 1; if (冠.visible) { 冠.position.copy(心); 冠色.value.set(態.階 === 3 ? '#ffc83a' : '#c8dcff'); } 底 = 底.clone(); 地.position.copy(底).setY(.07); 地.scale.setScalar(大 * (2 + 力 * 1.9)); 地.rotation.y = Math.random() * 6; 地.material.uniforms.m.value = 地樣[屬] ?? 4; 地.material.uniforms.s.value = Math.random() * 20; 地.material.uniforms.k.value = .55 + 力 * .45; 地.visible = true;
      for (const c of [柱, 芯]) { c.position.copy(底); c.visible = 態.柱力 > 0; } 濺.position.copy(心); 濺.material.uniforms.sz.value = 大 * (.55 + 力 * .35); 濺.visible = true; 燼.position.copy(底); 燼.material.uniforms.sz.value = 大 * (.7 + 力 * .5); 燼.visible = true; 濺.geometry.instanceCount = Math.round(夾(120 * 力 * .75, 30, 120)); 燼.geometry.instanceCount = Math.round(夾(60 * 力 * .75, 14, 60));
      塊.visible = 力 > .7; 塊.material.emissive.set(c1.value).multiplyScalar(.35); for (const q of 塊資) { const w = Math.random() * 6.283, v = (1.4 + Math.random() * 2.6) * Math.sqrt(大); Object.assign(q, { x: Math.cos(w) * .5 * 大, z: Math.sin(w) * .5 * 大, vx: Math.cos(w) * v, vz: Math.sin(w) * v, vy: (3 + Math.random() * 4.2) * (.6 + 力 * .35), s: (.05 + Math.random() * .13) * 大, r: Math.random() * 6 }); } 塊.position.copy(底);
    },
    收() { 態.目暗 = 0; },
    更(dt, cam) {
      態.暗 += (態.目暗 - 態.暗) * Math.min(1, dt * (態.目暗 ? 9 : 3)); 態.聚t += dt; 態.t += dt; 態.波t += dt; 態.衝 *= Math.exp(-dt * 7); 態.閃力 *= Math.exp(-dt * 8); const t = 態.t;
      if (聚.visible) { 聚.material.uniforms.t.value = 態.聚t; 聚.visible = 態.聚t < .56; }
      if (閃.visible) { 閃.quaternion.copy(cam.quaternion); 閃.material.uniforms.k.value = 態.閃力; 閃.visible = 態.閃力 > .02; }
      if (地.visible) { 地.material.uniforms.t.value = t; 地.visible = t < 2.1; }
      if (冠.visible) { 冠.material.uniforms.t.value = t * 1.3; 冠.rotation.set(.35 + Math.sin(t * 2) * .2, t * 1.5, .3); 冠.scale.setScalar(態.大 * (1.5 + 態.階 * .35)); 冠.visible = t < 1.6; }
      if (柱.visible) { const k = Math.min(1, t / .1) * (1 - 夾((t - .35) / .75, 0, 1)), 粗 = 態.大 * (.55 + 態.柱力 * .45); 柱.scale.set(粗 * (1 + t * .7), 15, 粗 * (1 + t * .7)); 芯.scale.set(粗 * .42, 15, 粗 * .42); 柱.material.uniforms.t.value = t; 柱.material.uniforms.k.value = k * 態.柱力 * 1.25; 柱.visible = 芯.visible = k > 0; }
      if (濺.visible) { 濺.material.uniforms.t.value = t; 濺.visible = t < 1.2; } if (燼.visible) { 燼.material.uniforms.t.value = t; 燼.visible = t < 2.1; }
      if (塊.visible) { 塊資.forEach((q, i) => { const y = Math.max(q.s * .6, q.vy * t - 6.5 * t * t), 落 = Math.min(t, q.vy / 6.5); D.position.set(q.x + q.vx * 落, y, q.z + q.vz * 落); D.rotation.set(q.r + 落 * 7, q.r * 2 + 落 * 5, 0); D.scale.setScalar(q.s * (1 - 夾((t - 1.3) / .6, 0, 1)) + 1e-4); D.updateMatrix(); 塊.setMatrixAt(i, D.matrix); }); 塊.instanceMatrix.needsUpdate = true; 塊.visible = t < 1.9; }
    },
    /* 第一次打之前先把著色器編好，才不會卡一下 */
    暖(R, 景, cam) { 全.forEach(m => m.visible = true); R.compile(景, cam); 全.forEach(m => m.visible = false); }
  };
}
