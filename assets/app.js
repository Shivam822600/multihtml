'use strict';
const $=id=>document.getElementById(id);
const state={url:null};
const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true});
const decode64=s=>decoder.decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
const encode64=s=>btoa(Array.from(encoder.encode(s),b=>String.fromCharCode(b)).join(''));
const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-IN',{maximumFractionDigits:2});
function number(id, min, max=Infinity){let el=$(id), n=Number(el.value);if(el.value.trim()===''||!Number.isFinite(n)||n<min||n>max)throw Error('Enter a valid '+el.dataset.label+'.');return n}
function calculate(id,s,m){
  switch(id){
    case 'json-formatter':return JSON.stringify(JSON.parse(s),null,m==='compact'?0:2);
    case 'word-counter':return ['Words: '+(s.trim()?s.trim().split(/\s+/u).length:0),'Characters: '+Array.from(s).length,'Characters without whitespace: '+Array.from(s.replace(/\s/gu,'')).length,'Lines: '+(s?s.split(/\r\n|\r|\n/).length:0)].join('\n');
    case 'text-case':return m==='upper'?s.toUpperCase():m==='lower'?s.toLowerCase():s.toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase());
    case 'base64':return m==='decode'?decode64(s.trim()):encode64(s);
    case 'url-encoder':return m==='decode'?decodeURIComponent(s):encodeURIComponent(s);
    case 'slug-generator':return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
    case 'duplicate-remover':return Array.from(new Set(s.split(/\r?\n/).map(v=>m==='trim'?v.trim():v))).join('\n');
    case 'line-sorter':return s.split(/\r?\n/).sort((a,b)=>(m==='desc'?-1:1)*a.localeCompare(b,undefined,{numeric:true})).join('\n');
    case 'whitespace-cleaner':return m==='lines'?s.split(/\r?\n/).map(x=>x.trim().replace(/[ \t]+/g,' ')).filter(Boolean).join('\n'):s.replace(/\s+/gu,' ').trim();
    case 'jwt-decoder':{const p=s.trim().split('.');if(p.length!==3)throw Error('Expected a three-part JWT.');const parse=v=>JSON.parse(decode64(v.replace(/-/g,'+').replace(/_/g,'/')));return JSON.stringify({header:parse(p[0]),payload:parse(p[1]),warning:'Signature not verified. Do not trust claims.'},null,2)}
    case 'html-escape':return m==='decode'?s.replace(/&(amp|lt|gt|quot|#39);/g,(_,x)=>({amp:'&',lt:'<',gt:'>',quot:'"', '#39':"'"}[x])):s.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
    case 'timestamp-converter':{let d=m==='date'?new Date(s.trim()):new Date(Number(s)* (m==='seconds'?1000:1));if(!s.trim()||Number.isNaN(d.getTime()))throw Error('Invalid date or timestamp.');return ['UTC: '+d.toISOString(),'Unix seconds: '+Math.floor(d.getTime()/1000),'Unix milliseconds: '+d.getTime()].join('\n')}
    case 'password-generator':{const n=number('length',8,128);if(!Number.isInteger(n))throw Error('Use a whole number.');const sets=['ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz','0123456789','!@#$%^&*_-+='];const alphabet=sets.join('');const rand=max=>{let a=new Uint32Array(1), limit=Math.floor(4294967296/max)*max;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%max};let out=sets.map(x=>x[rand(x.length)]);while(out.length<n)out.push(alphabet[rand(alphabet.length)]);for(let i=out.length-1;i>0;i--){let j=rand(i+1);[out[i],out[j]]=[out[j],out[i]]}return out.join('')}
    case 'percentage-calculator':{const a=number('amount',-1e15,1e15),b=number('percent',-1e9,1e9);return fmt(b)+'% of '+fmt(a)+' = '+fmt(a*b/100)}
    case 'emi-calculator':{const p=number('principal',1,1e12),r=number('rate',0,100)/1200,n=number('months',1,600);if(!Number.isInteger(n))throw Error('Enter a whole number of months.');const emi=r?p*r/(1-Math.pow(1+r,-n)):p/n;return ['Monthly payment: ₹'+fmt(emi),'Total payment: ₹'+fmt(emi*n),'Total interest: ₹'+fmt(emi*n-p),'Estimate excludes fees and taxes.'].join('\n')}
    case 'age-calculator':{const b=$('birth').value,e=$('asof').value;if(!b||!e||b>e)throw Error('Choose valid dates with end date on or after birth.');const [by,bm,bd]=b.split('-').map(Number),[ey,em,ed]=e.split('-').map(Number);let years=ey-by;if(em<bm||(em===bm&&ed<bd))years--;const days=Math.round((Date.parse(e)-Date.parse(b))/86400000);return 'Completed years: '+years+'\nElapsed days: '+days}
    default:throw Error('Unknown tool.');
  }
}
function revoke(){if(state.url){URL.revokeObjectURL(state.url);state.url=null}}
function download(blob,name,preview=false){revoke();state.url=URL.createObjectURL(blob);const a=$('download');a.href=state.url;a.download=name;a.hidden=false;a.textContent='Download '+name;if(preview){$('preview').src=state.url;$('preview').hidden=false}}
function getFiles(max=20){const f=[...$('files').files];if(!f.length||f.length>max)throw Error('Choose 1 to '+max+' files.');if(f.some(x=>x.size>25*1024*1024)||f.reduce((n,x)=>n+x.size,0)>80*1024*1024)throw Error('File limit: 25 MB each, 80 MB total.');return f}
async function imageCanvas(file,w,h){const bitmap=await createImageBitmap(file);try{const width=w||bitmap.width,height=h||bitmap.height;if(width<1||height<1||width>6000||height>6000||width*height>24000000)throw Error('Image dimensions exceed 24 megapixels / 6000px per side.');const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.drawImage(bitmap,0,0,width,height);return c}finally{bitmap.close()}}
function canvasBlob(c,type,q){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('Image conversion failed.')),type,q))}
async function fileTool(id){const files=getFiles(id==='pdf-merge'||id==='image-to-pdf'?20:1);if(id.startsWith('pdf-')||id==='image-to-pdf'){
  if(!window.PDFLib)throw Error('PDF library could not load.');
  const pdf=await PDFLib.PDFDocument.create();
  if(id==='pdf-merge'){if(files.length<2)throw Error('Choose at least two PDF files.');for(const f of files){const src=await PDFLib.PDFDocument.load(await f.arrayBuffer());for(const p of await pdf.copyPages(src,src.getPageIndices()))pdf.addPage(p)}}
  else if(id==='pdf-split'){const src=await PDFLib.PDFDocument.load(await files[0].arrayBuffer());const a=number('from',1,src.getPageCount()),b=number('to',a,src.getPageCount());if(!Number.isInteger(a)||!Number.isInteger(b))throw Error('Page numbers must be whole numbers.');for(const p of await pdf.copyPages(src,Array.from({length:b-a+1},(_,i)=>a+i-1)))pdf.addPage(p)}
  else{for(const file of files){const c=await imageCanvas(file);const jpg=await canvasBlob(c,'image/jpeg',.9);const image=await pdf.embedJpg(await jpg.arrayBuffer());const scale=Math.min(595/image.width,842/image.height,1);const w=image.width*scale,h=image.height*scale;const page=pdf.addPage([w,h]);page.drawImage(image,{x:0,y:0,width:w,height:h})}}
  const out=await pdf.save();download(new Blob([out],{type:'application/pdf'}),id+'.pdf');return pdf.getPageCount()+' pages generated.';
 }
 const f=files[0];let w=0,h=0,mime=$('format')?.value||'image/jpeg',q=$('quality')?number('quality',1,100)/100:.9;
 if(id==='image-resizer'){w=number('width',1,6000);h=number('height',1,6000);if(!Number.isInteger(w)||!Number.isInteger(h))throw Error('Use whole pixel values.')}
 const c=await imageCanvas(f,w,h),blob=await canvasBlob(c,mime,q);
 download(blob,id+(blob.type==='image/png'?'.png':'.jpg'),true);return c.width+' × '+c.height+' px · '+(blob.size/1024).toFixed(1)+' KB (original '+(f.size/1024).toFixed(1)+' KB).';
}
function initHome(){if(!$('search'))return;let category='All';function filter(){const q=$('search').value.trim().toLowerCase();let count=0;document.querySelectorAll('.category').forEach(section=>{let matches=0;section.querySelectorAll('.tool').forEach(a=>{a.hidden=(category!=='All'&&category!==section.dataset.category)||!a.dataset.search.includes(q);if(!a.hidden){matches++;count++}});section.hidden=!matches});$('count').textContent=count+' tools available';$('empty').hidden=!!count}
 $('search').addEventListener('input',filter);document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;document.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter()}));
}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function initTool(){if(!$('run'))return;const id=document.body.dataset.tool;const file=!!$('files');if($('asof'))$('asof').value=today();
 $('run').addEventListener('click',async()=>{const status=$('status');status.className='status';status.textContent='Working…';$('run').disabled=true;try{if(file){$('download').hidden=true;$('preview').hidden=true;revoke();status.textContent=await fileTool(id)}else{$('result').value=calculate(id,$('source')?.value||'',$('mode')?.value||'');status.textContent='Done.'}}catch(e){if($('result'))$('result').value='';status.className='status error';status.textContent=e.message||'Something went wrong.'}finally{$('run').disabled=false}});
 $('clear')?.addEventListener('click',()=>{if($('source'))$('source').value='';if($('result'))$('result').value='';if($('files')){$('files').value='';$('download').hidden=true;$('preview').hidden=true;revoke()}$('status').className='status';$('status').textContent=''});
 $('copy')?.addEventListener('click',async()=>{if(!$('result').value)return;try{await navigator.clipboard.writeText($('result').value);$('status').textContent='Copied.'}catch{$('result').focus();$('result').select();$('status').textContent='Result selected. Copy manually.'}});
}
document.addEventListener('DOMContentLoaded',()=>{initHome();initTool();if($('year'))$('year').textContent=new Date().getFullYear()});
