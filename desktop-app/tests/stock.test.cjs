const test=require('node:test')
const assert=require('node:assert/strict')
const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'../renderer/stock.js'),'utf8')
const {invoiceStock,recordStock}=new Function('window',code+';return {invoiceStock,recordStock}')({})
const db={Inventory:[{sku:'A',stock:5,currency:'CAD'},{sku:'B',stock:4,currency:'USD'}],invoices:[]}
const line={sku:'A',quantity:2}
test('Group repeated products while excluding service lines',()=>{
 const out=invoiceStock(db,{currency:'CAD',lines:[line,line,{quantity:8}]})
 assert.equal(out.Inventory[0].stock,1)
 assert.deepEqual(out.invoices[0].stockMoves,[{sku:'A',quantity:4}])
 assert.equal(db.Inventory[0].stock,5)
})
test('Reject oversales, missing items, mixed currencies and fractional units atomically',()=>{
 for(const item of [{...line,quantity:4},{...line,sku:'C'},{...line,sku:'B'},{...line,quantity:1.2}])
   assert.throws(()=>invoiceStock(db,{currency:'CAD',lines:[line,item]}))
 assert.equal(db.Inventory[0].stock,5)
})
test('Shipment deducts once, cancellation reverses, consumed receipts cannot be deleted',()=>{
 const shipped={...line,currency:'CAD',stage:'Shipped'}
 const a=recordStock(db,'Orders',null,shipped)
 const b=recordStock(a,'Orders',shipped,{...shipped,stage:'Completed'})
 assert.equal(b.Inventory[0].stock,3)
 assert.equal(b.Inventory[0].adjustments.length,1)
 assert.equal(recordStock(b,'Orders',shipped,{...shipped,stage:'Cancelled'}).Inventory[0].stock,5)
 assert.throws(()=>recordStock(b,'Expenses',{...shipped,quantity:4},null))
})
