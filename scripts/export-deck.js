// Read-only use_figma code: every page's title segments (a:1 = teal key phrase), lead and body extent, for
// your site's deck.json. Opener / cover / closing pages (no title at 96,84) return their texts in order;
// map those onto deck.json's display / sub / lead / meta / links fields by hand.
// Paste on its own (not after deck-lib.js). Save the returned JSON to a file and diff it against deck.json.
const page = await figma.getNodeByIdAsync("<PAGE_ID>"); await figma.setCurrentPageAsync(page);
const V = {}; for (const v of await figma.variables.getLocalVariablesAsync()) if (v.name.indexOf('v4/') === 0) V[v.id] = v.name.slice(3);
const fr = page.findAll(n => n.type === 'FRAME' && n.parent.type === 'SECTION' && /^\d\d /.test(n.name)).sort((a, b) => a.name.localeCompare(b.name));
const out = [];
for (const f of fr) {
  const no = f.name.slice(0, 2); const e = { no, id: f.id, name: f.name.slice(3), section: f.parent.name };
  const title = f.children.find(n => n.type === 'TEXT' && Math.round(n.x) === 96 && Math.round(n.y) === 84);
  const lead = f.children.find(n => n.type === 'TEXT' && Math.round(n.x) === 972 && Math.round(n.y) === 98);
  if (title) {
    e.title = title.getStyledTextSegments(['fills']).map(s => { const id = s.fills[0] && s.fills[0].boundVariables && s.fills[0].boundVariables.color && s.fills[0].boundVariables.color.id; return { t: s.characters, a: V[id] === 'accent-text' ? 1 : 0 }; });
    if (lead) e.lead = lead.characters.replace(/\n/g, ' ');
    const body = f.children.filter(n => n !== title && n !== lead && !(n.y >= 1000));
    e.bodyTop = Math.round(Math.min(...body.map(n => n.y)));
    e.bodyBottom = Math.round(Math.max(...body.map(n => n.y + n.height)));
  } else {
    e.texts = f.findAll(n => n.type === 'TEXT' && n.y < 1000).sort((a, b) => a.absoluteBoundingBox.y - b.absoluteBoundingBox.y || a.absoluteBoundingBox.x - b.absoluteBoundingBox.x).map(n => n.characters.replace(/\n/g, ' '));
  }
  out.push(e);
}
return out;
