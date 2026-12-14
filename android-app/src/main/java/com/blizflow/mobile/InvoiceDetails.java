package com.blizflow.mobile;

import org.json.JSONArray;
import org.json.JSONObject;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;
import java.util.Locale;

final class InvoiceDetails {
    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2);
    private static final BigDecimal LIMIT = new BigDecimal("100000000");

    record Item(String description, BigDecimal quantity, BigDecimal unitPrice, BigDecimal total, JSONObject original) {}
    record Totals(BigDecimal subtotal, BigDecimal discount, BigDecimal taxableSubtotal, BigDecimal tax, BigDecimal total) {}

    final WorkspaceApi.Record source;
    final String number, client, recipientEmail, company, issueDate, dueDate, currency, status, notes, discountType;
    final List<Item> items;
    final BigDecimal discountValue, taxRate;
    final Totals totals;

    InvoiceDetails(WorkspaceApi.Record source) {
        this.source = source;
        number = first(source,"invoiceNumber","invoice_number");
        client = first(source,"customerName","customer_name","clientName","client_name");
        recipientEmail = first(source,"customerEmail","customer_email","clientEmail","client_email");
        company = first(source,"companyName","company_name");
        issueDate = dateOnly(first(source,"issueDate","issue_date"));
        dueDate = dateOnly(first(source,"dueDate","due_date"));
        currency = first(source,"currency");
        status = first(source,"status");
        notes = first(source,"notes");
        items = readItems(source);
        BigDecimal subtotal = storedAmount(source, items.stream().map(Item::total).reduce(ZERO, BigDecimal::add), "subtotal");
        BigDecimal discount = storedAmount(source, ZERO, "discountAmount", "discount_amount");
        BigDecimal taxable = storedAmount(source, subtotal.subtract(discount), "subtotalAfterDiscount", "subtotal_after_discount");
        BigDecimal tax = storedAmount(source, ZERO, "tax", "taxAmount", "tax_amount");
        String originalDiscount = first(source,"discountValue","discount_value");
        boolean useRecordedDiscount = originalDiscount.isEmpty() && discount.signum()>0;
        discountType = useRecordedDiscount || "fixed".equals(first(source,"discountType","discount_type")) ? "fixed" : "percent";
        discountValue = useRecordedDiscount ? discount : decimal(originalDiscount);
        String originalTaxRate = first(source,"taxRate","tax_rate");
        taxRate = source.flag("isTaxFree") || source.flag("is_tax_free") ? ZERO :
                originalTaxRate.isEmpty() && taxable.signum()>0 && tax.signum()>0
                    ? tax.movePointRight(2).divide(taxable,2,RoundingMode.HALF_UP) : decimal(originalTaxRate);
        totals = new Totals(subtotal, discount, taxable, tax, storedAmount(source,taxable.add(tax),"total"));
    }

    boolean isDraft() { return "draft".equalsIgnoreCase(status); }

    String issuerAddress() {
        return first(source,"companyAddress","company_address");
    }

    String recipientAddress() {
        return first(source,"customerAddress","customer_address","clientAddress","client_address");
    }

    static String first(WorkspaceApi.Record record, String... fields) {
        for (String field : fields) {
            String value = record.value(field);
            if (!value.trim().isEmpty()) return value;
        }
        return "";
    }

    private static String dateOnly(String value) {
        return value.length() > 10 && value.charAt(10) == 'T' ? value.substring(0,10) : value;
    }

    private static BigDecimal decimal(String value) {
        try { return new BigDecimal(value); } catch (NumberFormatException ignored) { return ZERO; }
    }

    private static BigDecimal storedAmount(WorkspaceApi.Record record, BigDecimal fallback, String... fields) {
        String value = first(record,fields);
        if (value.isEmpty()) return fallback;
        return decimal(value);
    }

    private static List<Item> readItems(WorkspaceApi.Record invoice) {
        JSONObject array = invoice.field("lineItems").optJSONObject("arrayValue");
        if (array == null) array = invoice.field("line_items").optJSONObject("arrayValue");
        JSONArray values = array == null ? null : array.optJSONArray("values");
        List<Item> result = new ArrayList<>();
        if (values == null) return result;
        for (int index = 0; index < values.length(); index++) {
            JSONObject value = values.optJSONObject(index);
            JSONObject map = value == null ? null : value.optJSONObject("mapValue");
            JSONObject fields = map == null ? null : map.optJSONObject("fields");
            if (fields == null) continue;
            WorkspaceApi.Record row = new WorkspaceApi.Record("",fields);
            BigDecimal quantity = decimal(first(row,"quantity"));
            BigDecimal price = decimal(first(row,"unitPrice","unit_price","price"));
            result.add(new Item(first(row,"description","name"),quantity,price,
                    storedAmount(row,quantity.multiply(price),"total","subtotal"),fields));
        }
        return result;
    }

    static BigDecimal validNumber(String input,int scale,String label) {
        BigDecimal value;
        try { value = new BigDecimal(input.trim()); }
        catch (NumberFormatException ignored) { throw new IllegalArgumentException("Enter a valid "+label+"."); }
        if (value.signum() < 0 || value.scale() > scale || value.compareTo(LIMIT) >= 0)
            throw new IllegalArgumentException("Check the "+label+" and use at most "+scale+" decimal places.");
        return value;
    }

    static Item editedItem(String description,String qty,String price,JSONObject original) {
        String label = description.trim();
        if (label.isEmpty() || label.length() > 300) throw new IllegalArgumentException("Enter a description for each item (up to 300 characters).");
        BigDecimal quantity = validNumber(qty,3,"quantity");
        if (quantity.signum() == 0) throw new IllegalArgumentException("Item quantities must be greater than zero.");
        BigDecimal unitPrice = validNumber(price,2,"unit price");
        return new Item(label,quantity,unitPrice,quantity.multiply(unitPrice).setScale(2,RoundingMode.HALF_UP),original);
    }

    static Totals calculate(List<Item> items,String discountType,BigDecimal discountValue,BigDecimal taxRate) {
        if (items.isEmpty() || items.size() > 50) throw new IllegalArgumentException("Add between 1 and 50 line items.");
        if (discountValue.signum()<0 || taxRate.signum()<0) throw new IllegalArgumentException("Discount and tax cannot be negative.");
        BigDecimal sub = items.stream().map(Item::total).reduce(ZERO,BigDecimal::add);
        BigDecimal maximum = BigDecimal.valueOf(100);
        if (taxRate.compareTo(maximum) > 0 || ("percent".equals(discountType) && discountValue.compareTo(maximum) > 0))
            throw new IllegalArgumentException("Discount and tax percentages must be from 0 to 100.");
        BigDecimal discount = "fixed".equals(discountType) ? discountValue :
                sub.multiply(discountValue).movePointLeft(2).setScale(2,RoundingMode.HALF_UP);
        if (discount.compareTo(sub) > 0) throw new IllegalArgumentException("The discount cannot exceed the subtotal.");
        BigDecimal net = sub.subtract(discount);
        BigDecimal tax = net.multiply(taxRate).movePointLeft(2).setScale(2,RoundingMode.HALF_UP);
        BigDecimal total = net.add(tax);
        if (total.compareTo(LIMIT) >= 0) throw new IllegalArgumentException("The invoice total is too large.");
        return new Totals(sub,discount,net,tax,total);
    }

    static JSONObject draftFields(InvoiceDetails existing,String client,String email,String currency,
                                  String issued,String due,String notes,List<Item> items,String discountType,
                                  BigDecimal discountValue,BigDecimal taxRate) throws Exception {
        if (client.isEmpty() || client.length()>200) throw new IllegalArgumentException("Enter the client name (up to 200 characters).");
        if (notes.length()>5000) throw new IllegalArgumentException("Keep invoice notes under 5,000 characters.");
        try { Currency.getInstance(currency); }
        catch (IllegalArgumentException invalid) { throw new IllegalArgumentException("Use a currency code such as CAD or USD."); }
        LocalDate issuedDate, dueDate;
        try { issuedDate=LocalDate.parse(issued); dueDate=LocalDate.parse(due); }
        catch (java.time.format.DateTimeParseException invalid) { throw new IllegalArgumentException("Enter dates in YYYY-MM-DD format."); }
        if (dueDate.isBefore(issuedDate)) throw new IllegalArgumentException("The due date must be on or after the issue date.");
        Totals totals = calculate(items,discountType,discountValue,taxRate);
        JSONArray rows = new JSONArray();
        for (Item item:items) {
            JSONObject fields = item.original()==null ? new JSONObject() : new JSONObject(item.original().toString());
            fields.put("description",WorkspaceApi.stringValue(item.description()))
                    .put("quantity",WorkspaceApi.numberValue(item.quantity().doubleValue()))
                    .put("unitPrice",WorkspaceApi.numberValue(item.unitPrice().doubleValue()))
                    .put("total",WorkspaceApi.numberValue(item.total().doubleValue()));
            rows.put(new JSONObject().put("mapValue",new JSONObject().put("fields",fields)));
        }
        JSONObject out = new JSONObject()
                .put("clientName",WorkspaceApi.stringValue(client)).put("customerName",WorkspaceApi.stringValue(client))
                .put("customerEmail",WorkspaceApi.stringValue(email)).put("currency",WorkspaceApi.stringValue(currency))
                .put("issueDate",WorkspaceApi.stringValue(issued)).put("dueDate",WorkspaceApi.stringValue(due))
                .put("notes",WorkspaceApi.stringValue(notes))
                .put("lineItems",new JSONObject().put("arrayValue",new JSONObject().put("values",rows)))
                .put("discountType",WorkspaceApi.stringValue(discountType)).put("discountValue",WorkspaceApi.numberValue(discountValue.doubleValue()))
                .put("taxRate",WorkspaceApi.numberValue(taxRate.doubleValue())).put("isTaxFree",WorkspaceApi.boolValue(taxRate.signum()==0))
                .put("subtotal",WorkspaceApi.numberValue(totals.subtotal().doubleValue()))
                .put("discountAmount",WorkspaceApi.numberValue(totals.discount().doubleValue()))
                .put("subtotalAfterDiscount",WorkspaceApi.numberValue(totals.taxableSubtotal().doubleValue()))
                .put("tax",WorkspaceApi.numberValue(totals.tax().doubleValue())).put("total",WorkspaceApi.numberValue(totals.total().doubleValue()));
        if (existing==null) {
            out.put("invoiceNumber",WorkspaceApi.stringValue("DRAFT-"+java.util.UUID.randomUUID().toString().substring(0,8).toUpperCase(Locale.ROOT)))
                .put("status",WorkspaceApi.stringValue("draft"));
        }
        return out;
    }

    String money(BigDecimal amount) {
        NumberFormat format=NumberFormat.getNumberInstance();
        format.setMinimumFractionDigits(2); format.setMaximumFractionDigits(2);
        return (currency.isEmpty()?"":currency+" ")+format.format(amount);
    }
}
