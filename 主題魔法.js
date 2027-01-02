/* 主題表僅提供演出。由呼叫端優先保留既有「演」與「具」，不覆蓋招名、屬性或字形。
   每列指定用哪種物件、如何運動、數量、配色。相近字再交替左右、隊形及先後順序。 */
export const 主題 = {}, 字主題 = {};
const {sin,cos,min,max,abs,sqrt,PI:π}=Math, τ=π*2;
const 夾=a=>max(0,min(1,a)), 段=(a,b,x)=>夾((x-a)/(b-a)), 滑=(a,b,x)=>{const p=段(a,b,x);return p*p*(3-2*p);};
const 餘=x=>x-Math.floor(x), 亂=i=>餘(41313.88*sin(i*79.305+7.19)), 邊=i=>i%2?1:-1;
const 金=0xffb628, 白=0xfff6cd, 青=0x46ffd8, 藍=0x379aff, 桃=0xff609d, 紫=0xa877ff, 紅=0xff413d, 綠=0x7fe939;
const 光帶=(色,芯=白)=>[[色,0],[色,.4],[芯,.96],[色,.35],[色,0]];

function 登記(名,製作,列){
  主題[名]=async(台,參)=>{
    if(名==='食物'&&!參.益)參={...參,益:'心'};
    const 場=準備(台,參);
    try{
      const 演=await 製作(場,參), 長=1.96+.025*(參.序%4), 中=.81;
      let 擊=false;
      台.字.renderOrder=9;
      await 台.動(長,(_,p)=>{
        const t=p*長, 收=滑(.075,.39,t), 入=1-(1-夾(t/.34))**3, 退=1-滑(長-.52,長,t);
        台.字.visible=收<1;
        台.字.position.lerpVectors(台.起,場.我前||台.心,.78*收);
        台.字.scale.setScalar(1.2-收); 台.字.material.opacity=1-收;
        if(!擊&&t>=中){擊=true;台.打(場.我前?0:.365+.035*台.級);}
        台.燈.intensity=場.明*退*(擊?2+15*(1-段(中,中+.38,t)):5*入);
        場.開(); 演(t,入,退,t-中); 場.結(退);
      },p=>p);
    }finally{場.收();}
  };
  let 序=0;
  for(const [字串,物,式,數,色,附] of 列){
    for(const [i,字] of [...字串].entries()){
      if(字主題[字]) throw Error('主題重複 '+字);
      字主題[字]=[名,{字,物,式,數:數+(數>1?i%3:0),色:Array.isArray(色)?色[i%色.length]:色,
        序,向:邊(序),尺:1+.065*((序+1)%3-1),...附}];
      序++;
    }
  }
}

