package com.blizflow.mobile;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

final class InvoicePdf implements AutoCloseable {
    private static final int PAGE_WIDTH=595, PAGE_HEIGHT=842, MARGIN=45, BOTTOM=795;
    private static final int DARK=Color.rgb(15,58,45), INK=Color.rgb(16,38,31), MUTED=Color.rgb(60,80,72);
    private final PdfDocument document=new PdfDocument();
    private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
    private final InvoiceDetails invoice;
    private PdfDocument.Page page;
    private Canvas canvas;
    private int index;
    private float y;

    private InvoicePdf(InvoiceDetails invoice) { this.invoice=invoice; }

    static Uri create(Context context,InvoiceDetails invoice) throws IOException {
        File folder=new File(context.getCacheDir(),"invoice-share");
        if(!folder.isDirectory()&&!folder.mkdirs())throw new IOException("Could not prepare the PDF folder.");
        File[] previous=folder.listFiles();
        if(previous!=null) for(File file:previous) {
            if(file.getName().matches("[a-f0-9]{32}\\.pdf") && file.lastModified()<System.currentTimeMillis()-86_400_000L) file.delete();
        }
        String token=UUID.randomUUID().toString().replace("-","");
        File file=new File(folder,token+".pdf");
        try(InvoicePdf pdf=new InvoicePdf(invoice);FileOutputStream output=new FileOutputStream(file)) {
            pdf.draw();
            pdf.document.writeTo(output);
        } catch(IOException | RuntimeException failure) {
            file.delete();
            throw failure;
        }
        String number=invoice.number.replaceAll("[^a-zA-Z0-9_.-]","-");
        if(number.length()>60)number=number.substring(0,60);
        return new Uri.Builder().scheme("content").authority(context.getPackageName()+".invoice-pdf")
                .appendPath(token).appendPath(number.isEmpty()?"BlizFlow-Invoice.pdf":"Invoice-"+number+".pdf").build();
    }

    private void startPage() {
        if(page!=null) document.finishPage(page);
        index++;
        page=document.startPage(new PdfDocument.PageInfo.Builder(PAGE_WIDTH,PAGE_HEIGHT,index).create());
        canvas=page.getCanvas();
        paint.setColor(DARK);canvas.drawRect(0,0,PAGE_WIDTH,112,paint);
        configure(28,true,Color.WHITE);canvas.drawText("Invoice",MARGIN,55,paint);
        configure(12,false,Color.WHITE);
        String caption=invoice.number+"  |  "+(invoice.status.isEmpty()?"Invoice":invoice.status.toUpperCase(java.util.Locale.ROOT));
        int visible=paint.breakText(caption,true,PAGE_WIDTH-2*MARGIN,null);
        canvas.drawText(caption,0,visible,MARGIN,82,paint);
        configure(9,false,MUTED);canvas.drawText("BlizFlow  |  Page "+index,MARGIN,816,paint);
        y=141;
    }

    private void draw() {
        startPage();
        if(!invoice.company.isEmpty()||!invoice.issuerAddress().isEmpty()) {
            write("FROM",10,true,DARK);
            write(invoice.company,16,true,INK);
            write(invoice.issuerAddress(),11,false,MUTED);
            y+=12;
        }
        write("BILL TO",10,true,DARK);
        write(invoice.client,16,true,INK);
        write(invoice.recipientAddress(),11,false,MUTED);
        write(invoice.recipientEmail,11,false,MUTED);
        y+=12;
        write("Issued: "+blankDate(invoice.issueDate)+"     Due: "+blankDate(invoice.dueDate),11,false,MUTED);
        y+=16;
        write("LINE ITEMS",11,true,DARK);
        if(invoice.items.isEmpty())write("No line items recorded.",11,false,MUTED);
        for(var item:invoice.items){
            if(y>745)startPage();
            write(item.description(),13,true,INK);
            write("Qty "+item.quantity().stripTrailingZeros().toPlainString()+"  ×  "+invoice.money(item.unitPrice())+
                    "     Line total: "+invoice.money(item.total()),11,false,MUTED);
            y+=8;
        }
        if(y>688)startPage();else y+=12;
        write("Subtotal: "+invoice.money(invoice.totals.subtotal()),12,false,INK);
        if(invoice.totals.discount().signum()!=0)
            write("Discount: "+invoice.money(invoice.totals.discount()),12,false,INK);
        write("Tax: "+invoice.money(invoice.totals.tax()),12,false,INK);
        y+=5;
        write("Total: "+invoice.money(invoice.totals.total()),18,true,DARK);
        if(!invoice.notes.trim().isEmpty()){
            y+=17;write("NOTES",10,true,DARK);write(invoice.notes,11,false,MUTED);
        }
        document.finishPage(page);
        page=null;
    }

    private static String blankDate(String value){return value.isEmpty()?"Unspecified":value;}

    private void configure(int size,boolean bold,int color){
        paint.setTextSize(size);paint.setColor(color);
        paint.setTypeface(Typeface.create("sans-serif",bold?Typeface.BOLD:Typeface.NORMAL));
    }

    private void write(String value,int size,boolean bold,int color){
        if(value.trim().isEmpty())return;
        configure(size,bold,color);
        float lineHeight=size*1.44f;
        for(String line:wrap(value,paint,PAGE_WIDTH-2*MARGIN)){
            if(y+lineHeight>BOTTOM){startPage();configure(size,bold,color);}
            canvas.drawText(line,MARGIN,y,paint);
            y+=lineHeight;
        }
    }

    private static List<String> wrap(String text,Paint paint,float width){
        List<String> lines=new ArrayList<>();
        for(String paragraph:text.replace("\r","").split("\n",-1)){
            String remaining=paragraph;
            while(paint.measureText(remaining)>width){
                int end=Math.max(1,paint.breakText(remaining,true,width,null));
                int space=remaining.lastIndexOf(' ',end-1);
                if(space>0)end=space;
                if(end<remaining.length()&&end>1&&Character.isHighSurrogate(remaining.charAt(end-1)))end--;
                lines.add(remaining.substring(0,end).trim());
                remaining=remaining.substring(end).trim();
            }
            lines.add(remaining);
        }
        return lines;
    }

    @Override public void close(){
        if(page!=null)document.finishPage(page);
        document.close();
    }
}
