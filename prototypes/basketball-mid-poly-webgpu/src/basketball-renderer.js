const B = () => window.BABYLON;
const COURT = { length: 94, width: 50, y: 0 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export class BasketballRenderer {
  constructor() {
    this.engine = null; this.scene = null; this.camera = null; this.canvas = null;
    this.playerRigs = []; this.ball = null; this.trail = null; this.shotLine = null;
    this.home = null; this.away = null; this.lastFrame = null; this.cameraPreset = 'broadcast';
  }

  async init(canvas) {
    const BABYLON = B();
    this.canvas = canvas;
    if (BABYLON.WebGPUEngine && await BABYLON.WebGPUEngine.IsSupportedAsync) {
      try {
        const gpu = new BABYLON.WebGPUEngine(canvas, { antialias: true, adaptToDeviceRatio: true, powerPreference: 'high-performance' });
        await gpu.initAsync();
        this.engine = gpu;
        this.engineLabel = 'WEBGPU';
      } catch (error) {
        console.warn('WebGPU initialization failed; rebuilding with WebGL2.', error);
      }
    }
    if (!this.engine) {
      this.engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, adaptToDeviceRatio: true });
      this.engineLabel = 'WEBGL2 FALLBACK';
    }
    this.engine.resize();
    this.scene = new BABYLON.Scene(this.engine);
    this.scene.clearColor = new BABYLON.Color4(0.035, 0.052, 0.07, 1);
    this.camera = new BABYLON.ArcRotateCamera('basketball-camera', -Math.PI / 2, 1.04, 75, new BABYLON.Vector3(47, 0, 25), this.scene);
    this.camera.attachControl(canvas, true);
    this.camera.lowerRadiusLimit = 22; this.camera.upperRadiusLimit = 150;
    this.camera.wheelPrecision = 35; this.camera.panningSensibility = 65;
    this.scene.activeCamera = this.camera;

    const hemi = new BABYLON.HemisphericLight('court-hemi', new BABYLON.Vector3(0, 1, 0), this.scene);
    hemi.intensity = 0.82;
    const key = new BABYLON.DirectionalLight('court-key', new BABYLON.Vector3(-0.35, -1, 0.25), this.scene);
    key.position = new BABYLON.Vector3(30, 55, -25); key.intensity = 1.35;

    this.buildCourt();
    this.buildBall();
    this.engine.runRenderLoop(() => this.scene.render());
    window.addEventListener('resize', this._resize = () => this.engine?.resize());
    this.setCamera('broadcast');
    return this.engineLabel;
  }

  mat(name, color, roughness = 0.82) {
    const BBL = B();
    const m = new BBL.StandardMaterial(name, this.scene);
    m.diffuseColor = BBL.Color3.FromHexString(color);
    m.specularColor = new BBL.Color3(0.13, 0.13, 0.13);
    m.roughness = roughness;
    return m;
  }

  buildCourt() {
    const BBL = B(), s = this.scene;
    const floor = BBL.MeshBuilder.CreateGround('court-floor', { width: 110, height: 66 }, s);
    floor.position.set(47, -0.18, 25); floor.material = this.mat('arena-floor', '#101a23');
    const wood = BBL.MeshBuilder.CreateGround('hardwood', { width: COURT.length, height: COURT.width }, s);
    wood.position.set(47, -0.02, 25); wood.material = this.mat('hardwood-material', '#b77d48', 0.95);
    const lineMat = this.mat('court-lines', '#f1e5cf');
    const blueMat = this.mat('paint', '#284d6a');
    const lines = [];
    const addLine = (pts) => lines.push(BBL.MeshBuilder.CreateLines('court-line', { points: pts.map(p => new BBL.Vector3(p[0], 0.035, p[1])) }, s));
    const rect = (x1,z1,x2,z2) => addLine([[x1,z1],[x2,z1],[x2,z2],[x1,z2],[x1,z1]]);
    rect(0,0,94,50);
    addLine([[47,0],[47,50]]);
    const circle = (cx,cz,r,start=0,end=Math.PI*2) => {
      const pts=[]; const n=64;
      for(let i=0;i<=n;i++){const a=start+(end-start)*i/n;pts.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}
      addLine(pts);
    };
    circle(47,25,6);
    for(const x of [5.25,88.75]) {
      const sign=x<47?1:-1, rimX=x<47?4.25:89.75;
      const keyX=x<47?0:94;
      const keyPts=[[keyX,17],[x,17],[x,33],[keyX,33]];
      addLine(keyPts);
      circle(x,25,6, -Math.PI/2, Math.PI/2);
      const arc=[]; for(let i=0;i<=60;i++){const a=-1.18+2.36*i/60;arc.push([x+sign*23.75*Math.cos(a),25+23.75*Math.sin(a)]);} addLine(arc);
      // Backboard and rim are low-poly primitives, not a venue-specific model.
      const board=BBL.MeshBuilder.CreateBox('backboard',{width:.18,height:3.5,depth:6},s);
      board.position.set(rimX,4.4,25); board.material=lineMat;
      const rim=BBL.MeshBuilder.CreateTorus('rim',{diameter:1.5,thickness:.12,tessellation:12},s);
      rim.position.set(x<47?4.15:89.85,3.05,25); rim.material=this.mat('rim-orange','#ed733c');
    }
    lines.forEach(m=>m.material=lineMat);
    const paint1=BBL.MeshBuilder.CreateGround('left-paint',{width:19,height:16},s);paint1.position.set(4.75,.005,25);paint1.material=blueMat;
    const paint2=BBL.MeshBuilder.CreateGround('right-paint',{width:19,height:16},s);paint2.position.set(89.25,.005,25);paint2.material=blueMat;
    // Repaint the court markings above the paint fills.
    const glow=BBL.MeshBuilder.CreateLines('center-stripe',{points:[new BBL.Vector3(47,.04,0),new BBL.Vector3(47,.04,50)]},s);glow.color=new BBL.Color3(.94,.88,.77);
  }

  buildPlayer(team, index, color, accent) {
    const BBL=B(), s=this.scene, root=new BBL.TransformNode(`${team}-player-${index}`,s);
    const jersey=this.mat(`${team}-jersey-${index}`,color), skin=this.mat(`${team}-skin-${index}`,'#bd8c6b'), shorts=this.mat(`${team}-shorts-${index}`,accent);
    const body=BBL.MeshBuilder.CreateCylinder('torso',{height:1.15,diameterTop:.62,diameterBottom:.82,tessellation:7},s);body.parent=root;body.position.y=1.28;body.material=jersey;
    const head=BBL.MeshBuilder.CreateSphere('head',{diameter:.48,segments:6},s);head.parent=root;head.position.y=2.15;head.material=skin;
    const shortsMesh=BBL.MeshBuilder.CreateCylinder('shorts',{height:.48,diameterTop:.82,diameterBottom:.68,tessellation:7},s);shortsMesh.parent=root;shortsMesh.position.y=.55;shortsMesh.material=shorts;
    for(const side of [-1,1]){
      const arm=BBL.MeshBuilder.CreateCylinder('arm',{height:.92,diameterTop:.19,diameterBottom:.23,tessellation:6},s);arm.parent=root;arm.position.set(side*.48,1.35,0);arm.rotation.z=side*.23;arm.material=skin;
      const leg=BBL.MeshBuilder.CreateCylinder('leg',{height:.78,diameterTop:.24,diameterBottom:.28,tessellation:6},s);leg.parent=root;leg.position.set(side*.22,.4,0);leg.material=skin;
      const shoe=BBL.MeshBuilder.CreateBox('shoe',{width:.34,height:.18,depth:.48},s);shoe.parent=root;shoe.position.set(side*.22,.07,.08);shoe.material=this.mat('shoe','#171b21');
    }
    const label=BBL.MeshBuilder.CreatePlane('player-label',{width:3.2,height:.55},s);label.parent=root;label.position.y=2.8;label.billboardMode=BBL.Mesh.BILLBOARDMODE_ALL;label.material=new BBL.StandardMaterial('label-material',s);label.material.emissiveColor=BBL.Color3.White();label.material.diffuseColor=BBL.Color3.White();label.material.alpha=.85;
    // Flat team-colored marker on the floor makes inferred formation easy to distinguish.
    const marker=BBL.MeshBuilder.CreateDisc('inference-marker',{radius:.48,tessellation:12},s);marker.parent=root;marker.rotation.x=Math.PI/2;marker.position.y=.04;marker.material=this.mat('inferred-marker',color);marker.material.alpha=.55;
    return { root, label, marker, team, index };
  }

  buildBall() {
    const BBL=B(), s=this.scene;
    const mat=this.mat('basketball-orange','#d97835');
    this.ball=BBL.MeshBuilder.CreateSphere('basketball',{diameter:.95,segments:8},s);
    this.ball.material=mat;
    const seam=this.mat('basketball-seams','#291c16');
    for(let i=0;i<2;i++){
      const torus=BBL.MeshBuilder.CreateTorus('ball-seam',{diameter:.96,thickness:.025,tessellation:24},s);
      torus.parent=this.ball;torus.rotation.set(i===0?0:Math.PI/2,0,i===0?Math.PI/2:0);torus.material=seam;
    }
  }

  setGame(game, roster = []) {
    this.home=game.homeCode;this.away=game.awayCode;
    this.playerRigs.forEach(p=>p.root.dispose(false,true));this.playerRigs=[];
    const awayPlayers=roster.filter(p=>p.team===this.away);
    const homePlayers=roster.filter(p=>p.team===this.home);
    const labelPlayer=(rig, player, code, slot) => {
      const BBL=B(), texture=new BBL.DynamicTexture(`name-${code}-${slot}`,{width:512,height:96},this.scene,false);
      const ctx=texture.getContext();ctx.clearRect(0,0,512,96);
      ctx.font='bold 34px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#f5f7fa';ctx.shadowColor='#081018';ctx.shadowBlur=8;
      ctx.fillText(player ? `${player.name} · event participant` : `${code} · inferred slot ${slot+1}`,256,48);
      texture.update();
      rig.label.material.diffuseTexture=texture;rig.label.material.emissiveTexture=texture;
    };
    for(let i=0;i<5;i++){
      const rig=this.buildPlayer('away',i,'#e8edf2','#24313c');
      labelPlayer(rig,awayPlayers[i],this.away,i);this.playerRigs.push(rig);
    }
    for(let i=0;i<5;i++){
      const rig=this.buildPlayer('home',i,'#e34f54','#7d242b');
      labelPlayer(rig,homePlayers[i],this.home,i);this.playerRigs.push(rig);
    }
  }

  renderFrame(frame) {
    if(!this.scene || !frame) return;
    this.lastFrame=frame;
    const x=frame.ball?.x ?? 47, z=frame.ball?.z ?? 25;
    this.ball.position.set(x,frame.ball?.height ?? 1.1,z);
    const offense=frame.possession==='home'?'home':'away';
    const direction=offense==='home'?1:-1;
    const baseX=clamp(x,10,84), baseZ=clamp(z,7,43);
    this.playerRigs.forEach((p,i)=>{
      const team=p.team;
      const attack=team===offense?direction:-direction;
      const slot=i%5;
      const lane=slot-2;
      const isOffense=team===offense;
      const offsets=isOffense
        ? [[-7,0],[-3,-8],[-3,8],[2,-13],[2,13]][slot]
        : [[5,0],[1,-7],[1,7],[-4,-12],[-4,12]][slot];
      const phase=frame.phase ?? 0;
      const jitter=Math.sin(phase*.11+i*1.7)*.38;
      const px=clamp(baseX+offsets[slot][0]*attack,1.8,92.2);
      const pz=clamp(baseZ+offsets[slot][1]+jitter,2,48);
      p.root.position.set(px,0,pz);
      p.root.rotation.y=isOffense?(attack>0?Math.PI/2:-Math.PI/2):(attack>0?-Math.PI/2:Math.PI/2);
      p.root.scaling.setAll(1);
      p.marker.material.alpha=.48;
    });
    if(frame.shot?.from){
      const BBL=B();
      const hoopX=frame.shot.from.x<47?4.2:89.8;
      const hoopZ=25;
      const points=[];
      for(let i=0;i<=24;i++){const t=i/24;points.push(new BBL.Vector3(lerp(frame.shot.from.x,hoopX,t),.2+Math.sin(Math.PI*t)*4.2,lerp(frame.shot.from.z,hoopZ,t)));}
      this.shotLine?.dispose();
      this.shotLine=BBL.MeshBuilder.CreateLines('inferred-shot-arc',{points},this.scene);
      this.shotLine.color=new BBL.Color3(.91,.68,.28);
    }else if(this.shotLine){this.shotLine.dispose();this.shotLine=null;}
    if(this.cameraPreset==='follow')this.camera.setTarget(new BBL.Vector3(x,0,z));
  }

  setCamera(preset) {
    const BBL=B();this.cameraPreset=preset;
    const presets={
      broadcast:{alpha:-Math.PI/2,beta:1.04,radius:75,target:new BBL.Vector3(47,0,25)},
      overhead:{alpha:-Math.PI/2,beta:.12,radius:79,target:new BBL.Vector3(47,0,25)},
      sideline:{alpha:-.14,beta:1.15,radius:68,target:new BBL.Vector3(47,0,25)},
      follow:{alpha:-Math.PI/2,beta:.9,radius:48,target:new BBL.Vector3(47,0,25)}
    };
    const p=presets[preset]||presets.broadcast;
    this.camera.alpha=p.alpha;this.camera.beta=p.beta;this.camera.radius=p.radius;this.camera.setTarget(p.target);
  }

  dispose() {
    window.removeEventListener('resize',this._resize);
    this.engine?.stopRenderLoop();this.scene?.dispose();this.engine?.dispose();
    this.engine=null;this.scene=null;
  }
}
