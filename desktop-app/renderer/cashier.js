// Carts are temporary and scoped to the active window and workspace.
const openCarts = new Map();

function cashier(card, bar) {
  const workspace = sessionInfo.id;
  const cart = openCarts.get(workspace) || new Map();
  const products = records('Inventory');
  const inventory = new Map(products.map(p => [p.sku, p]));
  action(bar, '+ product', () => editRecord('Inventory'));
  const held=records('HeldSales')
  action(bar,'Held sales ('+held.length+')',()=>{
    const el=popup('Held sales')
    add(el,'p','Saved carts use current prices. Stock is checked again when you resume.')
    if(!held.length)add(el,'p','Add products to a cart and select Hold sale to save it here.')
    for(const ticket of held){
      const section=add(el,'section','')
      add(section,'h3',ticket.title)
      add(section,'p',ticket.items.map(l=>l.quantity+' × '+l.sku).join(' · '))
      action(section,'Resume',()=>{
        if(cart.size)return alert('Hold or clear the current cart first.')
        const restored=new Map()
        for(const line of ticket.items){
          const p=inventory.get(line.sku)
          if(!p||p.id!==line.productId)return alert('Product unavailable: '+line.sku)
          restored.set(p.sku,{product:p,quantity:line.quantity})
        }
        try{summary(restored)}catch(e){return alert(e.message)}
        for(const [key,value] of restored)cart.set(key,value)
        cart.ticket=ticket
        utility.close();refreshCart()
      },true)
      action(section,'Discard',()=>{
        if(cart.ticket?.id===ticket.id)return alert('Clear the current cart first.')
        if(confirm('Delete this held sale?')&&save({...db,HeldSales:held.filter(t=>t!==ticket)}))utility.close()
      })
    }
  })
  function hold(){
    edit('Hold sale',[['title','Name this cart','text',cart.ticket?.title||'']],({title})=>{
      const ticket={title,id:cart.ticket?.id||crypto.randomUUID(),
       items:Array.from(cart,([sku,{product,quantity}])=>({sku,productId:product.id,quantity}))}
      if(!title||!cart.size)return false
      openCarts.delete(workspace)
      if(save({...db,HeldSales:[ticket,...held.filter(t=>t.id!==ticket.id)]}))return true
      openCarts.set(workspace,cart);return false
    })
  }
  card.classList.add('cashier-layout')
  const counter=add(card,'div','')
  add(counter,'h2','Product catalog')
  add(counter, 'p', 'Record cash already received. No card is charged. Hold a sale to keep it after closing this window.');
  const scan = add(counter, 'input', '');
  scan.placeholder = 'Scan SKU or find product';
  scan.setAttribute('aria-label', 'Scan SKU or find product');
  const message = add(counter, 'p', '');
  message.setAttribute('role', 'status');
  const basket = add(card, 'section', '');
  const catalog = add(counter, 'section', '');
  basket.className='sale-basket';

  function summary(items) {
    if (inventory.size !== products.length) throw Error('Resolve duplicate SKUs before selling.');
    const first = items.values().next().value;
    if (!first || items.size > 20) throw Error('Choose between 1 and 20 products.');
    const lines = [];
    for (const [sku, { product, quantity }] of items) {
      const p = inventory.get(sku);
      if (!p || p.id !== product.id || p.amount !== product.amount || p.currency !== product.currency || p.title !== product.title)
        throw Error('Product changed. Remove it and add it again.');
      if (p.currency !== first.product.currency) throw Error('Use a separate cart for each currency.');
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > p.stock)
        throw Error(p.title + ' has ' + p.stock + ' units available.');
      lines.push({ sku, description: p.title, price: p.amount, quantity });
    }
    const totals = calculateInvoice(lines, 0, 0);
    if (!totals) throw Error('Check prices and quantities.');
    return { ...totals, lines, currency: first.product.currency };
  }

  function checkout(product) {
    if (!db.business) return $('#business').click();
    const saleId = crypto.randomUUID();
    const fields = [['client', 'Customer', [...new Set(['Walk-in', ...db.clients])]]];
    if (product) fields.unshift(['quantity', 'Quantity available: ' + product.stock, 'number', 1]);
    fields.push(['cash','Cash tendered (optional for exact payment)','number'])
    const title = product ? product.title + ' · ' + money(product) : money(summary(cart));
    edit('Cash received · ' + title, fields, ({ client, quantity, cash }) => {
      if (sessionInfo.id !== workspace || products !== records('Inventory') || db.invoices.some(i => i.saleId === saleId))
        return alert('Sale changed or already recorded. Check Invoices before continuing.');
      const items = product ? new Map([[product.sku, { product, quantity: Number(quantity) }]]) : cart;
      let sale;
      try { sale = summary(items); } catch (error) { return alert(error.message); }
      const due=Math.round(sale.amount*100)
      const cashCents=cash?Math.round(Number(cash)*100):due
      if(!Number.isSafeInteger(cashCents)||cashCents<due)return alert('Cash received is less than the total.')
      if(cart.ticket&&!held.some(t=>t.id===cart.ticket.id))return alert('Held sale changed. Reload the workspace.')
      const bill = invoice({ ...sale, saleId,cashCents, client, paid: true, due: today(),
        description: sale.lines.map(l => l.description).join(', ') });
      const next=invoiceStock(db,bill)
      if(cart.ticket)next.HeldSales=held.filter(t=>t.id!==cart.ticket.id)
      openCarts.delete(workspace);
      if (!save(next)) {
        if (cart.size) openCarts.set(workspace, cart);
        return false;
      }
      const proof=add($('#module>.bar'),'div','')
      proof.className='sale-confirmed'
      add(proof,'strong','Paid · '+bill.number+' · '+money(bill))
      add(proof,'span','Change · '+sale.currency+' '+((cashCents-due)/100).toFixed(2))
      action(proof,'Print receipt',()=>printInvoices([{...bill,notes:[
       'Cash received · '+sale.currency+' '+(cashCents/100).toFixed(2),
       'Change · '+sale.currency+' '+((cashCents-due)/100).toFixed(2),db.note
      ].filter(Boolean).join('\n')}]))
      action(proof,'Dismiss',()=>proof.remove())
      return true;
    })
    const form=$('form')
    const detail=add($('#fields'),'output','')
    detail.className='cash-total'
    detail.setAttribute('aria-live','polite')
    function showTotal(){
      const total=product?Math.round(product.amount*100)*form.elements.quantity.valueAsNumber:Math.round(summary(cart).amount*100)
      const tender=form.elements.cash
      const change=tender.value?Math.round(tender.valueAsNumber*100)-total:0
      const currency=product?.currency||summary(cart).currency
      detail.textContent=Number.isFinite(change)?currency+' '+(total/100).toFixed(2)+' due · '+(change<0?'Short ':'Change ')+(Math.abs(change)/100).toFixed(2):'Enter a whole quantity.'
    }
    form.oninput=showTotal;showTotal()
  }

  function change(product, step) {
    const quantity = (cart.get(product.sku)?.quantity || 0) + step;
    if (step > 0) {
      try { summary(new Map(cart).set(product.sku, { product, quantity })); }
      catch (error) { message.textContent = error.message; scan.select(); return; }
    }
    if (quantity > 0) cart.set(product.sku, { product, quantity });
    else cart.delete(product.sku);
    refreshCart();
  }

  function refreshCart() {
    if (cart.size) openCarts.set(workspace, cart);
    else {delete cart.ticket;openCarts.delete(workspace)}
    scan.value = '';
    message.textContent = '';
    drawCart();
    drawProducts();
    scan.focus();
  }

  function drawCart() {
    basket.replaceChildren();
    if (!cart.size){
      add(basket,'h2','Cart')
      emptyModule(basket,'shopping-cart','Cart is empty','Scan a SKU or select Add to start a sale.')
      return
    }
    const row = add(basket, 'div', '');
    row.className = 'bar';
    add(row, 'h2', cart.ticket?.title||'Cart');
    action(row,'Hold sale',hold)
    try {
      const sale = summary(cart);
      action(row, 'Record cash · ' + money(sale), () => checkout(), true);
    } catch (error) { message.textContent = error.message; }
    action(row, cart.ticket?'Close held cart':'Clear cart', () => { cart.clear(); refreshCart(); });
    list(basket, ['Item', 'Qty', 'Unit price'], [...cart.values()].map(item =>
      [item, [item.product.title, item.quantity, money(item.product)]]), (cell, { product, quantity }) => {
      action(cell, '−', () => change(product, -1)).title = 'Decrease quantity';
      action(cell, '+', () => change(product, 1)).title = 'Increase quantity';
      action(cell, 'Remove', () => change(product, -quantity));
    });
  }

  function drawProducts() {
    catalog.replaceChildren();
    if (inventory.size !== products.length) {
      message.textContent = 'Resolve duplicate SKUs in Inventory before selling.';
      return;
    }
    const term = scan.value.trim().toLowerCase();
    const matches = products.filter(p => (p.sku + ' ' + p.title).toLowerCase().includes(term));
    if (matches.length > 50) add(catalog, 'p', 'Showing the first 50 matches. Refine your search for more.');
    list(catalog, ['Product', 'SKU', 'Available', 'Price'], matches.slice(0, 50).map(p =>
      [p, [p.title, p.sku, Math.max(0,p.stock-(cart.get(p.sku)?.quantity||0)), money(p)]]), (cell, product) => {
      action(cell, 'Add', () => change(product, 1)).disabled = product.stock <= (cart.get(product.sku)?.quantity||0);
      if (!cart.size && product.stock > 0) action(cell, 'Sell', () => checkout(product), true);
    });
  }
  scan.oninput = drawProducts;
  scan.onkeydown = event => {
    if (event.key !== 'Enter' || event.repeat || inventory.size !== products.length) return;
    event.preventDefault();
    const p = inventory.get(scan.value.trim());
    if (p) change(p, 1);
    else { message.textContent = 'No exact SKU match.'; scan.select(); }
  };
  drawCart();
  drawProducts();
  scan.focus();
}
