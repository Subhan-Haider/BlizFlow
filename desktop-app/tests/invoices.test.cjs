const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../renderer/workspace.js'),'utf8');
function run(script){
 class Element{
   children=[];value='';
   append(item){this.children.push(item)}
   add(option){if(!this.value)this.value=option.value}
   replaceChildren(){this.children=[]}
   setAttribute(){}
 }
 const elements=new Map();
 const document={
   createElement:()=>new Element(),
   querySelector:key=>{
     if(!elements.has(key))elements.set(key,new Element());
     return elements.get(key);
   }
 };
 document.querySelector('#search').parentElement=new Element();
 return vm.runInNewContext(source+'\n'+script,{document,window:{desktop:{}},Option:class{constructor(value){this.value=value}},assert});
}
test('invoice totals use cents, apply discount before tax, reject invalid quantities',()=>{
 run(`
 const lines=[{quantity:2,price:42.50},{quantity:1,price:15}];
 assert.equal(calculateInvoice(lines,10,5).amount,94.5);
 assert.equal(calculateInvoice([{quantity:3,price:0.1}],0,0).amount,0.3);
 assert.equal(calculateInvoice([{quantity:0,price:1}],0,5),null);
 assert.equal(calculateInvoice(lines,100,5),null);
 `);
});
test('bounded invoice rows, paging, status filter, and batch print across all pages',()=>{
 run(`
 db={business:'Studio',clients:[],invoices:Array.from({length:10001},(_,n)=>({
   number:'INV-'+n,issued:'2025-01-01',client:'Avery',description:'Drawing',paid:n%2===0,due:'2025-02-01',amount:1,currency:'CAD'
 }))};
 render();
 const body=$('#invoices tbody');
 assert.equal(body.children.length,invoicePageSize);
 forward.onclick();
 assert.equal(body.children[0].children[0].textContent,'INV-75');
 filter.value='Paid';filter.onchange();
 assert.equal(invoicePage,0);
 let printed;
 printInvoices=rows=>{printed=rows};
 batch.onclick();
 assert.equal(printed.length,5001);
 assert.ok(printed.every(i=>i.paid));
 $('#search').value='inv-10000';$('#search').oninput();
 assert.equal(body.children.length,1);
 assert.equal(pager.hidden,true);
 batch.onclick();
 assert.equal(printed.length,1);
 `);
});
let JSDOM;
try{({JSDOM}=require('jsdom'))}catch{}
test('duplicate a paid sale, recover draft, save independent unpaid copy',{skip:!JSDOM},()=>{
 const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../renderer/workspace.html'),'utf8'),{runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 let draft;
 w.desktop={write:(key,value)=>{if(key==='draft')draft=value;return {rev:2}}};
 w.eval(source+`
 sessionInfo={rev:1,settings:{}};
 db={business:'Studio',clients:['Alex'],invoices:[{business:'Studio',client:'Walk-in',number:'LOCAL-0001',amount:18,paid:true,description:'Original',currency:'CAD',due:today()}]};
 window.current=()=>db;
 render();
 `);
 d.querySelector('#invoices tbody td button:nth-child(2)').click();
 const form=d.querySelector('form');
 assert.equal(form.elements.client.value,'Walk-in');
 form.elements.description.value='Copy';
 form.oninput();
 assert.equal(draft.lines[0].description,'Copy');
 d.querySelector('#cancel').click();
 d.querySelector('#newInvoice').click();
 assert.equal(form.elements.description.value,'Copy');
 form.requestSubmit();
 assert.equal(w.current().invoices.length,2);
 assert.equal(w.current().invoices[0].paid,false);
 assert.equal(w.current().invoices[1].paid,true);
 assert.equal(draft,null);
 w.close();
});
