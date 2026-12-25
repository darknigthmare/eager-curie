/* HIVE ASCENSION — sky, weather and raymarched volumetric medium.
 * One weather state drives everything (cloud cover, wind, precipitation, lightning), so
 * the visible sky, the clouds and the light they receive always agree.
 *
 * Biomes: 'space' (orbital station: nebula, ringed planet, asteroid belt, ion storms)
 *         'acheron' (LV-426: rocky plain, storm clouds, driving rain, lightning).
 * Precipitation and clouds stay outside the hull. Purely visual: no gameplay effect.
 */
(() => {
  'use strict';

  const HULL = 80; // Half-size of the station floor (160 x 160).
  const PUFFS = 8;
  const STEPS = Object.freeze({ mobile: 14, high: 30, ultra: 44 });
  const BIOMES = Object.freeze({
    space: Object.freeze({
      id: 0, top: 14, bottom: -90, cloud: 0x51648f, shade: 0x1b1430, density: 0.02,
      wind: [0.5, 0.18], fall: [1.4, -0.5, 0.8], streak: 0.05, drops: 0x9fb8d8,
      phases: { calm: 'Espace dégagé', build: 'Vent stellaire en hausse', storm: 'Tempête ionique sur la ceinture' }
    }),
    acheron: Object.freeze({
      id: 1, top: 26, bottom: -8, cloud: 0x7d8790, shade: 0x20262c, density: 0.075,
      wind: [3.2, 1.1], fall: [9, -34, 3], streak: 0.045, drops: 0xa9bccb,
      phases: { calm: 'Accalmie sur la plaine', build: 'Front orageux en approche', storm: 'Orage violent sur la coque' }
    })
  });
  // Target storm intensity and duration (s). Transitions are eased over about 15 s.
  const SCHEDULE = [['calm', 0.12, 55], ['build', 0.5, 40], ['storm', 1, 70], ['build', 0.45, 35]];

  function seeded(seed) {
    return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  }

  // Tileable billow noise: inverted Worley octaves give the rounded lobes of real cumulus.
  function createNoise(size = 48) {
    const random = seeded(7919);
    const data = new Uint8Array(size * size * size);
    const octaves = [[4, 0.6], [8, 0.27], [16, 0.13]].map(([cells, weight]) => ({
      cells, weight, points: Float32Array.from({ length: cells ** 3 * 3 }, random)
    }));
    let index = 0;
    for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let value = 0;
      for (const { cells, weight, points } of octaves) {
        const px = x / size * cells, py = y / size * cells, pz = z / size * cells;
        const cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
        let nearest = 1;
        for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const wx = (cx + i + cells) % cells, wy = (cy + j + cells) % cells, wz = (cz + k + cells) % cells;
          const at = ((wz * cells + wy) * cells + wx) * 3;
          const dx = cx + i + points[at] - px, dy = cy + j + points[at + 1] - py, dz = cz + k + points[at + 2] - pz;
          const d = dx * dx + dy * dy + dz * dz;
          if (d < nearest) nearest = d;
        }
        value += weight * (1 - Math.sqrt(nearest));
      }
      data[index++] = Math.round(Math.max(0, Math.min(1, value)) * 255);
    }
    const texture = new THREE.DataTexture3D(data, size, size, size);
    texture.format = THREE.RedFormat;
    texture.type = THREE.UnsignedByteType;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
    texture.unpackAlignment = 1;
    return texture;
  }

  const SKY_VERTEX = `uniform mat4 inverseProjection,cameraToWorld;varying vec3 vDirection;
    void main(){
      vDirection=mat3(cameraToWorld)*(inverseProjection*vec4(position.xy,1.0,1.0)).xyz;
      gl_Position=vec4(position.xy,1.0,1.0);
    }`;
  const SKY_FRAGMENT = `uniform float biome,storm,flash;uniform vec3 sunDirection,sunColor,cloudColor,shadeColor;
    varying vec3 vDirection;
    float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float valueNoise(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
        mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
    float fbm(vec3 p){float s=0.0,a=.5;for(int i=0;i<5;i++){s+=a*valueNoise(p);p=p*2.03+17.1;a*=.5;}return s;}
    vec3 stars(vec3 d,float scale,float rarity){
      vec3 p=d*scale,cell=floor(p);float seed=hash(cell);
      if(seed<rarity)return vec3(0.0);
      vec3 offset=.25+.5*vec3(hash(cell+3.1),hash(cell+7.7),hash(cell+11.3));
      float radius=length(fract(p)-offset);
      vec3 tint=mix(vec3(1.0,.72,.5),vec3(.62,.78,1.0),hash(cell+5.5));
      return tint*smoothstep(.16,.0,radius)*pow((seed-rarity)/(1.0-rarity),3.0)*3.0;
    }
    vec3 space(vec3 d){
      float band=fbm(d*3.1+fbm(d*5.0)*1.3);
      vec3 color=vec3(.0035,.005,.010)+mix(vec3(.012,.03,.055),vec3(.075,.028,.05),smoothstep(.35,.7,fbm(d*2.0+9.0)))*pow(band,3.0)*3.2;
      color+=stars(d,95.0,.93)+stars(d,190.0,.95)*.55;
      // The planet is placed at infinity below the belt, inside the default camera frame.
      vec3 center=normalize(vec3(.52,-.62,-.6));float radius=.24;
      float b=dot(d,center),h=1.0-b*b,r2=radius*radius;
      if(b>0.0&&h<r2){
        vec3 normal=normalize(d*(b-sqrt(r2-h))-center);
        float swirl=fbm(normal*vec3(3.0,9.0,3.0));
        vec3 albedo=mix(vec3(.42,.25,.16),vec3(.76,.62,.45),smoothstep(.2,.8,.5+.5*sin(normal.y*19.0+swirl*6.0)));
        float lit=smoothstep(-.12,.7,dot(normal,sunDirection));
        color=albedo*lit*.55+vec3(.1,.2,.34)*pow(1.0-abs(dot(normal,d)),3.0)*(lit+.06);
      }else if(b>0.0)color+=vec3(.05,.1,.17)*exp(-(sqrt(h)-radius)*42.0)*(.35+storm*.5);
      vec3 axis=normalize(vec3(.25,.92,.3));float hit=dot(center,axis)/dot(d,axis);
      float ring=length(d*hit-center);
      if(hit>0.0&&ring>radius*1.32&&ring<radius*2.15&&!(h<r2&&hit>b)){
        float density=smoothstep(.25,.7,valueNoise(vec3(ring*130.0,1.0,2.0)))*smoothstep(radius*2.15,radius*1.9,ring);
        color=mix(color,vec3(.34,.29,.23),density*.5);
      }
      return color+vec3(.10,.07,.2)*flash*pow(band,2.0);
    }
    vec3 acheron(vec3 d){
      float horizon=exp(-abs(d.y)*5.0),cover=fbm(d*4.0/(abs(d.y)+.25));
      vec3 color=mix(shadeColor,cloudColor*.35,horizon)*(.45+cover*.8)*mix(1.0,.55,storm);
      return color+sunColor*.05*pow(max(dot(d,sunDirection),0.0),6.0)+vec3(.5,.6,.8)*flash*cover;
    }
    void main(){
      vec3 d=normalize(vDirection);
      gl_FragColor=vec4(biome<.5?space(d):acheron(d),1.0);
    }`;

  const VOLUME_FRAGMENT = `precision highp sampler3D;
    #include <packing>
    uniform sampler2D depthImage,shadowMap;uniform sampler3D noiseMap;
    uniform mat4 inverseProjection,cameraToWorld,shadowMatrix;
    uniform vec3 sunDirection,sunColor,cloudColor,shadeColor,hazeColor,flashPosition;
    uniform vec2 drift;uniform float biome,storm,flash,slabTop,slabBottom,cloudDensity,hazeDensity,shadowAvailable,stepCount;
    uniform vec3 lampPosition[3];uniform vec3 lampColor[3];
    uniform vec4 puffShape[${PUFFS}];uniform vec2 puffMedium[${PUFFS}];
    varying vec2 vUv;
    float cloudAt(vec3 p){
      float edge=max(abs(p.x),abs(p.z))-${HULL}.0;
      if(edge<=0.0)return 0.0;
      vec3 q=p+vec3(drift.x,0.0,drift.y);
      float shape=texture(noiseMap,q*vec3(.0085,.013,.0085)).r*.68+texture(noiseMap,q*.031+vec3(drift.y*.01)).r*.32;
      float cover=mix(.55,.37,storm);
      float height=biome<.5?smoothstep(slabBottom,slabBottom+24.0,p.y)*smoothstep(-6.0,-26.0,p.y)
        :smoothstep(slabTop,slabTop*.35,p.y);
      return smoothstep(cover,cover+.24,shape)*height*smoothstep(0.0,16.0,edge)*cloudDensity*(.55+storm);
    }
    float sunVisibility(vec3 p){
      if(shadowAvailable<.5)return 1.0;
      vec4 s=shadowMatrix*vec4(p,1.0);s.xyz/=s.w;
      if(any(lessThan(s.xyz,vec3(0.0)))||any(greaterThan(s.xyz,vec3(1.0))))return 1.0;
      return step(s.z-.001,unpackRGBAToDepth(texture2D(shadowMap,s.xy)));
    }
    float phase(float c,float g){float k=1.0+g*g-2.0*g*c;return (1.0-g*g)/(k*sqrt(k));}
    void main(){
      float depth=texture2D(depthImage,vUv).x;
      vec4 view=inverseProjection*vec4(vUv*2.0-1.0,depth*2.0-1.0,1.0);view.xyz/=view.w;
      vec3 origin=cameraToWorld[3].xyz,ray=mat3(cameraToWorld)*view.xyz;
      float limit=length(ray);ray/=limit;
      if(depth>.99999)limit=420.0;
      float slope=abs(ray.y)<.001?.001:ray.y;
      float a=(slabTop-origin.y)/slope,b=(slabBottom-origin.y)/slope;
      float start=max(0.0,min(a,b)),end=min(limit,max(a,b));
      vec3 light=vec3(0.0);float transmittance=1.0;
      if(end>start){
        end=min(end,start+260.0);
        float stride=(end-start)/stepCount;
        // Interleaved gradient noise hides slicing; the final pass resolves it spatially.
        float t=start+stride*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float forward=dot(ray,sunDirection),sunPhase=mix(phase(forward,.55),phase(forward,-.2),.45);
        for(int i=0;i<${STEPS.ultra};i++){
          if(float(i)>=stepCount||transmittance<.02)break;
          vec3 p=origin+ray*t;t+=stride;
          float cloud=cloudAt(p),haze=0.0,steam=0.0;
          bool inside=max(abs(p.x),abs(p.z))<${HULL}.0;
          if(inside&&p.y>0.0&&p.y<13.0)haze=hazeDensity*exp(-p.y*.2)*(.3+1.5*texture(noiseMap,(p+vec3(drift.x,-drift.x*.3,drift.y)*.25)*.04).r);
          for(int j=0;j<${PUFFS};j++){
            if(puffMedium[j].x<=0.0)continue;
            float r=length((p-puffShape[j].xyz)*vec3(1.0,puffMedium[j].y,1.0))/puffShape[j].w;
            if(r<1.0)steam+=puffMedium[j].x*smoothstep(.1,.75,(1.0-r)*1.1+texture(noiseMap,p*.16-vec3(0.0,drift.x*.12,0.0)).r-.55);
          }
          float sigma=cloud+haze+steam;
          if(sigma<.00005)continue;
          float visible=inside?sunVisibility(p):exp(-(cloudAt(p+sunDirection*4.0)*7.0+cloudAt(p+sunDirection*12.0)*12.0));
          vec3 albedo=(cloudColor*cloud+hazeColor*haze+vec3(.72,.78,.82)*steam)/sigma;
          vec3 radiance=sunColor*visible*sunPhase*(inside?.22:mix(.2,.15,storm))+shadeColor*(inside?.5:1.0);
          for(int j=0;j<3;j++){vec3 l=lampPosition[j]-p;radiance+=lampColor[j]/(dot(l,l)+6.0)*.16;}
          vec3 strike=flashPosition-p;
          if(!inside)radiance+=vec3(.6,.74,1.0)*flash*900.0/(dot(strike,strike)+160.0);
          float through=exp(-sigma*stride);
          light+=transmittance*albedo*radiance*(1.0-through);
          transmittance*=through;
        }
      }
      gl_FragColor=vec4(light,transmittance);
    }`;

  const RAIN_VERTEX = `attribute float tail;uniform vec3 fall,focus;uniform float time,streak,storm;varying float vAlpha;
    const vec3 SIZE=vec3(200.0,46.0,200.0);
    void main(){
      vec3 corner=focus-vec3(SIZE.x*.5,8.0,SIZE.z*.5);
      vec3 p=mod(position*SIZE+fall*time*(.8+.4*position.x)-corner,SIZE)+corner;
      // The hull has a roof the camera looks through: nothing may fall inside it.
      float outside=step(${HULL}.0,max(abs(p.x),abs(p.z)));
      vAlpha=outside*step(position.y,storm)*(1.0-tail*.8);
      p-=fall*streak*tail;
      gl_Position=outside>.5?projectionMatrix*viewMatrix*vec4(p,1.0):vec4(2.0,2.0,2.0,1.0);
    }`;
  const RAIN_FRAGMENT = `uniform vec3 color;uniform float flash;varying float vAlpha;
    void main(){if(vAlpha<.01)discard;gl_FragColor=vec4(color*(.5+flash*2.0),vAlpha*.3);}`;

  // Tileable fractured-rock normal map, so the plain keeps detail between its vertices.
  function createRockNormals(size = 256) {
    const random = seeded(3313), height = new Float32Array(size * size), data = new Uint8Array(size * size * 4);
    for (let cells = 4, weight = 1; cells <= 64; cells *= 2, weight *= 0.56) {
      const lattice = Float32Array.from({ length: cells * cells }, random);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const px = x / size * cells, py = y / size * cells, i = Math.floor(px), j = Math.floor(py);
        const u = px - i, v = py - j, fu = u * u * (3 - 2 * u), fv = v * v * (3 - 2 * v);
        const at = (a, b) => lattice[(b % cells) * cells + a % cells];
        const value = (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
        height[y * size + x] += weight * (1 - Math.abs(value * 2 - 1));
      }
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const at = (a, b) => height[((b + size) % size) * size + (a + size) % size];
      const dx = (at(x - 1, y) - at(x + 1, y)) * 5, dy = (at(x, y - 1) - at(x, y + 1)) * 5, length = Math.hypot(dx, dy, 1);
      data.set([(dx / length * 0.5 + 0.5) * 255, (dy / length * 0.5 + 0.5) * 255, (0.5 / length + 0.5) * 255, 255], (y * size + x) * 4);
    }
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    return texture;
  }

  // Concentric rings grow with distance: dense near the hull, coarse at the horizon.
  function createTerrain() {
    const rings = 46, segments = 192, positions = [], indices = [], colors = [], uvs = [];
    const random = seeded(4261);
    const lattice = Float32Array.from({ length: 4096 }, random);
    const noise = (x, z) => {
      const xi = Math.floor(x), zi = Math.floor(z);
      const u = x - xi, v = z - zi, fu = u * u * (3 - 2 * u), fv = v * v * (3 - 2 * v);
      const at = (i, j) => lattice[(i & 63) * 64 + (j & 63)];
      return (at(xi, zi) * (1 - fu) + at(xi + 1, zi) * fu) * (1 - fv) + (at(xi, zi + 1) * (1 - fu) + at(xi + 1, zi + 1) * fu) * fv;
    };
    const ridge = (x, z) => 1 - Math.abs(noise(x, z) * 2 - 1);
    for (let ring = 0; ring <= rings; ring++) {
      const reach = Math.pow(ring / rings, 2.2);
      for (let segment = 0; segment <= segments; segment++) {
        const angle = segment / segments * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
        const square = (HULL + 0.5) / Math.max(Math.abs(c), Math.abs(s));
        const radius = square + (620 - square) * reach;
        const x = c * radius, z = s * radius, away = Math.min(1, (radius - square) / 60);
        // Wrap-safe because x/z, not the angle, drive the height field.
        const rock = ridge(x * 0.035 + 31, z * 0.035 + 31) ** 2 * 7 + ridge(x * 0.11 + 9, z * 0.11 + 9) * 1.7 + noise(x * 0.4, z * 0.4) * 0.5;
        positions.push(x, -2.2 + (rock - 2.5) * away + ridge(x * 0.009, z * 0.009) ** 3 * 46 * reach, z);
        const tone = 0.35 + noise(x * 0.09 + 5, z * 0.09) * 0.5 + ridge(x * 0.035 + 31, z * 0.035 + 31) * 0.6;
        uvs.push(x * 0.032, z * 0.032);
        colors.push(tone, tone * 0.96, tone * 0.9);
        if (ring < rings && segment < segments) {
          const a = ring * (segments + 1) + segment, b = a + segments + 1;
          indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: 0x1c1916, vertexColors: true, roughness: 0.94, metalness: 0.05, envMapIntensity: 0.35,
      emissive: 0x8fa8d0, emissiveIntensity: 0, fog: false,
      normalMap: createRockNormals()
    }));
    mesh.name = 'Exterior · Acheron terrain';
    return mesh;
  }

  // Polyhedra are not indexed: average the normals of coincident vertices.
  function smoothNormals(geometry) {
    geometry.computeVertexNormals();
    const { position, normal } = geometry.attributes, sums = new Map(), keys = [];
    for (let i = 0; i < position.count; i++) {
      const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => v.toFixed(4)).join();
      if (!sums.has(key)) sums.set(key, new THREE.Vector3());
      keys.push(key);
      sums.get(key).add(new THREE.Vector3().fromBufferAttribute(normal, i));
    }
    sums.forEach((sum) => sum.normalize());
    keys.forEach((key, i) => { const n = sums.get(key); normal.setXYZ(i, n.x, n.y, n.z); });
  }

  // Two instanced levels of detail; the far population is never seen closer than ~120 m.
  function createAsteroids() {
    const random = seeded(1187), group = new THREE.Group(), dummy = new THREE.Object3D();
    group.name = 'Exterior · asteroid belt';
    const material = new THREE.MeshStandardMaterial({ color: 0x37322d, roughness: 0.96, metalness: 0.08, envMapIntensity: 0.25, fog: false });
    for (const [detail, count, near, far] of [[11, 34, 104, 170], [2, 130, 170, 420]]) {
      const geometry = new THREE.IcosahedronGeometry(1, detail), position = geometry.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).normalize();
        const bump = Math.sin(v.x * 3.1 + v.y * 1.7) * 0.16 + Math.sin(v.y * 5.3 - v.z * 4.1) * 0.1 + Math.sin(v.z * 11 + v.x * 9) * 0.045 + Math.sin(v.x * 23 + v.y * 19) * Math.sin(v.z * 21) * 0.03;
        v.multiplyScalar(0.86 + bump);
        position.setXYZ(i, v.x, v.y * 0.78, v.z);
      }
      smoothNormals(geometry);
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.frustumCulled = false; // Instances surround the camera.
      for (let i = 0; i < count; i++) {
        const angle = random() * Math.PI * 2, radius = near + (far - near) * random(), size = 0.7 + random() ** 4 * (detail > 1 ? 7 : 13);
        dummy.position.set(Math.cos(angle) * radius, -16 - random() * 75, Math.sin(angle) * radius);
        dummy.rotation.set(random() * 6.3, random() * 6.3, random() * 6.3);
        dummy.scale.set(size * (0.7 + random() * 0.6), size, size * (0.7 + random() * 0.6));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      group.add(mesh);
    }
    return group;
  }

  function createPrecipitation(uniforms) {
    const random = seeded(5077), count = 5200, positions = new Float32Array(count * 6), tails = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      for (let axis = 0; axis < 3; axis++) positions[i * 6 + axis] = positions[i * 6 + 3 + axis] = random();
      tails[i * 2 + 1] = 1;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('tail', new THREE.BufferAttribute(tails, 1));
    const lines = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({
      vertexShader: RAIN_VERTEX, fragmentShader: RAIN_FRAGMENT, uniforms,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    lines.frustumCulled = false;
    lines.name = 'Exterior · precipitation';
    return lines;
  }

  class Atmosphere {
    constructor({ renderer, scene, camera, lights, onWeather, onStrike }) {
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.lights = lights;
      this.onWeather = onWeather;
      this.onStrike = onStrike;
      this.random = seeded(20261222);
      this.supported = renderer.capabilities.isWebGL2;
      this.reducedMotion = false;
      this.phase = 0;
      this.phaseTime = 0;
      this.storm = SCHEDULE[0][1];
      this.time = 0;
      this.flash = 0;
      this.nextStrike = 5;
      this.disposed = false;
      const value = (v) => ({ value: v });
      const shared = {
        inverseProjection: value(camera.projectionMatrixInverse), cameraToWorld: value(camera.matrixWorld),
        sunDirection: value(new THREE.Vector3(0.4, 0.8, 0.4)), sunColor: value(new THREE.Color()),
        cloudColor: value(new THREE.Color()), shadeColor: value(new THREE.Color()),
        biome: value(0), storm: value(this.storm), flash: value(0)
      };
      this.uniforms = {
        ...shared, depthImage: value(null), noiseMap: value(this.supported ? createNoise() : null),
        shadowMap: value(null), shadowMatrix: value(new THREE.Matrix4()), shadowAvailable: value(0),
        hazeColor: value(new THREE.Color()), hazeDensity: value(0.012), cloudDensity: value(0),
        flashPosition: value(new THREE.Vector3()), drift: value(new THREE.Vector2()),
        slabTop: value(14), slabBottom: value(-90), stepCount: value(STEPS.high),
        lampPosition: value([0, 1, 2].map(() => new THREE.Vector3())), lampColor: value([0, 1, 2].map(() => new THREE.Color(0))),
        puffShape: value(Array.from({ length: PUFFS }, () => new THREE.Vector4(0, 0, 0, 1))), puffMedium: value(Array.from({ length: PUFFS }, () => new THREE.Vector2(0, 1)))
      };
      this.volumeMaterial = this.supported ? new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
        fragmentShader: VOLUME_FRAGMENT, uniforms: this.uniforms, depthTest: false, depthWrite: false, toneMapped: false
      }) : null;

      this.group = new THREE.Group();
      this.group.name = 'Exterior · sky and weather';
      // Drawn after opaque geometry at the far plane: only uncovered pixels are shaded.
      this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: shared, depthWrite: false, toneMapped: false
      }));
      this.sky.name = 'Exterior · sky';
      this.sky.frustumCulled = false;
      this.sky.renderOrder = 1000;
      this.terrain = createTerrain();
      this.asteroids = createAsteroids();
      this.rainUniforms = { fall: value(new THREE.Vector3()), focus: value(new THREE.Vector3()), time: value(0),
        streak: value(0), color: value(new THREE.Color()), storm: shared.storm, flash: shared.flash };
      this.rain = createPrecipitation(this.rainUniforms);
      this.group.add(this.sky, this.terrain, this.asteroids, this.rain);
      scene.add(this.group);
      this.setBiome('space');
    }

    setBiome(name) {
      const biome = BIOMES[name];
      if (!biome) throw new RangeError(`Unknown biome: ${name}`);
      this.biomeName = name;
      this.biome = biome;
      const u = this.uniforms;
      u.biome.value = biome.id;
      u.slabTop.value = biome.top;
      u.slabBottom.value = biome.bottom;
      u.cloudDensity.value = biome.density;
      u.cloudColor.value.setHex(biome.cloud).convertSRGBToLinear();
      u.shadeColor.value.setHex(biome.shade).convertSRGBToLinear();
      this.rainUniforms.fall.value.fromArray(biome.fall);
      this.rainUniforms.streak.value = biome.streak;
      this.rainUniforms.color.value.setHex(biome.drops).convertSRGBToLinear();
      this.terrain.visible = name === 'acheron';
      this.asteroids.visible = name === 'space';
    }

    setQuality(profile) {
      this.uniforms.stepCount.value = STEPS[profile] || STEPS.high;
      // The step length changes with the profile; optical density does not.
      this.rain.geometry.setDrawRange(0, profile === 'mobile' ? 3200 : Infinity);
    }

    // Close cinematic cameras (inside a rib cage) must not see the exterior medium.
    get volumeActive() { return this.supported && !this.disposed && this.camera.near >= 0.05; }

    update(deltaSeconds, focus) {
      if (this.disposed) return;
      const delta = Math.max(0, Math.min(1, deltaSeconds));
      this.phaseTime += delta;
      if (this.phaseTime >= SCHEDULE[this.phase][2]) {
        this.phaseTime = 0;
        this.phase = (this.phase + 1) % SCHEDULE.length;
        this.onWeather?.(this.biome.phases[SCHEDULE[this.phase][0]], SCHEDULE[this.phase][0]);
      }
      this.storm += (SCHEDULE[this.phase][1] - this.storm) * (1 - Math.exp(-delta / 6));
      const u = this.uniforms;
      if (!this.reducedMotion) {
        this.time += delta;
        const gust = delta * (0.6 + this.storm * 1.6);
        u.drift.value.x += this.biome.wind[0] * gust;
        u.drift.value.y += this.biome.wind[1] * gust;
        this.asteroids.rotation.y += delta * 0.0012;
      }
      this.updateLightning(delta);
      u.storm.value = this.storm;
      u.flash.value = this.flash;
      this.terrain.material.emissiveIntensity = this.flash * 0.22;
      this.rain.visible = !this.reducedMotion && this.storm > 0.2;
      this.rainUniforms.time.value = this.time;
      if (focus) this.rainUniforms.focus.value.set(focus.x, 0, focus.z);

      const { dirLight, redEmergency, bioGreen } = this.lights;
      u.sunDirection.value.copy(dirLight.position).sub(dirLight.target.position).normalize();
      u.sunColor.value.copy(dirLight.color).multiplyScalar(dirLight.intensity);
      if (this.scene.fog) u.hazeColor.value.copy(this.scene.fog.color).lerp(dirLight.color, 0.35).multiplyScalar(1.4);
      [redEmergency, bioGreen].forEach((lamp, index) => {
        u.lampPosition.value[index].copy(lamp.position);
        u.lampColor.value[index].copy(lamp.color).multiplyScalar(lamp.intensity);
      });
    }

    updateLightning(delta) {
      // One soft pulse per strike, at least 4 s apart; never with reduced motion.
      this.flash *= Math.exp(-delta * 5.5);
      if (this.flash < 0.004) this.flash = 0;
      if (this.reducedMotion) { this.flash = 0; return; }
      if (this.storm < 0.6) return;
      this.nextStrike -= delta;
      if (this.nextStrike > 0) return;
      this.nextStrike = 4 + this.random() * 8;
      const angle = this.random() * Math.PI * 2, radius = HULL + 25 + this.random() * 60;
      const y = this.biomeName === 'space' ? -45 : 16;
      this.uniforms.flashPosition.value.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      this.flash = 0.6 + this.random() * 0.4;
      this.onStrike?.(this.uniforms.flashPosition.value.x, this.uniforms.flashPosition.value.z);
    }

    // Steam effects and ground-mist props become real density in the same medium. Their
    // translucent stand-in meshes are only shown when volumetrics are unavailable.
    setPuffs(effects, mists = []) {
      const { puffShape, puffMedium } = this.uniforms, active = this.volumeActive;
      let index = 0;
      for (const effect of effects) {
        if (!(effect.steamCloud || effect.cryoVapor || effect.derelictMist) || !effect.group) continue;
        const slot = active && index < PUFFS ? index++ : -1;
        effect.group.visible = slot < 0;
        if (slot < 0) continue;
        const progress = Math.min(1, effect.age / effect.lifetime), p = effect.group.position;
        puffShape.value[slot].set(p.x, p.y + 0.6 + progress * 1.8, p.z, 2 + progress * 2.4);
        puffMedium.value[slot].set(0.9 * Math.min(1, progress * 8) * (1 - progress), 0.8);
      }
      for (const mist of mists) {
        const slot = active && mist.visible && index < PUFFS ? index++ : -1;
        for (const child of mist.children) child.visible = slot < 0;
        if (slot < 0) continue;
        puffShape.value[slot].set(mist.position.x, 0.2, mist.position.z, 8.5);
        puffMedium.value[slot].set(0.42, 4.5);
      }
      while (index < PUFFS) puffMedium.value[index++].x = 0;
    }

    // Called by the render pipeline once scene depth and the shadow map are up to date.
    prepareVolume(depthTexture) {
      const u = this.uniforms, shadow = this.lights.dirLight.shadow;
      u.depthImage.value = depthTexture;
      const available = this.renderer.shadowMap.enabled && this.lights.dirLight.castShadow && !!shadow.map;
      u.shadowAvailable.value = available ? 1 : 0;
      u.shadowMap.value = available ? shadow.map.texture : null;
      u.shadowMatrix.value = shadow.matrix;
      return this.volumeMaterial;
    }

    getDiagnostics() {
      return { biome: this.biomeName, phase: SCHEDULE[this.phase][0], storm: this.storm, flash: this.flash,
        volumetric: this.volumeActive, steps: this.uniforms.stepCount.value, reducedMotion: this.reducedMotion };
    }

    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      this.scene.remove(this.group);
      this.group.traverse((object) => { object.geometry?.dispose(); object.material?.dispose(); });
      this.volumeMaterial?.dispose();
      this.terrain.material.normalMap.dispose();
      this.uniforms.noiseMap.value?.dispose();
    }
  }

  window.HiveAtmosphere = Object.freeze({
    biomes: BIOMES, schedule: SCHEDULE,
    create(options) { return new Atmosphere(options); }
  });
})();
