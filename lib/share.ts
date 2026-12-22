/** Address of the share picture for a page. Made at build time by app/share. */
export const shareImage = (path: string) => `/share/${path === "/" ? "home" : path.slice(1)}.jpg`;
export const shareSize = { width: 1200, height: 630 };
