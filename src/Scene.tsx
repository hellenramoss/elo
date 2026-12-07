import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  Expand,
  RotateCcw,
  Move,
  Layers3,
  Plus,
  Minus,
  RotateCw,
  Focus,
} from "lucide-react";
import type { Phase, Stage } from "./domain";

type Props = {
  phase: Phase;
  stage: Stage;
  focusRequest?: { name: string; id: number } | null;
};
const descriptions: Record<string, string> = {
  Útero:
    "Órgão onde a gestação se desenvolve. Esta é uma representação educativa em corte.",
  Endométrio:
    "Revestimento interno do útero, acompanhado durante o preparo endometrial.",
  Ovários:
    "Os ovários contêm os folículos. Seu desenvolvimento pode ser acompanhado por ultrassom.",
  "Visão geral":
    "Estudo visual ilustrativo. Não representa exames, idade gestacional ou desenvolvimento individual.",
};

export default function Scene({ phase, stage, focusRequest }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const reset = useRef<() => void>(() => {});
  const updateSelection = useRef<(name: string, isolate: boolean) => void>(
    () => {},
  );
  const zoom = useRef<(direction: number) => void>(() => {});
  const rotate = useRef<() => void>(() => {});
  const [selected, setSelected] = useState(
    phase === "pre" ? "Útero" : "Visão geral",
  );
  const [available, setAvailable] = useState(true);
  const [cutaway, setCutaway] = useState(true);
  const [isolated, setIsolated] = useState(false);
  const selectStructure = (name: string) => {
    if (name === "Endométrio") setCutaway(true);
    setSelected(name);
  };

  useEffect(() => {
    setSelected(phase === "pre" ? "Útero" : "Visão geral");
    setIsolated(false);
  }, [phase]);
  useEffect(() => {
    if (phase === "pre" && focusRequest) selectStructure(focusRequest.name);
  }, [focusRequest, phase]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setAvailable(false);
      return;
    }
    setAvailable(true);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      "aria-label",
      phase === "pre"
        ? "Representação 3D esquemática do útero e ovários"
        : "Estudo visual 3D esquemático do bebê",
    );
    renderer.domElement.setAttribute("role", "img");
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
    camera.position.set(0, 0.15, 8.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.enablePan = false;
    controls.minDistance = 5;
    controls.maxDistance = 12;
    controls.minPolarAngle = 0.5;
    controls.maxPolarAngle = 2.6;
    const home = () => {
      camera.position.set(0, 0.15, 8.5);
      if (phase === "pre") group.rotation.set(0.08, -0.12, -0.04);
      else group.rotation.set(0, 0, -0.25);
      controls.target.set(0, 0, 0);
      controls.update();
      renderer.render(scene, camera);
    };
    reset.current = home;
    zoom.current = (direction) => {
      const offset = camera.position.clone().sub(controls.target);
      const distance = THREE.MathUtils.clamp(
        offset.length() * (direction > 0 ? 0.85 : 1.15),
        controls.minDistance,
        controls.maxDistance,
      );
      camera.position.copy(controls.target).add(offset.setLength(distance));
      controls.update();
      renderer.render(scene, camera);
    };
    scene.add(new THREE.AmbientLight(0xfff3ea, 2.1));
    const light = new THREE.DirectionalLight(0xfff6ea, 3.2);
    light.position.set(-3, 5, 5);
    scene.add(light);
    const rim = new THREE.DirectionalLight(0xb9cfc3, 2);
    rim.position.set(3, -1, -2);
    scene.add(rim);
    const group = new THREE.Group();
    scene.add(group);
    const material = (color: number, extra = {}) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.42,
        metalness: 0.03,
        ...extra,
      });
    const rose = material(0xb66f72);
    const blush = material(0xe4aba2);
    const inner = material(0x823f50);
    const pearl = material(0xf5dac5);
    const ovary = material(0xc59685);
    const meshes: THREE.Mesh[] = [];
    const sourceMaterials = new Set<THREE.Material>();
    function add(
      geometry: THREE.BufferGeometry,
      mat: THREE.Material,
      name: string,
      pos = [0, 0, 0],
      scale = [1, 1, 1],
    ) {
      const mesh = new THREE.Mesh(geometry, mat.clone());
      sourceMaterials.add(mat);
      mesh.position.set(...(pos as [number, number, number]));
      mesh.scale.set(...(scale as [number, number, number]));
      mesh.userData.structure = name;
      group.add(mesh);
      meshes.push(mesh);
      return mesh;
    }
    function tube(
      points: number[][],
      radius: number,
      mat: THREE.Material,
      name: string,
    ) {
      return add(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            points.map(
              (p) => new THREE.Vector3(...(p as [number, number, number])),
            ),
          ),
          48,
          radius,
          12,
          false,
        ),
        mat,
        name,
      );
    }
    if (phase === "pre") {
      const shape = new THREE.Shape();
      shape.moveTo(-0.18, -1.5);
      shape.bezierCurveTo(-0.38, -0.5, -1.2, -0.1, -1.1, 0.85);
      shape.bezierCurveTo(-1.0, 1.5, -0.45, 1.3, 0, 1.05);
      shape.bezierCurveTo(0.45, 1.3, 1, 1.5, 1.1, 0.85);
      shape.bezierCurveTo(1.2, -0.1, 0.38, -0.5, 0.18, -1.5);
      shape.closePath();
      add(
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.3,
          bevelEnabled: true,
          bevelSegments: 5,
          steps: 1,
          bevelSize: 0.14,
          bevelThickness: 0.14,
          curveSegments: 32,
        }),
        rose,
        "Útero",
      );
      if (cutaway) {
        const lining = new THREE.Shape();
        lining.moveTo(0, -1.1);
        lining.bezierCurveTo(-0.14, -0.1, -0.8, 0.45, -0.65, 0.85);
        lining.quadraticCurveTo(0, 0.65, 0.65, 0.85);
        lining.bezierCurveTo(0.8, 0.45, 0.14, -0.1, 0, -1.1);
        add(
          new THREE.ShapeGeometry(lining, 40),
          inner,
          "Endométrio",
          [0, 0, 0.465],
        );
        tube(
          [
            [0, -1, 0.49],
            [0, -0.25, 0.49],
            [-0.25, 0.38, 0.49],
            [-0.58, 0.7, 0.49],
          ],
          0.035,
          blush,
          "Endométrio",
        );
        tube(
          [
            [0, -0.25, 0.49],
            [0.25, 0.38, 0.49],
            [0.58, 0.7, 0.49],
          ],
          0.035,
          blush,
          "Endométrio",
        );
      }
      for (const side of [-1, 1]) {
        tube(
          [
            [side * 0.9, 1, 0.1],
            [side * 1.6, 1.3, 0.1],
            [side * 2.1, 0.9, 0.08],
            [side * 1.85, 0.45, 0.1],
          ],
          0.115,
          blush,
          "Útero",
        );
        add(
          new THREE.SphereGeometry(0.43, 32, 24),
          ovary,
          "Ovários",
          [side * 1.9, 0.02, 0.08],
          [1, 0.78, 0.7],
        );
        for (let n = 0; n < 6; n++) {
          const angle = (n * Math.PI) / 3;
          const size = stage === "stimulation" ? 0.1 + (n % 3) * 0.025 : 0.075;
          add(new THREE.SphereGeometry(size, 16, 12), pearl, "Ovários", [
            side * 1.9 + Math.cos(angle) * 0.23,
            0.02 + Math.sin(angle) * 0.19,
            0.34,
          ]);
        }
      }
      group.rotation.set(0.08, -0.12, -0.04);
    } else {
      // Original geometric study, intentionally not a medically accurate fetal model.
      const skin = material(0xdba993);
      add(
        new THREE.SphereGeometry(0.72, 48, 32),
        skin,
        "Visão geral",
        [-0.25, 0.68, 0],
        [1, 1.06, 0.92],
      );
      add(
        new THREE.SphereGeometry(0.69, 48, 32),
        blush,
        "Visão geral",
        [0.15, -0.42, 0],
        [0.83, 1.2, 0.78],
      );
      tube(
        [
          [-0.35, -0.2, 0.4],
          [-0.82, -0.25, 0.55],
          [-0.87, 0.12, 0.55],
          [-0.58, 0.3, 0.5],
        ],
        0.17,
        skin,
        "Visão geral",
      );
      tube(
        [
          [0.48, -0.2, 0.3],
          [0.8, -0.55, 0.4],
          [0.58, -0.75, 0.65],
          [0.1, -0.4, 0.7],
        ],
        0.17,
        skin,
        "Visão geral",
      );
      tube(
        [
          [-0.1, -0.9, 0.1],
          [-0.55, -1.1, 0.35],
          [-0.7, -0.75, 0.55],
          [-0.35, -0.6, 0.65],
        ],
        0.21,
        skin,
        "Visão geral",
      );
      tube(
        [
          [0.4, -0.95, 0.05],
          [0.85, -1.1, 0.2],
          [0.87, -0.65, 0.3],
          [0.6, -0.45, 0.4],
        ],
        0.2,
        skin,
        "Visão geral",
      );
      add(
        new THREE.SphereGeometry(2, 48, 32),
        material(0xded2bc, {
          transparent: true,
          opacity: 0.08,
          side: THREE.BackSide,
        }),
        "Visão geral",
        [0, 0, -0.3],
        [1, 1.1, 0.7],
      );
      group.rotation.z = -0.25;
    }
    rotate.current = () => {
      group.rotation.y += Math.PI / 8;
      renderer.render(scene, camera);
    };
    updateSelection.current = (name, isolate) => {
      for (const mesh of meshes) {
        const active = mesh.userData.structure === name;
        mesh.visible = !isolate || active;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(active && phase === "pre" ? 0x68422a : 0);
        mat.emissiveIntensity = active ? 0.18 : 0;
      }
      renderer.render(scene, camera);
    };
    const raycaster = new THREE.Raycaster();
    let pointerStart = { x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      pointerStart = { x: e.clientX, y: e.clientY };
    };
    const pick = (e: PointerEvent) => {
      if (
        Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) > 6
      )
        return;
      const box = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(
        new THREE.Vector2(
          ((e.clientX - box.left) / box.width) * 2 - 1,
          (-(e.clientY - box.top) / box.height) * 2 + 1,
        ),
        camera,
      );
      const hit = raycaster.intersectObjects(
        meshes.filter((mesh) => mesh.visible),
      )[0];
      if (hit) setSelected(hit.object.userData.structure);
    };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointerup", pick);
    const observer = new ResizeObserver(() => {
      const w = element.clientWidth,
        h = element.clientHeight;
      if (w && h) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.render(scene, camera);
      }
    });
    observer.observe(element);
    const render = () => renderer.render(scene, camera);
    controls.addEventListener("change", render);
    const lost = (event: Event) => {
      event.preventDefault();
      setAvailable(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      controls.removeEventListener("change", render);
      observer.disconnect();
      controls.dispose();
      meshes.forEach((m) => m.geometry.dispose());
      const materials = new Set(
        meshes.flatMap((m) =>
          Array.isArray(m.material) ? m.material : [m.material],
        ),
      );
      [rose, blush, inner, pearl, ovary].forEach((m) => materials.add(m));
      sourceMaterials.forEach((m) => materials.add(m));
      materials.forEach((m) => m.dispose());
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointerup", pick);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [phase, stage, cutaway]);
  useEffect(() => {
    updateSelection.current(selected, isolated);
  }, [selected, isolated, phase, stage, cutaway]);

  return (
    <section className="viewer" aria-label="Explorar em 3D">
      <div className="viewer-top">
        <span className="pill">
          <span className="dot" />{" "}
          {phase === "pre"
            ? "Seu corpo em perspectiva"
            : "Estudo visual do desenvolvimento"}
        </span>
        <span className="viewer-tag">3D INTERATIVO</span>
      </div>
      <div className="scene-host" ref={host} data-testid="scene" />
      {!available && (
        <div className="scene-fallback">
          <Layers3 size={46} />
          <h3>Uma outra forma de explorar</h3>
          <p>
            O 3D não está disponível neste navegador. As explicações e os
            registros continuam acessíveis abaixo.
          </p>
        </div>
      )}
      <div className="scene-controls">
        <button
          title="Restaurar visão"
          aria-label="Restaurar visão 3D"
          onClick={() => reset.current()}
        >
          <RotateCcw size={17} />
        </button>
        <button
          aria-label="Aproximar modelo 3D"
          onClick={() => zoom.current(1)}
        >
          <Plus size={17} />
        </button>
        <button aria-label="Afastar modelo 3D" onClick={() => zoom.current(-1)}>
          <Minus size={17} />
        </button>
        <button aria-label="Girar modelo 3D" onClick={() => rotate.current()}>
          <RotateCw size={17} />
        </button>
        {phase === "pre" && (
          <button
            aria-pressed={cutaway}
            onClick={() => {
              if (cutaway && selected === "Endométrio") setSelected("Útero");
              setCutaway((v) => !v);
            }}
          >
            <Layers3 size={16} /> {cutaway ? "Ocultar corte" : "Mostrar corte"}
          </button>
        )}
        <span>
          <Move size={14} /> Arraste para girar · aproxime com dois dedos
        </span>
      </div>
      <div className="structure-tabs" aria-label="Estruturas">
        {(phase === "pre"
          ? ["Útero", "Endométrio", "Ovários"]
          : ["Visão geral"]
        ).map((name) => (
          <button
            key={name}
            aria-pressed={selected === name}
            onClick={() => selectStructure(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {phase === "pre" && (
        <div className="isolate-control">
          <button
            className="text-button"
            aria-pressed={isolated}
            onClick={() => setIsolated((v) => !v)}
          >
            <Focus size={15} />
            {isolated
              ? "Mostrar todas as estruturas"
              : "Isolar estrutura selecionada"}
          </button>
        </div>
      )}
      <div className="structure-description" aria-live="polite">
        <Expand size={17} />
        <p>
          <strong>{selected}.</strong> {descriptions[selected]}
        </p>
      </div>
      <div className="scene-disclaimer">
        Ilustração esquemática · não representa seus exames
        {phase !== "pre" && " nem uma semana específica da gestação"}
      </div>
    </section>
  );
}
