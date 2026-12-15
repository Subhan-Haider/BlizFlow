package com.blizflow.mobile;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

public final class InvoiceShareProvider extends ContentProvider {
    @Override public boolean onCreate(){return true;}

    private File resolve(Uri uri) throws FileNotFoundException {
        List<String> path=uri.getPathSegments();
        if(getContext()==null || !(getContext().getPackageName()+".invoice-pdf").equals(uri.getAuthority()) ||
                path.size()!=2 || !path.get(0).matches("[a-f0-9]{32}") ||
                !path.get(1).matches("[a-zA-Z0-9_.-]{1,80}\\.pdf")) throw new FileNotFoundException();
        File file=new File(new File(getContext().getCacheDir(),"invoice-share"),path.get(0)+".pdf");
        if(!file.isFile())throw new FileNotFoundException();
        return file;
    }

    private boolean isPhoto(Uri uri){
        return getContext()!=null&&(getContext().getPackageName()+".invoice-pdf").equals(uri.getAuthority())
                &&uri.getPath()!=null&&uri.getPath().matches("/scan/[0-9a-f-]{36}\\.jpg");
    }

    @Override public String getType(Uri uri){
        if(isPhoto(uri))return "image/jpeg";
        try { resolve(uri);return "application/pdf"; } catch(FileNotFoundException invalid){return null;}
    }

    @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
        if(isPhoto(uri)){
            File photo=new File(getContext().getCacheDir(),uri.getLastPathSegment());
            return ParcelFileDescriptor.open(photo,ParcelFileDescriptor.parseMode(mode));
        }
        if(!"r".equals(mode))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(resolve(uri),ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Cursor query(Uri uri,String[] projection,String selection,String[] args,String sort){
        try{
            File file=resolve(uri);
            String[] columns=projection==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:projection;
            Object[] values=new Object[columns.length];
            for(int i=0;i<columns.length;i++){
                switch(columns[i]){
                    case OpenableColumns.DISPLAY_NAME -> values[i]=uri.getLastPathSegment();
                    case OpenableColumns.SIZE -> values[i]=file.length();
                }
            }
            MatrixCursor cursor=new MatrixCursor(columns,1);cursor.addRow(values);return cursor;
        } catch(FileNotFoundException invalid){return null;}
    }

    @Override public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
    @Override public int update(Uri uri,ContentValues values,String selection,String[] args){throw new UnsupportedOperationException();}
    @Override public int delete(Uri uri,String selection,String[] args){throw new UnsupportedOperationException();}
}
