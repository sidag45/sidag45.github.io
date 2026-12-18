import type { CSSProperties, ReactNode } from "react";
import { meshLayers } from "../format";

/** A group's mesh gradient banner. The two blob layers drift slowly (CSS transforms, so the GPU
    does the work); it holds still for people who turn on Reduce Motion. */
export function MeshBanner(props: { seed: string; all: string[]; className?: string; children?: ReactNode }) {
  const m = meshLayers(props.seed, props.all);
  const style = {
    "--mesh-base": m.base,
    "--mesh-a": m.a,
    "--mesh-b": m.b,
    "--mesh-duration": m.duration,
    "--mesh-delay": m.delay,
  } as CSSProperties;
  return (
    <div className={`mesh ${props.className ?? ""}`} style={style} aria-hidden={props.children ? undefined : true}>
      {props.children}
    </div>
  );
}
