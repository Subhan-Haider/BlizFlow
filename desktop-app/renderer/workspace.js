const $ = selector => document.querySelector(selector);
let db, sessionInfo, undo=[],redo=[]
const request=window.desktop.request
const today = () => new Date().toLocaleDateString('sv-SE');
function save(next,record=true,invoiceSave=false){
 const result=window.desktop.write('save',{rev:sessionInfo.rev,data:next,invoiceSave})
 if (result.error) {alert(result.error);return false}
 if(record){undo=[...undo.slice(-9),db];redo=[]}
 sessionInfo.rev=result.rev
 if(sessionInfo.settings?.notifications&&next.invoices.length>db.invoices.length)request('notify','Invoice saved locally')
 db=next
 $('#saveState').textContent='Saved locally · Revision '+result.rev
 render()
 window.refreshPage?.()
 return true
}
function add(parent, tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  parent.append(element);
  return element;
}
function edit(title, fields, submit) {
  $('dialog').classList.toggle('invoice-editor',title==='New invoice');
  const form = $('form');
  $('dialog h2').textContent = title;
  $('#fields').replaceChildren();
  for (const [name, label, type, value] of fields) {
    const field = add($('#fields'), 'label', label);
    const input = add(field, Array.isArray(type) ? 'select' : type === 'textarea' ? 'textarea' : 'input', '');
    if (Array.isArray(type)) {
      for (const item of type) input.add(new Option(item, item));
    } else {
      if (type !== 'textarea') input.type = type;
      input.maxLength = type === 'textarea' ? 4000 : 200;
      if (type === 'number') Object.assign(input, { min: '0.01', step: '0.01', max: '999999999.99' });
      if (type === 'text') input.pattern = '.*\\S.*';
    }
    input.name = name;
    input.required = !label.includes('optional');
    if (name === 'stock' || name === 'threshold') Object.assign(input,{min:'0',step:'1'});
    if (name === 'quantity') Object.assign(input,{min:'1',step:'1'});
    if (value != null) input.value = value;
  }
  form.oninput=null;
  form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([k,v]) => [k,v.trim()]));
    if (submit(values)) {$('dialog').close();}
  };
  $('dialog').showModal();
}
$('#cancel').onclick = () => $('dialog').close();
$('#business').onclick = () => edit('Business', [['business','Business name','text',db.business]],
  values => save({...db, ...values}));
$('#client').onclick = () => edit('Add client', [['client','Client name','text']], ({client}) => {
  if (db.clients.includes(client)) return alert('That client already exists.');
  return save({...db, clients: [...db.clients, client]});
});

