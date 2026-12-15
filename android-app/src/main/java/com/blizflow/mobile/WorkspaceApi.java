package com.blizflow.mobile;

import org.json.JSONArray;
import org.json.JSONObject;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.net.HttpURLConnection;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

final class WorkspaceApi {
    static final class Failure extends IOException {
        final int code;
        Failure(int code, String message) { super(message); this.code = code; }
    }

    static final class Session {
        String uid, email, refreshToken, proof;
        volatile String idToken;
        long expiresAt;
        JSONObject profile;
        JSONObject permissions;
        boolean accessReady;
    }

    static final class Record {
        final String id;
        final JSONObject fields;
        final String updateTime;
        Record(String id, JSONObject fields) { this(id, fields, ""); }
        Record(String id, JSONObject fields, String updateTime) {
            this.id = id; this.fields = fields; this.updateTime = updateTime;
        }

        JSONObject field(String name) {
            return fields.optJSONObject(name) == null ? new JSONObject() : fields.optJSONObject(name);
        }

        String value(String name) {
            JSONObject field = field(name);
            for (String key : new String[]{"stringValue", "timestampValue", "integerValue", "doubleValue", "booleanValue"}) {
                if (field.has(key)) return field.optString(key);
            }
            return "";
        }

        double number(String name) {
            try { return Double.parseDouble(value(name)); } catch (NumberFormatException ignored) { return 0; }
        }

        List<Record> records(String name) {
            JSONObject array = field(name).optJSONObject("arrayValue");
            JSONArray rows = array == null ? null : array.optJSONArray("values");
            List<Record> records = new ArrayList<>();
            for (int i = 0; rows != null && i < rows.length(); i++) {
                JSONObject row = rows.optJSONObject(i);
                JSONObject map = row == null ? null : row.optJSONObject("mapValue");
                JSONObject fields = map == null ? null : map.optJSONObject("fields");
                if (fields != null) records.add(new Record("", fields));
            }
            return records;
        }

        boolean flag(String name) { return field(name).optBoolean("booleanValue"); }

        boolean includes(String name, String value) {
            JSONArray values = field(name).optJSONObject("arrayValue") == null ? null
                    : field(name).optJSONObject("arrayValue").optJSONArray("values");
            if (values == null) return false;
            for (int i = 0; i < values.length(); i++) {
                JSONObject item = values.optJSONObject(i);
                if (item != null && value.equals(item.optString("stringValue"))) return true;
            }
            return false;
        }
    }

    static final class Challenge {
        final boolean ready;
        final String method;
        Challenge(boolean ready, String method) { this.ready = ready; this.method = method; }
    }

    record TwoFactorStatus(boolean enabled, boolean verified, String method) {}

    record SaleItem(String id, String name, long priceCents, long stock, boolean inventory, String updateTime) {}
    record SaleLine(SaleItem item, int quantity) {}
    record SaleCatalog(List<SaleItem> items, double taxPercent) {}
    record ProfileUpdate(String name, String phone, String company, String address, String bio) {
        void validate() {
            if (name.trim().isEmpty() || name.length()>120)
                throw new IllegalArgumentException("Enter a name up to 120 characters.");
            if (phone.length()>40 || company.length()>160 || address.length()>500 || bio.length()>500)
                throw new IllegalArgumentException("Use up to 40 characters for phone, 160 for company, and 500 for address and bio.");
        }
    }

    private static final String FIRESTORE = "https://firestore.googleapis.com/v1/projects/" +
            BuildConfig.FIREBASE_PROJECT_ID + "/databases/(default)/documents/";

    Session signIn(String email, String password) throws Exception {
        JSONObject payload = new JSONObject().put("email", email).put("password", password).put("returnSecureToken", true);
        JSONObject result = request("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" +
                BuildConfig.FIREBASE_API_KEY, "POST", "application/json", payload.toString(), null, false);
        Session session = new Session();
        session.email = result.optString("email", email);
        session.uid = result.getString("localId");
        assignTokens(session, result.getString("idToken"), result.getString("refreshToken"), result.optLong("expiresIn", 3600));
        return session;
    }

    void resetPassword(String email) throws Exception {
        JSONObject payload = new JSONObject().put("email", email);
        JSONObject result = request(BuildConfig.APP_SERVER + "/api/reset-password", "POST",
                "application/json", payload.toString(), null, false);
        if (!result.optBoolean("success")) {
            throw new Failure(503, "Could not request a reset link. Try again later.");
        }
    }

