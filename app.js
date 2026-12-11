/* ================= SETTINGS =================
   Setup notes:
   1. In ArcGIS Online: Content > New item > Developer credentials > OAuth 2.0 credentials.
      Add this page's exact web address as a redirect URL, then paste the Client ID below.
   2. Host this file anywhere on https (GitHub Pages, your website). Town staff open it there.
   3. The first time an administrator signs in, the page offers to create the staging table.
*/
const CONFIG = {
  portal: 'https://secogct.maps.arcgis.com',
  clientId: 'qZpFLBzmwoPj0e9A',                                   // OAuth 2.0 credentials item's Client ID
  serviceItemId: 'e9d4a89fa9354f19816e800f9825cf59', // CT_COG_MS4 hosted feature layer
  batchServiceName: 'CT_COG_MS4_Import_Batches',
  templateServiceName: 'CT_COG_MS4_Import_Templates',
  staffGroupId: 'eb311753168148749c32ed06d65ec11f',  // "CT COG" staff group
  gdalPath: 'https://cdn.jsdelivr.net/npm/gdal3.js@2.8.1/dist/package',
};
/* ============================================ */

const GDAL_SRI = 'sha384-yW4c2Jx7lsREjJg58+ZI5U6gAso2bRAPw3LdzPWm7z8+rMJ24R7AS+EFyXDPxgYM'; // must match gdal3.js@2.8.1; update together with gdalPath
const SR = 6434; // NAD83(2011) CT State Plane ft, the layer's native system
const CT = {xmin: 680000, xmax: 1320000, ymin: 500000, ymax: 1000000}; // Connecticut in EPSG:6434
const SRS_CHOICES = [['EPSG:4326','Latitude / longitude (WGS84)'],['EPSG:6434','CT State Plane, feet (NAD83 2011)'],['EPSG:2234','CT State Plane, feet (NAD83)'],['EPSG:6433','CT State Plane, meters (NAD83 2011)'],['EPSG:3857','Web Mercator']];
const ASSET_LAYERS = ['Outfalls','Inlets','Manholes','ClosedConveyances','Culverts','OpenConveyances','HeadwallsEndwalls','OtherDrainage','Interconnections','BlindTies','VirtualDrainLines','BMPs','CatchmentAreas','PriorityAreas','SepticBacteriaSourceAreas','MS4Boundary'];
const TITLES = {Inlets:'Catch Basins (Inlets)',ClosedConveyances:'Pipes (Closed Conveyances)',OpenConveyances:'Open Channels',OtherDrainage:'Other Drainage Structures',HeadwallsEndwalls:'Headwalls / Endwalls',SSOs:'Sanitary Sewer Overflows',BMPs:'BMPs',MS4Boundary:'MS4 Boundary',IDDEInvestigations:'IDDE Investigations'};
const KEYWORDS = {Outfalls:['outfall','outfalls'],Inlets:['catch','catchbasin','catchbasins','cb','cbs','inlet','inlets'],Manholes:['manhole','manholes','mh'],ClosedConveyances:['pipe','pipes','storm','stormline','conveyance','main','mains','sewer'],Culverts:['culvert','culverts'],OpenConveyances:['swale','ditch','channel','channels'],HeadwallsEndwalls:['headwall','endwall','headwalls','endwalls','hw'],BMPs:['bmp','bmps','pond','ponds','basin','basins','detention','retention','bioretention','raingarden','infiltration'],CatchmentAreas:['catchment','catchments','drainagearea'],MunicipalFacilities:['facility','facilities'],Interconnections:['interconnection','interconnections','inflow','inflows','outflow','private','house','residence','residential','driveway','roof','gutter'],OtherDrainage:['structure','structures','drainage','outlet','weir','orifice','spreader','gate'],ConstructionSites:['construction'],IllicitDischarges:['illicit','idde'],SweepingRoutes:['sweeping','sweep']};
const ROUTE_DEFAULTS = {Interconnections: {EnteringFrom: 'Private'}}; // property inflows found in field surveys come from private land
const SYN = {Municipality:['town','municipality','muni','city','townname'],LocalRoadName:['street','road','streetname','roadname','st','stname'],YearInstalled:['yrinst','yearinst','installyear','yearinstalled','yearbuilt','instyear','yrbuilt','installed','yeardevel','yeardeveloped'],Comments:['notes','note','remarks','comment','comments'],Material:['mat','matl','material','pipematerial','pipemat'],RiserStructureMaterial:['mat','matl','material','structurematerial'],Diameter:['dia','diam','diameter','size','pipesize','diain','pipedia','diameterin'],DiameterIn:['dia','diam','diameter','size','pipesize','diain','pipedia'],ElevationIn:['invin','invertin','inletinvert','upinv','upstreaminvert','inv1'],ElevationOut:['invout','invertout','outletinvert','dninv','downstreaminvert','inv2'],Sump:['sump','sumpft','sumpdepth'],InletType:['type','cbtype','inlettype','structuretype'],TypeOfManhole:['type','mhtype'],OutfallType:['type','outfalltype','endstyle','endtype'],OwnedBy:['owner','ownedby','ownership'],MaintainedBy:['ownertom','maintainedby','maintby','maintenance'],OutfallShape:['shape','pipeshape'],ConveyanceType:['type','shape','pipeshape'],ReceivingWaterbody:['recwater','recwaters','receiving','receivingwater','receivingwaterbody','waterbody','dischargesto'],FieldVerified:['verified','fieldverified'],InspectionDate:['date','inspdate','inspectiondate','dateinspected'],InspectedBy:['inspector','inspectedby','by','inspby'],OverallCondition:['condition','overallcondition','rating'],SedimentLevelInSump:['sediment','sedimentlevel'],DataSource:['source','datasource'],Latitude:['lat','latitude'],Longitude:['lon','long','lng','longitude'],Address:['address','addr','location'],FacilityName:['name','facilityname'],ProjectName:['name','projectname'],Length:['length','len','lengthft','shapelen']};

/* ---------- small helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const words = s => String(s ?? '').toLowerCase().split(/[^a-z0-9%<>]+/).filter(Boolean);
const store = {
  get(k){ try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k,v){ try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k){ try { sessionStorage.removeItem(k); } catch {} },
  lget(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  lset(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const titleOf = L => TITLES[L.name] || L.name.replace(/([a-z])([A-Z])/g, '$1 $2');
const dayKey = ms => ms == null ? '' : new Date(ms).toDateString();
const fmtDate = ms => ms == null ? '' : new Date(ms).toLocaleDateString();
const fmtVal = (v, f) => v == null || v === '' ? '—' : f && f.type === 'esriFieldTypeDate' ? fmtDate(v) : String(v).length > 80 ? String(v).slice(0, 80) + '…' : String(v);
function msg(where, kind, html){ $(where).innerHTML = html ? `<div class="msg ${kind}">${html}</div>` : ''; }
function show(id, on = true){ $(id).hidden = !on; }
const uuid = () => '{' + crypto.randomUUID().toUpperCase() + '}';
const b64url = a => btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function gzip(obj){ return new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip')); }
async function gunzipJSON(blob){ return JSON.parse(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text()); }

/* ---------- sign-in (OAuth 2.0 with PKCE, no server needed) ---------- */
const AUTH = 'ms4etl.auth', PKCE = 'ms4etl.pkce';
const redirectUri = location.origin + location.pathname;
let auth = store.get(AUTH);

async function signIn(){
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
  store.set(PKCE, {verifier, state});
  location.assign(`${CONFIG.portal}/sharing/rest/oauth2/authorize?` + new URLSearchParams({client_id: CONFIG.clientId, response_type: 'code', redirect_uri: redirectUri, code_challenge: challenge, code_challenge_method: 'S256', state}));
}
async function tokenRequest(params){
  const r = await fetch(`${CONFIG.portal}/sharing/rest/oauth2/token`, {method: 'POST', body: new URLSearchParams({client_id: CONFIG.clientId, ...params})});
  const j = await r.json();
  if (j.error) throw new Error(j.error_description || j.error.message || 'Sign-in failed');
  auth = {token: j.access_token, refresh: j.refresh_token || auth?.refresh, username: j.username || auth?.username, expires: Date.now() + (j.expires_in || 1800) * 1000};
  store.set(AUTH, auth);
}
async function finishSignIn(){
  const q = new URLSearchParams(location.search);
  if (!q.has('code') && !q.has('error')) return;
  history.replaceState(null, '', redirectUri);
  if (q.has('error')) throw new Error(q.get('error_description') || q.get('error'));
  const p = store.get(PKCE); store.del(PKCE);
  if (!p || p.state !== q.get('state')) throw new Error('Sign-in was interrupted. Please try again.');
  await tokenRequest({grant_type: 'authorization_code', code: q.get('code'), redirect_uri: redirectUri, code_verifier: p.verifier});
}
async function token(){
  if (!auth) throw new Error('Please sign in.');
  if (Date.now() > auth.expires - 60000) {
    if (!auth.refresh) { signOut(); throw new Error('Your session ended. Please sign in again.'); }
    await tokenRequest({grant_type: 'refresh_token', refresh_token: auth.refresh});
  }
  return auth.token;
}
function signOut(){ store.del(AUTH); auth = null; location.reload(); }

/* ---------- ArcGIS REST ---------- */
async function api(url, params = {}){
  const body = params instanceof FormData ? params : new URLSearchParams();
  if (!(params instanceof FormData)) for (const [k, v] of Object.entries(params)) if (v !== undefined) body.set(k, typeof v === 'object' ? JSON.stringify(v) : v);
  body.set('f', 'json'); body.set('token', await token());
  const r = await fetch(url, {method: 'POST', body});
  const j = await r.json().catch(() => ({error: {message: `Unexpected response (${r.status})`}}));
  if (j.error) throw new Error(`${j.error.message || 'ArcGIS error'}${j.error.details?.length ? ': ' + j.error.details.join('; ') : ''}`);
  return j;
}
async function download(url){
  const r = await fetch(url, {headers: {'X-Esri-Authorization': 'Bearer ' + await token()}});
  if (!r.ok) throw new Error(`Download failed (${r.status})`);
  return r.blob();
}
async function queryAll(layerUrl, params){
  const out = [];
  for (let off = 0; ; ) {
    const j = await api(layerUrl + '/query', {where: '1=1', outFields: '*', returnGeometry: false, outSR: SR, ...params, resultOffset: off, resultRecordCount: 2000});
    out.push(...j.features);
    if (!j.exceededTransferLimit || !j.features.length) return out;
    off += j.features.length;
  }
}
const sqlList = vals => vals.map(v => `'${String(v).replace(/'/g, "''")}'`).join(',');
async function queryIn(layerUrl, field, values, params = {}){
  const out = [], uniq = [...new Set(values)];
  for (let i = 0; i < uniq.length; i += 100) out.push(...await queryAll(layerUrl, {where: `${field} IN (${sqlList(uniq.slice(i, i + 100))})`, ...params}));
  return out;
}
async function applyEdits(layerUrl, edits, onProgress){
  const res = {ok: 0, failed: []};
  const jobs = [];
  for (const k of ['deletes', 'adds', 'updates']) for (let i = 0; i < (edits[k] || []).length; i += 500) jobs.push({[k]: edits[k].slice(i, i + 500)});
  for (const [n, job] of jobs.entries()) {
    try {
      const r = await api(layerUrl + '/applyEdits', {...job, useGlobalIds: true, rollbackOnFailure: true});
      for (const x of [...(r.addResults || []), ...(r.updateResults || []), ...(r.deleteResults || [])]) x.success ? res.ok++ : res.failed.push(x.error?.description || 'failed');
    } catch (e) { res.failed.push(e.message); res.stopped = true; break; } // stop so the batch can be rolled back cleanly
    onProgress?.(n + 1, jobs.length);
  }
  return res;
}

