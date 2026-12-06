import{a as Fe}from"./chunk-IRUOA6VG.js";import{a as Ge}from"./chunk-VREVBLFG.js";import{g as ce,j as De,k as ie,o as Ve,r as le,s as Xe}from"./chunk-7OX2HGYU.js";import{a as ve,b as tt,c as ot,f as N}from"./chunk-VAM76ZUS.js";import{c as M}from"./chunk-5TBO732O.js";var Qe=M(ve(),1),Ze=M(ot(),1),Je=M(tt(),1);var Q=M(ve(),1);var j=M(ve(),1);var Ie=M(N(),1),it=512,Re=2048,Oe=2560*1600*2,rt=`#version 300 es
layout(location = 0) in vec2 a_position;
uniform vec2 u_resolution;
uniform float u_imageAspect;
uniform float u_scale;
uniform float u_rotation;
out vec2 v_imageUV;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  vec2 uv = a_position * 0.5;
  float r = u_rotation * 3.14159265358979323846 / 180.0;
  mat2 turn = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 imageBox;
  imageBox.x = min(u_resolution.x / u_imageAspect, u_resolution.y) * u_imageAspect;
  imageBox.y = imageBox.x / u_imageAspect;
  v_imageUV = uv * (u_resolution / imageBox) / u_scale;
  v_imageUV.x *= u_imageAspect;
  v_imageUV = turn * v_imageUV;
  v_imageUV.x /= u_imageAspect;
  v_imageUV += 0.5;
  v_imageUV.y = 1.0 - v_imageUV.y;
}`,nt=`#version 300 es
precision highp float;

uniform sampler2D u_image;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec4 u_colorBack;
uniform vec4 u_colorTint;
uniform float u_softness;
uniform float u_repetition;
uniform float u_shiftRed;
uniform float u_shiftBlue;
uniform float u_distortion;
uniform float u_contour;
uniform float u_angle;
uniform vec2 u_tilt;
uniform float u_reveal;
uniform float u_light;

in vec2 v_imageUV;

out vec4 fragColor;

#define PI 3.14159265358979323846

vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float getColorChanges(float c1, float c2, float stripe, vec3 w, float blur, float bump, float tint) {
  float ch = mix(c2, c1, smoothstep(0.0, 2.0 * blur, stripe));
  float border = w[0];
  ch = mix(ch, c2, smoothstep(border, border + 2.0 * blur, stripe));
  bump = smoothstep(0.2, 0.8, bump);
  border = w[0] + 0.4 * (1.0 - bump) * w[1];
  ch = mix(ch, c1, smoothstep(border, border + 2.0 * blur, stripe));
  border = w[0] + 0.5 * (1.0 - bump) * w[1];
  ch = mix(ch, c2, smoothstep(border, border + 2.0 * blur, stripe));
  border = w[0] + w[1];
  ch = mix(ch, c1, smoothstep(border, border + 2.0 * blur, stripe));
  float gradientT = (stripe - w[0] - w[1]) / w[2];
  float gradient = mix(c1, c2, smoothstep(0.0, 1.0, gradientT));
  ch = mix(ch, gradient, smoothstep(border, border + 0.5 * blur, stripe));
  ch = mix(ch, 1.0 - min(1.0, (1.0 - ch) / max(tint, 0.0001)), u_colorTint.a);
  return ch;
}

float getImgFrame(vec2 uv, float th) {
  float frame = 1.0;
  frame *= smoothstep(0.0, th, uv.y);
  frame *= 1.0 - smoothstep(1.0 - th, 1.0, uv.y);
  frame *= smoothstep(0.0, th, uv.x);
  frame *= 1.0 - smoothstep(1.0 - th, 1.0, uv.x);
  return frame;
}

float blurEdge3x3(sampler2D tex, vec2 uv, vec2 dudx, vec2 dudy, float radius, float centerSample) {
  vec2 texel = 1.0 / vec2(textureSize(tex, 0));
  vec2 r = radius * texel;
  float sum = 4.0 * centerSample;
  sum += 2.0 * textureGrad(tex, uv + vec2(0.0, -r.y), dudx, dudy).r;
  sum += 2.0 * textureGrad(tex, uv + vec2(0.0, r.y), dudx, dudy).r;
  sum += 2.0 * textureGrad(tex, uv + vec2(-r.x, 0.0), dudx, dudy).r;
  sum += 2.0 * textureGrad(tex, uv + vec2(r.x, 0.0), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(-r.x, -r.y), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(r.x, -r.y), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(-r.x, r.y), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(r.x, r.y), dudx, dudy).r;
  return sum / 16.0;
}

void main() {
  const float firstFrameOffset = 2.8;
  float t = 0.3 * (u_time + firstFrameOffset);

  vec2 uv = v_imageUV;
  vec2 dudx = dFdx(v_imageUV);
  vec2 dudy = dFdy(v_imageUV);
  vec4 img = textureGrad(u_image, uv, dudx, dudy);

  float cycleWidth = u_repetition;

  vec2 rotatedUV = uv - vec2(0.5);
  float angle = (-u_angle + 70.0) * PI / 180.0;
  float cosA = cos(angle);
  float sinA = sin(angle);
  rotatedUV = vec2(rotatedUV.x * cosA - rotatedUV.y * sinA, rotatedUV.x * sinA + rotatedUV.y * cosA) + vec2(0.5);

  float edge = blurEdge3x3(u_image, uv, dudx, dudy, 6.0, img.r);
  edge = pow(edge, 1.6);
  edge *= smoothstep(0.0, 0.4, u_contour);

  float opacity = img.g * getImgFrame(v_imageUV, 0.0);
  float depth = img.r;

  float diagBLtoTR = rotatedUV.x - rotatedUV.y;
  float diagTLtoBR = rotatedUV.x + rotatedUV.y;

  vec3 color1 = mix(vec3(0.98, 0.98, 1.0), vec3(0.9, 0.9, 0.93), u_light);
  vec3 color2 = vec3(0.1, 0.1, 0.1 + 0.1 * smoothstep(0.7, 1.3, diagTLtoBR));

  vec2 gradUV = uv - 0.5 - u_tilt * vec2(0.18, -0.12);
  float dist = length(gradUV + vec2(0.0, 0.2 * diagBLtoTR));
  gradUV = rotate(gradUV, (0.25 - 0.2 * diagBLtoTR) * PI);
  float direction = gradUV.x;

  float bump = pow(1.8 * dist, 1.2);
  bump = 1.0 - bump;
  bump *= pow(uv.y, 0.3);

  float thinStrip1 = 0.12 / cycleWidth * (1.0 - 0.4 * bump);
  float thinStrip2 = 0.07 / cycleWidth * (1.0 + 0.4 * bump);
  float wideStrip = 1.0 - thinStrip1 - thinStrip2;

  float noise = snoise(uv - t);
  edge += (1.0 - edge) * u_distortion * noise;

  direction += diagBLtoTR;
  direction -= 2.0 * noise * diagBLtoTR * (smoothstep(0.0, 1.0, edge) * (1.0 - smoothstep(0.0, 1.0, edge)));
  direction *= mix(1.0, 1.0 - edge, smoothstep(0.5, 1.0, u_contour));
  direction -= 1.7 * edge * smoothstep(0.5, 1.0, u_contour);
  direction += 0.2 * pow(u_contour, 4.0) * (1.0 - smoothstep(0.0, 1.0, edge));

  bump *= clamp(pow(uv.y, 0.1), 0.3, 1.0);
  direction *= 0.1 + (1.1 - edge) * bump;
  direction *= 0.4 + 0.6 * (1.0 - smoothstep(0.5, 1.0, edge));
  direction += 0.18 * (smoothstep(0.1, 0.2, uv.y) * (1.0 - smoothstep(0.2, 0.4, uv.y)));
  direction += 0.03 * (smoothstep(0.1, 0.2, 1.0 - uv.y) * (1.0 - smoothstep(0.2, 0.4, 1.0 - uv.y)));
  direction *= 0.5 + 0.5 * pow(uv.y, 2.0);
  direction *= cycleWidth;
  direction -= t + dot(u_tilt, vec2(0.35, 0.2));

  float colorDispersion = clamp(1.0 - bump, 0.0, 1.0);
  float dispersionRed = colorDispersion;
  dispersionRed += 0.03 * bump * noise;
  dispersionRed += 5.0 * (smoothstep(-0.1, 0.2, uv.y) * (1.0 - smoothstep(0.1, 0.5, uv.y))) * (smoothstep(0.4, 0.6, bump) * (1.0 - smoothstep(0.4, 1.0, bump)));
  dispersionRed -= diagBLtoTR;

  float dispersionBlue = colorDispersion * 1.3;
  dispersionBlue += (smoothstep(0.0, 0.4, uv.y) * (1.0 - smoothstep(0.1, 0.8, uv.y))) * (smoothstep(0.4, 0.6, bump) * (1.0 - smoothstep(0.4, 0.8, bump)));
  dispersionBlue -= 0.2 * edge;

  dispersionRed *= u_shiftRed / 20.0;
  dispersionBlue *= u_shiftBlue / 20.0;

  float softness = 0.05 * u_softness;
  float blur = softness + 0.5 * smoothstep(1.0, 10.0, u_repetition) * smoothstep(0.0, 1.0, edge);
  float smallCanvas = 1.0 - smoothstep(100.0, 500.0, min(u_resolution.x, u_resolution.y));
  blur += smallCanvas * smoothstep(0.0, 1.0, edge);
  float rExtraBlur = softness * (0.05 + 0.1 * (u_shiftRed / 20.0) * bump);
  float gExtraBlur = softness * 0.05 / max(0.001, abs(1.0 - diagBLtoTR));

  vec3 w = vec3(thinStrip1 * cycleWidth, thinStrip2 * cycleWidth, wideStrip);
  w[1] -= 0.02 * smoothstep(0.0, 1.0, edge + bump);
  float stripeR = fract(direction + dispersionRed);
  float r = getColorChanges(color1.r, color2.r, stripeR, w, blur + fwidth(stripeR) + rExtraBlur, bump, u_colorTint.r);
  float stripeG = fract(direction);
  float g = getColorChanges(color1.g, color2.g, stripeG, w, blur + fwidth(stripeG) + gExtraBlur, bump, u_colorTint.g);
  float stripeB = fract(direction - dispersionBlue);
  float b = getColorChanges(color1.b, color2.b, stripeB, w, blur + fwidth(stripeB), bump, u_colorTint.b);

  vec3 sheen = mix(vec3(1.0), u_colorTint.rgb, 0.45 * u_colorTint.a);
  r *= sheen.r;
  g *= sheen.g;
  b *= sheen.b;

  float rim = smoothstep(0.78, 1.0, depth) * u_light;
  r *= 1.0 - rim * 0.62;
  g *= 1.0 - rim * 0.62;
  b *= 1.0 - rim * 0.58;

  float pour = u_reveal * 1.25 - 0.1;
  opacity *= smoothstep(1.0 - pour, 1.15 - pour, depth) * smoothstep(0.0, 0.25, u_reveal);

  vec3 color = vec3(r, g, b) * opacity;
  vec3 back = u_colorBack.rgb * u_colorBack.a;
  color += back * (1.0 - opacity);
  opacity += u_colorBack.a * (1.0 - opacity);
  color += 1.0 / 256.0 * (fract(sin(dot(0.014 * gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453123) - 0.5);
  fragColor = vec4(color, opacity);
}`,z=(t,i,c)=>Math.min(c,Math.max(i,t)),Ye=(()=>{let t=null;return(i,c)=>{if(typeof document>"u"||(t??(t=document.createElement("canvas").getContext("2d",{willReadFrequently:!0})),!t))return c;t.clearRect(0,0,1,1),t.fillStyle="rgba(0, 0, 0, 0)",t.fillStyle=String(i),t.fillRect(0,0,1,1);let[r,n,p,m]=t.getImageData(0,0,1,1).data;return[r/255,n/255,p/255,m/255]}})(),at=t=>new Promise((i,c)=>{let r=new Image;r.crossOrigin="anonymous",r.onload=()=>i(r),r.onerror=()=>c(new Error("MetallicPaint: failed to load the image")),r.src=t}),st=async t=>{if(/\.svg($|[?#])/i.test(t)||t.startsWith("data:image/svg+xml"))return!0;if(!t.startsWith("blob:"))return!1;try{return(await(await fetch(t)).blob()).type==="image/svg+xml"}catch{return!1}},ct=async t=>{let[i,c]=await Promise.all([at(t),st(t)]),r=i.naturalWidth||i.width||Re,n=i.naturalHeight||i.height||Re,p=Math.max(r,n),m=c?Re/p:z(1024/p,1,Re/p);r=Math.max(1,Math.round(r*m)),n=Math.max(1,Math.round(n*m));let f=document.createElement("canvas");f.width=r,f.height=n;let b=f.getContext("2d",{willReadFrequently:!0});b.drawImage(i,0,0,r,n);let a=b.getImageData(0,0,r,n),h=!0;for(let s=3;s<a.data.length;s+=4)if(a.data[s]<250){h=!1;break}if(h){for(let s=0;s<a.data.length;s+=4){let y=Math.min(a.data[s],a.data[s+1],a.data[s+2]);a.data[s+3]=Math.round(z((250-y)/30,0,1)*255)}b.putImageData(a,0,0)}return f},lt=async(t,i,c)=>{let n=`${c} 320px ${i}`;try{await document.fonts?.load(n,t)}catch{return null}let p=document.createElement("canvas").getContext("2d");p.font=n;let m=p.measureText(t),f=m.actualBoundingBoxAscent||320*.8,b=m.actualBoundingBoxDescent||320*.2,a=m.actualBoundingBoxLeft||0,h=m.actualBoundingBoxRight||m.width,s=320*.12,y=document.createElement("canvas");y.width=Math.ceil(a+h+s*2),y.height=Math.ceil(f+b+s*2);let k=y.getContext("2d");return k.font=n,k.fillStyle="#000",k.textBaseline="alphabetic",k.fillText(t,s+a,s+f),y},dt=(t,i,c)=>{let r=[];for(let a=0;a<c;a++)for(let h=0;h<i;h++){let s=a*i+h;if(!t[s])continue;h===0||a===0||h===i-1||a===c-1||!t[s-1]||!t[s+1]||!t[s-i]||!t[s+i]||!t[s-i-1]||!t[s-i+1]||!t[s+i-1]||!t[s+i+1]||r.push(s)}let n=new Float32Array(i*c),p=[],m=[];r.forEach(a=>(a%i+Math.floor(a/i))%2===0?p.push(a):m.push(a));let f=a=>{for(let h=0;h<a.length;h++){let s=a[h],y=n[s+1]+n[s-1]+n[s-i]+n[s+i];n[s]=1.9*((.01+y)/4)-.9*n[s]}};for(let a=0;a<40;a++)f(p),f(m);let b=0;return r.forEach(a=>{n[a]>b&&(b=n[a])}),{field:n,peak:b||1}},ut=t=>{let i=t.width,c=t.height,r=it/Math.min(i,c),n=Math.max(2,Math.round(i*r)),p=Math.max(2,Math.round(c*r)),m=document.createElement("canvas");m.width=n,m.height=p;let f=m.getContext("2d",{willReadFrequently:!0});f.drawImage(t,0,0,n,p);let b=f.getImageData(0,0,n,p).data,a=new Uint8Array(n*p);for(let x=0;x<a.length;x++)a[x]=b[x*4+3]>0?1:0;let{field:h,peak:s}=dt(a,n,p),y=f.createImageData(n,p);for(let x=0;x<a.length;x++){let D=x*4,ee=a[x]?255*(1-h[x]/s):255;y.data[D]=ee,y.data[D+1]=ee,y.data[D+2]=ee,y.data[D+3]=a[x]?255:0}f.putImageData(y,0,0);let k=document.createElement("canvas");k.width=i,k.height=c;let _=k.getContext("2d",{willReadFrequently:!0});_.imageSmoothingEnabled=!0,_.imageSmoothingQuality="high",_.drawImage(m,0,0,n,p,0,0,i,c);let U=_.getImageData(0,0,i,c),de=t.getContext("2d",{willReadFrequently:!0}).getImageData(0,0,i,c).data;for(let x=0;x<U.data.length;x+=4){let D=de[x+3];D===0?(U.data[x]=255,U.data[x+1]=0):(U.data[x]=U.data[x+3]===0?0:U.data[x],U.data[x+1]=D),U.data[x+2]=255,U.data[x+3]=255}return U},He=(t,i,c)=>{let r=t.createShader(i);return r?(t.shaderSource(r,c),t.compileShader(r),t.getShaderParameter(r,t.COMPILE_STATUS)?r:(t.deleteShader(r),null)):null};function Be({imageSrc:t,text:i,fontFamily:c="system-ui, sans-serif",fontWeight:r=800,color:n="#ffffff",backgroundColor:p="transparent",density:m=2,softness:f=.1,dispersion:b=.3,distortion:a=.07,edgeBend:h=.6,angle:s=70,speed:y=1,scale:k=.6,rotation:_=0,mouseTilt:U=.5,lightMode:de=!1,intro:x=!0,paused:D=!1,onStatus:ee,dpr:ke,className:ye="",style:we}){let ue=(0,j.useRef)(null),pe=(0,j.useRef)(null),F=(0,j.useRef)(null),C=(0,j.useRef)(null);return C.current={tint:Ye(n,[1,1,1,1]),back:Ye(p,[0,0,0,0]),density:z(m,.5,12),softness:z(f,0,1),dispersion:z(b,-1,1),distortion:z(a,0,1),edgeBend:z(h,0,1),angle:s,speed:y,scale:Math.max(.05,k),rotation:_,mouseTilt:z(U,0,1.5),lightMode:de,intro:x,paused:D,onStatus:ee,dpr:ke},(0,j.useEffect)(()=>{let I=ue.current,S=pe.current;if(!I||!S)return;let e=S.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!e){C.current.onStatus?.("error");return}let $=He(e,e.VERTEX_SHADER,rt),E=He(e,e.FRAGMENT_SHADER,nt),B=e.createProgram();if(!$||!E||!B){$&&e.deleteShader($),E&&e.deleteShader(E),B&&e.deleteProgram(B),C.current.onStatus?.("error");return}if(e.attachShader(B,$),e.attachShader(B,E),e.linkProgram(B),e.deleteShader($),e.deleteShader(E),!e.getProgramParameter(B,e.LINK_STATUS)){e.deleteProgram(B),C.current.onStatus?.("error");return}e.useProgram(B);let w={},L=e.getProgramParameter(B,e.ACTIVE_UNIFORMS);for(let d=0;d<L;d++){let v=e.getActiveUniform(B,d);v&&(w[v.name]=e.getUniformLocation(B,v.name))}let l=e.createVertexArray(),te=e.createBuffer();e.bindVertexArray(l),e.bindBuffer(e.ARRAY_BUFFER,te),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let oe=e.createTexture();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,oe),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([255,0,255,255])),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.uniform1i(w.u_image,0);let ae=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,o={raf:0,last:0,time:0,visible:!0,pending:!1,hasImage:!1,imageAspect:1,width:0,height:0,revealStart:-1,reveal:C.current.intro&&!ae?0:1,tiltX:0,tiltY:0,velocityX:0,velocityY:0,targetX:0,targetY:0,alive:!0},se=()=>{let d=C.current,v=I.getBoundingClientRect(),q=d.dpr??Math.min(window.devicePixelRatio||1,2),P=z(q,1,2),K=v.width*v.height*P*P;K>Oe&&(P*=Math.sqrt(Oe/K));let H=Math.max(1,Math.round(v.width*P)),u=Math.max(1,Math.round(v.height*P));H===o.width&&u===o.height||(o.width=H,o.height=u,S.width=H,S.height=u,e.viewport(0,0,H,u))},Y=()=>{let d=C.current;if(o.pending||!o.hasImage){e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT);return}e.useProgram(B),e.uniform2f(w.u_resolution,o.width,o.height),e.uniform1f(w.u_time,o.time),e.uniform1f(w.u_imageAspect,o.imageAspect),e.uniform1f(w.u_scale,d.scale),e.uniform1f(w.u_rotation,d.rotation),e.uniform4f(w.u_colorBack,d.back[0],d.back[1],d.back[2],d.back[3]),e.uniform4f(w.u_colorTint,d.tint[0],d.tint[1],d.tint[2],d.tint[3]),e.uniform1f(w.u_softness,d.softness),e.uniform1f(w.u_repetition,d.density),e.uniform1f(w.u_shiftRed,d.dispersion),e.uniform1f(w.u_shiftBlue,d.dispersion),e.uniform1f(w.u_distortion,d.distortion),e.uniform1f(w.u_contour,d.edgeBend),e.uniform1f(w.u_angle,d.angle),e.uniform2f(w.u_tilt,o.tiltX,o.tiltY),e.uniform1f(w.u_reveal,o.reveal),e.uniform1f(w.u_light,d.lightMode?1:0),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.bindVertexArray(l),e.drawArrays(e.TRIANGLE_STRIP,0,4)},ge=d=>{if(o.raf=0,!o.alive)return;let v=C.current,q=o.last?Math.min(.05,(d-o.last)/1e3):1/60;o.last=d;let P=!v.paused&&!ae&&v.speed!==0;P&&(o.time+=q*v.speed);let K=P;if(o.reveal<1&&!o.pending){o.revealStart<0&&(o.revealStart=d);let R=z((d-o.revealStart)/1600,0,1);o.reveal=1-(1-R)**3,P&&(o.time+=q*2.4*(1-R)**2),K=!0}let H=60,u=14,T=Math.max(1,Math.ceil(q/(1/240))),A=q/T;for(let R=0;R<T;R++)o.velocityX+=(H*(o.targetX*v.mouseTilt-o.tiltX)-u*o.velocityX)*A,o.velocityY+=(H*(o.targetY*v.mouseTilt-o.tiltY)-u*o.velocityY)*A,o.tiltX+=o.velocityX*A,o.tiltY+=o.velocityY*A;(Math.abs(o.targetX*v.mouseTilt-o.tiltX)>5e-4||Math.abs(o.targetY*v.mouseTilt-o.tiltY)>5e-4||Math.abs(o.velocityX)+Math.abs(o.velocityY)>5e-4)&&(K=!0),Y(),K&&o.visible?o.raf=requestAnimationFrame(ge):o.last=0},V=()=>{!o.raf&&o.alive&&o.visible&&(o.raf=requestAnimationFrame(ge))},W=d=>{let v=I.getBoundingClientRect();o.targetX=z((d.clientX-v.left)/v.width*2-1,-1.2,1.2),o.targetY=z((d.clientY-v.top)/v.height*2-1,-1.2,1.2),V()},Z=()=>{o.targetX=0,o.targetY=0,V()},me=new ResizeObserver(()=>{se(),Y()});me.observe(I);let fe=new IntersectionObserver(d=>{o.visible=d.some(v=>v.isIntersecting),o.visible&&V()});fe.observe(I);let he=d=>{d.preventDefault(),o.alive=!1,cancelAnimationFrame(o.raf),C.current.onStatus?.("error")};return S.addEventListener("webglcontextlost",he),I.addEventListener("pointermove",W),I.addEventListener("pointerleave",Z),F.current={setPending:d=>{o.pending=d,Y()},setImage:d=>{o.pending=!1,e.bindTexture(e.TEXTURE_2D,oe),d?(e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,d),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),o.imageAspect=d.width/d.height,o.hasImage=!0):(e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([255,0,255,255])),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),o.imageAspect=1,o.hasImage=!1),Y(),V(),C.current.onStatus?.(d?"ready":"error")},wake:V,redraw:()=>{se(),Y(),V()}},se(),Y(),V(),()=>{o.alive=!1,cancelAnimationFrame(o.raf),me.disconnect(),fe.disconnect(),S.removeEventListener("webglcontextlost",he),I.removeEventListener("pointermove",W),I.removeEventListener("pointerleave",Z),F.current=null,e.deleteTexture(oe),e.deleteBuffer(te),e.deleteVertexArray(l),e.deleteProgram(B)}},[]),(0,j.useEffect)(()=>{let I=!0,S=i?lt(i,c,r):t?ct(t):null;if(!S){F.current?.setImage(null);return}return F.current?.setPending(!0),S.then(e=>{if(!I||!e)return;let $=ut(e);I&&F.current?.setImage($)}).catch(()=>{I&&F.current?.setImage(null)}),()=>{I=!1}},[t,i,c,r]),(0,j.useEffect)(()=>{F.current?.redraw()}),(0,Ie.jsx)("div",{ref:ue,className:`metallic-paint ${ye}`.trim(),style:we,children:(0,Ie.jsx)("canvas",{ref:pe,className:"metallic-paint-canvas"})})}var X=M(ve(),1);var ne=M(N(),1),pt=t=>t*t*t*(t*(t*6-15)+10),re=(t,i,c)=>{let r=Math.abs(t-i);return r>=c?0:pt(1-r/c)},$e={streak:(t,i)=>re(t,.5,.06+.16*i)+.32*re(t,.5,.5),twin:(t,i)=>re(t,.36,.08+.18*i)+.85*re(t,.7,.03+.06*i)+.26*re(t,.5,.5),sheen:(t,i)=>.55*re(t,.5,.25+.25*i)+.3*re(t,.5,.5)},We=(t,i,c,r)=>{let n=$e[c]??$e.streak;return`linear-gradient(90deg, ${Array.from({length:33},(m,f)=>{let b=f/32,a=Math.round(Math.min(1,n(b,r)*i)*1e3)/10;return`color-mix(in srgb, ${t} ${a}%, transparent) ${(b*100).toFixed(1)}%`}).join(", ")})`},gt=t=>(1-Math.cos(Math.PI*t))/2,mt=({width:t="auto",height:i="auto",background:c="transparent",borderRadius:r="10px",borderColor:n="transparent",children:p,glareColor:m="#ffffff",glareOpacity:f=.5,glareAngle:b=-45,glareSize:a=30,softness:h=.6,variant:s="streak",blendMode:y="screen",rimGlint:k=!0,mode:_="hover",transitionDuration:U=650,interval:de=3,playOnce:x=!1,intro:D=!1,className:ee="",style:ke={}})=>{let ye=(0,X.useRef)(null),we=(0,X.useRef)(null),ue=(0,X.useRef)(null),pe=(0,X.useRef)(null),F=(0,X.useRef)(null),C=(0,X.useRef)(!1),I={glareAngle:b,glareSize:a,transitionDuration:U,interval:de,playOnce:x,intro:D},S=(0,X.useRef)(I);S.current=I,(0,X.useEffect)(()=>{let E=ye.current,B=we.current;if(!E||!B)return;let w=window.matchMedia("(prefers-reduced-motion: reduce)").matches,L={band:0,reach:0,ux:0,uy:-1,angle:0},l={pos:0,velocity:0,target:0,presence:0,presenceTarget:0,sweep:null,visible:!0},te=0,oe=0,ae=0,o=()=>[ue.current,pe.current].filter(Boolean),se=()=>{let u=`translate(-50%, -50%) rotate(${L.angle-90}deg) translateX(${l.pos.toFixed(2)}px)`;for(let T of o())T.style.transform=u;B.style.opacity=l.presence.toFixed(3)},Y=()=>{let{glareAngle:u,glareSize:T}=S.current,A=E.clientWidth,R=E.clientHeight,J=u*Math.PI/180,_e=Math.sin(J),xe=-Math.cos(J),Ne=Math.hypot(A,R),Ee=Math.max(8,Ne*T/100),Ae=(Math.abs(A*_e)+Math.abs(R*xe))/2+Ee/2+2,et=!l.sweep&&_!=="follow";Object.assign(L,{band:Ee,reach:Ae,ux:_e,uy:xe,angle:u});for(let ze of o())ze.style.width=`${Ee}px`,ze.style.height=`${Ne+Ee}px`;et&&(l.pos=l.pos>0?Ae:-Ae),se()},ge=u=>{let T=Math.min(.05,(u-oe)/1e3||0);oe=u;let A=!1;if(l.sweep){let R=l.sweep,J=Math.min(1,(u-R.start)/R.duration);l.pos=R.from+(R.to-R.from)*gt(J),J<1?A=!0:l.sweep=null}else if(_==="follow"){let R=Math.max(1,Math.ceil(T/.008333333333333333)),J=T/R;for(let xe=0;xe<R;xe++)l.velocity+=(170*(l.target-l.pos)-24*l.velocity)*J,l.pos+=l.velocity*J;let _e=l.presenceTarget>l.presence?.18:.4;l.presence+=(l.presenceTarget-l.presence)*(1-Math.exp(-T/_e)),A=Math.abs(l.target-l.pos)>.05||Math.abs(l.velocity)>.05||Math.abs(l.presenceTarget-l.presence)>.002,A||(l.presence=l.presenceTarget)}se(),te=A?requestAnimationFrame(ge):0},V=()=>{te||(oe=performance.now(),te=requestAnimationFrame(ge))},W=u=>{if(w||!L.reach)return;let T=u*L.reach,A=l.sweep||Math.abs(l.pos)<L.reach?l.pos:-T;if(A===T)return;let R=Math.abs(T-A)/(2*L.reach);l.sweep={from:A,to:T,start:performance.now(),duration:Math.max(120,S.current.transitionDuration*R)},V()},Z=u=>{let T=E.getBoundingClientRect(),A=u.clientX-(T.left+T.width/2),R=u.clientY-(T.top+T.height/2);return A*L.ux+R*L.uy},me=u=>{l.target=Math.max(-L.reach,Math.min(L.reach,Z(u))),V()},fe=u=>{_==="hover"&&W(Z(u)>0?-1:1),_==="follow"&&(l.presence<.02&&(l.pos=Math.max(-L.reach,Math.min(L.reach,Z(u))),l.velocity=0),l.presenceTarget=w?0:1,me(u))},he=u=>{_==="follow"&&me(u)},d=u=>{_==="hover"&&!S.current.playOnce&&W(Z(u)>0?1:-1),_==="follow"&&(l.presenceTarget=0,V())},v=u=>{_==="click"&&W(Z(u)>0?-1:1)},q=u=>{_!=="follow"&&u.target.matches?.(":focus-visible")&&W(1)},P=()=>{window.clearTimeout(ae),!(_!=="loop"||w)&&(ae=window.setTimeout(()=>{l.visible&&!document.hidden&&W(1),P()},Math.max(.5,S.current.interval)*1e3))};E.addEventListener("pointerenter",fe),E.addEventListener("pointermove",he),E.addEventListener("pointerleave",d),E.addEventListener("pointerdown",v),E.addEventListener("focusin",q);let K=new ResizeObserver(Y);K.observe(E);let H=new IntersectionObserver(([u])=>{l.visible=u.isIntersecting,u.isIntersecting&&S.current.intro&&!C.current&&(C.current=!0,W(1))},{threshold:.4});return H.observe(E),l.presence=_==="follow"?0:1,l.presenceTarget=l.presence,l.pos=-1e4,Y(),P(),F.current={measure:Y},()=>{cancelAnimationFrame(te),window.clearTimeout(ae),K.disconnect(),H.disconnect(),E.removeEventListener("pointerenter",fe),E.removeEventListener("pointermove",he),E.removeEventListener("pointerleave",d),E.removeEventListener("pointerdown",v),E.removeEventListener("focusin",q),F.current=null}},[_]),(0,X.useEffect)(()=>{F.current?.measure()},[b,a,k]);let e=We(m,f,s,h),$=We(m,Math.min(1,f*1.8),s,h);return(0,ne.jsxs)("div",{ref:ye,className:`glare-hover ${ee}`.trim(),style:{"--gh-width":t,"--gh-height":i,"--gh-bg":c,"--gh-br":r,"--gh-border":n,"--gh-glare":e,"--gh-rim":$,"--gh-blend":y,...ke},children:[p,(0,ne.jsxs)("span",{ref:we,className:"glare-hover__glare","aria-hidden":"true",children:[(0,ne.jsx)("span",{ref:ue,className:"glare-hover__band"}),k&&(0,ne.jsx)("span",{className:"glare-hover__rim",children:(0,ne.jsx)("span",{ref:pe,className:"glare-hover__band glare-hover__band--rim"})})]})]})},qe=mt;var Se=[{id:"metallic",label:"\u6DB2\u6001\u91D1\u5C5E",hint:"\u94F6\u7D2B\u53CD\u5149 \xB7 \u4FDD\u7559\u54C1\u724C\u5E95\u8272"},{id:"glare",label:"\u63A0\u5149",hint:"\u4FDD\u7559\u539F\u8272 \xB7 \u6BCF3.6\u79D2\u81EA\u52A8\u626B\u5149"}],Ue="xs-closing-logo-effect-v1";function be(t,i){let c=r=>Se.some(n=>n.id===r);return c(t)?t:c(i)?i:"metallic"}var G=M(N(),1),Te="./assets/ecogiant-mark.svg";function Le({reduced:t=!1,effect:i="metallic"}){let c=(0,Q.useRef)(null),r=De(c,{amount:.15}),n=ce(),[p,m]=(0,Q.useState)(()=>typeof document>"u"?!0:!document.hidden),[f,b]=(0,Q.useState)("loading"),a=t||n,h=!a&&r&&p,s=be(i),y=typeof document>"u"?Te:new URL(Te,document.baseURI).href;(0,Q.useEffect)(()=>{let _=()=>m(!document.hidden);return document.addEventListener("visibilitychange",_),()=>document.removeEventListener("visibilitychange",_)},[]),(0,Q.useLayoutEffect)(()=>{b("loading")},[s,a]);let k=(0,G.jsx)("img",{className:"closing-brand-base",src:Te,alt:"",width:"340",height:"340"});return(0,G.jsx)("div",{ref:c,className:"closing-brand-mark","aria-hidden":"true","data-effect":s,"data-renderer":s==="metallic"?f:"css","data-motion":a?"static":h?"running":"paused",children:a?k:s==="metallic"?(0,G.jsxs)(G.Fragment,{children:[(0,G.jsx)("div",{className:"closing-metal-fallback",children:k}),(0,G.jsx)("div",{className:"closing-metal-surface",children:(0,G.jsx)(Be,{imageSrc:Te,color:"#d7c7ff",backgroundColor:"transparent",density:2.4,softness:.4,dispersion:.05,distortion:.018,edgeBend:.48,angle:65,speed:.48,scale:1,rotation:0,mouseTilt:.15,intro:!1,paused:!h,dpr:1.5,onStatus:b})})]}):h?(0,G.jsx)(qe,{width:"100%",height:"100%",className:"closing-logo-glare",borderRadius:"0px",background:"transparent",borderColor:"transparent",glareColor:"#f0e5ff",glareOpacity:.88,glareAngle:-40,glareSize:46,softness:.75,variant:"twin",blendMode:"screen",rimGlint:!1,mode:"loop",interval:3.6,transitionDuration:1900,intro:!0,playOnce:!0,style:{"--brand-mask":`url("${y}")`},children:k}):k})}var g=M(N(),1);function Ce({headingLevel:t=2,caseHref:i="#cases",homeHref:c="#home",reduced:r=!1,logoEffect:n="metallic",controls:p,externalReveal:m=!1}){let f=ce(),b=r||f,a=b||m,h=`h${t}`,s=(y=0)=>({initial:a?!1:{opacity:0,y:18},whileInView:{opacity:1,y:0},viewport:{once:!0,amount:.2},transition:{duration:a?0:.75,delay:a?0:y,ease:[.22,1,.36,1]}});return(0,g.jsxs)("section",{className:"research-closing","aria-labelledby":"closing-title",children:[(0,g.jsxs)(ie.p,{className:"closing-kicker",...s(),children:[(0,g.jsx)("span",{"aria-hidden":"true"}),"\u4ECE\u5019\u9009\u6BD4\u8F83\uFF0C\u5230\u5B9E\u9A8C\u9A8C\u8BC1"]}),(0,g.jsxs)("div",{className:"closing-composition",children:[(0,g.jsxs)("div",{className:"closing-copy",children:[(0,g.jsx)(ie.div,{...s(.08),children:(0,g.jsxs)(h,{id:"closing-title",className:"closing-title closing-principles-title",children:[(0,g.jsx)(le,{children:"\u8D77\u70B9\u53EF\u6EAF"}),(0,g.jsx)("i",{children:(0,g.jsx)(le,{children:"\xB7"})}),(0,g.jsx)(le,{children:"\u4F53\u7CFB\u53EF\u5224"}),(0,g.jsx)("i",{children:(0,g.jsx)(le,{children:"\xB7"})}),(0,g.jsx)(le,{children:"\u5047\u8BBE\u53EF\u8BC1"})]})}),(0,g.jsx)(ie.p,{className:"closing-principles-english",lang:"en",...s(.16),children:"Traceable origins. Comparable systems. Falsifiable hypotheses."}),(0,g.jsxs)(ie.div,{className:"closing-conversation",...s(.24),children:[(0,g.jsx)("p",{children:"\u53EF\u4EE5\u4ECE\u8FD9\u4E9B\u95EE\u9898\u5F00\u59CB"}),(0,g.jsxs)("ul",{"aria-label":"\u7814\u7A76\u4EA4\u6D41\u65B9\u5411",children:[(0,g.jsx)("li",{children:"\u50AC\u5316\u5242\u600E\u4E48\u9009"}),(0,g.jsx)("li",{children:"\u53CD\u5E94\u6761\u4EF6\u600E\u4E48\u5B9A"}),(0,g.jsx)("li",{children:"\u5DF2\u6709\u6570\u636E\u600E\u4E48\u7528"})]})]})]}),(0,g.jsxs)(ie.div,{className:"closing-signature","aria-hidden":"true",...s(.12),children:[(0,g.jsx)("div",{className:"closing-mark-light"}),(0,g.jsx)(Le,{reduced:b,effect:n})]})]}),(0,g.jsxs)(ie.footer,{className:"closing-footer",...s(.3),children:[(0,g.jsxs)("div",{className:"closing-brand",children:[(0,g.jsx)("strong",{children:"\u8C61\u751F\u79D1\u6280"}),(0,g.jsx)("span",{children:"ECOGIANT"})]}),(0,g.jsxs)("nav",{"aria-label":"\u6536\u5C3E\u5BFC\u822A",children:[(0,g.jsxs)("a",{href:i,children:["\u56DE\u770B\u7814\u7A76\u6848\u4F8B",(0,g.jsx)(Ve,{size:17,"aria-hidden":"true"})]}),(0,g.jsxs)("a",{href:c,children:["\u8FD4\u56DE\u9996\u9875",(0,g.jsx)(Fe,{size:16,"aria-hidden":"true"})]})]}),p&&(0,g.jsx)("div",{className:"closing-footer-controls",children:p})]})]})}var Ke=M(ve(),1);var Me=M(N(),1);function je(){let[t,i]=(0,Ke.useState)(()=>{let r;try{r=localStorage.getItem(Ue)}catch{}return be(new URL(location.href).searchParams.get("logo"),r)});function c(r){let n=be(r);i(n);try{localStorage.setItem(Ue,n)}catch{}let p=new URL(location.href);p.searchParams.set("logo",n),history.replaceState(null,"",p)}return[t,c]}function Pe({value:t,onChange:i,reduced:c=!1}){let r=ce();return(0,Me.jsx)("div",{className:"closing-logo-options",role:"group","aria-label":"Logo \u6548\u679C",children:(0,Me.jsx)(Ge,{value:t,onValueChange:i,className:"closing-logo-option-surface",disabled:c||r,children:Se.map(n=>(0,Me.jsx)("button",{type:"button","data-id":n.id,"aria-pressed":n.id===t,title:n.hint,children:n.label},n.id))})})}var O=M(N(),1);function Wt(t){let i=(0,Ze.createRoot)(t);function c(){let[r,n]=je(),[p,m]=(0,Qe.useState)(!0);return(0,O.jsx)(Xe,{children:(0,O.jsx)(Ce,{logoEffect:r,reduced:p,externalReveal:!0,controls:(0,O.jsxs)(O.Fragment,{children:[(0,O.jsx)(Pe,{value:r,onChange:n,reduced:p}),(0,O.jsxs)("label",{className:"closing-static-option",children:[(0,O.jsx)("input",{type:"checkbox",checked:p,onChange:f=>m(f.target.checked)}),"\u9759\u6001 Logo"]})]})})})}return(0,Je.flushSync)(()=>i.render((0,O.jsx)(c,{}))),{dispose:()=>i.unmount()}}export{Wt as mountHomepageClosing};
