import writeExcel from 'write-excel-file/browser'

self.onmessage=async({data:{head,rows}})=>{
 try{
  if(!Array.isArray(head)||!head.length||head.length>16384||!Array.isArray(rows)||rows.length>1048575)
   throw Error('Workbook dimensions are invalid')
  const columns=head.map(label=>({width:Math.max(14,Math.min(44,String(label).length+5))}))
  const sheet=[head.map(value=>({value:String(value),type:String,fontWeight:'bold',backgroundColor:'#065846',color:'#FFFFFF'}))]
  const interval=Math.max(250,Math.ceil(rows.length/100))
  for(let index=0;index<rows.length;index++){
   const row=rows[index]
   if(!Array.isArray(row)||row.length!==head.length)throw Error('Row width mismatch')
   sheet.push(row.map((value,col)=>{
    const text=String(value??'')
    columns[col].width=Math.min(44,Math.max(columns[col].width,text.length+3))
    if(typeof value==='number'&&Number.isFinite(value))return {value,type:Number}
    // Explicit text typing preserves leading zeros and prevents formula execution.
    if(text.length>32767)throw Error('Cell too large')
    return {value:text,type:String}
   }))
   if(index%interval===0)self.postMessage({type:'progress',count:index})
  }
  self.postMessage({type:'progress',count:rows.length})
  const bytes=await writeExcel(sheet,{columns}).toArrayBuffer()
  self.postMessage({type:'complete',bytes},[bytes])
 }catch{self.postMessage({type:'error'})}
}
