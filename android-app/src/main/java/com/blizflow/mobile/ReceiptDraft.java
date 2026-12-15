package com.blizflow.mobile;

import java.time.LocalDate;
import java.util.regex.Pattern;

record ReceiptDraft(String vendor,String total,String date){
    private static final Pattern AMOUNT=Pattern.compile("(?i)\\b(?:grand\\s+total|total(?:\\s+due)?|amount\\s+due|balance\\s+due)\\b[^\\d\\-]*([\\d,]+\\.\\d{2})\\b");
    private static final Pattern DATE=Pattern.compile("\\b(20\\d\\d)[-/](\\d\\d)[-/](\\d\\d)\\b");

    static ReceiptDraft parse(String raw){
        String vendor="",total="",date="";
        for(String line:raw.split("\\r?\\n")){
            if(vendor.isEmpty()&&line.matches(".*[a-zA-Z]{3}.*"))vendor=line.trim();
            var amount=AMOUNT.matcher(line);
            if(amount.find()&&!line.matches("(?i).*\\b(sub|tax|discount|savings|tip)\\s+total.*"))
                total=amount.group(1).replace(",","");
            var day=DATE.matcher(line);
            if(day.find()){
                try{date=LocalDate.parse(day.group().replace('/','-')).toString();}
                catch(java.time.DateTimeException ignored){}
            }
        }
        return new ReceiptDraft(vendor,total,date);
    }
}
