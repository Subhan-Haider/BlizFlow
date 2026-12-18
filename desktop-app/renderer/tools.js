
const pages = ['Overview','Invoices','Clients','Reports','Expenses','Inventory','Point of sale','Deals','Profit split','Quotes','Orders','Projects','Tasks','Notes','Suppliers','Employees','Accounting','Alerts','History','Settings'];
const currencies = ['CAD','USD','EUR','GBP','INR','AUD','PKR'];
const currency = ['currency','Currency',currencies];
const amount = ['amount','Amount','number'];
const due = ['due','Due date','date'];
const title = ['title','Title','text'];
const details = ['details','Details','textarea'];
const schemas = {
  Deals:[title,['client','Client',[]],amount,currency,['stage','Stage',['Lead','Qualified','Proposal','Won','Lost']],due],
  Orders:[title,['client','Client',[]],amount,currency,['stage','Stage',['Received','In progress','Shipped','Completed','Cancelled']],due],
  Suppliers:[title,['contact','Contact','text'],['email','Email','email']],
  Employees:[title,['department','Department','text'],['email','Email','email']],
  Accounting:[title,['date','Date','date'],['debit','Debit account','text'],['credit','Credit account','text'],amount,currency],
  Quotes: [['client','Client',[]],['description','Product or service','text'],amount,currency,due],
  Inventory: [['title','Product','text'],['sku','SKU or barcode','text'],['stock','Units available','number'],
    ['threshold','Low stock threshold','number',3],['amount','Unit price','number'],currency],
  Expenses: [['title','Description','text'],['category','Category',['Supplies','Travel','Rent','Utilities','Other']],amount,currency,['date','Paid on','date']],
  Projects: [title,['client','Client',[]],due,['stage','Stage',['Planned','Active','Completed']]],
  Tasks: [title,['project','Project',[]],due,['stage','Stage',['To do','In progress','Done']]],
  Notes: [title,details]
};
const labels = {Accounting:'journal entry',Employees:'employee',Suppliers:'supplier',Orders:'order',Deals:'deal',Quotes:'quote',Inventory:'product',Expenses:'expense',Projects:'project',Tasks:'task',Notes:'note'};
const records = name => db[name] || [];
const panel = $('#module');
let page = 'Overview';
let query = '';
const action = (parent,label,handler,primary=false) => {
  const button = add(parent,'button',label);
  button.onclick = handler;
  if (primary) button.className = 'primary';
  return button;
};
window.validExtras = data => Object.entries(schemas).every(([name, fields]) => {
  const list = data[name];
  return list === undefined || (Array.isArray(list) && list.every(item =>
    item && typeof item.id === 'string' && fields.every(([field,,kind]) =>
      kind === 'number' ? Number.isFinite(item[field]) && item[field] >= 0 :
      typeof item[field] === 'string' && item[field].trim().length > 0)));
}) && (data.contacts === undefined || (Array.isArray(data.contacts) && data.contacts.every(c =>
  typeof c?.client === 'string' && typeof c.email === 'string' && typeof c.phone === 'string')));

