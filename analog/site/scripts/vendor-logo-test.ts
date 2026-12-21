import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { VENDOR_COLORS, modelVendor, vendorColor, vendorLogo } from "../src/lib/format.ts";

const publicDir = path.resolve(import.meta.dirname, "../public");
for (const vendor of Object.keys(VENDOR_COLORS)) {
  assert.equal(vendorLogo(vendor), `/logos/${vendor}.svg`);
  assert.ok(fs.statSync(path.join(publicDir, `logos/${vendor}.svg`)).size > 0);
}

const vendor = modelVendor("nemotron-3-5-super-vl-20261018");
assert.equal(vendor, "nvidia");
assert.equal(vendorLogo(vendor), "/logos/nvidia.svg");
assert.equal(vendorColor(vendor), "#74B71B");
assert.ok(fs.readFileSync(path.join(publicDir, "logos/nvidia.svg"), "utf8").includes('fill="#74B71B"'));
const ripple = modelVendor("ripple-65b-preview-20261107-max");
assert.equal(ripple, "ricursive");
assert.equal(vendorLogo(ripple), "/logos/ricursive.svg");
assert.ok(fs.readFileSync(path.join(publicDir, "logos/ricursive.svg"), "utf8").includes('fill="#3a3a3a"'));
assert.equal(vendorLogo("unknown-provider"), null);
console.log("Vendor logos exist; Nemotron uses the NVIDIA logo and Ripple the Ricursive logo.");
