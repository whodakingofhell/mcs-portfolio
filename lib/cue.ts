/** Tells the sound layer that the shot passed a point. It fires once per pass and re-arms when the visitor scrolls back above it. */
export function cue(detail: string, at: number) {
  let armed = false;
  return (s: number) => {
    if (s < at - 0.02) armed = true;
    else if (armed && s >= at) {
      armed = false;
      dispatchEvent(new CustomEvent("mcs:sound", { detail }));
    }
  };
}
