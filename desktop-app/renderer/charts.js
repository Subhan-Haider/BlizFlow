// Store layout preferences only. Business rows stay inside the active workspace.
const chartSession=new Map()
const activeCharts=new Set()
const chartDefaults={
 journal:'grouped',
 revenue:'financial',invoices:'stacked',status:'doughnut',expenses:'area',categories:'treemap',
 customers:'horizontal',growth:'line',inventory:'grouped',products:'horizontal',pos:'bar',
 payments:'pie',distribution:'histogram',deals:'horizontal',orders:'bar',quotes:'horizontal',
 projects:'bar',tasks:'bar'
}
const chartTitles={revenue:'Financial performance',invoices:'Invoice activity',status:'Invoice balance',
 expenses:'Expense trend',categories:'Expense mix',customers:'Revenue by client',growth:'Active clients',
 inventory:'Stock levels',products:'Best sellers',pos:'POS sales',payments:'Payment methods',
 distribution:'Invoice sizes',deals:'Deal pipeline',orders:'Order status'}
function compatibleWidget(metric,type){
 if(['gauge','progress'].includes(type))metric='invoices'
 if(type==='histogram')metric='distribution'
 if(type==='calendar'&&!['revenue','growth','invoices','expenses','pos'].includes(metric))metric='revenue'
 return {metric,type}
}
const widgetFor=metric=>({metric,type:chartDefaults[metric]||'bar'})
function chartLayout(name){
 const key=sessionInfo.id+':'+name
 if(!chartSession.has(key)){
  let saved
  try{saved=JSON.parse(localStorage.getItem('charts-v1:'+key))}catch{}
  const metrics=name==='Overview'?['revenue','status']:['revenue','categories','invoices','customers']
  const widgets=Array.isArray(saved?.widgets)?saved.widgets.filter(w=>w&&Object.hasOwn(chartMetrics,w.metric)&&Object.hasOwn(chartTypes,w.type)):metrics.map(widgetFor)
  chartSession.set(key,{widgets,period:saved?.period||'month'})
 }
 return chartSession.get(key)
}
function chartShortcut(parent,name){
 const targets={Accounting:'journal',Invoices:'invoices',Clients:'customers',Expenses:'categories',Inventory:'inventory',
  'Point of sale':'pos',Deals:'deals',Orders:'orders',Quotes:'quotes',Projects:'projects',Tasks:'tasks'}
 const metric=targets[name]
 if(!chartMetrics[metric])return
 action(parent,'Analytics',()=>{
  const state=chartLayout('Reports')
  const others=state.widgets.filter(w=>w.metric!==metric)
  state.widgets=[state.widgets.find(w=>w.metric===metric)||widgetFor(metric),...others]
  go('Reports')
  panel.querySelector('.chart-board')?.scrollIntoView({block:'start'})
 })
}
function disposeCharts(){
 for(const destroy of activeCharts)destroy()
 activeCharts.clear()
}
function chartSelect(parent,label,choices,value,onchange){
 const el=add(parent,'select','')
 el.setAttribute('aria-label',label)
 el.title=label
 for(const [id,name] of Object.entries(choices))el.add(new Option(name,id))
 el.value=value
 el.onchange=()=>onchange(el.value)
 return el
}
function chartRows(data,seriesIndex,pointIndex){
 const s=data.series[seriesIndex]
 if(!s)return
 const rows=pointIndex<0?s.rows.flat():s.rows[pointIndex]||[]
 const el=popup(s.name+' · '+(pointIndex<0?'All records':data.labels[pointIndex]))
 const list=add(el,'ol','')
 list.className='chart-rows'
 let i=0
 const more=action(el,'Show more',()=>{
  for(const text of rows.slice(i,i+100))add(list,'li',text)
  i+=100
  more.hidden=i>=rows.length
 })
 more.click()
 if(!rows.length)add(el,'p','No source records for this point.')
}
function chartTable(data,title){
 const el=popup(title+' · '+data.unit)
 const table=add(el,'table','')
 const header=add(table,'tr','')
 for(const text of ['Group',...data.series.map(s=>s.name)])add(header,'th',text)
 let i=0
 const more=action(el,'Show more',()=>{
  for(const [j,label] of data.labels.slice(i,i+50).entries()){
   const index=i+j,row=add(table,'tr','')
   add(row,'td',label)
   data.series.forEach((s,k)=>action(add(row,'td',''),s.values[index].toLocaleString(),()=>chartRows(data,k,index)))
  }
  i+=50
  more.hidden=i>=data.labels.length
 })
 more.click()
}
function mountCharts(parent,state,currency,draw){
 const key=sessionInfo.id+':'+page
 const widgets=state.widgets
 const board=add(parent,'div','')
 board.className='chart-board'
 const top=add(board,'div','')
 top.className='chart-tools'
 add(top,'h2','Analytics'+(currency?' · '+currency:''))
 chartSelect(top,'Group by',{day:'Daily',week:'Weekly',month:'Monthly',quarter:'Quarterly',year:'Yearly'},state.period,v=>{state.period=v;draw()})
 const compare=action(top,'Compare',()=>{
  if(!state.from||!state.to){
   const el=popup('Compare periods')
   add(el,'p','Set From and Through above the report to compare with the preceding range of equal length.')
   action(el,'Use last 30 days',()=>{
    const start=new Date();start.setDate(start.getDate()-29)
    state.from=start.toLocaleDateString('sv-SE');state.to=today();state.compare=true
    utility.close();showPage()
   })
  }else{state.compare=!state.compare;draw()}
 })
 const comparing=!!(state.from&&state.to&&state.compare)
 compare.setAttribute('aria-pressed',String(comparing))
 action(top,'+ Chart',()=>{
  const el=popup('Add chart')
  const metric=chartSelect(el,'Dataset',chartMetrics,'revenue',v=>{type.value=chartDefaults[v]||'bar'})
  const type=chartSelect(el,'Chart type',chartTypes,'financial',()=>{})
  action(el,'Add chart',()=>{
   widgets.push(compatibleWidget(metric.value,type.value))
   utility.close();draw()
   parent.querySelector('.chart-grid')?.lastElementChild?.scrollIntoView({block:'nearest'})
  },true)
 })
 action(top,'Save layout',()=>{
  localStorage.setItem('charts-v1:'+key,JSON.stringify({period:state.period,widgets}))
  notice('Chart layout saved for this workspace')
 })
 action(top,'Reset layout',()=>{
  localStorage.removeItem('charts-v1:'+key);chartSession.delete(key);showPage()
 })
 if(comparing){
  const day=86400000,start=Date.parse(state.from)
  const date=t=>new Date(t).toISOString().slice(0,10)
  add(board,'p','Previous period · '+date(2*start-Date.parse(state.to)-day)+' through '+date(start-day)+' · aligned by day offset')
 }
 const grid=add(board,'div','')
 grid.className='chart-grid'
 let moving=null
 function move(from,to){
  if(from==null||from===to||to<0||to>=widgets.length)return
  widgets.splice(to,0,widgets.splice(from,1)[0]);draw()
 }
 widgets.forEach((widget,index)=>{
  const box=add(grid,'section','')
  box.className='panel chart-box'+(widget.wide?' wide':'')+(widget.tall?' tall':'')
  const head=add(box,'div','')
  head.className='chart-head'
  const grip=action(head,'⠿',()=>configure())
  grip.title='Drag to reorder or press Alt + Left / Right'
  grip.setAttribute('aria-label','Reorder chart')
  grip.draggable=true
  grip.ondragstart=e=>{moving=index;e.dataTransfer.setData('text/plain',String(index))}
  grip.ondragend=()=>{moving=null;grid.querySelectorAll('.target').forEach(b=>b.classList.remove('target'))}
  grip.onkeydown=e=>{
   if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();move(index,index+(e.key==='ArrowLeft'?-1:1))
   }
  }
  box.ondragover=e=>{if(moving!=null){e.preventDefault();box.classList.add('target')}}
  box.ondragleave=()=>box.classList.remove('target')
  box.ondrop=e=>{if(moving!=null){e.preventDefault();e.stopPropagation();move(moving,index);moving=null}}
  const title=chartTitles[widget.metric]||chartMetrics[widget.metric]
  add(head,'h2',title)
  chartSelect(head,'Chart type',chartTypes,widget.type,v=>{Object.assign(widget,compatibleWidget(widget.metric,v),{hidden:[]});draw()})
  const expand=action(head,'⛶',()=>{
   const expanded=box.classList.toggle('expanded')
   expand.title=expanded?'Exit expanded view':'Expand chart'
   expand.textContent=expanded?'Close':'⛶'
   if(expanded)box.focus()
  })
  box.tabIndex=-1
  expand.title='Expand chart'
  expand.setAttribute('aria-label','Toggle fullscreen chart')
  box.onkeydown=e=>{if(e.key==='Escape'&&box.classList.contains('expanded'))expand.click()}
  const menu=action(head,'•••',()=>configure())
  menu.title='Chart settings and export'
  menu.setAttribute('aria-label',menu.title)
  const hint=add(box,'small',chartMetrics[widget.metric])
  hint.title='Select a mark for records. Ctrl + wheel zooms on axes. Drag to pan.'
  if(['inventory','deals','orders','quotes','projects','tasks'].includes(widget.metric))hint.textContent+=' · Current snapshot'
  const plot=add(box,'div','Loading chart…')
  plot.className='chart-plot'
  plot.setAttribute('aria-label',title)
  let instance,data,stopped=false
  const observer=new ResizeObserver(()=>instance?.resize())
  activeCharts.add(()=>{stopped=true;observer.disconnect();instance?.dispose()})
  function configure(){
   const el=popup(title)
   const field=(label,choices,value,change)=>chartSelect(add(el,'label',label),label,choices,value,change)
   function change(o){Object.assign(widget,o);utility.close();draw()}
   field('Dataset',chartMetrics,widget.metric,metric=>{
    change({...widgetFor(metric),focus:0,hidden:[]})
   })
   if(data?.series.length>1&&['pie','doughnut','treemap','funnel','calendar','waterfall'].includes(widget.type)){
    field('First series',Object.fromEntries(data.series.map((s,i)=>[i,s.name])),0,v=>{
     change({focus:data.series[v].name})
    })
   }
   const color=add(add(el,'label','Primary color'),'input','')
   color.type='color';color.value=widget.color||'#047857'
   color.onchange=()=>change({color:color.value})
   action(el,'Theme colors',()=>change({color:null}))
   action(el,widget.wide?'Half width':'Full width',()=>change({wide:!widget.wide}))
   action(el,widget.tall?'Standard height':'Increase height',()=>change({tall:!widget.tall}))
   action(el,'Move left',()=>{utility.close();move(index,index-1)}).disabled=!index
   action(el,'Move right',()=>{utility.close();move(index,index+1)}).disabled=index===widgets.length-1
   action(el,'Remove chart',()=>{widgets.splice(index,1);utility.close();draw()})
   if(data?.labels.length)action(el,'View data',()=>chartTable(data,title))
   action(el,'Open in new window',async()=>{
    try{await request('chart',{action:'window',config:{...state,currency,widgets:[{...widget,wide:true,tall:true}]}});utility.close()}
    catch{notice('Could not open chart window')}
   })
   if(!instance)return
   add(el,'p','Select a chart mark for records. On charts with axes, hold Ctrl and scroll to zoom, then drag to pan.')
   add(el,'h3','Export chart')
   for(const mode of ['png','svg','pdf','print']){
    const b=action(el,mode==='print'?'Print…':mode.toUpperCase(),async()=>{
     b.disabled=true
     try{
      const raw=instance.getZr().painter.renderToString({useViewBox:true,cssAnimation:false,cssEmphasis:false})
      const w=instance.getWidth(),h=instance.getHeight()
      const heading=document.createElementNS('http://www.w3.org/2000/svg','text')
      heading.setAttribute('x',10);heading.setAttribute('y',27)
      heading.setAttribute('font-family','Segoe UI')
      heading.setAttribute('font-size',13)
      heading.textContent=title+' · '+data.unit+' · '+(['inventory','deals','orders','quotes','projects','tasks'].includes(widget.metric)?'Current snapshot':[state.from,state.to].filter(Boolean).join(' – ')||'All dates')
      const start=raw.indexOf('>')+1
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+(h+46)+'" viewBox="0 0 '+w+' '+(h+46)+'">'+
       heading.outerHTML+'<g transform="translate(0,46)">'+raw.slice(start,raw.lastIndexOf('</svg>'))+'</g></svg>'
      if(mode==='print')return deviceForm(popup('Print chart'),true,undefined,svg)
      const result=await request('chart',{action:mode,svg})
      if(!result.cancelled){notice(result.name?'Saved '+result.name:'Print request submitted');utility.close()}
     }catch{add(el,'p','Could not export. Check the output location or printer.')}
     finally{b.disabled=false}
    })
   }
  }
  async function renderPlot(){
   const type=widget.type
   const share=['gauge','progress'].includes(type)
   const period=type==='calendar'?'day':state.period
   data=chartData(widget.metric,{db,records,from:state.from,to:state.to,currency,period,compare:comparing&&!share})
   const focus=data.series.findIndex(s=>s.name===widget.focus)
   if(focus>0&&!share)data.series.unshift(data.series.splice(focus,1)[0])
   if(type==='radar'&&data.labels.length>16)
    return plot.textContent='Radar needs 16 or fewer groups. Narrow the range or choose another chart.'
   if(data.labels.length>3000&&!share){
    hint.textContent+=' · '+data.labels.length.toLocaleString()+' groups'
    return plot.textContent='Narrow the dates or choose View data for the full table.'
   }
   if(!data.labels.length)return plot.textContent='No matching records in this workspace and currency.'
   if(type==='calendar'&&!data.labels.every(s=>/^\d{4}-\d\d-\d\d$/.test(s)))return plot.textContent='Choose a time series for the calendar.'
   const first=data.series[0]
   if(['pie','doughnut','treemap','funnel'].includes(type)&&(!first.values.some(v=>v>0)||first.values.some(v=>v<0)))
    return plot.textContent='Choose a series with positive values and no negatives.'
   if(data.series.length>1&&['pie','doughnut','treemap','funnel','calendar','waterfall'].includes(type))hint.textContent+=' · '+first.name
   if(share)hint.textContent+=' · Paid share'
   if(comparing&&['gauge','progress','pie','doughnut','treemap','funnel','calendar','waterfall'].includes(type))hint.textContent+=' · Single series'
   if(type==='calendar'&&Date.parse(data.labels.at(-1))-Date.parse(data.labels[0])>366*86400000)
    return plot.textContent='Select up to one year for a readable calendar.'
   const path='./charts.mjs'
   const engine=await import(path)
   if(stopped)return
   const dark=document.body.classList.contains('dark')
   const colors=dark?['#34d399','#93c5fd','#fbbf24','#c4b5fd','#fb7185','#67e8f9']:['#047857','#2563eb','#b45309','#7c3aed','#be123c','#0e7490']
   if(widget.metric==='status'&&data.labels[0]==='Unpaid')colors.unshift(dark?'#fbbf24':'#b45309')
   if(widget.color)colors[0]=widget.color
   const animate=!document.body.classList.contains('motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
   plot.replaceChildren()
   instance=engine.init(plot,null,{renderer:'svg'})
   const options=chartOptions(type,data,{dark,colors,animate,period})
   instance.setOption(options)
   instance.on('legendselectchanged',event=>{
    widget.hidden=Object.keys(event.selected).filter(k=>!event.selected[k]&&data.series.some(s=>s.name===k))
   })
   for(const name of widget.hidden||[]){
    if(data.series.length>1&&data.series.some(s=>s.name===name))instance.dispatchAction({type:'legendUnSelect',name})
   }
   instance.on('click',params=>{
    const point=chartPoint(type,params,data)
    if(point)chartRows(data,...point)
   })
   observer.observe(plot)
  }
  renderPlot().catch(error=>{
   if(stopped)return
   instance?.dispose();instance=null
   plot.textContent='Unable to draw this chart. Try a different type or a smaller date range.'
   console.warn(error.message)
  })
 })
}
