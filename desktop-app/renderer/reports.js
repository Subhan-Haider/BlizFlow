// Compare ISO local dates. Keep minor units through aggregation and export numbers to Excel.
function reportSnapshot(invoices, expenses, from, to, currency) {
  const inRange = (date, code) =>
    (!currency || currency === code) && (!from || date >= from) && (!to || date <= to);
  const bills = invoices.filter(i => inRange(i.issued, i.currency));
  const costs = expenses.filter(e => inRange(e.date, e.currency));
  const sums = new Map();
  function post(item, column) {
    if (!sums.has(item.currency)) sums.set(item.currency, [0, 0, 0]);
    sums.get(item.currency)[column] += Math.round(item.amount * 100);
  }
  bills.forEach(i => post(i, i.paid ? 0 : 1));
  costs.forEach(i => post(i, 2));
  const totals = [...sums].map(([code, [paid, pending, cost]]) =>
    [code, paid / 100, pending / 100, cost / 100, (paid - cost) / 100]);
  return { bills, costs, totals };
}

function reports(card, bar) {
  const overview = page === 'Overview';
  const date = today();
  const expenses = records('Expenses');
  const codes = [...new Set([...db.invoices, ...expenses].map(i => i.currency))].sort();
  const decimal = new Intl.NumberFormat(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const format = value => typeof value === 'number' ? decimal.format(value) : value;
  card.classList.add('report-shell');
  const filters = add(card, 'div', '');
  filters.className = 'bar report-filter';
  function field(label, type) {
    const el = add(add(filters,'label',label), type === 'date' ? 'input' : 'select', '');
    if (type === 'date') el.type = 'date';
    el.onchange = draw;
    return el;
  }
  const code = field('Currency');
  if (!overview || !codes.length) code.add(new Option('All currencies', ''));
  codes.forEach(c => code.add(new Option(c, c)));
  if (overview) code.disabled = codes.length < 2;
  const start = overview ? null : field('From', 'date');
  const end = overview ? null : field('Through', 'date');
  if (overview) {
    action(bar,'+ New invoice',()=>$('#newInvoice').click(),true);
    if (!db.business) action(filters,'Set up your business',()=>$('#business').click(),true);
    action(filters,'View reports',()=>go('Reports'));
  } else {
    action(filters,'Reset',()=>{start.value = end.value = code.value = '';draw()});
    add(card,'p','Invoices use issue date and current payment status. Expenses use the payment date.');
  }
  const body = add(card,'div','');
  function showBills(term = '', selection = 'All') {
    $('#search').value = term;
    filter.value = selection;currencyChoice.value=code.value || 'All';
    go('Invoices');
    resetInvoices();
  }
  function block(parent, label) {
    const section = add(parent,'section','');
    section.className = 'panel report-block';
    const heading = add(section,'div','');
    heading.className = 'bar';
    add(heading,'h2',label);
    return [section,heading];
  }
  function empty(parent,text) {
    add(parent,'p',text).className = 'report-empty';
  }
  function draw() {
    body.replaceChildren();
    const from = start?.value || '', to = end?.value || '';
    if (from && to && from > to) return empty(body,'Choose a start date on or before the end date.');
    const {bills,costs,totals} = reportSnapshot(db.invoices,expenses,from,to,code.value);
    if (overview) {
      const metrics = add(body,'div',''); metrics.className = 'metrics';
      const amounts = totals[0] || ['',0,0];
      const formatted = amount => [code.value,format(amount)].filter(Boolean).join(' ');
      const overdue = bills.filter(i => status(i,date) === 'Overdue');
      for (const [label,value,handler] of [
        ['Total revenue',formatted(amounts[1]),()=>go('Reports')],
        ['Clients',db.clients.length,()=>go('Clients')],
        ['Outstanding',formatted(amounts[2]),()=>go('Reports')],
        ['Overdue invoices',overdue.length,()=>showBills('','Overdue')]
      ]) add(action(metrics,label,handler),'b',value);
      const pair = add(body,'div',''); pair.className = 'report-pair';
      const [recent,heading] = block(pair,'Recent invoices');
      action(heading,'View all',()=>showBills());
      if (!bills.length) {
        empty(recent,db.invoices.length?'No invoices in this currency.':'Create your first invoice to track payments.');
        action(recent,'Create invoice',()=>$('#newInvoice').click(),true);
      } else {
        list(recent,['Invoice','Client','Status','Total'],bills.slice(0,5).map(i =>
          [i,[i.number,i.client,status(i,date),format(i.amount)]]));
        [...recent.querySelectorAll('tbody tr')].forEach(row=>{
          const cell=row.cells[0], number=cell.textContent;
          cell.replaceChildren();
          action(cell,number,()=>showBills(number));
        });
      }
      const [revenue] = block(pair,'Revenue overview');
      add(revenue,'p','Paid invoices by month issued · Last six months');
      const current = new Date();
      const monthly = new Map();
      for (const bill of bills) if (bill.paid) {
        const month = bill.issued.slice(0,7);
        monthly.set(month,(monthly.get(month)||0)+Math.round(bill.amount*100));
      }
      const months = Array.from({length:6},(_,i)=>{
        const d = new Date(current.getFullYear(),current.getMonth()-5+i,1);
        const month = d.toLocaleDateString('sv-SE').slice(0,7);
        return [month,d.toLocaleDateString(undefined,{month:'short'}),monthly.get(month)||0];
      });
      const max = Math.max(...months.map(row=>row[2]));
      if(!max) empty(revenue,'No paid invoices issued in this period.');
      else {
        const plot=add(revenue,'div','');plot.className='revenue-bars'
        for (const [month,label,sum] of months) {
          const button=action(plot,'',()=>showBills(month,'Paid'))
          button.disabled=!sum
          button.title=label+' · '+formatted(sum/100)
          add(button,'span',format(sum/100))
          const track=add(button,'div','')
          const fill=add(track,'div','')
          fill.style.height=(100*sum/max)+'%'
          add(button,'small',label)
        }
      }
      const [tasks,tools]=block(body,'Business activity');
      action(tools,'View history',()=>go('History'));
      action(tasks,'Low stock · '+records('Inventory').filter(p=>p.stock<=p.threshold).length,()=>go('Inventory'));
      action(tasks,'Open tasks · '+records('Tasks').filter(t=>t.stage!=='Done').length,()=>go('Tasks'));
      return;
    }
    function register(title,columns,rows) {
      const [section,heading] = block(body,title);
      if (!rows.length) return empty(section,'No matching records.');
      const period = [from || 'start',to || 'latest'].join(' to ');
      const file = [title,code.value,from||to?period:'All dates'].filter(Boolean).join(' - ');
      action(heading,'Excel',()=>excel(file,columns,rows));
      const displayRows = rows.map(row=>row.map(format));
      action(heading,'Print / PDF',()=>{
        const paper = $('article');
        paper.replaceChildren();
        add(paper,'b',db.business || 'BlizFlow');
        add(paper,'h1',file);
        list(paper,columns,displayRows.map(row=>[null,row]));
        printOptions();
      });
      const output=add(section,'div','');
      let index=0;
      function drawPage(){
        output.replaceChildren();
        list(output,columns,displayRows.slice(index,index+100).map(row=>[null,row]));
        if(rows.length<=100)return;
        const line=add(output,'div','');line.className='bar';
        action(line,'Previous',()=>{index-=100;drawPage()}).disabled=index===0;
        add(line,'span',(index+1)+'–'+Math.min(rows.length,index+100)+' of '+rows.length);
        action(line,'Next',()=>{index+=100;drawPage()}).disabled=index+100>=rows.length;
      }
      drawPage();
    }
    register('Business summary',['Currency','Received','Outstanding','Expenses','Received less expenses'],totals);
    register('Invoice register',['Invoice','Client','Issued','Due','Status','Currency','Total'],
      bills.map(i=>[i.number,i.client,i.issued,i.due,status(i,date),i.currency,i.amount]));
    register('Expense register',['Date','Description','Category','Currency','Total'],
      costs.map(i=>[i.date,i.title,i.category,i.currency,i.amount]));
  }
  draw();
}
