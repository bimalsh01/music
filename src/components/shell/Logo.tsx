/**
 * The WowGuitar mark: two beamed music notes with guitar details (tuning pegs and frets on the
 * blue stem, a soundhole in the blue note head, three strings strummed by a pick, sound waves).
 * From the logo kit in brand/ (svg/mark-on-dark.svg and mark-on-light.svg). The colours that
 * differ between the two live in --wg-* variables in globals.css, so it follows the theme toggle.
 */
export function BrandMark({ height = 36, id }: { height?: number; id: string }) {
  const beam = `wg-beam-${id}`;
  return (
    <svg aria-hidden="true" width={(height * 72) / 108} height={height} viewBox="0 0 72 108" className="flex-none">
      <defs>
        <linearGradient id={beam} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--wg-peg)" }} />
          <stop offset="1" style={{ stopColor: "var(--wg-beam-end)" }} />
        </linearGradient>
      </defs>
      <g style={{ fill: "var(--wg-peg)" }}>
        <circle cx="51.2" cy="7.5" r="1.7" />
        <circle cx="51.2" cy="12.5" r="1.7" />
        <circle cx="61.8" cy="6" r="1.7" />
        <circle cx="61.8" cy="11" r="1.7" />
      </g>
      <polygon points="29,31 54,17 54,30 29,44" fill={`url(#${beam})`} />
      <polygon points="24,26 29,29 29,94 24,94" fill="#F0505A" />
      <polygon points="54,6 59,3 59,82 54,82" fill="#34B5E5" />
      <g stroke="#FFFFFF" strokeWidth="0.9" style={{ strokeOpacity: "var(--wg-fret-op)" }}>
        <line x1="54" y1="36" x2="59" y2="36" />
        <line x1="54" y1="43" x2="59" y2="43" />
        <line x1="54" y1="63" x2="59" y2="63" />
        <line x1="54" y1="70" x2="59" y2="70" />
      </g>
      <circle cx="17" cy="94" r="12" fill="#F0505A" />
      <circle cx="47" cy="82" r="12" fill="#2F9BE0" />
      <g fill="#FFFFFF" style={{ opacity: "var(--wg-shine-op)" }}>
        <ellipse cx="14.5" cy="89" rx="7" ry="4" />
        <ellipse cx="43" cy="76.5" rx="6" ry="3.2" />
      </g>
      <circle cx="47" cy="85" r="6.2" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="1.6 1.3" style={{ strokeOpacity: "var(--wg-rosette-op)" }} />
      <circle cx="47" cy="85" r="4.2" fill="#0B0D0C" />
      <g strokeWidth="1.4" strokeLinecap="round">
        <line x1="3" y1="80.6" x2="64" y2="46.4" style={{ stroke: "var(--wg-string-1)" }} />
        <line x1="3" y1="83.2" x2="64" y2="49" style={{ stroke: "var(--wg-green)" }} />
        <line x1="3" y1="85.8" x2="64" y2="51.6" style={{ stroke: "var(--wg-peg)" }} />
      </g>
      <path
        transform="translate(12 77) rotate(-30) scale(0.27) translate(-31 -33)"
        d="M31 64 C21 54 2 37 2 21 C2 9 15 2 31 2 C47 2 60 9 60 21 C60 37 41 54 31 64 Z"
        fill="#F5C842"
        stroke="#0B0D0C"
        strokeWidth="5"
      />
      <g fill="none" strokeWidth="1.8" strokeLinecap="round" style={{ stroke: "var(--wg-green)" }}>
        <path d="M63.5 29 A7 7 0 0 1 63.5 41" />
        <path d="M65.5 25.5 A11.5 11.5 0 0 1 65.5 44.5" opacity="0.7" />
      </g>
    </svg>
  );
}

/** Mark + "Wow" in the text colour + "Guitar" in the brand green (the kit's header-size lockup). */
export function Logo({ id, name }: { id: string; name: string }) {
  const split = name.startsWith("Wow") ? 3 : 0;
  return (
    <>
      <BrandMark id={id} />
      <span>
        {name.slice(0, split)}
        <span className="text-accent-text">{name.slice(split)}</span>
      </span>
    </>
  );
}
