// All monetary series aggregate integer minor units in one workspace currency.
// Invoice dates are issue dates. The desktop schema has no payment timestamp.
const chartMetrics = {
  journal: 'Debits and credits by account',
  revenue: 'Paid, expenses & net by issue / expense date',
  invoices: 'Paid and unpaid invoice counts',
  status: 'Invoice amounts by status',
  expenses: 'Expenses over time',
  categories: 'Expenses by category',
  customers: 'Paid invoices by customer',
  growth: 'Distinct invoiced clients per period',
  inventory: 'Current stock and low-stock thresholds',
  products: 'Units sold by SKU',
  pos: 'Point of sale · cash sales',
  payments: 'Paid amounts by recorded method',
  distribution: 'Invoice amount distribution',
  deals: 'CRM · current stages',
  orders: 'Orders · current stages',
  quotes: 'All quoted amounts by client',
  projects: 'Projects · current stages',
  tasks: 'Tasks · current stages'
}

function chartData(metric, {db, records = key => db[key] || [], currency, from, to, period='month', compare=false}) {
  const bills = db.invoices || []
  const ordersById=metric==='products'?new Map(records('Orders').map(o=>[o.id,o])):null
  const costs = records('Expenses')
  const config = {
    journal: ['Debit','Credit'], revenue: ['Paid','Expenses','Paid less expenses'], invoices: ['Paid','Unpaid'],
    status: ['Invoiced'], expenses: ['Expenses'], categories: ['Expenses'],
    customers: ['Paid'], growth: ['Clients'], inventory: ['Stock','Threshold'],
    products: ['Units sold'], pos: ['Cash sales'], payments: ['Paid'],
    distribution: ['Invoices'], deals: ['Deals'], orders: ['Orders'],
    quotes: ['Quoted'], projects: ['Projects'], tasks: ['Tasks']
  }
  const names = config[metric]
  if (!Array.isArray(names)) throw Error('Unknown chart metric')
  const units = {invoices:'invoices', growth:'clients', inventory:'units', products:'units',
    distribution:'invoices', deals:'deals', orders:'orders', projects:'projects', tasks:'tasks'}
  const isMoney = !units[metric]
  const timed = ['revenue','expenses','invoices','pos','growth'].includes(metric)
  const snapshot = ['deals','orders','inventory','quotes','projects','tasks'].includes(metric)
  const first = metric==='journal'?records('Accounting')[0]:metric==='quotes' ? records('Quotes')[0] :
    ['expenses','categories'].includes(metric) ? costs[0] : bills[0] || costs[0]
  const code = currency || first?.currency
  const filterCode = isMoney || metric==='distribution' ? code : currency
  const selected = item => !filterCode || item.currency===filterCode
  const unit = units[metric] || code || ''
  const day = 86400000
  const iso = n => new Date(n).toISOString().slice(0,10)
  const span = Date.parse(to) - Date.parse(from) + day
  const previous = !!(compare && !snapshot && span > 0)
  const priorStart = previous ? iso(Date.parse(from)-span) : ''
  const series = (previous ? names.concat(names.map(n=>'Previous · '+n)) : names)
    .map(name=>({name,values:[],rows:[]}))
  const groups = new Map()
  const calendar = date => {
    switch(period){
      case 'day': return date
      case 'week': {
        const d = new Date(date)
        return iso(d.getTime()-((d.getUTCDay()+6)%7)*day)
      }
      case 'quarter': return date.slice(0,4)+' Q'+Math.ceil(Number(date.slice(5,7))/3)
      case 'year': return date.slice(0,4)
      default: return date.slice(0,7)
    }
  }
  // Align equal-length ranges by day offset, including across DST transitions.
  function range(date){
    if (!date || (to && date>to)) return -1
    if (!from || date>=from) return 0
    return previous && date>=priorStart ? names.length : -1
  }
  function post(key, index, value, row, client){
    if (!groups.has(key)) groups.set(key, new Map())
    const group = groups.get(key)
    if (!group.has(index)) group.set(index,{total:0,rows:[],clients:client ? new Set() : null})
    const entry = group.get(index)
    if (entry.clients) {
      entry.clients.add(client)
      entry.total = entry.clients.size
    } else entry.total += value
    entry.rows.push(row)
  }
  function describe(item){
    return [item.issued || item.date || item.due,item.number,item.client,item.title,
      item.currency+' '+item.amount.toFixed(2),item.issued ? (item.paid?'Paid':'Unpaid') : item.category || item.stage]
      .filter(Boolean).join(' · ')
  }
  if(metric==='journal'){
    for(const item of records('Accounting')){
      const i=range(item.date)
      if(i<0||!selected(item))continue
      const value=Math.round(item.amount*100)
      const row=describe(item)+' · '+item.debit+' / '+item.credit
      post(item.debit,i,value,row)
      post(item.credit,i+1,value,row)
    }
  } else if (metric==='inventory'){
    for (const item of records('Inventory')) if (selected(item)){
      const label = item.sku+' · '+item.title
      const row = label+' · '+item.stock+' in stock · threshold '+item.threshold
      post(label,0,item.stock,row)
      post(label,1,item.threshold,row)
    }
  } else if (metric==='quotes'){
    for (const item of records('Quotes')) if (selected(item))
      post(item.client,0,Math.round(item.amount*100),describe(item)+' · '+item.description)
  } else if (metric==='projects' || metric==='tasks'){
    for (const item of records(names[0]))
      post(item.stage,0,1,[item.due,item.title,item.project||item.client,item.stage].join(' · '))
  } else if (snapshot){
    for (const item of records(names[0])) if (selected(item)) post(item.stage,0,1,describe(item))
  } else if (!from || !to || from<=to){
    let width=1
    if (metric==='distribution'){
      let max=0
      for (const bill of bills) if (selected(bill) && range(bill.issued)>=0)
        max=Math.max(max,Math.round(bill.amount*100))
      width=Math.max(1,Math.ceil((max+1)/10))
      if(max)for(let n=0;n<=max;n+=width) groups.set(n,new Map())
    }
    const bucket = (date,i) => calendar(i ? iso(Date.parse(date)+span) : date)
    if (metric!=='categories' && metric!=='expenses') for(const bill of bills){
      const i=range(bill.issued)
      if (i<0 || !selected(bill)) continue
      const value=Math.round(bill.amount*100)
      const row=describe(bill)
      const key=timed ? bucket(bill.issued,i) : ''
      switch(metric){
        case 'revenue':
          if (bill.paid) {post(key,i,value,row);post(key,i+2,value,row)}
          break
        case 'invoices': post(key,i+(bill.paid?0:1),1,row);break
        case 'status': post(bill.paid?'Paid':'Unpaid',i,value,row);break
        case 'growth': if(bill.client && bill.client!=='Walk-in') post(key,i,1,row,bill.client);break
        case 'customers': if(bill.paid) post(bill.client,i,value,row);break
        case 'products':
          if(bill.orderId&&ordersById.has(bill.orderId)){
            const order=ordersById.get(bill.orderId)
            if(order.sku&&order.invoiceNumber===bill.number)post(order.sku,i,order.quantity,row+' · '+order.quantity+' × '+order.sku)
          }
          for(const move of bill.stockMoves || []) post(move.sku,i,move.quantity,row+' · '+move.quantity+' × '+move.sku)
          break
        case 'pos': if(bill.saleId && bill.paid) post(key,i,value,row);break
        case 'payments': if(bill.paid) post(bill.saleId?'Cash · POS':'Method not recorded',i,value,row);break
        case 'distribution': post(Math.floor(value/width)*width,i,1,row);break
      }
    }
    if (['revenue','categories','expenses'].includes(metric)) for (const cost of costs){
      const i=range(cost.date)
      if (i<0 || !selected(cost)) continue
      const key=timed ? bucket(cost.date,i) : cost.category
      const value=Math.round(cost.amount*100)
      const row=describe(cost)
      if (metric==='revenue'){post(key,i+1,value,row);post(key,i+2,-value,row)}
      else post(key,i,value,row)
    }
    if(metric==='distribution'){
      const labels=[...groups.keys()].map(n=>code+' '+(n/100).toFixed(2)+'–'+((n+width-1)/100).toFixed(2))
      return finish([...groups.keys()],labels)
    }
  }
  const keys=[...groups.keys()]
  if(timed) keys.sort()
  else if(metric!=='status') keys.sort((a,b)=>(groups.get(b).get(0)?.total||0)-(groups.get(a).get(0)?.total||0))
  return finish(keys,keys)

  function finish(keys,labels){
    keys.forEach(key=>series.forEach((s,i)=>{
      const entry=groups.get(key).get(i)
      s.values.push((entry?.total||0)/(isMoney?100:1))
      s.rows.push(entry?.rows||[])
    }))
    return {labels,series,unit}
  }
}
