/* 第一章字魔法。地面中央為原點，+x 朝右，+z 朝玩家。引擎先亮字 .3 秒。
   所有運動使用台.動的遊戲時間，特效群組和共用模型由施法流程回收。 */
const π = Math.PI, τ = 2 * π, { sin, cos, abs, max, min, sqrt } = Math;
const 限 = x => max(0, min(1, x)), 段 = (t, a, b) => 限((t - a) / (b - a));
const 滑 = (t, a, b) => { const k = 段(t, a, b); return k*k*(3-2*k); };
const 開展 = k => 1 - (1 - 限(k)) ** 3;
const 餘 = x => x - Math.floor(x), 亂 = i => 餘(sin(i * 71.853 + 31) * 43758.54);
const 左右 = i => i % 2 ? 1 : -1;
const 金光 = [0xff9b21, 0xffdb55, 0xfff9cb], 海光 = [0x2587ff, 0x28edff, 0xd3fffa];
const 玉光 = [0x16c596, 0x7effcf, 0xf5ffb9], 桃光 = [0xf9467e, 0xff93a7, 0xffe0b5];

/* 用同一個緩衝區畫整批實體。底色依表面朝向做明暗，亮面另外用加色薄層。 */
function 場地(台) {
  const T = 台.THREE, 根 = new T.Group(), 級 = 台.級;
  根.position.copy(台.底);
  根.rotation.y = Math.atan2(-台.前.x, -台.前.z);
  const 距 = Math.hypot(台.cam.position.x-台.心.x, 台.cam.position.z-台.心.z);
  const 倍 = (.79+.095*級) * min(1.46,max(.68,距/6.55)) * min(1.1,max(1,台.心.y/1.9));
  根.scale.setScalar(倍);
  台.fx.add(根);
  const 心 = 台.心.y/倍;
  const 亮 = .69+.13*級, 轉 = new T.Object3D(), 收 = [];
  const 加 = o => { 根.add(o); o.frustumCulled = false; return o; };
  function 批(幾何, n, 色列, 光 = false, 透 = 1, 圖 = null) {
    if (!光 && !圖 && 幾何.attributes.normal) {
      const 法 = 幾何.attributes.normal, 色 = new Float32Array(法.count * 3);
      for (let i=0; i<法.count; i++) {
        const d = max(0, .64*法.getY(i) - .45*法.getX(i) + .57*法.getZ(i));
        const v = .42+.72*d;
        色.set([v,v,.1+.9*v], i*3);
      }
      幾何.setAttribute('color',new T.BufferAttribute(色,3));
    }
    const 材 = new T.MeshBasicMaterial({map:圖, transparent:true, opacity:透,
      vertexColors:!!幾何.attributes.color, fog:false, side:T.DoubleSide, depthWrite:!光 && 透>=.98,
      blending:光 ? T.AdditiveBlending : T.NormalBlending});
    材.forceSinglePass = true;
    const 物 = 加(new T.InstancedMesh(幾何, 材, n));
    物.instanceMatrix.setUsage(T.DynamicDrawUsage);
    物.renderOrder = 光 ? 4 : 1;
    for (let i=0; i<n; i++) 物.setColorAt(i, new T.Color(色列[i%色列.length]).multiplyScalar(光 ? 亮 : .85+.08*級));
    收.push(物);
    const 放 = (i,x,y,z,a,b=a,c=a,rx=0,ry=0,rz=0) => {
      轉.position.set(x,y,z);
      轉.rotation.set(rx,ry,rz,'YXZ');
      轉.scale.set(a,b,c);
      轉.updateMatrix();
      物.setMatrixAt(i,轉.matrix);
      if (i===n-1) 物.instanceMatrix.needsUpdate = true;
    };
    放.物=物; 放.材=材;
    return 放;
  }
  /* n 條曲面合成一個網格，沿著長度 u 取樣，每個色階佔一排頂點。 */
  function 帶(n,格,色列,光=true) {
    const g = new T.BufferGeometry(), 排 = 色列.length, 行 = 格+1;
    const 位 = new T.BufferAttribute(new Float32Array(n*行*排*3),3).setUsage(T.DynamicDrawUsage);
    const 色 = new T.BufferAttribute(new Float32Array(n*行*排*4),4), 索 = [];
    const 漸 = 色列.map(([c,a=1])=>[new T.Color(c).multiplyScalar(光?亮:1),a]);
    for (let i=0; i<n; i++) for (let j=0; j<=格; j++) for (let l=0; l<排; l++) {
      const k=(i*行+j)*排+l, [c,a]=漸[l];
      色.setXYZW(k,c.r,c.g,c.b,a);
      if(j<格 && l<排-1) 索.push(k,k+排,k+1,k+1,k+排,k+排+1);
    }
    g.setAttribute('position',位); g.setAttribute('color',色); g.setIndex(索);
    const 材 = new T.MeshBasicMaterial({vertexColors:true, transparent:true, fog:false,
      depthWrite:false, side:T.DoubleSide, blending:光 ? T.AdditiveBlending : T.NormalBlending});
    材.forceSinglePass=true;
    const 物=加(new T.Mesh(g,材)); 物.renderOrder=光?3:2;
    return (透,走) => {
      物.visible=透>.002;
      if (!物.visible) return;
      材.opacity=限(透);
      let k=0;
      for(let i=0;i<n;i++) for(let j=0;j<=格;j++)
        for(let l=0;l<排;l++) 位.setXYZ(k++,...走(i,j/格,l/(排-1)));
      位.needsUpdate=true;
    };
  }
  /* 柔光用小型徑向資料貼圖，不需載入圖檔。 */
  function 暈(n,色列) {
    const d=new Uint8Array(48*48*4);
    for(let y=0;y<48;y++) for(let x=0;x<48;x++){
      const r=Math.hypot(x-23.5,y-23.5)/23.5;
      d.set([255,255,255,255*限(1-r)**2],(y*48+x)*4);
    }
    const 圖=new T.DataTexture(d,48,48);
    圖.minFilter=圖.magFilter=T.LinearFilter; 圖.needsUpdate=true;
    return 批(new T.PlaneGeometry(),n,色列,true,.84,圖);
  }
  function 點(n,色列,大小=.085) {
    const g = new T.BufferGeometry(), 位 = new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    const 色 = new T.BufferAttribute(new Float32Array(n*3),3);
    const 配 = 色列.map(x=>new T.Color(x).multiplyScalar(亮));
    g.setAttribute('position',位); g.setAttribute('color',色);
    const 材 = new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending, vertexColors:true,
      uniforms:{s:{value:大小}},
      vertexShader:`uniform float s; varying vec3 c;
        void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.0);
          gl_Position=projectionMatrix*p;gl_PointSize=clamp(610.0*s*length(modelMatrix[0].xyz)/max(.4,-p.z),1.,56.);}`,
      fragmentShader:`varying vec3 c;
        void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p);
          float a=exp(-d*d*6.)+exp(-min(p.x,p.y)*22.)*max(0.,1.-d);
          gl_FragColor=vec4(c,a);}`
    });
    加(new T.Points(g,材)).renderOrder=5;
    return (透,走) => {
      for(let i=0;i<n;i++) {
        const [x,y,z,a=1]=走(i,亂(i),亂(i+73)), c=配[i%配.length], k=透*max(0,a);
        位.setXYZ(i,x,y,z); 色.setXYZ(i,c.r*k,c.g*k,c.b*k);
      }
      位.needsUpdate=色.needsUpdate=true;
    };
  }
  /* 保留模型內建朝向與置中偏移；多個同型物件合批畫，且沿用引擎登記的材質。 */
  async function 模(名,數=1,明=1.27) {
    const 主=await 台.取模(名,{置中:true,染:.04,亮:明*(.84+.07*級)});
    const s=主.userData.尺, 尺=max(s.x,s.y,s.z), 列=[], 暫=new T.Matrix4();
    主.removeFromParent();
    主.updateMatrixWorld(true);
    主.traverse(o=>{
      if(!o.isMesh) return;
      o.material.forceSinglePass=true; o.renderOrder=1;
      if(數===1) return;
      const 群=加(new T.InstancedMesh(o.geometry,o.material,數));
      群.instanceMatrix.setUsage(T.DynamicDrawUsage); 群.renderOrder=1;
      列.push([群,o.matrixWorld.clone()]); 收.push(群);
    });
    if(數===1){ 根.add(主); 主.visible=false; }
    const 放=(i,x,y,z,大,rx=0,ry=0,rz=0)=>{
      const o=數===1?主:轉; o.visible=大>.002;
      o.position.set(x,y,z); o.scale.setScalar(max(.001,大)/尺); o.rotation.set(rx,ry,rz,'YXZ');
      if(數>1){
        o.updateMatrix();
        for(const [群,偏] of 列){
          群.setMatrixAt(i,暫.multiplyMatrices(o.matrix,偏));
          if(i===數-1) 群.instanceMatrix.needsUpdate=true;
        }
      }
      return o;
    };
    放.透=k=>台.透(主,限(k));
    放.高=s.y/尺;
    return 放;
  }
  return {T,心,亮,批,帶,暈,點,模,收,圖:台.畫布圖,大招:台.量>2.2};
}

/* 字先收進特效，命中只觸發一次，隨即壓低引擎的強光，讓敵人輪廓保留下來。 */
function 招(屬,形,招,述,設計,模型=[],中=.86,長=1.93) {
  return {屬,形,招,述,模:模型,演:async 台=>{
    const 場=場地(台);
    try {
      const 畫=await 設計(場);
      let 已中=false;
      台.字.renderOrder=7;
      await 台.動(長,(_,p)=>{
        const t=p*長, 收=滑(t,.09,.42);
        台.字.scale.setScalar(1.2-.98*收);
        台.字.position.lerpVectors(台.起,台.心,.72*收);
        台.字.material.opacity=1-收;
        台.字.visible=收<1;
        if(!已中 && t>=中){ 已中=true; 台.打(.39+.035*台.級); }
        台.燈.intensity=場.亮*(已中 ? 19*(1-段(t,中,中+.38))+3 : 6*段(t,0,.32))*(1-段(t,1.3,長));
        畫(t,開展(t/.32),1-滑(t,長-.51,長),t-中);
      },x=>x);
    } finally {
      for(const o of 場.收) o.dispose();
    }
  }};
}
const 柔 = (邊,芯) => [[邊,0],[邊,.46],[芯,.94],[邊,.46],[邊,0]];
function 水圈({帶},數,色) {
  const 波=帶(數,52,[[色[0],0],[色[1],.46],[色[2],.93],[色[1],0]]);
  return (透,路)=>波(透,(i,u,v)=>{
    const [x,y,z,r,w]=路(i), a=τ*u;
    return [x+(r+w*v)*cos(a), y, z+(r+w*v)*sin(a)];
  });
}