    void refresh(Session session) throws Exception {
        String payload = "grant_type=refresh_token&refresh_token=" + encode(session.refreshToken);
        JSONObject result = request("https://securetoken.googleapis.com/v1/token?key=" +
                BuildConfig.FIREBASE_API_KEY, "POST", "application/x-www-form-urlencoded", payload, null, false);
        String uid = result.getString("user_id");
        if (session.uid != null && !session.uid.equals(uid)) throw new Failure(401, "This saved session has expired.");
        session.uid = uid;
        assignTokens(session, result.getString("id_token"), result.getString("refresh_token"), result.optLong("expires_in", 3600));
    }

    private void assignTokens(Session s, String idToken, String refresh, long lifetime) {
        s.idToken = idToken;
        s.refreshToken = refresh;
        s.expiresAt = System.currentTimeMillis() + lifetime * 1000L - 60_000;
    }

    void ensureToken(Session session) throws Exception {
        synchronized (session) {
            if (session.idToken == null || System.currentTimeMillis() >= session.expiresAt) refresh(session);
        }
    }

    Challenge loadAccess(Session session) throws Exception {
        session.accessReady = false;
        ensureToken(session);
        Record profile = readOptional(session, "users/" + encode(session.uid));
        Record security = readOptional(session, "users/" + encode(session.uid) + "/security/twoFactor");
        session.profile = profile == null ? new JSONObject() : profile.fields;
        Record settings = readOptional(session, "systemSettings/security");
        if (settings != null && !"false".equals(settings.value("requireEmailVerification")) && !emailVerified(session.idToken)) {
            throw new Failure(403, "Verify your email address before opening BizFlow.");
        }
        boolean enabled = security == null ? profile != null && profile.flag("twoFactorEnabled") : security.flag("enabled");
        if (enabled) {
            JSONObject result = secondFactor(session, "status", null);
            if (!result.optBoolean("verified")) {
                String method = result.optString("method");
                if (!"app".equals(method) && !"email".equals(method)) {
                    throw new Failure(503, "Your two-factor method is unavailable.");
                }
                return new Challenge(false, method);
            }
        }
        Record perm = isStaff(session) ? readOptional(session, "userPermissions/" + encode(session.uid)) : null;
        session.permissions = perm == null ? new JSONObject() : perm.fields;
        session.accessReady = true;
        return new Challenge(true, "");
    }

    static String displayName(Session session) {
        String name = new Record("", session.profile == null ? new JSONObject() : session.profile).value("name");
        return name.isEmpty() ? session.email : name;
    }

    Record loadProfile(Session session) throws Exception {
        if (!session.accessReady) throw new Failure(403, "Sign in before opening your profile.");
        ensureToken(session);
        Record profile=readOptional(session,"users/"+encode(session.uid));
        return profile==null?new Record(session.uid,new JSONObject()):profile;
    }

    Record saveProfile(Session session,Record profile,ProfileUpdate update) throws Exception {
        if (!session.accessReady || !session.uid.equals(profile.id))
            throw new Failure(403,"Sign in before changing your profile.");
        update.validate();
        ensureToken(session);
        JSONObject fields=new JSONObject()
                .put("name",stringValue(update.name())).put("phone",stringValue(update.phone()))
                .put("company",stringValue(update.company())).put("address",stringValue(update.address()))
                .put("bio",stringValue(update.bio())).put("updatedAt",stringValue(Instant.now().toString()));
        JSONObject precondition;
        if(profile.updateTime.isEmpty()){
            fields.put("email",stringValue(session.email)).put("createdAt",stringValue(Instant.now().toString()));
            precondition=new JSONObject().put("exists",false);
        } else {
            precondition=new JSONObject().put("updateTime",profile.updateTime);
        }
        JSONArray mask=new JSONArray();
        fields.keys().forEachRemaining(mask::put);
        String name="projects/"+BuildConfig.FIREBASE_PROJECT_ID+"/databases/(default)/documents/users/"+session.uid;
        JSONObject write=new JSONObject().put("update",new JSONObject().put("name",name).put("fields",fields))
                .put("updateMask",new JSONObject().put("fieldPaths",mask)).put("currentDocument",precondition);
        JSONObject result;
        try {
            result=request(FIRESTORE.substring(0,FIRESTORE.length()-1)+":commit","POST","application/json",
                    new JSONObject().put("writes",new JSONArray().put(write)).toString(),session,false);
        } catch(Failure failure) {
            if(failure.code==409 || failure.getMessage().toLowerCase(java.util.Locale.ROOT).contains("precondition"))
                throw new Failure(409,"This profile changed elsewhere. Reopen it to load the latest version.");
            throw failure;
        }
        JSONObject merged=new JSONObject(profile.fields.toString());
        for(var keys=fields.keys();keys.hasNext();){
            String key=keys.next();
            merged.put(key,fields.get(key));
        }
        session.profile=merged;
        JSONArray writes=result.optJSONArray("writeResults");
        JSONObject written=writes==null?null:writes.optJSONObject(0);
        return new Record(session.uid,merged,written==null?profile.updateTime:written.optString("updateTime",profile.updateTime));
    }

