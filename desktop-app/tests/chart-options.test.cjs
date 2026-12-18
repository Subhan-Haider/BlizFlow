const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const echarts=require('echarts')
const code=fs.readFileSync(path.join(__dirname,'../renderer/chart-options.js'),'utf8')
const {chartTypes,chartPoint,chartOptions}=new Function(code+';return {chartTypes,chartPoint,chartOptions}')()
const data={
 labels:Array.from({length:24},(_,i)=>'2026-04-'+String(i+1).padStart(2,'0')),
 series:['Paid','Unpaid'].map((name,j)=>({name,values:Array.from({length:24},(_,i)=>i+j+1)})),
 unit:'invoices'
}
for(const type of Object.keys(chartTypes))test('Chart interaction · '+type,()=>{
 const chart=echarts.init(null,null,{renderer:'svg',ssr:true,width:700,height:360})
 try{
  const option=chartOptions(type,data,{dark:true,animate:false,colors:['#339988'],period:'day'})
  chart.setOption(option)
  const svg=chart.renderToSVGString()
  assert(!/NaN|Infinity/.test(svg))
  assert(svg.includes('<path'))
  const params={componentType:'series',dataIndex:2,seriesIndex:type==='waterfall'?1:0,data:{sourceLabel:2}}
  assert.deepEqual(chartPoint(type,params,data),[0,['gauge','progress','radar'].includes(type)?-1:2])
  assert.match(option.tooltip.formatter(params),/Paid/)
  if(option.dataZoom){
   chart.dispatchAction({type:'dataZoom',start:10,end:55})
   const before=chart.getOption().dataZoom[0].start
   chart.dispatchAction({type:'dataZoom',start:35,end:80})
   assert(chart.getOption().dataZoom[0].start>before)
  }
  if(option.legend.show!==false&&option.series.some(s=>s.name==='Unpaid')){
   chart.dispatchAction({type:'legendToggleSelect',name:'Unpaid'})
   assert.equal(chart.getOption().legend[0].selected.Unpaid,false)
  }
 }finally{chart.dispose()}
})
