#!/usr/bin/env node
/**
 * Shrink the device models' ambient-occlusion maps to at most 512px, in place
 * (public/devices/*.glb). Occlusion is soft shading in the creases, so 512
 * holds what 2048 did; but a texture's upload costs by the pixel, and on
 * Safari a single 2048 map took 24 to 53ms on the main thread, a visible
 * stall as a device scene arrived. Colour, normal and roughness maps keep
 * their size. compact-devices.mjs applies the same cap when it remakes the
 * models; this edits the committed ones without remaking their geometry.
 *
 *   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer@1
 *   node scripts/shrink-occlusion.mjs
 */
import { NodeIO } from "@gltf-transform/core"
import { ALL_EXTENSIONS } from "@gltf-transform/extensions"
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer"
import sharp from "sharp"
import path from "node:path"

export const OCCLUSION_MAX = 512

const DEVICES = path.resolve(import.meta.dirname, "../public/devices")
const MODELS = ["iphone-18-pro.glb", "iphone-duo.glb", "macbook-air-15-silver.glb"]

await MeshoptEncoder.ready
await MeshoptDecoder.ready
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder })

for (const name of MODELS) {
  const file = path.join(DEVICES, name)
  const doc = await io.read(file)
  const root = doc.getRoot()
  // Textures that only ever shade occlusion.
  const slots = new Map()
  for (const m of root.listMaterials()) {
    const uses = [
      [m.getBaseColorTexture(), "base"],
      [m.getNormalTexture(), "normal"],
      [m.getMetallicRoughnessTexture(), "mr"],
      [m.getOcclusionTexture(), "occ"],
      [m.getEmissiveTexture(), "emissive"],
    ]
    for (const [tex, slot] of uses) if (tex) slots.set(tex, new Set([...(slots.get(tex) ?? []), slot]))
  }
  let shrunk = 0
  for (const [tex, used] of slots) {
    if (used.size !== 1 || !used.has("occ")) continue
    const meta = await sharp(Buffer.from(tex.getImage())).metadata()
    if (Math.max(meta.width, meta.height) <= OCCLUSION_MAX) continue
    const out = await sharp(Buffer.from(tex.getImage()))
      .resize(OCCLUSION_MAX, OCCLUSION_MAX, { fit: "inside", kernel: "lanczos3" })
      .webp({ quality: 88, effort: 6 })
      .toBuffer()
    tex.setImage(new Uint8Array(out)).setMimeType("image/webp")
    shrunk++
    console.log(`${name}: occlusion ${meta.width}x${meta.height} → ${OCCLUSION_MAX}`)
  }
  if (shrunk) await io.write(file, doc)
}
