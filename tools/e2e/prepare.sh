#!/bin/sh
# Builds a test copy of the web prototype in $1 (default: ./.e2e-srv) and serves nothing; start a server yourself:
#   sh tools/e2e/prepare.sh /tmp/srv && (cd /tmp/srv && python3 -m http.server 8765) & node tools/e2e/flow.js en
# three.js is loaded from a local npm copy (npm pack three@0.147.0, unpacked to $OUT/package) instead of the CDN,
# and a hook script exposes game state to the tests as window.__g. Needs Playwright with Chromium.
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd); A=$ROOT/apps/web-prototype; OUT=${1:-$ROOT/.e2e-srv}
mkdir -p "$OUT"; cp -r "$A/js" "$A/locales" "$A/chars" "$A/assets" "$A/manifest.webmanifest" "$A/sw.js" "$OUT/"
if [ ! -d "$OUT/package" ]; then (cd "$OUT" && npm pack three@0.147.0 >/dev/null && tar xzf three-0.147.0.tgz); fi
sed -e 's#https://cdn.jsdelivr.net/npm/three@0.147.0/#/package/#g' \
    -e 's#<script src="js/game.js"></script>#<script src="js/game.js"></script>\n<script src="hook.js"></script>#' \
    "$A/index.html" > "$OUT/index.html"
cat > "$OUT/hook.js" <<'H'
window.__g={get S(){return S},set S(v){S=v},CHAR,npcObj,get player(){return player},ppos,vel,get mode(){return mode},
 get onGround(){return onGround},get yaw(){return yaw},setYaw:v=>{yaw=v},get near(){return near},
 tp:(x,z,f)=>{ppos.set(x,0,z);vel.set(0,0,0);if(f!=null)face=f},get face(){return face},sched,
 I18N,SET,QUESTS,curQ,curObj,get AREA(){return AREA},enterArea,targetPos,SPOTS,AREAS,get camCur(){return camCur},get T(){return T},camera,scene,save,get rd(){return rd},get FOREST(){return FOREST},
 tutCur:()=>typeof tutCur==='function'?tutCur():null,errs:[],miss:[]};
const _w=console.warn;console.warn=(...a)=>{__g.miss.push(a.join(' '));_w(...a)};
H
echo "test copy ready in $OUT"
