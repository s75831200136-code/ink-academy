/* 詞語演出的共用舞台。幾何以局部座標繪製，z 正向朝向玩家。
   單字引擎負責釋放 fx 上的幾何、貼圖與材質，實例緩衝由這裡在結束時釋放。 */
import { 主題, 字主題 } from './主題魔法.js?v=20270102144253';
import { 主題三, 字主題三, 覆 } from './主題魔法三.js?v=20270102144253';
import { 食用, 食詞, 詞用途 } from './自由.js?v=20270102144253';

const {sin,cos,PI:π,min,max,abs,sqrt}=Math;
const τ=2*π, 夾=x=>max(0,min(x,1));
const 滑=(a,b,t)=>{const p=夾((t-a)/(b-a));return p*p*(3-2*p);};
const 書={...字主題,...字主題三,...覆};
const 色表={火:0xff6834,冰:0x87eaff,水:0x2daaff,光:0xffc648,土:0xeb8b44,木:0x54f392,雷:0x957aff,
  風:0x42f6d5,心:0xff5691,金:0xffc52d,暗:0x9b83ff,音:0xff54df};
const 金=色表.金,白=0xfff5de,藍=0x3895ff,桃=色表.心;

/* 字從畫面兩邊蓋印，向中心收攏。四邊的墨浪和第二圈衝擊光共用一張平面。
   舊主題最多已有兩張畫布，所以字跡用一張暫存畫布轉成透明度資料，不保留 CanvasTexture。 */
