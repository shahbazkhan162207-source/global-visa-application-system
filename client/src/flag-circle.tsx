import { FLAG_IMAGES } from "./flag-images";
import { PhotoImg } from "./photo-img";

/* Real flag image filling a round badge (object-cover on a square
   flag-icons SVG). Emoji flags render tiny, blank or as letters on
   some phones — Qatar's white band vanished inside the white circle,
   and Suriname/Hong Kong showed as emoji outside the country cards —
   so every flag badge (card, picker, country-page header, Guide)
   uses this one component. The emoji stays behind only as a fallback
   if the image ever fails to load. */
export function FlagCircle(props: {
  iso: string;
  fallback: string;
  size?: number;
  className?: string;
}) {
  const size = props.size ?? 44;
  const src = FLAG_IMAGES[props.iso];
  return (
    <span aria-hidden
      className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-white align-middle ${props.className ?? ""}`}
      style={{ width: size, height: size }}>
      <span className="absolute inset-0 flex items-center justify-center leading-none"
        style={{ fontSize: Math.round(size * 0.55) }}>
        {props.fallback}
      </span>
      {src && (
        <PhotoImg src={src} alt="" loading="lazy" decoding="async"
          onError={(e) => { e.currentTarget.style.display = "none"; }}
          className="absolute inset-0 h-full w-full rounded-full object-cover" />
      )}
    </span>
  );
}
