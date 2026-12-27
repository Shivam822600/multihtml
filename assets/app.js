'use strict';
const $=id=>document.getElementById(id);
const state={url:null};
const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true});
const decode64=s=>decoder.decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
const encode64=s=>btoa(Array.from(encoder.encode(s),b=>String.fromCharCode(b)).join(''));
const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-IN',{maximumFractionDigits:2});
function number(id, min, max=Infinity){let el=$(id), n=Number(el.value);if(el.value.trim()===''||!Number.isFinite(n)||n<min||n>max)throw Error('Enter a valid '+el.dataset.label+'.');return n}
function formatJson(source, compact) {
  JSON.parse(source);
  // Use the original tokens so formatting preserves every JSON value and key.
  const tokens = source.match(/"(?:[^"\\]|\\[\s\S])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g);
  if (compact) return tokens.join('');

  const output = [];
  let depth = 0;
  let previous = '';
  for (const token of tokens) {
    const closes = token === '}' || token === ']';
    const opens = previous === '{' || previous === '[';
    if (closes) depth--;
    if ((closes && !opens) || (!closes && (opens || previous === ','))) {
      output.push('\n', '  '.repeat(depth));
    }
    output.push(token === ':' ? ': ' : token);
    if (token === '{' || token === '[') depth++;
    previous = token;
  }
  return output.join('');
}
function convertTimestamp(source, mode) {
  const input = source.trim();
  const invalid = 'Invalid date or timestamp.';
  let date;
  if (mode === 'date') {
    const parts = /^([+-]\d{6}|\d{4})(?:-(\d{2})(?:-(\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?)?)?$/i.exec(input);
    if (!parts) throw Error(invalid);
    const [, yearText, monthText = '01', dayText = '01'] = parts;
    if (yearText === '-000000') throw Error(invalid);
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1]) throw Error(invalid);
    date = new Date(input);
  } else {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input)) throw Error(invalid);
    date = new Date(Number(input) * (mode === 'seconds' ? 1000 : 1));
  }
  const millis = date.getTime();
  if (!Number.isFinite(millis)) throw Error(invalid);
  return ['UTC: ' + date.toISOString(), 'Unix seconds: ' + Math.floor(millis / 1000), 'Unix milliseconds: ' + millis].join('\n');
}

function loanPayment() {
  const principal = number('principal', 1, 1e12);
  const monthlyRate = number('rate', 0, 100) / 1200;
  const months = number('months', 1, 600);
  if (!Number.isInteger(months)) throw Error('Enter a whole number of months.');
  const payment = monthlyRate ? principal * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate)) : principal / months;
  const total = monthlyRate ? Math.max(principal, payment * months) : principal;
  return ['Monthly payment: ₹' + fmt(payment), 'Total payment: ₹' + fmt(total), 'Total interest: ₹' + fmt(total - principal), 'Estimate excludes fees and taxes.'].join('\n');
}

function calculate(id,s,m){
  switch(id){
    case 'json-formatter':return formatJson(s,m==='compact');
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
    case 'timestamp-converter':return convertTimestamp(s,m);
    case 'password-generator':{const n=number('length',8,128);if(!Number.isInteger(n))throw Error('Use a whole number.');const sets=['ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz','0123456789','!@#$%^&*_-+='];const alphabet=sets.join('');const rand=max=>{let a=new Uint32Array(1), limit=Math.floor(4294967296/max)*max;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%max};let out=sets.map(x=>x[rand(x.length)]);while(out.length<n)out.push(alphabet[rand(alphabet.length)]);for(let i=out.length-1;i>0;i--){let j=rand(i+1);[out[i],out[j]]=[out[j],out[i]]}return out.join('')}
    case 'percentage-calculator':{const a=number('amount',-1e15,1e15),b=number('percent',-1e9,1e9);return fmt(b)+'% of '+fmt(a)+' = '+fmt(a*b/100)}
    case 'emi-calculator':return loanPayment();
    case 'age-calculator':{const b=$('birth').value,e=$('asof').value;if(!b||!e||b>e)throw Error('Choose valid dates with end date on or after birth.');const [by,bm,bd]=b.split('-').map(Number),[ey,em,ed]=e.split('-').map(Number);let years=ey-by;if(em<bm||(em===bm&&ed<bd))years--;const days=Math.round((Date.parse(e)-Date.parse(b))/86400000);return 'Completed years: '+years+'\nElapsed days: '+days}
    default:throw Error('Unknown tool.');
  }
}
function revoke(){if(state.url){URL.revokeObjectURL(state.url);state.url=null}}
function clearFileResult() {
  const link = $('download');
  const preview = $('preview');
  link.hidden = true;
  link.removeAttribute('href');
  link.removeAttribute('download');
  preview.hidden = true;
  preview.removeAttribute('src');
  revoke();
}
function download(blob,name,preview=false){state.url=URL.createObjectURL(blob);const a=$('download');a.href=state.url;a.download=name;a.hidden=false;a.textContent='Download '+name;if(preview){$('preview').src=state.url;$('preview').hidden=false}}
function getFiles(max=20){const f=[...$('files').files];if(!f.length||f.length>max)throw Error('Choose 1 to '+max+' files.');if(f.some(x=>x.size>25*1024*1024)||f.reduce((n,x)=>n+x.size,0)>80*1024*1024)throw Error('File limit: 25 MB each, 80 MB total.');return f}
async function imageCanvas(file,w,h){const bitmap=await createImageBitmap(file);try{const width=w||bitmap.width,height=h||bitmap.height;if(width<1||height<1||width>6000||height>6000||width*height>24000000)throw Error('Image dimensions exceed 24 megapixels / 6000px per side.');const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.drawImage(bitmap,0,0,width,height);return c}finally{bitmap.close()}}
function canvasBlob(c,type,q){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('Image conversion failed.')),type,q))}
let pdfLibraryPromise;
function loadPdfLibrary() {
  if (!pdfLibraryPromise) {
    const script = document.createElement('script');
    script.src = '/assets/pdf-lib.4a9e3050d157.js';
    pdfLibraryPromise = new Promise((resolve, reject) => {
      const failed = () => reject(Error('PDF library could not load. Try again.'));
      script.addEventListener('error', failed, { once: true });
      script.addEventListener('load', () => {
        if (window.PDFLib) resolve(window.PDFLib);
        else failed();
      }, { once: true });
      document.head.append(script);
    }).catch(error => {
      script.remove();
      pdfLibraryPromise = undefined;
      throw error;
    });
  }
  return pdfLibraryPromise;
}

