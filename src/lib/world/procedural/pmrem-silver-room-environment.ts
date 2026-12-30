import {
  CubeUVReflectionMapping,
  PMREMGenerator,
  type Texture,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

let cachedSilverEnv: Texture | null = null;

/** Neutral grey studio PMREM for metallic silver rocks (no violet cosmic tint). */
export function buildSilverRoomPmremEnvironment(renderer: WebGLRenderer): Texture {
  if (cachedSilverEnv) return cachedSilverEnv;

  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room = new RoomEnvironment();
  const rt = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();

  rt.texture.mapping = CubeUVReflectionMapping;
  cachedSilverEnv = rt.texture;
  return cachedSilverEnv;
}

export function disposeSilverRoomPmremCache(): void {
  cachedSilverEnv?.dispose();
  cachedSilverEnv = null;
}