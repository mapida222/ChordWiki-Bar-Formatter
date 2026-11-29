export const LAYOUT_KEY='chordWikiBarFormatter.conversionLayout.v1';
export function normalizeLayout(saved){return {ratio:typeof saved?.ratio==='number'&&Number.isFinite(saved.ratio)?Math.min(.8,Math.max(.2,saved.ratio)):.5,layout:['side','stack','output'].includes(saved?.layout)?saved.layout:'side',wrap:saved?.wrap===true};}
