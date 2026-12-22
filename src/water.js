/* HIVE ASCENSION — real-time water: refraction, depth absorption, caustics, screen-space
 * reflections, shoreline foam and interactive ripples.
 *
 * Every surface keeps its original station mesh. While the effect is available that mesh is
 * hidden and a proxy is shaded after the scene, reading scene colour and depth; otherwise
 * (no WebGL2 or no depth texture) the original simple material is drawn as before.
 */
(() => {
  'use strict';

  const RIPPLES = 16, RIPPLE_LIFE = 2.6;
  // Per-metre extinction (r, g, b), scattered colour, and the depth faked where the prop has a solid bed.
  const KINDS = Object.freeze({
    pool: { id: 0, extinction: [2.3, 0.72, 0.52], scatter: 0x0c3338, bed: 0 },
    puddle: { id: 1, extinction: [6, 4.4, 3.6], scatter: 0x10191c, bed: 0 },
    curtain: { id: 2, extinction: [0.4, 0.12, 0.08], scatter: 0x9fd8e8, bed: 0 },
    basin: { id: 3, extinction: [2.4, 0.8, 0.6], scatter: 0x0a3440, bed: 0.55 },
    sump: { id: 3, extinction: [3.4, 1.9, 3.1], scatter: 0x17301a, bed: 0.55 }
  });

  const VERTEX = `varying vec3 vWorld,vNormalW,vTangentW;varying vec2 vUv;
    void main(){vec4 world=modelMatrix*vec4(position,1.);vWorld=world.xyz;vUv=uv;
      vNormalW=normalize(mat3(modelMatrix)*normal);vTangentW=normalize(mat3(modelMatrix)*vec3(1.,0.,0.));
      gl_Position=projectionMatrix*viewMatrix*world;}`;

  const FRAGMENT = `precision highp float;precision highp sampler2D;
    uniform sampler2D sceneImage,depthImage;uniform vec2 resolution;
    uniform mat4 viewMatrixW,projectionW,inverseViewProjection;
    uniform vec4 ripples[${RIPPLES}];uniform int rippleCount;uniform float time,quality,flash;
    uniform vec3 sunDirection,sunColor,skyColor,lampPosition[3],lampColor[3];
    uniform vec3 extinction,scatter;uniform float kind,bed;
    varying vec3 vWorld,vNormalW,vTangentW;varying vec2 vUv;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    // Value noise with analytic derivatives: (value, d/dx, d/dy).
    vec3 noised(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
      float a=hash(i),b=hash(i+vec2(1,0)),c=hash(i+vec2(0,1)),d=hash(i+1.);
      return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
    vec2 waves(vec2 p){vec2 slope=vec2(0);float scale=.9,weight=.075;vec2 flow=vec2(.21,.13);
      for(int i=0;i<4;i++){slope+=noised(p*scale+flow*time).yz*weight;p=mat2(.8,-.6,.6,.8)*p+3.7;
        flow=-flow.yx*1.45;scale*=1.9;weight*=.62;if(quality<.5&&i==2)break;}
      return slope;}
    // Expanding wave packets from feet and splashes, plus sparse ceiling drips.
    vec2 rings(vec2 p,out float crest){vec2 slope=vec2(0);crest=0.;
      for(int i=0;i<${RIPPLES};i++){if(i>=rippleCount)break;vec2 d=p-ripples[i].xy;float age=ripples[i].z,r=length(d);
        float front=age*1.35,x=r-front,envelope=exp(-x*x*7.)*ripples[i].w*exp(-age*1.7)/(1.+r*.6);
        if(envelope<.002)continue;slope+=d/max(r,.05)*cos(x*17.)*envelope*.75;crest+=max(0.,cos(x*17.))*envelope;}
      vec2 cell=floor(p/1.7);float seed=hash(cell),phase=time*(.16+seed*.2)+seed*9.,age=fract(phase)*3.2;
      if(seed>.35&&time>0.){vec2 at=(cell+.25+.5*vec2(hash(cell+floor(phase)),hash(cell-floor(phase)-3.)))*1.7,d=p-at;
        float r=length(d),x=r-age*.42,e=exp(-x*x*90.)*exp(-age*2.6)*smoothstep(.5,.3,r);slope+=d/max(r,.03)*cos(x*46.)*e*.22;}
      return slope;}
    float caustic(vec2 p){vec2 q=p*1.15;float t=time*.55+20.,c=1.;vec2 i=q;
      for(int n=0;n<4;n++){float s=t*(1.-3.5/float(n+1));i=q+vec2(cos(s-i.x)+sin(s+i.y),sin(s-i.y)+cos(s+i.x));
        c+=1./length(vec2(q.x/(sin(i.x+s)/.012),q.y/(cos(i.y+s)/.012)));}
      return min(pow(abs(1.17-pow(c/4.,1.4)),8.),2.);}
    vec3 worldAt(vec2 uv,float depth){vec4 p=inverseViewProjection*vec4(vec3(uv,depth)*2.-1.,1.);return p.xyz/p.w;}
    vec3 environment(vec3 d){return mix(vec3(.012,.016,.02),skyColor,smoothstep(-.1,.9,d.y))+skyColor*flash*2.;}
    vec3 reflection(vec3 origin,vec3 d,float jitter){
      vec3 base=environment(d);float reach=.25;int count=quality<.5?8:quality<1.5?18:28;
      for(int i=0;i<28;i++){if(i>=count)break;float t=reach*(1.+jitter*.12);vec3 p=origin+d*t;
        vec4 c=projectionW*(viewMatrixW*vec4(p,1.));if(c.w<=0.)break;vec2 uv=c.xy/c.w*.5+.5;
        if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))break;
        float z=texture2D(depthImage,uv).r;
        if(z<1.){vec3 q=worldAt(uv,z);float gap=(viewMatrixW*vec4(q,1.)).z-(viewMatrixW*vec4(p,1.)).z;
          if(gap>0.&&gap<reach*.35+.25&&q.y>origin.y-.03){
            // Bisect between the last free step and this one: removes banding and grain.
            float lo=t*(quality<.5?.62:.8),hi=t;for(int k=0;k<4;k++){float m=(lo+hi)*.5;vec3 w=origin+d*m;vec4 h=projectionW*(viewMatrixW*vec4(w,1.));
              vec2 at=h.xy/h.w*.5+.5;float g=(viewMatrixW*vec4(worldAt(at,texture2D(depthImage,at).r),1.)).z-(viewMatrixW*vec4(w,1.)).z;
              if(g>0.){hi=m;uv=at;}else lo=m;}
            vec2 e=smoothstep(vec2(0),vec2(.12),uv)*smoothstep(vec2(0),vec2(.12),1.-uv);
            return mix(base,min(texture2D(sceneImage,uv).rgb,vec3(6)),e.x*e.y*smoothstep(26.,12.,t));}}
        reach*=quality<.5?1.6:1.24;}
      return base;}
    float glint(vec3 n,vec3 v,vec3 l,float rough){float h=max(dot(n,normalize(v+l)),0.),a=rough*rough,d=h*h*(a*a-1.)+1.;return a*a/(3.1416*d*d+1e-5)*.12;}
    void main(){vec2 uv=gl_FragCoord.xy/resolution;float raw=texture2D(depthImage,uv).r;
      vec3 seen=worldAt(uv,raw),toEye=cameraPosition-vWorld;float distanceToEye=length(toEye);vec3 v=toEye/distanceToEye;
      float behind=distance(seen,cameraPosition)-distanceToEye;
      if(behind<-(bed>0.?.06:.004))discard;
      vec3 n;vec2 slope;float crest=0.,shore=1.;vec3 up=normalize(vNormalW);
      if(kind>1.5&&kind<2.5){ // Falling sheet.
        vec2 q=vec2(vUv.x*7.,vUv.y*2.2+time*2.6);vec3 a=noised(q*vec2(2.4,1.)),b=noised(q*vec2(5.1,1.7)+vec2(4.,time*1.3));
        slope=(a.yz*.22+b.yz*.12);crest=smoothstep(.5,.95,a.x*.6+b.x*.5)*.5+smoothstep(.16,0.,vUv.y)*.9;
        if(dot(up,v)<0.)up=-up;n=normalize(up+normalize(vTangentW)*slope.x+vec3(0.,1.,0.)*slope.y*.4);
      }else{
        slope=waves(vWorld.xz)*(kind>.5&&kind<1.5?.35:1.)+rings(vWorld.xz,crest);
        slope*=mix(1.,.35,smoothstep(12.,45.,distanceToEye));n=normalize(vec3(-slope.x,1.,-slope.y));
        if(kind>.5&&kind<1.5){ // Puddle: an irregular shoreline inside the disc.
          float edge=length(vUv-.5)*2.+(noised(vWorld.xz*1.1).x-.5)*.55+(noised(vWorld.xz*3.7).x-.5)*.16;
          shore=smoothstep(.86,.72,edge);if(shore<=.01)discard;}
      }
      float nv=max(dot(n,v),.02),path=max(0.,behind);
      if(bed>0.)path=bed/max(.25,v.y);
      // Refraction: reject samples that belong to something standing in front of the surface.
      vec2 offset=slope*min(1.,path*2.)*(kind>1.5&&kind<2.5?.05:.32)/max(1.,distanceToEye*.12)*vec2(resolution.y/resolution.x,1.);
      vec2 bent=clamp(uv+offset,vec2(.001),vec2(.999));float bentDepth=texture2D(depthImage,bent).r;vec3 floorPoint=worldAt(bent,bentDepth);
      if(distance(floorPoint,cameraPosition)<distanceToEye-.004){bent=uv;floorPoint=seen;}
      else if(bed<=0.)path=max(0.,distance(floorPoint,cameraPosition)-distanceToEye);
      if(kind>1.5&&kind<2.5)path=.35;
      path=min(path,30.);
      vec3 below=texture2D(sceneImage,bent).rgb;if(!(dot(below,below)<4096.))below=vec3(0);if(bed>0.)below=mix(below,scatter*.6,.55);
      vec3 light=sunColor*max(sunDirection.y,0.)*.55+vec3(.05)+skyColor*.35;
      for(int i=0;i<2;i++){vec3 d=lampPosition[i]-vWorld;light+=lampColor[i]*max(0.,normalize(d).y)/(1.+dot(d,d)*.09);}
      if(quality>.5&&kind<.5&&bentDepth<1.){float column=max(0.,vWorld.y-floorPoint.y);
        below*=1.+caustic(floorPoint.xz+slope*.4)*smoothstep(0.,.12,column)*exp(-column*.9)*2.6;}
      vec3 transmitted=exp(-extinction*path);
      vec3 color=below*transmitted+scatter*light*(1.-exp(-path*(kind>1.5&&kind<2.5?.6:1.6)));
      float fresnel=.02+.98*pow(1.-nv,5.);
      vec3 r=reflect(-v,n);r.y=abs(r.y)+.015;
      color=mix(color,reflection(vWorld+n*.02,r,hash(gl_FragCoord.xy)),clamp(fresnel*(kind>.5&&kind<1.5?3.:2.),0.,.96)*shore);
      color+=sunColor*glint(n,v,sunDirection,.16);
      for(int i=0;i<2;i++){vec3 d=lampPosition[i]-vWorld;color+=lampColor[i]*glint(n,v,normalize(d),.2)/(1.+dot(d,d)*.06);}
      // Foam where geometry meets the surface, and on fresh wave crests.
      float lace=noised(vWorld.xz*7.+slope*3.+time*.22).x*.6+noised(vWorld.xz*15.-time*.3).x*.4,foam;
      if(kind>1.5&&kind<2.5)foam=crest*.55;
      else{float contact=bed>0.||kind>.5?0.:smoothstep(.15,0.,behind*max(.3,v.y))*.75;
        foam=smoothstep(.52,.8,contact*.62+crest*.55+lace*.42)*(kind>.5&&kind<1.5?.25:.75);}
      color=mix(color,light*vec3(.72,.82,.84),clamp(foam,0.,.8)*.6);
      float blend=(kind<.5?smoothstep(0.,.05,behind):1.)*shore*(kind>1.5&&kind<2.5?.35+foam*.6+fresnel*.4:1.);
      gl_FragColor=vec4(mix(texture2D(sceneImage,uv).rgb,color,clamp(blend,0.,1.)),1.);}`;

  class Water {
    constructor({ renderer, atmosphere = null }) {
      this.renderer = renderer;
      this.atmosphere = atmosphere;
      this.supported = !!renderer.capabilities.isWebGL2;
      this.scene = new THREE.Scene();
      this.scene.autoUpdate = false;
      this.surfaces = [];
      this.drops = [];
      this.time = 0;
      this.reducedMotion = false;
      this.active = false;
      this.visibleSurfaces = 0;
      this.target = null;
      const shared = atmosphere?.uniforms || {};
      const vectors = (count) => Array.from({ length: count }, () => new THREE.Vector3());
      this.uniforms = {
        sceneImage: { value: null }, depthImage: { value: null }, resolution: { value: new THREE.Vector2(1, 1) },
        viewMatrixW: { value: new THREE.Matrix4() }, projectionW: { value: new THREE.Matrix4() },
        inverseViewProjection: { value: new THREE.Matrix4() },
        ripples: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4()) }, rippleCount: { value: 0 },
        time: { value: 0 }, quality: { value: 1 }, flash: shared.flash || { value: 0 },
        sunDirection: shared.sunDirection || { value: new THREE.Vector3(0.3, 0.9, 0.2).normalize() },
        sunColor: shared.sunColor || { value: new THREE.Color(0.6, 0.65, 0.7) },
        skyColor: { value: new THREE.Color(0.05, 0.07, 0.09) },
        lampPosition: shared.lampPosition || { value: vectors(3) }, lampColor: shared.lampColor || { value: vectors(3) }
      };
      this.composite = new THREE.ShaderMaterial({
        uniforms: { image: { value: null } }, depthTest: false, depthWrite: false, transparent: true,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'uniform sampler2D image;varying vec2 vUv;void main(){vec4 c=texture2D(image,vUv);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb,1.);}'
      });
    }

    addSurface(source, kindName = 'pool') {
      const kind = KINDS[kindName];
      if (!kind) throw new RangeError(`Unknown water kind: ${kindName}`);
      if (!this.supported || this.surfaces.some((surface) => surface.source === source)) return null;
      const material = new THREE.ShaderMaterial({
        uniforms: { ...this.uniforms, kind: { value: kind.id }, bed: { value: kind.bed },
          extinction: { value: new THREE.Vector3().fromArray(kind.extinction) },
          scatter: { value: new THREE.Color(kind.scatter).convertSRGBToLinear() } },
        vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide
      });
      let geometry = source.geometry;
      const offset = new THREE.Matrix4();
      if (kind.id >= 2) { // Props model their water as a box: shade one face of it.
        geometry.computeBoundingBox();
        const { min, max } = geometry.boundingBox, center = geometry.boundingBox.getCenter(new THREE.Vector3());
        if (kind.id === 2) {
          geometry = new THREE.PlaneGeometry(max.x - min.x, max.y - min.y);
          offset.makeTranslation(center.x, center.y, center.z);
        } else {
          geometry = new THREE.PlaneGeometry(max.x - min.x, max.z - min.z);
          offset.makeRotationX(-Math.PI / 2).setPosition(center.x, max.y + 0.012, center.z);
        }
      }
      const mesh = new THREE.Mesh(geometry, material);
      mesh.matrixAutoUpdate = false;
      mesh.name = `Water · ${kindName}`;
      this.scene.add(mesh);
      // The proxy must not alter a material shared with other parts of the prop.
      const hidden = source.material.clone();
      hidden.visible = false;
      const surface = { source, mesh, offset, original: source.material, hidden };
      this.surfaces.push(surface);
      return surface;
    }

    // A foot, a body or an impact touching the surface at (x, z).
    disturb(x, z, strength = 1) {
      if (this.reducedMotion || !Number.isFinite(x) || !Number.isFinite(z)) return;
      if (this.drops.length >= RIPPLES) this.drops.shift();
      this.drops.push({ x, z, age: 0, strength: Math.min(2.5, strength) });
    }

    // Wake left by a moving entity: one ring per 0.45 m travelled.
    wake(entity, strength = 1) {
      const last = entity.waterWake;
      if (last && Math.hypot(entity.x - last.x, entity.z - last.z) < 0.45) return;
      entity.waterWake = { x: entity.x, z: entity.z };
      if (last) this.disturb(entity.x, entity.z, strength);
    }

    update(deltaSeconds) {
      const delta = Math.max(0, Math.min(0.25, deltaSeconds));
      if (this.reducedMotion) this.drops.length = 0;
      else this.time += delta;
      this.drops = this.drops.filter((drop) => (drop.age += delta) < RIPPLE_LIFE);
      this.uniforms.time.value = this.time;
      this.uniforms.rippleCount.value = this.drops.length;
      this.drops.forEach((drop, index) => this.uniforms.ripples.value[index].set(drop.x, drop.z, drop.age, drop.strength));
      const sky = this.atmosphere?.uniforms;
      if (sky) this.uniforms.skyColor.value.copy(sky.shadeColor.value).lerp(sky.cloudColor.value, 0.25).multiplyScalar(0.5);
    }

    setActive(active) {
      this.active = active;
      for (const surface of this.surfaces) surface.source.material = active ? surface.hidden : surface.original;
    }

    // Before the scene is drawn: hide the originals and find what the camera can see.
    prepare(pipeline) {
      const active = this.supported && this.surfaces.length > 0 && !!pipeline.colorTarget.depthTexture && pipeline.camera.near >= 0.05;
      if (active !== this.active || active) this.setActive(active);
      return active;
    }

    render(pipeline) {
      const camera = pipeline.camera, u = this.uniforms, { width, height } = pipeline.colorTarget;
      const frustum = new THREE.Frustum().setFromProjectionMatrix(
        u.inverseViewProjection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      u.inverseViewProjection.value.invert();
      this.visibleSurfaces = 0;
      for (const { source, mesh, offset } of this.surfaces) {
        let shown = true;
        for (let node = source; node && shown; node = node.parent) shown = node.visible;
        mesh.visible = shown;
        if (!shown) continue;
        mesh.matrixWorld.multiplyMatrices(source.matrixWorld, offset);
        mesh.visible = frustum.intersectsObject(mesh);
        if (mesh.visible) this.visibleSurfaces++;
      }
      if (!this.visibleSurfaces) return 0;
      if (!this.target) this.target = pipeline.createTarget(width, height);
      if (!this.target.depthBuffer) { this.target.dispose(); this.target.depthBuffer = true; }
      if (this.target.width !== width || this.target.height !== height) this.target.setSize(width, height);
      u.sceneImage.value = pipeline.colorTarget.texture;
      u.depthImage.value = pipeline.colorTarget.depthTexture;
      u.resolution.value.set(width, height);
      u.viewMatrixW.value.copy(camera.matrixWorldInverse);
      u.projectionW.value.copy(camera.projectionMatrix);
      u.quality.value = pipeline.quality === 'mobile' ? 0 : pipeline.quality === 'ultra' ? 2 : 1;
      const renderer = this.renderer, shadows = renderer.shadowMap.autoUpdate;
      const clearColor = renderer.getClearColor(new THREE.Color()), clearAlpha = renderer.getClearAlpha();
      renderer.shadowMap.autoUpdate = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(this.target);
      renderer.render(this.scene, camera);
      renderer.setClearColor(clearColor, clearAlpha);
      renderer.shadowMap.autoUpdate = shadows;
      this.composite.uniforms.image.value = this.target.texture;
      renderer.autoClear = false;
      pipeline.pass(this.composite, pipeline.colorTarget);
      renderer.autoClear = true;
      return 2;
    }

    getDiagnostics() {
      return { supported: this.supported, active: this.active, surfaces: this.surfaces.length,
        visible: this.visibleSurfaces, ripples: this.drops.length, reducedMotion: this.reducedMotion };
    }

    dispose() {
      this.setActive(false);
      for (const { mesh, source, hidden } of this.surfaces) {
        if (mesh.geometry !== source.geometry) mesh.geometry.dispose();
        mesh.material.dispose(); hidden.dispose();
      }
      this.surfaces.length = 0;
      this.scene.clear();
      this.composite.dispose();
      this.target?.dispose();
      this.target = null;
    }
  }

  window.HiveWater = Object.freeze({ kinds: KINDS, create(options) { return new Water(options); } });
})();