/* ---------- MS4 schema (read live, so new fields just work) ---------- */
let S = null, me = null, batchUrl = null, tplUrl = null, isApprover = false;
const SYS = /^(OBJECTID|GlobalID|created_user|created_date|last_edited_user|last_edited_date|Shape__\w+|Creator|CreationDate|Editor|EditDate)$/i;
async function loadSchema(){
  const [item, self, portal] = await Promise.all([
    api(`${CONFIG.portal}/sharing/rest/content/items/${CONFIG.serviceItemId}`),
    api(`${CONFIG.portal}/sharing/rest/community/self`),
    api(`${CONFIG.portal}/sharing/rest/portals/self`)]);
  me = self;
  isApprover = self.role === 'org_admin' || self.username === item.owner;
  const svc = item.url.replace(/\/$/, '');
  const info = await api(svc + '/layers');
  const all = [...info.layers, ...info.tables];
  const layers = all.map(l => {
    const fields = l.fields.filter(f => f.editable !== false && !SYS.test(f.name) && !/OID|GlobalID|Geometry|GUID|Blob|Raster/.test(f.type));
    const rel = (l.relationships || []).find(r => r.role === 'esriRelRoleDestination');
    return {id: l.id, name: l.name, geom: l.geometryType || null, url: `${svc}/${l.id}`, fields,
      idField: fields.find(f => f.type === 'esriFieldTypeString' && /ID$/.test(f.name))?.name,
      parent: rel ? {layerId: rel.relatedTableId, key: rel.keyField} : null};
  });
  for (const L of layers) {
    L.kind = L.geom ? 'feature' : L.parent ? 'child' : 'table';
    L.group = ASSET_LAYERS.includes(L.name) ? 'Mapping assets' : L.kind === 'child' ? 'Inspections' : 'Program tracking';
    if (L.parent) L.parentLayer = layers.find(p => p.id === L.parent.layerId);
  }
  S = {svc, item, orgId: portal.id, layers, towns: all.flatMap(l => l.fields).find(f => f.name === 'Municipality' && f.domain)?.domain.codedValues.map(c => c.code) || []};
}
async function findTable(name){
  const r = await api(`${CONFIG.portal}/sharing/rest/search`, {q: `title:"${name}" AND type:"Feature Service" AND orgid:${S.orgId}`, num: 10});
  const it = r.results.find(i => i.title === name);
  return it ? it.url.replace(/\/$/, '') + '/0' : null;
}

/* ---------- staging table setup (admin, one time) ---------- */
const BF = (name, type, extra = {}) => ({name, type: 'esriFieldType' + type, alias: name.replace(/([a-z])([A-Z])/g, '$1 $2'), nullable: true, editable: true, ...extra});
const BATCH_TABLE = {
  name: 'ImportBatches', type: 'Table', objectIdField: 'OBJECTID', globalIdField: 'GlobalID', displayField: 'BatchID', hasAttachments: true,
  editFieldsInfo: {creationDateField: 'CreationDate', creatorField: 'Creator', editDateField: 'EditDate', editorField: 'Editor'},
  fields: [BF('OBJECTID', 'OID', {nullable: false, editable: false}), BF('GlobalID', 'GlobalID', {length: 38, nullable: false, editable: false}),
    BF('BatchID', 'String', {length: 40}), BF('Town', 'String', {length: 30}), BF('TargetLayer', 'String', {length: 60}), BF('TargetLayerId', 'SmallInteger'),
    BF('SourceFile', 'String', {length: 255}), BF('SubmittedBy', 'String', {length: 100}), BF('SubmittedDate', 'Date', {length: 8}),
    BF('Status', 'String', {length: 20}), BF('AddCount', 'Integer'), BF('UpdateCount', 'Integer'), BF('SkipCount', 'Integer'), BF('ErrorCount', 'Integer'), BF('WarningCount', 'Integer'),
    BF('Note', 'String', {length: 500}), BF('ReviewedBy', 'String', {length: 100}), BF('ReviewedDate', 'Date', {length: 8}), BF('ReviewComment', 'String', {length: 1000}),
    BF('AppliedCount', 'Integer'), BF('FailedCount', 'Integer'),
    BF('Creator', 'String', {length: 128, editable: false}), BF('CreationDate', 'Date', {length: 8, editable: false}), BF('Editor', 'String', {length: 128, editable: false}), BF('EditDate', 'Date', {length: 8, editable: false})]
};
const TRACK = [BF('Creator', 'String', {length: 128, editable: false}), BF('CreationDate', 'Date', {length: 8, editable: false}), BF('Editor', 'String', {length: 128, editable: false}), BF('EditDate', 'Date', {length: 8, editable: false})];
const TEMPLATE_TABLE = {...BATCH_TABLE, name: 'ImportTemplates', displayField: 'Name', hasAttachments: false,
  fields: [...BATCH_TABLE.fields.slice(0, 2), BF('Name', 'String', {length: 100}), BF('Consultant', 'String', {length: 100}), BF('TargetLayer', 'String', {length: 60}), BF('TargetLayerId', 'SmallInteger'),
    BF('Columns', 'String', {length: 8000}), BF('Template', 'String', {length: 200000}), BF('SavedBy', 'String', {length: 100}), ...TRACK]};
async function createTable(name, def, othersCanRead){
  const base = `${CONFIG.portal}/sharing/rest/content/users/${me.username}`;
  const cs = await api(base + '/createService', {outputType: 'featureService', createParameters: {name, serviceDescription: othersCanRead ? 'Shared field-matching templates for MS4 data imports' : 'Staging for MS4 data imports awaiting review', hasStaticData: false, maxRecordCount: 2000, supportedQueryFormats: 'JSON', capabilities: othersCanRead ? 'Create,Query,Update,Delete,Editing' : 'Create,Query,Update,Editing', spatialReference: {wkid: SR}, units: 'esriFeet', xssPreventionInfo: {xssPreventionEnabled: true, xssPreventionRule: 'InputOnly', xssInputRule: 'rejectInvalid'}}});
  const admin = cs.serviceurl.replace('/rest/services/', '/rest/admin/services/');
  await api(admin + '/addToDefinition', {addToDefinition: {tables: [def]}});
  // batches: staff see only their own uploads. templates: everyone reads, only the author changes. Owner and admins see all.
  await api(admin + '/updateDefinition', {updateDefinition: {editorTrackingInfo: {enableEditorTracking: true, enableOwnershipAccessControl: true, allowOthersToQuery: !!othersCanRead, allowOthersToUpdate: false, allowOthersToDelete: false, allowAnonymousToQuery: false, allowAnonymousToUpdate: false, allowAnonymousToDelete: false}}});
  await api(`${base}/items/${cs.itemId}/share`, {groups: CONFIG.staffGroupId, everyone: false, org: false});
  return cs.serviceurl.replace(/\/$/, '') + '/0';
}

/* ---------- reading files (GDAL in the browser) ---------- */
let gdalP, seq = 0;
function gdal(){
  return gdalP ||= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = CONFIG.gdalPath + '/gdal3.js';
    s.integrity = GDAL_SRI; s.crossOrigin = 'anonymous';
    s.onload = () => initGdalJs({path: CONFIG.gdalPath, useWorker: false}).then(res, rej);
    s.onerror = () => { gdalP = null; rej(new Error('Could not load the file reader. Check your internet connection and try again.')); };
    document.head.append(s);
  });
}
async function zipEntries(file){ // names from the zip's central directory
  const b = new DataView(await file.arrayBuffer()), names = [];
  let e = b.byteLength - 22;
  while (e >= 0 && b.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) return names;
  let p = b.getUint32(e + 16, true);
  for (let i = 0, n = b.getUint16(e + 10, true); i < n && b.getUint32(p, true) === 0x02014b50; i++) {
    const len = b.getUint16(p + 28, true);
    names.push(new TextDecoder().decode(new Uint8Array(b.buffer, p + 46, len)));
    p += 46 + len + b.getUint16(p + 30, true) + b.getUint16(p + 32, true);
  }
  return names;
}
async function readUpload(files){
  const G = await gdal();
  files = [...files];
  const one = files.length === 1 ? files[0] : null;
  const open = async (x, vfs) => { try { return (await G.open(x, [], vfs)).datasets; } catch { return []; } };
  let ds = await open(one || files, []);
  if (!ds.length && one && /\.(zip|kmz)$/i.test(one.name)) {
    const names = await zipEntries(one);
    const inner = new Set();
    for (const n of names) {
      const gdb = /^(.*?\.gdb)\//i.exec(n);
      if (gdb) inner.add(gdb[1]);
      else if (/\.(shp|kml|geojson|json|csv|xlsx)$/i.test(n) && !/(^|\/)__MACOSX\//.test(n)) inner.add(n);
    }
    for (const p of inner) ds.push(...await open(`/input/${one.name}/${p}`, ['vsizip']));
  }
  const layers = [];
  for (const d of ds) for (const li of d.info.layers) {
    if (!li.featureCount) continue;
    const gf = li.geometryFields?.[0];
    layers.push({ds: d, name: li.name, count: li.featureCount, hasGeom: !!gf && !/none/i.test(gf.type || ''), hasCrs: !!gf?.coordinateSystem?.wkt, file: (one || files[0]).name});
  }
  return layers;
}
async function toGeoJSON(src, args){
  const G = await gdal();
  const out = await G.ogr2ogr(src.ds, ['-f', 'GeoJSON', '-dim', 'XY', ...args, src.name], 'o' + (++seq));
  return JSON.parse(new TextDecoder().decode(await G.getFileBytes(out))).features;
}
const firstXY = g => { let c = g?.coordinates; while (Array.isArray(c?.[0])) c = c[0]; return c; };
function guessSrs(x, y){
  if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return 'EPSG:4326';
  if (x > 600000 && x < 1400000 && y > 400000 && y < 1100000) return 'EPSG:6434';
  if (x > 200000 && x < 420000 && y > 120000 && y < 340000) return 'EPSG:6433';
  if (x > -8.4e6 && x < -7.8e6) return 'EPSG:3857';
  return null;
}
async function reprojectPoints(feats, srs){ // [{x,y}] in srs -> EPSG:6434
  const G = await gdal();
  const fc = {type: 'FeatureCollection', features: feats.map((p, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [p.x, p.y]}}))};
  const ds = (await G.open(new File([JSON.stringify(fc)], `xy${++seq}.geojson`))).datasets[0];
  const out = await toGeoJSON({ds, name: ds.info.layers[0].name}, ['-s_srs', srs, '-t_srs', 'EPSG:' + SR]);
  G.close(ds);
  const r = []; for (const f of out) r[f.properties.i] = f.geometry; return r;
}