function 合字(台,詞,色){
  const {THREE:T}=台;
  const 紙=typeof document!=='undefined'?document.createElement('canvas'):null;
  const a=new Uint8Array(512*256);
  if(紙){
    紙.width=512;紙.height=256;
    const g=紙.getContext('2d');
    g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='center';g.font='bold 201px "DFKai-SB","BiauKai","Microsoft JhengHei",serif';
    for(let i=0;i<2;i++)g.fillText(詞[i],128+256*i,138,238);
    const p=g.getImageData(0,0,512,256).data;
    for(let i=0;i<a.length;i++)a[i]=p[i*4+3];
  }
  const 印=new T.DataTexture(a,512,256,T.RedFormat);
  印.minFilter=印.magFilter=T.LinearFilter;印.needsUpdate=true;
  const u={t:{value:0},ratio:{value:1},ink:{value:印},tint:{value:new T.Color(色)}};
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform float t,ratio;uniform vec3 tint;uniform sampler2D ink;
    void main(){
      float d=length(v),a=atan(v.y,v.x+.000001), h=smoothstep(.07,.80,t);
      float wave=sin(a*18.+d*5.+t*5.)*.5+sin(a*61.-d*3.+t*6.)*.25;
      float ray=pow(clamp(.42+.58*wave,0.,1.),4.);
      float edge=smoothstep(.47,1.28,d+wave*.08);
      float w=(1.-h)*edge+smoothstep(.87,1.04,t)*(1.-smoothstep(1.04,1.89,t))*edge*.83;
      vec2 p=v*vec2(max(1.,ratio),max(1.,1./ratio));
      float r=length(p), front=abs(r-.09-max(t-.96,0.)*3.4);
      float glow=exp(-front*31.)*smoothstep(.96,1.09,t)*(1.-smoothstep(1.15,1.59,t));
      vec3 col=mix(vec3(.014,.009,.056),tint,.12+ray+.08*sin(19.*d+wave-t*8.));
      float alpha=w*(.73+ray*.35);
      float light=glow*.51;
      if(t<.76){
        float s=step(0.,p.x),side=s*2.-1.;
        float x=mix(1.63,.57,smoothstep(0.,.28,t))-.53*smoothstep(.38,.73,t);
        vec2 q=(p-vec2(side*x,.05+.08*sin(6.*t)))/(.99-.64*smoothstep(.39,.74,t));
        q.y=-q.y; q+=.5;
        if(min(q.x,q.y)>0. && max(q.x,q.y)<1.){
          vec2 uv=vec2((q.x+s)*.5,q.y);
          float k=texture2D(ink,uv).r;
          float shadow=texture2D(ink,uv+vec2(-.004,-.019)).r;
          float f=smoothstep(.02,.22,t)*(1.-smoothstep(.40,.69,t));
          col=mix(col,mix(vec3(.05,.018,.082),mix(tint,vec3(1.,.96,.8),.78-q.y*.34),k),f*max(k,shadow));
          alpha=max(alpha,f*max(k,shadow));
        }
      }
      gl_FragColor=vec4(mix(col,tint+.4,light),max(alpha,light));
    }`});
  const o=new T.Mesh(new T.PlaneGeometry(2,2),m);
  o.frustumCulled=false;o.renderOrder=30;台.fx.add(o);
  return t=>{台.字.visible=false;o.visible=t<1.89;u.t.value=t;u.ratio.value=台.cam.aspect;};
}

/* 光照採用固定的側光與冷邊光。縮放後以逆轉置方向取法線，使細長的花瓣和毛髮仍能辨形。 */
function 舞台(台,自己,主色,粒數){
  const {THREE:T,cam,心,前,底}=台;
  const root=new T.Group(), 一組=new Map(), 色=new Map(), 堆=[new T.Matrix4()];
  const 暫=new T.Object3D(),合=new T.Matrix4(),軸=new T.Vector3(0,1,0),向=new T.Vector3();
  let 層=0;
  台.fx.add(root);
  const 距=cam.position.distanceTo(心),尺=距*Math.tan(cam.fov*π/360)*min(1,cam.aspect)*.321;
  const 高=(心.y-底.y)/尺;
  if(!自己){
    root.position.copy(心).addScaledVector(前,-.115*距);root.position.y-=尺*(cam.aspect<1?.33:.09);
    root.rotation.y=Math.atan2(-前.x,-前.z);root.scale.setScalar(尺);
  }
  const 顏=c=>{if(!色.has(c))色.set(c,new T.Color(c));return 色.get(c);};
  const 形={
    球:()=>new T.SphereGeometry(1,16,10),
    盒:()=>new T.BoxGeometry(1,1,1,2,2,2),
    筒:()=>new T.CylinderGeometry(1,1,1,24),
    錐:()=>new T.ConeGeometry(1,1,20),
    碗:()=>new T.CylinderGeometry(1,.61,1,28),
    環:()=>new T.TorusGeometry(1,.066,6,36),
    晶:()=>new T.OctahedronGeometry(1),
    石:()=>{
      const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),y=p.getY(j),z=p.getZ(j),r=1+.13*sin(7*x+4*y)*cos(11*z)+.08*cos(y*13+x*9);
        p.setXYZ(j,x*r,y*r,z*r);
      }
      g.computeVertexNormals();return g;
    }
  };
  function 批(key,建){
    if(一組.has(key))return 一組.get(key);
    const g=建(),m=new T.ShaderMaterial({vertexShader:`
      varying vec3 rgb;
      void main(){
        mat3 m=mat3(instanceMatrix);
        vec3 n=normalize(normalMatrix*m*(normal/max(vec3(.0000001),vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))));
        float a=max(0.,dot(n,vec3(-.42,.70,.57)));
        float rim=1.-abs(n.z);
        float spec=pow(clamp(dot(n,vec3(-.37,.46,.80)),0.,1.),24.);
        rgb=instanceColor*(.54+.78*a+.24*rim+.17*position.y)+vec3(.20,.16,.11)*spec+vec3(.08,.13,.19)*rim*rim;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,fragmentShader:`varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}`});
    const o=new T.InstancedMesh(g,m,208);
    o.frustumCulled=false;o.count=0;o.renderOrder=2;o.setColorAt(0,顏(白));
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.instanceColor.setUsage(T.DynamicDrawUsage);
    一組.set(key,o);root.add(o);return o;
  }
  function 放(名,c,x,y,z,a,b=a,d=a,rx=0,ry=0,rz=0,指向=false){
    if(min(a,b,d)<.0001)return;
    const o=一組.get(名)||批(名,形[名]);
    if(o.count>=208)throw Error(名+' 超出批次');
    暫.position.set(x,y,z);暫.scale.set(a,b,d);
    if(指向)暫.quaternion.setFromUnitVectors(軸,向.normalize());
    else 暫.rotation.set(rx,ry,rz,'YXZ');
    暫.updateMatrix();o.setMatrixAt(o.count,合.multiplyMatrices(堆[層],暫.matrix));
    o.setColorAt(o.count++,顏(c));
  }
  function 組(x,y,z,k,rx,ry,rz,畫){
    if(k<.0001)return;
    暫.position.set(x,y,z);暫.scale.setScalar(k);暫.rotation.set(rx,ry,rz,'YXZ');暫.updateMatrix();
    堆[層+1]??=new T.Matrix4();堆[層+1].multiplyMatrices(堆[層],暫.matrix);
    層++;畫();層--;
  }
  function 線(c,r,x,y,z,a,b,d,名='筒'){
    向.set(a-x,b-y,d-z);
    放(名,c,(x+a)/2,(y+b)/2,(z+d)/2,r,向.length(),r,0,0,0,true);
  }
  /* 以貝茲曲線或多邊形擠出，正面朝玩家。相同輪廓的部件共用一次繪製。 */
  function 片(key,點,...a){
    if(!一組.has(key))批(key,()=>{
      const s=new T.Shape();s.moveTo(...點[0]);
      for(const p of 點.slice(1))if(p.length===2)s.lineTo(...p);else if(p.length===4)s.quadraticCurveTo(...p);else s.bezierCurveTo(...p);
      s.closePath();
      return new T.ExtrudeGeometry(s,{depth:.12,steps:1,bevelThickness:.035,bevelSize:.028,bevelSegments:2,curveSegments:8}).translate(0,0,-.06);
    });
    放(key,...a);
  }
  const api={台,T,root,高,組,線,片};
  for(const 名 in 形)api[名]=(...a)=>放(名,...a);
  /* 每個星點先向內聚，再沿弧線飛散。自身招的光束從食物飛回玩家手邊。 */
  const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(粒數*3),3).setUsage(T.DynamicDrawUsage);
  const c=new T.BufferAttribute(new Float32Array(粒數*3),3);
  for(let j=0;j<粒數;j++){
    const b=顏(自己?[桃,藍,金,白][j%4]:[主色,白,金][j%3]);c.setXYZ(j,b.r,b.g,b.b);
  }
  g.setAttribute('position',p);g.setAttribute('color',c);
  const u={k:{value:0},n:{value:1}};
  const dust=new T.Points(g,new T.ShaderMaterial({transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,
    vertexShader:`varying vec3 rgb;uniform float n; void main(){rgb=color;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(n/max(.1,-v.z),1.,49.);}`,
    fragmentShader:`varying vec3 rgb;uniform float k;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float r=length(p);gl_FragColor=vec4(rgb*k,exp(-6.*r*r)+exp(-17.*min(p.x,p.y))*max(0.,1.-r));}`}));
  dust.frustumCulled=false;dust.renderOrder=7;root.add(dust);
  function 開(t){
    for(const o of 一組.values())o.count=0;
    if(自己){
      const s=Math.tan(cam.fov*π/360)*min(1,cam.aspect)*.65;
      root.scale.setScalar(s);root.quaternion.copy(cam.quaternion);
      root.position.set(0,-s*.08,-1.75).applyQuaternion(cam.quaternion).add(cam.position);
    }
    const 散=滑(1,2.51,t),聚=滑(.12,1.06,t);
    u.k.value=滑(.02,.41,t)*(1-滑(1.9,2.52,t))*(1.1+2.2*Math.exp(-38*(t-1.06)**2));
    u.n.value=root.scale.x*108;
    for(let j=0;j<粒數;j++){
      const a=j*2.4+t*(1.25+sin(j)*.32),b=(j*17%23)/23;
      let r=.52+b*1.38+3*(1-聚),z=sin(a*3)*.63;
      if(自己){
        const 飛=滑(.85+.42*b,1.82+.54*b,t);
        p.setXYZ(j,cos(a)*r*(1-飛)+飛*(j%3===1?.68:0),sin(a)*r*(1-飛)-.39*飛,z*(1-飛)+2.1*飛);
      }else{
        r+=散*(1.62+cos(j)*1.3);
        p.setXYZ(j,cos(a)*r,sin(a)*r+.38*散-散*散*.98,z+散*b*1.75);
      }
    }
    p.needsUpdate=true;
  }
  function 結(){for(const o of 一組.values()){o.visible=!!o.count;o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;}}
  return Object.assign(api,{開,結,收(){for(const o of 一組.values())o.dispose();}});
}

