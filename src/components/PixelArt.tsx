export type Sprite = {
  /** One string per row; each character is a pixel. "." is transparent. */
  rows: string[];
  /** Maps a pixel character to a CSS color (hex or var(--token)). */
  palette: Record<string, string>;
};

/**
 * Renders a sprite as a crisp SVG. Horizontal runs of the same color are
 * merged into a single rect to keep the DOM small.
 */
export function PixelArt({
  sprite,
  className,
  title,
}: {
  sprite: Sprite;
  className?: string;
  title?: string;
}) {
  const { rows, palette } = sprite;
  const width = Math.max(...rows.map((row) => row.length));
  const height = rows.length;
  const rects: React.ReactNode[] = [];

  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x];
      let run = 1;
      while (x + run < row.length && row[x + run] === char) run++;
      const fill = palette[char];
      if (char !== "." && fill) {
        rects.push(
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={run}
            height={1}
            style={{ fill }}
          />,
        );
      }
      x += run;
    }
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {rects}
    </svg>
  );
}
