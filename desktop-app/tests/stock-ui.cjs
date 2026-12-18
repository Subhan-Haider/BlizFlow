const assert=require('node:assert/strict')
module.exports=async run=>{
 const result=await run(`(()=>{
  const stock=()=>db.Inventory[0].stock
  const steps=[stock()]
  window.alert=text=>{throw Error(text)}
  window.confirm=()=>true
  const open=page=>document.querySelector('nav [data-page="'+page+'"]').click()
  const click=name=>{
   const el=[...document.querySelectorAll('main>section button')].find(b=>b.textContent===name&&b.offsetWidth)
   if(!el)throw Error('Missing '+name)
   el.click()
  }
  const form=document.querySelector('form')
  function chooseProduct(qty){
   const picker=form.querySelector('.sku-picker')
   picker.value='A123';picker.dispatchEvent(new Event('change'))
   const units=form.querySelector('.line')?form.elements.quantity:picker.parentElement.nextElementSibling.querySelector('input')
   units.value=qty;units.dispatchEvent(new Event('input',{bubbles:true}))
  }
  function submit(){
   form.requestSubmit()
   if(form.closest('dialog').open)throw Error('Invalid '+form.innerText)
   steps.push(stock())
  }
  open('Invoices');click('+ New invoice');chooseProduct(1);submit()
  document.querySelector('#invoices tbody button').click();steps.push(stock())
  open('Quotes');click('+ quote');chooseProduct(1);submit()
  click('Invoice');steps.push(stock())
  open('Orders');click('+ order');chooseProduct(2);submit()
  for(const stage of ['Shipped','Completed','Cancelled']){
   const input=document.querySelector('.op-move')
   input.value=stage;input.dispatchEvent(new Event('change'));steps.push(stock())
  }
  open('Expenses');click('+ expense');chooseProduct(5);form.elements.amount.value=10;submit()
  click('Edit');chooseProduct(3);submit()
  click('Delete');steps.push(stock())
  return steps
 })()`)
 assert.deepEqual(result,[4,3,3,3,2,2,0,0,2,7,5,2])
 const saved=await run("desktop.request('load')")
 assert.equal(saved.data.Inventory[0].stock,2)
 assert.equal(saved.data.invoices[0].stockMoves[0].quantity,1)
 const cash=await run(`(()=>{
   document.querySelector('nav [data-page="Point of sale"]').click()
   const scan=document.querySelector('.cashier-layout input')
   scan.value='A123'
   scan.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))
   window.press=name=>{
    const button=[...document.querySelectorAll('#module button,#utility button')].find(b=>b.offsetWidth&&b.textContent.startsWith(name))
    if(!button)throw Error('Missing '+name)
    button.click()
   }
   press('Hold sale')
   const form=document.querySelector('form')
   form.elements.namedItem('title').value='Counter 1'
   form.requestSubmit()
   const heldStock=db.Inventory[0].stock
   press('Held sales');press('Resume');press('Record cash')
   form.elements.cash.value='10'
   form.elements.cash.dispatchEvent(new Event('input',{bubbles:true}))
   const detail=form.querySelector('output').textContent
   form.requestSubmit()
   return [heldStock,detail,db.Inventory[0].stock,db.HeldSales.length,db.invoices[0].cashCents]
 })()`)
 assert.deepEqual(cash,[2,'CAD 3.50 due · Change 6.50',1,0,1000])
 const order=await run(`(()=>{
   document.querySelector('nav [data-page=Orders]').click()
   press('Edit')
   const form=document.querySelector('form')
   form.querySelector('.sku-picker').parentElement.nextElementSibling.querySelector('input').value=1
   form.elements.stage.value='Shipped'
   form.requestSubmit()
   const after=db.Inventory[0].stock
   press('Invoice order')
   return [after,db.Inventory[0].stock,db.Orders[0].invoiceNumber===db.invoices[0].number,!!db.invoices[0].orderId]
 })()`)
 assert.deepEqual(order,[0,0,true,true])
 console.log('PASS SKU scan, hold, resume, cash tender and change')
 console.log('PASS inventory through invoice, payment, quote, order and expense changes')
}
