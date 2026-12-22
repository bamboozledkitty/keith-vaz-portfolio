// Cover animations: each of the seven covers acts out its idea, drawn on the covers' own 1200 x 630 grid.
// t runs 0 to 1 and both ends are the resting cover, so the canvas can sit over the picture without a jump.
// Drawings adapted from the Portfolio review of 22 Dec 2026.
// Seven covers, drawn on the site's own 1200 x 630 grid. t runs 0 to 1 and both ends are the resting cover.
const C={bg:'#1E1A17',ln:'#6B6058',mid:'#9C9188',tx:'#EDE6DF',ac:'#D9A27C'};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const io=t=>(t=cl(t))<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-cl(t),3),seg=(t,a,b)=>cl((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*seg(t,a,b));
const rr=(x,l,t,w,h,r,s,f)=>{x.beginPath();x.roundRect(l,t,w,h,r);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.stroke()}};
const tx=(x,s,l,t,z=26,c=C.tx,a='center')=>{x.font=`400 ${z}px "Instrument Sans",sans-serif`;x.textAlign=a;x.fillStyle=c;x.fillText(s,l,t)};
const ln=(x,p,c)=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.strokeStyle=c;x.stroke()};
const dot=(x,l,t,r,c)=>{x.beginPath();x.arc(l,t,Math.max(0,r),0,7);x.fillStyle=c;x.fill()};
const arrow=(x,l,t,c)=>ln(x,[[l-12,t-10],[l,t],[l-12,t+10]],c);
const COV={
impact:[2200,(x,t)=>{ // every instance flies into the token, then the grid settles back
 let got=0;for(let r=0;r<25;r++)for(let c=0;c<40;c++){const px=99+c*12,py=140+r*12,k=((c*7+r*13)%40)/40,a=.04+(1-c/40)*.22+k*.16,p=io(seg(t,a,a+.3)),back=out(seg(t,.78,.98));
  if(p>=1)got++;x.globalAlpha=t>0&&t<1?Math.max(.22*(p>0),1-Math.min(1,p*4),back):1;dot(x,px,py,3,C.mid);
  if(p>0&&p<1){x.globalAlpha=1;dot(x,mix(px,924,p),mix(py,284,p)-Math.sin(Math.PI*p)*70*(k-.3),mix(3,2.4,p),p>.45?C.ac:C.mid)}}
 x.globalAlpha=1;const live=t>0&&t<1,q=live?got/1000:1,done=seg(t,.62,.78);
 ln(x,[[642,284],[808,284]],C.ac);arrow(x,810,284,C.ac);
 dot(x,924,284,live?mix(6,40,Math.sqrt(q))*(1+.16*Math.sin(Math.PI*done)):40,C.ac);
 tx(x,'1000 instances',96,488,28,C.tx,'left');tx(x,'1 token',924,488,28)}],
tokens:[2000,(x,t)=>{ // one mixed library pulls apart into two
 const m=t<=0||t>=1?0:io(seg(t,0,.3))*(1-io(seg(t,.48,.86))),dx=288*m;
 const B=['#F5E9DE','#E5C4A8','#D9A27C','#B5734B','#8C4A26','#6A3519'],F=['#F5F1EC','#DDD6CE','#B5ACA3','#8A8079','#5E5650','#413A35'];
 [[96+dx,B,'Brand library',0],[672-dx,F,'Functional library',1]].forEach(([l,a,n,s])=>{x.globalAlpha=1-m;tx(x,n,l,160,28,C.tx,'left');x.globalAlpha=1;rr(x,l,195,432,300,16,C.ln);
  a.forEach((c,i)=>{const col=i%3,row=i/3|0,sz=96-44*m;rr(x,mix(l+48+col*120,384+48+(col*2+(row+s)%2)*57,m),mix(237+row*120,250+(row*2+s)*52,m),sz,mix(96,40,m),12,0,c)})});
 x.globalAlpha=m;tx(x,'One library',600,160,28);x.globalAlpha=1;
 const g=1-m;if(g>.02){x.setLineDash([2,12]);ln(x,[[600,345-150*g],[600,345+150*g]],C.ac);x.setLineDash([])}}],
permissions:[2200,(x,t)=>{ // a request walks the flow: yes first, then no
 const A=[[204,315],[476,315],[725,315],[725,197],[996,197]],N=[[204,315],[476,315],[725,315],[725,433],[996,433]];
 const lit=(p,a)=>bump(p,a-.14,a+.2),run=(P,p)=>{const L=P.slice(1).map((q,i)=>Math.hypot(q[0]-P[i][0],q[1]-P[i][1])),S=L.reduce((a,b)=>a+b);let d=p*S,i=0;while(i<L.length-1&&d>L[i])d-=L[i++];const f=cl(d/L[i]);return[mix(P[i][0],P[i+1][0],f),mix(P[i][1],P[i+1][1],f)]};
 const on=t>0&&t<1,y=on?seg(t,0,.46):-1,n=on?seg(t,.5,.96):-1,h=a=>on?Math.max(lit(y,a),n>0?lit(n,a):0):0;
 const box=(l,tp,w,hh,s,f,g)=>{rr(x,l,tp,w,hh,16,s,f);if(g>0){x.globalAlpha=g;rr(x,l,tp,w,hh,16,C.ac,'rgba(217,162,124,.18)');x.globalAlpha=1}};
 box(96,263,216,104,C.ln,0,h(0));box(368,263,216,104,C.ln,0,h(.33));
 ln(x,[[312,315],[366,315]],C.ln);arrow(x,366,315,C.ln);ln(x,[[584,315],[638,315]],C.ln);arrow(x,638,315,C.ln);
 x.beginPath();x.moveTo(725,230);x.lineTo(810,315);x.lineTo(725,400);x.lineTo(640,315);x.closePath();if(h(.63)>0){x.fillStyle=`rgba(217,162,124,${.3*h(.63)})`;x.fill()}x.strokeStyle=C.ac;x.stroke();
 ln(x,[[725,230],[725,197],[884,197]],C.ac);arrow(x,886,197,C.ac);ln(x,[[725,400],[725,433],[884,433]],C.ln);arrow(x,886,433,C.ln);
 box(888,153,216,88,C.ac,`rgba(217,162,124,${.16+(on?.34*bump(y,.86,1.3):0)})`,0);box(888,389,216,88,C.ln,0,on&&n>.86?bump(t,.88,1.0):0);
 tx(x,'Feature needs',204,309);tx(x,'access',204,341);tx(x,'Rationale',476,309);tx(x,'screen',476,341);tx(x,'Allow?',725,324,26,C.ac);tx(x,'Yes',741,183,22,C.mid,'left');tx(x,'No',741,465,22,C.mid,'left');tx(x,'System prompt',996,206,26,C.ac);tx(x,'Degrade',996,427);tx(x,'gracefully',996,459);
 for(const[p,P]of[[y,A],[n,N]])if(p>0&&p<1){const q=run(P,io(p));x.globalAlpha=Math.min(1,bump(p,0,1)*3);dot(x,...q,11,C.tx);x.globalAlpha=1}}],
accounts:[1900,(x,t)=>{ // two accounts drift apart, then join
 const m=t<=0||t>=1?0:io(seg(t,0,.32))*(1-io(seg(t,.4,.78))),d=95*m,a=480-d,b=720+d,j=1-cl(m*2.2);
 x.save();x.beginPath();x.arc(a,287,200,0,7);x.clip();dot(x,b,287,200,'rgba(217,162,124,.3)');x.restore();
 for(const c of[a,b]){x.beginPath();x.arc(c,287,200,0,7);x.strokeStyle=C.mid;x.stroke()}
 tx(x,'Gojek',a-100+60*m,297,28);tx(x,'Tokopedia',b+100-60*m,297,28);
 if(j>0)dot(x,600,287,10*j*(1+1.1*bump(t,.72,.95)),C.ac);x.globalAlpha=j;tx(x,'One linked account',600,535,28,C.ac);x.globalAlpha=1}],
a11y:[2200,(x,t)=>{ // each setting gets switched, and the text answers the slider
 rr(x,440,80,320,470,40,C.ln);const z=Math.sin(Math.PI*seg(t,.5,.96)),s=t>0&&t<1?z:0;tx(x,'App accessibility',472,144,24,C.tx,'left');
 [['Contrast',1],['Dark mode',0],['Animations',1],['Sounds',0]].forEach(([n,on],i)=>{const y=208+i*64,f=t<=0||t>=1?0:io(seg(t,.04+i*.07,.14+i*.07))*(1-io(seg(t,.66+i*.06,.76+i*.06))),v=on?1-f:f;
  ln(x,[[472,y-32],[728,y-32]],'#3A332E');tx(x,n,472,y+9,22,C.tx,'left');rr(x,672,y-16,56,32,16,0,C.ln);x.globalAlpha=v;rr(x,672,y-16,56,32,16,0,C.ac);x.globalAlpha=1;dot(x,688+24*v,y,12,C.tx)});
 ln(x,[[472,432],[728,432]],'#3A332E');tx(x,'Text size',472,473,22+9*s,C.tx,'left');ln(x,[[484,518],[716,518]],C.ln);for(let i=0;i<5;i++)dot(x,484+i*58,518,4,C.mid);const p=600+116*s;ln(x,[[484,518],[p,518]],C.ac);dot(x,p,518,13,C.ac)}],
patterns:[2000,(x,t)=>{ // a flow marches, a component opens, steps complete
 const on=t>0&&t<1;tx(x,'Behavioural',96,213,28,C.tx,'left');tx(x,'A flow or a concept',96,436,22,C.mid,'left');tx(x,'Simple',456,213,28,C.tx,'left');tx(x,'Complex',816,213,28,C.tx,'left');tx(x,'Several steps',816,436,22,C.mid,'left');
 x.setLineDash([2,12]);x.lineDashOffset=on?-io(t)*140:0;rr(x,96,248,288,140,16,on&&t<.4?C.ac:C.ln);x.setLineDash([]);x.lineDashOffset=0;
 const o=on?io(seg(t,.22,.4))*(1-io(seg(t,.68,.86))):0;x.globalAlpha=1-o;tx(x,'One component',456,436,22,C.mid,'left');x.globalAlpha=1;rr(x,456,248,288,140+90*o,16,C.ln);rr(x,488,294-24*o,224,48,24,o>.1?C.ac:C.mid);
 x.save();x.translate(690,316-24*o);x.rotate(Math.PI*o);ln(x,[[-8,-4],[0,4],[8,-4]],C.mid);x.restore();for(let i=0;i<3;i++){x.globalAlpha=cl(o*3-i*.6);rr(x,496,340+i*38,150-i*26,12,6,0,C.ln);x.globalAlpha=1}
 [816,924,1032].forEach((l,i)=>{const g=on?bump(t,.5+i*.12,.72+i*.12):0;rr(x,l,248,72,140,12,i===2?C.ac:C.ln,i===2?'rgba(217,162,124,.16)':0);if(g>0){x.globalAlpha=g;rr(x,l,248,72,140,12,C.ac,'rgba(217,162,124,.4)');x.globalAlpha=1}if(i<2){ln(x,[[l+80,318],[l+100,318]],C.ln);arrow(x,l+100,318,C.ln)}})}],
plugin:[1700,(x,t)=>{ // the picker tries each grade and stops on the match
 const on=t>0&&t<1,S=['#F7ECE2','#EBD2BD','#D9A27C','#BE7C53','#A35F37','#8C4A26','#5E3018'],p=on?(t<.12?3-3*io(t/.12):t<.58?6*io(seg(t,.12,.58)):6-3*out(seg(t,.62,.9))):3;
 rr(x,96,279,176,72,36,C.ln);tx(x,'HEX',184,324);ln(x,[[288,315],[368,315]],C.ac);arrow(x,368,315,C.ac);
 S.forEach((c,i)=>{const g=on?Math.max(0,1-Math.abs(p-i)):0;rr(x,392+i*104-3*g,271-3*g,88+6*g,88+6*g,12,0,c)});rr(x,382+p*104,261,108,108,18,C.tx);
 x.globalAlpha=on?cl(seg(t,.84,.98)+1-seg(t,0,.06)):1;tx(x,'Suggested grade',748,233,22,C.ac);x.globalAlpha=1;tx(x,'Lighter',392,407,22,C.mid,'left');tx(x,'Darker',1104,407,22,C.mid,'right')}]};

export { C, COV };
