import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Expand, RotateCcw, Move, Layers3 } from 'lucide-react';
import type { Phase, Stage } from './domain';

type Props = { phase: Phase; stage: Stage };
const descriptions: Record<string, string> = {
  'Útero': 'Órgão onde a gestação se desenvolve. Esta é uma representação educativa em corte.',
  'Endométrio': 'Revestimento interno do útero, acompanhado durante o preparo endometrial.',
  'Ovários': 'Os ovários contêm os folículos. Seu desenvolvimento pode ser acompanhado por ultrassom.',
  'Visão geral': 'Estudo visual ilustrativo. Não representa exames, idade gestacional ou desenvolvimento individual.',
};

export default function Scene({ phase, stage }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const reset = useRef<() => void>(() => {});
  const [selected, setSelected] = useState(phase === 'pre' ? 'Útero' : 'Visão geral');
  const [available, setAvailable] = useState(true);
  const [cutaway, setCutaway] = useState(true);

  useEffect(() => { setSelected(phase === 'pre' ? 'Útero' : 'Visão geral'); }, [phase]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { setAvailable(false); return; }
    setAvailable(true);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', phase === 'pre' ? 'Representação 3D esquemática do útero e ovários' : 'Estudo visual 3D esquemático do bebê');
    renderer.domElement.setAttribute('role', 'img');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, .1, 50);
    camera.position.set(0, .15, 8.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.enablePan = false;
    controls.minDistance = 5; controls.maxDistance = 12;
    controls.minPolarAngle = .5; controls.maxPolarAngle = 2.6;
    const home = () => { camera.position.set(0, .15, 8.5); controls.target.set(0, 0, 0); controls.update(); };
    reset.current = home;
    scene.add(new THREE.AmbientLight(0xfff3ea, 2.1));
    const light = new THREE.DirectionalLight(0xfff6ea, 3.2); light.position.set(-3, 5, 5); scene.add(light);
    const rim = new THREE.DirectionalLight(0xb9cfc3, 2); rim.position.set(3, -1, -2); scene.add(rim);
    const group = new THREE.Group(); scene.add(group);
    const material = (color: number, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .42, metalness: .03, ...extra });
    const rose = material(0xb66f72); const blush = material(0xe4aba2); const inner = material(0x823f50);
    const pearl = material(0xf5dac5); const ovary = material(0xc59685);
    const meshes: THREE.Mesh[] = [];
    function add(geometry: THREE.BufferGeometry, mat: THREE.Material, name: string, pos = [0, 0, 0], scale = [1, 1, 1]) {
      const mesh = new THREE.Mesh(geometry, mat); mesh.position.set(...pos as [number, number, number]); mesh.scale.set(...scale as [number, number, number]); mesh.userData.structure = name; group.add(mesh); meshes.push(mesh); return mesh;
    }
    function tube(points: number[][], radius: number, mat: THREE.Material, name: string) {
      return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p as [number, number, number]))), 48, radius, 12, false), mat, name);
    }
    if (phase === 'pre') {
      const shape = new THREE.Shape();
      shape.moveTo(-.18, -1.5); shape.bezierCurveTo(-.38, -.5, -1.2, -.1, -1.1, .85);
      shape.bezierCurveTo(-1.0, 1.5, -.45, 1.3, 0, 1.05);
      shape.bezierCurveTo(.45, 1.3, 1, 1.5, 1.1, .85);
      shape.bezierCurveTo(1.2, -.1, .38, -.5, .18, -1.5); shape.closePath();
      add(new THREE.ExtrudeGeometry(shape, { depth: .3, bevelEnabled: true, bevelSegments: 5, steps: 1, bevelSize: .14, bevelThickness: .14, curveSegments: 32 }), rose, 'Útero');
      if (cutaway) {
        const lining = new THREE.Shape(); lining.moveTo(0, -1.1); lining.bezierCurveTo(-.14, -.1, -.8, .45, -.65, .85); lining.quadraticCurveTo(0, .65, .65, .85); lining.bezierCurveTo(.8, .45, .14, -.1, 0, -1.1);
        add(new THREE.ShapeGeometry(lining, 40), inner, 'Endométrio', [0, 0, .465]);
        tube([[0,-1, .49],[0,-.25,.49],[-.25,.38,.49],[-.58,.7,.49]], .035, blush, 'Endométrio');
        tube([[0,-.25,.49],[.25,.38,.49],[.58,.7,.49]], .035, blush, 'Endométrio');
      }
      for (const side of [-1, 1]) {
        tube([[side*.9,1,.1],[side*1.6,1.3,.1],[side*2.1,.9,.08],[side*1.85,.45,.1]], .115, blush, 'Útero');
        add(new THREE.SphereGeometry(.43, 32, 24), ovary, 'Ovários', [side*1.9,.02,.08], [1,.78,.7]);
        for (let n = 0; n < 6; n++) {
          const angle = n*Math.PI/3;
          const size = stage === 'stimulation' ? .10 + (n%3)*.025 : .075;
          add(new THREE.SphereGeometry(size, 16, 12), pearl, 'Ovários', [side*1.9 + Math.cos(angle)*.23, .02 + Math.sin(angle)*.19, .34]);
        }
      }
      group.rotation.set(.08,-.12,-.04);
    } else {
      // Original geometric study, intentionally not a medically accurate fetal model.
      const skin = material(0xdba993);
      add(new THREE.SphereGeometry(.72, 48, 32), skin, 'Visão geral', [-.25,.68,0], [1,1.06,.92]);
      add(new THREE.SphereGeometry(.69, 48, 32), blush, 'Visão geral', [.15,-.42,0], [.83,1.2,.78]);
      tube([[-.35,-.2,.4],[-.82,-.25,.55],[-.87,.12,.55],[-.58,.3,.5]], .17, skin, 'Visão geral');
      tube([[.48,-.2,.3],[.8,-.55,.4],[.58,-.75,.65],[.1,-.4,.7]], .17, skin, 'Visão geral');
      tube([[-.1,-.9,.1],[-.55,-1.1,.35],[-.7,-.75,.55],[-.35,-.6,.65]], .21, skin, 'Visão geral');
      tube([[.4,-.95,.05],[.85,-1.1,.2],[.87,-.65,.3],[.6,-.45,.4]], .20, skin, 'Visão geral');
      add(new THREE.SphereGeometry(2, 48, 32), material(0xded2bc, { transparent: true, opacity: .08, side: THREE.BackSide }), 'Visão geral', [0,0,-.3], [1,1.1,.7]);
      group.rotation.z = -.25;
    }
    const raycaster = new THREE.Raycaster();
    let pointerStart = { x: 0, y: 0 };
    const down = (e: PointerEvent) => { pointerStart = { x: e.clientX, y: e.clientY }; };
    const pick = (e: PointerEvent) => {
      if (Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>6) return;
      const box = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1), camera);
      const hit = raycaster.intersectObjects(meshes)[0];
      if (hit) setSelected(hit.object.userData.structure);
    };
    renderer.domElement.addEventListener('pointerdown', down); renderer.domElement.addEventListener('pointerup', pick);
    const observer = new ResizeObserver(() => {
      const w = element.clientWidth, h = element.clientHeight;
      if (w && h) { camera.aspect = w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h); }
    }); observer.observe(element);
    let frame = 0;
    const animate = () => { frame = requestAnimationFrame(animate); controls.update(); renderer.render(scene,camera); };
    animate();
    const lost = (event: Event) => { event.preventDefault(); setAvailable(false); };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); controls.dispose();
      meshes.forEach(m => m.geometry.dispose());
      const materials = new Set(meshes.flatMap(m => Array.isArray(m.material) ? m.material : [m.material]));
      [rose, blush, inner, pearl, ovary].forEach(m => materials.add(m)); materials.forEach(m => m.dispose());
      renderer.domElement.removeEventListener('pointerdown', down); renderer.domElement.removeEventListener('pointerup', pick);
      renderer.domElement.removeEventListener('webglcontextlost', lost); renderer.dispose(); renderer.domElement.remove();
    };
  }, [phase, stage, cutaway]);

  return <section className="viewer" aria-label="Explorar em 3D">
    <div className="viewer-top"><span className="pill"><span className="dot"/> {phase === 'pre' ? 'Seu corpo em perspectiva' : 'Estudo visual do desenvolvimento'}</span><span className="viewer-tag">3D INTERATIVO</span></div>
    <div className="scene-host" ref={host} data-testid="scene" />
    {!available && <div className="scene-fallback"><Layers3 size={46}/><h3>Uma outra forma de explorar</h3><p>O 3D não está disponível neste navegador. As explicações e os registros continuam acessíveis abaixo.</p></div>}
    <div className="scene-controls"><button title="Restaurar visão" aria-label="Restaurar visão 3D" onClick={() => reset.current()}><RotateCcw size={17}/></button>{phase === 'pre' && <button aria-pressed={cutaway} onClick={() => setCutaway(v => !v)}><Layers3 size={16}/> {cutaway ? 'Ocultar corte' : 'Mostrar corte'}</button>}<span><Move size={14}/> Arraste para girar · aproxime com dois dedos</span></div>
    <div className="structure-tabs" aria-label="Estruturas">{(phase === 'pre' ? ['Útero', 'Endométrio', 'Ovários'] : ['Visão geral']).map(name => <button key={name} aria-pressed={selected === name} onClick={() => setSelected(name)}>{name}</button>)}</div>
    <div className="structure-description" aria-live="polite"><Expand size={17}/><p><strong>{selected}.</strong> {descriptions[selected]}</p></div>
    <div className="scene-disclaimer">Ilustração esquemática · não representa seus exames{phase !== 'pre' && ' nem uma semana específica da gestação'}</div>
  </section>;
}
