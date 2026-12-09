// Tick label for count-based chart axes.
//
// Recharts anchors y-axis labels at the right edge of the axis and lets them
// run leftward into negative x, where the SVG viewport clips them. A `width`
// smaller than the widest label therefore doesn't shrink the text, it shaves
// the front off it — which is how "2,000" was rendering as a bare "0". Keep
// the YAxis `width` wide enough for the longest label this returns (~56px at
// fontSize 11 covers six digits with separators) and don't use a negative
// left chart margin alongside it.
export const countTick = (n) => Number(n ?? 0).toLocaleString()
