// Next's basePath only rewrites the framework's own routes and assets; hand-written
// <a href> values keep pointing at the domain root. A GitHub Pages project deploy
// serves the export under /CF-Bypass-Research, so every in-site link goes through
// withBasePath or it lands on a 404 one segment up.
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(
  /\/+$/,
  "",
);

export function withBasePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (!BASE_PATH) return path;
  // 幂等：调用方若已带前缀（例如从 router 取到的路径），不再叠加一次。
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path;
  return path === "/" ? `${BASE_PATH}/` : `${BASE_PATH}${path}`;
}