/* 光：太陽外圈兩層不同轉速的尖芒，放射金色光束，再化成細星。 */
function 破曉(場) {
  const {T,心,批,帶,暈,點}=場;
  const 日=批(new T.SphereGeometry(1,32,20),1,[0xffbf31]);
  const 輪=批(new T.TorusGeometry(1,.022,6,64),2,[0xffed8a,0xff9933],true);
  const 冕=帶(32,6,柔(0xff7a16,0xffdc50)), 照=帶(7,18,柔(0xff8c11,0xfff69b));
  const 芒=暈(2,[0xffc023,0xffd864]), 星=點(78,金光,.14);
  return (t,入,退,d)=>{
    const 放=滑(t,.28,.87), x=-1.87-放*.28, y=心+.62+放*.79, z=1.02-放*1.48;
    const r=(.52+.08*sin(6*t)+.17*放)*入*退;
    日(0,x,y,z,r); 輪(0,x,y,z,r*1.12); 輪(1,x,y,z,r*1.41);
    芒(0,x,y,z+r,3.86*r); 芒(1,x,y,z+r,5.22*r,.32*r);
    冕(入*退,(i,u,v)=>{
      const a=i*τ/32+t*左右(i)*.47+(v-.5)*.23*(1-u), q=r*(.91+u*(i%2?1.17:.64));
      return [x+q*cos(a),y+q*sin(a),z];
    });
    const 光=開展((t-.37)/.5);
    照(.82*退*光,(i,u,v)=>{
      const f=u*光, a=i*τ/7+t*.7, r=f*(.33+max(0,d)*2.8);
      return [x*(1-f)+r*cos(a)+(v-.5)*.31,y+(心-y)*f+r*sin(a)+(v-.5)*.24,z+f*.88];
    });
    星(入*退,(i,u,v)=>{ const a=i*2.4+t*.33,r=.6+餘(u+t*.6)*2.44;return [x+cos(a)*r,y+sin(a)*r,z+v*1.3,v+.24]; });
  };
}

/* 水：兩面透光浪牆向內捲，白沫沿浪峰起伏，水珠依拋物線飛濺。 */
function 雙浪(場) {
  const {T,帶,批,點,心}=場;
  const 海=帶(2,48,[[0x043591,.26],[0x0653a7,.6],[0x086cce,.78],[0x069ae0,.86],[0x01acd9,.83],[0x05dded,.74],[0x73efff,.76],[0xbeffff,.65]],false);
  const 絲=帶(10,48,柔(0x279bff,0x94ffff)), 泡=批(new T.IcosahedronGeometry(1,1),48,[0xb2faff,0xf2ffff,0x65ddff]);
  const 濺=點(94,海光,.17), 波=水圈(場,3,海光);
  return (t,入,退,d)=>{
    const 合=滑(t,.27,.91), 塌=滑(t,.94,1.71);
    function 浪(i,u,v) {
      const a=左右(i), 鼓=sin(π*u), h=(1.19+心*.45+1.04*鼓+.26*sin(u*17+t*6+a))*(.42+.58*鼓**.6)*入;
      const 捲=v**3*(.91+1.24*合)*(.56+.46*鼓), 高=h*(v+.36*sin(π*v))*(1-.77*塌);
      return [a*(2.58-合*.42+.48*sin(v*π)-捲+.41*(u-.5)+塌*1.32),.06+高-.68*合*v**7*鼓,1.9-3.45*u-1.25*合+v*.37];
    }
    海(入*退,浪);
    絲(.8*入*退,(i,u,v)=>浪(i,u,.12+.173*(i>>1)+.04*sin(u*11+4*t+i)+.046*v));
    for(let i=0;i<48;i++){
      const u=餘(i*.38196+t*.75), [x,y,z]=浪(i,u,1), q=入*退*(.058+亂(i)*.119);
      泡(i,x,y+亂(i+3)*.17,z,q*1.4,q,q);
    }
    濺(入*退,(i,u,v)=>{
      const [x,y,z]=浪(i,v,1), k=餘(u+t*.96);
      return [x-左右(i)*k*(1.4+v),y+3.8*k*(1-k)-1.1*k,z+(v-.4)*2*k,1-k*.9];
    });
    波(入*退,i=>[0,.1,0,.46+餘(t*.76+i/3)*2.77,.15]);
  };
}

/* 土：六角土柱逐根抬起，側面有岩層，頂端帶草皮和迸出的土塊。 */
function 造山(場) {
  const {T,批,點,帶}=場;
  /* 大招的共用撞擊多 77 顆爆點，留空間給共用火花和碎石。 */
  const 石數=場.大招?26:42;
  const 岩=批(new T.CylinderGeometry(.84,1,1,6),10,[0x8a4b25,0xad6332,0x824323]);
  const 紋=批(new T.CylinderGeometry(.94,.97,1,6),20,[0xffab53,0x65381a]);
  const 草=批(new T.DodecahedronGeometry(1),10,[0x96c52a,0x609a23,0xafcf51]);
  const 稜=批(new T.DodecahedronGeometry(1),50,[0xbc753a,0xb27241,0x64391f,0x85bf19,0x4a841c]);
  const 芒=場.暈(10,[0xff990c,0xffba2f]);
  const 石=批(new T.DodecahedronGeometry(1,0),石數,[0xce8542,0x965636,0xffbe69]);
  const 裂=帶(9,18,柔(0xd9370e,0xffbb24)), 沙=點(場.大招?42:72,金光,.081);
  return (t,入,退,d)=>{
    const 拔=滑(t,.23,.91);
    for(let i=0;i<10;i++){
      const j=i>>1, a=左右(i), r=.57+.22*亂(i), k=開展((t-.113*j)/.49);
      const x=a*(2.36-.34*j+.16*sin(j*6))*(1-.11*拔),z=1.57-j*.78;
      const h=(1.04+亂(i)*.96+.34*j)*k*(1-.77*滑(t,1.11+j*.04,1.83))*退;
      岩(i,x,h/2,z,r,h,r,0,.4*j);
      草(i,x,h,z,r*1.04,.16*k*退,r,0,.4*j,.13*a);
      芒(i,x-a*r*.67,h*.56,z+r,.41*k*退,h*2);
      for(let l=0;l<2;l++) 紋(2*i+l,x,h*(.45+.24*l),z,r,.083*k*退,r,0,.4*j,.18*a);
      for(let l=0;l<5;l++){
        const s=5*i+l, q=(.18+.21*亂(s))*k*退;
        稜(s,x+r*(亂(s+17)-.5)*1.66,h*(l<3?.4+.39*亂(s+3):1),z+r*(l<3?.69:.37),q,q*(l<3?1.61:.7),q,i+l,s);
      }
    }
    裂(入*退,(i,u,v)=>{
      const a=i*τ/9+.046*sin(u*29+i), r=u*(1.25+2*拔)+(v-.5)*.11;
      return [r*cos(a),.085,r*sin(a)+(v-.5)*.13];
    });
    石.材.opacity=退;
    for(let i=0;i<石數;i++){
      const k=段(t,亂(i)*.66,1.32+亂(i)*.55), a=i*2.4, r=1.47+1.34*k, q=.2*sin(k*π)*(.4+亂(i));
      石(i,cos(a)*r,.12+(8+亂(i+1)*6)*k*(1-k),sin(a)*r,q,q*.85,q*.92,i+6*k,a);
    }
    沙(入*退,(i,u,v)=>[2.25*cos(i*2.4),餘(u+t*.66)*2.64,2.16*sin(i*2.4),v+.23]);
  };
}

/* 風：中空的漏斗形氣流，葉片越轉越高，龍捲風最後向天空散開。 */
function 龍捲(場) {
  const {T,批,帶,點}=場;
  const 風=帶(5,72,[[0x1c997e,0],[0x4cdcb7,.35],[0xbffff6,.72],[0x86f3fa,.1],[0x50dfc5,0]]);
  const 絲=帶(7,60,柔(0x25eaab,0xaaffea));
  const 葉=批(new T.OctahedronGeometry(1),45,[0x49bd5b,0xcaf841,0x20ad8b,0xffde5c]);
  const 屑=點(83,玉光,.11);
  return (t,入,退,d)=>{
    const 揚=滑(t,1.19,1.9), 轉=(t*8.4+1.15*sin(3*t)), 高=2.84+滑(t,.19,.92)*1.07;
    function 圍(a,k,w) {
      const r=.79+1.69*max(0,k)**1.4+w+.44*揚;
      return [(.54*sin(k*5+t*4)+r*cos(a))*入,.07+高*k+2.5*揚,r*sin(a)];
    }
    風(.49*入*退,(i,u,v)=>圍(轉+τ*(u*1.36+i/5),u+.108*(v-.5),.04*i));
    絲(入*退,(i,u,v)=>圍(轉+τ*(u*.84+i/7),.93*u+.013*v,.16+.17*亂(i)));
    for(let i=0;i<45;i++){
      const k=餘(亂(i)+t*.88), a=i*2.4+轉, q=.158*入*退*(.58+亂(43+i));
      葉(i,...圍(a,k,.38),q,q*.46,q*.135,i+t*9,-a-π/2,.45);
    }
    屑(入*退,(i,u,v)=>圍(轉+i,餘(u+t*.85),v*.55));
  };
}