    static boolean isStaff(Session session) {
        String role = new Record("", session.profile == null ? new JSONObject() : session.profile).value("role");
        return "staff".equals(role) || "customer".equals(role);
    }

    boolean canRead(Session session, String collection) {
        if (!session.accessReady) return false;
        if (!isStaff(session)) return true;
        String feature = switch (collection) {
            case "contacts", "deals" -> "crm";
            case "posTransactions" -> "pos";
            default -> collection;
        };
        Record permissions = new Record("", session.permissions);
        return "pushNotifications".equals(collection) ||
                (permissions.includes("permissions", feature) && !permissions.includes("deniedPermissions", feature));
    }

    void sendCode(Session session) throws Exception { secondFactor(session, "send", null); }

    TwoFactorStatus twoFactorStatus(Session session) throws Exception {
        JSONObject status = secondFactor(session, "status", null);
        if (!status.has("required") || !status.has("verified")) {
            throw new Failure(503, "Two-factor status is unavailable. Try again later.");
        }
        return new TwoFactorStatus(status.getBoolean("required"), status.getBoolean("verified"),
                status.optString("method"));
    }

    void disableTwoFactor(Session session) throws Exception {
        if (!secondFactor(session, "disable", null).optBoolean("success")) {
            throw new Failure(503, "Could not turn off two-factor authentication.");
        }
        session.proof = null;
    }

    Challenge verifyCode(Session session, String code) throws Exception {
        if (!secondFactor(session, "verify", code).optBoolean("verified")) {
            throw new Failure(400, "Could not verify the code.");
        }
        return loadAccess(session);
    }

    private JSONObject secondFactor(Session session, String action, String code) throws Exception {
        ensureToken(session);
        JSONObject payload = new JSONObject().put("action", action);
        if (code != null) payload.put("code", code);
        try {
            return request(BuildConfig.APP_SERVER + "/api/auth/two-factor", "POST", "application/json", payload.toString(), session, true);
        } catch (Failure failure) {
            if (failure.code == 404 || failure.code >= 500) {
                throw new Failure(failure.code, "BizFlow’s two-factor service is unavailable. Try again later.");
            }
            throw failure;
        }
    }

    private boolean emailVerified(String idToken) throws Exception {
        String body = idToken.split("\\.")[1];
        byte[] raw = android.util.Base64.decode(body, android.util.Base64.URL_SAFE | android.util.Base64.NO_WRAP);
        return new JSONObject(new String(raw, StandardCharsets.UTF_8)).optBoolean("email_verified");
    }

    private Record readOptional(Session session, String path) throws Exception {
        try {
            JSONObject result = request(FIRESTORE + path, "GET", null, null, session, false);
            return parseRecord(result);
        } catch (Failure failure) {
            if (failure.code == 404) return null;
            throw failure;
        }
    }

    List<Record> list(Session session, String name) throws Exception {
        if (!usesWorkspaceQuery(name)) return listPage(session, name, "").records();
        if (!canRead(session, name)) throw new Failure(403, "Your workspace role can’t open this section.");
        ensureToken(session);
        return listWorkspaceRecords(session, name);
    }

    static boolean usesWorkspaceQuery(String name) {
        return "orders".equals(name) || "posTransactions".equals(name) || "pushNotifications".equals(name);
    }

    record RecordPage(List<Record> records, String nextToken) {}

