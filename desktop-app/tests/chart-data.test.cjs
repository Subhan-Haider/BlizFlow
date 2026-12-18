const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const source = fs.readFileSync(path.join(__dirname,'../renderer/chart-data.js'),'utf8')
const {chartData,chartMetrics}=new Function(source+';return {chartData,chartMetrics}')()
const bill={issued:'2026-03-01',amount:0.3,number:'A1',client:'Example',currency:'CAD',paid:true}
const expense={date:'2026-03-01',title:'Rail',category:'Travel',currency:'CAD',amount:0.1}
const db={
 Accounting:[{title:'Receipt',date:'2026-03-01',debit:'Cash',credit:'Sales',amount:9,currency:'CAD'}],
 invoices:[bill,{...bill,number:'A2',paid:false},{...bill,currency:'USD',amount:900},
  {...bill,number:'A3',saleId:'abc',stockMoves:[{sku:'SKU',quantity:2}]}],
 Expenses:[expense],Inventory:[{sku:'SKU',title:'Book',stock:8,threshold:3,currency:'CAD'}],
 Quotes:[{client:'Example',description:'Book',amount:15,currency:'CAD'}],
 Projects:[{title:'Album',client:'Example',stage:'Planned'}],
 Tasks:[{title:'Art',project:'Album',stage:'Done'}],
 Deals:[{title:'Book',stage:'Lead',amount:8,currency:'CAD'}],
 Orders:[{title:'Book',stage:'Shipped',amount:8,currency:'CAD'}]
}
const get=(metric,options={})=>chartData(metric,{db,currency:'CAD',...options})
test('Every chart handles empty workspaces and keeps drill-down aligned with values',()=>{
 for (const metric of Object.keys(chartMetrics)){
  assert.deepEqual(get(metric,{db:{}}).labels,[])
  const {labels,series}=get(metric)
  assert(labels.length>0,metric)
  for(const s of series){
   assert.equal(s.values.length,labels.length)
   assert.equal(s.rows.length,labels.length)
   assert(s.values.every(Number.isFinite))
   s.rows.forEach((rows,i)=>{if(s.values[i])assert(rows.length>0)})
   assert(!s.rows.flat().join(' ').includes('USD'))
  }
 }
})
test('Reported totals stay in one currency and agree with source records',()=>{
 const totals=metric=>get(metric).series.map(s=>s.values.reduce((a,b)=>a+b,0))
 assert.deepEqual(totals('revenue'),[0.6,0.1,0.5])
 assert.deepEqual(totals('invoices'),[2,1])
 assert.deepEqual(totals('payments'),[0.6])
 assert.deepEqual(totals('distribution'),[3])
 assert.deepEqual(totals('inventory'),[8,3])
 assert.deepEqual(totals('products'),[2])
 assert.deepEqual(totals('growth'),[1])
 assert.deepEqual(totals('pos'),[0.3])
 assert.deepEqual(get('revenue',{currency:''}).series[0].values,[0.6])
 assert.deepEqual(get('revenue',{currency:'USD'}).series[0].values,[900])
 assert.deepEqual(get('payments').labels,['Method not recorded','Cash · POS'])
})
test('Equal-length periods align by day, even across DST; calendar weeks start Monday',()=>{
 const options={db:{invoices:[bill,{...bill,issued:'2026-03-08',amount:42}]},compare:true,from:'2026-03-08',to:'2026-03-14'}
 for(const [period,label] of Object.entries({day:'2026-03-08',week:'2026-03-02',month:'2026-03',quarter:'2026 Q1',year:'2026'})){
  const {labels,series}=get('revenue',{...options,period})
  assert.deepEqual(labels,[label])
  assert.equal(series[0].values[0],42)
  assert.equal(series[3].values[0],0.3)
  assert.match(series[3].rows[0][0],/2026-03-01/)
 }
 assert.deepEqual(get('revenue',{from:'2026-03-10',to:'2026-03-01'}).labels,[])
})
test('Large repeated payments preserve cents and every drill-down row',()=>{
 const data=get('revenue',{db:{invoices:Array(50000).fill(bill)}})
 assert.deepEqual(data.series[0].values,[15000])
 assert.equal(data.series[0].rows[0].length,50000)
})
test('Snapshot currencies are isolated and nonfinancial stages remain visible',()=>{
 for (const metric of ['inventory','orders','deals','quotes'])
   assert.deepEqual(get(metric,{currency:'USD'}).labels,[])
 assert.deepEqual(get('projects',{currency:'USD'}).labels,['Planned'])
 assert.deepEqual(get('tasks',{currency:'USD'}).labels,['Done'])
 assert.deepEqual(get('quotes',{currency:''}).series[0].values,[15])
})
test('A legacy unmarked invoice never creates evidence of a cash or SKU sale',()=>{
 const options={db:{invoices:[{...bill,description:'1 × Book @ CAD 0.30'}]}}
 assert.deepEqual(get('pos',options).labels,[])
 assert.deepEqual(get('products',options).labels,[])
 assert.deepEqual(get('payments',options).labels,['Method not recorded'])
})