/* 雨：雲底落下斜雨，前景可看到大水滴，著地後有一圈圈漣漪。 */
function 驟雨(場) {
  const {T,批,心,點}=場;
  const 雨數=場.大招?71:102;
  const 雲=批(new T.IcosahedronGeometry(1,2),17,[0x5667a4,0x445482,0x687dba]);
  const 雨=批(new T.OctahedronGeometry(1),雨數,[0x63a9ff,0x95dfff,0x66edff],true,.84);
  const 形=new T.LatheGeometry([[0,-.55],[.27,-.46],[.39,-.22],[.38,-.07],[.26,.15],[.08,.49],[0,.72]].map(p=>new T.Vector2(...p)),12);
  const 滴=批(形,13,[0x20baff,0x44e1ff,0x438fff],false,.9);
  const 反=批(new T.SphereGeometry(1,7,5),13,[0xebffff],true);
  const 漣=場.批(new T.TorusGeometry(1,.033,4,28),21,海光,true);
  const 濺=點(場.大招?34:50,海光,.115);
  return (t,入,退,d)=>{
    const 高=心+1.67, k=滑(t,0,.25)*退;
    for(let i=0;i<17;i++){
      const q=(.63+.51*亂(i))*入*退;
      雲(i,2.46*cos(i*2.4)+.14*t,高+.36*亂(i+6),.48*sin(i*2.4),q,q*.62,q*.83);
    }
    for(let i=0;i<雨數;i++){
      const p=餘(t*1.83+亂(i)), q=.018*k*(.38+亂(i+4));
      雨(i,5.41*(亂(i+9)-.5)-.6*p,高*(1-p),3.66*(亂(i+27)-.5),q,q*15,q,0,0,-.19);
    }
    for(let i=0;i<13;i++){
      const p=餘(t*1.12+亂(i)), q=k*(.21+.32*亂(i+2))*sin(π*p)**.5;
      const x=左右(i)*(1.05+1.59*亂(i+6))-.44*p, y=高*(1-p*p), z=.64+亂(i+5);
      滴(i,x,y,z,q,q,q,0,0,-.15);
      反(i,x-.13*q,y,z+.31*q,q*.071,q*.126,q*.062);
    }
    for(let i=0;i<21;i++){
      const p=餘(亂(i)+t*1.72),q=.15+.36*p;
      漣(i,5.4*(亂(i+7)-.5),.075,3.87*(亂(i+3)-.5),q*k,q*k,.11,π/2);
    }
    濺(k,(i,u,v)=>[5.56*(u-.5),.06+.42*sin(π*餘(i*.36+t*1.26)),3.7*(v-.5)]);
  };
}

/* 雷：不規則鋸齒主幹與側枝共用折點，從高空逐段劈下，震出橫向聲波。 */
function 天雷(場) {
  const {T,批,帶,暈,點,心}=場;
  const 雲=批(new T.IcosahedronGeometry(1,1),15,[0x442e70,0x2a2058,0x6960b2]);
  const 雷=帶(9,24,[[0x4034ff,0],[0x7648ff,.52],[0xa69dff,.85],[0xfffaff,1],[0xb398ff,.85],[0x7648ff,.52],[0x4034ff,0]]);
  const 芯=帶(9,24,[[0xcfdaff,.8],[0xfffffa],[0xdcadff,.8]]);
  const 亮=暈(3,[0x996aff]), 圈=水圈(場,3,[0x6e46fa,0x9865ff,0xe4d8ff]);
  const 電=點(73,[0x6844ff,0x866eff,0xffcef4],.13);
  return (t,入,退,d)=>{
    const 高=心+2.35, 進=滑(t,.12,.86), 節=Math.floor(t*8), 力=入*退*(.84+.14*sin(22*t));
    for(let i=0;i<15;i++){
      const q=入*退*(.77+.42*亂(i));
      雲(i,2.32*cos(i*2.4),高-.19+.28*sin(i*4),sin(i*2.4)*.69,q,q*.57,q);
    }
    for(let i=0;i<3;i++) 亮(i,(i-1)*1.7,高-.86,1.13,力*3.27,力*2.45);
    const 路=(i,u,v,粗)=>{
      const 支=i%3, a=(i/3|0)-1, p=u*(.58+.42*進), j=p*24;
      const x=(a*1.51+.36)*(1-.26*p)+(支-1)*1.42*max(0,p-.35);
      const 雜=(亂(Math.floor(j)+節*37+17*a+(p>.35?支*3:0))-.5)*(.32+.72*sin(π*p));
      const w=(支===1?.65:.195)*(1-.73*p)*粗;
      return [x+雜+w*(v-.5),高*(1-p),a===0?-.85:.61];
    };
    雷(力,(i,u,v)=>路(i,u,v,1)); 芯(力,(i,u,v)=>路(i,u,v,.155));
    圈(力*進,i=>[0,.17+i*.25,0,.41+餘(1.2*t+i/3)*2.68,.13]);
    電(力,(i,u,v)=>[5*(u-.5),高*餘(v-1.45*t),sin(i)*.74]);
  };
}

/* 門：真實門扇向外撐大，沿拱頂點亮一扇由星石鑲成的門盾。 */
async function 門盾(場) {
  const {T,模,批,帶,點,暈}=場;
  const 門=await 模('門',1,1.6), 石=批(new T.OctahedronGeometry(),15,金光);
  const 邊=帶(2,56,柔(0xff922a,0xffffbc)), 芒=暈(15,金光), 星=點(76,金光,.112);
  return (t,入,退,d)=>{
    const 伸=滑(t,.18,.76), 大=入*(.73+.21*伸)*退, z=-.86+1.59*滑(t,.32,.87)-1.68*滑(t,.89,1.47);
    const 門高=4.41*大;
    門(0,0,門高*門.高/2,z,門高,0,(1-伸)*.6);
    門.透((.84-.64*滑(t,.33,.63)+.38*滑(t,.98,1.47))*退);
    const 拱=(u,r)=>{
      const a=π*段(u,.26,.74);
      return [-cos(a)*r*大,((u<.26?u/.26:u>.74?(1-u)/.26:1)*2.58+sin(a)*r)*大,z+.36];
    };
    邊(入*退,(i,u,v)=>拱(u,1.7+.18*i+.11*v));
    for(let i=0;i<15;i++){
      const p=拱((i+.5)/15,1.84), q=大*(.116+.04*cos(i-t*9));
      石(i,...p,q,q*1.46,q,t,t*3); 芒(i,...p,q*6);
    }
    星(大,(i,u,v)=>[(i%2?1:-1)*(1.51+v*.61),4.18*餘(u+t*.77),z+.42]);
  };
}

/* 開：雙扇門以兩側鉸鏈為軸轉動，門內射出一扇光。 */
function 開門(場) {
  const {T,批,帶,圖,點,暈}=場;
  const 花=圖(256,512,g=>{
    const 梯=g.createLinearGradient(0,0,256,450);
    梯.addColorStop(0,'#235183'); 梯.addColorStop(.58,'#101931'); 梯.addColorStop(1,'#342857');
    g.fillStyle=梯; g.fillRect(0,0,256,512);
    for(const n of [6,17,37]){
      g.lineWidth=n===17?3:8; g.strokeStyle=n===37?'#8d6336':'#ffd372'; g.strokeRect(n,n,256-n*2,512-n*2);
    }
    g.translate(128,256); g.strokeStyle='#f9d784'; g.lineWidth=6;
    for(let j=0;j<4;j++){
      g.beginPath();g.moveTo(0,-206);g.lineTo(-70,0);g.lineTo(0,206);g.lineTo(70,0);g.closePath();g.stroke();
      g.scale(.79,.79);
    }
    g.shadowColor='#7fffff';g.shadowBlur=18;g.fillStyle='#cfffff';
    g.beginPath();g.arc(0,-31,53,0,τ);g.fill();
    g.beginPath();g.moveTo(0,-30);g.lineTo(-42,100);g.lineTo(42,100);g.fill();
  });
  const 扇=批(new T.BoxGeometry(),2,[0xffffff],false,1,花), 柱=批(new T.BoxGeometry(),3,[0xeba532]);
  const 把=批(new T.SphereGeometry(1,14,10),2,金光), 光=帶(15,8,柔(0xff9f24,0xffedad));
  const 星=點(66,金光,.15), 暖=暈(2,[0xffcd67]);
  return (t,入,退,d)=>{
    const 開=滑(t,.14,.85), a=開*1.18, k=入*退, z=1.26-.83*開, h=max(3.79,場.心+1.67)*k;
    for(let i=0;i<2;i++){
      const s=左右(i), x=s*1.58, 把位=[x-s*1.32*cos(a),h*.46,z+1.32*sin(a)+.13];
      扇(i,x-s*.79*cos(a),h/2,z+.79*sin(a),1.58,h,.11,0,s*a);
      柱(i,x,h/2,z,.16*k,h,.22*k);
      把(i,...把位,.12*k); 暖(i,...把位,1.2*k);
    }
    柱(2,0,h,z,3.45*k,.19*k,.24*k);
    光(.72*開*退,(i,u,v)=>{
      const a=i*τ/15-t*.42, r=(.44+1.48*u)*開;
      return [r*cos(a)+(v-.5)*.34*sin(a),h*.52+r*sin(a)-(v-.5)*.34*cos(a),-1.56+u*2.46];
    });
    星(k,(i,u,v)=>[左右(i)*(.11+餘(u+t*.96)*1.5)*開,v*h,1.9*餘(u+t*.96)]);
  };
}

