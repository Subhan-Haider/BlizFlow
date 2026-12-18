const $ = selector => document.querySelector(selector);
let db, sessionInfo, undo=[],redo=[]
const request=window.desktop.request
const today = () => new Date().toLocaleDateString('sv-SE');
function save(next,record=true){
 const result=window.desktop.write('save',{rev:sessionInfo.rev,data:next})
 if (result.error) {alert(result.error);return false}
 if(record){undo=[...undo.slice(-9),db];redo=[]}
 sessionInfo.rev=result.rev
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
  form.oninput=()=>{
    if(title==='New invoice') {
     sessionInfo.draft=Object.fromEntries(new FormData(form)); const result=window.desktop.write('draft',sessionInfo.draft)
     if(result.error) $('#saveState').textContent=result.error
     else $('#saveState').textContent='Draft saved'
    }
  }
  form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([k,v]) => [k,v.trim()]));
    if (submit(values)) {if(title==='New invoice'){sessionInfo.draft=null;window.desktop.write('draft',null);}$('dialog').close();}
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
$('#newInvoice').onclick = () => {
  if (!db.business) return $('#business').click();
  if (!db.clients.length) return $('#client').click();
  const draft=sessionInfo.draft||{};
  edit('New invoice', [
    ['client','Client',db.clients], ['description','Product or service','text'],
    ['amount','Total','number'], ['currency','Currency',['CAD','USD','EUR','GBP','INR','AUD','PKR']],
    ['due','Due date','date',today()]
  ].map(([k,l,t,v])=>[k,l,t,draft[k]??v]), values => {
    const invoice = {...values, amount:Number(values.amount), business:db.business,
      number:'LOCAL-' + String(db.invoices.length + 1).padStart(4,'0'), issued:today(), paid:false};
    $('#search').value = '';
    return save({...db, invoices:[invoice,...db.invoices]});
  });
};
function money(i) { return i.currency + ' ' + i.amount.toFixed(2); }
function status(i) { return i.paid ? 'Paid' : i.due < today() ? 'Overdue' : 'Unpaid'; }
function printInvoice(i) {
  const page = $('article');
  page.replaceChildren();
  add(page,'b',i.business);
  add(page,'h1','Invoice ' + i.number);
  add(page,'p','Issued ' + i.issued + '     /     Due ' + i.due);
  add(page,'h2','Bill to: ' + i.client);
  add(page,'p',i.description);
  if (db.note) add(page,'p',db.note);
  add(page,'b','Total: ' + money(i));
  add(page,'p',status(i));
  window.print();
}
function render() {
  $('#name').textContent = db.business || 'Set up your business to get started';
  $('#stats').replaceChildren();
  for (const paid of [false,true]) {
    const card = add($('#stats'),'div',paid ? 'Paid' : 'Outstanding');
    const sums = new Map();
    for (const i of db.invoices) if (i.paid === paid)
      sums.set(i.currency,(sums.get(i.currency)||0) + Math.round(i.amount*100));
    add(card,'b',[...sums].map(([code,n]) => code+' '+(n/100).toFixed(2)).join(' · ') || '—');
  }
  const body = $('#invoices tbody');
  body.replaceChildren();
  for (const i of db.invoices) {
    if (!(i.number+' '+i.client).toLowerCase().includes($('#search').value.toLowerCase())) continue;
    const row = add(body,'tr','');
    for (const value of [i.number,i.client,i.due,status(i),money(i)]) add(row,'td',value);
    const cell = add(row,'td','');
    add(cell,'button',i.paid ? 'Mark unpaid' : 'Mark paid').onclick = () =>
      save({...db,invoices:db.invoices.map(item => item === i ? {...i,paid:!i.paid} : item)});
    add(cell,'button','Print / PDF').onclick = () => printInvoice(i);
  }
  $('#empty').textContent = body.children.length ? '' : db.invoices.length ? 'No matching invoices.' :
    !db.business ? 'Start with Business, then add a client.' : !db.clients.length ? 'Add your first client.' : 'Create your first invoice.';
}
$('#search').oninput = render;