export function 心形({片},...a){
  片('心',[[0,-.9],[-.21,-.61,-1,-.23,-1,.39],[-1,1,-.28,1.1,0,.57],[.29,1.1,1,1,1,.39],[1,-.23,.21,-.61,0,-.9]],...a);
}
function 祝福(場,益,t){
  const {組,片,環,晶}=場,餐=益==='餐',收=1-滑(2.08,2.53,t),開=滑(1.04,1.63,t)*收;
  if(!開)return;
  const 盾=[[0,1.03],[.43,.79,.9,.77],[.88,-.52,.0,-1.02],[-.88,-.52,-.9,.77],[-.43,.79,0,1.03]];
  組(0,.03,0,開,0,.22*sin(5*t),0,()=>{
    if(益==='盾'||餐){
      片('盾',盾,金,0,0,0,1.47,1.47,1);
      片('盾',盾,餐?0x193f99:0x137680,0,0,.13,1.30,1.30,.64);
      片('盾',盾,餐?藍:0x58d8c5,0,0,.2,1.15,1.15,.46);
      for(let i=-1;i<=1;i++)晶(白,i*.64,.58-.23*abs(i),.32,.09,.19,.06,0,t*5);
    }
    if(益==='補'||餐)心形(場,桃,0,餐?-.18:0,.43,餐?.65:1.02,餐?.65:1.02,1.65);
    else 晶(金,0,0,.36,.47,.73,.18,0,t*1.9);
    if(餐)for(let j=0;j<2;j++){
      const f=滑(1.51+j*.13,2.27+j*.11,t);
      環(j?藍:0x64eafa,f*.83,-.51*f,1.58*f,1.82-1.76*f,.64-.59*f,.65,0,t*.37,(j-.5)*.76+t);
    }
  });
}
const 墨題=['墨字',{字:'墨',式:'轉',色:0x7356e7,向:1,序:1}];
function 借題(詞,益){
  const [甲,乙]=詞;
  if(益==='盾')return 書[乙]?.[0]==='守護'?書[乙]:書.盾;
  if(益==='餐')return (乙==='瓜'&&甲!=='西'?書.餐:書[乙])||書['喝渴'.includes(乙)?'汁':'餐'];
  return [書[乙],書[甲]].find(v=>v&&!v[1].益)||(益==='補'?書.心:墨題);
}

