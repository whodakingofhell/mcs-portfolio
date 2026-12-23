// Step 2: photographs each planet. Needs the patched dev server from patch.py on :3102. Usage: node shoot.js [name pattern]
const { chromium } = require('playwright'); const S=__dirname;
// id, w,h, params, name
const L=[['saturn',2400,1500,'d=5.7&el=13&az=-38&roll=-6&sx=-.75&sy=.42&sz=.5','saturn'],
['mars',1600,1600,'d=4&az=30&el=-6&sx=.8&sy=.35&sz=.25','mars'],['earth',1600,1600,'d=4.1&az=-28&el=8&sx=-.7&sy=.5&sz=.3','earth'],['moon',1600,1600,'d=3.6&az=48&el=10&sx=.8&sy=.45&sz=.1','moon'],
['mercury',1600,1600,'az=-20&el=-8&sx=-.55&sy=.62&sz=.3','mercury'],['neptune',1600,1600,'d=4.1&az=32&el=12&sx=.6&sy=.6&sz=.3','neptune'],['jupiter',1600,1600,'az=-34&el=4&sx=-.7&sy=.5&sz=.35','jupiter'],
['neptune',1600,1600,'d=4.1&az=32&el=12&sx=.62&sy=.62&sz=-.95','neptune-dark'],['jupiter',1600,1600,'az=-34&el=4&sx=.62&sy=.62&sz=-.95','jupiter-dark'],['moon',1600,1600,'d=4.3&az=48&el=10&sx=.62&sy=.62&sz=-.95','moon-dark']];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const only=process.argv[2];
await Promise.all([0,1,2].map(async k=>{for(let i=k;i<L.length;i+=3){const [id,w,h,q,n]=L[i];if(only&&!n.match(only))continue;const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log(n,e.message));
await p.goto(`http://localhost:3102/still?hq&id=${id}&${q}`);await p.addStyleTag({content:'nextjs-portal{display:none!important}'});await p.waitForTimeout(9000);await p.screenshot({path:`${S}/pl-${n}.png`,timeout:90000});await p.close();}}));await b.close();})();