/* ---------- CT State Plane ft -> lat/long, for the map only (same math as the nightly notebook) ---------- */
const [_A, _E, _FT, _N, _F, _R0] = [6378137.0, 0.0818191910428158, 0.3048006096012192, 0.6630594575330658, 1.9138105469005544, 7288924.518853532];
function toLatLng(x, y){
  x = x * _FT - 304800.6096; y = _R0 - (y * _FT - 152400.3048);
  const t = (Math.sqrt(x * x + y * y) / (_A * _F)) ** (1 / _N);
  let phi = Math.PI / 2 - 2 * Math.atan(t);
  for (let i = 0; i < 6; i++) { const es = _E * Math.sin(phi); phi = Math.PI / 2 - 2 * Math.atan(t * ((1 - es) / (1 + es)) ** (_E / 2)); }
  return [phi * 180 / Math.PI, Math.atan2(x, y) / _N * 180 / Math.PI - 72.75];
}

/* ---------- matching ---------- */
function dice(a, b){
  if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0;
  const bg = s => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const A = bg(a), B = bg(b); let n = 0;
  for (const [g, c] of A) n += Math.min(c, B.get(g) || 0);
  return 2 * n / (a.length + b.length - 2);
}
function autoMap(L, cols){
  const cand = [];
  for (const f of L.fields) {
    const names = [f.name, f.alias, ...(SYN[f.name] || []), ...(/Type$/.test(f.name) ? ['type'] : [])].map(norm);
    for (const c of cols) {
      const n = norm(c);
      let s = names.includes(n) ? 1 : Math.max(...names.map(x => dice(x, n)));
      if (f.name === L.idField && L.kind !== 'child' && !W.numCols?.has(c) && /(^|[^a-z])(id|no|num|number|assetid|facilityid)$/i.test(c.replace(/_/g, ' '))) s = Math.max(s, 0.85);
      if (s >= 0.8) cand.push({f: f.name, c, s: s + (names[0] === n ? 0.01 : 0)});
    }
  }
  const map = {}, used = new Set();
  for (const x of cand.sort((a, b) => b.s - a.s)) if (!map[x.f] && !used.has(x.c)) { map[x.f] = {col: x.c, auto: true}; used.add(x.c); }
  return map;
}
function geomOk(esriType, gjType){
  if (!gjType) return false;
  return {esriGeometryPoint: /Point/, esriGeometryPolyline: /LineString/, esriGeometryPolygon: /Polygon|^Point$/}[esriType]?.test(gjType);
}
function scoreTarget(L, src){
  let s = 0;
  if (L.geom) { if (!src.hasGeom && !src.xy) return -1; if (src.hasGeom && !geomOk(L.geom, src.gtype)) return -1; s += L.geom === 'esriGeometryPolygon' && /Point/.test(src.gtype || 'Point') ? -3 : 2; }
  else if (src.hasGeom) s -= 3;
  s += Object.keys(autoMap(L, src.cols)).length;
  const kw = words((src.file + ' ' + src.name).replace(/_/g, ' '));
  const hit = list => (list || []).some(k => kw.includes(k));
  const insp = kw.some(w => /^insp/.test(w));
  if (L.kind === 'child') { if (insp) s += 5; if (hit(KEYWORDS[L.parentLayer?.name])) s += 5; }
  else { if (hit(KEYWORDS[L.name])) s += 6; if (insp) s -= 5; }
  if (L.parent && src.cols.some(c => norm(c) === norm(L.parentLayer?.idField))) s += 4;
  return s;
}
const YN = {y: 'yes', yes: 'yes', true: 'yes', t: 'yes', 1: 'yes', x: 'yes', n: 'no', no: 'no', false: 'no', f: 'no', 0: 'no', u: 'unknown', unk: 'unknown', unknown: 'unknown', na: 'n/a', 'n/a': 'n/a'};
function resolveValue(v, dom){ // returns a domain code, or undefined when unsure
  const s = String(v).trim(), cv = dom.codedValues, n = norm(s);
  const one = m => m.length === 1 ? m[0].code : undefined;
  let r = cv.find(c => String(c.code) === s)?.code;
  if (r !== undefined) return r;
  if ((r = one(cv.filter(c => norm(c.code) === n || norm(c.name) === n))) !== undefined) return r;
  const yn = YN[s.toLowerCase()];
  if (yn && (r = one(cv.filter(c => String(c.name).trim().toLowerCase() === yn))) !== undefined) return r;
  if ((r = one(cv.filter(c => norm((/\(([^)]+)\)/.exec(c.name) || [])[1]) === n))) !== undefined) return r; // "RCP" -> "Reinforced Concrete (RCP)"
  if (n.length >= 2 && (r = one(cv.filter(c => words(c.name).map(w => w[0]).join('') === n))) !== undefined) return r; // initials
  const sw = words(s); if (!sw.length) return undefined;
  const m = cv.map(c => ({c, w: words(c.name)})).filter(x => sw.every(w => x.w.includes(w)));
  if (!m.length) return undefined;
  const extra = x => x.w.length - sw.length, best = Math.min(...m.map(extra));
  return one(m.filter(x => extra(x) === best).map(x => x.c)); // fewest extra words wins, if unique
}

