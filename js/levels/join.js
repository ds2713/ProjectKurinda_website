// Stop 6, "Work with us": the card map pulled back to the whole world (cardMap in js/scene.js). Red pins: the countries where
// the Systematic Observations Financing Facility (SOFF, a UN fund for missing basic weather stations) has support programmed:
// https://un-soff.org/operations/countries/, "Readiness support programmed", 66 countries, read 24 Dec 2026. Rwanda, our first case
// study, is on the list too and keeps its yellow pin. The list is about weather stations, not soil or slope sensors, and a pin is
// not a partnership or a plan: the card says so. Nothing here moves or pings. Clicking a pin shows the country's name (hits).
// Positions are rough middles of each country, for a pin on a world map only.

const SOFF = { // name: [lat, lon]
  'Antigua and Barbuda': [17.1, -61.8], Bahamas: [24.5, -77.5], Bangladesh: [23.8, 90.3], Barbados: [13.2, -59.5], Belize: [17.2, -88.7],
  Bhutan: [27.4, 90.4], 'Burkina Faso': [12.3, -1.7], 'Cabo Verde': [15.1, -23.6], Cambodia: [12.6, 105], Chad: [15.4, 18.7],
  Comoros: [-11.9, 43.4], 'Cook Islands': [-21.2, -159.8], Cuba: [21.9, -79], 'DR Congo': [-2.9, 23.6], Djibouti: [11.7, 42.6],
  Dominica: [15.4, -61.4], 'Dominican Republic': [18.9, -70.5], Ecuador: [-1.4, -78.4], Ethiopia: [8.6, 39.6], Fiji: [-17.8, 178],
  Grenada: [12.1, -61.7], Guatemala: [15.7, -90.4], Guinea: [10.4, -10.9], 'Guinea-Bissau': [12, -14.9], Guyana: [4.8, -58.9],
  Haiti: [19, -72.6], Jamaica: [18.1, -77.3], Kiribati: [1.4, 173], Laos: [18.5, 103.8], Liberia: [6.5, -9.3],
  Madagascar: [-19.4, 46.7], Malawi: [-13.2, 34.3], Maldives: [3.7, 73.2], 'Marshall Islands': [7.1, 171.2], Mauritius: [-20.3, 57.6],
  Micronesia: [6.9, 158.2], Mozambique: [-17.3, 35.5], Nauru: [-0.5, 166.9], Nepal: [28.2, 84], Niger: [17.4, 9.4],
  Niue: [-19.05, -169.9], Palau: [7.5, 134.6], 'Papua New Guinea': [-6.5, 144.2], Rwanda: [-1.94, 29.88], 'Saint Kitts and Nevis': [17.3, -62.8],
  'Saint Lucia': [13.9, -61], 'Saint Vincent and the Grenadines': [13.2, -61.2], Samoa: [-13.8, -172.1], 'São Tomé and Príncipe': [0.3, 6.7], Senegal: [14.4, -14.5],
  Seychelles: [-4.7, 55.5], 'Sierra Leone': [8.6, -11.8], 'Solomon Islands': [-9.4, 160], Somalia: [5.2, 46], 'South Sudan': [7.3, 30.3],
  Sudan: [16, 30], Suriname: [4.1, -55.9], Tajikistan: [38.5, 71], 'Timor-Leste': [-8.8, 125.8], Tonga: [-21.2, -175.2],
  'Trinidad and Tobago': [10.5, -61.3], Tuvalu: [-8.5, 179.2], Uganda: [1.3, 32.4], Tanzania: [-6.3, 34.8], Vanuatu: [-16, 167], Zambia: [-13.5, 27.8],
};
const NAMED = { Nepal: [1, -16], Maldives: [1, 4] };   // always labelled: [side, dy] of the tag

export default function buildJoin(kit) {
  const { u, pin, tag } = kit, T = kit.labels, small = innerWidth < 900, join = kit.cardMap('join', { raise: ['Rwanda'] }), g = join.img.getContext('2d');
  const k = small ? .5 : .68, at = ([lat, lon]) => [join.X(lon < -165 ? lon + 360 : lon), join.Y(lat)];   // the map runs from 165 W eastward to 165 W
  const names = Object.keys(SOFF).filter(n => n !== 'Rwanda'), boxes = {};
  names.forEach(n => {
    const [x, y] = at(SOFF[n]); g.save(); g.translate(x, y); g.scale(k, k); pin(g, 0, 0, '#c23a2b'); g.restore(); boxes[n] = [[x - 7 * k * u, y - 7 * k * u, 14 * k * u, 14 * k * u]];
  });
  Object.entries(NAMED).forEach(([n, [side, dy]]) => { const [x, y] = at(SOFF[n]); tag(g, n.toUpperCase(), x + side * 9 * u, y + dy * u, side * .02, side, small ? 11 : 13) });
  const [rx, ry] = at(SOFF.Rwanda); tag(g, T.rwCase, rx - 14 * u, ry + 22 * u, -.03, -1, small ? 12 : 14); pin(g, rx, ry);
  const [x0, y0] = kit.mapArea(); tag(g, T.soffKey, x0 + 10 * u, y0 + 20 * u, -.01, 1, 12);
  join.hits = names.map(n => ({ id: n, name: n, boxes: boxes[n] }));
  return { join };
}