/* 只呼叫一次引擎命中，避免把詞語算成兩發。所需時間不含引擎的 0.3 秒亮字。 */
export function 演出(詞,屬,作){
  const 益=食用(詞[1])&&食詞(詞[0],詞[1])?'餐':詞用途(詞),借=作?null:借題(詞,益),色=色表[屬]||借?.[1].色||金;
  return async 台=>{
    const 印=合字(台,詞,色),場=舞台(台,益,色,作?57:22);
    let 擊=false;
    function 畫(t){
      印(t);場.開(t);
      const 入=滑(.12,.75,t),聚=滑(.18,1.04,t),散=滑(1.05,2.33,t),退=1-滑(益?1.07:1.64,益?1.65:2.46,t);
      const 峰=Math.exp(-40*(t-1.05)**2);
      if(!擊&&t>=1.039){擊=true;台.打(益?0:.73);}
      台.燈.intensity=(1-滑(1.11,2.33,t))*(3+14*峰);
      if(作)作(場,t,入*退,聚,散,峰);
      if(益){
        /* 舊餐點有自己的熱氣、光框和圖示，收完再畫三種效益，避免兩套同時繪製。 */
        if(作||益==='補')祝福(場,益,t);
        else if(益==='餐'&&t>=1.53)祝福(場,益,1.04+(t-1.53)*1.49);
      }
      else if(t>.95){
        for(let j=0;j<2;j++){
          const k=滑(.95+j*.22,2.44,t),r=.4+3.73*sqrt(k);
          場.環(j?金:色,0,-場.高*.88+sin(k*π)*.37,.04,r,r,.39*(1-k),π/2);
        }
      }
      場.結();
    }
    try{
      if(作)await 台.動(2.54,(_,p)=>畫(p*2.54),p=>p);
      else {
        const [類,參]=借;
        /* 只放大本次主題的根節點。守護與食物每幀跟著相機更新，因此在主題算完後放大。 */
        const 原=new Set(台.fx.children);
        const 子={...台,底:益==='補'?台.心.clone():台.底,級:3,量:3.3,打:()=>{},動:async(長,演)=>{
          const 根=台.fx.children.filter(o=>!原.has(o)&&o.isGroup),跟隨=!!參.益;
          if(!跟隨)for(const o of 根)o.scale.multiplyScalar(1.19);
          await 台.動(2.54,(_,p)=>{
            const t=p*2.54,中=(類 in 主題) ? .81 : .825;
            const v=t<=1.04?t/1.04*中/長:中/長+(1-中/長)*(t-1.04)/1.5;
            演(v,v);
            畫(t);
            for(const o of 根){
              if(跟隨)o.scale.multiplyScalar(1.14);
              /* 補心把主題的地面座標轉到眼前。大餐以三種效益取代單字收尾。 */
              if(益==='補'){
                o.position.copy(場.root.position);
                o.quaternion.copy(場.root.quaternion);
                o.scale.setScalar(場.root.scale.x*.75);
                if(類 in 主題)o.translateY(-1.05*o.scale.x);
              }
              if(益==='餐'||益==='補'){
                const 止=益==='餐'?1.53:1.67;
                o.visible=t<止;
                if(o.visible)o.scale.multiplyScalar(1-滑(1.08,止,t));
              }
            }
          },p=>p);
        }};
        await (主題三[類]||主題[類])(子,參);
      }
    }finally{場.收();}
  };
}
