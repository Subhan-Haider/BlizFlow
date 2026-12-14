package com.blizflow.mobile;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

final class DashboardSummary {
    static final String UNKNOWN_CURRENCY="Currency unspecified";
    record Invoice(String status,String currency,BigDecimal amount,YearMonth issueMonth) {}
    record Month(YearMonth month,BigDecimal paid) {}
    record Result(Map<String,BigDecimal> paid,Map<String,BigDecimal> outstanding,
                  int overdueCount,Map<String,List<Month>> trends) {}

    private DashboardSummary(){}

    static YearMonth readMonth(String date){
        if(date==null||date.length()<7)return null;
        try{return YearMonth.parse(date.substring(0,7));}
        catch(DateTimeParseException invalid){return null;}
    }

    static Result summarize(List<Invoice> invoices,YearMonth current){
        Map<String,BigDecimal> paid=new TreeMap<>(), outstanding=new TreeMap<>();
        Map<String,Map<YearMonth,BigDecimal>> byMonth=new TreeMap<>();
        int overdue=0;
        YearMonth earliest=current.minusMonths(5);
        for(Invoice invoice:invoices){
            String currency=invoice.currency().trim().toUpperCase(Locale.ROOT);
            if(currency.isEmpty())currency=UNKNOWN_CURRENCY;
            switch(invoice.status().trim().toLowerCase(Locale.ROOT)){
                case "paid" -> {
                    paid.merge(currency,invoice.amount(),BigDecimal::add);
                    YearMonth month=invoice.issueMonth();
                    if(month!=null&&!month.isBefore(earliest)&&!month.isAfter(current)){
                        byMonth.computeIfAbsent(currency,ignored->new TreeMap<>()).merge(month,invoice.amount(),BigDecimal::add);
                    }
                }
                case "sent" -> outstanding.merge(currency,invoice.amount(),BigDecimal::add);
                case "overdue" -> overdue++;
            }
        }
        Map<String,List<Month>> trends=new TreeMap<>();
        byMonth.forEach((currency,amounts)->{
            List<Month> points=new ArrayList<>();
            for(int i=0;i<6;i++){
                YearMonth month=earliest.plusMonths(i);
                points.add(new Month(month,amounts.getOrDefault(month,BigDecimal.ZERO)));
            }
            trends.put(currency,Collections.unmodifiableList(points));
        });
        return new Result(Collections.unmodifiableMap(paid),Collections.unmodifiableMap(outstanding),overdue,
                Collections.unmodifiableMap(trends));
    }
}