/* 座標以敵人腳下為原點，正 z 朝施法者。攝影機與怪物僅供讀取。 */
function 準備(台,參){
  const {THREE:T,cam,級,心,底,前}=台, 根=new T.Group(), 暫=new T.Object3D();
  根.position.copy(底); 根.rotation.y=Math.atan2(-前.x,-前.z);
  const 距=Math.hypot(cam.position.x-心.x,cam.position.z-心.z);
  const 倍=(.8+.096*級)*max(.61,min(1.43,距/6.52)), 明=.69+.14*級;
  根.scale.setScalar(倍); 台.fx.add(根);
  const 加=o=>{根.add(o);o.frustumCulled=false;return o;};
  const 高=max(1.05,(心.y-底.y)/倍), 隊=[], 材色=new Map(), 共=台.量>2.2;
  /* 食物使用相機座標。沿視線放在手杖前方，視角改變時維持投影大小。 */
  const 我前=參.益?new T.Vector3():null;
  function 跟隨(){
    const k=1.52*Math.tan((cam.fov||66)*π/360)*(.32+.035*級)*min(1,(cam.aspect||1.5)*1.16);
    根.scale.setScalar(k);
    根.position.set(0,-.44*k,-1.52);
    if(cam.quaternion){根.quaternion.copy(cam.quaternion);根.position.applyQuaternion(cam.quaternion);}
    根.position.add(cam.position);我前.copy(根.position);
  }
  if(我前)跟隨();
  const 取色=c=>{if(!材色.has(c))材色.set(c,new T.Color(c));return 材色.get(c);};
  /* 物件依形狀合批，法線用實際姿態與縮放換算。固定柔光和邊光不受場景燈數影響。 */
  function 批(g,n=64,亮=false,圖=null){
    const m=亮||圖 ? new T.MeshBasicMaterial({map:圖,transparent:true,depthWrite:!亮,alphaTest:圖 ? .12 : 0,
      fog:false,side:T.DoubleSide,blending:亮?T.AdditiveBlending:T.NormalBlending}) :
      new T.ShaderMaterial({vertexColors:!!g.attributes.color,uniforms:{k:{value:明}},vertexShader:`
        varying vec3 rgb;
        void main(){
          mat3 m=mat3(instanceMatrix);
          vec3 n=normalize(normalMatrix*m*(normal/max(vec3(.0000001),vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))));
          float a=max(0.,dot(n,vec3(-.42,.70,.57)));
          float rim=1.-abs(n.z);
          float spec=pow(clamp(dot(n,vec3(-.37,.46,.80)),0.,1.),18.);
          rgb=instanceColor*(.35+1.08*a+.24*rim)+vec3(.26,.19,.11)*spec+vec3(.07,.12,.17)*rim*rim;
          #ifdef USE_COLOR
            rgb*=color;
          #endif
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,fragmentShader:`
          varying vec3 rgb; uniform float k;
          void main(){gl_FragColor=vec4(rgb*k,1.);}
        `});
    m.forceSinglePass=true;
    const o=加(new T.InstancedMesh(g,m,n)); o.renderOrder=亮?5:1;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    o.count=0; o.setColorAt(0,取色(白)); o.instanceColor.setUsage(T.DynamicDrawUsage);
    隊.push(o);
    const 放=(色,x,y,z,a,b=a,c=a,rx=0,ry=0,rz=0)=>{
      if(min(a,b,c)<.0001)return;
      if(o.count>=n)throw Error(參.字+' 超出合批上限 '+n);
      暫.position.set(x,y,z); 暫.scale.set(a,b,c); 暫.rotation.set(rx,ry,rz,'YXZ'); 暫.updateMatrix();
      o.setMatrixAt(o.count,暫.matrix); o.setColorAt(o.count++,取色(色));
    };
    放.物=o;return 放;
  }
  /* 柔光不需額外圖檔。每招最多共用一張徑向紋理。 */
  function 柔光(n=26){
    const d=new Uint8Array(48*48*4);
    for(let j=0;j<48;j++)for(let i=0;i<48;i++)d.set([255,255,255,255*夾(1-Math.hypot(i-23.5,j-23.5)/23.5)**2],(j*48+i)*4);
    const 圖=new T.DataTexture(d,48,48);圖.minFilter=圖.magFilter=T.LinearFilter;圖.needsUpdate=true;
    return 批(new T.PlaneGeometry(),n,true,圖);
  }
  /* 多條彎曲的光跡、水面或樂譜共用幾何，沿長度取樣 u，橫切面取樣 v。 */
  function 帶(n,步,階,亮=true){
    const g=new T.BufferGeometry(),寬=階.length, N=n*(步+1)*寬;
    const 位=new T.BufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage);
    const 色=new T.BufferAttribute(new Float32Array(N*4),4), 面=[];
    for(let i=0;i<n;i++)for(let j=0;j<=步;j++)for(let l=0;l<寬;l++){
      const k=((步+1)*i+j)*寬+l, [c,a]=階[l],b=取色(c);
      色.setXYZW(k,b.r,b.g,b.b,a);
      if(j<步&&l<寬-1) 面.push(k,k+1,k+寬,k+1,k+寬+1,k+寬);
    }
    g.setAttribute('position',位);g.setAttribute('color',色);g.setIndex(面);
    const 材=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,
      blending:亮?T.AdditiveBlending:T.NormalBlending,fog:false});
    材.forceSinglePass=true;
    const o=加(new T.Mesh(g,材));o.renderOrder=亮?4:2;
    return (透,算)=>{
      o.visible=透>.001;if(!o.visible)return;
      材.opacity=夾(透*(亮?明:1));
      let k=0;
      for(let i=0;i<n;i++)for(let j=0;j<=步;j++)for(let l=0;l<寬;l++){
        const p=算(i,j/步,l/(寬-1)); 位.setXYZ(k++,p[0],p[1],p[2]);
      }
      位.needsUpdate=true;
    };
  }
  function 星塵(數,配,大=.135){
    const n=共?min(數,31):數, g=new T.BufferGeometry();
    const 位=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage);
    const 色=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',位);g.setAttribute('color',色);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,
      uniforms:{s:{value:630*(我前?.34:倍)*大}},vertexShader:`
        varying vec3 rgb; uniform float s;
        void main(){rgb=color;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(s/max(.4,-v.z),1.,56.);}
      `,fragmentShader:`
        varying vec3 rgb;
        void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p);
          gl_FragColor=vec4(rgb,exp(-8.*d*d)+exp(-22.*min(p.x,p.y))*max(0.,1.-d));}
      `});
    加(new T.Points(g,m)).renderOrder=6;
    return (透,算)=>{
      for(let i=0;i<n;i++){
        const [x,y,z,k=1]=算(i,亂(i+23),亂(i+55)),c=取色(配[i%配.length]), q=明*透*max(0,k);
        位.setXYZ(i,x,y,z);色.setXYZ(i,c.r*q,c.g*q,c.b*q);
      }
      位.needsUpdate=色.needsUpdate=true;
    };
  }
  return {T,台,加,批,帶,柔光,星塵,高,明,共,根,我前,
    開(){if(我前)跟隨();for(const o of 隊)o.count=0;},
    結(退){for(const o of 隊){
      o.visible=o.count>0;if(!o.visible)continue;
      o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;
      if(o.material.blending===T.AdditiveBlending)o.material.opacity=明*退;
    }},
    收(){for(const o of 隊)o.dispose();}
  };
}


/* 花草。花瓣的局部原點在花托，打開時外層先轉、內層再轉。細莖與葉片隨高度彎曲。 */
function 花草({T,批,帶,星塵,柔光,共,高},{物,式,數,色,向,尺,字,序}){
  const 花=物==='花'||物==='香'||物==='冠', 草=物==='草'||物==='穗', 藤=物==='藤';
  const 球=批(new T.SphereGeometry(1,12,9),148), 桿=批(new T.CylinderGeometry(.68,1,1,7),32);
  const 瓣形=new T.SphereGeometry(1,12,8),位=瓣形.attributes.position;
  for(let i=0;i<位.count;i++){
    const x=位.getX(i),y=位.getY(i)+1;
    位.setXYZ(i,x*(.53+.39*y),y,位.getZ(i)+x*x*.9+y*y*.47);
  }
  瓣形.computeVertexNormals();
  const 瓣=批(瓣形,112), 暈=柔光(), 星=星塵(65,[色,白,金,青]);
  const 香=帶(藤?數:3,46,藤?[[0x126634,1],[0x93e533,1],[0x1b9955,1]]:光帶(色),!藤);
  const n=花?min(7,數):草?min(24,數):min(15,數), 葉=0x32cd62;
  return (t,入,退,d)=>{
    const 開=入*退,進=滑(.1,1,t),田=式==='田'||式==='插';
    const 蔓=(i,u,v)=>{
      const a=向*u*τ*1.43+τ*i/數+t, r=(2.68-1.16*進)*(式==='鋪'?u*1.75:1)+.12*v;
      if(式==='刺')return [向*(2.8-2.8*u)*cos(i*1.9+t),高*u+.28*sin(12*u)+.2*v,2.75-2.9*u];
      return [r*cos(a),.09+(式==='鋪' ? .36:min(高*1.28,2.58))*u*開+.15*v+.2*sin(4*a)*u,r*sin(a)];
    };
    香(開*(藤?1:物==='香' ? .81:.47),(i,u,v)=>{
      if(藤)return 蔓(i,u*滑(0,.74,t),v);
      const a=向*u*6.4+2.09*i+t*2.7, r=2.34-.92*u+.21*sin(6*u);
      return [cos(a)*r,.13+u*(草?1:2.7)*開+.1*v,sin(a)*r];
    });
    if(花)for(let i=0;i<n;i++){
      const q=i/n,a=q*τ+向*(式==='圍'?t*2.26:.38), 發=滑(q*.39,.36+q*.36,t);
      let x=邊(i)*向*(1.74+.68*sin(i*2.7)),z=1.16-i*.46,y=(i<2?1.7:1.05)+.32*cos(i*3.7+t);
      if(式==='圍'||式==='牆'){x=2.21*cos(a);z=1.47*sin(a);y=.94+.55*sin(a*3+1);}
      if(式==='步'){x=邊(i)*(.67+q);y=.39;z=2.45-q*4.25;}
      if(式==='排') {x=(q-.5)*5.2;y=1+.3*cos(τ*q+t);z=.73+.6*sin(τ*q);}
      if(字==='薔'){x=邊(i)*向*(1.75+.51*cos(i));z=.91*sin(i);y=.64+.74*(i%3);}
      const 飛=式==='飛'||式==='落';
      if(飛){const k=滑(.14+q*.4,1.23+q*.38,t);x=向*(2.14-2.55*k+.6*sin(i*4));z=1.38-1.06*k;y=式==='落'?3.45-3*k:高+.48*sin(k*π)-.26+q;}
      y*=飛?1:發*退;
      const r=(n===1?1.12:n<4 ? .84-i*.085:.56)*尺*發*退, 層=n<=3?2:1, 片=物==='冠'?14:n<=3?10:8;
      if(!飛&&式!=='圍'){
        桿(0x399638,x,y/2,z,.066*r,y,.079*r);
        for(const s of [-1,1])瓣(葉,x,y*(.29+.12*s),z,.21*r,.44*r,.065*r,0,0,s*.98);
      }
      for(let l=0;l<層;l++)for(let j=0;j<片;j++){
        const b=τ*(j+.45*l)/片+向*t*(式==='圍'||飛?2:.24), k=滑(.03+q*.32+l*.17,.72+q*.32+l*.17,t*(字==='蓓' ? .56:字==='苞'?1.47:1));
        const m=r*(1-l*.31), c=字==='百'||字==='妍'?[色,白,桃,金][i%4]:色;
        瓣(l===1&&物!=='冠'&&j%2?0xffde9d:c,x,y,z+.051*l,(物==='冠' ? .114:.214)*m,.48*m,.096*m, (1-k)*1.21*cos(b),(1-k)*1.21*sin(b),b);
      }
      球(物==='冠'?0x89330c:金,x,y,z+.19*r,.287*r,.29*r,.19*r); 暈(色,x,y,z-.12*r,2.57*r);
      if(n<=3)for(let j=0;j<8;j++)球(白,x+.264*r*cos(j*π/4),y+.264*r*sin(j*π/4),z+.29*r,.044*r);
    }
    if(草||物==='芽')for(let i=0;i<n;i++){
      const u=i/n,b=向*τ*u, a=式==='圍'||字==='麥',x=a?2*cos(b):田?(i%4-1.5)*1.12:邊(i)*(.76+1.94*亂(i)),z=a?1.6*sin(b):田?1.98-.93*Math.floor(i/4):2.12-u*3.8;
      const k=滑(.26*u,.34+u*.42,t)*退, h=(草 ? .78+亂(i+8)*1.2:1.3+亂(i+4)*1.04)*k*尺*(田 ? .66:字==='闊' ? .55:1);
      if(字==='培'||字==='芽')球(0x98593b,x,.08,z,.43*k,.23*k,.44*k);
      if(字==='幼'||(字==='菰'&&i<9))球(青,x,餘(u-1.25*t)*2.41,z,.05*k,.14*k,.05*k);
      const 斜=(字==='麥'?1.43*進:0)+向*(.21*sin(i+t*4)+.26*sin(t*4-u*6)), dx=sin(斜)*h;
      if(物==='穗'){
        桿(0xc58b27,x-dx*.5,h*.5,z,.025*k,h,.025*k,0,0,斜);
        for(let j=0;j<5;j++)球(j%2?金:0xffde69,x-dx+邊(j)*.069*k-.055*j*斜,h+.104*k*j,z,.067*k,.139*k,.081*k,0,0,斜-邊(j)*.42);
      }else{
        const 葉數=草?4:6;
        桿(0x5f9a23,x,h*.43,z,.038*k,h*.86,.042*k);
        for(let j=0;j<葉數;j++){
          const m=k*(字==='羞'?1-.82*滑(.78,1.15,t):1);
          瓣(j%2?色:葉,x,h*(草 ? .08*j:.15+.12*j),z,.153*m,h*(草 ? .47:.205),.04*m,.1*j,j*1.4,斜+邊(j)*(.25+.17*j));
        }
      }
      if(i<9)暈(色,x,h,z-.18,.74*k);
      if(物==='穗'&&i<12)瓣(0xd79619,x-dx*.33,h*.31,z,.071*k,.42*h,.04*k,0,0,.72*邊(i));
    }
    const 飄=花?14:草?0:藤?23:物==='芽'?11:數;
    for(let i=0;i<飄;i++){
      const q=i/飄,u=餘(t*.77+q),a=向*(i*2.4+t*2.9),r=1.22+1.67*亂(i), b=開*(.16+亂(i+3)*.19);
      let x=r*cos(a),z=r*.75*sin(a),y=.17+u*3;
      if(藤){[x,y,z]=蔓(i%數,q*滑(0,.74,t),.43);if(i%3===0){球(桃,x,y,z,b*.38,b*.54,b*.38);暈(桃,x,y,z,.67*開);}}
      else if(式==='雨'||式==='落'){x=5.5*(亂(i)-.5)+.47*sin(a);y=3.83*(1-u);z=1.96-亂(i+4)*3.4;}
      else if(式==='射'){x=向*(1-u)*2.79*cos(i*2.4);z=2.81-u*3;y=高*u+sin(π*u)+.3;}
      else if(式==='捲'){y=1.42+.83*sin(a*.7+i)+q*.87;}
      if(字==='種'&&i<7){const m=b*滑(.27+i*.08,.77+i*.08,t);for(const s of [-1,1])瓣(葉,向*邊(i)*(1+i*.22),.12,2-i*.36,.58*m,1.26*m,.15*m,0,0,.62*s);}
      if(物==='籽'||物==='芽')球(金,x,y,z,.52*b,.77*b,.5*b,t,0,a);
      else 瓣(藤?葉:i%4?色:花?白:0xffbc4a,x,y,z,b*.54,b,b*.16,a*1.5,t+q,a);
    }
    星(開,(i,u,v)=>{const a=i*2.4+向*t,r=1.3+u*1.65;return [r*cos(a),餘(t*.72+v)*(草?1.92:3.41),r*sin(a),.5+sin(3*t+i)*.49];});
  };
}
登記('花草',花草,[
  ['綻苞蕾蓓','花','開',1,[桃,紅,0xcd70ff,0xf190b2]],['菊葵','冠','開',2,[金,0xffcb0d]],
  ['妳朵拈','花','飛',1,[紅,桃,紫]],['簇贈娘','花','飛',3,[0xff66bd,紅,桃]],['謝美','花','落',4,[桃,紫]],
  ['嬌束曼繡','花','圍',4,[桃,紅,紫,0xff6767]],['梅杜琪甸繁妍百','花','開',5,[紅,桃,紫,白,0xff9856]],
  ['圃遍','花','排',5,[桃,金]],['薔','花','牆',7,0xee3565],['蓮處','花','步',5,[0xffa3c1,紫]],
  ['蘭薰郁馨憂','香','開',2,[0xad6cff,紫,桃,白,金]],
  ['花芳庭','瓣','捲',38,[桃,紫,紅]],['妹婚杏桂桐紛','瓣','雨',43,[桃,紅,0xffd9d4,金,白,紫]],
  ['玫瓣薇','瓣','射',28,[紅,桃,紫]],['凋落','葉','雨',38,[金,0xf38634]],
  ['葉梢楓','葉','射',23,[綠,0x20ce8d,紅]],['秋杷芭','葉','捲',36,[0xff792b,綠,0x49cb4e]],
  ['種子籽','籽','射',28,[綠,金,0xff9352]],['禾茅芒穗','葉','射',25,[綠,0x9aa732,金,0xffb830]],
  ['苗新嫩幼育芽','芽','長',6,[綠,0x52ffb2,0xa4e837]],['殖播插','芽','田',11,[0xaaec29,綠,0x5db832]],['培羞','芽','開',4,[0x60d442,青]],['藥治艾毒','草','圍',12,[青,綠,0xbaff3e,0x1ec773]],
  ['草原坪勃盎菰','草','長',20,[綠,0xc0db36,0x47bf3e]],['闊','草','田',22,0x9ebf18],['稻','穗','長',16,金],
  ['綠爬纏葛','藤','繞',2,[綠,0x29c474,0xa8da1e]],['長','藤','刺',1,綠],['蔓','藤','鋪',4,綠]
]);


/* 山體有三道錯位山脊，按稜線、岩層與迎雪面逐點著色。 */
function 山形(T,丘){
  const 位=[],色=[],g=new T.BufferGeometry(),點=[],岩=new T.Color(丘?0x658339:0x6c564c);
  const N=36,M=14;
  for(let j=0;j<=M;j++)for(let i=0;i<N;i++){
    const a=i*τ/N,h=j/M,k=i+j*N,凸=.18*sin(5*a+h*2)+.12*cos(11*a-h*3)+.083*sin(16*a+h);
    const 脊=.21*max(0,cos(3*a+.74))**5*sin(h*π),砂=亂(k);
    const r=(1-h)**.79*(.89+凸+.17*砂)+脊;
    const y=h+sin(h*π)*(.093*sin(3*a+h*4)+.053*(砂-.5)+.038*sin(17*h+2*a));
    const 雪=滑(.58,.79,y+.12*cos(8*a+h*4)+.14*(砂-.5)+.077*sin(16*a));
    const c=岩.clone().lerp(new T.Color(丘?0xcbe465:0x858797),h).multiplyScalar(.56+.47*砂+.53*凸+.19*sin(47*y))
      .lerp(new T.Color(丘?0xbdda31:0xe7f3fc),雪);
    點.push([r*cos(a)+.23*h+.09*sin(h*6),y,r*sin(a)+.18*h*h,c.r,c.g,c.b]);
  }
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){
    const a=j*N+i,b=j*N+(i+1)%N;
    for(const p of [a,a+N,b,b,a+N,b+N]){位.push(...點[p].slice(0,3));色.push(...點[p].slice(3));}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(位,3));g.setAttribute('color',new T.Float32BufferAttribute(色,3));
  g.computeVertexNormals();return g;
}

/* 隕石稜面用同一套空間座標算凹凸和裂紋。每塊熔殼邊緣下陷，裂縫內側發亮。 */
function 岩形(T,火){
  const g=new T.IcosahedronGeometry(1,火?16:2),p=g.attributes.position,c=[];
  const 核=Array.from({length:26},(_,i)=>{
    const y=(i+.5)/13-1,r=sqrt(1-y*y);return [r*cos(i*2.4),y,r*sin(i*2.4)];
  });
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const 亂度=.072*sin(21*x+9*y)*sin(19*z-5*y)+.086*sin(6*x+2*y)*cos(7*y+z)+.042*sin(37*x-26*z);
    let 一=4,二=4;
    if(火)for(const [a,b,d] of 核){
      const v=(x+.05*sin(16*y)-a)**2+(y+.05*cos(12*z)-b)**2+(z+.04*sin(18*x)-d)**2;
      if(v<一){二=一;一=v;}else 二=min(二,v);
    }
    const 熔=火?1-滑(.014,.077,二-一):0,r=1+亂度-.124*熔;
    p.setXYZ(i,x*r,y*r,z*r);
    if(火)c.push(.092+2.95*熔+.27*亂度,.028+.52*熔**3,.032+.039*熔);
    else c.push(.78+亂度,.82+亂度,.85+亂度);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;
}

/* 磚縫、鐵鉚釘和門拱只畫一次。四面牆及角樓共用同一張石砌貼圖。 */
function 城堡({T,台,批,帶},塊,柱,{色,式,向,尺,數}){
  const 磚=批(new T.BoxGeometry(),16,false,台.畫布圖(512,256,g=>{
    g.fillStyle='#453c49';g.fillRect(0,0,512,256);
    for(let j=0;j<7;j++)for(let i=-1;i<9;i++){
      const x=(i+j%2*.5)*64,y=j*37;
      const 漸=g.createLinearGradient(x,y,x+9,y+35),亮=54+亂(i+j*21)*20;
      漸.addColorStop(0,'#f9e7c7');漸.addColorStop(.14,'hsl(28,18%,'+亮+'%)');漸.addColorStop(1,'hsl(17,12%,'+(亮-24)+'%)');
      g.fillStyle=漸;g.fillRect(x+2,y+2,60,33);
      for(let k=0;k<8;k++){g.fillStyle='rgba(44,28,43,.19)';g.fillRect(x+3+亂(i*j+k)*46,y+亂(j+i*k)*30,9,2);}
    }
  }));
  const 門=批(new T.PlaneGeometry(),1,false,台.畫布圖(256,256,g=>{
    g.beginPath();g.arc(128,124,119,π,τ);g.lineTo(247,256);g.lineTo(9,256);g.closePath();g.clip();
    g.fillStyle='#311b29';g.fillRect(0,0,256,256);
    for(let i=0;i<9;i++){
      const a=π+π*i/9;g.beginPath();g.arc(128,124,118,a,a+.326);g.arc(128,124,88,a+.326,a,true);
      g.fillStyle=i%2?'#edbb7d':'#d48d57';g.fill();
    }
    for(let x=0;x<2;x++)for(let i=0;i<4;i++){g.fillStyle=i%2?'#ac6c42':'#efb77c';g.fillRect(10+207*x,120+35*i,29,32);}
    g.beginPath();g.arc(128,124,77,π,τ);g.lineTo(205,256);g.lineTo(51,256);g.closePath();g.clip();
    for(let i=0;i<8;i++){g.fillStyle=i%2?'#883d2e':'#92462a';g.fillRect(52+19*i,35,16,221);}
    for(let j=0;j<3;j++){g.fillStyle='#392535';g.fillRect(50,91+j*59,156,14);
      for(let i=0;i<6;i++){g.fillStyle='#fcc952';g.fillRect(60+26*i,94+j*59,7,7);}}
    g.fillStyle='#271c29';g.fillRect(124,40,8,216);g.lineWidth=6;g.strokeStyle='#ffbc43';
    for(let i=0;i<2;i++){g.beginPath();g.arc(105+i*46,143,13,0,τ);g.stroke();}
  }));
  const 旗=帶(4,19,[[金,1],[0x90102b,1],[0xe52a33,1],[0xff8249,1],[金,1]],false);
  const 灰=new T.Color(色).lerp(new T.Color(0xffefda),.68);
  return (t,入,退)=>{
    const 合=滑(.34,.81,t),r=2.48-1.02*合,升=入*退,圍=式==='圍',樓高=尺*(1.76+.22*數/8);
    const 桿位=[];
    for(let i=0;i<4;i++){
      const a=i*π/2,dx=sin(a),dz=cos(a),高=滑(i*.053,.52+.06*i,t)*退;
      const h=高*(i===0?.94:i===2?1.68:1.33)*尺,x=dx*r,z=dz*r;
      if(圍||i%2){
        磚(灰,x,h/2,z,2.94,h,.39,0,a);
        塊(0xe5b475,x,h,z,3.02,.085*高,.46,0,a);
        for(let j=-3;j<=3;j++)塊(0xa67f63,x+.43*j*dz,h+.15*高,z-.43*j*dx,.25,.26*高,.4,0,a);
        if(!i)門(0xffffff,0,.49*h,z+.209,1.03*高,h);
      }
      const u=邊(i)*r,v=i<2?r:-r,H=樓高*(i<2?.89:1.24)*高;
      磚(灰,u,H/2,v,.72,H,.72);
      for(const f of [.08,.94])塊(0xbc8351,u,H*f,v,.79,.14*高,.79);
      for(let j=0;j<4;j++)塊(0xc4976d,u+邊(j)*.265,H+.08*高,v+邊(j>>1)*.265,.225,.27*高,.225);
      塊(0x251b36,u,.65*H,v+.37,.126,.41*高,.042);
      柱(金,u,H+.51*高,v,.036,1.11*高,.036);
      桿位.push([u,H+1.03*高,v,高]);
    }
    旗(升,(i,u,v)=>{const [x,y,z,h]=桿位[i];return [x+邊(i)*.83*u*h,y+h*(.087*u*sin(9*u-9*t)+.34*(v-1)*(1-.74*u)),z+h*.17*sin(6*u-9*t)*u];});
  };
}
function 山岩(場,參){
  const {T,批,帶,星塵,柔光,高}=場,{物,式,數,色,向,尺,字}=參;
  const 山=物==='峰',牆=物==='城',落=物==='岩',洞=物==='陷',沙=物==='砂',火=字==='隕';
  const 石=批(new T.DodecahedronGeometry(1),96),塊=批(new T.BoxGeometry(),106),光=柔光(38);
  const 柱=批(new T.CylinderGeometry(.9,1,1,7),48),塵=星塵(56,[火?紅:金,白,火?金:色]);
  const 裂=帶(11,22,光帶(洞?紫:0xff6b15,洞?0xbd89ff:金));
  const 峰=山&&批(山形(T,式==='丘'),21),岩=落&&批(岩形(T,火),24);
  const 砌=牆&&式!=='柱'&&城堡(場,塊,柱,參);
  const 尾=火&&帶(9,40,[[紅,0],[紅,.58],[0xff811e,.84],[白,.92],[金,.65],[紅,0]]);
  const 環=火&&帶(2,44,光帶(紅,金));
  return (t,入,退,d)=>{
    const 開=入*退,進=滑(.21,.81,t),震=sin(34*t)*.12*(1-進),湧=滑(.12,.81,t)*(1-滑(.97,1.68,t));
    裂(開*(洞?1:.79),(i,u,v)=>{
      const a=i*τ/11+.12*sin(3*u+i)+.079*亂(i+Math.floor(22*u)),r=(3.21*u*進+(洞?1:.12));
      return [r*cos(a)+(v-.5)*.19,.07+.04*v,r*sin(a)+(v-.5)*.13];
    });
    if(山||牆)for(let i=0;i<28;i++){
      const a=i*2.4,p=餘(t*1.2+亂(i)),r=1.35+1.45*p,k=湧*sin(π*p);
      光(0xcf9469,r*cos(a),.11+.49*p,r*sin(a),1.98*k,1.22*k);
    }
    if(山)for(let i=0;i<數;i++){
      const j=i/數,s=邊(i)*向,主=i===2||數===1,a=τ*i/數;
      const x=數===1?0:i===2?-1.37:i<2?s*(2.44-.64*進):s*2.13,z=數===1?.6:i===2?-1.5:i<2?.47:-1.09;
      const k=滑(.04+.29*j,.63+.24*j,t)*退,w=(主?1.92:1.38)*尺;
      const h=k*(主?4.57:2.45+.39*sin(3.8*i+1))*(式==='巒'?.8+.2*sin(5*t+i):式==='丘'?.56:式==='連'?.64+.83*j:1);
      const y=字==='泰'?3.85*(1-進):-.04;
      峰(0xffffff,x+震,y,z,w,h,w*.8,0,s*i*1.34);
      峰(0xdbdbe7,x+.51*s+震,y,z+.38,w*.77,h*.76,w*.58,0,a+.82);
      峰(0xd9c9bd,x-.44*s+震,y,z+.64,w*.69,h*.49,w*.51,0,a+2);
    }
    else if(砌)砌(t,入,退);
    else if(牆){
      for(let i=0;i<數;i++){
        const q=(i>>1)/Math.ceil(數/2),x=邊(i)*(2.57-.87*進+.15*cos(i)),z=2.23-4.16*q-.73*進;
        const k=滑(.24*q,.61+q*.21,t)*退,h=(1.88+.36*cos(i*2.6)+.25*(i%2))*k*尺;
        柱(色,x,h*.5,z,.49,h,.49);for(const v of [.086,.91])柱(金,x,h*v,z,.54,.18*k,.54);
      }
    }
    else if(落){
      for(let i=0;i<數;i++){
        const q=i/數,k=滑(.02+q*.32,.81+q*.31,t),r=尺*開*(數===1?.93:數<=3?.66:.32)*(火?1-滑(.02,.49,d):1);
        const 滾=式==='滾',x=火?-2.5*(1-k):向*(滾?2.82-5.53*滑(0,1.62,t):式==='疊'?1.06:邊(i)*(1.53+.59*cos(i*3))*(1-k*.86));
        const y=火?高+2.74*(1-k)-.83*滑(.01,.28,d):滾?r:式==='射'?高+.76*sin(k*π+i):3.67*(1-k)+r+(式==='疊'?2*i*r:0)+.28*abs(sin(k*π*2));
        const z=式==='射'?3.3-3.68*k:火?.78:.96-.51*q,大=字==='塊'||字==='磚';
        (大?塊:岩)(火?0xffffff:色,x,y,z,r*(大?1.45:1),r*(大?1.23:1),r*(大?1.42:1),t*2,q*τ,向*t*2.5);
        光(火?紅:金,x,y,z-.43,3.55*r);
        if(火){
          尾(開*(1-滑(0,.3,d)),(j,u,v)=>{
            const a=j*2.4+u*2.2,w=(1-u)*(.83+.14*cos(t*27+u*20+j)),f=u*(2.54+亂(j)*1.38);
            const b=(cos(a)+v-.5)*w;
            return [x-f+b,y+f*.91+.8*b,z+w*sin(a)-.14];
          });
          環(滑(-.053,.09,d)*(1-滑(.37,.91,d)),(j,u,v)=>{
            const a=u*τ,r=(2.37+.9*j)*滑(-.04,.63,d)+v*.38;
            return [r*cos(a),.13+.29*j+.19*sin(4*a)*sin(π*u),r*sin(a)];
          });
        }
      }
    }else if(洞||沙){
      柱(沙?色:0x221735,0,.028,0,1.74*開,.08,1.74*開);
      for(let i=0;i<39;i++){
        const q=餘(i*.384+t*.47),a=i*2.4+向*t*3,r=(沙 ? .53:1.35)+q*1.35,b=開*(.065+.2*亂(i));
        const y=沙?(式==='埋'?1-q:q)*2.65:式==='沼' ? .65*sin(q*π):.34*q;
        石(i%2?色:0xbb7044,r*cos(a),y,r*sin(a),b,b,b,t,a);
      }
    }else for(let i=0;i<14;i++){
      const q=(i>>1)/7,x=邊(i)*(式==='階' ? .62:1.42),z=2.65-q*5.45-(字==='平'?1.54*進:0),k=滑(q*.56,.39+q*.5,t)*退;
      const h=(式==='階' ? .22+q*2.09:式==='柱'?1.42+亂(i)*1.34:式==='隆' ? .61+.8*sin(q*π):式==='平' ? .37:式==='皺' ? .42+.32*cos(i*π/2):.47+.29*sin(10*t-9*q))*k;
      塊(色,x+震,h/2,z,式==='階'?1.22:1.43,h,.74,字==='褐'?π*進:0);
      塊(金,x,h*.9,z,式==='階'?1.23:1.44,k*.045,.75);
    }
    for(let i=0;i<27;i++){
      const a=i*2.4,r=.65+亂(i)*2.14,k=餘(亂(i+68)+t*.88);
      石(i%3?色:金,r*cos(a),.08+sin(π*k)*(i%4 ? .73:1.57),r*sin(a),開*(.06+.11*亂(i+4))*sin(π*k),.13*開,.1*開,t*5,i,t*6);
    }
    塵(開,(i,u,v)=>{
      const a=i*2.4,r=1+u*2.5;
      if(火){const p=夾((d+.04)*(.87+u*.71));return [r*cos(a)*p,高*(1-p)+3.5*v*sin(π*p),r*sin(a)*p+.56,1.67*sin(π*p)];}
      return [r*cos(a),餘(v+t*.58)*2.7,r*sin(a),.72];
    });
  };
}
登記('山岩',山岩,[
  ['山','峰','拔',3,0x367b80],['侖嶺峰仞聳','峰','雪',4,[0x486bb1,0x426192,0x2e656d]],
  ['亙崇崔巔脈岡','峰','連',5,[0x5c7486,0x36695b,0x764c50]],['巒陵','峰','巒',5,[0x38935b,0x87aa39]],
  ['肩儼據艮穩','峰','丘',3,[0x487b45,0x7a6734]],['泰','峰','壓',1,0x7f573d],
  ['四','城','圍',4,0x8987af],['國郭城堆壘固堡','城','圍',8,[0x655984,0x684744,0x95624b,0xedb95e]],
  ['厚壁砌阻窄逼','城','牆',6,[0x9c5429,0x4f6483,0xbf663f]],['凸古墩礎障','城','柱',6,[0x946346,0xa2a3af,0x706070]],
  ['岩','岩','墜',1,0x8e5643],['隕','岩','墜',1,0x632633],['塊','岩','墜',1,0x757995],
  ['懸岌塌','岩','墜',3,[0x695e89,0xb1684a]],['磊','岩','疊',3,0xaa6951],['磚礫','岩','射',12,[0xba4137,0x8c7462]],
  ['渾赭','岩','滾',1,[0x6b694d,0xb94622]],['地州震動撼趴','地','震',7,[0x704238,0x995332,0x5f6182]],['隆起','地','隆',6,[0x915629,0x455a77]],['褐皺','地','皺',5,[0x71391e,0x88462b]],['平','地','平',7,0xb7824d],
  ['第階','地','階',7,[0x8591a5,0x74624f]],['峭崖陡嶇兀','地','柱',6,[0x854536,0x677084]],
  ['坑凹陷困窟穴','陷','坑',1,[0xa96d46,0x936154,0xd69d56]],['沼濘爛澤稠','陷','沼',4,[0x724633,0x987034]],
  ['揚砂荒漠','砂','捲',12,[0xe49843,金,0xb9864e]],['埋掩填','砂','埋',15,[0xcc8643,0xf4b55b]]
]);


/* 海浪與瀑布在整張連續曲面上生成沿水流前進的細紋，泡沫、水珠跟隨同一條浪尖。 */
function 浪瀑({T,加,帶,批,星塵,柔光,高,明,台},{物,式,數,色,向,尺,字}){
  const 瀑=物==='瀑',浪數=瀑?1:2,板=[];
  const 材=new T.ShaderMaterial({uniforms:{ink:{value:new T.Color(色)},time:{value:0},alpha:{value:0},fall:{value:瀑?1:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 p;uniform vec3 ink;uniform float time,alpha,fall;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
        return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
      void main(){
        float y=1.-p.y,x=p.x,v=y-time*(.8+fall*.44);
        vec2 q=vec2(x*54.,v*4.);q.x+=noise(q*.19)*3.;
        float r=noise(q)*.52+noise(q*2.21)*.31+noise(q*4.3)*.17;
        float lip=smoothstep(.73,1.02,y+r*.19);
        float foam=smoothstep(.59,.91,r+.38*lip+.22*noise(vec2(x*39.,v*22.))*lip);
        vec3 c=mix(ink*.21,vec3(.031,.72,.91)+.21*ink,clamp(r*.85+y*.43,0.,1.));
        c=mix(c,vec3(.81,1.,1.18),foam)+vec3(.22,.37,.48)*lip;
        float side=smoothstep(0.,.084,min(x,1.-x));
        float a=mix(.86,.19+.57*r,fall)+.48*foam;
        gl_FragColor=vec4(c,clamp(a,0.,1.)*alpha*side);
      }`});
  材.forceSinglePass=true;
  for(let i=0;i<浪數;i++){
    const g=new T.PlaneGeometry(1,1,42,30),o=加(new T.Mesh(g,材));
    o.renderOrder=2;板.push(g.attributes.position.setUsage(T.DynamicDrawUsage));
  }
  const 濺=批(new T.SphereGeometry(1,8,6),90),霧=柔光(35),星=星塵(63,[0xbaffff,0x55c9ff,白],.13);
  const 沫=帶(浪數*4,41,光帶(0x5fdfff,0xcaffff)),圈=帶(3,48,光帶(0x128ded,青));
  const 窄=台.cam.aspect<1?(瀑?.83:.68):1;
  return (t,入,退,d)=>{
    const 進=滑(.11,.88,t),消=滑(.9,1.66,t),開=入*退,衝=滑(.38,.84,t),流=滑(.05,.74,t);
    const 曲=(i,u,v)=>{
      const b=v-.5,j=.069*sin(32*v+11*t+i)+.061*cos(24*v-12*u+9*t)+.029*sin(72*v+5*t);
      if(瀑){
        const k=u*流,寬=(式==='蓋'?3.52:2.79)*尺*窄*(1+.075*數);
        return [b*寬*(.86+.44*k**5)+.08*sin(9*k-10*t+11*v)+向*(1-流)*.28,
          .13+(max(4.31,高*2.12)+j)*(1-k)+.14*sin(17*v)*u**6,
          .37+.54*sin(π*k)+.22*cos(8*v)+j+1.21*k**7];
      }
      const 拍=式==='退'?進-.8*消:進,矮=式==='小'?.47:式==='覆'?1.11:1;
      const 脊=sin(π*v),勾=滑(.36,1,u),頭=滑(.64,1,u);
      const x=2.28+.67*sin(π*u)-勾*(.46+2.17*拍)+.39*u**9*拍+.45*cos(π*2*v)*.31;
      const h=(.51+.49*脊)*矮*入*(1-.81*消)*尺*(2.96+.43*sin(4*π*v+i+t*4));
      return [邊(i)*窄*(x+j),.08+h*(sin(u*2.33)-.21*頭*拍)+j*u,
        .33+3.87*b+.46*sin(π*u)*脊+向*.28*sin(π*u*2+t)+j];
    };
    材.uniforms.time.value=t;材.uniforms.alpha.value=開*(瀑?1-.77*消:1);
    for(const [i,p] of 板.entries()){
      for(let j=0;j<=30;j++)for(let k=0;k<=42;k++)p.setXYZ(j*43+k,...曲(i,j/30,k/42));
      p.needsUpdate=true;
    }
    沫(開*(1-.6*消)*.68,(i,u,v)=>{
      const [x,y,z]=曲(i>>2,.949+.014*(i%4)+.025*sin(26*u+7*t+i),u);
      return [x+(v-.5)*.125,y+.079*v+.06*sin(41*u+i),z+.07*v];
    });
    圈(開*衝*.63,(i,u,v)=>{
      const a=u*τ,r=餘(t*.78+i/3)*2.81+.19*v+.21+.064*sin(a*8+7*t);
      return [r*cos(a),.08+.06*v,r*sin(a)];
    });
    for(let i=0;i<84;i++){
      const p=餘(t*(1.14+亂(i)*.62)+亂(i+36)),a=i*2.4,v=亂(i+5),q=sin(π*p);
      let [x,y,z]=曲(i%浪數,.98,v);
      const r=(.028+.079*亂(i+23))*開*q;
      濺(i%3?0xb4efff:白,x+.64*p*cos(a),y+q*(.16+.77*v),z+.83*sin(a)*p,r,r*(1+.71*q),r);
      if(i<32){
        const f=瀑?衝:進,厚=f*開*q;
        霧(0x75cbf6,(v-.5)*(3.42+p),.1+.54*p,1.11+.93*sin(a),1.96*厚,1.53*厚);
      }
    }
    星(開,(i,u,v)=>{
      const p=餘(u+t*1.35),[x,y,z]=曲(i%浪數,p,v);return [x,.04+y,z+.15,.88*sin(p*π)];
    });
  };
}
function 河海(場,參){
  const {T,帶,批,星塵,柔光,高}=場,{物,式,數,色,向,尺,字}=參;
  if(物==='浪'||物==='瀑')return 浪瀑(場,參);
  const 河=物==='河',泡=物==='泡',雨=物==='滴',渦=物==='渦',泉=物==='泉',湖=物==='湖';
  const n=泡||雨||湖?1:數,海=帶(n,40,[[0x103a89,.24],[色,.74],[色,.8],[色,.82],[0x84faff,.8],[0xd7ffff,.85]],false);
  const 邊光=帶(3*n,34,光帶(色,0xbdfaff)), 波=帶(4,48,光帶(色,0xb7fffe));
  const 水=批(new T.SphereGeometry(1,10,7),88),亮=柔光(),星=星塵(86,[青,0x65caff,白],.16);
  const 圈=泡&&批(new T.TorusGeometry(1,.012,5,40),36,true);
  const 弧=泡&&批(new T.TorusGeometry(.83,.033,5,21,.84),36,true);
  /* 薄膜只讓掠射的邊緣折出虹光，中央保持通透。 */
  let 膜;
  if(泡){
    膜=批(new T.SphereGeometry(1,32,18),24,true);
    const o=膜.物,舊=o.material;
    o.material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying vec3 n;varying vec3 eye;
        void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
          n=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec3 n;varying vec3 eye;
        void main(){vec3 a=normalize(n);float k=clamp(dot(a,normalize(eye)),0.,1.);
          vec3 h=.52+.48*cos(vec3(0.,2.,4.)+5.*a.y+3.*a.x+k*7.);
          gl_FragColor=vec4(h,.055+.71*(1.-k)*(1.-k));}`});
    舊.dispose();
  }
  return (t,入,退,d)=>{
    const 開=入*退,進=滑(.13,.99,t);
    const 曲=(i,u,v)=>{
      const a=i*τ/n,q=τ*u,H=入*尺;

      if(渦){
        const b=q*1.66+向*4.9*t+a,r=.36+2.16*u+.8*v;
        return [r*cos(b),.14+H*(1-u)*(2.57*進+.54*v)+.13*sin(3*b),r*sin(b)];
      }
      if(泉){
        const b=a+.39*sin(3*t)+.22*(v-.5),r=1.21+(式==='濺'?1.9:.99)*u+.28*v;
        return [r*cos(b),.07+H*sin(π*u)*(2.42+.64*sin(3*t+i))+.17*v,r*sin(b)];
      }

      if(河){
        const h=式==='匯'?1-u:1,f=式==='曲'?1.41:.68;
        const x=(向*f*sin(u*7+t*2.1)+cos(a)*1.36*h)+(v-.5)*1.27;
        return [x,.13+(.66+.38*sin(u*11-t*7+i))*sin(v*π)*H+.06*sin(q*5-t*8),3.45-u*6.8*滑(0,.72,t)];
      }
      const r=3.1*v;return [r*cos(q),.072+.026*sin(4*q+12*v-4*t),r*sin(q)];
    };
    海((泡||雨 ? .18:.93)*開,曲);
    邊光(開*(泡||雨 ? .23:.74),(i,u,v)=>{
      const q=(i%3)*.26+.35+.055*v;
      return 曲(Math.floor(i/3),u,q+.048*sin(14*u-6*t+i));
    });
    波(開*(湖?1:.69),(i,u,v)=>{
      const a=u*τ,r=.3+2.94*餘(i/4+t*(湖 ? .51*尺:.9))+.13*v;
      return [r*cos(a),.128+.015*i,r*sin(a)];
    });
    if(泡){
      for(let i=0;i<數;i++){
        const q=餘(亂(i)+t*(字==='啤' ? .88:.43)),a=向*(i*2.4+t),大=i===0&&式==='罩';
        const r=開*(大?1.94: .17+.52*亂(i+29)),x=大?0:2.38*cos(a),y=大?高:.2+(式==='雨'?1-q:q)*(字==='浸'?1.36:3.4),z=大 ? .97:1.48*sin(a)+.63;
        膜(色,x,y,z,r);圈(i%3?色:桃,x,y,z,r);弧(i%2?白:青,x,y,z+.54*r,r,r,r,0,0,1.72);
        水(白,x-.44*r,y+.51*r,z+.39*r,.089*r);亮(色,x-.42*r,y+.54*r,z+.44*r,.57*r);
      }
    }else for(let i=0;i<65;i++){
      const j=i%n,a=亂(i+11)*τ,u=餘(亂(i)+t*(河?1.25:.65)),v=亂(i+5),k=餘(亂(i+36)+t*1.3);
      let [x,y,z]=曲(j,u,河?v:.99),r=開*(.034+.082*v);
      if(雨){x=2.96*cos(a);z=2.28*sin(a);y=式==='升'?3*u:3.98*(1-u);r*=字==='剩'?(i===0?7:.28):.74;}
      else if(湖){x=cos(a)*u*2.9;z=sin(a)*u*2.9;y=.15+.16*sin(4*t+a);r*=.56;}
      else if(i>31){y+=sin(π*k)*.72;x+=cos(a)*k*.61;z+=sin(a)*k*.63;}
      水(i%3?0x9fefff:白,x,y,z,r,雨?2.27*r:r,r);
      if(i<13)亮(色,x,y,z,r*6);
    }
    星(開,(i,u,v)=>{
      const a=τ*v,k=餘(u+t*.86),r=.61+v*2.35;
      if(河){const [x,y,z]=曲(i%n,k,v);return [x,y+.15,z+.16,.84];}
      return [r*cos(a),.18+sin(k*π)*(湖 ? .43:3.13),r*sin(a),1-k];
    });
  };
}
const 浪色=[0x116cd4,0x00b5c1,0x2285ec,0x0a64a5,0x327bed];
登記('河海',河海,[
  ['海藍岬岸汙洪','浪','湧',2,浪色],['洶寬淹湃滔漫','浪','覆',2,浪色],['漲潮澎濤瀚駭','浪','湧',2,[藍,0x00acc2,0x1953b5]],
  ['淺濱灣','浪','小',2,浪色],['灘汐','浪','退',2,浪色],['漿','浪','湧',2,0xffeebe],['碧','浪','湧',2,0x00b58b],
  ['浪臉','瀑','蓋',2,藍],['瀑嘩倒瀉簾','瀑','瀉',2,浪色],
  ['江攪廁永納','渦','轉',2,浪色],['池溫塘湧源','泉','噴',5,[藍,0x74bfff,青,藍,0x00b7ad]],['汽濺潑嬉','泉','濺',4,[0xf59934,青,藍]],
  ['井湛滋','泉','噴',3,浪色],['匯浩','河','匯',3,浪色],['川湍暢激渠灌','河','奔',2,浪色],
  ['溪淌潺澗蜿緩','河','曲',1,浪色],['乳','河','奔',2,0xfff6cb],['濁濬','河','奔',2,0xb28a5a],
  ['畔泊漾紋澄寧','湖','波',1,[青,藍,0x23cbe4,0x83aaff]],['甘沛傾淋餾剩','滴','雨',1,浪色],
  ['滲沸','滴','升',1,青],['泡泳膜','泡','罩',8,[青,藍,紫]],['洗垢','泡','雨',14,[藍,青]],
  ['浴氧啤皂浸唾','泡','升',17,[桃,青,金,紫,藍,0x5abcf4]]
]);


/* 樂音。鐘口與槌、鼓棒各有支點。音符沿動態五線譜傳遞，沒有播放額外聲音。 */
function 樂音({T,批,帶,星塵,柔光,高},{字,物,式,數,色,向,尺}){
  const 鐘=物==='鐘',鼓=物==='鼓',號=物==='號',鍵=物==='鍵',笛=物==='笛',鑼=物==='鑼';
  const 球=批(new T.SphereGeometry(1,14,9),54), 桿=批(new T.CylinderGeometry(1,1,1,14),74),圈=批(new T.TorusGeometry(1,.042,6,44),34);
  const 方=批(new T.BoxGeometry(),48),暈=柔光(),星=星塵(65,[金,色,白]);
  const 旋面=點=>批(new T.LatheGeometry(點.map(p=>new T.Vector2(...p)),28),8);
  const 面=鐘?旋面([[.06,.08],[.65,.02],[.87,0],[.9,.07],[.68,.26],[.56,1],[.43,1.19],[.24,1.29],[0,1.31]]):
    號?旋面([[.12,0],[.18,.91],[.29,1.29],[.49,1.49],[.66,1.57],[.67,1.6],[.38,1.5],[.18,1.3],[.04,.9]]):null;
  const 譜=帶(5,64,光帶(色)),波=帶(4,52,光帶(金)),n=鍵?14:物==='音'?數:8;
  return (t,入,退,d)=>{
    const 開=入*退,打=abs(sin(8*t)),進=滑(.13,1,t),多=物==='音'||鍵;
    if(鐘||鼓||號||鑼||笛)for(let i=0;i<數;i++){
      const q=i/數,s=向*邊(i),x=s*(1.79+.43*sin(i*2)),z=1.04-i*.66;
      const k=(字==='鐘' ? .93:數===1?1.12:數===2 ? .91:.72)*尺*開;
      const y=高+(式==='落'?1.94-2.08*進:.08+.34*sin(t*3+i));
      if(鐘){
        const 蓋=字==='鐘',b=.23*sin((字==='叮'?13:8)*t+i),cx=(蓋?x*(1-進):x)+1.3*k*sin(b),cy=蓋?高+.61+進*.17:y-.51*k;
        面(色,cx,cy,z,k,k,k,0,0,b);
        for(const [h,r] of [[.12,.836],[.34,.69],[1.05,.57]]){
          const l=k*r;圈(h===.34?紅:金,cx-h*k*sin(b),cy+h*k*cos(b),z,l,l,l,π/2,0,b);
        }
        圈(金,cx-1.3*k*sin(b),cy+1.41*k,z,.226*k);
        球(0xff992c,cx-.27*k*sin(8*t),cy-.071*k,z,.205*k);
        暈(金,cx,cy,z+.32,1.61*k);
      }else if(鼓||鑼){
        const r=(鑼?1:.81)*k;
        桿(鑼?金:色,x,y,z,r,.82*k,r,鑼?π/2:.44);
        for(const j of [-1,1]){
          if(!鑼)桿(0xebcc96,x,y+j*.394*k,z+j*.187*k,r,.057*k,r,.44);
          圈(金,x,y+j*.334*k,z+(鑼 ? .43:j*.17)*k,r,r,r,鑼?0:π/2+.44);
          const a=abs(sin(t*(字==='忐'?6+t*6:10)+j*1.27+i));
          桿(0xb97436,x+j*.56*k,y+(.94+.41*a)*k,z+.53*k,.047*k,1.19*k,.047*k,.12,0,-j*.57);
          球(金,x+j*.27*k,y+(.45+.41*a)*k,z+.47*k,.13*k);
        }
        if(鑼)球(0xc57528,x,y,z+.48*k,.27*k);
        else for(let j=0;j<12;j++)球(金,x+r*cos(j*π/6),y-.34*sin(j*π/6)*k,z+.77*sin(j*π/6)*k,.068*k);
        暈(金,x,y+.54*k,z+.35,1.32*k*(1-.52*打));
      }else if(號){
        面(色,x+s*.88*k,y-.16*k,z,k,k,k,0,0,s*1.34);
        圈(金,x+s*.57*k,y-.16*k,z,.46*k);
        for(let j=0;j<3;j++) 桿(白,x+s*j*.18*k,y,z+.22,.054*k,.64*k,.054*k);
      }else{
        for(let j=0;j<6;j++){
          const h=k*(.72+j*.19),xx=x+向*(j-2.5)*.2*k;
          桿(j%2?金:色,xx,y-h/2+.78*k,z,.102*k,h,.102*k);
          球(0x362139,xx,y+.69*k,z+.098*k,.053*k);
        }
        for(let j=0;j<2;j++)方(紅,x,y+.26*k-j*.16*k,z+.091,.1*k*13,.084*k,.08*k);
      }
    }
    function 路(u){
      if(字==='譜')return [向*(u-.5)*5.99,1.31+.42*sin(u*8+t*4.6),1.39+.4*cos(8*u)];
      if(字==='律')return [向*(u-.5)*5.93,.92+.26*Math.round(sin(7*t+19*u)),1.46];
      if(式==='升')return [向*(2.77-4.71*u),.29+u*3.14+.19*sin(13*u+t*5),1.1];
      if(式==='波'||鍵)return [向*(u-.5)*5.99,1.12+.47*sin(u*8+t*4.6),1.39+.4*cos(8*u)];
      const a=向*(τ*u+t*1.53);
      return [2.36*cos(a),.91+.48*sin(a*2+t)+.22*cos(t*4+u*12),1.73*sin(a)];
    }
    譜(開*(多 ? .85:.49),(i,u,v)=>{const [x,y,z]=路(u);return [x,y+.137*i+.066*v,z];});
    for(let i=0;i<n;i++){
      const u=餘(i/n+(式==='升' ? .56:式==='波' ? .39:0)*t),[x,y,z]=路(u);
      const h=y+.18*sin(t*9+i*4)+.17-(字==='譜' ? .88*滑(.79,.99+i*.065,t):0),k=開*(多 ? .83:.53),c=[桃,金,青,紫,0x48bfff][i%5];
      if(鍵){
        方(白,x,h,z,.395*開,.84*開,.14*開,-.3);
        if(i%7!==2&&i%7!==6)方(0x24233c,x+.18,h+.15,z+.12,.19*開,.51*開,.16*開,-.3);
      }else{
        球(c,x,h,z,.207*k,.141*k,.119*k,0,0,.32);
        桿(c,x+.163*k,h+.32*k,z,.037*k,.66*k,.037*k);
        球(c,x+.273*k,h+.57*k,z,.168*k,.081*k,.061*k,0,0,-.61);
        if(多)暈(c,x,h,z-.08,.87*k);
      }
    }
    波(開*(多 ? .47:.83),(i,u,v)=>{
      const r=.24+餘(i/4+t*.93)*2.79+.12*v,a=τ*u;
      return [r*cos(a),.093+(字==='聲'?i*.59:0)+.2*v,r*sin(a)];
    });
    星(開,(i,u,v)=>{const a=τ*u+向*t*1.7;return [2.42*cos(a),餘(t*.67+v)*3.35,1.9*sin(a),.78];});
  };
}
登記('樂音',樂音,[
  ['校','鐘','落',1,0xfaa027],['鐘','鐘','落',1,金],['噹銅寺','鐘','擺',1,[金,0xda8429,0x36ad96]],
  ['當叮鈴','鐘','擺',2,[0xfda82e,金,0x7cc9ff]],['玲','鐘','擺',3,青],
  ['擂咚','鼓','敲',1,[紅,0xb33235,紫]],['忐旁','鼓','敲',1,[桃,紅]],['狠酋','鼓','敲',1,[紅,0x563778]],['鑼','鑼','敲',1,金],
  ['凱喇擴','號','波',1,[金,0xff7545,0x77aeff]],['亢嘹叭','號','升',1,[金,白,金]],['嘟廣','號','波',2,[紅,金]],
  ['笛','笛','波',1,青],['呂','笛','波',2,金],['悠','笛','圍',1,綠],['鍵雅','鍵','波',14,[紫,藍]],
  ['音和曲樂籟謠','音','圍',11,[桃,青,紫,金]],['悅譜歌律抒醉','音','波',10,[金,紫,藍,桃]],
  ['詠琶唱喉諧','音','升',10,[桃,紫,青]],['婆韻輓調脣誦','音','圍',7,[藍,金,桃]],
  ['波響轟宏聲甚','波','波',6,[藍,桃,金]],['應谷嚨讀錄','波','圍',6,[青,紫,桃]]
]);


/* 說話。問號與驚嘆號用立體輪廓，對話只畫本字能念懂的一句話。
   兩人對話的每一方各用一張小圖，聲音先由兩側會合，再往外傳。 */
const 話語={
  說:'悄悄話',講:'聽我說',故:'從前',賣:'來買喔',笑:'哈哈哈',伶:'說得快',侃:'我來說',倡:'一起來',勸:'別搗蛋',叨:'記得喔',
  叫:'哇',吧:'來吧',呀:'呀呼',咧:'哈哈',咨:'想問你',哇:'哇',哎:'哎呀',咐:'出發囉',唷:'唷呼',啊:'啊',喊:'加油',喔:'喔',喚:'摺摺',喧:'好熱鬧',
  嗤:'哼',嘖:'嘖嘖',嘲:'哈哈',嘻:'嘻嘻',嚀:'記得喔',囑:'小心喔',娓:'有一天',敘:'從前',斥:'退下',曰:'子曰',朗:'讀書',洽:'好好說',罵:'好好說',聊:'你好呀',聶:'小祕密',
  語:'語',言:'言',訴:'好消息',詞:'花朵',諄:'記住了',談:'談一談',論:'有道理',諮:'慢慢說',諷:'從前',諺:'熟能生巧',譬:'比方說',辭:'一心一意',辯:'我認為',述:'聽說',駁:'可是',
  鬨:'喔喔',也:'我也要',且:'且慢',亦:'我也是',吾:'我是誰',嘛:'幹嘛',嗯:'嗯',誓:'我會做到',誇:'真棒',諒:'沒關係',諾:'說到做到',默:'…',嘆:'哇',噓:'噓',啞:'…',悄:'…',可:'我可以',吔:'吔',該:'該你了',販:'來喔',謙:'謝謝你',衷:'真心話',歡:'太好了'
};
const 回話={聊:'你好',講:'然後呢',洽:'好呀',談:'我同意',辯:'我來說',論:'真的嗎',詞:'朵朵',誇:'謝謝',諒:'對不起',亦:'我也是',咨:'請說',諮:'我在聽',詢:'真的嗎'};
function 說話({T,批,台,柔光,星塵,帶,高},{字,物,式,數,色,向,尺}){
  const 標=物==='問'||物==='驚',問=物==='問',喊=物==='喊',球=批(new T.SphereGeometry(1,14,9),24);
  const 芒=批(new T.OctahedronGeometry(1),48),暈=柔光(),星=星塵(63,[桃,金,白,色]),傳=帶(5,37,光帶(色));
  const 箭=物==='箭'&&批(new T.ConeGeometry(1,1,5),14);
  const 框=(句,右)=>{
    const 圖=台.畫布圖(512,320,g=>{
      const 景=g.createLinearGradient(0,30,0,280);景.addColorStop(0,'#fffbda');景.addColorStop(1,右?'#ffd4ab':'#b7f6ff');
      g.save();g.translate(256,147);g.scale(右?-1:1,1);
      g.beginPath();
      if(喊){
        for(let i=0;i<28;i++){const a=i*τ/28,r=i%2 ? .78:1;g.lineTo(238*cos(a)*r,132*sin(a)*r);}
      }else{
        g.moveTo(-75,99);g.bezierCurveTo(-272,78,-274,-115,-20,-119);
        g.bezierCurveTo(251,-126,316,53,128,99);g.lineTo(164,154);g.quadraticCurveTo(98,143,43,110);g.closePath();
      }
      g.lineJoin='round';g.strokeStyle=右?'#932440':'#234d81';g.lineWidth=22;g.stroke();
      g.fillStyle=景;g.fill();g.lineWidth=7;g.strokeStyle='#ffca46';g.stroke();g.restore();
      g.font='900 '+min(146,Math.floor(328/句.length))+'px "Microsoft JhengHei",sans-serif';
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=右?'#9e3034':'#1f2864';
      g.fillText(句,256,148);
    });
    return 批(new T.PlaneGeometry(),14,false,圖);
  };
  let 字牌,回,符;
  if(標){
    const s=new T.Shape();
    if(問){
      s.moveTo(-.65,.46);s.bezierCurveTo(-.57,1.33,.68,1.27,.68,.49);
      s.bezierCurveTo(.66,.03,.18,.02,.18,-.31);s.lineTo(-.16,-.31);
      s.bezierCurveTo(-.16,.24,.31,.21,.31,.55);s.bezierCurveTo(.29,.86,-.27,.83,-.28,.46);
    }else{s.moveTo(-.24,1.04);s.lineTo(.26,1.04);s.lineTo(.125,-.31);s.lineTo(-.14,-.31);}
    s.closePath();符=批(new T.ExtrudeGeometry(s,{depth:.16,bevelThickness:.045,bevelSize:.053,bevelSegments:3,curveSegments:16}),14);
  }else{
    字牌=框(話語[字],向>0);
    if(回話[字])回=框(回話[字],向<0);
  }
  return (t,入,退,d)=>{
    const 開=入*退, 進=滑(.12,.97,t);
    for(let i=0;i<數;i++){
      const q=i/數,j=i%2,s=向*邊(i),a=向*(τ*q+t*2.8),k=滑(.53*q,.53*q+.27,t)*退;
      const r=尺*k*(數===1?1.17:i===0 ? .94:數<4 ? .76:.53);
      let x=1.91*s,y=高+.41*sin(5*t+i),z=1-i*.48;
      if(式==='繞'){x=2.34*cos(a);z=1.67*sin(a);y=1.31+.66*sin(a*2+t);}
      if(式==='落'){y=3.33-1.86*進+.36*abs(sin(6*t));x=向*(1.66-.32*進);}
      if(式==='飛'||式==='波'){const h=餘(q+t*.79);x=(.73+1.52*(1-h))*s;z=1.86-1.85*h;y=.59+.64*sin(h*π)+q*1.97;}
      if(式==='跳'){x=s*(1.33+.92*q);y=.79+2.17*abs(sin(t*4+i*1.83));z=.7-q;}
      if(式==='對'){y=高+.31+.31*sin(7*t+i*π);x=s*(2.32-.52*進);}
      if(標){
        const b=.21*sin(t*6+i);
        符(j?金:色,x,y,z,r,r,r,0,.32*sin(5*t+i),b);
        球(j?金:色,x+.72*r*sin(b),y-.72*r*cos(b),z+.08*r,.23*r);
      }else{
        (j&&回?回:字牌)(0xffffff,x,y,z,2.23*r,1.39*r,1,0,-.12*s,.12*sin(4*t+i));
        if(喊||式==='對')for(let l=0;l<4;l++){
          const a=l*.78+1.19+.21*sin(t*6+i);
          芒(l%2?金:色,x+s*1.13*r*cos(a),y+.78*r*sin(a),z,.071*r,.18*r,.048*r,0,0,-s*a+π/2);
        }
        if(箭)箭(金,x,y,z-.84*r,.26*r,.71*r,.26*r,-π/2);
      }
      暈(j?金:色,x,y,z-.29,2.94*r,2.44*r);
    }
    傳(開*.78,(i,u,v)=>{
      const a=τ*u,r=餘(i/5+t*.91)*2.87+.073*v;
      if(喊||式==='波'||箭)return [向*(1.76-r)+.19*v,高+sin(a)*r*.47,cos(a)*r*.58-.61];
      return [cos(a)*r,.091+.062*v+(.13+.106*i)*sin(a*2+t)**2,sin(a)*r];
    });
    星(開,(i,u,v)=>{const a=τ*u+t*向,r=1.21+1.63*v;return [r*cos(a),餘(v+t*.81)*3.46,r*sin(a),.7];});
  };
}
const 句色=[桃,青,紫,金,藍];
登記('說話',說話,[
  ['問','問','落',1,金],['什咦怎嘛','問','繞',5,句色],['何哲云','問','跳',2,句色],['嗎','問','飛',2,紫],
  ['詢','問','飛',3,青],['詫','驚','跳',6,紅],['語言','箭','飛',4,句色],
  ['說故叨聶娓敘','輕','繞',3,句色],['悄默啞噓','輕','對',1,[藍,紫,青]],
  ['聊講洽談論辯','對','對',2,句色],['咨諮亦諒誇','對','對',2,句色],
  ['叫喊賣斥吧呀','喊','對',1,句色],['哎唷喔哇嘖啊','喊','跳',2,句色],
  ['笑嘲嘻咧鬨吔','喊','波',4,句色],['倡喧嘆也','喊','繞',4,句色],
  ['嚀囑勸咐諄諾','說','對',1,句色],['侃曰誓衷可駁','說','跳',1,句色],
  ['該且嗯嗤喚罵','喊','飛',1,句色],['伶朗訴','說','波',3,句色],
  ['諷諺譬述辭','說','繞',2,句色],['詞','說','對',2,青],['謙','說','對',1,紫]
]);


/* 星象。軌道採相交的橢圓。日蝕由前方的暗球遮住日面，移動一樣遵循遊戲鐘。 */
function 星象({T,批,帶,星塵,柔光,高,台},{字,物,式,數,色,向,尺}){
  const 直=台.cam.aspect<1,日=物==='日',月=物==='月',洞=物==='洞',虹=物==='虹',霞=物==='霞',星=物==='星',空=物==='軌';
  const 球=批(new T.SphereGeometry(1,24,16),28),圈=批(new T.TorusGeometry(1,.015,5,64),24,true);
  const 彩=[0xff4b73,0xff9836,0xffda24,0x54eb4e,0x0de9e8,0x4875ff,0xc250ff],暈=柔光(48);
  const 圖=new T.Shape(),角=字==='十'?4:5;
  for(let j=0;j<角*2;j++){
    const a=j*π/角,r=j%2 ? .4:1;if(j===0)圖.moveTo(r,0);else 圖.lineTo(cos(a)*r,sin(a)*r);
  }
  圖.closePath();
  const 星形=批(new T.ExtrudeGeometry(圖,{depth:.16,bevelThickness:.074,bevelSize:.064,bevelSegments:2}),48);
  const 雲=批(new T.IcosahedronGeometry(1,1),42),塵=星塵(94,[白,金,色],.162);
  const 橋=(虹||霞)&&帶(1,64,(式==='簾'?[青,0x119fec,紫,青]:霞?[0xff7d2b,桃,紫]:彩).map(c=>[c,.88]),false);
  const 輪=帶(日?28:6,44,光帶(色)),軌=帶(4,54,光帶(日?金:色));
  return (t,入,退,d)=>{
    const 開=入*退,k=滑(.06,字==='曙' ? .72:1.26,t),x=向*(1.83+.34*cos(2*t))*(直 ? .81:1),z=.37;
    const y=高+.45+(式==='落'?1.28-2.08*k:式==='升'?1.95*k-1.23:.31+.22*sin(3*t));
    const r=開*尺*(洞?1.01:字==='縷' ? .49:字==='耀'?1.08:.78);
    if(日||月||洞||空){
      if(字==='燦'||字==='天')for(let i=0;i<12;i++){
        const a=τ*i/12+t;暈(金,2.36*cos(a),.14,2.16*sin(a),.97*r,.38*r);
      }
      球(洞?0x120937:色,x,y,z,r);
      if(字==='蝕'||字==='盈'||字==='虧'){
        const h=字==='盈'?k:字==='虧'?1-k:1-滑(.06,.88,t);
        球(0x100e26,x*(1-.115*r)+向*r*h*(直?1.27:1.94),y-.045*r,z+r*.78,.852*r);
      }
      if(字==='晴'||字==='撥'||字==='初'||字==='淡'){
        for(let i=0;i<17;i++){
          const a=亂(i),b=(.28+.23*a)*開;
          雲(i%2?0xffeddb:0xd8e3ff,x+邊(i)*(.22+1.32*k+a*.66),y-.14-.43*a,z+.86,b,b*.72,b);
        }
      }
      if(字==='太'){
        for(const s of [-1,1])球(0x481835,x+.29*s*r,y+.17*r,z+.95*r,.055*r,.13*r,.05*r);
        球(0x931921,x,y-.24*r,z+.96*r,.22*r,.12*r,.045*r);
      }
      圈(色,x,y,z,1.14*r);圈(白,x,y,z,r);
      暈(色,x,y,z-.05,4.3*r);暈(色,x,y,z+r*.91,4.27*r,.19*r);
      if(日||月||洞)輪(開,(i,u,v)=>{
        const b=i*τ/(日?28:6)+t*.31+(洞?u*5:0)+(.5-v)*.19*(1-u);
        const R=r*(.94+u*(日?(i%2 ? .46:.91):洞?1.38:.2));
        return [x+cos(b)*R,y+sin(b)*R,z+u*.4];
      });
      if(空)for(let i=0;i<數;i++){
        const a=τ*i/數+向*t*2.51;
        球(彩[i%7],x+cos(a)*1.56*r,y+sin(a)*r*.73,z+sin(a)*r*1.31,r*(.14+.12*亂(i)));
      }
    }
    if(虹||霞){
      橋(開,(i,u,v)=>{
        const a=π*u*滑(0,字==='弧'?1.13:.61,t);
        if(霞)return [向*(u-.5)*7.9,高+.62+v*.87+.58*sin(u*8+t*2.87),-1.86+u*2.9];
        return [向*cos(a)*(2.54+.57*v),.13+sin(a)*(2.94+.55*v)*(字==='拱'?k:1),.83-1.68*k+.13*cos(a*4)];
      });
      for(let i=0;i<24;i++){
        const b=開*(.21+.21*亂(i+9)),a=邊(i);
        雲(式==='簾'?色:霞?i%2?桃:0xf9954c:i%2?白:0x99cfff,a*(2.41+.66*亂(i)),(霞?高+.4:.17)+.51*亂(i+7),.8-.73*k+.31*sin(i),b,b*.84,b);
      }
    }
    function 天路(i,u){
      const a=τ*u+t*.74+π*i*.5;
      if(式==='漩'||洞)return [x+(直?1.73:2.53)*u*cos(a*2),y+1.36*u*sin(a*2),z+.47*sin(a)];
      if(式==='流')return [向*(3.58-6.25*u),3.71-3*u+.17*i,.68*cos(i)+.4];
      return [2.79*cos(a),高+.27+1.03*sin(a+i),1.3*sin(a)];
    }
    if(星){
      for(let i=0;i<(式==='定'?1:數);i++){
        const q=i/數,u=餘(t*.74+q),a=向*(τ*q+t);
        let [xx,yy,zz]=天路(i,式==='流'?u:q);
        if(式==='雨'){xx=(亂(i)-.5)*6.38;yy=4.12*(1-u);zz=1.29-2.54*亂(i+8);}
        if(式==='定'){xx=x;yy=y;zz=z;}
        if(式==='斗'){xx=向*[-2.6,-1.74,-1.02,-.35,.96,1.82,2.5][i];yy=高+[1.14,.91,.62,.96,.34,.28,1.31][i];zz=.91;}
        const b=開*(式==='定' ? .82:(式==='流' ? .41:.19)*(.6+亂(i+37)))*尺;
        星形(i%3?色:金,xx,yy,zz,b,b,b,.1,.33*sin(a),t*2+i);
        if(i<30)暈(色,xx,yy,zz-.12,b*(字==='徵'?4+2.2*cos(t*τ*1.6):4));
      }
    }
    軌(開*(星||空 ? .83:.58),(i,u,v)=>{
      if(日||月){
        const a=i*π/2+2.1*t,w=u*(字==='陽' ? .17:字==='縷' ? .052:.43);
        return [x*(1-u)+cos(a)*w,y+(高*.76-y)*u+(v-.5)*.13+w*sin(a),z+.86*u];
      }
      if(空){
        const a=τ*u,b=t*.57+i*π/4;
        return [x+1.71*r*cos(a),y+r*sin(a)*sin(b)*(1.48+.16*v),z+1.61*r*sin(a)*cos(b)];
      }
      if(虹){const a=π*u;return [向*(2.64+i*.11)*cos(a),.13+sin(a)*(3.04+.14*i)*(字==='拱'?k:1)+.093*v,.9-1.68*k+.13*cos(a*4)];}
      if(式==='定'){
        const a=i*π*.51+t;return [x*(1-u)+.16*u*cos(a),y+(高-y)*u+v*.092+u*.2*sin(a),z+.52*u];
      }
      if(星||洞){
        const [x,y,z]=天路(i,u);return [x,y+.081*v,z];
      }
      return [向*(u-.5)*8,高+.49+.68*sin(u*7+t*3+i)+.19*i+.11*v,-.87+.3*i];
    });
    塵(開,(i,u,v)=>{const a=u*τ+向*t*.56,q=餘(v+.67*t);return [3.23*cos(a),3.91*q,1.6*sin(a),.29+.68*sin(q*π)];});
  };
}
登記('星象',星象,[
  ['夏陽日晒旱曝','日','照',1,[0xff8618,0xff8827,金]],['早旦太晨曙朝','日','升',1,[金,0xff8921,金]],
  ['晴撥初','日','升',1,[金,0xffad2c,0xffb840]],['夕暮昏暉淡','日','落',1,[0xff661e,0xff4957,0xff561c]],
  ['媚媲煦燦豔天','日','照',1,[0xffbc6f,0xff9536,0xffd87a,0xffb666]],['斜縷耀薩輝','日','升',1,[0xff672a,0xffb920,金]],
  ['皎盈虧','月','升',1,[0xbde7ff,0xffe3ac,白]],['蝕','月','蝕',1,金],
  ['冥洞貪','洞','漩',1,[紫,0x8646ff,桃]],['儀軌遐','軌','繞',6,[金,藍,紫]],
  ['虹七弧拱貫勢','虹','橋',1,[紫,金,青]],['霞抹傍綺','霞','飄',1,[桃,金,紫]],
  ['極炫','霞','簾',2,[青,紫]],['勺','星','斗',7,金],['卓孤尤','星','定',1,[金,藍,桃]],
  ['徵盼遠','星','定',1,[紫,白,金]],['十','星','雨',9,白],
  ['仰億璨宇綴','星','雨',24,[紫,金,藍]],['些宿垠辰禱緬織','星','繞',16,[藍,金,紫,桃]],
  ['系宙廓','星','漩',23,[藍,紫,桃]],['彗願際','星','流',3,[青,桃,金]],['曳漢','星','流',7,[藍,紫]]
]);


/* 腳步。靴子沿同一條路留下前掌和鞋跟，跳起來時不會在空中留下鞋印。 */
async function 腳步({T,台,加,批,帶,星塵,柔光,高},{物,式,數,色,向,尺,字}){
  const 踢=物==='踢',落=物==='踩',跳=物==='跳',轉=物==='舞',退步=字==='退';
  const 靴=[];
  for(let i=0;i<(踢||落||跳?1:2);i++){
    const o=await 台.取模('具_靴',{置中:true,染:.073,亮:1.58+.16*台.級});
    o.traverse(m=>{if(m.isMesh){m.material.forceSinglePass=true;m.renderOrder=1;}});
    o.visible=false;加(o);靴.push(o);
  }
  const 印=批(new T.SphereGeometry(1,12,8),52,true),石=批(new T.IcosahedronGeometry(1,0),32);
  const 欄=批(new T.BoxGeometry(),36),風=帶(5,38,光帶(色)),環=帶(3,45,光帶(金));
  const 星=星塵(69,[金,白,色]),暈=柔光();
  const n=退步?3:數;
  function 足跡(i,u){
    const s=向*邊(i),q=退步?1-u:u;
    if(轉){const a=向*(τ*q*(字==='繞'?3:1)+i*π);return [1.96*cos(a),1.38*sin(a)];}
    return [s*(1.72-.27*q)+(字==='之'?1.07*sin(q*10):字==='慌'?1.04*cos(q*18):0),2.48-3.08*q];
  }
  return (t,入,退,d)=>{
    const 開=入*退,進=滑(.01,式==='慢'?1.84:式==='快'?1.09:1.34,t),踹=滑(.21,.94,t),壓=滑(.21,.86,t);
    let cx=0,cy=0,cz=0;
    for(let i=0;i<靴.length;i++){
      const o=靴[i],s=向*邊(i),j=max(0,(進*n-i)*.5),k=餘(j),q=夾((2*(Math.floor(j)+滑(.04,.73,k))+i)/n);
      const [x0,z0]=足跡(i,q),h=sin(段(.04,.73,k)*π);
      let x=x0,z=z0,y=.71+h*.66,a=.52*h,b=π+s*.47,c=.13*s;
      let r=尺*開*(字==='跚' ? .95:字==='邁'?1.14+進*1.06:1.54);
      if(踢){
        r=2.05*開;x=向*(2.49-1.54*踹+1.19*滑(.92,1.62,t));z=.52+sin(踹*π)*1.23;
        y=.99+sin(踹*1.91)*max(.99,高-.66);
        b=向*(式==='轉'?τ*滑(.12,.73,t)-1.57:-1.45);a=.08;c=-向*(.13+.88*踹);
      }else if(落){
        x=向*(1.36-.62*壓);z=.91;r=2.17*開;y=.99+2.39*(1-壓)+(字==='踩' ? .84:0);
        a=.47*(1-壓);b=向*1.98;c=0;
        if(字==='踩')欄(金,x,.47,z,.19*開,1.29*開,.19*開);
      }else if(跳){
        const p=段(字==='蹲' ? .43:.11,1.32,t),躍=字==='蹦'?abs(sin(2*π*p)):sin(π*p);
        r=1.68*開;x=向*(1.92-.07*p);z=2.32-2.83*p;
        y=.85+躍*(字==='跨'?1.55:1.96);a=.66*cos(π*p);b=向*2.26;c=字==='跌'?π*p:.32*sin(τ*p);
        if(字==='躍')欄(0xab5738,x,開*.67,.33,1.95,1.37*開,.43);
        if(字==='杆')欄(金,x+.33,1.28,.32,.076*開,3.6*開,.076*開,.48-p,0,.23);
        if(字==='跨')for(let j=0;j<2;j++){
          const zz=1.33-j*1.35;
          for(const l of [-1,1])欄(紅,x+l*.83,.46,zz,.08,.93*開,.08);
          欄(白,x,.95,zz,1.84*開,.12,.12);
          for(let l=-2;l<=2;l++)欄(紅,x+l*.34,.95,zz,.138*開,.128,.128);
        }
      }else if(轉){y=1.01+.46*sin(π*進*4+i*π);b=向*τ*進+i*π;}
      if(i===0){cx=x;cy=y;cz=z;}
      o.visible=r>.01;o.position.set(x,y,z);o.rotation.set(a,b,c,踢?'ZYX':'YXZ');
      const 尺寸=o.userData.尺;o.scale.setScalar(r/max(尺寸.x,尺寸.y,尺寸.z));
      暈(色,x,y-.19,z-.25,1.64*r);
    }
    if(!跳&&!踢&&!落)for(let i=0;i<n;i++){
      const [x,z]=足跡(i,i/n),k=滑(i/n-.13,i/n+.09,進)*退,s=邊(i);
      印(色,x,.071,z,.226*k,.019,.31*k,0,s*.18);
      印(金,x-.062*s,.078,z+.43,.161*k,.017,.13*k);
    }
    if(字==='接')欄(金,向*(1-2*進),1.28,cz,.14,1.26*開,.14,0,0,.46);
    if(字==='晉'||字==='坷')for(let i=0;i<6;i++)欄(色,0,.1,2.51-i*.66,3.16,.33*開,.49);
    風(開*(落 ? .5:.84),(i,u,v)=>{
      const a=向*(τ*u+1.8*t+i*.19),r=1.94+.27*u+.091*v;
      if(轉||踢)return [r*cos(a),.35+.29*i+u+.056*v,r*sin(a)];
      if(跳)return [向*(1.91-u*.08+.061*i),.63+.081*i+2.22*sin(u*π)+.093*v,2.63-u*3.78];
      if(落)return [cx+cos(i*1.23)*u*2.67+.19*v,.088,cz+sin(i*1.23)*u*2.53+.2*v];
      return [邊(i)*(1.72-.27*u+i*.09)+.078*v,.13+sin(u*12-t*6+i)*.13,2.94-4.31*u];
    });
    環(開*.9,(i,u,v)=>{
      const a=u*τ,r=.34+餘(i/3+t)*1.82+.142*v;
      return [cx+cos(a)*r,.15+.012*i,cz+sin(a)*r];
    });
    for(let i=0;i<29;i++){
      const k=餘(t*1.7+亂(i)),a=τ*亂(i+37),r=k*1.45;
      石(i%3?色:白,cx+r*cos(a),.11+sin(k*π)*.73,cz+r*sin(a),.088*開*(1-k),.088*開,.092*開,t,i);
    }
    星(開,(i,u,v)=>[cx+2.1*(u-.5),max(.2,cy-.4)+.83*sin(i+t*8),cz+v*1.32,.85]);
  };
}
登記('腳步',腳步,[
  ['前步邁是進迫','走','走',6,[金,桃,藍]],['姍履跚蹣躡','走','慢',4,[紫,青,桃]],
  ['侵慌跡蹤','走','追',9,[紫,紅,金,青]],['退','走','退',3,青],['之','走','折',6,紫],
  ['跑促催始捷耐','跑','快',12,[金,藍,青]],['弟恣逃里衝接','跑','衝',10,[青,紅,紫,金]],
  ['踏坷晉','走','步',6,[0x97ceff,金,藍]],['舞蹈繞','舞','圈',8,[青,桃,紫]],
  ['腳頓跺蹋踩','踩','落',1,[金,紅,0xff7723,紫]],['踢踝跆','踢','轉',1,[金,紫,青]],['俠側','踢','側',1,[紅,藍]],
  ['跳奮矯縱躍','跳','彈',1,[金,青,紅]],['跨杆蹦蹲跌','跳','躍',1,[藍,綠,桃,金]],
].map(列=>[...列,{模:['具_靴']}]));


/* 鏡頭前的點心。食物先冒出香氣、糖粉或果汁，再分解成三種不同的光。 */
function 食物({T,批,帶,星塵,柔光,台,根,加},{字,物,式,數,色,向,尺,益='心'}){
  const 魔=益==='魔',盾=益==='盾',暖=盾?金:魔?0x9166ff:桃;
  const 糕=物==='糕',盤=物==='盤',糖=物==='糖',果=物==='果',菜=物==='菜',湯=物==='碗';
  const 球=批(new T.SphereGeometry(1,14,9),128),筒=批(new T.CylinderGeometry(1,1,1,24),44);
  const 角=批(new T.ConeGeometry(1,1,9),38),方=批(new T.BoxGeometry(),38),糖紙=批(new T.TorusGeometry(1,.078,6,21),38);
  const 暈=柔光(),星=星塵(67,[暖,白,魔?藍:金,魔?青:桃],.105);
  const 香=帶(4,36,光帶(果?色:糖?桃:0xffca85)),流=帶(4,40,光帶(暖,魔?青:白));
  const 混=[紅,0x70df35,0xff9100,桃,紫],彩=[桃,紫,0xffc134,0x41dedd,紅];
  const n=min(數,菜?5:果?6:糖?16:盤?3:數);
  const 飲=物==='飲',串=物==='葡',蕉=物==='蕉',蔥=物==='蔥',餃=物==='餃';
  const 框=加(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(暖)},gain:{value:0}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
    fragmentShader:`varying vec2 p;uniform vec3 tint;uniform float gain;
      void main(){vec2 v=p*p;float r=1.-(1.-v.x*v.x)*(1.-v.y*v.y);
      gl_FragColor=vec4(mix(tint,vec3(1.,.65,.21),.35*r),r*r*gain);}`
  })));
  框.renderOrder=999;
  const 印=魔?null:批(new T.PlaneGeometry(),12,true,台.畫布圖(256,256,g=>{
    g.lineJoin='round';
    const 漸=g.createLinearGradient(0,32,0,224);
    漸.addColorStop(0,盾?'#fffca8':'#ffbacc');漸.addColorStop(.55,盾?'#ffb41b':'#f82465');漸.addColorStop(1,盾?'#f06b11':'#a80867');
    g.beginPath();
    if(盾){g.moveTo(128,14);g.quadraticCurveTo(174,45,226,42);g.bezierCurveTo(226,152,210,193,128,244);g.bezierCurveTo(46,193,30,152,30,42);g.quadraticCurveTo(82,45,128,14);}
    else{g.moveTo(128,227);g.bezierCurveTo(118,216,13,142,13,87);g.bezierCurveTo(13,21,91,6,128,66);g.bezierCurveTo(165,6,243,21,243,87);g.bezierCurveTo(243,142,138,216,128,227);}
    g.closePath();g.fillStyle=漸;g.globalAlpha=盾?.33:.76;g.fill();g.globalAlpha=1;
    g.lineWidth=10;g.strokeStyle=盾?'#ffe44a':'#ff6f9a';g.stroke();
    g.translate(128,128);g.scale(.87,.87);g.translate(-128,-128);
    g.strokeStyle='#fffac5';g.lineWidth=3;g.stroke();g.beginPath();
    if(盾){
      for(let j=0;j<16;j++){const a=j*π/8,r=j%2?18:j%4?39:68;g.lineTo(128+r*cos(a),119+r*sin(a));}
      g.closePath();g.fillStyle='#fff99f';g.fill();
    }else{g.moveTo(39,97);g.bezierCurveTo(38,60,67,45,91,57);g.lineWidth=13;g.lineCap='round';g.stroke();}
  }));
  let 根莖,菜葉;
  if(菜){
    const 形=new T.LatheGeometry([[.001,-1.6],[.036,-1.33],[.11,-1.19],[.22,-1.04],[.29,-.81],[.379,-.21],[.4,.35],[.355,.55],[.23,.67],[.06,.69],[0,.69]].map(p=>new T.Vector2(...p)),24);
    const 位=形.attributes.position,彩色=[];
    for(let i=0;i<位.count;i++){
      const y=位.getY(i),綠肩=滑(.22,.76,y);
      位.setX(i,位.getX(i)+.16*滑(-.69,-1.54,y)**2);
      彩色.push(1-.55*綠肩,.95,.77-.6*綠肩);
    }
    形.setAttribute('color',new T.Float32BufferAttribute(彩色,3));形.computeVertexNormals();根莖=批(形,6);
    const 葉=new T.SphereGeometry(1,12,20),p=葉.attributes.position;
    for(let i=0;i<p.count;i++){const y=(p.getY(i)+1)/2,x=p.getX(i);p.setXYZ(i,x*(.25+y)*(.8+.2*sin(y*32)),y,p.getZ(i)+x*x*.72+1.2*y*y);}
    葉.computeVertexNormals();菜葉=批(葉,38);
  }
  const 杖=new T.Vector3();
  return (t,入,退,d)=>{
    const 開=入*(1-滑(.84,1.27,t)),進=滑(.11,.72,t),化=滑(.65,1.25,t),盛=滑(.74,1.15,t)*退;
    for(let i=0;i<n&&開>0;i++){
      const q=i/n,s=向*邊(i),a=向*(τ*q+t*1.53),k=滑(q*.34,.7+q*.21,t);
      const p=餘(q+t*.72),大=n===1?(字==='蔔'?.86:1):n<=3?.62:n<=7?.43:.255;
      const r=大*尺*開*(i===0?1.15:.91+.2*亂(i));
      let x=(q*2-1+1/n)*1.83,y=.13+.27*sin(i+t*4),z=.11*cos(a);
      if(式==='雨'){x=2.14*sin(i*2.4);y=-1.41+4.2*(1-p);z=.61*cos(i*2.4);}
      if(式==='彈'){x=1.72*cos(a);y=-.58+1.44*abs(sin(t*5+i));z=.6*sin(a);}
      if(式==='繞'||盤){x=1.55*cos(a);z=.72*sin(a);y=.19+.59*sin(a+t);}
      if(式==='飛'){x=s*(2.5-1.7*k)+.63*cos(a);z=-.5+.83*k;y=.34+1.21*sin(a+i);}
      if(式==='滾'){x=1.61*cos(a);y=-.3+.4*sin(i+t*3);z=.8*sin(a);}
      if(式==='拔'){y=-1.99+2.16*進+.15*sin(6*t);x=.19*向*sin(5*t);}
      if(字==='糕'){x=-.43+.2*k;y=-.29+.39*k+.07*sin(6*t);z=.07;}
      if(字==='蘿')y=.57-.71*abs(sin(t*6+i));
      if(字==='饅'){x=(i%3-1)*1.11;y=-.61+.94*Math.floor(i/3)*k;z=.16*cos(a);}
      x*=1-化;y*=1-化;z+=.81*化;
      const c=糖?彩[(i+向+6)%5]:字==='李'?混[i%5]:色;
      if(糖){
        球(c,x,y,z,1.04*r,.75*r,.75*r,0,0,.24*sin(i+t));
        for(const l of [-1,1]){
          角(c,x+1.31*l*r,y,z,.68*r,.87*r,.63*r,t*4,0,π*.5*l);
          糖紙(白,x+l*.44*r,y,z,.704*r,.704*r,.704*r,0,π*.5,0);
        }
        球(白,x-.26*r,y+.36*r,z+.56*r,.26*r,.11*r,.075*r,0,0,.43);
      }else if(糕){
        筒(0xffb657,x,y,z,r,.96*r,r);
        for(const l of [-1,1])筒(l<0?桃:0xfbeec4,x,y+l*.18*r,z,1.012*r,.161*r,1.012*r);
        筒(白,x,y+.49*r,z,1.035*r,.19*r,1.035*r);
        for(let j=0;j<11;j++){
          const b=j*τ/11+t;
          球(白,x+r*.89*cos(b),y+.41*r,z+r*.89*sin(b),.163*r,(.20+.11*亂(j))*r,.164*r);
          if(j%2)球(c,x+r*.65*cos(b),y+.69*r,z+r*.65*sin(b),.152*r,.21*r,.16*r);
        }
        球(紅,x,y+.78*r,z,.21*r);球(綠,x+.14*r,y+1.01*r,z,.17*r,.061*r,.067*r,0,0,.37);
      }else if(飲){
        筒(字==='奶'?白:0x2c70ae,x,y-.12*r,z,.73*r,1.43*r,.73*r,.26);
        糖紙(金,x,y+.57*r,z,.76*r,.76*r,.76*r,π/2+.26);
        糖紙(白,x+.72*r,y-.11*r,z,.39*r,.43*r,.91*r);
        球(色,x,y+.59*r,z,.704*r,.066*r,.7*r,.26);
        if(字==='啡'){
          for(let j=0;j<5;j++){const a=τ*j/5;球(白,x+.22*r*sin(a),y+(.67-.06*cos(a))*r,z+.23*cos(a)*r,.089*r,.03*r,.3*r,.26,a);}
        }else{
          筒(紅,x-.47*r,y+.96*r,z,.049*r,1.14*r,.049*r,0,0,.28);
          for(let j=0;j<10;j++){const p=餘(t*1.41+亂(j));球(白,x+.56*r*cos(j*2.4),y+(.65+p)*r,z+.46*r*sin(j*2.4),.074*r*sin(p*π));}
        }
      }else if(串){
        for(let j=0;j<5;j++)for(let f=0;f<5-j;f++){
          const u=(f-(4-j)/2)*.39;
          球(f%2?色:0xa256d2,x+u*r,y+(.61-.37*j)*r,z+sin(f*2)*.12*r,.264*r);
          球(白,x+(u-.065)*r,y+(.7-.37*j)*r,z+(.22+sin(f*2)*.12)*r,.035*r);
        }
        for(let j of [-1,1])球(綠,x+j*.27*r,y+1.04*r,z,.43*r,.21*r,.1*r,0,0,.39*j);
      }else if(蕉){
        for(let j=0;j<12;j++){
          const a=(j/11-.5)*2.34,h=.11+.126*sin(π*j/11);
          球(j===0?0x71450f:j===11?綠:金,x+1.07*r*sin(a),y+(.93-1.24*cos(a))*r,z,h*r,.23*r,h*r,0,0,a-π/2);
        }
      }else if(蔥){
        if(字==='筍')for(let j=0;j<4;j++)角(j%2?0xb7d334:色,x,y+(-.57+.35*j)*r,z,(.61-.11*j)*r,1.32*r,(.61-.11*j)*r);
        else if(字==='蒜')for(let j=0;j<7;j++)球(白,x+.41*r*cos(j*.9),y,z+.41*r*sin(j*.9),.32*r,.61*r,.29*r,0,0,.32*cos(j*.9));
        else for(let j=-1;j<=1;j++){
          筒(白,x+.21*j*r,y-.51*r,z,.112*r,.94*r,.11*r);
          筒(綠,x+.37*j*r,y+.5*r,z,.107*r,1.28*r,.12*r,0,0,-.24*j);
        }
      }else if(餃){
        球(白,x,y,z,.84*r,.46*r,.48*r);
        for(let j=0;j<7;j++){const a=j*π/6;球(0xffdb99,x+.73*r*cos(a),y+.4*r*sin(a),z,.18*r,.15*r,.11*r,0,0,a);}
      }else if(果||菜){
        const 蔔='蔔蘿參'.includes(字)||字==='菜'&&i%2,圓=字==='南',茄=字==='茄';
        if(圓)for(let j=0;j<7;j++){
          const b=j*τ/7+t;球(色,x+r*.52*cos(b),y,z+r*.52*sin(b),.46*r,.77*r,.46*r);
        }else if(蔔){
          根莖(字==='參'?0xf1bc65:0xffffff,x,y,z,r);
          for(let j=0;j<5;j++){
            const b=.45*(j-2)+.16*sin(6*t+j);
            菜葉(j%2?0x39952a:0x8ac92a,x,y+.57*r,z+.07*r*cos(j),.24*r,(1.01+.27*亂(j))*r,.08*r,0,.24*sin(j),b);
            球(0xb6dd48,x-.26*r*sin(b),y+(.57+.26*cos(b))*r,z+.072*r,.023*r,.34*r,.028*r,0,0,b);
          }
          for(let j=0;j<4;j++)球(0xc9a47d,x+邊(j)*r*.113,y-r*.24*j,z+r*(.355-.023*j),.094*r,.013*r,.03*r,0,0,.13*邊(j));
        }else if(菜&&字!=='薯'){
          for(let j=-2;j<=2;j++)球(j%2?0x67d833:0xbde463,x+.22*r*j,y,z+.22*r*cos(j*3),.42*r,.81*r,.64*r,0,0,-.33*j);
        }else{
          球(c,x,y,z,r*(茄 ? .55:.84),r*(茄?1.25:.83),.82*r,0,0,字==='薯'?1.33:.09);
          if(字==='莓')for(let j=0;j<8;j++)球(白,x+.6*r*cos(j*2.4),y+.57*r*sin(j*2.4),z+.56*r,.052*r);
          if(字==='桃')球(桃,x+.34*r,y-.07*r,z+.11*r,.67*r,.69*r,.69*r);
          if(字==='栗')球(0x682c14,x,y+.49*r,z,.84*r,.41*r,.84*r);
        }
        const h=y+(茄?1.24:.82)*r;
        if(果){
          筒(0x643422,x,h,z,.096*r,.46*r,.096*r);
          for(const l of [-1,1])球(l<0?0x228e46:綠,x+.25*l*r,h+.14*r,z,.19*r,.43*r,.11*r,.27,0,-.74*l);
        }
      }else if(湯){
        筒(0x2262a6,x,y-.27*r,z,r,.59*r,r,.18);
        糖紙(白,x,y+.06*r,z,1.04*r,1.04*r,1.04*r,π/2+.18);
        球(色,x,y+.03*r,z,.97*r,.09*r,.97*r,.18);
        for(let j=0;j<10;j++){
          const b=j*2.4+t*.51;
          if(字==='麵'){
            糖紙(0xffb429,x+.44*r*cos(b),y+.13*r,z+.43*r*sin(b),.35*r,.35*r,.35*r,1.63,.24*j);
            if(j<6)筒(0xffc54a,x+(.029*j-.17)*r,y+.48*r,z+.11*r,.026*r,.76*r,.029*r,0,0,-.069);
            if(j<2)筒(0x952e11,x+.52*r,y+(.86+.11*j)*r,z+.13*r,.038*r,1.64*r,.04*r,0,0,-1.37);
          }
          else 球(j%3?白:綠,x+.62*r*cos(b),y+(.18-.13*sin(b))*r,z+.62*r*sin(b),.18*r,.12*r,.14*r,0,b);
        }
      }else if(盤){
        筒(白,x,y,z,1.41*r,.11*r,1.41*r);
        糖紙(金,x,y+.06*r,z,1.31*r,1.31*r,1.31*r,π/2);
        for(let j=0;j<6;j++){
          const b=j*2.4;
          球(j%2?綠:i%2?紅:金,x+.63*r*cos(b),y+.21*r,z+.63*r*sin(b),.4*r,.34*r,.33*r);
        }
        球(白,x,y+.4*r,z,.6*r,.44*r,.6*r);
      }else if(物==='餅'){
        筒(c,x,y,z,r,.38*r,r,.41,a);
        for(let j=0;j<7;j++){
          const b=j*τ/7+a;球(字==='鬆'?金:0x6b351b,x+.61*r*sin(b),y+.23*r-.25*r*cos(b),z+.56*r*cos(b),.113*r);
        }
      }else if(物==='粽'){
        角(0x4f923b,x,y,z,.93*r,1.54*r,.93*r,0,a);
        糖紙(白,x,y-.31*r,z,.717*r,.717*r,.717*r,π/2);
      }else if(物==='丁')方(c,x,y,z,1.41*r,1.35*r,1.33*r,a,t);
      else if(物==='蛋'){
        球(白,x,y,z,r,.19*r,.87*r,.4);球(金,x,y+.21*r,z+.12*r,.44*r,.36*r,.44*r);
      }else if(物==='筒'){
        角(0xd18b42,x,y-.46*r,z,.62*r,1.54*r,.62*r,π);
        for(let j=0;j<3;j++)球([白,桃,0x754028][j],x,y+(.28+j*.47)*r,z,.63*r,.44*r,.63*r);
      }else{
        const b=物==='米' ? .46:字==='腸' ? .31:.76;
        球(c,x,y,z,r,b*r,b*r,.2,t,物==='米'?a:0);
        if(物==='包')for(let j=-1;j<=1;j++)球(字==='包'?白:0xecbe84,x+r*j*.43,y+.37*r,z+.49*r,.064*r,.31*r,.074*r,-.37,0,.51);
      }
      if(i<16&&字!=='菜')暈(c,x,y,z-r*.61,(字==='蔔'?2.27:湯?1.61:3.41)*r);
    }
    香(開*(湯?.34:.56),(i,u,v)=>{
      const a=u*9+3*t+1.57*i;
      if(果||糖)return [(1-u*.68)*1.84*cos(a),1.94-u*3+.08*v,.3+.92*sin(a)];
      return [邊(i)*(.46+.32*(i>>1)+.16*sin(a))+(v-.5)*.15,.3+u*1.94,.04+.13*sin(a)];
    });
    if(魔){
      const {手,尖}=台.cam.userData||{};
      if(手&&尖)杖.copy(尖.position).applyMatrix4(手.matrix).sub(new T.Vector3(0,-.44*根.scale.x,-1.52)).divideScalar(根.scale.x);
      else 杖.set(.55,.17,2.45);
    }
    const 路=(i,u,v)=>{
      const a=i*π/2+u*6+向*t*3.42,r=(.57+.42*sin(π*u)+v*.089)*(魔?1-u:1.23-.47*u);
      return [cos(a)*r+u*(魔?杖.x:0),.19+sin(a)*r+u*(魔?杖.y-.19:0),u*(魔?杖.z:1.9)];
    };
    流(盛*(魔?1:.56),(i,u,v)=>路(i,滑(.7,1.25,t)*u,v));
    if(魔)暈(0x4d95ff,杖.x,杖.y,杖.z,1.08*盛);
    else if(盛){
      印(0xffffff,0,.23,.31,盛*(盾?2.73:1.39+.11*sin(t*13)));
      for(let i=0;i<6;i++){
        const a=i*τ/6+t*向,r=盾?1.58:1.31;
        印(0xffffff,r*cos(a),.16+r*sin(a),.09,.33*盛,.33*盛,.33*盛,0,0,.23*cos(a));
      }
    }
    框.material.uniforms.gain.value=盛*.52;框.visible=盛>0;
    星(入*退,(i,u,v)=>{
      const q=滑(.63+u*.48,1.36+u*.51,t),a=τ*v+向*t*1.57;
      const [x,y,z]=路(i,q,v);
      return [x+(1-q)*1.53*cos(a),y+(1-q)*(1.62-3.08*餘(u+t*.47)),z+.12*v,.38+sin(q*π)*1.51];
    });
  };
}
const 補心={益:'心'},回魔={益:'魔'},護體={益:'盾'};
登記('食物',食物,[
  ['糖','糖','飛',8,金,回魔],['繽','糖','雨',14,桃,回魔],['糕','糕','香',1,紅,補心],
  ['淇','筒','香',2,桃,回魔],['餅派','餅','飛',3,[金,0xfcaf68],補心],['酥鬆','餅','彈',5,[0xd27f36,0xffaf42],補心],
  ['煎蛋','蛋','香',2,金,護體],['包麥','包','香',3,[0xda8b39,0xfb9d2b],補心],['饅','包','疊',6,白,補心],
  ['豆','米','雨',20,綠,護體],['黍糧','米','雨',18,[金,白],補心],['丸腸肉','丸','彈',4,[白,0xc7432a,0x9c3621],護體],['酪','丁','彈',4,金,護體],
  ['南','果','香',3,0xf4820e,護體],['桃枇','果','香',3,[桃,金],回魔],['莓番李','果','飛',5,[紅,0xef3512,0x9b57d2],回魔],
  ['餞栗','果','雨',5,[桃,0xc0802c],護體],['茄','果','香',3,0x8724bd,護體],
  ['菜蔬','菜','滾',4,[綠,0x9aca11],護體],['薯','菜','滾',4,0xad3548,補心],['蔔','菜','拔',1,白,護體],['蘿','菜','彈',3,白,護體],
  ['粽','粽','飛',4,綠,補心],['饈飧齋餐食餵','盤','繞',3,[金,紅,綠],補心],
  ['湯羹粥','碗','香',1,[金,0xff8833,白],補心],['麵飩咖穀','碗','香',1,[金,白,0xd56815,0xffdf84],補心],
  ['甜蜜嚐','糖','雨',6,[紅,金,桃],回魔],['葡萄','葡','香',1,[0x833fc8,0xba38dd],回魔],['蕉','蕉','香',1,金,回魔],
  ['橘汁飲啡椰','飲','香',1,[0xff8800,0xed3037,青,0x763c17,白],回魔],['餃','餃','彈',4,白,補心],
  ['奶薑','飲','香',1,[白,0xff9025],護體],['蒜蔥筍','蔥','香',3,[白,綠,0xcb9050],護體],
  ['參','菜','拔',1,金,護體],['鮮養','盤','繞',3,[紅,青],護體]
]);

/* 林木。樹幹沿著同一支點傾倒，分枝、樹冠和果實都跟著轉；竹節依次長出。 */
function 林木({T,批,帶,星塵,柔光,高},{物,式,數,色,向,字,尺}){
  const 竹=物==='竹',根=物==='根',果=物==='果',木=物==='木',柳=物==='柳',枝=物==='枝';
  const g=new T.CylinderGeometry(.66,1,1,13,5),p=g.attributes.position,C=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),u=Math.atan2(x,z),r=1+.061*sin(4*u+8*y)+.064*cos(17*u);
    const m=abs(y)>.49?.99:.58+.14*sin(u*9+y)+.27*sin(4*u+2*y);
    C.push(m,m,m);p.setXYZ(i,x*r,y,z*r);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();
  const 冠=new T.IcosahedronGeometry(1,6),v=冠.attributes.position;
  for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),r=1+.14*sin(13*x+6*y)*cos(11*z)+.1*cos(8*y+3*z);v.setXYZ(i,x*r,y*r,z*r);}
  冠.computeVertexNormals();
  const 幹=批(g,86),團=批(冠,45),葉=批(new T.SphereGeometry(1,9,6),79),光=柔光(18);
  const 星=星塵(45,[白,綠,色]),條=帶(根||柳?10:3,34,根?[[0x512914,1],[0xc48839,1],[0x693716,1]]:柳?[[0x146038,1],[綠,1],[0x225629,1]]:光帶(綠),!根&&!柳);
  const n=竹?min(9,數):枝?min(8,數):min(5,數);
  return (t,入,退,d)=>{
    const 進=滑(.11,.83,t),開=入*退,倒=式==='倒',圍=式==='圍',落=式==='落';
    const 蔓=(i,u,w)=>{
      const a=向*(i*2.4+u*4+t),r=(2.66-1.54*進)*(.74+.26*u)+w*(根?.32:.1)*(1-.56*u);
      if(柳)return [向*1.41+.88*cos(i*2.4)-向*(.39+進)*u+.39*sin(3*u+t*6+i)+.077*w,3.32-u*2.87*開,.63+sin(i*2.4)];
      return [r*cos(a),.05+開*2.6*u+.13*sin(6*a)*u+.083*w,r*sin(a)];
    };
    條(開*(根||柳?1:.47),(i,u,w)=>蔓(i,u*滑(.04,.74,t),w));
    if(根||柳)for(let i=0;i<43;i++){
      const [x,y,z]=蔓(i%10,i/44*滑(.04,.74,t),.51),a=t*4+i;
      葉(i%3?綠:青,x,y,z,.061*開,.16*開,.039*開,.2,a,.73*sin(a));
    }
    if(!根)for(let i=0;i<n;i++){
      const q=i/n,a=τ*q+向*.48,k=滑(q*.35,(倒?.39:.72)+q*.33,t)*退;
      let x=圍?(2.38-.87*進)*cos(a):n===1?向*(倒?2.42:柳?1.41:.46):(q*2-1+1/n)*2.77;
      let y=0,z=圍?1.54*sin(a):.48+.39*sin(i*2.4);
      if(木||枝){
        const 倒木=式==='滾',樁=式==='立',長=枝?1.71:樁?1.47:3.38,r=枝?.087:.38;
        const b=樁?0:π*.5+(枝?sin(t*4+i):.12*sin(a));
        x=樁?1.47*向:x*(1-.71*進);y=倒木?r:樁?.73:高+(1-進)*2.78-.82*滑(0,.77,d)+.44*sin(i*2.4);
        z=樁?.36:倒木?3.1-4.6*滑(.1,1.38,t):.94-q;
        幹(0xbe813d,x,y,z,r*k,長*k,r*k,0,t*.66,b);
        for(let j=-1;j<=1;j++){
          const h=j*.44*長*k;
          if(枝)幹(0xb5743c,x-h*sin(b),y+h*cos(b),z,.045*k,.62*k,.041*k,0,0,b+1.04);
          else 幹(金,x-h*sin(b),y+h*cos(b),z,r*1.09*k,.066*k,r*1.09*k,0,t*.66,b);
        }
        continue;
      }
      if(竹){
        const h=(式==='筍'?1.22:3.15+.51*sin(4*i))*k,竹圍=圍||式==='籬';
        if(!圍)z+=2.21*(1-進);
        const 粗=式==='筍'?.35:竹圍?.13:.093;
        for(let j=0;j<4;j++){
          const r=k*粗*(式==='筍'?1-.23*j:1);
          幹(j%2?色:0x86c824,x,h*(j+.5)/4,z,r,h*.272,r);
          幹(0xe1e444,x,h*(j+1)/4,z,1.14*r,.05*k,1.14*r);
        }
        for(let j=0;j<5;j++)葉(j%2?綠:色,x+.18*邊(j),h*(.57+.082*j),z,.078*k,.41*k,.037*k,.25,j,.96*邊(j));
        continue;
      }
      const b=倒?向*(滑(.3,.83,t)*.86+.59*滑(.89,1.54,t)):向*.14*sin(t*3+i);
      const h=k*尺*(倒?3.27:n>2?1.78+.45*sin(i+2):2.6)*(式==='高'?1.29:1);
      const 軸=(u,v)=>[x+v*cos(b)-u*h*sin(b),y+v*sin(b)+u*h*cos(b)];
      const [X,Y]=軸(.49,0),r=(n>2?.19:.31)*k;
      幹(0xb87840,X,Y,z,r,h,r,0,0,b);
      for(let j=0;j<5;j++){
        const a=2.4*j,寬=n>2?.58:.85,偏=.74*sin(a)*k,深=z+.55*cos(a)*k;
        const [sx,sy]=軸(.65+j*.045,偏*.53),[cx,cy]=軸(.81+j*.052,偏);
        幹(0xa76532,sx,sy,深,.114*k,.97*k,.098*k,0,0,b-.94*sin(a));
        const m=寬*k*滑(式==='芽'?.52:.06,倒?.42:.8,t)*(1+.17*sin(a+t))*(倒?.81:1);
        團(j%3?果?0x5cbb30:色:0x328c38,cx,cy,深,m,.78*m,m);
        if(n===1&&!柳)for(let l=0;l<12;l++){
          const A=l*2.4+j,R=.87*m*(.64+.43*亂(l+j));
          葉([0xc3e241,綠,0x4ba523,0x218935][l%4],cx+R*cos(A),cy+.86*R*sin(A),深+.64*m,.11*m,.21*m,.065*m,.38,0,A+t);
        }
        if(j<3)光(綠,cx,cy,深-.48,m*1.32);
        if(果){
          const p=落?滑(.67+.058*j,1.32+.09*j,t):0;
          葉(j%2&&字==='嫁'?金:色,cx*(1-p),cy-.24-p*(cy-.65),深+.65,m*.32,m*.34,m*.32);
        }
      }
    }
    星(開,(i,u,v)=>{const a=i*2.4+t;return [(1.32+u)*cos(a),3.3*餘(v+.68*t),1.71*sin(a),.81];});
  };
}
登記('林木',林木,[
  ['樹伐','樹','倒',1,[0x63c534,0xfab232]],['學棵喬檳茁拔','樹','高',1,[綠,0x22a85a,0x7aca34]],
  ['生甦活娑朽枯衰','樹','芽',2,[綠,青,0xb5ca19]],['庇倚菩蔭','樹','蔭',2,[0x309c3b,0x77cb28]],
  ['叢寂植蔚芬鬱禿茂楊','樹','圍',4,[0x47bd16,0x006e47,0xaac323,0x2bb998]],
  ['栽嫁實纍','果','結',1,[紅,桃,金,0xec5122]],['蒂摘熟橡碩掉豐','果','落',2,[金,紅,桃,0xac7424]],
  ['根柢虯','根','纏',1,[綠,金,青]],['榕柳垂絮','柳','掃',1,[綠,0xb9dd38,青,白]],
  ['竹胸節剌','竹','推',6,[0x259739,0x6ab833]],
  ['笆園寨籬編荊欄','竹','圍',8,[0x46953b,0xc08733,0xc38127]],
  ['幹材','木','滾',1,金],['棟梁','木','落',1,綠],['株樁替','木','立',1,金],['枝支椏折','枝','落',6,0xb0d226]
]);

/* 飛鳥。翼根、初級飛羽與尾羽各有轉軸；水鳥用長頸、扁喙，雛鳥帶碎蛋殼。 */
function 飛鳥({T,批,帶,星塵,柔光,高,台},{物,式,數,色,向,字,尺}){
  const 孔=物==='孔雀',翼=物==='翼',羽=物==='羽',雞=物==='雞',鳳=物==='鳳',鷹=物==='鷹',雛=式==='破';
  const n=羽?min(22,數):min(4,數),白鳥=物==='水鳥',列=式==='列';
  const 球=批(new T.SphereGeometry(1,14,9),100),喙=批(new T.ConeGeometry(1,1,12),12);
  const 羽形=new T.SphereGeometry(1,12,10),位=羽形.attributes.position;
  for(let i=0;i<位.count;i++){
    const y=(位.getY(i)+1)/2;
    位.setXYZ(i,位.getX(i)*(.63+.52*y),y,位.getZ(i)+1.64*y*y);
  }
  羽形.computeVertexNormals();
  const 翎=批(羽形,65),星=星塵(44,[白,金,色]),光=柔光(12);
  const 尾=帶(鳳?7:3,37,光帶(鳳?金:色)),殼=雛&&批(new T.SphereGeometry(1,20,10,0,τ,π*.51,π*.49),3);
  const 小=台.cam.aspect<1?.82:1;
  return (t,入,退,d)=>{
    const 開=入*退,進=滑(.04,.82,t),出=滑(.97,1.92,t);
    for(let i=0;i<n;i++){
      const q=i/n,a=i*2.4+向*t*2.7,k=滑(q*.28,.82+q*.2,t),p=餘(q+t*.73);
      let x=向*(-2.75+2.68*k+2.44*出),y=高+.26*sin(7*t+i),z=.87;
      if(羽){
        const h=式==='射'?k:進;
        if(式==='排'){x=邊(i)*(.62+1.28*(1-h));y=.24+3.09*q;z=2.13-1.32*h;}
        else if(式==='射'){x=cos(a)*(2.5-2*k);z=2.37-2.28*k;y=高+sin(a)*(1.71-k);}
        else{x=2*cos(a);y=.3+p*2.85;z=1.46*sin(a);}
        翎(i%2?色:白,x,y,z,.16*開,.81*開,.039*開,.27,0,式==='排'?邊(i)*1.06:a);
        continue;
      }
      if(鷹||白鳥){y+=2.42*(1-k)+1.97*出;z=1.82-.98*k;}
      if(孔||雞||翼){x=向*.52*(1-k);y=高*.74+.21*sin(i+t*7);z=2.65-1.57*k;}
      if(列){x=向*(2.72-2.68*k-2.2*出)+邊(i)*Math.ceil(i/2)*1.21;y+=.36*Math.ceil(i/2);z-=.38*i;}
      else if(n>1){x=(2.28-.97*k)*cos(i*τ/n+t*向*2.9);z=.54+1.52*sin(i*τ/n+t*向*2.9);y+=.61*sin(a);}
      if(式==='跳')y=.65+.54*abs(sin(i+t*7.81));
      if(式==='轉'){y+=1.25*sin(t*4);x=1.82*cos(t*4);}
      const r=開*尺*小*(n===1?(孔?.83:翼?.96:.92):n===2?.69:.46),w=sin(t*11+i),b=孔?.18:翼?1.2:鷹?1.13:.85;
      const 塗=(c,u,v,f,l,h=l,d=l,rx=0,ry=0,rz=0)=>球(c,x+u*r,y+v*r,z+f*r,l*r,h*r,d*r,rx,ry,rz);
      if(孔)for(let j=0;j<13;j++){
        const a=(j-6)*.249*進,h=2.42+.1*sin(j+t*6);
        翎(j%2?0x008775:0x00afa3,x,y-.38*r,z-.36*r,.329*r,h*r,.057*r,-.14,0,-a);
        const u=1.96*sin(a),v=1.96*cos(a)-.39;
        for(let l=0;l<3;l++)塗([金,0x01a2dc,0x132178][l],u,v,-.31+l*.054,.215-.05*l,.29-.061*l,.07,0,0,-a);
      }
      for(const s of [-1,1]){
        const m=翼?8:n>2?4:6;
        for(let j=0;j<m;j++){
          const u=j/m,角=s*(1.13+.94*u+.53*w*(1-.52*u));
          翎(j%2?色:鳳?金:鷹?0x503c32:白,x+s*.28*r,y+.04*r,z-.08*r,.197*r,(.39+b*(1.62-u))*r,.074*r,.18,0,角);
        }
      }
      if(翼)continue;
      const L=白鳥&&字!=='鴨'?1.12:孔?.92:雞?.53:.4,H=.43+L*.63;
      塗(色,0,0,0,.55,.62,.58);塗(鷹?0xe3bf7a:白,0,-.09,.26,.44,.49,.38);
      塗(色,0,H*.5,.26,.265,H*.59,.24);
      塗(鷹?白:色,0,H,.29,.457,.44,.42);
      if(雞&&!雛)for(let j=-1;j<2;j++)塗(紅,j*.16,H+.39,.26,.108,.21-.06*abs(j),.135);
      for(let s of [-1,1]){
        塗(0x14152b,s*.192,H+.04,.67,.071,.094,.046);
        塗(0xffffff,s*.192-.011,H+.07,.712,.023);
        塗(0xff8e1d,s*.223,-.55+.093*s*w,.23,.146,.089,.24);
      }
      if(雞||字==='鴨')塗(0xff8b11,0,H-.078,.781,.209,.087,.213);
      else 喙(金,x,y+r*(H-.089),z+.82*r,.132*r,(白鳥?.93:.48)*r,.11*r,π/2+.21);
      if(雛)殼(白,x,y-.18*r,z,.79*r,.68*r,.75*r,0,0,w*.2);
      光(鳳?金:色,x,y,z-.37*r,1.94*r);
    }
    尾(開*(鳳?.86:.36),(i,u,v)=>{
      const a=i*2.4+t*向+u*τ,r=1.74-.72*u+.17*v;
      if(鳳)return [向*(-2.75+2.68*進+2.44*出-3.53*u),高+u*(.94*sin(6*u+4*t)+.26*(i-3))+.17*v,.62-u*.39];
      return [r*cos(a),.24+2.13*u+.1*v,r*sin(a)];
    });
    星(開,(i,u,v)=>{const a=τ*v+t*向;return [(1+u)*cos(a),.43+2.51*餘(t*.8+u),1.87*sin(a),.82];});
  };
}
登記('飛鳥',飛鳥,[
  ['雛','雞','破',1,0xffd62e],['產啼公咯母酉驕呆','雞','跳',1,[白,紅,金,0x974426]],
  ['鵝鴨醜鷸鷺鷥閑鴕','水鳥','掠',1,[白,金,白,0x998578]],['企','水鳥','跳',3,0x17264b],
  ['啄俯瞰蒼隼鷹鵰','鷹','俯',1,[0x724127,0x97502c,0x593541]],['鷂','鷹','轉',1,0x914630],
  ['乙燕銜候遷尬喳','群','列',3,[0x394c71,0x13274f,0x33437f]],['依笨啾鴉鴒鷓鵲','群','繞',2,[0x379bdd,0xe2aa46,0xb37a39,0x282637]],
  ['婉曉鶯鵡鵑鷗爰翱鳴鴿','群','掠',1,[金,青,0xffdf1c,綠,桃,白]],
  ['非','羽','排',14,0x9eccff],['千雀','羽','射',20,[青,0x119f54]],['搔飄鴆','羽','轉',15,[白,青,紫]],
  ['于凰鳳鸞','鳳','飛',1,[紅,金,0xff4f11,青]],['孔屏','孔雀','開',1,[藍,0x139481]],
  ['張展振護騫','翼','拍',1,[金,白,藍,白,青]]
]);

/* 守衛。光盾以倒角勾邊，玩具衛兵整隊前進，光劍交叉時在交點亮起星芒。 */
function 守衛({T,高,批,帶,星塵,柔光,台},{物,式,字,數,色,向,尺}){
  const 盾=物==='盾',兵=物==='兵',箭=物==='箭',槌=物==='槌',斧=物==='斧',罩=物==='罩',劍=物==='劍';
  const 形=new T.Shape();
  if(罩){
    形.absarc(0,0,1,0,τ,false);
  }else if(盾||兵){
    形.moveTo(0,1.07);形.quadraticCurveTo(.44,.84,.86,.81);形.bezierCurveTo(.86,-.15,.77,-.68,0,-1.08);
    形.bezierCurveTo(-.77,-.68,-.86,-.15,-.86,.81);形.quadraticCurveTo(-.44,.84,0,1.07);
  }else if(斧){
    形.moveTo(-.34,.85);形.quadraticCurveTo(.26,.56,1.09,1.23);形.quadraticCurveTo(1.47,.49,1.02,-.28);
    形.quadraticCurveTo(.51,.26,-.34,.12);
  }else{
    形.moveTo(0,1.64);形.lineTo(-.214,.97);形.lineTo(-.14,-.47);形.lineTo(0,-.66);形.lineTo(.14,-.47);形.lineTo(.214,.97);
  }
  形.closePath();
  const 鎧=批(new T.ExtrudeGeometry(形,{depth:.12,bevelThickness:.048,bevelSize:.039,bevelSegments:2,curveSegments:8}),35);
  const 球=批(new T.SphereGeometry(1,13,9),92),柄=批(new T.CylinderGeometry(1,1,1,14),59);
  const 尖=批(new T.OctahedronGeometry(1),96),光=柔光(28),星=星塵(49,[金,白,色]);
  if(罩){
    鎧.物.material.dispose();
    鎧.物.material=new T.MeshBasicMaterial({transparent:true,opacity:.19,depthWrite:false});
  }
  const 弦=帶(箭?2:3,42,箭?[[金,.25],[0xa65b20,1],[白,1],[金,.88],[金,.24]]:光帶(色),!箭);
  const n=兵?min(5,數):盾?min(5,數):箭?min(20,數):min(3,數),窄=台.cam.aspect<1?.81:1;
  return (t,入,退,d)=>{
    const 進=滑(.21,.83,t),開=入*退,突=滑(.48,.82,t),回=滑(.93,1.82,t);
    for(let i=0;i<n;i++){
      const q=i/n,s=向*邊(i),a=τ*q+t*向*2.7,k=滑(q*.23,.81+q*.24,t),列=(i-(n-1)/2);
      let x=向*(1-進)*1.48,y=高,z=2.49-1.64*進;
      const r=尺*開*(n===1?1.05:n===2?.83:n<=5?.57:.44)*窄;
      if(盾||兵||罩){
        if(n>1){x=列*1.11*窄;y=兵?.86:高+.36*sin(a);z=2.51-2.47*k+.32*cos(a);}
        if(兵){
          y+=.071*cos(14*t+i);
          const 頭=y+.71*r,鋼=字==='俑'?0xc57445:0x7483a1;
          for(let j of [-1,1]){
            球(鋼,x+j*.27*r,y-.74*r,z+j*.24*r*sin(14*t+i),.23*r,.41*r,.31*r);
            球(金,x+j*.57*r,y+.06*r,z,.27*r);
          }
          球(鋼,x,y,z,.57*r,.74*r,.49*r);
          球(鋼,x,頭,z,.61*r,.65*r,.61*r);
          球(0x19223d,x,頭,z+.39*r,.54*r,.21*r,.29*r);
          for(const j of [-1,1])球(青,x+j*.18*r,頭,z+.662*r,.048*r,.103*r,.042*r);
          球(紅,x,頭+.7*r,z,.107*r,.29*r,.5*r,.64);
          柄(金,x,頭,z+.66*r,.069*r,.76*r,.051*r);
          柄(0x63402c,x-.76*r,y+.08*r,z,.057*r,2.72*r,.057*r);
          尖(白,x-.76*r,y+1.61*r,z,.15*r,.41*r,.15*r);
          z+=.71*r;y-=.17*r;
        }
        const m=r*(兵?.65:罩?1.41:1.22),b=向*(1-進)*1.04+.11*sin(a);
        for(let j=0;j<3;j++){
          const h=(1-j*.092)*m,u=.117*j*m;
          鎧(j===0?0xcc7821:j===1?0xffcf50:色,x+u*sin(b),y,z+u*cos(b),h,h,m,0,b);
        }
        const 位=(u,v)=>[x+m*(u*cos(b)+.49*sin(b)),y+v*m,z+m*(.49*cos(b)-u*sin(b))];
        for(const j of [-1,1])尖(金,...位(0,.041),.08*m,.61*m,.074*m,0,b,.8*j);
        尖(字==='貴'?桃:青,...位(0,.037),.19*m,.37*m,.14*m,0,b);
        if(!兵)for(let j=0;j<8;j++)球(白,...位(.55*cos(j*π/4),.62*sin(j*π/4)),.052*m);
        光(金,...位(0,.12),1.17*m);
      }else if(箭){
        const 大=n===1?1:.51,程=滑(.4+.22*q,.81+.24*q,t);
        x=向*(-2.03+2.08*程+2.38*回);y=高+(q-.5+.5/n)*3.25*(1-.59*程);z=1.29-.44*程;
        柄(白,x,y,z,.047*大*開,1.99*大*開,.046*大*開,0,0,π/2);
        尖(色,x+向*.96*大*開,y,z,.49*大*開,.19*大*開,.12*大*開);
        for(let j of [-1,1])尖(金,x-向*.83*大*開,y+.117*j*大*開,z,.34*大*開,.11*大*開,.081*大*開,0,0,-向*j*.47);
        光(色,x+.79*向*大,y,z,.87*大*開);
      }else{
        const b=式==='交'?s*(1.67-.91*突):式==='轉'?向*t*4.52:向*(2.19+.96*突);
        x=(n>1?s:向)*(1-突)*2.24;y=高+(式==='交'?.23:1.83)*(1-突)+.28*回;z=1.06+.24*i;
        const 放=(u,h)=>[x+r*(u*cos(b)-h*sin(b)),y+r*(u*sin(b)+h*cos(b)),z];
        if(槌){
          柄(色,...放(0,.65),.49*r,1.52*r,.49*r,0,0,b+π/2);
          for(let j of [-1,1])柄(金,...放(j*.63,.65),.54*r,.12*r,.54*r,0,0,b+π/2);
        }else{
          鎧(色,...放(0,0),r,r,r,0,0,b);
          if(劍)尖(白,...放(0,.48),.055*r,1.08*r,.27*r,0,0,b);
        }
        柄(0x693029,...放(0,槌||斧?-.46:-.93),.091*r,(槌||斧?2.09:.84)*r,.091*r,0,0,b);
        柄(金,...放(0,-.55),.103*r,(斧||槌?.24:1.05)*r,.11*r,0,0,b+π/2);
        尖(金,...放(0,-1.37),.161*r,.211*r,.17*r,0,0,b);
        光(色,...放(0,.58),1.91*r);
      }
    }
    弦(開*(箭?1-.85*回:.78),(i,u,v)=>{
      if(箭){
        const 彎=i===0?.89*sin(u*π)+.17*v:-(1-abs(u*2-1))*.73*(1-突)+.049*v;
        return [向*窄*(-2.12+彎),高+(u-.5)*3.36*開,.89];
      }
      const a=τ*u+向*t+i*2.09,r=1.34+.21*v+.28*sin(3*a+t)+.43*回;
      return [r*cos(a),高+.84*sin(a*2)+.12*v,r*sin(a)];
    });
    星(開,(i,u,v)=>{const a=i*2.4+t*.83,p=餘(v+t*.69);return [cos(a)*(1+u),.17+3.41*p,sin(a)*1.64,1-p];});
  };
}
登記('守衛',守衛,[
  ['盾我貴免堅持樸蛀衛遵韌饒捍犧干','盾','推',1,[金,0x2947ae,紫,綠,0x3a5990,紅,0x8c4321]],
  ['防','盾','列',5,0x9e5731],['保罩疫身麟德承災佑','罩','推',1,[藍,青,金]],
  ['盔甲士戴責賁乃','兵','步',1,[藍,青,金,紫]],['隊兵軍伍侯俑偶型廷役征從曹陣魏','兵','列',3,[藍,紅,金,紫]],
  ['弓僅導弦疾離矢澈中','箭','射',1,[金,青,藍,白]],['廿','箭','齊',20,金],['箭連','箭','齊',8,[金,青]],
  ['銳矛將佩匕執憑段獻鈍鋒','劍','落',1,[0x70d4ff,白,0x956aff]],
  ['交侶鏗鏘','劍','交',2,[青,金,白,藍]],['耍揮斬斷霍','劍','轉',1,[白,藍,青]],
  ['敲判鎚槌','槌','落',1,[0x845630,0x944823,藍,0x755039]],['柄闢吳','斧','轉',1,[白,青,金]]
]);

/* 廚房。攻擊的主體是杯盤、鍋具和蒸氣；盤中的東西跟著容器移動，不能當作回復道具。 */
function 廚房({T,批,帶,星塵,柔光,高,台},{字,物,式,數,色,向,尺}){
  const 罐=物==='罐',機=字==='廠',杯=物==='杯',盤=物==='盤',鍋=物==='鍋',筷=物==='筷',桶=物==='桶';
  const 碰=式==='碰',倒=式==='倒',蓋=式==='蓋',炒=式==='炒',水=倒||碰||桶;
  const 球=批(new T.SphereGeometry(1,13,9),98),筒=批(new T.CylinderGeometry(.95,.84,1,22),53);
  const 圈=批(new T.TorusGeometry(1,.088,6,32),34),方=批(new T.BoxGeometry(),14);
  const 霧=柔光(22),星=星塵(49,[色,白,金]);
  const 香=帶(水?7:5,33,水?[[色,0],[色,.81],[0xbeffff,1],[色,.74],[色,0]]:光帶(炒?金:0xffcb94));
  const n=碰?2:盤?min(6,數):1,小=台.cam.aspect<1?.81:1;
  const 色盤=[紅,綠,金,桃,0x39ddeb,0x9e67ff];
  const 瓶=罐&&批(new T.LatheGeometry([[.5,-.61],[.72,-.57],[.77,-.46],[.81,.35],[.71,.56],[.56,.67],[.56,.79]].map(p=>new T.Vector2(...p)),26),1,true);
  if(瓶){瓶.物.material.blending=T.NormalBlending;瓶.物.material.opacity=.21;瓶.物.material.depthWrite=false;}
  return (t,入,退,d)=>{
    const 開=入*退,進=滑(.08,.81,t),出=滑(.91,1.67,t),躍=sin(π*進);
    if(筷)for(const s of [-1,1]){
      const a=s*(.49-.32*進),x=s*(2.73-1.89*進);
      筒(0xb14428,x,高+.31,.89,.108*開,3.67*開,.091*開,0,0,-a);
      for(let j=0;j<3;j++)筒(金,x+(1.33+.16*j)*sin(a)*開,高+.31+(1.33+.16*j)*cos(a)*開,.89,.114*開,.081*開,.112*開,0,0,-a);
    }
    else if(罐){
      const x=(1-進)*向*1.84,y=高-.19,z=1.21,k=開*尺;
      瓶(0x87eaff,x,y,z,k);
      筒(機?紅:色,x,y-.74*k,z,.84*k,.42*k,.84*k);
      筒(機?紅:色,x,y+(.82+.61*進)*k,z,.69*k,.19*k,.69*k,0,0,.31*進);
      球(金,x,y+(1+.61*進)*k,z,.137*k);
      for(const j of [-1,1])圈(金,x,y+j*.62*k,z,.67*k,.67*k,.67*k,π/2);
      if(機){
        筒(0x3a344f,x,y-1.04*k,z,.65*k,.25*k,.68*k);
        方(0x453048,x,y-.76*k,z+.684*k,.58*k,.29*k,.11*k);
        for(let i=0;i<7;i++){const a=τ*i/7+t*3;球(金,x+.84*k,y+.26*k*sin(a),z+.23*k*cos(a),.12*k);}
        球(紅,x+.81*k,y,z,.25*k);
      }
      for(let i=0;i<min(27,數+14);i++){
        const a=i*2.4+t,p=餘(t*.77+亂(i)),b=.056+.116*亂(i+4),r=k*b;
        const u=i<14?.55*k:(.42+1.61*進*p)*k,高低=i<14?-.46+.81*亂(i+6):.33+進*(1.37*sin(p*π)-p*.86);
        球(色盤[i%6],x+u*cos(a),y+k*高低,z+u*sin(a),r);
      }
    }else for(let i=0;i<n;i++){
      const s=邊(i)*向,a=向*t*2.28+τ*i/n,單=n===1;
      let x=單?向*1.97*(1-進):(2.39-.84*進)*cos(a)*小,y=高-.36+.38*sin(a),z=單?1.03:1.51*sin(a)+.48;
      const r=開*尺*(單?1:碰?.83:.64),b=倒?-向*1.08*進:炒?.43*sin(t*9):.091*sin(3*t+i);
      if(碰){x=s*(2.21-1.26*進+.53*出);y=高;z=.96;}
      if(倒){x=向*1.34;y=高+1.07;}
      if(蓋){y=高+1.78*(1-進)+.73;x=0;}
      const 置=(u,v,w=0)=>[x+r*(u*cos(b)-v*sin(b)),y+r*(u*sin(b)+v*cos(b)),z+w*r];
      if(盤){
        const m=蓋?1.5:1;
        筒(0xd1e2ec,x,y,z,1.21*m*r,.108*r,1.21*m*r,.16,0,b);
        圈(色,x,y+.085*r,z,1.13*m*r,1.13*m*r,1.13*m*r,π/2+.16,0,b);
        if(!蓋)for(let j=0;j<8;j++){
          const A=j*2.4+t*.5;
          球(字==='素'||字==='康'?j%2?綠:白:色盤[j%3],...置(.61*cos(A),.21-.093*sin(A),.59*sin(A)),.24*r,.23*r,.19*r);
        }
        if(!蓋)球(白,x,y+.2*r,z,.5*r,.41*r,.5*r);
      }else if(杯||桶){
        const 底色=桶?0x9c5a29:0xd6ecff;
        筒(底色,x,y,z,.842*r,1.34*r,.842*r,.23,0,b);
        for(let j of [-1,1])圈(金,...置(0,.64*j),(.79+.04*j)*r,(.79+.04*j)*r,.6*r,π/2+.19,b);
        球(色,...置(0,.7),.744*r,.081*r,.74*r,.23,0,b);
        if(杯)圈(底色,...置(單?向*.78:s*.78,0),.39*r,.44*r,.9*r,0,0,b);
        else 圈(0x65778b,...置(0,.53),.78*r,.81*r,.78*r);

      }else if(鍋){
        const dark=0x293649;
        球(dark,x,y,z,1.19*r,.59*r,1.08*r,.19,0,b);
        圈(0x94acc9,...置(0,.26),1.14*r,1.11*r,1.09*r,π/2+.19,b);
        球(蓋?0x72798b:色,...置(0,.31),1.04*r,(蓋?.43:.29)*r,.99*r,.19,0,b);
        if(蓋)球(0x6c3220,...置(0,.84),.22*r,.13*r,.22*r);
        else{
          for(let j=0;j<10;j++){
            const a=j*2.4+t,p=餘(亂(j)+t*.83),q=sin(π*p);
            if(字==='腐')方(白,...置(.61*cos(a),.58+q*.33,.61*sin(a)),.32*r,.29*r,.32*r,a,0,b);
            else 球(炒?色盤[j%3]:白,...置(.61*cos(a),.51+q*(炒?.88:.23),.61*sin(a)),.14*r,.14*r,.16*r);
          }
          if(炒||字==='拌'){
            const a=向*(.82+.41*sin(7*t));
            筒(0x84542a,...置(-1.01*sin(a),.51+cos(a),.13),.088*r,1.83*r,.082*r,0,0,a+b);
            方(0xb8c9db,...置(-.21*sin(a),.51+.21*cos(a),.13),.57*r,.54*r,.11*r,0,0,a+b);
          }
        }
        for(const s of [-1,1])圈(金,...置(s*1.19,0),.32*r,.16*r,.62*r,0,0,b);
        if(炒||式==='煮')for(let j=0;j<19;j++){
          const a=j*τ/19,p=餘(亂(j)+t*1.52);
          霧(j%2?金:紅,x+1.03*r*cos(a),y-.62*r+.86*p*r,z+.99*r*sin(a),.72*r*(1-p),1.62*r*(1-p));
        }
      }
    }
    香(開*(水?.87:炒?.74:.47),(i,u,v)=>{
      const a=i*2.4+8*u-t*3.2;
      if(水){
        const p=u*進;
        if(倒)return [向*(1.36-.59*進-.84*p)+.28*sin(i*2.4)+.24*v,高+1.2-2.32*p+.08*sin(a),1.16+.29*cos(i*2.4)];
        return [cos(i*2.4)*1.94*p,高+.55+sin(π*p)*.98-p+.21*v,.91+sin(i*2.4)*1.56*p];
      }
      const r=盤?1.33:筷?1.47:.53;
      return [r*cos(2.4*i+t)+.24*sin(a)+.14*v,高-.64+2.32*u,.81+r*sin(2.4*i+t)+.12*cos(a)];
    });
    星(開,(i,u,v)=>{const a=i*2.4+向*t,p=餘(v+t*.92);return [(1.22+u)*cos(a),.13+3.41*p,1.76*sin(a),sin(π*p)];});
  };
}
登記('廚房',廚房,[
  ['廠姨阿顆粒脆','罐','開',11,[紅,桃,紫,金,白,青]],['罐醃','罐','轉',6,[藍,0xa36326]],
  ['腐拌臘煮呷壽','鍋','煮',1,[金,0xff9547,白,青]],['嫂尹廚炒烹鄰','鍋','炒',1,[金,紅,0xe75412]],
  ['釜蓋鬲','鍋','蓋',1,[藍,金,0x924915]],['熬','鍋','倒',1,0xffad39],['筷','筷','夾',1,金],
  ['辦客宴饗侍珍供','盤','繞',4,[金,紅,藍,青]],['份享康素端異臍胃','盤','繞',3,[桃,青,綠,金]],
  ['皿','盤','蓋',1,藍],['杯嘈','杯','碰',2,[藍,青]],['奉啜請殷酌暇','杯','茶',1,[綠,金,0x703310,青]],
  ['斟溢樽橙酸醋綜','杯','倒',1,[金,藍,青,0xff9224,桃,綠,0x964622,紫,白]],
  ['桶擔汲骯遢','桶','倒',1,[藍,青,0x55ccff,白,0x489aff]]
]);

import { 登記二 } from './主題魔法二.js?v=20270102171230';
登記二(登記);
