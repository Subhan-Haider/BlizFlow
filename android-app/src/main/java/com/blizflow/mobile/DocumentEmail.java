package com.blizflow.mobile;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

record DocumentEmail(String subject, String recipient, String body, InvoiceDetails invoice, String receiptNumber) {
    static DocumentEmail invoice(InvoiceDetails invoice) {
        List<String> lines = new ArrayList<>();
        if (!invoice.company.isEmpty()) lines.add("From " + invoice.company);
        lines.add("Bill to " + invoice.client);
        if (!invoice.issueDate.isEmpty()) lines.add("Issued " + invoice.issueDate);
        if (!invoice.dueDate.isEmpty()) lines.add("Due " + invoice.dueDate);
        lines.add("");
        for (var item : invoice.items) {
            lines.add(item.description() + " × " + item.quantity().stripTrailingZeros().toPlainString()
                    + "  " + invoice.money(item.total()));
        }
        lines.add("");
        lines.add("Subtotal " + invoice.money(invoice.totals.subtotal()));
        if (invoice.totals.discount().signum() != 0) lines.add("Discount " + invoice.money(invoice.totals.discount()));
        lines.add("Tax " + invoice.money(invoice.totals.tax()));
        lines.add("Total " + invoice.money(invoice.totals.total()));
        if (!invoice.notes.isEmpty()) lines.add("\n" + invoice.notes);
        return new DocumentEmail("Invoice " + singleLine(invoice.number), invoice.recipientEmail,
                String.join("\n", lines), invoice, "");
    }

    static DocumentEmail receipt(WorkspaceApi.Record sale) {
        String number = singleLine(sale.value("transactionNumber"));
        String currency = sale.value("currency");
        List<String> lines = new ArrayList<>();
        for (String field : java.util.Arrays.asList("createdAt", "status", "paymentMethod")) {
            if (!sale.value(field).isEmpty()) lines.add(sale.value(field));
        }
        lines.add("");
        for (var item : sale.records("items")) {
            String name = InvoiceDetails.first(item, "name", "productName", "description");
            lines.add(name + " × " + item.value("quantity") + "  " + money(currency, item.number("subtotal")));
        }
        lines.add("");
        for (String field : java.util.Arrays.asList("subtotal", "discount", "tax", "total", "cashReceived", "change")) {
            if (sale.value(field).isEmpty()) continue;
            String label = switch (field) {
                case "cashReceived" -> "Cash received";
                default -> Character.toUpperCase(field.charAt(0)) + field.substring(1);
            };
            lines.add(label + "  " + money(currency, sale.number(field)));
        }
        return new DocumentEmail(number.isEmpty() ? "Sales receipt" : "Receipt " + number,
                sale.value("customerEmail"), String.join("\n", lines).trim(), null, number);
    }

    private static String money(String currency, double amount) {
        return (currency.isEmpty() ? "" : currency + " ") + String.format(java.util.Locale.ROOT, "%.2f", amount);
    }

    private static String singleLine(String value) {
        return value.replace('\n', ' ').replace('\r', ' ').trim();
    }

    String endpoint() {
        return invoice == null ? "/api/email/send-automated" : "/api/send-invoice-email";
    }

    JSONObject payload(String address) throws Exception {
        String html = "<!doctype html><html><body style=\"margin:0;background:#f4f6f2;color:#223027;font-family:Arial,sans-serif\">"
                + "<div style=\"max-width:560px;margin:24px auto;padding:24px;background:#ffffff;border:1px solid #dce5dd\">"
                + "<h1 style=\"font-size:22px\">" + escape(subject) + "</h1><div style=\"line-height:1.65\">"
                + escape(body).replace("\n", "<br>") + "</div></div></body></html>";
        JSONObject payload = new JSONObject().put("subject", subject).put("html", html).put("text", body);
        if (invoice == null) {
            return payload.put("trigger", "pos_receipt").put("email", address)
                    .put("variables", new JSONObject().put("transactionNumber", receiptNumber));
        }
        JSONArray rows = new JSONArray();
        for (var item : invoice.items) {
            rows.put(new JSONObject().put("description", item.description()).put("quantity", item.quantity())
                    .put("unitPrice", item.unitPrice()).put("total", item.total()));
        }
        JSONObject data = new JSONObject().put("invoiceNumber", invoice.number).put("clientName", invoice.client)
                .put("clientEmail", address).put("issueDate", invoice.issueDate).put("dueDate", invoice.dueDate)
                .put("status", invoice.status.isEmpty() ? "sent" : invoice.status).put("currency", invoice.currency)
                .put("companyName", invoice.company).put("companyAddress", invoice.issuerAddress())
                .put("companyPhone", InvoiceDetails.first(invoice.source, "companyPhone", "company_phone"))
                .put("companyEmail", InvoiceDetails.first(invoice.source, "companyEmail", "company_email"))
                .put("lineItems", rows).put("subtotal", invoice.totals.subtotal()).put("tax", invoice.totals.tax())
                .put("discountType", invoice.discountType).put("discountValue", invoice.discountValue)
                .put("discountAmount", invoice.totals.discount()).put("subtotalAfterDiscount", invoice.totals.taxableSubtotal())
                .put("total", invoice.totals.total()).put("notes", invoice.notes);
        return payload.put("to", address).put("invoice", data);
    }

    private static String escape(String value) {
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}