/* ---------- turning a row into MS4 attributes ---------- */
const INT = {esriFieldTypeSmallInteger: [-32768, 32767], esriFieldTypeInteger: [-2147483648, 2147483647]};
function parseDate(v){
  if (v instanceof Date) return v.getTime();
  const s = String(v).trim().replace(/\.0+$/, ''); let m;
  if (/^\d{4}$/.test(s)) return new Date(+s, 0, 1).getTime();
  if (/^\d{1,3}$/.test(s)) return NaN;
  if (/^\d{5}(\.\d+)?$/.test(s)) { const n = +s; if (n > 20000 && n < 80000) { const d = new Date(Math.round((n - 25569) * 864e5)); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime(); } }
  if ((m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s))) return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
  if ((m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(s))) { let y = +m[3]; if (y < 100) y += y < 50 ? 2000 : 1900; return new Date(y, m[1] - 1, +m[2], +(m[4] || 0), +(m[5] || 0)).getTime(); }
  const t = Date.parse(s); return isNaN(t) ? NaN : t;
}
function coerce(f, raw, vmap, note){
  if (raw == null || String(raw).trim() === '' || f.type === 'esriFieldTypeDate' && /^0(\.0+)?$/.test(String(raw).trim())) return null;
  const s = String(raw).trim();
  if (f.domain?.type === 'codedValue') {
    const c = vmap?.[s] !== undefined ? vmap[s] : resolveValue(s, f.domain);
    if (c === '' || c === undefined) { note('warning', `"${s}" isn't in the list, so it was left blank`); return null; }
    return c;
  }
  if (f.type === 'esriFieldTypeString') {
    if (f.length && s.length > f.length) { note('warning', `shortened to ${f.length} characters`); return s.slice(0, f.length); }
    return s;
  }
  if (f.type === 'esriFieldTypeDate') {
    const t = parseDate(raw);
    if (isNaN(t)) return note('error', `"${s}" isn't a date`), undefined;
    const y = new Date(t).getFullYear();
    if (y < 1800 || y > 2100) return note('error', `date ${s} is out of range`), undefined;
    return t;
  }
  let n = Number(s.replace(/[,$\s]/g, ''));
  if (!isFinite(n)) return note('error', `"${s}" isn't a number`), undefined;
  if (INT[f.type] && !Number.isInteger(n)) { n = Math.round(n); note('warning', `rounded ${s} to ${n}`); }
  const [lo, hi] = f.domain?.type === 'range' ? f.domain.range : INT[f.type] || [-Infinity, Infinity];
  if (n < lo || n > hi) return note('error', `${s} is outside the allowed range ${lo}–${hi}`), undefined;
  return n;
}
function orientRings(rings){ // Esri: outer rings clockwise, holes counterclockwise
  const area = r => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2;
  return rings.map((r, i) => (i === 0) === (area(r) > 0) ? [...r].reverse() : r);
}
// shortcut: a point becomes a W x H ft rectangle; good enough to place a BMP until someone traces its outline
const UNIT = u => /^(in|inch|inches|")$/i.test(u || '') ? 1 / 12 : /^(m|meter|meters|metre|metres)$/i.test(u || '') ? 3.28084 : 1;
function parseDims(props){
  for (const v of Object.values(props || {})) {
    if (typeof v !== 'string') continue;
    let m = /(\d+(?:\.\d+)?)\s*(ft|feet|foot|'|in|inch|inches|"|m|meters?)?\s*[x×]\s*(\d+(?:\.\d+)?)\s*(ft|feet|foot|'|in|inch|inches|"|m|meters?)?/i.exec(v);
    if (m) { const u2 = m[4] || m[2]; return [+m[1] * UNIT(m[2] || u2), +m[3] * UNIT(u2)]; }
    if ((m = /(\d+(?:\.\d+)?)\s*(ft|feet|foot|')(?![a-z])/i.exec(v))) return [+m[1], +m[1]];
  }
  return null;
}
function toEsri(g, L, props){
  if (!g) return {err: 'has no location'};
  if (L.geom === 'esriGeometryPolygon' && g.type === 'Point') {
    const d = parseDims(props), [w, h] = (d || [20, 20]).map(x => Math.max(1, Math.min(2000, x))), [x, y] = g.coordinates;
    g = {type: 'Polygon', coordinates: [[[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2]]]};
    const r = toEsri(g, L);
    if (r.geom) { r.approx = `Approximate outline drawn from a point (${+w.toFixed(1)} x ${+h.toFixed(1)} ft${d ? ', from the size in the data' : ''})`; r.warn = r.approx.toLowerCase(); }
    return r;
  }
  const t = g.type, c = g.coordinates;
  if (!geomOk(L.geom, t)) return {err: `is a ${t}, but ${titleOf(L)} needs ${L.geom.replace('esriGeometry', '').toLowerCase()}s`};
  let out, warn;
  if (L.geom === 'esriGeometryPoint') { const p = t === 'MultiPoint' ? c[0] : c; if (t === 'MultiPoint' && c.length > 1) warn = 'had several points; only the first was kept'; out = {x: p[0], y: p[1]}; }
  else if (L.geom === 'esriGeometryPolyline') out = {paths: t === 'LineString' ? [c] : c};
  else out = {rings: (t === 'Polygon' ? [c] : c).flatMap(orientRings)};
  const [x, y] = L.geom === 'esriGeometryPoint' ? [out.x, out.y] : (out.paths || out.rings)[0][0];
  if (!(x > CT.xmin && x < CT.xmax && y > CT.ymin && y < CT.ymax)) return {err: 'is outside Connecticut. Check the coordinate system.'};
  out.spatialReference = {wkid: SR};
  return {geom: out, warn};
}

/* ---------- upload wizard state ---------- */
const W = {}; // {layers, src, feats, cols, target, map, vmaps, xy, plan}
function step(n){
  for (let i = 1; i <= 4; i++) show('s' + i, i === n);
  [...$('steps').children].forEach((s, i) => s.className = i + 1 === n ? 'on' : i + 1 < n ? 'done' : '');
  window.scrollTo(0, 0);
}

async function onFiles(files){
  if (!files?.length) return;
  $('to2').disabled = true; show('srcPick', false);
  msg('readMsg', 'info', '<span class="busy"></span>Reading the file… (the first time can take a few seconds)');
  try {
    W.layers = await readUpload(files);
    if (!W.layers.length) throw new Error("Couldn't find any data in this file. Upload a zipped shapefile or file geodatabase, CSV, Excel, GeoJSON or KML. For a shapefile, include the .shp, .dbf, .shx and .prj files.");
    $('srcLayer').innerHTML = W.layers.map((l, i) => `<option value="${i}">${esc(l.name)} (${l.count} records)</option>`).join('');
    show('srcPick', W.layers.length > 1);
    msg('readMsg', 'ok', `Read <b>${esc(W.layers[0].file)}</b>: ${W.layers.map(l => `${esc(l.name)} (${l.count})`).join(', ')}.`);
    $('to2').disabled = false;
  } catch (e) { msg('readMsg', 'err', esc(e.message)); }
}

async function loadSource(src){
  let feats = await toGeoJSON(src, src.hasGeom && src.hasCrs ? ['-t_srs', 'EPSG:' + SR] : []);
  src.guess = null;
  if (src.hasGeom && !src.hasCrs) { const c = firstXY(feats.find(f => f.geometry)?.geometry); src.guess = c && guessSrs(c[0], c[1]); }
  W.src = src; W.allRaw = feats;
  W.cols = [...new Set(feats.flatMap(f => Object.keys(f.properties || {})))];
  W.numCols = new Set(W.cols.filter(c => feats.every(f => { const v = f.properties[c]; return v == null || v === '' || /^\d+(\.0+)?$/.test(String(v).trim()); })));
  src.cols = W.cols; src.gtype = feats.find(f => f.geometry)?.geometry.type;
  W.xy = null;
  if (!src.hasGeom) {
    const pick = re => W.cols.find(c => re.test(c.replace(/[_\s]/g, '')));
    const x = pick(/^(x|lon|long|lng|longitude|easting|pointx|xcoord|gpslong\w*)$/i), y = pick(/^(y|lat|latitude|northing|pointy|ycoord|gpslat\w*)$/i);
    if (x && y) { W.xy = {x, y}; src.xy = true; }
  }
  W.loaded = src;
  W.split = detectSplit();
}

/* ---------- files that mix kinds of assets: split rows by a column ---------- */
const canTake = L => L.geom ? (W.src.hasGeom ? geomOk(L.geom, W.src.gtype) : !!W.src.xy) : !W.src.hasGeom;
const STRONG = new Set(['private', 'inflow', 'inflows']); // private-property inflows always go to Interconnections
function guessLayer(v){
  const w = words(String(v).replace(/_/g, ' '));
  let best = null, bs = 0;
  for (const L of S.layers) {
    if (L.kind === 'child' || !canTake(L)) continue;
    const s = (KEYWORDS[L.name] || []).filter(k => w.includes(k)).reduce((a, k) => a + (STRONG.has(k) ? 2 : 1), 0) + (L.geom === 'esriGeometryPoint' || !L.geom ? 0.1 : 0);
    if (s >= 1 && s > bs) { best = L; bs = s; }
  }
  return best;
}
function splitPlan(col){
  const counts = new Map();
  for (const f of W.allRaw) { const v = String(f.properties[col] ?? '').trim(); counts.set(v, (counts.get(v) || 0) + 1); }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([v, n]) => ({v, n, L: v ? guessLayer(v) : null}));
}
function detectSplit(){ // a text column whose values point at two or more MS4 layers
  let best = null;
  for (const c of W.cols) {
    if (W.numCols.has(c)) continue;
    const vals = new Set(W.allRaw.map(f => String(f.properties[c] ?? '').trim()));
    if (vals.size < 2 || vals.size > 300) continue;
    const plan = splitPlan(c), layers = new Set(plan.filter(x => x.L).map(x => x.L.id));
    const covered = plan.reduce((a, x) => a + (x.L ? x.n : 0), 0);
    if (layers.size >= 2 && (!best || covered > best.covered)) best = {col: c, covered};
  }
  return best?.col || null;
}
function renderSplit(){
  const col = $('splitCol').value, opts = S.layers.filter(L => L.kind !== 'child' && canTake(L)).sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
  const prev = W.splitSel || {};
  $('splitRows').innerHTML = splitPlan(col).map(x => {
    const cur = prev[col + '|' + x.v] !== undefined ? prev[col + '|' + x.v] : x.L ? String(x.L.id) : '';
    return `<tr class="${cur === '' ? 'unres' : ''}"><td>${esc(x.v || '(blank)')}</td><td>${x.n}</td><td><select data-sv="${esc(x.v)}"><option value="">(leave out)</option>${opts.map(L => `<option value="${L.id}" ${String(L.id) === cur ? 'selected' : ''}>${esc(titleOf(L))}${L.geom === 'esriGeometryPolygon' && W.src.gtype && /Point/.test(W.src.gtype) ? ' (approximate outline)' : ''}</option>`).join('')}</select></td></tr>`;
  }).join('');
  splitSummary();
}
function splitSummary(){
  const n = new Map();
  for (const s of $('splitRows').querySelectorAll('select')) { const k = s.value; const c = +s.closest('tr').children[1].textContent; n.set(k, (n.get(k) || 0) + c); s.closest('tr').className = k ? '' : 'unres'; }
  $('splitSum').textContent = [...n].filter(([k]) => k).map(([k, c]) => `${titleOf(S.layers.find(l => l.id === +k))}: ${c}`).join(' · ') + (n.get('') ? ` · left out: ${n.get('')}` : '');
}
function buildParts(){
  const col = $('splitCol').value, sel = {};
  for (const s of $('splitRows').querySelectorAll('select')) { sel[s.dataset.sv] = s.value; (W.splitSel ||= {})[col + '|' + s.dataset.sv] = s.value; }
  const parts = new Map();
  W.allRaw.forEach((f, i) => { const id = sel[String(f.properties[col] ?? '').trim()]; if (id) { if (!parts.has(id)) parts.set(id, []); parts.get(id).push(i); } });
  return [...parts].map(([id, idx]) => ({L: S.layers.find(l => l.id === +id), idx, splitCol: col}));
}

async function toStep2(){
  const src = W.layers[+$('srcLayer').value || 0];
  $('to2').disabled = true;
  try {
    if (W.loaded !== src) {
      msg('readMsg', 'info', '<span class="busy"></span>Converting…');
      await loadSource(src);
      msg('readMsg', '', '');
      show('splitBox', !!W.split);
      if (W.split) {
        $('splitOn').checked = true;
        $('splitCol').innerHTML = W.cols.filter(c => !W.numCols.has(c)).map(c => `<option>${esc(c)}</option>`).join('');
        $('splitCol').value = W.split;
        renderSplit();
        $('to2').disabled = false;
        return; // let the user check the split first
      }
    }
    W.parts = $('splitOn').checked && !$('splitBox').hidden ? buildParts() : [{L: null, idx: W.allRaw.map((_, i) => i)}];
    if (!W.parts.length) throw new Error('Every row is set to “leave out”.');
    W.part = 0;
    startPart();
  } catch (e) { msg('readMsg', 'err', esc(e.message)); }
  $('to2').disabled = false;
}
function startPart(){
  const part = W.parts[W.part], src = W.src;
  W.raw = part.idx.map(i => W.allRaw[i]); W.rowNums = part.idx.map(i => i + 1);
  const opts = S.layers.map(L => ({L, s: scoreTarget(L, src)})).filter(o => o.s >= 0 || o.L === part.L);
  const groups = ['Mapping assets', 'Inspections', 'Program tracking'];
  $('target').innerHTML = groups.map(g => `<optgroup label="${g}">` + opts.filter(o => o.L.group === g).sort((a, b) => titleOf(a.L).localeCompare(titleOf(b.L))).map(o => `<option value="${o.L.id}">${esc(titleOf(o.L))}</option>`).join('') + '</optgroup>').join('');
  const best = part.L || opts.sort((a, b) => b.s - a.s)[0]?.L;
  if (!best) throw new Error('No MS4 layer accepts this kind of data.');
  $('target').value = best.id;
  $('target').disabled = !!part.L;
  $('targetWhy').textContent = part.L ? `Part ${W.part + 1} of ${W.parts.length}: ${W.raw.length} rows where “${part.splitCol}” points to this layer.` : 'Picked automatically from the file name and columns. Change it if it’s wrong.';
  const srsOpts = SRS_CHOICES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  $('xySrs').innerHTML = $('geoSrs').innerHTML = srsOpts;
  const colOpts = '<option value="">—</option>' + W.cols.map(c => `<option>${esc(c)}</option>`).join('');
  $('xCol').innerHTML = $('yCol').innerHTML = colOpts;
  if (W.xy) { $('xCol').value = W.xy.x; $('yCol').value = W.xy.y; }
  const sample = W.xy && W.raw.find(f => f.properties[W.xy.x] && f.properties[W.xy.y]);
  let g = sample && guessSrs(+sample.properties[W.xy.x], +sample.properties[W.xy.y]);
  if (!g && sample && guessSrs(+sample.properties[W.xy.y], +sample.properties[W.xy.x])) { // columns swapped
    $('xCol').value = W.xy.y; $('yCol').value = W.xy.x; g = guessSrs(+sample.properties[W.xy.y], +sample.properties[W.xy.x]);
  }
  $('xySrs').value = g || 'EPSG:4326';
  $('geoSrs').value = src.guess || 'EPSG:6434';
  onTarget();
  step(2);
}

/* ---------- shared templates: one consultant's format, reused across towns ---------- */
let TPL = null;
async function templatesFor(L){
  TPL ||= (await queryAll(tplUrl, {returnGeometry: false, outSR: undefined})).map(f => { try { return {...f.attributes, t: JSON.parse(f.attributes.Template)}; } catch { return null; } }).filter(Boolean);
  const have = new Set(W.cols.map(norm));
  return TPL.filter(t => t.TargetLayerId === L.id).map(t => {
    const cols = JSON.parse(t.Columns || '[]');
    return {...t, cols, hit: cols.filter(c => have.has(norm(c))).length};
  }).filter(t => t.hit / Math.max(t.cols.length, 1) >= 0.6).sort((a, b) => b.hit / b.cols.length - a.hit / a.cols.length);
}
function applyTemplate(t){
  const byNorm = new Map(W.cols.map(c => [norm(c), c]));
  const col = c => c && byNorm.get(norm(c));
  W.map = {};
  for (const [k, m] of Object.entries(t.t.map)) if (m.col ? col(m.col) : m.value != null) W.map[k] = m.col ? {col: col(m.col)} : {value: m.value};
  W.vmaps = structuredClone(t.t.vmaps || {});
  if (t.t.parentCol && col(t.t.parentCol)) $('parentCol').value = col(t.t.parentCol);
  if (t.t.xy && col(t.t.xy.x) && col(t.t.xy.y)) { $('xCol').value = col(t.t.xy.x); $('yCol').value = col(t.t.xy.y); $('xySrs').value = t.t.xy.srs; }
  if (t.t.tol != null) $('tol').value = t.t.tol;
}
function onTarget(){
  const L = W.target = S.layers.find(l => l.id === +$('target').value);
  const needXY = !!L.geom && !W.src.hasGeom;
  show('xyBox', needXY); show('srsBox', !!L.geom && W.src.hasGeom && !W.src.hasCrs);
  show('parentBox', !!L.parent);
  if (L.parent) {
    const P = L.parentLayer;
    $('parentLbl').textContent = `Column with the ${titleOf(P)} ID (${P.idField}) each record belongs to`;
    $('parentCol').innerHTML = '<option value="">—</option>' + W.cols.map(c => `<option>${esc(c)}</option>`).join('');
    $('parentCol').value = W.cols.find(c => norm(c) === norm(P.idField)) || W.cols.find(c => dice(norm(c), norm(P.idField)) > 0.7) || '';
  }
  W.map = autoMap(L, W.cols.filter(c => !L.parent || c !== $('parentCol').value));
  if (W.parts?.[W.part]?.L) for (const [k, v] of Object.entries(ROUTE_DEFAULTS[L.name] || {})) if (!W.map[k] && L.fields.some(f => f.name === k)) W.map[k] = {value: v};
  W.vmaps = {};
  renderMap();
  show('tplBox', false);
  templatesFor(L).then(list => {
    if (W.target !== L || !list.length) return;
    W.tpls = list;
    $('tplSel').innerHTML = '<option value="">Don’t use a template</option>' + list.map((t, i) => `<option value="${i}">${esc(t.Name)}${t.Consultant ? ' — ' + esc(t.Consultant) : ''} (${t.hit} of ${t.cols.length} columns match)</option>`).join('');
    $('tplSel').value = '0';
    W.autoMap = W.map; applyTemplate(list[0]); renderMap(); show('tplBox');
  }).catch(e => console.warn('templates', e));
}
function renderMap(){
  const L = W.target;
  const samples = c => [...new Set(W.raw.map(f => f.properties[c]).filter(v => v != null && v !== ''))].slice(0, 3).map(v => esc(String(v).slice(0, 30))).join(', ');
  $('mapRows').innerHTML = L.fields.map(f => {
    const m = W.map[f.name] || {};
    const tags = (f.nullable === false && f.defaultValue == null ? '<span class="tag req">required</span>' : '') + (f.domain?.type === 'codedValue' ? '<span class="tag">list</span>' : '') + (f.name === L.idField ? '<span class="tag">ID</span>' : '') + (m.auto ? '<span class="tag auto">auto</span>' : '');
    const constInput = f.domain?.type === 'codedValue'
      ? `<select data-const="${f.name}"><option value="">—</option>${f.domain.codedValues.map(c => `<option ${m.value === c.code ? 'selected' : ''} value="${esc(c.code)}">${esc(c.name)}</option>`).join('')}</select>`
      : `<input type="text" data-const="${f.name}" value="${esc(m.value ?? '')}" size="14">`;
    return `<tr><td><b>${esc(f.alias || f.name)}</b><div class="muted">${f.name}${tags}</div></td>
      <td><select data-col="${f.name}"><option value="">—</option>${W.cols.map(c => `<option ${m.col === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></td>
      <td>${constInput}</td><td class="muted">${m.col ? samples(m.col) : ''}</td></tr>`;
  }).join('');
  $('mapCount').textContent = `${Object.values(W.map).filter(m => m.col || m.value != null).length} of ${L.fields.length} matched`;
}
function readMap(){
  const map = {};
  for (const s of $('mapRows').querySelectorAll('[data-col]')) if (s.value) map[s.dataset.col] = {col: s.value, auto: W.map[s.dataset.col]?.col === s.value && W.map[s.dataset.col]?.auto};
  for (const i of $('mapRows').querySelectorAll('[data-const]')) if (i.value !== '' && !map[i.dataset.const]) map[i.dataset.const] = {value: i.value};
  return map;
}

function toStep3(){
  W.map = readMap();
  const L = W.target;
  if (L.parent && !$('parentCol').value) return alertBox(`Pick the column with the ${titleOf(L.parentLayer)} ID.`);
  if (L.geom && !W.src.hasGeom && (!$('xCol').value || !$('yCol').value)) return alertBox('Pick the X and Y columns, or load into a table instead.');
  if (!Object.keys(W.map).length && !L.geom) return alertBox('Match at least one field.');
  const box = [];
  for (const f of L.fields) {
    const m = W.map[f.name];
    if (!m?.col || f.domain?.type !== 'codedValue') continue;
    const counts = new Map();
    for (const ft of W.raw) { const v = ft.properties[m.col]; if (v != null && String(v).trim() !== '') { const k = String(v).trim(); counts.set(k, (counts.get(k) || 0) + 1); } }
    if (!counts.size) continue;
    const prev = W.vmaps[f.name] || {};
    const rows = [...counts].sort((a, b) => b[1] - a[1]).map(([v, n]) => {
      const auto = resolveValue(v, f.domain), cur = prev[v] !== undefined ? prev[v] : auto ?? '';
      const exact = f.domain.codedValues.some(c => String(c.code) === v);
      return `<tr class="${cur === '' ? 'unres' : exact ? '' : 'auto'}"><td>${esc(v)}</td><td>${n}</td><td><select data-f="${esc(f.name)}" data-v="${esc(v)}"><option value="">(leave blank)</option>${f.domain.codedValues.map(c => `<option value="${esc(c.code)}" ${String(c.code) === String(cur) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></td></tr>`;
    }).join('');
    box.push(`<h3>${esc(f.alias || f.name)} <span class="muted" style="font-weight:400">from “${esc(m.col)}”</span></h3><div class="scroll" style="max-height:260px"><table><thead><tr><th>Your value</th><th>Records</th><th>MS4 value</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  }
  $('valBox').innerHTML = box.join('') || '<p>No values to match. Continue to the next step.</p>';
  $('valBox').querySelectorAll('tr.auto').forEach(r => r.style.background = 'var(--brand2)');
  step(3);
}
function readVmaps(){
  const vm = {};
  for (const s of $('valBox').querySelectorAll('select[data-f]')) (vm[s.dataset.f] ||= {})[s.dataset.v] = s.value;
  return vm;
}

/* ---------- comparing with the live layer ---------- */
async function buildPlan(){
  const L = W.target, M = W.map, VM = W.vmaps, town = $('town').value;
  const tol = Math.max(0, +$('tol').value || 0), move = $('moveGeom').checked;
  const issues = [], recs = [];
  let geoms = null;
  if (L.geom && !W.src.hasGeom) {
    const pts = W.raw.map(f => ({x: parseFloat(String(f.properties[$('xCol').value] ?? '').replace(/,/g, '')), y: parseFloat(String(f.properties[$('yCol').value] ?? '').replace(/,/g, ''))}));
    const ok = pts.map((p, i) => isFinite(p.x) && isFinite(p.y) ? i : -1).filter(i => i >= 0);
    const proj = $('xySrs').value === 'EPSG:' + SR ? ok.map(i => ({type: 'Point', coordinates: [pts[i].x, pts[i].y]})) : await reprojectPoints(ok.map(i => pts[i]), $('xySrs').value);
    geoms = []; ok.forEach((i, k) => geoms[i] = proj[k]);
  } else if (L.geom && W.src.hasGeom && !W.src.hasCrs) {
    const all = await toGeoJSON(W.src, ['-s_srs', $('geoSrs').value, '-t_srs', 'EPSG:' + SR]);
    W.raw = W.parts[W.part].idx.map(i => all[i]);
  }
  W.raw.forEach((ft, i) => {
    const row = W.rowNums[i], attrs = {}, rec = {row, attrs, bad: false};
    const note = (field, msgText) => (level, m) => { issues.push({row, level, field, msg: m || msgText}); if (level === 'error') rec.bad = true; };
    for (const f of L.fields) {
      const m = M[f.name]; if (!m) continue;
      const v = coerce(f, m.col ? ft.properties[m.col] : m.value, m.col ? VM[f.name] : null, note(f.alias || f.name));
      if (v !== undefined) attrs[f.name] = v;
    }
    if (L.geom) {
      const r = toEsri(geoms ? geoms[i] : ft.geometry, L, ft.properties);
      if (r.err) note('Location')('error', 'location ' + r.err); else { rec.geom = r.geom; if (r.warn) note('Location')('warning', r.warn); }
      if (r.approx) addComment(r.approx);
    }
    const sc = W.parts[W.part].splitCol;
    if (sc && ft.properties[sc] != null && String(ft.properties[sc]).trim()) addComment(String(ft.properties[sc]).trim());
    function addComment(t){
      const f = L.fields.find(f => f.name === 'Comments'); if (!f) return;
      const c = [attrs.Comments, t].filter(Boolean).join('; ');
      attrs.Comments = c.length > (f.length || 255) ? c.slice(0, f.length || 255) : c;
    }
    if (L.parent) rec.parentId = String(ft.properties[$('parentCol').value] ?? '').trim() || null;
    for (const f of L.fields) if (f.nullable === false && f.defaultValue == null && attrs[f.name] == null) note(f.alias || f.name)('error', 'is required');
    recs.push(rec);
  });

  // duplicate IDs inside the file
  const idf = L.idField, seen = new Map();
  if (idf) for (const r of recs) { const id = r.attrs[idf]; if (id == null || /^TMP-/i.test(id)) continue; if (seen.has(id)) { issues.push({row: r.row, level: 'error', field: idf, msg: `ID ${id} is also on row ${seen.get(id)}`}); r.bad = true; } else seen.set(id, r.row); }

  // link inspections and other child records to their asset
  if (L.parent) {
    const P = L.parentLayer, ids = recs.filter(r => r.parentId).map(r => r.parentId);
    const parents = new Map((await queryIn(P.url, P.idField, ids, {outFields: `${P.idField},GlobalID`})).map(f => [String(f.attributes[P.idField]), f.attributes.GlobalID]));
    for (const r of recs) {
      if (!r.parentId) { issues.push({row: r.row, level: 'error', field: P.idField, msg: `has no ${titleOf(P)} ID`}); r.bad = true; continue; }
      const g = parents.get(r.parentId);
      if (!g) { issues.push({row: r.row, level: 'error', field: P.idField, msg: `no ${titleOf(P)} has ID ${r.parentId}`}); r.bad = true; }
      else r.attrs[L.parent.key] = g;
    }
  }

  // find existing records
  const existing = new Map(), near = [];
  if (L.kind !== 'table' && idf) {
    const ids = recs.filter(r => !r.bad && r.attrs[idf] != null).map(r => r.attrs[idf]);
    for (const f of await queryIn(L.url, idf, ids, {returnGeometry: !!L.geom})) existing.set(String(f.attributes[idf]), f);
  }
  if (L.geom === 'esriGeometryPoint' && tol > 0) {
    const pts = recs.filter(r => r.geom && !r.bad && !existing.has(String(r.attrs[idf]))).map(r => r.geom);
    if (pts.length) {
      const env = {xmin: Math.min(...pts.map(p => p.x)) - tol, ymin: Math.min(...pts.map(p => p.y)) - tol, xmax: Math.max(...pts.map(p => p.x)) + tol, ymax: Math.max(...pts.map(p => p.y)) + tol, spatialReference: {wkid: SR}};
      near.push(...await queryAll(L.url, {geometry: env, geometryType: 'esriGeometryEnvelope', spatialRel: 'esriSpatialRelIntersects', inSR: SR, returnGeometry: true}));
    }
  }
  let childSeen = new Set();
  if (L.kind === 'child') { // skip inspections already in the layer (same asset, same date)
    const dateF = L.fields.find(f => f.type === 'esriFieldTypeDate')?.name;
    const keys = recs.map(r => r.attrs[L.parent.key]).filter(Boolean);
    if (dateF) childSeen = new Set((await queryIn(L.url, L.parent.key, keys, {outFields: `${L.parent.key},${dateF}`})).map(f => `${f.attributes[L.parent.key]}|${dayKey(f.attributes[dateF])}`));
    W.childDate = dateF;
  }

  const plan = {adds: [], updates: [], unchanged: 0, skipped: [], issues};
  const claimed = new Set();
  for (const r of recs) {
    if (r.bad) { plan.skipped.push({row: r.row, reason: 'errors'}); continue; }
    let ex = idf != null && r.attrs[idf] != null ? existing.get(String(r.attrs[idf])) : null, how = 'ID';
    if (!ex && r.geom && near.length && L.geom === 'esriGeometryPoint') {
      let best = null, bd = Infinity;
      for (const f of near) { const d = Math.hypot(f.geometry.x - r.geom.x, f.geometry.y - r.geom.y); if (d < bd) { bd = d; best = f; } }
      if (best && bd <= tol) { ex = best; how = `location (${bd.toFixed(1)} ft away)`; }
    }
    if (ex && claimed.has(ex.attributes.GlobalID)) { issues.push({row: r.row, level: 'error', field: 'Location', msg: `matches the same existing record as another row (${ex.attributes[idf] || 'no ID'})`}); plan.skipped.push({row: r.row, reason: 'duplicate match'}); continue; }
    if (!ex && L.kind === 'child' && W.childDate && childSeen.has(`${r.attrs[L.parent.key]}|${dayKey(r.attrs[W.childDate])}`)) { plan.skipped.push({row: r.row, reason: 'already in the layer'}); issues.push({row: r.row, level: 'warning', field: '', msg: 'an inspection for this asset on this date already exists, so it was skipped'}); continue; }
    if (ex) {
      claimed.add(ex.attributes.GlobalID);
      const ch = {}, before = {};
      for (const [k, v] of Object.entries(r.attrs)) {
        if (v == null || k === idf && how === 'ID') continue; // blanks never erase
        if (k === idf && ex.attributes[k] && !/^TMP-/i.test(ex.attributes[k])) continue; // keep the permanent ID
        if (ex.attributes[k] !== v) { ch[k] = v; before[k] = ex.attributes[k]; }
      }
      const upd = {attributes: {GlobalID: ex.attributes.GlobalID, ...ch}, before, row: r.row, label: ex.attributes[idf] || `row ${r.row}`, match: how, editedAt: ex.attributes.last_edited_date ?? null};
      if (move && r.geom && ex.geometry && Math.hypot((ex.geometry.x ?? 0) - (r.geom.x ?? 0), (ex.geometry.y ?? 0) - (r.geom.y ?? 0)) > 0.01) { upd.geometry = r.geom; upd.beforeGeometry = ex.geometry; }
      if (!Object.keys(ch).length && !upd.geometry) { plan.unchanged++; continue; }
      upd.mapGeom = r.geom || ex.geometry;
      plan.updates.push(upd);
    } else {
      const a = {...r.attrs};
      for (const f of L.fields) if (a[f.name] == null && f.defaultValue != null) a[f.name] = f.defaultValue;
      if (L.fields.some(f => f.name === 'Municipality') && a.Municipality == null) a.Municipality = town;
      if (idf && a[idf] != null && /^TMP-/i.test(a[idf])) a[idf] = null;
      a.GlobalID = uuid();
      plan.adds.push({attributes: a, ...(r.geom ? {geometry: r.geom} : {}), row: r.row});
    }
  }
  return plan;
}

let map, mapLayer, rmap, rmapLayer;
function drawMap(el, adds, updates){
  const isR = el === 'rmap';
  let m = isR ? rmap : map;
  if (!m) { m = L.map(el); L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {maxZoom: 20, attribution: 'Esri, HERE, Garmin, USGS, NGA'}).addTo(m); if (isR) rmap = m; else map = m; }
  const lay = isR ? rmapLayer : mapLayer; lay?.remove();
  const g = L.featureGroup();
  const draw = (geom, color, text) => {
    if (!geom) return;
    const ll = p => toLatLng(p[0], p[1]);
    const opt = {color, weight: 3, fillOpacity: .25};
    const layer = geom.x != null ? L.circleMarker(toLatLng(geom.x, geom.y), {radius: 5, ...opt, fillOpacity: .8}) : geom.paths ? L.polyline(geom.paths.map(p => p.map(ll)), opt) : L.polygon(geom.rings.map(r => r.map(ll)), opt);
    layer.bindTooltip(text).addTo(g);
  };
  adds.slice(0, 5000).forEach(a => draw(a.geometry, '#1d7a45', 'New: row ' + a.row)); // shortcut: map shows first 5,000 of each, enough to eyeball a batch
  updates.slice(0, 5000).forEach(u => draw(u.mapGeom || u.geometry, '#c46a00', 'Update: ' + u.label));
  g.addTo(m);
  if (isR) rmapLayer = g; else mapLayer = g;
  setTimeout(() => { m.invalidateSize(); if (g.getLayers().length) m.fitBounds(g.getBounds().pad(0.15), {maxZoom: 18}); else m.setView([41.45, -72.1], 10); }, 0);
}
function issuesTable(issues){
  if (!issues.length) return '<p class="muted">None.</p>';
  const rows = issues.slice(0, 500).map(i => `<tr><td>${i.row}</td><td class="lvl-${i.level}">${i.level}</td><td>${esc(i.field)}</td><td>${esc(i.msg)}</td></tr>`).join('');
  return `<div class="scroll" style="max-height:260px"><table><thead><tr><th>Row</th><th>Level</th><th>Field</th><th>Problem</th></tr></thead><tbody>${rows}</tbody></table></div>` + (issues.length > 500 ? `<p class="muted">Showing 500 of ${issues.length}. Download the CSV for all of them.</p>` : '');
}
function updatesTable(updates, L, current){
  if (!updates.length) return '<p class="muted">None.</p>';
  const fieldOf = k => L.fields.find(f => f.name === k);
  const rows = updates.slice(0, 300).map(u => {
    const cur = current?.get(u.attributes.GlobalID);
    const conflict = cur && u.editedAt != null && cur.attributes.last_edited_date > u.editedAt;
    const ch = Object.keys(u.attributes).filter(k => k !== 'GlobalID').map(k => `<div class="diff">${esc(fieldOf(k)?.alias || k)}: <del>${esc(fmtVal(u.before[k], fieldOf(k)))}</del> → <ins>${esc(fmtVal(u.attributes[k], fieldOf(k)))}</ins></div>`).join('') + (u.geometry ? '<div class="diff">Location: <ins>moved</ins></div>' : '');
    return `<tr><td>${esc(u.label)}${conflict ? '<div class="lvl-warning">edited since upload</div>' : ''}</td><td class="muted">${esc(u.match)}</td><td>${ch}</td></tr>`;
  }).join('');
  return `<div class="scroll" style="max-height:300px"><table><thead><tr><th>Record</th><th>Matched by</th><th>Changes</th></tr></thead><tbody>${rows}</tbody></table></div>` + (updates.length > 300 ? `<p class="muted">Showing 300 of ${updates.length}.</p>` : '');
}
function stats(p){
  const errs = p.issues.filter(i => i.level === 'error').length, warns = p.issues.length - errs;
  return `<span class="stat add"><b>${p.adds.length}</b>new</span><span class="stat upd"><b>${p.updates.length}</b>updated</span><span class="stat"><b>${p.unchanged}</b>unchanged</span><span class="stat err"><b>${p.skipped.length}</b>left out</span><span class="stat warn"><b>${warns}</b>warnings</span>`;
}

async function toStep4(){
  W.vmaps = readVmaps();
  step(4); show('planBusy'); show('planOut', false); msg('submitMsg', '', '');
  try {
    W.plan = await buildPlan();
    const p = W.plan;
    $('stats').innerHTML = stats(p);
    show('map', !!W.target.geom);
    $('issues').innerHTML = issuesTable(p.issues);
    $('updList').innerHTML = updatesTable(p.updates, W.target);
    $('submit').disabled = !p.adds.length && !p.updates.length;
    show('planBusy', false); show('planOut');
    if (W.target.geom) drawMap('map', p.adds, p.updates);
    if ($('submit').disabled) msg('submitMsg', 'warn', 'Nothing to submit: every record is unchanged or has an error.');
  } catch (e) { show('planBusy', false); msg('submitMsg', 'err', esc(e.message)); }
}
function issuesCSV(issues){
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob(['﻿Row,Level,Field,Problem\r\n' + issues.map(i => [i.row, i.level, i.field, i.msg].map(q).join(',')).join('\r\n')], {type: 'text/csv'});
  const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `${W.src.name}_problems.csv`});
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

async function saveTemplate(){
  const name = $('tplName').value.trim();
  if (!name) return msg('tplMsg', 'err', 'Give the template a name.');
  const L = W.target, t = {map: W.map, vmaps: W.vmaps, parentCol: L.parent ? $('parentCol').value : null, xy: L.geom && !W.src.hasGeom ? {x: $('xCol').value, y: $('yCol').value, srs: $('xySrs').value} : null, tol: +$('tol').value};
  const json = JSON.stringify(t);
  if (json.length > 190000) return msg('tplMsg', 'err', 'This matching is too large to save as a template.');
  try {
    const r = await api(tplUrl + '/addFeatures', {features: [{attributes: {Name: name.slice(0, 100), Consultant: $('tplWho').value.trim().slice(0, 100) || null, TargetLayer: titleOf(L), TargetLayerId: L.id, Columns: JSON.stringify(W.cols).slice(0, 8000), Template: json, SavedBy: me.fullName || me.username}}]});
    if (!r.addResults[0].success) throw new Error(r.addResults[0].error?.description || 'not saved');
    TPL = null;
    msg('tplMsg', 'ok', `Saved “${esc(name)}”. Files with similar columns from any town will use it automatically.`);
  } catch (e) { msg('tplMsg', 'err', 'Could not save the template: ' + esc(e.message)); }
}

async function submit(){
  const p = W.plan, L = W.target, town = $('town').value;
  $('submit').disabled = true;
  msg('submitMsg', 'info', '<span class="busy"></span>Submitting…');
  const now = new Date();
  const batchId = `${town.replace(/\W/g, '').slice(0, 8).toUpperCase()}-${now.toISOString().slice(0, 19).replace(/\D/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const errs = p.issues.filter(i => i.level === 'error').length;
  const batch = {v: 1, batchId, created: now.getTime(), by: me.username, town, note: $('note').value.trim(), sourceFile: W.src.file, sourceLayer: W.src.name,
    target: {id: L.id, name: L.name}, mapping: W.map, valueMaps: W.vmaps, options: {tol: +$('tol').value, move: $('moveGeom').checked},
    adds: p.adds, updates: p.updates.map(({mapGeom, ...u}) => u), unchanged: p.unchanged, skipped: p.skipped, issues: p.issues};
  try {
    const add = await api(batchUrl + '/addFeatures', {features: [{attributes: {BatchID: batchId, Town: town, TargetLayer: titleOf(L), TargetLayerId: L.id, SourceFile: `${W.src.file}${W.src.name && W.src.name !== W.src.file.replace(/\.\w+$/, '') ? ' › ' + W.src.name : ''}`.slice(0, 255), SubmittedBy: me.fullName ? `${me.fullName} (${me.username})` : me.username, SubmittedDate: now.getTime(), Status: 'Uploading', AddCount: p.adds.length, UpdateCount: p.updates.length, SkipCount: p.skipped.length, ErrorCount: errs, WarningCount: p.issues.length - errs, Note: batch.note.slice(0, 500)}}]});
    const oid = add.addResults[0].objectId;
    if (!add.addResults[0].success) throw new Error(add.addResults[0].error?.description || 'Could not save the batch.');
    const fd = new FormData();
    fd.append('attachment', new File([await new Response(await gzip(batch)).blob()], 'batch.json.gz', {type: 'application/gzip'}));
    try { const a = await api(`${batchUrl}/${oid}/addAttachment`, fd); if (!a.addAttachmentResult?.success) throw new Error('attachment'); }
    catch (e) { await api(batchUrl + '/updateFeatures', {features: [{attributes: {OBJECTID: oid, Status: 'Failed'}}]}).catch(() => {}); throw new Error('The upload could not be saved. Please try again. (' + e.message + ')'); }
    await api(batchUrl + '/updateFeatures', {features: [{attributes: {OBJECTID: oid, Status: 'Pending'}}]});
    const next = W.parts[W.part + 1];
    msg('submitMsg', 'ok', `Submitted as batch <b>${esc(batchId)}</b>. It will be reviewed before it reaches the MS4 layer. ` + (next ? `<button class="btn" id="nextPart">Next part: ${esc(titleOf(next.L))} (${next.idx.length} rows)</button>` : '<button class="btn secondary" id="again">Upload another file</button>'));
    if (next) $('nextPart').onclick = () => { W.part++; startPart(); }; else $('again').onclick = () => location.reload();
    show('planOut', false);
  } catch (e) { msg('submitMsg', 'err', esc(e.message)); $('submit').disabled = false; }
}

/* ---------- review (approvers) ---------- */
let B = null; // {row, batch, L}
async function listBatches(){
  $('bList').innerHTML = '<span class="busy"></span>Loading…';
  try {
    const st = $('fStatus').value;
    const rows = await queryAll(batchUrl, {where: st ? `Status='${st}'` : "Status<>'Uploading'", orderByFields: 'SubmittedDate DESC', returnGeometry: false, outSR: undefined});
    $('bList').innerHTML = rows.length ? `<div class="scroll"><table><thead><tr><th>Submitted</th><th>Town</th><th>Layer</th><th>File</th><th>New</th><th>Updated</th><th>Left out</th><th>Status</th><th>By</th></tr></thead><tbody>${rows.map(r => { const a = r.attributes; return `<tr class="click" data-oid="${a.OBJECTID}" tabindex="0"><td>${new Date(a.SubmittedDate).toLocaleString()}</td><td>${esc(a.Town)}</td><td>${esc(a.TargetLayer)}</td><td>${esc(a.SourceFile)}</td><td>${a.AddCount}</td><td>${a.UpdateCount}</td><td>${a.SkipCount}</td><td class="status ${esc(String(a.Status).split(' ')[0])}">${esc(a.Status)}</td><td>${esc(a.SubmittedBy)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">No batches.</p>';
    $('bList').querySelectorAll('tr.click').forEach(tr => { const go = () => openBatch(+tr.dataset.oid, rows.find(r => r.attributes.OBJECTID === +tr.dataset.oid)); tr.onclick = go; tr.onkeydown = e => e.key === 'Enter' && go(); });
  } catch (e) { $('bList').innerHTML = `<div class="msg err">${esc(e.message)}</div>`; }
}
async function attachment(oid, name){
  const list = (await api(`${batchUrl}/${oid}/attachments`)).attachmentInfos;
  const a = list.filter(x => x.name === name).pop();
  return a ? gunzipJSON(await download(`${batchUrl}/${oid}/attachments/${a.id}`)) : null;
}
async function openBatch(oid, row){
  const box = $('bDetail'); show('bDetail');
  box.innerHTML = '<span class="busy"></span>Loading batch…';
  box.scrollIntoView({behavior: 'smooth'});
  try {
    const batch = await attachment(oid, 'batch.json.gz');
    if (!batch) throw new Error('This batch has no data file.');
    const L = S.layers.find(l => l.id === batch.target.id);
    const gids = batch.updates.map(u => u.attributes.GlobalID);
    const current = new Map((await queryIn(L.url, 'GlobalID', gids, {returnGeometry: !!L.geom})).map(f => [f.attributes.GlobalID, f]));
    const conflicts = batch.updates.filter(u => { const c = current.get(u.attributes.GlobalID); return !c || u.editedAt != null && c.attributes.last_edited_date > u.editedAt; }).length;
    B = {oid, row: row.attributes, batch, L, current};
    const a = row.attributes, plan = {adds: batch.adds, updates: batch.updates, unchanged: batch.unchanged || 0, skipped: batch.skipped, issues: batch.issues};
    for (const u of batch.updates) u.mapGeom = u.geometry || current.get(u.attributes.GlobalID)?.geometry;
    box.innerHTML = `<h2>Batch ${esc(a.BatchID)} <span class="status ${esc(String(a.Status).split(' ')[0])}">${esc(a.Status)}</span></h2>
      <p>${esc(a.SubmittedBy)} uploaded <b>${esc(a.SourceFile)}</b> for <b>${esc(a.Town)}</b> into <b>${esc(titleOf(L))}</b> on ${new Date(a.SubmittedDate).toLocaleString()}.</p>
      ${batch.note ? `<div class="msg info">${esc(batch.note)}</div>` : ''}
      ${a.ReviewComment ? `<p><b>Review:</b> ${esc(a.ReviewComment)} <span class="muted">(${esc(a.ReviewedBy || '')})</span></p>` : ''}
      ${stats(plan)}
      ${conflicts ? `<div class="msg warn">${conflicts} of the records to update were edited or removed after this upload. Check them below before approving.</div>` : ''}
      ${L.geom ? '<div id="rmap"></div>' : ''}
      <h3>Changes to existing records</h3>${updatesTable(batch.updates, L, current)}
      <h3>Problems found at upload</h3>${issuesTable(batch.issues)}
      <h3>New records</h3><p class="muted">${batch.adds.length} new records. ${L.idField ? 'Records without an ID get a permanent one from the nightly notebook.' : ''}</p>
      <div id="reviewActions"></div><div id="reviewMsg"></div>`;
    if (L.geom) drawMap('rmap', batch.adds, batch.updates);
    renderReviewActions();
  } catch (e) { box.innerHTML = `<div class="msg err">${esc(e.message)}</div>`; }
}
function renderReviewActions(){
  const st = B.row.Status, box = $('reviewActions');
  if (!isApprover) { box.innerHTML = ''; return; }
  if (st === 'Pending') box.innerHTML = `<label for="rComment">Comment (sent back to the uploader with a rejection)</label><textarea id="rComment" maxlength="1000"></textarea>
    <div class="actions"><button class="btn" id="bApprove">Approve and update the MS4 layer</button><button class="btn danger" id="bReject">Reject</button></div><div id="confirmBox"></div>`;
  else if (/^(Approved|Partially Applied)$/.test(st)) box.innerHTML = `<div class="actions"><button class="btn danger" id="bRollback">Undo this batch</button></div><div id="confirmBox"></div>`;
  else box.innerHTML = '';
  $('bApprove') && ($('bApprove').onclick = () => confirmBox(`Apply ${B.batch.adds.length} new and ${B.batch.updates.length} updated records to ${esc(titleOf(B.L))}? A snapshot is saved first so this batch can be undone.`, approve));
  $('bReject') && ($('bReject').onclick = () => setStatus('Rejected', {ReviewComment: $('rComment').value.trim() || null}));
  $('bRollback') && ($('bRollback').onclick = () => confirmBox(`Undo this batch? Its ${B.row.AddCount} new records will be deleted and the updated records put back as they were before approval. Edits made to those records since then will be lost.`, rollback));
}
function confirmBox(text, fn){
  $('confirmBox').innerHTML = `<div class="msg warn">${text}<div class="actions"><button class="btn" id="cYes">Yes, continue</button><button class="btn secondary" id="cNo">Cancel</button></div></div>`;
  $('cNo').onclick = () => $('confirmBox').innerHTML = '';
  $('cYes').onclick = () => { $('confirmBox').innerHTML = ''; fn(); };
}
async function setStatus(status, extra = {}){
  await api(batchUrl + '/updateFeatures', {features: [{attributes: {OBJECTID: B.oid, Status: status, ReviewedBy: me.username, ReviewedDate: Date.now(), ...extra}}]});
  Object.assign(B.row, {Status: status, ReviewedBy: me.username, ...extra});
  msg('reviewMsg', 'ok', `Batch marked ${esc(status)}.`);
  renderReviewActions(); listBatches();
}
async function approve(){
  const {batch, L, oid} = B;
  $('reviewActions').querySelectorAll('button').forEach(b => b.disabled = true);
  const say = t => msg('reviewMsg', 'info', '<span class="busy"></span>' + t);
  try {
    say('Saving a snapshot for undo…');
    const gids = batch.updates.map(u => u.attributes.GlobalID);
    const cur = await queryIn(L.url, 'GlobalID', gids, {returnGeometry: !!L.geom});
    const keep = new Set(L.fields.map(f => f.name).concat('GlobalID', ...(L.parent ? [L.parent.key] : [])));
    const changed = new Map(batch.updates.map(u => [u.attributes.GlobalID, Object.keys(u.attributes)]));
    const restore = cur.map(f => ({attributes: {...Object.fromEntries(changed.get(f.attributes.GlobalID).map(k => [k, null])), ...Object.fromEntries(Object.entries(f.attributes).filter(([k]) => keep.has(k)))}, ...(f.geometry && batch.updates.some(u => u.geometry && u.attributes.GlobalID === f.attributes.GlobalID) ? {geometry: {...f.geometry, spatialReference: {wkid: SR}}} : {})}));
    const fd = new FormData();
    fd.append('attachment', new File([await new Response(await gzip({deletes: batch.adds.map(a => a.attributes.GlobalID), restore, at: Date.now(), by: me.username})).blob()], 'rollback.json.gz', {type: 'application/gzip'}));
    const att = await api(`${batchUrl}/${oid}/addAttachment`, fd);
    if (!att.addAttachmentResult?.success) throw new Error('Could not save the undo snapshot, so nothing was changed.');
    const strip = ({row, label, match, before, editedAt, mapGeom, beforeGeometry, ...e}) => e;
    const res = await applyEdits(L.url, {adds: batch.adds.map(strip), updates: batch.updates.map(strip)}, (i, n) => say(`Updating the MS4 layer… ${i} of ${n}`));
    if (!res.ok) throw new Error(`Nothing was changed: ${[...new Set(res.failed)].slice(0, 3).join('; ')}`);
    const status = res.failed.length ? 'Partially Applied' : 'Approved';
    await setStatus(status, {ReviewComment: $('rComment')?.value.trim() || null, AppliedCount: res.ok, FailedCount: res.failed.length});
    msg('reviewMsg', res.failed.length ? 'warn' : 'ok', `${res.ok} records written to ${esc(titleOf(L))}.` + (res.failed.length ? ` ${res.failed.length} failed: ${esc([...new Set(res.failed)].slice(0, 3).join('; '))}. Use “Undo this batch” to remove what was applied, fix the file, and upload it again.` : ''));
  } catch (e) { msg('reviewMsg', 'err', esc(e.message)); renderReviewActions(); }
}
async function rollback(){
  const {L, oid} = B;
  $('reviewActions').querySelectorAll('button').forEach(b => b.disabled = true);
  try {
    msg('reviewMsg', 'info', '<span class="busy"></span>Undoing…');
    const rb = await attachment(oid, 'rollback.json.gz');
    if (!rb) throw new Error('No undo snapshot was saved for this batch.');
    const alive = new Set((await queryIn(L.url, 'GlobalID', rb.deletes, {outFields: 'GlobalID'})).map(f => f.attributes.GlobalID));
    const res = await applyEdits(L.url, {deletes: rb.deletes.filter(g => alive.has(g)), updates: rb.restore});
    if (res.failed.length) throw new Error(`${res.failed.length} records could not be undone: ${[...new Set(res.failed)].slice(0, 3).join('; ')}`);
    await setStatus('Rolled Back');
    msg('reviewMsg', 'ok', `Undone: ${rb.deletes.length} records removed and ${rb.restore.length} restored.`);
  } catch (e) { msg('reviewMsg', 'err', esc(e.message)); renderReviewActions(); }
}

/* ---------- start-up ---------- */
function alertBox(t){ msg('globalMsg', 'err', esc(t)); window.scrollTo(0, 0); setTimeout(() => msg('globalMsg', '', ''), 6000); }
function tab(which){
  show('vUpload', which === 'upload'); show('vReview', which === 'review');
  $('tabUpload').setAttribute('aria-current', which === 'upload'); $('tabReview').setAttribute('aria-current', which === 'review');
  if (which === 'review') listBatches();
}
function wire(){
  $('btnSignIn').onclick = signIn;
  const drop = $('drop'), file = $('file');
  drop.onclick = () => file.click();
  drop.onkeydown = e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), file.click());
  file.onchange = () => onFiles(file.files);
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); onFiles(e.dataTransfer.files); };
  $('to2').onclick = toStep2; $('target').onchange = onTarget;
  $('splitCol').onchange = renderSplit; $('splitRows').onchange = splitSummary;
  $('splitOn').onchange = () => { $('splitTable').hidden = !$('splitOn').checked; };
  $('srcLayer').onchange = () => show('splitBox', false);
  $('mapRows').onchange = e => { if (e.target.dataset.col !== undefined) { W.map = readMap(); renderMap(); } };
  $('xCol').onchange = $('yCol').onchange = () => W.xy = {x: $('xCol').value, y: $('yCol').value};
  $('tplSel').onchange = () => { const t = W.tpls[$('tplSel').value]; if (t) applyTemplate(t); else { W.map = W.autoMap; W.vmaps = {}; } renderMap(); };
  $('saveTpl').onclick = saveTemplate;
  $('to3').onclick = toStep3; $('to4').onclick = toStep4; $('submit').onclick = submit;
  $('back1').onclick = () => step(1); $('back2').onclick = () => step(2); $('back3').onclick = () => step(3);
  $('dlIssues').onclick = () => issuesCSV(W.plan.issues);
  $('town').onchange = () => store.lset('ms4etl.town', $('town').value);
  $('tabUpload').onclick = () => tab('upload'); $('tabReview').onclick = () => tab('review');
  $('fStatus').onchange = listBatches; $('refreshB').onclick = listBatches;
  $('btnSetup').onclick = async () => { $('btnSetup').disabled = true; try { batchUrl ||= await createTable(CONFIG.batchServiceName, BATCH_TABLE, false); tplUrl ||= await createTable(CONFIG.templateServiceName, TEMPLATE_TABLE, true); show('vSetup', false); ready(); } catch (e) { alertBox('Setup failed: ' + e.message); $('btnSetup').disabled = false; } };
}
function ready(){
  show('tabs'); $('tabReview').textContent = isApprover ? 'Review batches' : 'My uploads';
  if (!isApprover) { $('fStatus').value = ''; $('bListNote').textContent = 'Your uploads and what the reviewer decided.'; }
  $('town').innerHTML = S.towns.map(t => `<option>${esc(t)}</option>`).join('');
  $('town').value = store.lget('ms4etl.town') || '';
  tab('upload'); step(1);
}
async function start(){
  wire();
  try {
    await finishSignIn();
    if (!auth) { show('vSignin'); show('signinSetup', !CONFIG.clientId); $('btnSignIn').disabled = !CONFIG.clientId; return; }
    await loadSchema();
    $('who').innerHTML = `${esc(me.fullName || me.username)} <button id="btnOut">Sign out</button>`;
    $('btnOut').onclick = signOut;
    [batchUrl, tplUrl] = await Promise.all([findTable(CONFIG.batchServiceName), findTable(CONFIG.templateServiceName)]);
    if (!batchUrl || !tplUrl) {
      if (isApprover) { $('setupName').textContent = [!batchUrl && CONFIG.batchServiceName, !tplUrl && CONFIG.templateServiceName].filter(Boolean).join(' and '); show('vSetup'); }
      else msg('globalMsg', 'err', 'Uploads aren’t set up yet. Ask your MS4 administrator to sign in to this page once to finish setup.');
      return;
    }
    ready();
  } catch (e) {
    msg('globalMsg', 'err', esc(e.message));
    if (!auth) show('vSignin');
  }
}
start();