/* 關：銅欄由上往下落，橫閂滑進門框，扣上鎖。 */
function 落閘(場) {
  const {T,批,帶,點,暈}=場;
  const 柱=批(new T.BoxGeometry(),4,[0x964824,0x744020]);
  const 欄=批(new T.CylinderGeometry(.055,.072,1,8),10,[0xd0862e,0x854728]);
  const 鎖=批(new T.BoxGeometry(),2,[0xd78324,0x281621]), 釦=批(new T.TorusGeometry(.28,.08,8,28,π),1,[0xffda68]);
  const 落=帶(10,6,柔(0xff7323,0xffe4ab)), 震=點(84,金光,.153), 暈光=暈(1,[0xffb435]);
  return (t,入,退,d)=>{
    const k=入*退, z=1.32-.91*滑(t,1,1.6), h=max(3.86,場.心+1.61);
    const 降=段(t,.28,.83)**2, 扣=開展((t-.71)/.38), 底=(h-.03)*(1-降)+.19*abs(sin(d*14))*(1-滑(d,0,.32))+.1;
    for(let i=0;i<2;i++) 柱(i,左右(i)*1.85,h/2,z,.3*k,h*k,.31*k);
    柱(2,0,h,z,4.12*k,.24*k,.4*k);
    柱(3,-1.84*(1-扣),底+.86,z+.22,3.71*扣*k,.21*k,.21*k);
    for(let i=0;i<10;i++) 欄(i,(i-4.5)*.35,(底+h)/2,z,k,max(.01,h-底),k);
    落(k*(1-滑(d,.03,.27)),(i,u,v)=>[(i-4.5)*.35+(v-.5)*.2,底+u*1.84,z+.1]);
    const q=扣*退, y=底+.77;
    釦(0,0,y+.25+.47*(1-扣),z+.4,q);
    鎖(0,0,y,z+.4,.84*q,.59*q,.23*q); 鎖(1,0,y,z+.53,.09*q,.24*q,.03*q);
    暈光(0,0,y,z+.35,2.4*q);
    震(k,(i,u,v)=>[3.75*(u-.5),底+.74*v*餘(u+t*1.33),z+v*.4]);
  };
}

/* 走：左右兩隻靴子輪流抬起；鞋底的前掌、鞋跟分開留印。 */
async function 大步(場) {
  const {T,模,批,點,暈}=場;
  const 靴=await 模('具_靴',2,2.05);
  const 印=批(new T.SphereGeometry(1,12,8),16,金光,true,.74);
  const 光=暈(8,金光), 塵=點(62,金光,.125);
  return (t,入,退,d)=>{
    const 進=段(t,.04,1.3)*6;
    for(let i=0;i<2;i++){
      const 步=max(0,(進-i)/2), 走=Math.floor(步)+滑(餘(步),0,.52), 抬=sin(π*段(餘(步),0,.52));
      const q=入*退*(1.67-.14*走);
      靴(i,左右(i)*(1.58-.074*走),q*.51+抬*.91,2.31-.39*i-.99*走,q,.42*抬,π-.36*左右(i),.15*左右(i));
    }
    for(let i=0;i<8;i++){
      const k=退*開展((進-i+.53)*2.6), s=左右(i), x=s*(1.58-.042*i),z=2.31-.48*i;
      印(i*2,x,.091,z,.19*k,.016,.27*k,0,-s*.21);
      印(i*2+1,x+.065*s,.087,z+.39,.144*k,.016,.11*k);
      光(i,x,.14,z,.94*k,.34*k);
    }
    塵(入*退,(i,u,v)=>[左右(i)*(.84+v*.63),.76*餘(t*2.1+u),2.67-進*.45+v*.92]);
  };
}

/* 路：石板自行飛來鋪路，金色路緣和路中白線從近到遠點亮。 */
function 鋪路(場) {
  const {T,批,帶,點}=場;
  const 磚=批(new T.BoxGeometry(),26,[0x536077,0x424c65,0x647890,0x5b647d]);
  const 線=批(new T.BoxGeometry(),13,[0xffedb6],true);
  const 柱=批(new T.CylinderGeometry(.06,.1,1,7),14,[0x805132]), 燈=批(new T.OctahedronGeometry(1),14,金光,true);
  const 緣=帶(2,22,柔(0xff870f,0xffe372)), 星=點(63,金光,.12);
  return (t,入,退,d)=>{
    const 遠=段(t,-.05,1.2)*14;
    for(let i=0;i<13;i++){
      const p=滑(遠-i,0,2.67), k=段(遠-i,0,.94)*退, z=2.56-i*.4;
      for(let j=0;j<2;j++) 磚(i*2+j,左右(j)*(.73+1.44*(1-p)),.11+1.25*(1-p),z,1.43*k,.17*k,.382,0,0,左右(j)*(1-p));
      線(i,0,.21,z,.087*k,.014,.259*k);
    }
    for(let i=0;i<14;i++){
      const k=開展((遠-2*(i>>1))*.64)*退, x=左右(i)*1.57,z=2.55-.8*(i>>1);
      柱(i,x,.36*k,z,k,.72*k,k); 燈(i,x,.81*k,z,.12*k,.18*k,.12*k,0,t*2);
    }
    緣(入*退,(i,u,v)=>[左右(i)*(1.28+.16*v),.23,2.69-u*遠*.36]);
    星(入*退,(i,u,v)=>[左右(i)*(1.34+v*.34),.15+餘(u+1.14*t),3-u*遠*.37]);
  };
}

/* 燈：一盞盞吊燈在半空展開，暖黃的光向下灑。 */
async function 燈會(場) {
  const {模,帶,點,暈}=場;
  const 燈=await 模('吊燈',5,1.68), 暖=暈(5,[0xffbf32]), 穗=點(76,金光,.115);
  const 照=帶(5,10,[[0xffb014,0],[0xffdf96,.27],[0xffffcf,.56],[0xffdb75,.23],[0xffa208,0]]);
  return (t,入,退,d)=>{
    const 燈位=i=>{
      const a=i*π*.25, k=開展((t-i*.087)/.25)*退;
      return [-2.64*cos(a),2.39+1.13*sin(a)+.14*cos(t*4+i),1.38-2.43*sin(a),k];
    };
    for(let i=0;i<5;i++){
      const [x,y,z,k]=燈位(i);
      燈(i,x,y,z,1.48*k,.08*cos(i+t*6),t*.78,.125*sin(i+t*6));
      暖(i,x,y-.23,z+.28,1.85*k);
    }
    照(入*退,(i,u,v)=>{
      const [x,y,z,k]=燈位(i);
      return [x*(1-.25*u)+(v-.5)*(.41+1.13*u)*k,(y-.29)*(1-u),z-.28*u];
    });
    穗(入*退,(i,u,v)=>{const [x,y,z,k]=燈位(i%5);return [x+v-.47,餘(u-.64*t)*y,z+.18,k];});
  };
}

/* 亮：菱鏡亮起，將一束白光分成七種顏色。 */
function 明鏡(場) {
  const {T,批,心,點,帶,暈}=場;
  const 鑽=批(new T.OctahedronGeometry(),1,[0x70c1fe],false,.91);
  const 稜=批(new T.OctahedronGeometry(),6,[0xfb84cf,0x64dbff,0xffdc5b],true,.87);
  const 色=[0xff3049,0xff8d2b,0xffdd27,0x69eb6e,0x2dcaff,0x6745ff,0xec5bff];
  const 虹=批(new T.BoxGeometry(),7,色,true,.79), 芒=暈(2,[0xffd8ff,0x9adeff]);
  const 光=帶(6,6,柔(0x6acfff,0xffffff)), 星=點(82,色,.17);
  return (t,入,退,d)=>{
    const k=入*退, 發=滑(t,.3,.81), x=-1.84+.23*發, y=心+.54*sin(t*3), z=.91;
    鑽(0,x,y,z,.74*k,1.08*k,.64*k,0,t*2.5,.15*sin(6*t));
    for(let i=0;i<6;i++){
      const a=t*2+i*τ/6;
      稜(i,x+cos(a)*.91*k,y+sin(a)*1.2*k,z,.088*k,.16*k,.088*k,a,0,a);
    }
    for(let i=0;i<7;i++){
      const a=(i-3)*(.097+.032*sin(t*7)), 長=發*(1.28+開展((d+.25)*2.6)*3.66);
      虹(i,x+cos(a)*長/2,y+sin(a)*長/2,z,長,.073*k,.042,0,0,a);
    }
    芒(0,x,y,z+.56,1.74*k); 芒(1,x,y,z+.61,3*k,.125*k);
    光(.67*k,(i,u,v)=>{const a=i*τ/6+t*.67, r=u*1.54*k;
      return [x+r*cos(a)+(v-.5)*.28*sin(a),y+r*sin(a)-(v-.5)*.28*cos(a),z+.52];});
    星(k,(i,u,v)=>[x+餘(u+t*.65)*4.55,y+(v-.5)*3.12,z+u, .38+.62*sin(i+6*t)**2]);
  };
}

/* 黑：一滴墨放大為黑色月蝕，兩側拉出半透明的墨流。 */
function 夜幕(場) {
  const {T,批,心,點,帶,暈}=場;
  const 墨=批(new T.SphereGeometry(1,30,18),1,[0x070319]);
  const 蝕=批(new T.TorusGeometry(1,.022,6,64),2,[0xaa51ff,0xcba9ff],true);
  const 影=帶(13,42,[[0x7529fb,0],[0x16062e,.76],[0x09041c,.99],[0x16032e,.96],[0x732dd1,.07]],false);
  const 邊=帶(5,40,柔(0x862bff,0xc597ff)), 暗=暈(1,[0x8438ff]), 灰=點(69,[0xd082ff,0x8245ff],.12);
  return (t,入,退,d)=>{
    const 閉=滑(t,.15,.92), r=入*退*(1.46+.66*閉), y=心+.32;
    墨(0,0,y,-1.14,r,r,.36);
    蝕(0,0,y,-.93,r); 蝕(1,0,y,-.97,1.09*r);
    暗(0,0,y,-1.76,r*4.7);
    const 線=(i,u,v)=>{
      const a=i*2.4-u*3.96+t*2.74, q=.92+r*.58+.15*sin(u*9+i)+.49*u;
      return [cos(a)*q,3.84*u+(v-.5)*(.63+.34*sin(π*u)),sin(a)*q*.58-1.9*(1-abs(cos(a)))];
    };
    影(.68*入*退,線);
    邊(.9*入*退,(i,u,v)=>線(i,u,.08+.063*v));
    灰(入*退,(i,u,v)=>[2.48*cos(i+t*2),餘(u+t*.48)*4,v*2-.4]);
  };
}