function editRecord(name, current) {
  if (['Projects','Quotes','Deals','Orders'].includes(name) && !db.clients.length) return $('#client').click();
  const fields = schemas[name].map(([key,label,type,value]) => {
    if (key === 'client') type = db.clients;
    if (key === 'project') type = [...new Set(['General', ...records('Projects').map(p=>p.title),current?.project].filter(Boolean))];
    return [key,label,type,current?.[key] ?? (type === 'date' ? today() : value)];
  });
  edit((current ? 'Edit ' : 'New ') + labels[name],fields,values => {
    for (const [field,,kind] of fields) if (kind === 'number') values[field] = Number(values[field]);
    if(name==='Accounting'&&values.debit.toLowerCase()===values.credit.toLowerCase())return alert('Select distinct debit and credit accounts.');
    const list = records(name);
    if (name === 'Inventory' && list.some(p => p !== current && p.sku === values.sku))
      return alert('This SKU already exists.');
    const item = {...current,...values,id: current?.id || crypto.randomUUID()};
    const next = current ? list.map(i => i === current ? item : i) : [item,...list];
    return save({...db,[name]:next});
  });
}
function invoice(values) {
  return { ...values, business:db.business, issued:today(), number:nextInvoiceNumber() };
}
function convert(quote) {
  if (!db.business) return $('#business').click();
  if (!confirm('Create an unpaid invoice for '+money(quote)+'?')) return;
  const bill = invoice({...quote,paid:false});
  if (save({...db, invoices:[bill,...db.invoices], Quotes:records('Quotes').map(q=>
    q === quote ? {...q,converted:bill.number} : q)})) go('Invoices');
}
function list(parent,head,rows,buttons) {
  const table = add(parent,'table','');
  const header = add(add(table,'thead',''),'tr','');
  head.forEach((h,index)=>{
    const th=add(header,'th',h);
    th.scope='col';
    th.tabIndex=0;
    th.title='Sort by '+h;
    th.onclick=()=>{
      const ascending=th.getAttribute('aria-sort')!=='ascending';
      for(const item of header.children)item.removeAttribute('aria-sort');
      th.setAttribute('aria-sort',ascending?'ascending':'descending');
      const sorted=[...body.rows].sort((a,b)=>a.cells[index].textContent.localeCompare(b.cells[index].textContent,undefined,{numeric:true})*(ascending?1:-1));
      body.append(...sorted);
    };
    th.onkeydown=e=>{if(e.key==='Enter')th.click()};
  });
  if (buttons) add(header,'th','');
  const body = add(table,'tbody','');
  for (const [item,cells] of rows) {
    const row = add(body,'tr','');
    cells.forEach(cell=>add(row,'td',cell));
    if (buttons) buttons(add(row,'td',''),item);
  }
  if (!rows.length) add(parent,'p','No records to show.');
}
function exportsFor(bar,name,head,rows) {
  action(bar,'Excel',()=>excel(name,head,rows));
  action(bar,'Print / PDF',()=>{
    const paper = $('article');
    paper.replaceChildren();
    add(paper,'b',db.business || 'BlizFlow');
    add(paper,'h1',name+' · '+today());
    list(paper,head,rows.map(row=>[null,row]));
    printOptions();
  });
}
function emptyModule(parent,icon,title,description){
 const box=add(parent,'div','');box.className='module-empty'
 const image=add(box,'img','');image.src=icon+'.svg';image.alt=''
 add(box,'h2',title)
 add(box,'p',description)
 return box
}
function showPage() {
  disposeCharts()
  chromeUI();
  $('#invoices').hidden = page !== 'Invoices';
  panel.hidden = page === 'Invoices';
  for (const button of document.querySelectorAll('nav button')) button.classList.toggle('active',button.dataset.page === page);
  if (page === 'Invoices') return;
  panel.replaceChildren();panel.scrollTop=0;panel.dataset.view=page;
  if(special())return;
  const bar = add(panel,'div',''); bar.className = 'bar';
  add(bar,'h1',display(page));
  const descriptions={
   Overview:'Revenue, outstanding balances and recent activity',
   Reports:'Compare performance and export financial records',
   Clients:'Contact details, invoices and payment history',
   Inventory:'Stock levels, pricing and reorder thresholds',
   Expenses:'Payments by date, category and currency',
   Deals:'Track opportunities from first contact to close',
   Orders:'Order progress and delivery deadlines',
   Quotes:'Estimates and invoice conversions',
   Projects:'Client work, milestones and deadlines',
   Tasks:'Project assignments and due dates',
   Accounting:'Debit and credit entries by account'
  }
  if(descriptions[page]){
   const heading=add(bar,'div','')
   heading.className='page-heading'
   bar.prepend(heading)
   heading.append(bar.querySelector('h1'))
   add(heading,'p',descriptions[page])
  }
  chartShortcut(bar,page)
  const card = add(panel,'div',''); card.className = 'panel';
  if (page === 'Overview' || page === 'Reports') {
    reports(card,bar)
  } else if(page==='Point of sale'){
    cashier(card,bar)
  } else if (page === 'Settings') {
    settingsCenter(card,bar)
  } else if (['Tasks','Projects','Deals','Orders'].includes(page)){
    operations(page,card,bar)
  } else if (page==='Clients'){
    clients(card,bar)
  } else if (page==='Inventory'){
    inventory(card,bar)
  } else {
    const name = page;
    const fields = schemas[name];
    const create=action(bar,'+ '+labels[name],()=>editRecord(name),true);
    const toolbar=add(card,'div','');toolbar.className='bar record-tools'
    const input = add(toolbar,'input','');
    input.type='search';input.placeholder = 'Search '+display(name).toLowerCase();
    const count=add(toolbar,'span','');
    input.value = query;
    input.oninput = () => {query=input.value;draw();};
    const target = add(card,'div','');
    const head = fields.map(f=>f[1]);
    function filtered() {
      return records(name).map(item=>{
        const row = fields.map(([k])=>item[k]);
        return [item,row];
      }).filter(([,row])=>row.join(' ').toLowerCase().includes(query.toLowerCase()));
    }
    action(toolbar,'Excel',()=>excel(name,head,filtered().map(r=>r[1])));
    function draw() {
      target.replaceChildren();
      const matches=filtered()
      count.textContent=matches.length+' of '+records(name).length
      toolbar.hidden=!records(name).length
      create.hidden=toolbar.hidden
      if(!matches.length){
        const box=emptyModule(target,icons[pages.indexOf(name)],query?'No matches':'No '+(name==='Accounting'?'journal entries':display(name).toLowerCase())+' yet',
          query?'Try another search.':'Add your first '+labels[name]+' to '+(name==='Accounting'?'the journal.':'this workspace.'))
        if(query)action(box,'Clear search',()=>{input.value=query='';draw();input.focus()})
        else action(box,'+ '+labels[name],()=>editRecord(name),true)
        return
      }
      list(target,head,matches,(cell,item)=>{
        if(item.converted) return add(cell,'span',item.converted);
        if(name==='Quotes') action(cell,'Invoice',()=>convert(item));
        action(cell,'Edit',()=>editRecord(name,item));
        action(cell,'Delete',()=>{
          if(confirm('Delete this '+labels[name]+'?')) save({...db,[name]:records(name).filter(r=>r!==item)});
        });
      });
    }
    draw();
  }
}
function go(name) {
  page = name;
  query = '';
  showPage();
}
