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
        String uid, email, idToken, refreshToken, proof;
        long expiresAt;
        JSONObject profile;
        JSONObject permissions;
        boolean accessReady;
    }

    static final class Record {
        final String id;
        final JSONObject fields;
        Record(String id, JSONObject fields) { this.id = id; this.fields = fields; }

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
        JSONObject payload = new JSONObject().put("requestType", "PASSWORD_RESET").put("email", email);
        try {
            request("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=" +
                BuildConfig.FIREBASE_API_KEY, "POST", "application/json", payload.toString(), null, false);
        } catch (Failure failure) {
            if (!"EMAIL_NOT_FOUND".equals(failure.getMessage())) throw failure;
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

    private void ensureToken(Session session) throws Exception {
        if (session.idToken == null || System.currentTimeMillis() >= session.expiresAt) refresh(session);
    }

    Challenge loadAccess(Session session) throws Exception {
        session.accessReady = false;
        ensureToken(session);
        Record profile = readOptional(session, "users/" + encode(session.uid));
        Record security = readOptional(session, "users/" + encode(session.uid) + "/security/twoFactor");
        session.profile = profile == null ? new JSONObject() : profile.fields;
        Record settings = readOptional(session, "systemSettings/security");
        if (settings != null && !"false".equals(settings.value("requireEmailVerification")) && !emailVerified(session.idToken)) {
            throw new Failure(403, "Verify your email address before opening BlizFlow.");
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

    static boolean isStaff(Session session) {
        String role = new Record("", session.profile == null ? new JSONObject() : session.profile).value("role");
        return "staff".equals(role) || "customer".equals(role);
    }

    boolean canRead(Session session, String collection) {
        if (!session.accessReady) return false;
        if (!isStaff(session)) return true;
        Record permissions = new Record("", session.permissions);
        return permissions.includes("permissions", collection) && !permissions.includes("deniedPermissions", collection);
    }

    void sendCode(Session session) throws Exception { secondFactor(session, "send", null); }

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
                throw new Failure(failure.code, "BlizFlow’s two-factor service is unavailable. Try again later.");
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
        if (!canRead(session, name)) throw new Failure(403, "Your workspace role can’t open this section.");
        ensureToken(session);
        JSONObject result = request(collectionUrl(session, name) + "?pageSize=50&orderBy=" + encode("createdAt desc"),
                "GET", null, null, session, false);
        JSONArray entries = result.optJSONArray("documents");
        List<Record> records = new ArrayList<>();
        if (entries != null) for (int i = 0; i < entries.length(); i++) records.add(parseRecord(entries.getJSONObject(i)));
        return records;
    }

    void save(Session session, String name, JSONObject fields) throws Exception {
        if (!canRead(session, name) || isStaff(session)) throw new Failure(403, "Your workspace role can’t add records here.");
        ensureToken(session);
        fields.put("createdAt", stringValue(Instant.now().toString()));
        request(collectionUrl(session, name), "POST", "application/json",
                new JSONObject().put("fields", fields).toString(), session, false);
    }

    private String collectionUrl(Session session, String name) {
        String ownerId = new Record("", session.profile).value("ownerId");
        String target = isStaff(session) && "inventory".equals(name) && !ownerId.isEmpty() ? ownerId : session.uid;
        return FIRESTORE + "users/" + encode(target) + "/" + encode(name);
    }

    private static Record parseRecord(JSONObject json) {
        String name = json.optString("name");
        JSONObject fields = json.optJSONObject("fields");
        return new Record(name.substring(name.lastIndexOf('/') + 1), fields == null ? new JSONObject() : fields);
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
        connection.setReadTimeout(12_000);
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
            try { json = new JSONObject(response); } catch (Exception ignored) { json = new JSONObject(); }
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
