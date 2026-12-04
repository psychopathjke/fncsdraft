/* Карта мира для выбора страны менеджера: контуры стран Natural Earth (пакет world-atlas, 1:50m)
   в проекции Миллера, пути заранее посчитаны в world-map.js. Ключ — код ISO alpha-2, как в FLAG_CODE.
   Запуск: node tools/build-world-map.js <папка с node_modules, где стоят world-atlas topojson-client d3-geo i18n-iso-countries> */
const fs=require('fs'), path=require('path');
const NM=path.join(process.argv[2]||'.', 'node_modules');
const req=m=>require(path.join(NM, m));
const topo=req('topojson-client'), d3=req('d3-geo'), iso=req('i18n-iso-countries');
// Основа — 1:110m (лёгкая); страны, которых там нет (Мальта, Андорра, Сингапур…), — из 1:50m.
const load=n=>{ const w=JSON.parse(fs.readFileSync(path.join(NM, 'world-atlas/countries-'+n+'.json'), 'utf8')); return topo.feature(w, w.objects.countries).features; };
const f110=load('110m'), seen=new Set(f110.map(f=>f.id+'|'+f.properties.name));
const fc={features:f110.concat(load('50m').filter(f=>!seen.has(f.id+'|'+f.properties.name) && !f110.some(g=>g.properties.name===f.properties.name)))};
const NAME_FIX={'Kosovo':'xk', 'N. Cyprus':'cy', 'Somaliland':'so'};
const W=1000, H=560;
// Проекция Миллера: та же «привычная» карта, что на скрине, без Антарктиды.
const proj=d3.geoMercator().scale(1).translate([0, 0]);
const miller=d3.geoProjection((l, p)=>[l, 1.25*Math.log(Math.tan(Math.PI/4+0.4*p))]);
const feats=fc.features.filter(f=>f.properties.name!=='Antarctica');
miller.fitExtent([[4, 4], [W-4, H-4]], {type:'FeatureCollection', features:feats});
const gp=d3.geoPath(miller).digits(1);
const out=[], by={};
// Рамка флага — по основной массе страны: у России, США, Фиджи кусок за линией перемены дат,
// и рамка на всю карту растянула бы флаг. Берётся самый крупный кусок и соседние с ним (±160 по x).
function mainBox(f){
  const polys=f.geometry.type==='MultiPolygon' ? f.geometry.coordinates.map(c=>({type:'Polygon', coordinates:c})) : [f.geometry];
  const bx=polys.map(p=>gp.bounds(p)).filter(q=>isFinite(q[0][0]));
  if(!bx.length) return null;
  const area=q=>(q[1][0]-q[0][0])*(q[1][1]-q[0][1]);
  const m=bx.slice().sort((x,y)=>area(y)-area(x))[0];
  const box=bx.filter(q=>q[0][0]>=m[0][0]-160 && q[1][0]<=m[1][0]+160).reduce((o,q)=>[[Math.min(o[0][0],q[0][0]),Math.min(o[0][1],q[0][1])],[Math.max(o[1][0],q[1][0]),Math.max(o[1][1],q[1][1])]], m);
  if(box[1][0]-box[0][0]<W*0.6) return box;
  // Сам контур пересекает 180° (Чукотка, Фиджи): точки по ту сторону от большинства отбрасываются.
  const pts=[]; (function walk(c){ if(typeof c[0]==='number') pts.push(c); else c.forEach(walk); })(f.geometry.coordinates);
  const east=pts.filter(p=>p[0]>0).length>=pts.length/2;
  const xy=pts.filter(p=>east ? p[0]>0 : p[0]<0).map(p=>miller(p));
  return [[Math.min(...xy.map(p=>p[0])), Math.min(...xy.map(p=>p[1]))], [Math.max(...xy.map(p=>p[0])), Math.max(...xy.map(p=>p[1]))]];
}
feats.forEach(f=>{
  const a2=(iso.numericToAlpha2(f.id)||NAME_FIX[f.properties.name]||'').toLowerCase();
  if(!a2) return;
  const d=gp(f), b=mainBox(f); if(!d || !b) return;
  if(by[a2]){ by[a2].d+=d; return; }   // Северный Кипр к Кипру, Сомалиленд к Сомали: флаг по основной части
  by[a2]={k:a2, d, b};
});
const r=x=>Math.round(x*10)/10;
const big=new Set(fs.readdirSync(path.join(__dirname, '..', 'flags/w320')).map(x=>x.replace('.png', '')));
Object.values(by).forEach(c=>{ const b=c.b; out.push([c.k, r(b[0][0]), r(b[0][1]), r(b[1][0]-b[0][0]), r(b[1][1]-b[0][1]), c.d, big.has(c.k) ? 1 : 0]); });
out.sort((a,b)=>b[3]*b[4]-a[3]*a[4]);   // крупные снизу, мелкие поверх — по мелким проще попасть
const js='/* сгенерировано tools/build-world-map.js — Natural Earth через world-atlas (public domain) */\nwindow.CC_WORLD={w:'+W+',h:'+H+',c:'+JSON.stringify(out)+'};\n';
fs.writeFileSync(path.join(__dirname, '..', 'world-map.js'), js);
console.log('countries', out.length, 'bytes', js.length);
