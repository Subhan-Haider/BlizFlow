package com.blizflow.mobile;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import java.io.File;
import java.io.InputStream;
import java.nio.file.Files;

final class PhotoScan {
    static Bitmap load(File file) throws Exception {
        BitmapFactory.Options options=new BitmapFactory.Options();
        options.inJustDecodeBounds=true;
        BitmapFactory.decodeFile(file.getPath(),options);
        options.inSampleSize=1;
        while(Math.max(options.outWidth,options.outHeight)/options.inSampleSize>2400)options.inSampleSize*=2;
        options.inJustDecodeBounds=false;
        Bitmap image=BitmapFactory.decodeFile(file.getPath(),options);
        if(image==null)throw new java.io.IOException("Unreadable photo");
        int orientation=new ExifInterface(file.getPath()).getAttributeInt(ExifInterface.TAG_ORIENTATION,1);
        int degrees=switch(orientation){case 6->90;case 3->180;case 8->270;default->0;};
        if(degrees==0)return image;
        Matrix rotation=new Matrix();
        rotation.postRotate(degrees);
        return Bitmap.createBitmap(image,0,0,image.getWidth(),image.getHeight(),rotation,true);
    }

    static String barcode(Bitmap image) throws Exception {
        try {
            int width=image.getWidth(),height=image.getHeight();
            int[] pixels=new int[width*height];
            image.getPixels(pixels,0,width,0,0,width,height);
            Class<?> lumClass = Class.forName("com.google.zxing.RGBLuminanceSource");
            Object source = lumClass.getConstructor(int.class, int.class, int[].class).newInstance(width, height, pixels);
            Class<?> binClass = Class.forName("com.google.zxing.common.HybridBinarizer");
            Object binarizer = binClass.getConstructor(Class.forName("com.google.zxing.LuminanceSource")).newInstance(source);
            Class<?> bmpClass = Class.forName("com.google.zxing.BinaryBitmap");
            Object bitmap = bmpClass.getConstructor(Class.forName("com.google.zxing.Binarizer")).newInstance(binarizer);
            Class<?> readerClass = Class.forName("com.google.zxing.MultiFormatReader");
            Object reader = readerClass.getConstructor().newInstance();
            Class<?> hintEnum = Class.forName("com.google.zxing.DecodeHintType");
            Object tryHarder = Enum.valueOf((Class<Enum>) hintEnum, "TRY_HARDER");
            java.util.Map hints = java.util.Collections.singletonMap(tryHarder, Boolean.TRUE);
            Object result = readerClass.getMethod("decode", bmpClass, java.util.Map.class).invoke(reader, bitmap, hints);
            return (String) result.getClass().getMethod("getText").invoke(result);
        } catch (ClassNotFoundException e) {
            throw new java.io.IOException("Barcode scanner library is unavailable.");
        }
    }

    static synchronized String receipt(Context context,Bitmap image) throws Exception {
        try {
            File folder=new File(context.getFilesDir(),"tessdata");
            folder.mkdirs();
            File model=new File(folder,"eng.traineddata");
            if(model.length()!=21876550){
                try(InputStream input=context.getAssets().open("eng.traineddata")){
                    Files.copy(input,model.toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                }
            }
            Class<?> tessClass = Class.forName("com.googlecode.tesseract.android.TessBaseAPI");
            Object engine = tessClass.getConstructor().newInstance();
            Boolean initOk = (Boolean) tessClass.getMethod("init", String.class, String.class).invoke(engine, context.getFilesDir().getPath()+"/", "eng");
            if (!Boolean.TRUE.equals(initOk)) throw new java.io.IOException("OCR unavailable");
            tessClass.getMethod("setImage", Bitmap.class).invoke(engine, image);
            String text = (String) tessClass.getMethod("getUTF8Text").invoke(engine);
            tessClass.getMethod("end").invoke(engine);
            return text;
        } catch (ClassNotFoundException e) {
            throw new java.io.IOException("OCR scanner library is unavailable.");
        }
    }
}