function nextInvoiceNumber(){
 const existing=new Set(db.invoices.map(b=>b.number))
 let n=db.invoices.length+1
 while(existing.has('LOCAL-'+String(n).padStart(4,'0')))n++
 return 'LOCAL-'+String(n).padStart(4,'0')
}
function calculateInvoice(lines,discount,tax) {
  if(!lines.length||lines.some(l=>!Number.isInteger(l.quantity)||l.quantity<1||!Number.isFinite(l.price)||l.price<=0))return null;
  const subtotal=lines.reduce((sum,l)=>sum+l.quantity*Math.round(l.price*100),0);
  if(!Number.isSafeInteger(subtotal)||subtotal>99999999999||!(discount>=0&&discount<100&&tax>=0&&tax<=100))return null;
  const discountCents=Math.round(subtotal*Math.round(discount*100)/10000);
  const taxCents=Math.round((subtotal-discountCents)*Math.round(tax*100)/10000);
  const total=subtotal-discountCents+taxCents;
  return total>0?{subtotal:subtotal/100,discountCents,taxCents,amount:total/100}:null;
}
$('#newInvoice').onclick = () => openInvoice();
function openInvoice(copy) {
  if (!db.business) return $('#business').click();
  if (!db.clients.length && !copy && !sessionInfo.draft?.client) return $('#client').click();
  if(copy && sessionInfo.draft && !confirm('Replace the current invoice draft with a copy?'))return;
  const draft=copy?{...copy,due:today()}:sessionInfo.draft||{};
  function readLines(){
    return Array.from(document.querySelectorAll('.line'),row=>{
      const [d,q,p]=row.querySelectorAll('input');
      const sku=row.querySelector('.sku-picker')?.value;
      return {description:d.value.trim(),quantity:q.value,price:p.value,...(sku?{sku}:{})};
    })
  }
  function totals(){
    const lines=readLines().map(l=>({...l,price:Number(l.price),quantity:Number(l.quantity)}));
    const discount=Number(form.elements.discount.value);
    const tax=Number(form.elements.tax.value);
    const summary=calculateInvoice(lines,discount,tax);
    return summary && {...summary,lines,discount,tax};
  }
  edit('New invoice', [
    ['client','Client',draft.client && !db.clients.includes(draft.client)?[draft.client,...db.clients]:db.clients],['currency','Currency',['CAD','USD','EUR','GBP','INR','AUD','PKR']],
    ['due','Due date','date',today()],['discount','Discount (%)','number',0],['tax','Tax (%)','number',0]
  ].map(([k,l,t,v])=>[k,l,t,draft[k]??v]), values => {
    const result=totals();
    if(!result||result.lines.some(line=>!line.description))return alert('Check quantities, prices and total.');
    const invoice={...result,description:result.lines.map(l=>l.description).join(', '),client:values.client,due:values.due,
      currency:values.currency,business:db.business,number:nextInvoiceNumber(), issued:today(), paid:false};
    $('#search').value = '';filter.value='All';invoicePage=0;
    let next
    try{next=window.stockLinks?window.stockLinks.invoiceStock(db,invoice):{...db,invoices:[invoice,...db.invoices]}}
    catch(error){return alert(error.message)}
    if(!save(next,true,true))return false;
    sessionInfo.draft=null;
    if(window.desktop.write('draft',null).error)alert('Invoice saved. Could not clear the earlier draft.');
    return true;
  });
  const form=$('form');
  for(const name of ['discount','tax']) Object.assign(form.elements[name],{min:'0',max:name==='tax'?'100':'99.99'});
  const lines=add($('#fields'),'div','');
  lines.className='lines';
  const append=add(lines,'button','+ Add item');
  append.type='button';
  const summary=add($('#fields'),'output','');
  summary.className='summary';
  function update(persist=true){
    const result=totals();
    summary.textContent=result?'Subtotal '+result.subtotal.toFixed(2)+'   −   Discount '+(result.discountCents/100).toFixed(2)+'   +   Tax '+(result.taxCents/100).toFixed(2)+'   ·   Total '+form.elements.currency.value+' '+result.amount.toFixed(2):'Enter positive quantities and prices.';
    if(!persist)return;
    const {client,currency,due,discount,tax}=Object.fromEntries(new FormData(form));
    sessionInfo.draft={client,currency,due,discount,tax,lines:readLines()};
    const saved=window.desktop.write('draft',sessionInfo.draft);
    $('#saveState').textContent=saved.error||'Draft saved';
  }
  function addLine(item={}){
    const row=add(lines,'div','');row.className='line';lines.insertBefore(row,append);
    const first=lines.firstElementChild===row;
    function field(label,name,type,value){
      const input=add(add(row,'label',label),'input','');
      input.type=type;input.required=true;input.value=value??'';
      if(first)input.name=name;
      input.maxLength=200;
      return input;
    }
    const description=field('Product or service','description','text',item.description);
    Object.assign(field('Qty','quantity','number',item.quantity??1),{min:'1',max:'999999'});
    Object.assign(field('Unit price','amount','number',item.price),{min:'0.01',max:'999999999.99',step:'0.01'});
    if(window.stockLinks&&(db.Inventory?.length||item.sku)){
      const picker=window.stockLinks.productPicker(row,item.sku,p=>{
        description.readOnly=!!p
        if(p){
          description.value=p.title
          row.querySelectorAll('input')[2].value=p.amount
          if([...lines.querySelectorAll('.sku-picker')].filter(el=>el.value).length===1)form.elements.currency.value=p.currency
        }
        update()
      })
      description.readOnly=!!item.sku
      picker.parentElement.className='sku-field'
      row.prepend(picker.parentElement)
    }
    if(!first){
      const remove=add(row,'button','Remove');remove.type='button';
      remove.onclick=()=>{row.remove();update()};
    }
  }
  const initial=Array.isArray(draft.lines)&&draft.lines.length?draft.lines:[{description:draft.description,price:draft.amount}];
  initial.forEach(addLine);
  append.onclick=()=>{if(lines.children.length>20)return alert('Use up to 20 line items.');addLine();update()};
  form.oninput=()=>update();
  update(!!copy);
}
function money(i) { return i.currency + ' ' + i.amount.toFixed(2); }
const status=(i,date=today())=>i.paid ? 'Paid' : i.due < date ? 'Overdue' : 'Unpaid';
function printInvoices(items) {
  if(!items.length)return alert('No invoices to print')
  const contacts=new Map((db.contacts||[]).map(c=>[c.client,c]))
  window.invoiceOutput(items.map(i=>{
    const contact=contacts.get(i.client)
    return {...i,business:i.business||db.business,customerPhone:i.customerPhone??contact?.phone,
      customerEmail:i.customerEmail??contact?.email,notes:i.notes??db.note,
      invoiceDesign:i.invoiceDesign??db.invoiceDesign,logoUrl:i.logoUrl??db.logoUrl,
      status:i.status||status(i).toLowerCase()}
  }))
}
const batch=add($('#search').parentElement,'button','Print filtered');
const currencyChoice=add($('#search').parentElement,'select','')
currencyChoice.setAttribute('aria-label','Invoice currency')
currencyChoice.onchange=resetInvoices
const filter=add($('#search').parentElement,'select','');
filter.setAttribute('aria-label','Invoice status');
for(const name of ['All','Paid','Unpaid','Overdue'])filter.add(new Option(name));
const invoicePageSize=75;
let invoicePage=0;
const pager=add($('#invoices .panel'),'div','');
pager.className='bar';
const back=add(pager,'button','Previous');
const range=add(pager,'span','');
range.setAttribute('aria-live','polite');
const forward=add(pager,'button','Next');
function findInvoices(invoices,term,selection,date){
 const query=term.trim().toLowerCase();
 return invoices.filter(i=>{
   const state=status(i,date);
   if(selection!=='All' && selection!==state)return false;
   return !query || [i.number,i.client,i.issued,i.description,state,...(i.stockMoves||[]).map(m=>m.sku)].join(' ').toLowerCase().includes(query);
 });
}
function listInvoices(){
 const date=today();
 const selected=currencyChoice.value;const matches=findInvoices(!selected||selected==='All'?db.invoices:db.invoices.filter(i=>i.currency===selected),$('#search').value,filter.value,date);
 batch.disabled=!matches.length;
 batch.onclick=()=>printInvoices(matches);
 function draw(index){
   invoicePage=Math.min(Math.max(index,0),Math.max(0,Math.ceil(matches.length/invoicePageSize)-1));
   const start=invoicePage*invoicePageSize;
   const end=Math.min(start+invoicePageSize,matches.length);
   pager.hidden=matches.length<=invoicePageSize;
   back.disabled=start===0;
   forward.disabled=end===matches.length;
   range.textContent=matches.length ? (start+1)+'–'+end+' of '+matches.length : '';
   back.onclick=()=>draw(invoicePage-1);
   forward.onclick=()=>draw(invoicePage+1);
   renderRows(matches.slice(start,end),date);
 }
 draw(invoicePage);
}
function resetInvoices(){
 invoicePage=0;
 listInvoices();
}
filter.onchange=resetInvoices;
function render() {
  const code=currencyChoice.value;currencyChoice.replaceChildren();currencyChoice.add(new Option('All currencies','All'));const codes=new Set(db.invoices.map(i=>i.currency));for(const c of codes)currencyChoice.add(new Option(c,c));currencyChoice.value=codes.has(code)?code:'All';currencyChoice.hidden=codes.size<2
  $('#name').textContent = db.business || 'Set up your business to get started';
  $('#stats').replaceChildren();
  for (const paid of [false,true]) {
    const card = add($('#stats'),'div',paid ? 'Paid' : 'Outstanding');
    const sums = new Map();
    for (const i of db.invoices) if (i.paid === paid)
      sums.set(i.currency,(sums.get(i.currency)||0) + Math.round(i.amount*100));
    add(card,'b',[...sums].map(([code,n]) => code+' '+(n/100).toFixed(2)).join(' · ') || '—');
  }
  listInvoices();
}
function renderRows(items,date){
  const body=$('#invoices tbody');
  body.replaceChildren();
  for(const i of items){
    const row = add(body,'tr','');
    for (const value of [i.number,i.client,i.due]) add(row,'td',value)
    const state=status(i,date)
    add(add(row,'td',''),'span',state).className='bill-state '+state.toLowerCase()
    add(row,'td',money(i))

    const cell = add(row,'td','');
    add(cell,'button',i.paid ? 'Mark unpaid' : 'Mark paid').onclick = () =>
      save({...db,invoices:db.invoices.map(item => item === i ? {...i,paid:!i.paid} : item)});
    add(cell,'button','Duplicate').onclick = () => openInvoice(i);
    add(cell,'button','Print / PDF').onclick = () => printInvoices([i]);
  }

  $('#empty').textContent = body.children.length ? '' : db.invoices.length ? 'No matching invoices.' :
    !db.business ? 'Start with Business, then add a client.' : !db.clients.length ? 'Add your first client.' : 'Create your first invoice.';
}
$('#search').oninput = resetInvoices;
