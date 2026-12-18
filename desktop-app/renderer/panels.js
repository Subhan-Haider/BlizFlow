/** Export only the currently filtered records. Keep names and codes literal in spreadsheets. */
function panelCSV(name, headers, rows) {
  function quote(value) {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^\s*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  const csv = [headers,...rows].map(row=>row.map(quote).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.download = 'BlizFlow-'+name+'-'+today()+'.csv';
  a.href = url;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function panelFilters(card, hint, choices) {
  const row=add(card,'div','');
  row.className='bar record-filter';
  const search=add(row,'input','');
  search.type='search';
  search.placeholder=hint;
  search.setAttribute('aria-label',hint);
  search.value=query;
  const select=add(row,'select','');
  select.setAttribute('aria-label',choices[0]);
  for (const label of choices) select.add(new Option(label));
  return {row, search, select};
}

function panelExports(bar,name,head,rows) {
  const data=()=>rows().map(r=>r[1]);
  action(bar,'CSV',()=>panelCSV(name,head,data()));
  action(bar,'Excel',()=>excel(name,head,data()));
}

// Use cents throughout and retain independent currency balances.
function panelMoney(rows){
  const sums=new Map();
  for(const row of rows)sums.set(row.currency,(sums.get(row.currency)||0)+Math.round(row.amount*100));
  return [...sums].map(([code,cents])=>code+' '+(cents/100).toFixed(2)).join(' · ')||'—';
}

function panelSummary(parent,values){
  const box=add(parent,'dl','');
  box.className='record-summary';
  for(const [label,value] of values){
    const detail=add(box,'div','');
    add(detail,'dt',label);
    add(detail,'dd',value);
  }
}

function panelDetail(card,name){
  const section=add(card,'section','');
  section.className='record-detail';
  const header=add(section,'div','');
  header.className='bar';
  add(header,'h2',name);
  return {section,header};
}

function inventory(card,bar) {
  const products=records('Inventory');
  const head=['Product','SKU','In stock','Alert at','Unit price','Currency','Status'];
  const {search,select}=panelFilters(card,'Find product or SKU',['All stock','Low stock','Out of stock','Available']);
  const summary=add(card,'div','');
  const lane=add(card,'div','');
  lane.className='record-lane';
  const table=add(lane,'div','');
  const details=add(lane,'div','');
  const state=p=>p.stock===0?'Out of stock':p.stock<=p.threshold?'Low stock':'Available';
  const results=()=>products.filter(item=>
    (select.selectedIndex===0||select.value===state(item)) &&
    (item.title+' '+item.sku).toLowerCase().includes(search.value.trim().toLowerCase())
  ).map(p=>[p,[p.title,p.sku,p.stock,p.threshold,p.amount,p.currency,state(p)]]);
  panelExports(bar,'Inventory',head,results);
  action(bar,'+ product',()=>editRecord('Inventory'),true);

  function linked(item){
    return records('HeldSales').some(ticket=>ticket.items.some(line=>line.sku===item.sku))||db.invoices.some(b=>b.stockMoves?.some(m=>m.sku===item.sku))||
      ['Quotes','Expenses','Orders','Deals'].some(key=>records(key).some(row=>row.sku===item.sku))||
      sessionInfo.draft?.lines?.some(line=>line.sku===item.sku)||openCarts.get(sessionInfo.id)?.has(item.sku)
  }
  function adjust(product){
    edit('Adjust stock · '+product.title,[
      ['direction','Adjustment',['Receive','Remove']],
      ['quantity','Quantity · '+product.stock+' in stock','number',1],
      ['reason','Reason','text']
    ],({direction,quantity,reason})=>{
      const delta=Number(quantity)*(direction==='Receive'?1:-1);
      const stock=product.stock+delta;
      if(!Number.isSafeInteger(stock)||!delta||stock<0||stock>999999999)return alert('Enter a valid quantity. Stock cannot be negative or exceed 999,999,999.');
      if(!reason)return alert('Enter a reason for this adjustment.');
      const adjustment={at:new Date().toISOString(),sku:product.sku,delta,reason};
      const adjustments=Array.isArray(product.adjustments)?product.adjustments:[];
      const updated={...product,stock,adjustments:[adjustment,...adjustments]};
      return save({...db,Inventory:products.map(p=>p===product?updated:p)});
    });
  }
  function inspect(product){
    details.replaceChildren();
    const {section,header}=panelDetail(details,product.title);
    action(header,'Close',()=>details.replaceChildren());
    add(section,'p',product.sku+' · '+money(product)+' · '+state(product));
    const sales=[];
    for(const bill of db.invoices){
      const movement=bill.stockMoves?.find(m=>m.sku===product.sku);
      if(movement)sales.push([bill,[bill.issued,bill.number,bill.client,movement.quantity]]);
    }
    add(section,'h3','Sales by SKU');
    list(section,['Issued','Invoice','Client','Units'],sales,(cell,bill)=>action(cell,'Print',()=>printInvoices([bill])));
    const adjustments=Array.isArray(product.adjustments)?product.adjustments:[];
    add(section,'h3','Manual adjustments');
    const supplier=records('Suppliers').find(s=>s.id===product.supplierId)
    if(supplier)add(section,'p','Supplier · '+supplier.title+' · '+supplier.contact+' · '+supplier.email)
    const orders=records('Orders').filter(o=>o.sku===product.sku)
    if(orders.length)list(section,['Order','Client','Stage','Units','Invoice'],orders.map(o=>[o,[o.title,o.client,o.stage,o.quantity,o.invoiceNumber||'—']]))
    add(section,'h3','Sales by SKU');
    list(section,['Issued','Invoice','Client','Units'],sales,(cell,bill)=>action(cell,'Print',()=>printInvoices([bill])));
    const adjustments=Array.isArray(product.adjustments)?product.adjustments:[];
    add(section,'h3','Stock receipts and adjustments');
    list(section,['Date','SKU','Units','Reason'],adjustments.filter(a=>a&&typeof a.at==='string'&&Number.isSafeInteger(a.delta)).map(a=>
      [a,[new Date(a.at).toLocaleDateString(),a.sku,a.delta>0?'+'+a.delta:a.delta,a.reason]]));
    section.scrollIntoView?.({block:'nearest'});
  }
  function draw(){
    const rows=results();
    const items=rows.map(r=>r[0]);
    table.replaceChildren();summary.replaceChildren();details.replaceChildren();
    panelSummary(summary,[['Products',items.length],['Units',items.reduce((s,p)=>s+p.stock,0)],
      ['At or below threshold',items.filter(i=>i.stock<=i.threshold).length]]);
    list(table,head,rows,(cell,item)=>{
      cell.parentElement.className='stock-row'
      Array.from(cell.parentElement.cells).forEach((td,i)=>td.dataset.label=head[i]||'')
      action(cell,'History',()=>inspect(item));
      action(cell,'Adjust',()=>adjust(item));
      action(cell,'Edit',()=>{
        editRecord('Inventory',item);
        const form=$('form');
        // Stock changes on existing products must be recorded through Adjust.
        form.elements.stock.readOnly=true;
        form.elements.stock.title='Use Adjust to record a stock change.';
        if(db.invoices.some(b=>b.stockMoves?.some(m=>m.sku===item.sku)))form.elements.sku.readOnly=true;
      });
      action(cell,'Delete',()=>{
        if(linked(item)){form.elements.sku.readOnly=true;form.elements.currency.onchange=()=>{form.elements.currency.value=item.currency;alert('Linked products keep their original currency.')}}
      });
      action(cell,'Delete',()=>{
        if(linked(item))return alert('This product is linked to a document or cart. Keep it for stock history.')
        if(confirm('Delete '+item.title+' and its manual adjustment history? Existing invoices will remain.'))
          save({...db,Inventory:products.filter(p=>p!==item)});
      });
    });
  }
  search.oninput=()=>{query=search.value;draw()};
  select.onchange=draw;
  draw();
}

function clients(card,bar) {
  const head=['Name','Email','Phone','Invoices','Received','Outstanding'];
  const {search,select}=panelFilters(card,'Search clients, email or phone',['All clients','Outstanding','Overdue','No invoices']);
  const byClient=new Map();
  const contacts=new Map(records('contacts').map(c=>[c.client,c]));
  const date=today();
  for(const bill of db.invoices){
    if(!byClient.has(bill.client))byClient.set(bill.client,[]);
    byClient.get(bill.client).push(bill);
  }
  const all=db.clients.map(client=>{
    const c=contacts.get(client)||{client,email:'',phone:''};
    const bills=byClient.get(client)||[];
    const open=bills.filter(b=>!b.paid);
    return [{c,bills,open},[client,c.email,c.phone,bills.length,panelMoney(bills.filter(b=>b.paid)),panelMoney(open)]];
  });
  const results=()=>all.filter(([{bills,open},cells])=>{
    if(!cells.slice(0,3).join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))return false;
    if(select.value==='Outstanding')return open.length>0;
    if(select.value==='Overdue')return open.some(i=>i.due<date);
    if(select.value==='No invoices')return !bills.length;
    return true;
  });
  panelExports(bar,'Clients',head,results);
  action(bar,'+ Client',()=>$('#client').click(),true);
  const totals=add(card,'div','');
  const lane=add(card,'div','');lane.className='record-lane';
  const table=add(lane,'div','');
  const details=add(lane,'div','');
  function contact(c){
    edit(c.client,[['email','Email (optional)','email',c.email],['phone','Phone (optional)','tel',c.phone]],
      v=>save({...db,contacts:[{...c,...v},...records('contacts').filter(item=>item.client!==c.client)]}));
  }
  function profile({c,bills}){
    details.replaceChildren();
    const {section,header}=panelDetail(details,c.client);
    action(header,'Edit contact',()=>contact(c));
    action(header,'Close',()=>details.replaceChildren());
    add(section,'p',[c.email,c.phone].filter(Boolean).join(' · ')||'No contact details yet.');
    const filters=panelFilters(section,'Find invoice or item',['All invoices','Paid','Unpaid','Overdue']);
    filters.search.value='';
    const history=add(section,'div','');
    function refresh(){
      history.replaceChildren();
      const chosen=findInvoices(bills,filters.search.value,filters.select.selectedIndex?filters.select.value:'All',date);
      panelSummary(history,[['Invoices',chosen.length],['Received',panelMoney(chosen.filter(i=>i.paid))],
        ['Outstanding',panelMoney(chosen.filter(i=>!i.paid))]]);
      list(history,['Invoice','Issued','Due','Status','Total'],chosen.map(b=>[b,[b.number,b.issued,b.due,status(b,date),money(b)]]),
        (cell,b)=>action(cell,'Print',()=>printInvoices([b])));
    }
    filters.search.oninput=filters.select.onchange=refresh;
    refresh();
    for(const kind of ['Quotes','Deals','Orders','Projects']){
      const related=records(kind).filter(row=>row.client===c.client);
      if(!related.length)continue;
      add(section,'h3',kind);
      list(section,['Description','Due','Stage','Total'],related.map(i=>[i,[i.title||i.description,i.due,i.stage||i.converted||'Open',i.amount?money(i):'—']]));
    }
    section.scrollIntoView?.({block:'nearest'});
  }
  function draw(){
    const rows=results();
    const bills=rows.flatMap(([item])=>item.bills);
    table.replaceChildren();details.replaceChildren();totals.replaceChildren();
    panelSummary(totals,[['Clients',rows.length],['Received',panelMoney(bills.filter(i=>i.paid))],['Outstanding',panelMoney(bills.filter(i=>!i.paid))]]);
    list(table,head,rows,(cell,item)=>{
      action(cell,'Profile',()=>profile(item));
      action(cell,'Contact details',()=>contact(item.c));
    });
  }
  search.oninput=()=>{query=search.value;draw()};
  select.onchange=draw;
  draw();
}