    RecordPage listPage(Session session, String name, String token) throws Exception {
        if (!canRead(session, name) || usesWorkspaceQuery(name)) throw new Failure(403, "Your workspace role can't open this section.");
        ensureToken(session);
        String path = collectionUrl(session, name) + "?pageSize=50&orderBy=" + encode("createdAt desc");
        if (!token.isEmpty()) path += "&pageToken=" + encode(token);
        JSONObject result = request(path, "GET", null, null, session, false);
        JSONArray entries = result.optJSONArray("documents");
        List<Record> records = new ArrayList<>();
        if (entries != null) for (int i = 0; i < entries.length(); i++) records.add(parseRecord(entries.getJSONObject(i)));
        return new RecordPage(records, result.optString("nextPageToken", ""));
    }

    private List<Record> listWorkspaceRecords(Session session, String name) throws Exception {
        String owner = new Record("", session.profile).value("ownerId");
        String key = "orders".equals(name) ? "ownerId" : "userId";
        String account = ("orders".equals(name) || "posTransactions".equals(name)) &&
                isStaff(session) && !owner.isEmpty() ? owner : session.uid;
        JSONObject filter = new JSONObject().put("field", new JSONObject().put("fieldPath", key))
                .put("op", "EQUAL").put("value", stringValue(account));
        JSONObject query = new JSONObject().put("from", new JSONArray().put(new JSONObject().put("collectionId", name)))
                .put("where", new JSONObject().put("fieldFilter", filter));
        boolean hasDateIndex = !"orders".equals(name) && !"posProducts".equals(name);
        query.put("limit", hasDateIndex ? 50 : 100);
        if (hasDateIndex) {
            query.put("orderBy", new JSONArray().put(new JSONObject()
                    .put("field", new JSONObject().put("fieldPath", "createdAt")).put("direction", "DESCENDING")));
        }
        JSONArray results;
        try {
            results = queryDocuments(session, query);
        } catch (Failure failure) {
            if (!hasDateIndex || failure.code != 400 ||
                    !failure.getMessage().toLowerCase(java.util.Locale.ROOT).contains("index")) throw failure;
            query.remove("orderBy");
            query.put("limit", 100);
            results = queryDocuments(session, query);
        }
        List<Record> records = new ArrayList<>();
        for (int index = 0; index < results.length(); index++) {
            JSONObject item = results.getJSONObject(index).optJSONObject("document");
            if (item != null) records.add(parseRecord(item));
        }
        records.sort((left, right) -> right.value("createdAt").compareTo(left.value("createdAt")));
        return records.subList(0, Math.min(50, records.size()));
    }

    SaleCatalog cashCatalog(Session session) throws Exception {
        if (!canRead(session, "posTransactions") || isStaff(session)) throw new Failure(403, "Your role cannot record a cash sale.");
        ensureToken(session);
        List<SaleItem> items = new ArrayList<>();
        for (Record record : list(session, "inventory")) {
            if (record.flag("sellInPOS")) addSaleItem(items, record, true);
        }
        for (Record record : listWorkspaceRecords(session, "posProducts")) {
            if (record.flag("enabled")) addSaleItem(items, record, false);
        }
        Record settings = readOptional(session, "posReceiptSettings/" + encode(session.uid));
        double tax = settings != null && !settings.value("defaultTaxRate").isEmpty()
                ? settings.number("defaultTaxRate") * 100 : 8;
        return new SaleCatalog(items, Math.max(0, Math.min(100, tax)));
    }

    private static void addSaleItem(List<SaleItem> items, Record record, boolean inventory) {
        if (record.value("price").isEmpty() || record.updateTime.isEmpty()) return;
        double price = record.number("price");
        if (!Double.isFinite(price) || price < 0) return;
        long available = inventory ? (long) record.number("quantity") :
                record.value("stock").isEmpty() ? -1 : (long) record.number("stock");
        if (available != 0) items.add(new SaleItem(record.id, record.value("name"), Math.round(price * 100),
                available, inventory, record.updateTime));
    }

    static long saleSubtotal(List<SaleLine> lines) {
        long result = 0;
        for (SaleLine line : lines) result = Math.addExact(result, Math.multiplyExact(line.item().priceCents(), line.quantity()));
        return result;
    }

    static long saleTax(long subtotal, java.math.BigDecimal percent) {
        return percent.multiply(java.math.BigDecimal.valueOf(subtotal)).movePointLeft(2)
                .setScale(0, java.math.RoundingMode.HALF_UP).longValueExact();
    }