async function fileTool(id){const files=getFiles(id==='pdf-merge'||id==='image-to-pdf'?20:1);if(id.startsWith('pdf-')||id==='image-to-pdf'){
  if (id === 'pdf-merge' && files.length < 2) throw Error('Choose at least two PDF files.');
  const { PDFDocument, PageSizes } = await loadPdfLibrary();
  const pdf = await PDFDocument.create();
  if(id==='pdf-merge'){for(const f of files){const src=await PDFDocument.load(await f.arrayBuffer());for(const p of await pdf.copyPages(src,src.getPageIndices()))pdf.addPage(p)}}
  else if(id==='pdf-split'){const src=await PDFDocument.load(await files[0].arrayBuffer());const a=number('from',1,src.getPageCount()),b=number('to',a,src.getPageCount());if(!Number.isInteger(a)||!Number.isInteger(b))throw Error('Page numbers must be whole numbers.');for(const p of await pdf.copyPages(src,Array.from({length:b-a+1},(_,i)=>a+i-1)))pdf.addPage(p)}
  else {
    const [pageWidth, pageHeight] = PageSizes.A4;
    for (const file of files) {
      const canvas = await imageCanvas(file);
      const jpg = await canvasBlob(canvas, 'image/jpeg', .9);
      const image = await pdf.embedJpg(await jpg.arrayBuffer());
      const scale = Math.min(pageWidth / image.width, pageHeight / image.height, 1);
      const width = image.width * scale;
      const height = image.height * scale;
      const page = pdf.addPage([pageWidth, pageHeight]);
      page.drawImage(image, { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height });
    }
  }
  const out = await pdf.save();
  return { blob: new Blob([out], { type: 'application/pdf' }), name: id + '.pdf', message: pdf.getPageCount() + ' pages generated.' };
 }
 const f=files[0];let w=0,h=0,mime=$('format')?.value||'image/jpeg',q=$('quality')?number('quality',1,100)/100:.9;
 if(id==='image-resizer'){w=number('width',1,6000);h=number('height',1,6000);if(!Number.isInteger(w)||!Number.isInteger(h))throw Error('Use whole pixel values.')}
 const c=await imageCanvas(f,w,h),blob=await canvasBlob(c,mime,q);
 return {
   blob,
   name: id + (blob.type === 'image/png' ? '.png' : '.jpg'),
   preview: true,
   message: c.width + ' × ' + c.height + ' px · ' + (blob.size / 1024).toFixed(1) + ' KB (original ' + (f.size / 1024).toFixed(1) + ' KB).'
 };
}
function initHome(){if(!$('search'))return;let category='All';function filter(){const q=$('search').value.trim().toLowerCase();let count=0;document.querySelectorAll('.category').forEach(section=>{let matches=0;section.querySelectorAll('.tool').forEach(a=>{a.hidden=(category!=='All'&&category!==section.dataset.category)||!a.dataset.search.includes(q);if(!a.hidden){matches++;count++}});section.hidden=!matches});$('count').textContent=count+' tools available';$('empty').hidden=!!count}
 $('search').addEventListener('input',filter);document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;document.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter()}));
}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function initTool() {
 const run = $('run');
 if (!run) return;
 const id = document.body.dataset.tool;
 const files = $('files');
 const status = $('status');
 let cleared = false;
 if ($('asof')) $('asof').value = today();
 run.addEventListener('click', async () => {
   cleared = false;
   status.className = 'status';
   status.textContent = 'Working…';
   run.disabled = true;
   try {
     if (files) {
       clearFileResult();
       const output = await fileTool(id);
       if (cleared) return;
       download(output.blob, output.name, output.preview);
       status.textContent = output.message;
     } else {
       $('result').value = calculate(id, $('source')?.value || '', $('mode')?.value || '');
       status.textContent = 'Done.';
     }
   } catch (error) {
     if (cleared) return;
     if ($('result')) $('result').value = '';
     status.className = 'status error';
     status.textContent = error.message || 'Something went wrong.';
   } finally {
     run.disabled = false;
   }
 });
 $('clear')?.addEventListener('click', () => {
   cleared = true;
   if ($('source')) $('source').value = '';
   if ($('result')) $('result').value = '';
   if (files) {
     files.value = '';
     clearFileResult();
   }
   status.className = 'status';
   status.textContent = '';
 });
 $('copy')?.addEventListener('click',async()=>{if(!$('result').value)return;try{await navigator.clipboard.writeText($('result').value);$('status').textContent='Copied.'}catch{$('result').focus();$('result').select();$('status').textContent='Result selected. Copy manually.'}});
}
document.addEventListener('DOMContentLoaded',()=>{initHome();initTool();if($('year'))$('year').textContent=new Date().getFullYear()});
