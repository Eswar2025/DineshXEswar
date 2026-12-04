import init, { format } from "@wasm-fmt/clang-format/web";
import compressedWasm from "dsa-clang-wasm";

let ready;

async function loadWasm() {
  const compressed = Uint8Array.from(atob(compressedWasm), (character) => character.charCodeAt(0));
  const bytes = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  await init(await new Response(bytes).arrayBuffer());
}

export async function formatCpp(code) {
  ready ??= loadWasm().catch((error) => {
    ready = undefined;
    throw error;
  });
  await ready;
  return format(code, "solution.cpp", JSON.stringify({
    BasedOnStyle: "LLVM",
    IndentWidth: 4,
    ColumnLimit: 100,
    SortIncludes: "Never",
  }));
}
