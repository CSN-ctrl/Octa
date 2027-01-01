/**
 * Offline bake: Onyro botany (MIT) -> WebGL-friendly GLBs for Sarakt surface only.
 * Run: node scripts/bake-onyro-plants.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";

import path from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { Document, NodeIO } from "@gltf-transform/core";
import { buildTree } from "../vendor/onyro-botany/sdk/src/recipes/botany/build.js";
import { resolveTree } from "../vendor/onyro-botany/sdk/src/recipes/botany/params.js";
import { buildBloom, BLOOMS } from "../vendor/onyro-botany/sdk/src/recipes/botany/blooms.js";
import {
  fungusMesh,
  FUNGUS_DEFAULTS,
} from "../vendor/onyro-hybrid-petal-fungus/sdk/src/recipes/alien-sheets/fungus.js";

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(repoRoot, "public/models/sarakt-world/onyro");

function sanitizeGeometry(g) {
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  for (const key of Object.keys(g.attributes)) {
    if (!["position", "normal", "uv", "color"].includes(key)) g.deleteAttribute(key);
  }
  return g;
}

function onyroBuffersToGeometry(buf) {
  if (!buf?.position?.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(buf.position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(buf.normal, 3));
  const vertCount = buf.position.length / 3;
  const uv = new Float32Array(vertCount * 2);
  if (buf.aUV) {
    for (let i = 0; i < vertCount; i++) {
      const u = buf.aUV[i * 4];
      const v = buf.aUV[i * 4 + 1];
      uv[i * 2] = (u + 1) * 0.5;
      uv[i * 2 + 1] = v;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (buf.aCol) {
    const colors = new Float32Array(vertCount * 3);
    for (let i = 0; i < vertCount; i++) {
      colors[i * 3] = buf.aCol[i * 4] / 255;
      colors[i * 3 + 1] = buf.aCol[i * 4 + 1] / 255;
      colors[i * 3 + 2] = buf.aCol[i * 4 + 2] / 255;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  g.setIndex(Array.from(buf.index));
  return sanitizeGeometry(g);
}

function fungusToGeometry(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(m.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(m.nrm, 3));
  if (m.col?.length) {
    g.setAttribute("color", new THREE.BufferAttribute(m.col, 3));
  }
  g.setIndex(m.idx);
  return sanitizeGeometry(g);
}

function countTris(geo) {
  const idx = geo.getIndex();
  return idx ? idx.count / 3 : geo.attributes.position.count / 3;
}

function geometryToGltfMesh(doc, buffer, geo, material) {
  const mesh = doc.createMesh(material.getName() ?? "mesh");
  const prim = doc.createPrimitive().setMaterial(material);
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  const accPos = doc.createAccessor("POSITION").setType("VEC3").setArray(pos.array).setBuffer(buffer);
  const accNorm = doc.createAccessor("NORMAL").setType("VEC3").setArray(norm.array).setBuffer(buffer);
  prim.setAttribute("POSITION", accPos).setAttribute("NORMAL", accNorm);
  const uv = geo.getAttribute("uv");
  if (uv) {
    prim.setAttribute("TEXCOORD_0", doc.createAccessor("TEXCOORD_0").setType("VEC2").setArray(uv.array).setBuffer(buffer));
  }
  const col = geo.getAttribute("color");
  if (col) {
    prim.setAttribute("COLOR_0", doc.createAccessor("COLOR_0").setType("VEC3").setArray(col.array).setBuffer(buffer));
  }
  const idx = geo.getIndex();
  if (idx?.array?.length) {
    const idxArray =
      idx.array instanceof Uint32Array ? idx.array : new Uint32Array(idx.array);
    prim
      .setIndices(
        doc.createAccessor("indices").setType("SCALAR").setArray(idxArray).setBuffer(buffer),
      );
  }
  mesh.addPrimitive(prim);
  return mesh;
}

async function exportGeometries(filePath, items) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene("sarakt");
  const root = doc.createNode("root");
  scene.addChild(root);
  for (const { geo, name, color, emissive } of items) {
    if (!geo) continue;
    const mat = doc
      .createMaterial(name)
      .setBaseColorFactor(color ?? [1, 1, 1, 1])
      .setRoughnessFactor(0.72)
      .setMetallicFactor(0.04)
      .setAlphaMode(emissive ? "OPAQUE" : "MASK")
      .setAlphaCutoff(0.15)
      .setDoubleSided(true);
    if (emissive) mat.setEmissiveFactor(emissive);
    const mesh = geometryToGltfMesh(doc, buffer, geo, mat);
    const node = doc.createNode(name).setMesh(mesh);
    root.addChild(node);
  }
  const io = new NodeIO();
  await io.write(filePath, doc);
}

const SARAKT_HEROES = [
  {
    id: "hero-beech",
    seed: 41,
    params: {
      species: "beech",
      engine: "ours",
      height: 12,
      crown: 1.35,
      barkColor: "#ece8f4",
      leafColor: "#5e2cb2",
      leafColor2: "#7f47e1",
      autumn: -1,
    },
  },
  {
    id: "hero-oak",
    seed: 58,
    params: {
      species: "oak",
      engine: "grove",
      height: 14,
      crown: 1.2,
      age: 0.72,
      barkColor: "#f4f0fa",
      leafColor: "#6d2cdd",
      leafColor2: "#8a46d8",
      autumn: -1,
    },
  },
  {
    id: "hero-cherry",
    seed: 73,
    params: {
      species: "cherry",
      engine: "ours",
      height: 10,
      crown: 1.1,
      droop: 0.85,
      barkColor: "#ece8f4",
      leafColor: "#7f47e1",
      leafColor2: "#a855f7",
      autumn: -1,
    },
  },
];

const LOD_Q = { low: 0.32, medium: 0.62, high: 1 };

mkdirSync(outDir, { recursive: true });

const manifest = {
  version: 1,
  source: "Onyro onyro-tools (MIT) — baked offline for WebGL",
  heroes: [],
  groundCover: [],
  accents: [],
};

for (const hero of SARAKT_HEROES) {
  const entry = { id: hero.id, seed: hero.seed, lod: {}, triangles: {} };
  const P = resolveTree(hero.params);
  for (const [tier, q] of Object.entries(LOD_Q)) {
    const built = buildTree(P, hero.seed, { q });
    const rel = `onyro/${hero.id}-${tier}.glb`;
    const abs = path.join(outDir, `${hero.id}-${tier}.glb`);
    await exportGeometries(abs, [
      {
        geo: built.bark?.count ? onyroBuffersToGeometry(built.bark) : null,
        name: "bark",
        color: [0.93, 0.91, 0.96, 1],
      },
      {
        geo: built.leaf?.count ? onyroBuffersToGeometry(built.leaf) : null,
        name: "foliage",
        color: [0.37, 0.17, 0.7, 1],
      },
    ]);
    const tris =
      (built.bark?.tris ?? 0) + (built.leaf?.tris ?? 0);
    entry.lod[tier] = `/models/sarakt-world/${rel}`;
    entry.triangles[tier] = tris;
    console.log(`[bake] hero ${hero.id} ${tier} q=${q} tris=${tris}`);
  }
  manifest.heroes.push(entry);
}

for (const spec of ["feather-grass", "cow-parsley"]) {
  const bloom = BLOOMS[spec];
  if (!bloom) continue;
  const entry = { species: spec, lod: {}, triangles: {} };
  for (const [tier, q] of Object.entries({ low: 0.45, high: 1 })) {
    const built = buildBloom(bloom, 19, { q, lod: tier === "low" ? "cheap" : "full" });
    const leaf = built.leaf;
    const petal = built.petal;
    const file = `${spec}-${tier}.glb`;
    await exportGeometries(path.join(outDir, file), [
      {
        geo: leaf?.count ? onyroBuffersToGeometry(leaf) : null,
        name: "leaf",
        color: spec.includes("grass") ? [0.43, 0.17, 0.87, 1] : [0.5, 0.28, 0.88, 1],
      },
      {
        geo: petal?.count ? onyroBuffersToGeometry(petal) : null,
        name: "petal",
        color: [0.54, 0.27, 0.85, 1],
      },
    ]);
    const tris = (leaf?.tris ?? 0) + (petal?.tris ?? 0);
    entry.lod[tier] = `/models/sarakt-world/onyro/${file}`;
    entry.triangles[tier] = tris;
    console.log(`[bake] ground ${spec} ${tier} tris=${tris}`);
  }
  manifest.groundCover.push(entry);
}

const fungusKnobs = {
  ...FUNGUS_DEFAULTS,
  diameter: 4.2,
  height: 2.2,
  lobes: 7,
  colOuter: "#e8e3ee",
  colInner: "#c04890",
  colGlow: "#e62c1a",
  colTip: "#d0a2ea",
  colBase: "#1b1a41",
};
const fungus = fungusMesh(fungusKnobs, 1);
const fungusGeo = fungusToGeometry(fungus);
const fungusPath = path.join(outDir, "accent-petal-fungus.glb");
await exportGeometries(fungusPath, [
  {
    geo: fungusGeo,
    name: "petal-fungus",
    color: [0.82, 0.64, 0.92, 1],
    emissive: [0.9, 0.17, 0.1],
  },
]);
manifest.accents.push({
  id: "petal-fungus",
  url: "/models/sarakt-world/onyro/accent-petal-fungus.glb",
  triangles: fungus.tris ?? 0,
});
console.log(`[bake] accent petal-fungus tris=${fungus.tris}`);

writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("[bake] wrote manifest.json");