/* 木：由一株新芽長成大樹；根分岔鑽地，枝頭再抖落一陣葉雨。 */
async function 巨木(場) {
  const {T,模,批,帶,點}=場;
  const 樹=await 模('效_樹',1,1.53);
  const 葉=批(new T.OctahedronGeometry(),58,[0x7fd229,0xa5dd39,0x13954b,0xffc937]);
  const 根=帶(9,25,[[0x3c1d0c,.7],[0x77401b],[0xb77839],[0x603111,.94]],false);
  const 光=帶(5,36,柔(0x45ad23,0xb1ff4a)), 花粉=點(71,玉光,.105);
  return (t,入,退,d)=>{
    const 長=開展(t/1.04), k=長*退, h=5.27*k;
    樹(0,-1.87,h*樹.高/2,-.69,h,0,.4*t,.038*sin(t*8));
    const 枝=(i,u,v)=>{
      const a=i*τ/9+.24*sin(u*9+i), r=3.28*長*u;
      return [-1.87+r*cos(a)+(v-.5)*sin(a)*.53*(1-u),.07+(.48*(1-u)**2+.2*sin(π*v)+.1*sin(14*u)**2)*k,-.69+r*sin(a)-(v-.5)*cos(a)*.53*(1-u)];
    };
    根(k,枝); 光(k,(i,u,v)=>枝(i,u,.16+v*.27));
    for(let i=0;i<58;i++){
      const a=i*2.4+t*1.27, p=餘(亂(i)+max(0,t-.39)*.79);
      const q=.184*k*(.5+亂(i+63));
      葉(i,-.96+cos(a)*(1.24+p*1.6),.22+3.87*k*(1-p),sin(a)*1.58,q,q*.48,q*.15,a+t*3,a,i);
    }
    花粉(入*退,(i,u,v)=>[-1.43+2.16*cos(i),4.39*餘(u+.56*t),1.84*sin(i),v+.12]);
  };
}

/* 刀：水果刀只在左側切瓜。兩半瓜露出果肉、白皮和瓜子，左右分開。 */
async function 切瓜(場) {
  const {T,模,批,點,帶}=場;
  const 刀=await 模('具_刃',1,1.45);
  const 皮=批(new T.SphereGeometry(1,22,14,0,π),2,[0x61bf38]);
  const 白=批(new T.CircleGeometry(1,32),2,[0xeaffe1]);
  const 紅=批(new T.CircleGeometry(1,32),2,[0xff3946]);
  const 籽=批(new T.SphereGeometry(1,7,5),20,[0x431925]);
  const 弧=帶(1,30,柔(0xffab37,0xffffb7)), 汁=點(54,[0xff6053,0xffc158,0xaaf443],.14);
  return (t,入,退,d)=>{
    const 切=滑(t,.36,.84), 開=滑(t,.78,1.38), x=-1.49, y=1.38-.38*開, z=1.23;
    const k=入*退, q=.67*k;
    刀(0,x-.12-.63*開,y+1.51-1.69*切+1.41*開,z+.33,2.3*k*(1-.44*開),0,.08,.29-.69*切+.62*開);
    弧(k*(1-開),(i,u,v)=>[x-1+2*u,y+1.38-1.59*切+.6*(u-.68)**2+v*.1,z+.66]);
    for(let i=0;i<2;i++){
      const s=左右(i), a=s*(1.57-1.36*開), cx=x+s*.69*開;
      皮(i,cx,y,z,q,q,q,0,π+a);
      白(i,cx,y,z+.008,q,q,q,0,a);
      紅(i,cx+sin(a)*.015,y,z+.025,q*.89,q*.89,q,0,a);
      for(let j=0;j<10;j++){
        const b=j*τ/10, r=q*.61;
        籽(i*10+j,cx+cos(b)*r*cos(a)+sin(a)*.03,y+sin(b)*r,z+.047-cos(b)*r*sin(a),.028*k,.061*k,.018*k,0,a,b);
      }
    }
    汁(開*退,(i,u,v)=>[x+(u-.15)*3.25*開,y+sin(π*開)*(1+1.46*v),z+v-.57]);
  };
}

/* 力：大拳頭從左側蓄力前衝，拳風向後拖曳，撞擊後彈回。 */
async function 重拳(場) {
  const {T,心,模,批,帶,點}=場;
  const 拳=await 模('具_拳',1,1.65);
  const 圈=批(new T.TorusGeometry(1,.023,6,42),4,金光,true,.61);
  const 勁=帶(16,16,柔(0xff5e14,0xffd744)), 火=點(63,金光,.127);
  return (t,入,退,d)=>{
    const 衝=段(t,.35,.83)**2, 退回=開展(d/.68), k=入*退;
    const x=-1.64+.24*sin(π*t*3)+1.39*衝-1.37*退回, y=心-.41+.33*衝, z=1.61-1.22*衝+.31*退回;
    拳(0,x,y,z,2.12*k,.35,.77+衝*.66,.24-.49*衝);
    for(let i=0;i<4;i++){
      const q=k*(.77+.26*i+.76*退回);
      圈(i,x-.26*i,y,z-.18+.33*i,q,q,q,0,-.88+.75*退回);
    }
    勁(.79*k,(i,u,v)=>{ const a=i*τ/16+u*.14, r=.76+.42*u;
      return [x-u*(1.59+衝)+r*.41*cos(a),y+r*sin(a)+.14*v,z+u*.84+r*cos(a)]; });
    火(k,(i,u,v)=>[x-餘(u-1.76*t)*2.53,y+sin(i)*.87,z+cos(i)*.88,v+.2]);
  };
}

/* 金：鍛成的金條疊起來，鑄紋金幣跟著落下並彈跳。 */
async function 金雨(場) {
  const {T,模,批,點,暈}=場;
  const 金=await 模('具_金',5,1.05), 幣=批(new T.CylinderGeometry(1,1,.2,18),26,[0xffc232,0xec8623]);
  const 紋=批(new T.TorusGeometry(.77,.048,5,18),26,[0xffe779],true), 暖=暈(5,[0xff910d]);
  const 星=點(69,金光,.148);
  return (t,入,退,d)=>{
    for(let i=0;i<5;i++){
      const p=段(t,i*.139,.86+i*.139), x=左右(i)*(1.31+(i>>1)*.19), z=1.27-.25*(i>>1);
      const y=.48+.62*(i>>1)+2.78*(1-p*p)+.17*abs(sin(π*p*3));
      金(i,x,y,z,1.49*入*退,.07,p*3.56+i*.3,(1-p)*1.43);
      暖(i,x,y,z-.13,1.9*入*退);
    }
    for(let i=0;i<26;i++){
      const p=餘(亂(i)+.87*t), x=左右(i)*(.87+亂(i+6)*2.1), z=2.83*亂(i+7)-1;
      const y=.25+3.92*max(0,1-(p/.71)**2)+.58*sin(π*段(p,.71,1));
      const q=入*退*(.11+.17*亂(i+23)), a=i+t*5;
      幣(i,x,y,z,q,q,q,a,0,0); 紋(i,x,y+.11*q*cos(a),z+.11*q*sin(a),q,q,q,a+π/2);
    }
    星(入*退,(i,u,v)=>[左右(i)*(1.12+u*1.76),3.54*餘(v-t*.77),cos(i)+.65]);
  };
}

/* 星：五角流星沿各自的軌道斜落，有長短不同的尾光。 */
function 流星(場) {
  const {T,批,暈,帶,點}=場;
  const 形=new T.Shape();
  for(let i=0;i<10;i++){
    const a=π/2+i*π/5, r=i%2?.45:1;
    if(i) 形.lineTo(r*cos(a),r*sin(a)); else 形.moveTo(r*cos(a),r*sin(a));
  }
  形.closePath();
  const 星=批(new T.ExtrudeGeometry(形,{depth:.19,bevelThickness:.11,bevelSize:.06,bevelSegments:2}),11,[0xffd138,0xff9224,0xffee99]);
  const 芒=暈(11,金光), 尾=帶(11,16,柔(0xff6f12,0xffe38d)), 火=點(73,金光,.134);
  return (t,入,退,d)=>{
    const 飛=i=>{
      const p=段(t,.093*i,.91+.093*i);
      const x=1.36*(1-p)-p*1.45+1.82*sin(i*17), y=3.32-3.02*p*p+.24*cos(i*3);
      return [x,y,1.15*cos(i*5),(.31+.21*亂(i)+(i===0?.34:0))*入*退*(1-滑(p,.87,1))];
    };
    for(let i=0;i<11;i++){
      const [x,y,z,r]=飛(i);
      星(i,x,y,z,r,r,r,0,.47*sin(t*6+i),t*3+i);
      芒(i,x,y,z-.06,r*3);
    }
    尾(.71*入*退,(i,u,v)=>{
      const [x,y,z,r]=飛(i);
      return [x+(u*3.34+(v-.5)*1.15*(1-u))*r,y+(u*4.42-(v-.5)*(1-u))*r,z];
    });
    火(入*退,(i,u,v)=>[5.62*(v-.5),4.1*餘(u-t*.89),cos(i),v]);
  };
}

/* 月：彎月由左邊升起，沿著弧線滑過夜空，留下一道月光。 */
async function 月行(場) {
  const {T,心,模,點,帶,暈,批}=場;
  const 月=await 模('具_月',1,1.32), 暈光=暈(1,[0xffc75a]);
  const 道=帶(3,46,柔(0x307af5,0xfff5ba)), 星=點(96,[0x538aff,0xaff1ff,0xffdc76],.129);
  const 珠=批(new T.SphereGeometry(1,12,9),10,[0x719dff,0xffe399],true);
  return (t,入,退,d)=>{
    const k=入*退, p=滑(t,.19,1.52);
    const 行=u=>[-2.26+4.52*u,心-.14+2.04*sin(π*u),1.11-2.11*sin(π*u)];
    const [x,y,z]=行(p);
    月(0,x,y,z,2.11*k,.05,.24*sin(τ*p),.36-1.22*p);
    暈光(0,x,y,z-.22,3.25*k);
    道(k,(i,u,v)=>{
      const a=u*p, [x,y,z]=行(a);
      return [x,y-.69+.175*i+.125*v,z+.31];
    });
    for(let i=0;i<10;i++){
      const q=.086*k*(.65+.36*sin(i+5*t)), a=τ*i/10+t*1.3;
      珠(i,x+1.16*cos(a),y+1.16*sin(a),z+.16*sin(a),q);
    }
    星(k,(i,u,v)=>[6.14*(u-.5),2.36*v+1.56,.62*sin(i),.58+.41*sin(6*t+i)]);
  };
}