    void recordCashSale(Session session, String saleId, List<SaleLine> lines, long tax, long cash) throws Exception {
        if (!canRead(session, "posTransactions") || isStaff(session)) throw new Failure(403, "Your role cannot record a cash sale.");
        if (lines.isEmpty() || !saleId.matches("[0-9a-f-]{36}")) throw new Failure(400, "Add items before recording the sale.");
        long subtotal = saleSubtotal(lines);
        long total = Math.addExact(subtotal, tax);
        if (tax < 0 || cash < total) throw new Failure(400, "Cash received must cover the sale total.");
        ensureToken(session);
        if (readOptional(session, "posTransactions/" + saleId) != null) return;
        String path = "projects/" + BuildConfig.FIREBASE_PROJECT_ID + "/databases/(default)/documents/";
        JSONObject now = new JSONObject().put("timestampValue", Instant.now().toString());
        JSONArray writes = new JSONArray();
        JSONArray saleItems = new JSONArray();
        for (SaleLine line : lines) {
            SaleItem item = line.item();
            int quantity = line.quantity();
            if (quantity < 1 || item.stock() >= 0 && item.stock() < quantity) throw new Failure(400, "Not enough stock for " + item.name());
            JSONObject row = new JSONObject().put("itemId", stringValue(item.id())).put("name", stringValue(item.name()))
                    .put("isInventorySystem", boolValue(item.inventory())).put("quantity", intValue(quantity))
                    .put("price", numberValue(item.priceCents() / 100d)).put("subtotal", numberValue(item.priceCents() * quantity / 100d))
                    .put("timestamp", now);
            saleItems.put(new JSONObject().put("mapValue", new JSONObject().put("fields", row)));
            JSONObject changes = new JSONObject().put("updatedAt", now);
            JSONArray mask = new JSONArray().put("updatedAt");
            if (item.stock() >= 0) {
                String stockField = item.inventory() ? "quantity" : "stock";
                changes.put(stockField, intValue(item.stock() - quantity));
                mask.put(stockField);
            }
            String productPath = item.inventory() ? "users/" + session.uid + "/inventory/" : "posProducts/";
            writes.put(new JSONObject().put("update", new JSONObject().put("name", path + productPath + item.id()).put("fields", changes))
                    .put("updateMask", new JSONObject().put("fieldPaths", mask))
                    .put("currentDocument", new JSONObject().put("updateTime", item.updateTime())));
        }
        JSONObject sale = new JSONObject().put("userId", stringValue(session.uid)).put("createdBy", stringValue(session.uid))
                .put("transactionNumber", stringValue("POS-" + saleId.substring(0, 8).toUpperCase(java.util.Locale.ROOT)))
                .put("createdAt", now).put("status", stringValue("completed")).put("paymentMethod", stringValue("cash"))
                .put("items", new JSONObject().put("arrayValue", new JSONObject().put("values", saleItems)))
                .put("subtotal", numberValue(subtotal / 100d)).put("tax", numberValue(tax / 100d)).put("discount", numberValue(0))
                .put("total", numberValue(total / 100d)).put("cashReceived", numberValue(cash / 100d))
                .put("change", numberValue((cash - total) / 100d));
        writes.put(new JSONObject().put("update", new JSONObject().put("name", path + "posTransactions/" + saleId).put("fields", sale))
                .put("currentDocument", new JSONObject().put("exists", false)));
        try {
            request(FIRESTORE.substring(0, FIRESTORE.length() - 1) + ":commit", "POST", "application/json",
                    new JSONObject().put("writes", writes).toString(), session, false);
        } catch (IOException failure) {
            if (readOptional(session, "posTransactions/" + saleId) != null) return;
            throw failure;
        }
    }

    private JSONArray queryDocuments(Session session, JSONObject query) throws Exception {
        JSONObject result = request(FIRESTORE.substring(0, FIRESTORE.length() - 1) + ":runQuery", "POST",
                "application/json", new JSONObject().put("structuredQuery", query).toString(), session, false);
        return result.getJSONArray("rows");
    }

    List<String> sendDocumentEmail(Session session, DocumentEmail document, String recipient) throws Exception {
        String collection = document.invoice() != null ? "invoices" : "posTransactions";
        if (!canRead(session, collection) || isStaff(session)) throw new Failure(403, "Your workspace role can't send this email.");
        ensureToken(session);
        JSONObject result = request(BuildConfig.APP_SERVER + document.endpoint(), "POST", "application/json",
                document.payload(recipient).toString(), session, false);
        if (!result.optBoolean("success")) throw new Failure(502, "The email service did not confirm delivery.");
        JSONArray files = result.optJSONArray("attachmentFiles");
        List<String> names = new ArrayList<>();
        for (int i = 0; files != null && i < files.length(); i++) names.add(files.getString(i));
        return names;
    }

