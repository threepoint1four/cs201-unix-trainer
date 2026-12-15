// Hand-built pixel skyline. Everything snaps to the canvas grid.
function drawCampus(canvas) {
  const c=canvas.getContext('2d');
  let seed=99;
  const rnd=n=>(seed=seed*16807%2147483647)%n;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const disk=(x,y,r,color)=>{
    for(let i=-r;i<=r;i++){
      const w=Math.round(Math.sqrt(r*r-i*i));
      box(x-w,y+i,2*w+1,1,color);
    }
  };
  const ink='#193352',slate='#315278',sky='#85b6cc',light='#fff5cf',gold='#ffbd60',brick='#e99662',cream='#ffdb99';
  disk(181,49,31,'#ffe8a3');
  disk(181,49,28,'#ffcc70');
  function cloud(x,y,n){
    for(let i=0;i<n;i++) {
      const d=2+rnd(5);
      box(x+5*i,y-d,6+rnd(8),d,'#fcffff');
    }
    box(x-5,y,5*n+18,2,'#fcffff');
    box(x+3,y+2,5*n+2,1,'#b2d9e5');
  }
  cloud(25,35,6);cloud(105,14,4);cloud(156,41,3);cloud(270,26,6);cloud(310,52,5);
  for(const [x,y] of [[64,22],[71,18],[132,31],[124,28],[281,41],[289,38],[295,44]]){
    box(x,y,2,1,slate);box(x+2,y+1,1,1,slate);box(x+3,y,2,1,slate);
  }
  for(let x=15;x<375;x+=4) disk(x,99-rnd(10),6+rnd(8),'#94c3d2');
  function spire(x,y,h){
    box(x-1,y-h-4,1,h,slate);
    for(let i=0;i<h;i++)box(x-Math.floor(i/5),y-h+i,1+2*Math.floor(i/5),1,ink);
  }
  function gothic(x,y,w,h){
    box(x,y,w,h,ink); box(x+1,y+1,w-2,h-1,slate);
    box(x+1,y+2,1,h-3,gold);box(x+w-2,y+2,1,h-3,light);
    box(x,y,1,2,cream);box(x+w-1,y,1,2,brick);
  }
  function hall(x,y,w){
    box(x,y,w,110-y,ink);box(x+1,y+1,w-2,109-y,brick);
    box(x+1,y+1,w-2,2,cream);
    for(let i=0;i<10;i++) {
      box(x+i,y-i-1,w-i*2,1,ink);
      box(x+i+2,y-i-1,w-i*2-4,1,i%3?slate:'#476890');
    }
    for(let a=x+3;a<x+w-4;a+=7){
      gothic(a,y+4,4,8);
      box(a+1,y-7,2,4,ink);box(a,y-6,4,3,ink);box(a+1,y-5,2,2,cream);
      box(a-2,y+2,1,18,cream);
      gothic(a,y+15,4,7);
    }
  }
  hall(75,90,58); hall(240,84,68);hall(301,92,74);
  spire(88,80,21);box(85,78,7,15,slate);
  hall(144,83,112);
  function turret(x,y,w) {
    box(x,y,w,102-y,ink);box(x+1,y+1,w-2,100-y,brick);
    box(x+1,y+1,2,100-y,cream);box(x+w-3,y+1,2,100-y,'#975b59');
    box(x-1,y+2,w+2,1,ink);
    for(let a=x;a<x+w;a+=3)box(a,y-2,2,3,ink);
    gothic(x+2,y+6,w-4,9);
  }
  turret(118,65,10);turret(262,57,10);
  // Bell tower with pinnacles, belfry and paired lancets.
  box(202,29,35,73,ink);box(204,30,31,72,brick);box(226,30,9,72,'#a45f56');
  for(let i=0;i<115;i++)box(205+rnd(27),31+rnd(67),2,1,rnd(2)?'#cf7658':cream);
  for(let x of [202,211,222,232]){
    spire(x+2,27,14+(x===202||x===232?5:0));
    box(x,25,5,21,ink);box(x+1,26,2,18,cream);box(x+3,28,1,16,brick);
    box(x-1,30,7,1,ink);
  }
  for(let x of [207,217,227]) gothic(x,32,5,11);
  for(let x of [206,212,218,228]){gothic(x,51,5,17);gothic(x,75,5,10)}
  for(let y of [44,48,69,86]){box(201,y,37,2,ink);box(202,y,34,1,cream)}
  for(let x of [202,224,234]){box(x,46,3,54,ink);box(x,46,1,54,light)}
  for(let j=0;j<9;j++)box(209+Math.floor(j/2),92-j,11-2*Math.floor(j/2),1,ink);
  box(209,92,11,14,ink);
  function tree(x,y,r,palette){
    box(x-1,y,3,110-y,ink);
    disk(x,y,r,ink);
    for(let j=0;j<21;j++){
      const a=rnd(2*r)-r,b=rnd(2*r)-r;
      if(a*a+b*b>r*r)continue;
      disk(x+a,y+b,Math.ceil(r/2),ink);
      disk(x+a,y+b-1,Math.ceil(r/2)-1,palette[b>r/4?0:1]);
      box(x+a-2,y+b-Math.ceil(r/2)+1,4,1,palette[2]);
    }
    for(let j=0;j<r;j++)box(x+rnd(r)-r/2|0,y-rnd(r),2,2,palette[rnd(3)]);
  }
  const fall=['#bb5043','#f78241','#ffcb55'],green=['#21566a','#348782','#77bf91'],yellow=['#df7633','#ffb82e','#ffeb8b'];
  for(let a of [[60,99,8,green],[78,90,10,yellow],[102,91,14,fall],[138,87,16,green],[157,95,10,yellow],[178,98,8,green],[245,96,8,fall],[282,90,12,yellow],[310,86,17,fall],[338,82,20,green],[373,98,16,yellow]])tree(...a);
  for(let x=7;x<375;x+=6)disk(x,107,4+rnd(7),ink);
  box(0,105,375,3,ink);
}