/* 球：分段拋物線讓球彈地、撞回，落地時球會壓扁。 */
async function 彈球(場) {
  const {模,帶,點,暈}=場;
  const 球=await 模('具_球',1,.86), 影=暈(1,[0xff851e]), 痕=帶(3,30,柔(0xff5312,0xffba22));
  const 彈=水圈(場,2,金光), 塵=點(49,金光,.097);
  function 軌(t) {
    const p=段(t,0,.47), q=段(t,.47,.91), r=段(t,.91,1.49), s=段(t,1.49,2.06);
    const x=-2.28+.72*p+1.43*q+1.88*r+.73*s;
    const y=.84+1.53*(1-p*p)+.56*q+1.87*q*(1-q)-.56*r*r+1.17*r*(1-r)+2.35*s*(1-s);
    return [x,y,1.61-1.38*q+1.21*r-.84*s];
  }
  return (t,入,退,d)=>{
    const [x,y,z]=軌(t), k=入*退, 壓=.25*max(0,1-min(abs(t-.47),abs(t-1.49))/.09);
    const o=球(0,x,y-.39*壓,z,1.52*k,0,t*3,-t*6);
    o.scale.multiplyScalar(1+壓*.55);
    o.scale.y*=1-壓;
    影(0,x,.12,z,1.49*k,.28*k);
    痕(k,(i,u,v)=>{const [a,b,c]=軌(max(0,t-u*.43));return [a,b+.23*(i-1)+(v-.5)*.16*(1-u),c];});
    彈(k,i=>{const p=段(t,i?1.49:.47,i?1.96:.94);return [i?1.75:-1.56,.09,1.53,p*1.14,.21*sin(π*p)];});
    塵(k,(i,u,v)=>{const [a,b,c]=軌(t-u*.53);return [a+.86*cos(i),b+.61*sin(i),c,v*.83];});
  };
}

/* 米：米袋倒出一股白米，小米粒落地彈跳，堆成小丘。 */
async function 白米(場) {
  const {T,批,模,點}=場;
  const 米數=場.大招?115:142;
  const 袋=await 模('具_米',1,1.11);
  const 米=批(new T.SphereGeometry(1,8,5),米數,[0xfffdda,0xffefd9,0xfff6e6]);
  const 芒=點(52,金光,.095);
  return (t,入,退,d)=>{
    const 倒=滑(t,.16,.72), k=入*退;
    袋(0,-1.96,2.29+.43*倒,.65,1.67*k,.14,.34,-1.18*倒);
    for(let i=0;i<米數;i++){
      const 終=.91+.71*亂(i), p=段(t,.19+.69*亂(i),終), a=i*2.4, r=sqrt(亂(i+47));
      const x=-1.49+p*(1.16+cos(a)*1.21*r), z=.74+p*(.48+sin(a)*r*.87);
      const y=2.81*(1-p*p)+.31*sin(π*p)+(.17+.9*(1-r))*p+.18*sin(π*段(t,終,終+.19));
      const s=(.056+.041*亂(i+2))*k*開展(8*p);
      米(i,x,y,z,s,s*1.91,s*.87,i+p*5,a,i+p*7);
    }
    芒(k,(i,u,v)=>[u*3.35-1.71,.79*餘(v+t),.72+sin(i)]);
  };
}

/* 茶：茶壺傾斜，弧形茶湯流進茶盞，壺口與杯面冒出白霧。 */
async function 泡茶(場) {
  const {T,批,模,帶,點}=場;
  const 壺=await 模('具_茶',1,1.48);
  const 盞=批(new T.CylinderGeometry(.69,.44,.66,32),1,[0x26bea8]);
  const 線=批(new T.TorusGeometry(.69,.039,7,32),2,[0xffcd5c]);
  const 湯=批(new T.CylinderGeometry(.66,.66,.047,32),1,[0xca7220]);
  const 倒=帶(1,33,[[0x894314,.4],[0xe57b14],[0xffd657],[0xc8630c],[0xa54814,.5]],false);
  const 香=帶(4,31,柔(0x9ce3df,0xffffff)), 露=點(52,金光,.112);
  return (t,入,退,d)=>{
    const k=入*退, 斜=滑(t,.16,.71)*(1-滑(t,1.37,1.83)), 注=滑(t,.43,.89);
    const x=-1.86,y=2.24+.17*斜,z=1.28;
    壺(0,x,y,z,1.94*k,0,π,.64*斜);
    盞(0,.96,.52,z,k);
    線(0,.96,.85,z,k,k,k,π/2); 線(1,.96,.22,z,k*.67,k*.67,k*.67,π/2);
    湯(0,.96,.854,z,k*注);
    倒(k*斜,(i,u,v)=>{
      const p=注*u, a=.64*斜, 口=x+k*(.86*cos(a)+.25*sin(a)), 高=y+k*(.296*cos(a)-.89*sin(a));
      return [口+(.96-口)*p+.2*(v-.5),高+.51*p+(.36-高)*p*p,z];
    });
    香(.52*k*注,(i,u,v)=>{
      const a=t*6-7.6*u+i;
      return [.96+.3*cos(a)+.37*(v-.5)*(1-u),.87+u*1.59,z+.21*sin(a)];
    });
    露(k*注,(i,u,v)=>[.96+(u-.5)*1.61,.81+.68*sin(π*餘(v+t)),z+.56*sin(i)]);
  };
}

/* 果：蘋果先掛在枝頭，依序落下，葉子跟著飄。 */
async function 果樹(場) {
  const {T,批,模,帶,點}=場;
  const 果=await 模('具_果',5,1.5);
  const 葉=批(new T.OctahedronGeometry(),49,[0x6ace25,0xadd730,0x20ae51]);
  const 枝=帶(2,26,[[0x502207],[0x854612],[0xc7803c],[0x784317]],false);
  const 星=點(63,桃光,.123);
  return (t,入,退,d)=>{
    const k=入*退;
    枝(k,(i,u,v)=>[左右(i)*(3.49-u*2.87),3.75-.55*u+.33*v*(1-u),.44*cos(6*u)]);
    for(let i=0;i<5;i++){
      const p=段(t,.23+.15*i,.88+.15*i), b=sin(π*段(t,.88+.15*i,1.51+.15*i));
      const x=左右(i)*(1.08+.52*(i>>1))+.18*sin(p*π), y=3.01-2.34*p*p+.97*b;
      果(i,x,y,1.23-.58*(i>>1),k*(1.32-.11*(i>>1)),.15,i+p*4,b*.72);
    }
    for(let i=0;i<49;i++){
      const p=i<22?0:餘(t*.69+亂(i)),a=i*2.4+t*1.34, q=k*(.17+.17*亂(i+61));
      葉(i,左右(i)*(.86+2.31*亂(i))+.27*cos(a),3.32*(1-p)+.18*sin(a),.84*sin(i),q,q*.48,q*.14,a,i,cos(i+t));
    }
    星(k,(i,u,v)=>[左右(i)*(.79+2*u),3.27*餘(v-.76*t),sin(i)]);
  };
}

/* 瓜：大西瓜在地面滾動，藤蔓向兩側捲，瓜子落在身後。 */
async function 滾瓜(場) {
  const {T,批,模,帶,點}=場;
  const 瓜=await 模('具_瓜',1,1.22), 籽=批(new T.SphereGeometry(1,7,5),31,[0x352424,0x251723]);
  const 藤=帶(4,57,[[0x166220,.76],[0x81ce23],[0x277135,.86]],false), 光=點(69,玉光,.139);
  return (t,入,退,d)=>{
    const k=入*退,p=滑(t,.09,1.67), x=-2.26+p*4.73,z=1.54-.78*sin(π*p);
    瓜(0,x,.98*k+.12*abs(sin(p*π*4)),z,2.04*k,p*2.74,0,-p*5.69);
    藤(k,(i,u,v)=>{
      const a=π*4*u, q=(.67-.52*u)*入;
      return [左右(i)*(2.24*u+.59*cos(a)*q)+x*(1-u),.19+(1+sin(a))*q+v*.096,z+cos(a)*q-(i>>1)*1.34];
    });
    for(let i=0;i<31;i++){
      const a=i*2.4,b=段(t,.52+.5*亂(i),1.3+.55*亂(i)),q=.096*sin(π*b)*k;
      籽(i,x-2.44*b+.64*cos(a),.19+6.72*b*(1-b),z+sin(a)*(1+b),q,q*1.65,q*.55,i+t*7,a,a);
    }
    光(k,(i,u,v)=>[x-1.39*u,.1+餘(v+t)*.74,z+sin(i)*1.14]);
  };
}

/* 吃：圓臉吃飯糰，食物縮進嘴裡後，嘴角上揚，落下幾粒飯。 */
function 開飯(場) {
  const {T,批,點,暈}=場;
  const 臉=批(new T.SphereGeometry(1,28,18),1,[0xffb23d]);
  const 眼=批(new T.SphereGeometry(1,13,9),2,[0x371413]);
  const 眸=批(new T.SphereGeometry(1,8,6),2,[0xfffef7],true);
  const 嘴=批(new T.SphereGeometry(1,21,12),1,[0x5d1216]);
  const 舌=批(new T.SphereGeometry(1,14,8),1,[0xff726b]);
  const 笑=批(new T.TorusGeometry(1,.11,6,20,π),1,[0x5d2417]);
  const 粉=批(new T.SphereGeometry(1,11,7),2,[0xff6159]);
  const 飯=批(new T.IcosahedronGeometry(1,2),3,[0xfffbe1]), 苔=批(new T.BoxGeometry(),3,[0x0b4131]);
  const 米=點(47,金光,.16), 暖=暈(1,[0xffd225]);
  return (t,入,退,d)=>{
    const k=入*退, x=-1.72+.46*滑(t,.28,.87), y=1.84+.121*cos(t*7),z=.92;
    const 吃=滑(t,.12,.53)*(1-滑(t,1.32,1.53)), 咬=吃*(.6+.4*cos((t-.67)*τ/.36)), 瞇=滑(t,1.29,1.51);
    臉(0,x,y,z,.94*k,(.92+.11*咬)*k,.72*k);
    暖(0,x,y,z-.14,3.5*k);
    for(let i=0;i<2;i++){
      const a=x+左右(i)*.321*k;
      眼(i,a,y+.29*k,z+.646*k,.082*k,.15*k*(1-.82*瞇),.069*k);
      眸(i,a+.016*k,y+.34*k,z+.704*k,.034*k*(1-瞇));
      粉(i,x+左右(i)*.62*k,y-.02,z+.54*k,.146*k,.083*k,.036*k);
    }
    嘴(0,x,y-.17*k,z+.686*k,.41*k,.29*咬*k,.055*k);
    舌(0,x,y-(.17+.16*咬)*k,z+.74*k,.23*k,.092*k*咬,.03*k);
    笑(0,x,y-.13*k,z+.73*k,.32*瞇*k,.21*瞇*k,.12*k,0,0,π);
    for(let i=0;i<3;i++){
      const p=滑(t,.08+i*.36,.78+i*.36), v=1-p;
      const a=x+v*(3.38+.31*i), b=y-.17-.64*v+.54*sin(π*p), c=z+.8+.18*v;
      const q=.365*k*(1-滑(p,.81,1))*開展((t-.12*i)/.18);
      飯(i,a,b,c,q,q,q); 苔(i,a,b-q*.37,c+q*.8,q*.78,q*.98,q*.36);
    }
    米(k*吃,(i,u,v)=>[x+.97*cos(i),y-.22-v*1.15,z+.72+u*.51,u]);
  };
}

