import { useEffect, useState, type ImgHTMLAttributes } from "react";

/* Photo/flag image that refreshes itself when streamed image data
   arrives (performance pass 27 Dec 2026).
 *
 * On the GitHub Pages copy, country photos/flags stream in AFTER
 * first paint: an image reference resolves to a transparent
 * placeholder until its chunk lands, then to the real data URI.
 * A plain <img src={ref}> never updates because React sees the same
 * reference object and skips the DOM write — the placeholder would
 * stay forever. This component listens for "gv-photos-ready" and
 * re-reads the reference as a string, so the real photo fades in.
 * In the Muse space images are real files, the event never fires,
 * and this behaves exactly like a plain <img>. */
export function usePhotoSrc(src: unknown): string | undefined {
  const [, setTick] = useState(0);
  useEffect(() => {
    const onReady = () => setTick((n) => n + 1);
    window.addEventListener("gv-photos-ready", onReady);
    return () => window.removeEventListener("gv-photos-ready", onReady);
  }, []);
  return src ? String(src) : undefined;
}

export function PhotoImg(props: ImgHTMLAttributes<HTMLImageElement>) {
  // props.src may be a lazy reference object on the Pages copy —
  // String() inside the hook resolves it fresh on every chunk arrival.
  const src = usePhotoSrc(props.src);
  return <img loading="lazy" decoding="async" {...props} alt={props.alt ?? ""} src={src} />;
}
