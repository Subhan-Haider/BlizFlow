import writeExcel from 'write-excel-file/browser';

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
    const item = {...values,id: current?.id || crypto.randomUUID()};
    const next = current ? list.map(i => i === current ? item : i) : [item,...list];
    return save({...db,[name]:next});
  });
}
function invoice(values) {
  return { ...values, business:db.business, issued:today(), number:'LOCAL-'+String(db.invoices.length+1).padStart(4,'0') };
}
function convert(quote) {
  if (!db.business) return $('#business').click();
  if (!confirm('Create an unpaid invoice for '+money(quote)+'?')) return;
  const bill = invoice({...quote,paid:false});
  if (save({...db, invoices:[bill,...db.invoices], Quotes:records('Quotes').map(q=>
    q === quote ? {...q,converted:bill.number} : q)})) go('Invoices');
}
function sell(product) {
  if (!db.business) return $('#business').click();
  edit(product.title+' · '+money(product),[
    ['quantity','Quantity available: '+product.stock,'number',1],
    ['client','Customer',['Walk-in',...db.clients]]
  ],({quantity,client}) => {
    const count = Number(quantity);
    if (!Number.isInteger(count) || count < 1 || count > product.stock) return alert('Check the quantity available.');
    const bill = invoice({client,description:count+' × '+product.title+' @ '+money(product),
      amount:Math.round(product.amount*100)*count/100,currency:product.currency,paid:true,due:today()});
    return save({...db, invoices:[bill,...db.invoices], Inventory:records('Inventory').map(p =>
      p === product ? {...p,stock:p.stock-count} : p)});
  });
}
function totals() {
  const sums = new Map();
  function record(item,index) {
    if (!sums.has(item.currency)) sums.set(item.currency,[0,0,0]);
    sums.get(item.currency)[index] += Math.round(item.amount*100);
  }
  db.invoices.forEach(i => record(i,i.paid ? 0 : 1));
  records('Expenses').forEach(i => record(i,2));
  return [...sums].map(([code,[paid,pending,cost]]) => [code,paid/100,pending/100,cost/100,(paid-cost)/100]);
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
async function excel(name,head,rows) {
  try {
    const data = [head.map(value=>({value,fontWeight:'bold',backgroundColor:'#006649',color:'#FFFFFF'})),
      ...rows.map(row=>row.map(value=>typeof value==='number' ? {value,type:Number} : {value:String(value),type:String}))];
    await writeExcel(data,{columns:head.map(()=>({width:24}))}).toFile('BizFlow-'+name+'-'+today()+'.xlsx');
  } catch { alert('Unable to create spreadsheet.'); }
}
function exportsFor(bar,name,head,rows) {
  action(bar,'Excel',()=>excel(name,head,rows));
  action(bar,'Print / PDF',()=>{
    const paper = $('article');
    paper.replaceChildren();
    add(paper,'b',db.business || 'BizFlow');
    add(paper,'h1',name+' · '+today());
    list(paper,head,rows.map(row=>[null,row]));
    window.print();
  });
}
function showPage() {
  chromeUI();
  $('#invoices').hidden = page !== 'Invoices';
  panel.hidden = page === 'Invoices';
  for (const button of document.querySelectorAll('nav button')) button.classList.toggle('active',button.dataset.page === page);
  if (page === 'Invoices') return;
  panel.replaceChildren();
  if(special())return;
  const bar = add(panel,'div',''); bar.className = 'bar';
  add(bar,'h1',display(page));
  const card = add(panel,'div',''); card.className = 'panel';
  if (page === 'Overview' || page === 'Reports') {
    const rows = totals();
    const head = ['Currency','Received','Outstanding','Expenses','Net cash'];
    if (page === 'Overview') {
      action(bar,'+ New invoice',()=>$('#newInvoice').click(),true);
      const metrics = add(card,'div',''); metrics.className='metrics';
      for (const [label,value,target] of [
        ['Clients',db.clients.length,'Clients'],['Overdue',db.invoices.filter(i=>status(i)==='Overdue').length,'Invoices'],
        ['Low stock',records('Inventory').filter(p=>p.stock<=p.threshold).length,'Inventory'],
        ['Open tasks',records('Tasks').filter(t=>t.stage!=='Done').length,'Tasks']]) {
        add(action(metrics,label,()=>go(target)),'b',value);
      }
      if (!db.business) action(card,'Set up your business',()=>$('#business').click(),true);
    } else exportsFor(bar,'Cash summary',head,rows);
    add(card,'h2','Cash summary · all time');
    list(card,head,rows.map(row=>[null,row]));
    chart(card);
    const tools = add(card,'div',''); tools.className='bar';
    add(tools,'h2',page === 'Overview' ? 'Recent invoices' : 'Invoice register');
    const columns = ['Invoice','Client','Issued','Due','Status','Currency','Total'];
    const bills = db.invoices.map(i=>[i,[i.number,i.client,i.issued,i.due,status(i),i.currency,i.amount]]);
    if (page==='Reports') exportsFor(tools,'Invoices',columns,bills.map(r=>r[1]));
    list(card,columns,page==='Overview' ? bills.slice(0,5) : bills);
  } else if (page === 'Settings') {
    add(card,'h2',db.business || 'Business details');
    action(card,'Edit business',()=>$('#business').click());
    action(card,'Invoice footer',()=>edit('Invoice footer',[['note','Message (optional)','textarea',db.note]],v=>save({...db,...v})));
    action(card,'Preferences',()=>dispatch('Preferences'));action(card,'New business',()=>dispatch('New business'));action(card,'Hardware',()=>go('Hardware'));
    add(card,'h2','Desktop backups');
    add(card,'p','The last state before a change is kept in a local file for each weekday. The next change that weekday replaces it. Use Save backup for permanent copies. Backups are encrypted for this Windows user.');
    add(card,'p','Offline records stay on this computer. Online mode uses your separate website account.');
  } else if (page === 'Clients') {
    action(bar,'+ Client',()=>$('#client').click(),true);
    const rows = db.clients.map(client=>{
      const c = records('contacts').find(c=>c.client===client) || {client,email:'',phone:''};
      return [c,[client,c.email,c.phone,db.invoices.filter(i=>i.client===client).length]];
    });
    const head = ['Name','Email','Phone','Invoices'];
    exportsFor(bar,page,head,rows.map(r=>r[1]));
    list(card,head,rows,(cell,c)=>action(cell,'Contact details',()=>edit(c.client,[
      ['email','Email (optional)','email',c.email],['phone','Phone (optional)','tel',c.phone]
    ],v=>save({...db,contacts:[{...c,...v},...records('contacts').filter(item=>item.client!==c.client)]}))));
  } else {
    const sale = page==='Point of sale';
    const name = sale ? 'Inventory' : page;
    const fields = schemas[name];
    if (sale) add(card,'p','Record an in-person payment already received. Each sale deducts stock and creates a paid invoice.');
    action(bar,'+ '+labels[name],()=>editRecord(name),true);
    const input = add(card,'input','');
    input.placeholder = sale ? 'Scan SKU or find product' : 'Search '+name.toLowerCase();
    input.value = query;
    input.oninput = () => {query=input.value;draw();};
    const target = add(card,'div','');
    const head = fields.map(f=>f[1]);
    if (name==='Inventory') head.push('Stock status');
    function filtered() {
      return records(name).map(item=>{
        const row = fields.map(([k])=>item[k]);
        if (name==='Inventory') row.push(item.stock<=item.threshold?'Low':'OK');
        return [item,row];
      }).filter(([,row])=>row.join(' ').toLowerCase().includes(query.toLowerCase()));
    }
    if (sale) input.onkeydown = e=>{
      const match=records(name).find(p=>p.sku===input.value);
      if(e.key==='Enter' && match && match.stock>0) sell(match);
    };
    action(bar,'Excel',()=>excel(name,head,filtered().map(r=>r[1])));
    function draw() {
      target.replaceChildren();
      list(target,head,filtered(),(cell,item)=>{
        if (sale) {
          action(cell,'Sell',()=>sell(item),true).disabled = item.stock<1;
          return;
        }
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