/* 香：兩朵花從花苞展開，花粉跟著香氣，向上繞出小圈。 */
function 花香(場) {
  const {T,批,點,帶,暈}=場;
  const 瓣=批(new T.SphereGeometry(1,12,9),32,[0xff6392,0xffbccb,0xf74581,0xff9bc6]);
  const 心=批(new T.SphereGeometry(1,18,12),2,[0xffae05]);
  const 蕊=批(new T.SphereGeometry(1,7,6),24,[0xffef62,0xffd423]);
  const 莖=批(new T.CylinderGeometry(.059,.094,1,8),2,[0x19852c]);
  const 葉=批(new T.SphereGeometry(1,9,6),6,[0x64c11c,0x39b351]);
  const 香=帶(5,50,柔(0xff7596,0xffd7cc)), 粉=點(78,桃光,.154), 暈光=暈(2,[0xff7b98]);
  return (t,入,退,d)=>{
    const k=入*退, 花=滑(t,.12,.72);
    for(let i=0;i<2;i++){
      const x=左右(i)*1.91, h=(i?1.34:1.85)*k, z=.73+.23*i;
      const q=k*(i?.77:1), a=開展((t-.22*i)/.62);
      莖(i,x,h/2,z,k,h,k);
      心(i,x,h,z+.17,.35*q,.35*q,.25*q);
      暈光(i,x,h,z-.14,3.39*q);
      for(let j=0;j<16;j++){
        const w=j*τ/16+.24*sin(t*4), r=(.36+.23*a)*q;
        瓣(i*16+j,x+r*cos(w),h+r*sin(w),z+.14*(j%2),q*(.24+.28*a),q*.246,q*.184,0,0,w);
      }
      for(let j=0;j<12;j++){
        const a=j*τ/12;
        蕊(i*12+j,x+.259*q*cos(a),h+.259*q*sin(a),z+.32,.059*q);
      }
      for(let j=0;j<3;j++) 葉(i*3+j,x+.31*左右(j),(.25+j*.21)*k,z-.18,.53*q,.183*q,.12*q,0,0,.52*左右(j));
    }
    香(.74*k*花,(i,u,v)=>{
      const a=u*10-t*3.4+i,p=u*花;
      return [左右(i)*1.91*(1-p)+.63*sin(a)+(v-.5)*.24,(i%2?1.34:1.85)+1.69*p,.84+.27*cos(a)];
    });
    粉(k,(i,u,v)=>[左右(i)*1.89*(1-v)+.76*sin(6*u+t),1.21+2.44*餘(v+t*.46),.94*cos(i)]);
  };
}

/* 熱：灼熱的爐炭從地面亮起，空氣被熱浪向上推。 */
function 熱氣(場) {
  const {T,批,點,暈,帶}=場;
  const 炭=批(new T.DodecahedronGeometry(),34,[0x8b210d,0x50180e,0xff5304,0xbb3105]);
  const 芯=批(new T.DodecahedronGeometry(),34,[0xff8707,0xffbc17],true);
  const 熱=帶(17,28,[[0xdd0901,0],[0xff4400,.17],[0xff8f0f,.61],[0xff2100,.16],[0xff0a00,0]]);
  const 蒸=帶(7,37,柔(0xff650d,0xffcf92)), 光=暈(8,[0xff3d04]), 火=點(92,[0xff4404,0xffcf18,0xff8421],.123);
  return (t,入,退,d)=>{
    const k=入*退, 暖=開展(t/.88);
    for(let i=0;i<34;i++){
      const a=i*2.4,r=1.23+.94*亂(i),q=(.18+.22*亂(i+47))*k, x=r*cos(a),z=r*sin(a);
      炭(i,x,.119,z,q,q*.61,q,i,i); 芯(i,x,.11,z,q*1.03,q*.41,q*1.12,i,i);
    }
    for(let i=0;i<8;i++) 光(i,1.74*cos(i*π/4),.33,1.74*sin(i*π/4),1.97*k,1.25*k);
    熱(k,(i,u,v)=>{
      const a=i*τ/17+t*.47, p=u*(1.23+.68*sin(9*t+i)), r=1.66+.19*sin(7*u+5*t+i);
      return [r*cos(a)+.65*(v-.5)*(1-u),.16+暖*p,r*sin(a)];
    });
    蒸(.63*k,(i,u,v)=>{
      const a=u*10-5.2*t+i;
      return [左右(i)*(1.12+.33*(i>>1))+.17*sin(a)+.21*(v-.5)*(1-u),.14+(2.37+亂(i))*暖*u,.41*cos(a)+.7];
    });
    火(k,(i,u,v)=>[1.97*cos(i)+.18*sin(9*t+i),餘(u+t*.73)*3.15,1.86*sin(i),v+.28]);
  };
}

/* 雲：大小白雲從腳邊湧起，在上方架一座彩虹，雲朵分散時落下星塵。 */
async function 雲橋(場) {
  const {T,模,批,點,暈,帶}=場;
  const 雲=await 模('具_雲',6,.9);
  const 虹=帶(1,70,[[0x865dff,.31],[0x436dff,.79],[0x42e8ff,.87],[0x46eb85,.87],[0xffea3f,.89],[0xff9d24,.9],[0xff526c,.72],[0xff99cc,.18]],false);
  const 絲=帶(4,52,柔(0x588dff,0xfff3ff)), 銀=暈(6,[0x80caff,0xffc7ef]);
  const 珠=批(new T.SphereGeometry(1,9,7),31,[0xe2fcff,0xb8d4f2,0xffdaee],false,.71);
  const 露=點(84,[0x73dcff,0xffbac9,0xffda64],.156);
  return (t,入,退,d)=>{
    const k=入*退, 升=滑(t,.13,.89), 散=滑(t,1.05,2.04);
    const 拱=(u,v)=>{
      const a=π*段(t,.11,.88)*u,r=1.94+.58*v;
      return [-r*cos(a),1.29+r*sin(a),-1.06];
    };
    虹(.98*k,(i,u,v)=>拱(u,v));
    for(let i=0;i<6;i++){
      const j=i>>1,s=左右(i), q=(j===0?2.46:j===1?1.84:1.28)*k;
      const x=s*(1.99-.67*j+.34*升+散*.84+.21*cos(3*t+i));
      const y=.51+(1.18-j*.47)*升+.1*cos(5*t+i)+散*.37;
      const z=.2+.63*j;
      雲(i,x,y,z,q,.09,.24*sin(t*3+i),.07*cos(t*5));
      銀(i,x,y+.07,z-.12,q*1.36,q*.8);
    }
    絲(.73*k,(i,u,v)=>i<2?拱(u,i*1.04+v*.07):[左右(i)*(3.16-2.71*u)+.15*sin(9*u+4*t),.61+升*.44+.18*cos(u*8+t*4)+.27*v,1.29+u*.41]);
    for(let i=0;i<31;i++){
      const p=餘(亂(i)+.52*t), a=i*2.4, q=.173*k*sin(π*p);
      珠(i,左右(i)*(1.29+1.33*亂(i+5)),.44+1.73*p,.81+.91*cos(a),q,q*.86,q);
    }
    露(k,(i,u,v)=>[左右(i)*(.65+2.24*u),3.51*餘(v-.61*t),sin(i),.39+u]);
  };
}

/* 電：左右兩座繞線圈同時通電，電流沿橫軸跳到另一端。 */
function 通電(場) {
  const {T,心,批,點,暈,帶}=場;
  const 柱=批(new T.CylinderGeometry(.19,.26,1,18),2,[0x34335e]);
  const 座=批(new T.CylinderGeometry(.48,.62,.35,12),2,[0x654194]);
  const 環=批(new T.TorusGeometry(.34,.056,7,24),16,[0xff9a22,0xffc23a]);
  const 頭=批(new T.SphereGeometry(1,22,14),2,[0x31bffa,0xffae22]);
  const 紋=批(new T.TorusGeometry(1,.016,5,48),6,[0x5fd6ff,0xffdd60],true);
  const 電=帶(5,45,柔(0x0f92ff,0xacf4ff)), 芯=帶(5,45,[[0xffaf0d,.5],[0xffec69],[0xfffddb],[0xffb934,.41]]);
  const 暈光=暈(2,[0x29a1ff,0xff7c03]), 星=點(89,[0x55eaff,0xff9d14,0xffec47],.15);
  return (t,入,退,d)=>{
    const k=入*退, h=心*.84, 進=滑(t,.21,.83), 間=2.22+.28*sin(π*進);
    for(let i=0;i<2;i++){
      const x=左右(i)*間;
      柱(i,x,h/2,.57,k,h*k,k); 座(i,x,.22,.57,k);
      頭(i,x,h,.57,.52*k); 暈光(i,x,h,.85,2.27*k);
      for(let j=0;j<8;j++) 環(8*i+j,x,.32+(h-.46)*j/8,.57,k,k,k,π/2);
    }
    for(let i=0;i<6;i++){
      const a=t*4.5+i, q=(.68+.091*i)*k;
      紋(i,左右(i)*間,h,.57,q,q,q,a,i+.69*t);
    }
    const 路=(i,u,v,粗)=>{
      const p=i===0?u*進:i%2?u*.5*進:1-u*.5*進;
      const a=τ*(2.5*p+t*2)+i*1.69, r=sin(π*p)*(.27+.16*i);
      const 雜=亂(61*Math.floor(t*12)+Math.round(u*45)+57*i)-.5;
      return [(2*p-1)*間,h+r*(.74*cos(a)+.71*雜)+(v-.5)*粗*(i?.13:.34),.69+r*sin(a)];
    };
    電(k,(i,u,v)=>路(i,u,v,1)); 芯(.93*k,(i,u,v)=>路(i,u,v,.29));
    星(k,(i,u,v)=>[4.72*(餘(u+左右(i)*t*1.55)-.5),h+sin(i+t*6)*v,1.13*cos(i)+.66,.35+v]);
  };
}

