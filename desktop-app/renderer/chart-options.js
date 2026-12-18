const chartTypes={
 line:'Line',area:'Area',bar:'Column',horizontal:'Horizontal bars',stacked:'Stacked bars',
 grouped:'Grouped bars',pie:'Pie',doughnut:'Doughnut',scatter:'Scatter',bubble:'Bubble',
 radar:'Radar',heatmap:'Heatmap',treemap:'Treemap',waterfall:'Waterfall',funnel:'Funnel',
 gauge:'Gauge',progress:'Progress',histogram:'Histogram',combo:'Column + line',
 calendar:'Calendar heatmap',sparkline:'Sparkline',financial:'Financial'
}

// ECharts dataIndex refers to the original item even after dataZoom or legend filtering.
// Hierarchical and sorted marks also carry their original index explicitly.
function chartPoint(type,p,data){
 if(!p||p.componentType&&p.componentType!=='series')return null
 if(type==='waterfall'&&p.seriesIndex===0)return null
 const s=p.data?.sourceSeries??(type==='waterfall'?0:p.seriesIndex)
 const i=p.data?.sourceLabel??p.dataIndex
 if(!data.series[s])return null
 if(['gauge','progress','radar'].includes(type))return [s,-1]
 if(type==='treemap'&&p.data?.sourceLabel===undefined)return null
 return Number.isInteger(i)&&i>=0&&i<data.labels.length?[s,i]:null
}

