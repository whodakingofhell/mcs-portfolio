#!/bin/sh
# Downloads the maps the planet shots need into blender/planets/data (not kept in git).
set -e; cd "$(dirname "$0")"; mkdir -p data; T=$(mktemp -d); H=$PWD
case "$1" in
 mars) python mars_get.py mars/mesa/v1/dem/mesa_mars_dem_18m_v1.tif data/mars-patch.npy 6144 4096 -78 -14 -60 -2 ;;
esac
cd "$T"; npm pack astraeus@0.15.1 --silent >/dev/null; tar xzf astraeus-*.tgz; cp package/src/assets/textures/mars-2k.jpg package/src/assets/textures/saturn-2k.jpg "$H/data/"
if [ "$1" = earth ]; then npm init -y >/dev/null; npm i --silent all-the-cities@3.1.0 pbf@3; node -e 'const c=require("all-the-cities");require("fs").writeFileSync(process.argv[1],JSON.stringify(c.map(x=>[...x.loc.coordinates,x.population])))' "$H/data/cities.json"; fi
