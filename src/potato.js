import * as THREE from 'three'

export async function makePotato() {
  const loader = new THREE.TextureLoader()
  const [mesh, skin, relief] = await Promise.all([
    fetch('./tuber.bin').then(r => r.arrayBuffer()),
    loader.loadAsync('./skin.webp'),
    loader.loadAsync('./relief.webp')
  ])
  const geometry = new THREE.PlaneGeometry(1, 1, 256, 384)
  geometry.setAttribute('position', new THREE.BufferAttribute(
    Float32Array.from(new Int16Array(mesh), value => value / 18000), 3
  ))
  // The two edges of the grid meet along the back of the potato.
  for (const texture of [skin, relief]) {
    texture.wrapT = THREE.RepeatWrapping
    texture.anisotropy = 4
  }
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { tint: {value:new THREE.Vector3(1,1,1)}, cut: { value: -2 }, up: { value: new THREE.Vector3(0,0,1) }, skin: { value: skin }, relief: { value: relief } },
    vertexShader: `
      varying vec2 tex;
      varying float sliced;
      uniform vec3 up;
      uniform float cut;
      varying vec3 eye;
      varying mat3 orientation;
      void main() {
        tex = uv;
        orientation = normalMatrix;
        sliced = cut-dot(up,position);
        vec4 pos = modelViewMatrix * vec4(position,1.);
        eye = -pos.xyz;
        gl_Position = projectionMatrix * pos;
      }`,
    fragmentShader: `
      varying mat3 orientation;
      varying vec2 tex;
      varying float sliced;
      uniform vec3 up;
      uniform float cut;
      varying vec3 eye;
      uniform vec3 tint;
      uniform sampler2D skin;
      uniform sampler2D relief;
      void main() {
        if (sliced > 0.) discard;
        vec3 N = normalize(orientation * (texture2D(relief,tex).rgb * 2. - 1.));
        vec3 broad = normalize(orientation * (textureLod(relief,tex,5.5).rgb * 2. - 1.));
        vec3 V = normalize(eye);
        vec3 albedo = tint * pow(texture2D(skin,tex).rgb,vec3(2.2));
        float exposed = smoothstep(-.047,-.018,sliced);
        albedo = mix(albedo,vec3(.92,.72,.36),exposed);

        vec3 sun = normalize(vec3(-.72,.92,.74));
        vec3 earth = normalize(vec3(.64,-.83,-.63));
        float incidence = dot(mix(broad,N,.70),sun);
        float diffuse = (incidence + sqrt(incidence*incidence + .095))*.48;
        float occlusion = smoothstep(.015,.39,albedo.r);
        float horizon = pow(1.-clamp(dot(broad,V),0.,1.),3.);
        vec3 light = vec3(.028,.025,.034) + vec3(1.48,1.47,1.43)*diffuse;
        vec3 color = albedo * light;
        color += occlusion*vec3(.084,.072,.054)*pow(max(0.,dot(N,normalize(sun+V))),12.);
        color += (cut < -1. ? 1. : .14)*(vec3(.09,.23,.55)*(.36 + horizon))*pow(max(0.,dot(mix(broad,N,.28),earth)),2.)*occlusion;
        color += (cut < -1. ? 1. : .05)*vec3(.44,.67,1.)*horizon*smoothstep(.22,.91,dot(broad,earth));
        color += vec3(1.,.79,.46)*horizon*max(0.,dot(broad,sun))*.8;
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }))
}