/* 鳥：七隻鳥以領頭鳥為中心展開，交錯滑翔，抬頭飛遠。 */
async function 鳥群(場) {
  const {模,帶,點,暈}=場;
  const 鳥=await 模('效_鳥',7,1.54);
  const 尾=帶(7,24,柔(0x08b795,0xb3ffed)), 粉=點(74,玉光,.123), 芒=暈(7,[0x36e4cb]);
  return (t,入,退,d)=>{
    const k=入*退;
    function 飛(i,秒){
      const j=Math.ceil(i/2), s=i===0?0:左右(i), p=段(秒,.055*j,1.8), a=p*π;
      return [-2.03*cos(a)+s*j*.88,1.06+1.16*abs(cos(a))+.48*j+.18*sin(秒*11+i),1.39*cos(a)-j*.44+.32];
    }
    for(let i=0;i<7;i++){
      const p=飛(i,t), q=k*(i?1.22:2.39);
      鳥(i,...p,q,.24*cos(t*2),-.94+.39*sin(t*2),.34*sin(t*7+i));
      芒(i,...p,q*.88,q*.43);
    }
    尾(.75*k,(i,u,v)=>{
      const [x,y,z]=飛(i,max(0,t-.37*u));
      return [x,y+.192*(v-.5)*(1-u),z];
    });
    粉(k,(i,u,v)=>{
      const [x,y,z]=飛(i%7,max(0,t-u*.55));
      return [x,y+v-.48,z+.2*cos(i),1-u];
    });
  };
}

/* 羽：一根長羽毛在空中緩緩搖擺，羽尖留下弧線，小羽毛隨風飄落。 */
async function 羽落(場) {
  const {模,帶,點,暈}=場;
  const 羽=await 模('具_羽',10,1.18), 絲=帶(3,55,柔(0x009ea5,0xa3fffe));
  const 星=點(73,玉光,.121), 尖=暈(1,[0x74ffd8]);
  return (t,入,退,d)=>{
    const k=入*退;
    const 位置=p=>[-1.76+3.43*p+.43*sin(τ*p),2.51-1.42*p+.36*cos(τ*p),1.23+.26*sin(π*p)];
    const 路=p=>{const [x,y,z]=位置(p),a=-.33+.69*sin(τ*p); return [x+sin(a),y-cos(a),z+.11];};
    const p=滑(t,.09,1.78), a=-.33+.69*sin(τ*p);
    羽(0,...位置(p),2.37*k,.09,1.14+.19*sin(t*4),a);
    尖(0,...路(p),1.19*k);
    for(let i=1;i<10;i++){
      const q=餘(.54*t+亂(i)), b=i+t*3;
      羽(i,左右(i)*(1.02+.31*i/2)+.48*cos(b),3.84*(1-q),cos(i)*1.18,.94*k*sin(π*q),.27*sin(b),b*.26,.73*cos(b));
    }
    絲(.82*k,(i,u,v)=>{const [x,y,z]=路(u*p);return [x,y+.083*(i-1)+.085*v,z];});
    星(k,(i,u,v)=>[左右(i)*(1.11+v*1.51)+.51*sin(i+3*t),4*餘(u-t*.57),cos(i)]);
  };
}

/* 高：兩座塔節節上升，兩旁的標尺依高度依次點亮，箭頭停在塔頂。 */
async function 比高(場) {
  const {T,模,批,點,帶,暈}=場;
  const 塔=await 模('風向塔',2,1.65);
  const 標=批(new T.BoxGeometry(),26,[0xffe2a1,0xff922e],true);
  const 線=帶(2,14,柔(0xff9910,0xffeabb)), 箭=批(new T.ConeGeometry(1,1,8),2,[0xffb424],true);
  const 塵=點(68,金光,.119), 頂=暈(2,[0xffc55e]);
  return (t,入,退,d)=>{
    const k=入*退;
    for(let i=0;i<2;i++){
      const x=左右(i)*2.07, p=滑(t,i*.19,.89+i*.36), h=(i?3.32:4.32)*p*退;
      塔(i,x,h*塔.高/2,-.85,h,0,.49*左右(i));
      const z=.19, a=x*1.36;
      箭(i,a,h+.17,z,.17*k,.37*k,.17*k);
      頂(i,x,h-.12,-.76,1.42*k);
      for(let j=0;j<13;j++) {
        const q=段(h,.31*j,.31*j+.11)*退;
        標(13*i+j,a-.13*左右(i),.11+.31*j,z,(j%3?.19:.39)*q,.04*q,.035*q);
      }
    }
    線(k,(i,u,v)=>[左右(i)*2.82+.096*(v-.5),u*(i?3.32:4.32)*滑(t,i*.19,.89+i*.36)*退,.19]);
    塵(k,(i,u,v)=>[左右(i)*(1.49+1.16*v),4.43*餘(u+t*.74),sin(i)]);
  };
}

export const 字魔法二 = {
  光: 招('光','射','破曉金光','太陽升起，金光照亮黑暗',破曉),
  水: 招('水','波','雙浪合拍','兩道大浪捲起，拍出一片水花',雙浪),
  土: 招('土','升','大地長高','泥土隆起，長成一座座小山',造山),
  風: 招('風','環','捲葉旋風','旋風捲著樹葉一路轉上天',龍捲),
  雨: 招('水','落','大雨嘩啦啦','大雨從雲裡落下，地上冒出水圈',驟雨),
  雷: 招('雷','落','轟隆天雷','天雷劈下，雷聲一圈圈傳開',天雷),
  門: 招('金','盾','星石大門','星石排成拱門，大門擋在前面',門盾,['門'],.82),
  開: 招('光','環','雙門大開','兩扇門向外打開，放出一片金光',開門,[],.84),
  關: 招('金','盾','落閘上鎖','鐵門落下來，喀一聲鎖住了',落閘,[],.83),
  走: 招('力','波','大步向前走','兩隻靴子輪流走，留下亮腳印',大步,['具_靴'],.92,2.04),
  路: 招('土','波','鋪路小隊','石板一塊塊飛來，鋪成一條路',鋪路,[],.87),
  燈: 招('光','環','點燈晚會','五盞吊燈接著亮，灑下暖暖的光',燈會,['吊燈'],.81,2.06),
  亮: 招('光','射','七彩亮晶晶','水晶一亮，射出七彩的光',明鏡,[],.86),
  黑: 招('影','環','黑夜斗篷','墨滴把天空染黑，變成大斗篷',夜幕,[],.91,2.1),
  木: 招('木','升','巨木發芽','樹根伸開，小樹長成大樹',巨木,['效_樹'],.84,2.03),
  刀: 招('金','射','小刀切瓜','小刀切開西瓜，果汁噴出來了',切瓜,['具_刃'],.84),
  力: 招('力','射','用力出拳','大拳頭用力一揮，拳風吹過去',重拳,['具_拳'],.83,1.8),
  金: 招('金','落','黃金叮噹雨','金塊疊起來，金幣叮叮噹噹落下',金雨,['具_金'],.86,2.01),
  星: 招('光','落','流星列車','五角星拖著長尾巴，一顆顆飛下來',流星,[],.88,2.07),
  月: 招('光','射','彎月滑梯','彎彎的月亮滑過天空，留下一道光',月行,['具_月'],.86,2.06),
  球: 招('力','射','彈跳皮球','皮球落地彈起來，碰到敵人又彈回',彈球,['具_球'],.91,2.08),
  米: 招('木','落','白米小山','白米一粒粒落下，堆成一座小山',白米,['具_米'],.9,2.16),
  茶: 招('水','環','熱茶一杯','茶壺倒出一杯熱茶，冒出白煙',泡茶,['具_茶'],.89,2.03),
  果: 招('木','落','蘋果落下來','樹上的蘋果熟了，一顆顆掉下來',果樹,['具_果'],.88,2.13),
  瓜: 招('木','射','西瓜滾滾','圓西瓜一路滾，瓜子跟著跳',滾瓜,['具_瓜'],.88,2.04),
  吃: 招('獸','射','一口吃飯糰','張開嘴吃飯糰，吃飽笑咪咪',開飯,[],.83,2.14),
  香: 招('風','環','花香飄飄','花朵打開，香味一圈圈飄出來',花香,[],.87,2.01),
  熱: 招('火','波','熱氣直冒','炭火燒得紅通通，熱氣一直冒',熱氣,[],.84),
  雲: 招('風','升','白雲彩虹橋','白雲往上飄，搭起彩虹橋',雲橋,['具_雲'],.89,2.17),
  電: 招('雷','射','雙塔通電','兩座塔通了電，電光來回跳',通電,[],.83,1.9),
  鳥: 招('獸','召','排隊飛翔','小鳥排好隊，跟著大鳥飛過去',鳥群,['效_鳥'],.9,2.05),
  羽: 招('風','落','羽毛輕飄飄','羽毛左右搖，輕輕飄下來',羽落,['具_羽'],.91,2.17),
  高: 招('土','升','高塔比一比','兩座塔往上長，比比看哪座高',比高,['風向塔'],.89,2.08),
};