    void syncCreation(Session account,String collection,String id,JSONObject fields) throws Exception {
        if(!canRead(account,collection)||isStaff(account)||!id.matches("[a-f0-9-]{36}"))
            throw new Failure(403,"Access required to sync.");
        ensureToken(account);
        try{
            request(collectionUrl(account,collection)+"?documentId="+id,"POST","application/json",
                    new JSONObject().put("fields",fields).toString(),account,false);
        }catch(Failure failure){
            if(failure.code!=409)throw failure;
            Record existing=readOptional(account,"users/"+encode(account.uid)+"/"+collection+"/"+id);
            if(existing==null||!id.equals(existing.value("mobileCreationId")))throw failure;
        }
    }

    void save(Session session, String name, JSONObject fields) throws Exception {
        if (!canRead(session, name) || isStaff(session)) throw new Failure(403, "Your workspace role can’t add records here.");
        ensureToken(session);
        String now = Instant.now().toString();
        if ("notes".equals(name)) {
            JSONObject timestamp = new JSONObject().put("timestampValue", now);
            fields.put("createdAt", timestamp).put("updatedAt", timestamp);
        } else {
            fields.put("createdAt", stringValue(now));
        }
        request(collectionUrl(session, name), "POST", "application/json",
                new JSONObject().put("fields", fields).toString(), session, false);
    }

    void update(Session session, String name, Record record, JSONObject fields) throws Exception {
        if (!canRead(session, name) || isStaff(session)) throw new Failure(403, "Your workspace role can't edit this record.");
        if (record.updateTime.isEmpty()) throw new Failure(409, "Refresh this list before editing the record.");
        ensureToken(session);
        String base = "orders".equals(name) ? FIRESTORE + "orders" : collectionUrl(session, name);
        fields.put("updatedAt", new JSONObject().put("timestampValue", Instant.now().toString()));
        JSONArray paths = new JSONArray();
        fields.keys().forEachRemaining(paths::put);
        String document = base.substring("https://firestore.googleapis.com/v1/".length()) + "/" + record.id;
        JSONObject update = new JSONObject()
                .put("update", new JSONObject().put("name", document).put("fields", fields))
                .put("updateMask", new JSONObject().put("fieldPaths", paths))
                .put("currentDocument", new JSONObject().put("updateTime", record.updateTime));
        request(FIRESTORE.substring(0, FIRESTORE.length() - 1) + ":commit", "POST", "application/json",
                new JSONObject().put("writes", new JSONArray().put(update)).toString(), session, false);
    }

    Record setNotificationFlag(Session session,Record record,String field,boolean value) throws Exception {
        if (!"read".equals(field) && !"archived".equals(field)) throw new IllegalArgumentException("Unknown notification action.");
        if (!canRead(session,"pushNotifications") || !session.uid.equals(record.value("userId"))) {
            throw new Failure(403,"You can only change your own notifications.");
        }
        if (record.updateTime.isEmpty()) throw new Failure(409,"Refresh notifications before changing this item.");
        ensureToken(session);
        JSONObject fields=new JSONObject().put(field,boolValue(value));
        JSONArray paths=new JSONArray().put(field);
        if ("archived".equals(field)) {
            fields.put("archivedAt",value ? new JSONObject().put("timestampValue",Instant.now().toString())
                    : new JSONObject().put("nullValue",JSONObject.NULL));
            paths.put("archivedAt");
        }
        String resource="projects/"+BuildConfig.FIREBASE_PROJECT_ID+"/databases/(default)/documents/pushNotifications/"+record.id;
        JSONObject update=new JSONObject().put("update",new JSONObject().put("name",resource).put("fields",fields))
                .put("updateMask",new JSONObject().put("fieldPaths",paths))
                .put("currentDocument",new JSONObject().put("updateTime",record.updateTime));
        JSONObject response;
        try {
            response=request(FIRESTORE.substring(0,FIRESTORE.length()-1)+":commit","POST","application/json",
                    new JSONObject().put("writes",new JSONArray().put(update)).toString(),session,false);
        } catch(Failure failure) {
            if(failure.code==409 || failure.getMessage().toLowerCase(java.util.Locale.ROOT).contains("precondition"))
                throw new Failure(409,"This notification changed. Refresh the inbox and try again.");
            throw failure;
        }
        JSONObject merged=new JSONObject(record.fields.toString());
        for(var keys=fields.keys();keys.hasNext();){
            String key=keys.next();merged.put(key,fields.get(key));
        }
        JSONArray results=response.optJSONArray("writeResults");
        JSONObject result=results==null?null:results.optJSONObject(0);
        return new Record(record.id,merged,result==null?"":result.optString("updateTime"));
    }

