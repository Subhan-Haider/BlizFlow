package com.blizflow.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

final class SessionVault {
    private static final String KEY = "blizflow-mobile-session";
    private final SharedPreferences preferences;
    SessionVault(Context context) { preferences = context.getSharedPreferences("secure_session", Context.MODE_PRIVATE); }

    private SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        SecretKey existing = (SecretKey) store.getKey(KEY, null);
        if (existing != null) return existing;
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .build());
        return generator.generateKey();
    }

    synchronized void write(WorkspaceApi.Session session) throws Exception {
        if (!session.accessReady) throw new IllegalStateException("Session has not been verified");
        JSONObject record = new JSONObject().put("uid", session.uid).put("email", session.email)
                .put("refresh", session.refreshToken).put("proof", session.proof);
        put("session",record);
    }

    synchronized void put(String name,JSONObject record) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key());
        byte[] iv = cipher.getIV();
        byte[] encrypted = cipher.doFinal(record.toString().getBytes(StandardCharsets.UTF_8));
        byte[] envelope = new byte[iv.length + encrypted.length];
        System.arraycopy(iv, 0, envelope, 0, iv.length);
        System.arraycopy(encrypted, 0, envelope, iv.length, encrypted.length);
        if(!preferences.edit().putString(name,Base64.encodeToString(envelope,Base64.NO_WRAP)).commit())throw new java.io.IOException("Storage unavailable");
    }

    synchronized JSONObject get(String name) throws Exception {
        String encoded = preferences.getString(name, null);
        if (encoded == null) return null;
        byte[] envelope = Base64.decode(encoded, Base64.NO_WRAP);
        if (envelope.length <= 12) throw new IllegalStateException("Invalid saved session");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Arrays.copyOf(envelope, 12)));
        return new JSONObject(new String(cipher.doFinal(envelope, 12, envelope.length - 12), StandardCharsets.UTF_8));
    }

    synchronized WorkspaceApi.Session read() throws Exception {
        JSONObject record=get("session");
        if(record==null)return null;
        WorkspaceApi.Session session = new WorkspaceApi.Session();
        session.uid = record.getString("uid");
        session.email = record.getString("email");
        session.refreshToken = record.getString("refresh");
        session.proof = record.optString("proof", null);
        return session;
    }

    synchronized java.util.List<String> pending(String uid){
        java.util.List<String> names=new java.util.ArrayList<>();
        for(String name:preferences.getAll().keySet())if(name.startsWith("pending:"+uid+":"))names.add(name);
        return names;
    }

    synchronized void remove(String name){preferences.edit().remove(name).commit();}

    synchronized void clear() { preferences.edit().remove("session").apply(); }
}