function chartOptions(type,data,{colors=[],dark=false,animate=true,period='month'}={}){
 const {labels,series,unit}=data
 const ink=dark?'#e2e8f0':'#162638',sub=dark?'#b1bfd1':'#52657d'
 const surface=dark?'#111c2c':'#ffffff',rule=dark?'#354357':'#e1e8f0'
 const palette=[...colors,...(dark?['#5ee2ba','#87baff','#ffbd69','#c5a6ff','#ff8797']:['#047857','#2862c2','#b45309','#7548bb','#be3451'])]
 const compact=new Intl.NumberFormat(undefined,{notation:'compact',maximumFractionDigits:1})
 const decimal=new Intl.NumberFormat(undefined,{maximumFractionDigits:2})
 const value=n=>decimal.format(n)+' '+(unit||'')
 // Rich text avoids HTML tooltips, inline style injection and remote images.
 const clean=v=>String(v).replace(/[{}\r\n]/g,' ').slice(0,80)
 const short=v=>clean(v).slice(0,16)+(String(v).length>16?'…':'')
 const options={
  backgroundColor:surface,animation:animate,animationDuration:330,animationDurationUpdate:220,animationThreshold:800,
  color:palette,textStyle:{fontFamily:'Inter, Segoe UI, sans-serif',color:ink,fontSize:11},
  aria:{enabled:true,label:{enabled:true,data:{maxCount:8}}},
  legend:{type:'scroll',bottom:2,left:10,right:10,itemHeight:9,itemWidth:15,pageIconColor:sub,
   pageIconInactiveColor:rule,pageTextStyle:{color:ink},textStyle:{color:sub,fontSize:11},formatter:v=>v==='Paid less expenses'?'Net':short(v)},
  tooltip:{trigger:'item',renderMode:'richText',confine:true,backgroundColor:surface,borderColor:rule,
   textStyle:{color:ink,fontSize:12},formatter:p=>{
    const found=chartPoint(type,p,data)
    if(!found)return ''
    const [s,i]=found,row=series[s]
    if(i===-1)return clean(row.name)+'\n'+labels.slice(0,8).map((l,j)=>short(l)+'   '+value(row.values[j])).join('\n')+(labels.length>8?'\n…':'')
    return clean(labels[i])+'\n'+clean(row.name)+'   '+value(row.values[i])+(p.percent!=null?'  ('+p.percent+'%)':'')
   }}
 }
 if(!series.length||!labels.length)return {...options,series:[]}
 const first=series[0],values=first.values
 const stats=series.reduce((r,s)=>s.values.reduce((r,n)=>{
  r.max=Math.max(r.max,n);r.min=Math.min(r.min,n);return r
 },r),{max:0,min:0})
 const named=()=>values.map((v,i)=>({name:labels[i],value:v,sourceLabel:i}))
 const faint={color:sub,fontSize:10}
 const mark={borderColor:surface,borderWidth:2,borderRadius:4}
 const hide=()=>{options.legend.show=false}
 if(['pie','doughnut','funnel','treemap'].includes(type)){
  const base={name:first.name,data:named(),itemStyle:mark,label:{color:ink,fontSize:11,formatter:p=>short(p.name)},emphasis:{focus:'self'}}
  if(type==='treemap'){
   hide()
   options.series=[{...base,type,top:4,bottom:4,left:4,right:4,leafDepth:1,roam:true,
    breadcrumb:{show:false},nodeClick:false,label:{...base.label,color:'#fff',backgroundColor:'rgba(10,22,35,.65)',padding:3}}]
  }else if(type==='funnel'){
   options.series=[{...base,type,left:'6%',right:'38%',top:12,bottom:40,gap:3,minSize:'0%',max:stats.max||1,labelLayout:{hideOverlap:true}}]
  }else{
   options.series=[{...base,type:'pie',center:['50%','44%'],radius:[type==='pie'?0:'41%','71%'],stillShowZeroSum:false,
    label:{...base.label,formatter:'{d}%'},labelLine:{length:7,length2:5},avoidLabelOverlap:true}]
  }
  return options
 }
 if(type==='gauge'||type==='progress'){
  hide()
  const total=s=>s.values.reduce((sum,n)=>sum+n,0)
  const amount=total(first),sum=amount+(series[1]?total(series[1]):0)
  const pct=sum?Math.round(amount/sum*1000)/10:0
  const gauge=type==='gauge'
  options.tooltip.formatter=()=>clean(first.name)+'\n'+value(amount)+' / '+value(sum)
  options.series=[{type:'gauge',startAngle:gauge?200:90,endAngle:gauge?-20:-270,
   center:['50%',gauge?'61%':'50%'],radius:gauge?'95%':'81%',pointer:{show:false},
   progress:{show:true,width:14,roundCap:true,itemStyle:{color:palette[0]}},
   axisLine:{lineStyle:{width:14,color:[[1,rule]]}},axisTick:{show:false},splitLine:{show:false},axisLabel:{show:false},
   detail:{formatter:'{value}%',color:ink,fontSize:26,offsetCenter:[0,'-10%'],valueAnimation:animate},
   title:{color:sub,fontSize:12,offsetCenter:[0,'18%']},data:[{name:short(first.name),value:pct}]}]
  return options
 }
 if(type==='radar'){
  options.radar={center:['50%','44%'],radius:'61%',splitNumber:4,axisName:{...faint,formatter:short},
   axisLine:{lineStyle:{color:rule}},splitLine:{lineStyle:{color:rule}},splitArea:{show:false},
   indicator:labels.map(l=>({name:l,max:stats.max||1,min:stats.min}))}
  options.series=series.map(s=>({type:'radar',name:s.name,symbolSize:5,areaStyle:{opacity:.12},data:[{name:s.name,value:s.values}]}))
  return options
 }
 if(type==='calendar'||type==='heatmap'){
  options.visualMap={show:false,min:stats.min,max:stats.max||1,dimension:type==='calendar'?1:2,
   inRange:{color:stats.min<0?['#d45061',rule,palette[0]]:[rule,palette[0]]}}
  if(type==='calendar'){
   hide()
   options.calendar={range:[labels[0],labels.at(-1)],top:32,bottom:12,left:42,right:10,
    cellSize:['auto','auto'],itemStyle:{color:surface,borderColor:rule,borderWidth:.5},
    splitLine:{lineStyle:{color:rule,width:1}},yearLabel:{show:false},monthLabel:{...faint},dayLabel:{...faint,firstDay:1}}
   options.series=[{type:'heatmap',coordinateSystem:'calendar',name:first.name,data:values.map((n,i)=>[labels[i],n])}]
   return options
  }
 }
 const horizontal=type==='horizontal',spark=type==='sparkline',heat=type==='heatmap'
 const zoom=labels.length>(horizontal?8:14)&&!spark
 if(spark||type==='waterfall')hide()
 const axis={show:!spark,axisTick:{show:false},axisLine:{show:false},axisLabel:{...faint,hideOverlap:true}}
 const category={...axis,type:'category',data:labels,boundaryGap:!['line','area','sparkline'].includes(type)||labels.length===1,
  axisLabel:{...axis.axisLabel,formatter:short,width:90,overflow:'truncate'}}
 const measure=heat?{...category,data:series.map(s=>s.name),boundaryGap:true}:
  {...axis,type:'value',axisLabel:{...axis.axisLabel,formatter:n=>compact.format(n)},splitLine:{show:!spark,lineStyle:{color:rule,type:'dashed'}}}
 options.xAxis=horizontal?measure:category
 options.yAxis=horizontal?{...category,inverse:true}:measure
 options.grid=spark?{top:8,bottom:8,left:6,right:6}:{top:15,left:10,right:horizontal&&zoom?38:16,bottom:zoom&&!horizontal?70:38,containLabel:true}
 if(!spark){
  const target=horizontal?{yAxisIndex:0}:{xAxisIndex:0}
  const windowSize=horizontal?8:period==='day'?31:18
  const range={...target,filterMode:'filter',startValue:horizontal?0:Math.max(0,labels.length-windowSize),endValue:horizontal?Math.min(7,labels.length-1):labels.length-1}
  options.dataZoom=[{type:'inside',...range,zoomOnMouseWheel:'ctrl',moveOnMouseMove:true}]
  if(zoom)options.dataZoom.push({type:'slider',...range,...(horizontal?{right:6,width:15}:{bottom:32,height:16}),showDetail:false,borderColor:rule,showDataShadow:false})
 }
 if(heat){
  options.series=series.map((s,j)=>({type:'heatmap',name:s.name,itemStyle:mark,data:s.values.map((v,i)=>[i,j,v])}))
 }else if(type==='waterfall'){
  let balance=0
  const base=[],changes=[]
  values.forEach(n=>{
   base.push(Math.min(balance,balance+n))
   balance+=n
   changes.push({value:Math.abs(n),itemStyle:{color:n<0?'#d45061':palette[0]}})
  })
  const stack={type:'bar',stack:'balance',stackStrategy:'all',barMaxWidth:48}
  options.series=[{...stack,data:base,silent:true,itemStyle:{color:'transparent'},emphasis:{disabled:true}},
   {...stack,name:first.name,data:changes}]
 }else{
  options.series=series.map((s,j)=>{
   const common={name:s.name,data:s.values,emphasis:{focus:'series'}}
   if(type==='scatter'||type==='bubble')return {...common,type:'scatter',
    symbolSize:type==='bubble'?n=>7+26*Math.sqrt(Math.abs(n)/(Math.max(stats.max,-stats.min)||1)):9}
   if(['area','line','sparkline'].includes(type)||type==='combo'&&j>0||type==='financial'&&s.name.endsWith('Paid less expenses')){
    return {...common,type:'line',smooth:.16,symbol:'circle',symbolSize:6,showSymbol:labels.length<32&&(!spark||labels.length===1),
     lineStyle:{width:2.5},areaStyle:type==='area'||spark?{opacity:.13}:undefined}
   }
   return {...common,type:'bar',stack:type==='stacked'?'values':undefined,barMaxWidth:52,
    barCategoryGap:type==='histogram'?'2%':'30%',itemStyle:{borderRadius:type==='stacked'||type==='histogram'?0:3}}
  })
 }
 return options
}