    private String collectionUrl(Session session, String name) {
        String ownerId = new Record("", session.profile).value("ownerId");
        String target = isStaff(session) && "inventory".equals(name) && !ownerId.isEmpty() ? ownerId : session.uid;
        return FIRESTORE + "users/" + encode(target) + "/" + encode(name);
    }

    private static Record parseRecord(JSONObject json) {
        String name = json.optString("name");
        JSONObject fields = json.optJSONObject("fields");
        return new Record(name.substring(name.lastIndexOf('/') + 1), fields == null ? new JSONObject() : fields,
                json.optString("updateTime"));
    }

    static JSONObject stringValue(String value) throws Exception { return new JSONObject().put("stringValue", value); }
    static JSONObject numberValue(double value) throws Exception { return new JSONObject().put("doubleValue", value); }
    static JSONObject intValue(long value) throws Exception { return new JSONObject().put("integerValue", Long.toString(value)); }
    static JSONObject boolValue(boolean value) throws Exception { return new JSONObject().put("booleanValue", value); }

    private static String encode(String value) { return android.net.Uri.encode(value); }

    private JSONObject request(String address, String verb, String contentType, String data, Session session, boolean secondFactor) throws Exception {
        URL url = new URL(address);
        if (!"https".equals(url.getProtocol())) throw new Failure(400, "The workspace requires HTTPS.");
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setRequestMethod(verb);
        connection.setConnectTimeout(9_000);
        boolean mail = address.equals(BuildConfig.APP_SERVER + "/api/send-invoice-email")
                || address.equals(BuildConfig.APP_SERVER + "/api/email/send-automated");
        connection.setReadTimeout(mail ? 30_000 : 12_000);
        connection.setInstanceFollowRedirects(false);
        connection.setRequestProperty("Accept", "application/json");
        if (session != null) connection.setRequestProperty("Authorization", "Bearer " + session.idToken);
        if (secondFactor && session != null && session.proof != null)
            connection.setRequestProperty("Cookie", "blizflow_two_factor=" + session.proof);
        try {
            if (data != null) {
                byte[] raw = data.getBytes(StandardCharsets.UTF_8);
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", contentType);
                connection.setFixedLengthStreamingMode(raw.length);
                try (var output = connection.getOutputStream()) { output.write(raw); }
            }
            int code = connection.getResponseCode();
            InputStream source = code >= 400 ? connection.getErrorStream() : connection.getInputStream();
            String response = "";
            if (source != null) try (source; ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
                byte[] chunk = new byte[8192];
                for (int bytes; (bytes = source.read(chunk)) != -1; ) buffer.write(chunk, 0, bytes);
                response = new String(buffer.toByteArray(), StandardCharsets.UTF_8);
            }
            JSONObject json;
            try {
                json = response.trim().startsWith("[") ? new JSONObject().put("rows", new JSONArray(response))
                        : new JSONObject(response);
            } catch (Exception ignored) { json = new JSONObject(); }
            if (code < 200 || code >= 300) {
                JSONObject error = json.optJSONObject("error");
                String reason = error == null ? json.optString("error", "") : error.optString("message");
                throw new Failure(code, reason.isEmpty() ? "The workspace request could not be completed." : reason);
            }
            if (secondFactor && session != null) {
                for (var header : connection.getHeaderFields().entrySet()) {
                    if (!"set-cookie".equalsIgnoreCase(header.getKey())) continue;
                    for (String cookie : header.getValue()) {
                        if (cookie.startsWith("blizflow_two_factor=")) {
                            String proof = cookie.split(";", 2)[0].substring("blizflow_two_factor=".length());
                            if (proof.matches("[0-9a-f]{64}")) session.proof = proof;
                        }
                    }
                }
            }
            return json;
        } finally {
            connection.disconnect();
        }
    }
}
