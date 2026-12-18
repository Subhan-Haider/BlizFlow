// Only layout preferences persist. Filters and dragged record IDs belong to this workspace.
function operations(name,card,bar) {
  const fields=schemas[name];
  const stages=fields.find(([key])=>key==='stage')[2];
  const all=records(name);
  const closed=new Set(['Done','Won','Lost','Completed','Cancelled']);
  const day=today();
  const late=item=>!closed.has(item.stage)&&item.due<day;
  const billable=fields.some(([key])=>key==='amount');
  const filters=add(card,'div','');
  filters.className='bar op-filters';
  const search=add(filters,'input','');
  search.type='search';
  search.value=query;
  search.placeholder=name==='Tasks'?'Search tasks or projects':'Search title or client';
  search.setAttribute('aria-label',search.placeholder);
  function select(parent,label,choices){
    const input=add(parent,'select','');
    input.setAttribute('aria-label',label);
    for(const value of choices)input.add(new Option(value));
    return input;
  }
  const stage=select(filters,'Filter by stage',['All stages',...stages]);
  const timing=select(filters,'Filter by deadline',['Any deadline','Open','Overdue','Due today','Closed']);
  const mode=select(filters,'Layout',['Board','Table']);
  if(localStorage.getItem('layout-'+name)==='Table')mode.value='Table';
  const summary=add(card,'div','');
  const content=add(card,'div','');
  const heads=fields.map(field=>field[1]);
  const cells=item=>fields.map(([key])=>item[key]);
  function filtered(){
    const term=search.value.trim().toLowerCase();
    return all.filter(item=>{
      if(term&&![item.title,item.client,item.project].some(s=>s?.toLowerCase().includes(term)))return false;
      if(stage.selectedIndex>0&&item.stage!==stage.value)return false;
      if(timing.value==='Closed')return closed.has(item.stage);
      if(timing.value==='Any deadline')return true;
      if(closed.has(item.stage))return false;
      if(timing.value==='Overdue')return late(item);
      return timing.value==='Open'||item.due===day;
    }).sort((a,b)=>a.due.localeCompare(b.due));
  }
  action(bar,'Excel',()=>excel(name,heads,filtered().map(cells)));
  action(bar,'+ '+labels[name],()=>editRecord(name),true);
  function move(item,target){
    if(!stages.includes(target)||item.stage===target)return;
    const next=all.map(row=>row===item?{...row,stage:target}:row);
    if(save({...db,[name]:next})){
      const controls=[...document.querySelectorAll('.op-move')];
      const active=controls.find(s=>s.dataset.id===item.id);
      (active||document.querySelector('.op-filters input'))?.focus();
    }else draw();
  }
  function controls(parent,item){
    const moveTo=select(parent,'Stage for '+item.title,stages);
    moveTo.className='op-move';
    moveTo.dataset.id=item.id;
    if(!stages.includes(item.stage))moveTo.add(new Option(item.stage));
    moveTo.value=item.stage;
    moveTo.onchange=()=>move(item,moveTo.value);
    const buttons=add(parent,'div','');
    buttons.className='bar';
    action(buttons,'Edit',()=>editRecord(name,item));
    action(buttons,'Delete',()=>{
      if(confirm('Delete this '+labels[name]+'?'))save({...db,[name]:all.filter(row=>row!==item)});
    });
  }
  function draw(){
    const rows=filtered();
    const open=rows.filter(row=>!closed.has(row.stage));
    summary.replaceChildren();
    panelSummary(summary,[['Matches',rows.length],['Overdue',rows.filter(late).length],
      billable?['Open value',panelMoney(open)]:['Open',open.length]]);
    content.replaceChildren();
    content.className='';
    if(!rows.length){
      emptyModule(content,icons[pages.indexOf(name)],all.length?'No matches':'No '+labels[name]+'s yet',all.length?'Try another stage or deadline.':'Use + '+labels[name]+' above to start tracking progress.');
      return;
    }
    if(mode.value==='Table'){
      list(content,heads,rows.map(row=>[row,cells(row)]),controls);
      return;
    }
    let moving=null;
    content.className='op-board';
    const columns=stage.selectedIndex===0?[...new Set([...stages,...rows.map(r=>r.stage)])]:[stage.value];
    for(const column of columns){
      const items=rows.filter(row=>row.stage===column);
      const lane=add(content,'section','');
      const title=add(lane,'h3',column);
      add(title,'span',items.length);
      if(stages.includes(column)){
        lane.ondragover=e=>{if(moving){e.preventDefault();lane.classList.add('op-target')}};
        lane.ondragleave=e=>{if(!lane.contains(e.relatedTarget))lane.classList.remove('op-target')};
        lane.ondrop=e=>{
          if(!moving)return;
          e.preventDefault();e.stopPropagation();lane.classList.remove('op-target');
          move(moving,column);
        };
      }
      for(const item of items){
        const tile=add(lane,'div','');
        tile.className='op-ticket';
        tile.draggable=true;
        tile.ondragstart=e=>{
          if(e.target!==tile){e.preventDefault();return}
          moving=item;
          e.dataTransfer.effectAllowed='move';
          e.dataTransfer.setData('application/x-blizflow-move','move');
        };
        tile.ondragend=()=>{moving=null;content.querySelectorAll('.op-target').forEach(el=>el.classList.remove('op-target'))};
        add(tile,'strong',item.title);
        add(tile,'span',name==='Tasks'?item.project:item.client);
        if(billable)add(tile,'strong',money(item));
        const due=add(tile,'span',(late(item)?'Overdue · ':'Due ')+item.due);
        if(late(item))due.className='op-late';
        controls(tile,item);
      }
    }
  }
  search.oninput=()=>{query=search.value;draw()};
  stage.onchange=timing.onchange=draw;
  mode.onchange=()=>{localStorage.setItem('layout-'+name,mode.value);draw()};
  draw();
}
