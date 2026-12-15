package com.blizflow.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.content.res.ColorStateList;
import android.graphics.drawable.RippleDrawable;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.text.TextWatcher;
import android.text.Editable;
import android.util.Patterns;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.*;
import org.json.JSONObject;
import org.json.JSONArray;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
    private static final int PAPER = 0xfff4f6f2, INK = 0xff16291f, FOREST = 0xff142e24;
    private static final int MOSS = 0xff52655a, GREEN = 0xff1c5941;
    private static final int PALE = 0xffe5eee7, LINE = 0xffdbe4dc, LIME = 0xffdcf4a6;
    private enum Tab {
        HOME("Home", ""), INVOICES("Invoices", "invoices"),
        CLIENTS("Clients", "clients"), STOCK("Stock", "inventory"),
        MORE("More", ""), EXPENSES("Expenses", "expenses"),
        ORDERS("Orders", "orders"), POS("POS sales", "posTransactions"),
        NOTES("Notes", "notes"), PROJECTS("Projects", "projects"),
        CONTACTS("CRM contacts", "contacts"), DEALS("CRM deals", "deals"),
        NOTIFICATIONS("Notifications", "pushNotifications"), REPORTS("Reports", "reports"),
        PROFIT_SPLIT("Profit Split", ""), REGISTER("Cash register", "posTransactions"),
        SEARCH("Search", ""), PROFILE("Profile", "");
        final String label, collection;
        Tab(String label, String collection) {
            this.label = label;
            this.collection = collection;
        }
    }
    private final WorkspaceApi api = new WorkspaceApi();
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ExecutorService workspaceReaders = Executors.newFixedThreadPool(3);
    private final List<Future<?>> workspaceReads = new ArrayList<>();
    private String workspaceQuery = "";
    private final Map<Tab,List<WorkspaceApi.Record>> cache = new EnumMap<>(Tab.class);
    private final Map<Tab,List<WorkspaceApi.Record>> samples = new EnumMap<>(Tab.class);
    private final Map<Tab,WorkspaceApi.RecordPage> collectionPages = new EnumMap<>(Tab.class);
    private SessionVault vault;
    private WorkspaceApi.Session session;
    private LinearLayout root, body, rows, navigationBar;
    private TextView notice;
    private boolean demo, remember = true;
    private int generation;
    private Tab current = Tab.HOME;
    private InboxFilter inboxFilter=InboxFilter.INBOX;

    private String cameraFile,scanOwner;
    private boolean locked,offline;
    private Tab widgetTarget;
    private final Alerts alerts=new Alerts();
    private android.os.CancellationSignal prompt;

    private final Set<AlertDialog> dialogs=Collections.newSetFromMap(new WeakHashMap<>());
    private class WorkspaceDialog extends AlertDialog.Builder {
        WorkspaceDialog(android.content.Context context){super(context);}
        @Override public AlertDialog create(){
            AlertDialog dialog=super.create();
            dialogs.add(dialog);
            return dialog;
        }
    }

    private boolean photoReady;
    private void capture(int kind){
        cameraFile=UUID.randomUUID()+".jpg";
        scanOwner=demo?"demo":session.uid;
        var uri=android.net.Uri.parse("content://"+getPackageName()+".invoice-pdf/scan/"+cameraFile);
        var intent=new android.content.Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE)
                .putExtra(android.provider.MediaStore.EXTRA_OUTPUT,uri)
                .addFlags(android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION|android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
        intent.setClipData(android.content.ClipData.newRawUri("Scan",uri));
        try{startActivityForResult(intent,kind);}
        catch(android.content.ActivityNotFoundException missing){
            discardPhoto();
            Toast.makeText(this,"No camera app available.",Toast.LENGTH_LONG).show();
        }
    }

    @Override protected void onSaveInstanceState(Bundle state){
        state.putString("photo",cameraFile);
        state.putString("scanOwner",scanOwner);
        state.putBoolean("photoReady",photoReady);
        state.putBoolean("receipt",receiptPhoto);
        super.onSaveInstanceState(state);
    }

    private boolean receiptPhoto;
    @Override protected void onActivityResult(int request,int result,android.content.Intent data){
        super.onActivityResult(request,result,data);
        if(request!=80&&request!=81)return;
        if(result!=RESULT_OK){discardPhoto();return;}
        receiptPhoto=request==81;
        photoReady=true;
        processPhoto();
    }

    private void discardPhoto(){
        if(cameraFile!=null)new java.io.File(getCacheDir(),cameraFile).delete();
        cameraFile=null;
        photoReady=false;
    }

    private void processPhoto(){
        if(!photoReady||locked||cameraFile==null||(!demo&&(session==null||(!session.accessReady&&!offline))))return;
        if(!(demo?"demo":session.uid).equals(scanOwner)){discardPhoto();return;}
        var file=new java.io.File(getCacheDir(),cameraFile);
        boolean receipt=receiptPhoto;
        photoReady=false;
        cameraFile=null;
        Toast.makeText(this,receipt?"Reading receipt...":"Reading barcode...",Toast.LENGTH_SHORT).show();
        runTask(()->{
            try{
                var image=PhotoScan.load(file);
                try{
                    if(receipt){
                        var draft=ReceiptDraft.parse(PhotoScan.receipt(this,image));
                        return ()->editor(Tab.EXPENSES,null,draft,"");
                    }
                    String code=PhotoScan.barcode(image);
                    return ()->findBarcode(code);
                }finally{image.recycle();}
            }catch(LinkageError unavailable){throw new java.io.IOException(unavailable);}
            finally{file.delete();}
        },error->Toast.makeText(this,"Could not read this photo. Try again in brighter light.",Toast.LENGTH_LONG).show());
    }

    private void findBarcode(String code){
        var records=displayedRecords(Tab.STOCK);
        if(records!=null)for(var item:records){
            if(code.equals(item.value("barcode"))||code.equals(item.value("sku"))){
                openRecord(Tab.STOCK,item);
                return;
            }
        }
        var dialog=new WorkspaceDialog(this).setTitle("Barcode scanned").setMessage(code+"\nNo match in loaded inventory.").setNegativeButton("Close",null);
        if(canWrite())dialog.setPositiveButton("Add item",(d,w)->editor(Tab.STOCK,null,null,code));
        dialog.show();
    }

    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==83&&session!=null&&session.accessReady&&!locked){
            setAlerts(results.length>0&&results[0]==0);
            workspace();
        }
    }

    private void setAlerts(boolean enabled){
        Alerts.set(this,session.uid,enabled);
        if(enabled){
            OfflineSync.schedule(this,true);
            startAlerts();
        }else{
            alerts.stop();
            getSystemService(android.app.job.JobScheduler.class).cancel(901);
        }
    }

    private Tab destination(android.content.Intent intent){
        String name=intent.getStringExtra("destination");
        if(name==null)return Tab.HOME;
        return switch(name){
            case "INVOICES"->Tab.INVOICES;
            case "EXPENSES"->Tab.EXPENSES;
            case "STOCK"->Tab.STOCK;
            case "ORDERS"->Tab.ORDERS;
            default->Tab.HOME;
        };
    }

    @Override protected void onNewIntent(android.content.Intent intent){
        super.onNewIntent(intent);
        setIntent(intent);
        if(!locked&&session!=null&&session.accessReady)select(destination(intent));
        else widgetTarget=destination(intent);
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        vault = new SessionVault(this);
        sampleData();
        if(saved!=null){
            cameraFile=saved.getString("photo");
            photoReady=saved.getBoolean("photoReady");
            receiptPhoto=saved.getBoolean("receipt");
            scanOwner=saved.getString("scanOwner");
        }
        restore();
    }

    private void restore(){
        generation++;
        frame();
        add(body,text("BizFlow",32,INK,true),20);
        add(body,text("Opening your workspace…",15,MOSS,false),8);
        runTask(() -> {
            WorkspaceApi.Session savedSession = vault.read();
            if (savedSession == null) return () -> signIn("", "");
            return ()->{
                Runnable resume=()->resumeAccount(savedSession);
                if(lockEnabled(savedSession.uid))unlock(resume);
                else resume.run();
            };
        }, failure -> signIn("", "Could not restore your session. Sign in again to continue."));
    }

    private void resumeAccount(WorkspaceApi.Session account){
        runTask(()->{
            var access=api.loadAccess(account);
            return ()->open(account,access,destination(getIntent()));
        },failure->{
            if(failure instanceof java.io.IOException&&!(failure instanceof WorkspaceApi.Failure)){
                session=account;
                offlineScreen();
            }else signIn(account.email,friendly(failure));
        });
    }

    private void offlineScreen(){
        offline=true;
        generation++;
        frame();
        add(body,text("Offline capture",26,INK,true),20);
        add(body,text("New entries stay on this device until your account reconnects.",15,MOSS,false),8);
        add(body,text(vault.pending(session.uid).size()+" waiting to sync",15,GREEN,true),12);
        add(body,button("Scan receipt",true,()->capture(81)),12);
        add(body,button("New expense",false,()->editor(Tab.EXPENSES,null)),8);
        add(body,button("New note",false,()->editor(Tab.NOTES,null)),8);
        add(body,button("Retry connection",false,this::restore),12);
        processPhoto();
        add(body,button("Sign out",false,this::signOut),8);
    }

    private boolean lockEnabled(String uid){
        return android.os.Build.VERSION.SDK_INT>=28&&getPreferences(0).getBoolean("lock:"+uid,false);
    }

    private void unlock(Runnable success){
        if(android.os.Build.VERSION.SDK_INT<28)return;
        locked=true;
        generation++;
        frame();
        add(body,text("BizFlow locked",26,INK,true),20);
        Button retry=button("Unlock",true,()->unlock(success));
        add(body,retry,10);
        add(body,button("Sign in again",false,this::signOut),8);
        prompt=new android.os.CancellationSignal();
        var request=prompt;
        var biometric=new android.hardware.biometrics.BiometricPrompt.Builder(this)
                .setTitle("Unlock BizFlow")
                .setNegativeButton("Cancel",getMainExecutor(),(d,w)->retry.setEnabled(true)).build();
        retry.setEnabled(false);
        biometric.authenticate(request,getMainExecutor(),new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback(){
            @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult result){
                if(prompt!=request||isDestroyed())return;
                prompt=null;
                locked=false;
                success.run();
            }
            @Override public void onAuthenticationError(int code,CharSequence message){
                if(prompt!=request||isDestroyed())return;
                retry.setEnabled(true);
                Toast.makeText(MainActivity.this,message,Toast.LENGTH_LONG).show();
            }
        });
    }

    @Override protected void onStop(){
        super.onStop();
        alerts.stop();
        if(session!=null&&!demo&&(session.accessReady||offline)&&lockEnabled(session.uid)&&!locked){
            locked=true;
            generation++;
            cancelWorkspaceReads();
            for(AlertDialog dialog:new ArrayList<>(dialogs))if(dialog.isShowing())dialog.dismiss();
            getWindow().getDecorView().setVisibility(View.INVISIBLE);
        }
    }

    @Override protected void onStart(){
        super.onStart();
        if(locked&&session!=null&&prompt==null){
            unlock(()->{
                if(offline)offlineScreen();
                else{
                    if(widgetTarget!=null&&allowed(widgetTarget))current=widgetTarget;
                    widgetTarget=null;
                    workspace();
                }
                startAlerts();
                processPhoto();
            });
            getWindow().getDecorView().setVisibility(View.VISIBLE);
        }else startAlerts();
    }

    private void startAlerts(){
        if(!locked&&!demo&&session!=null&&session.accessReady&&Alerts.enabled(this,session.uid))
            alerts.start(this,api,session);
    }

    @Override protected void onDestroy() {
        alerts.stop();
        if(prompt!=null)prompt.cancel();
        generation++;
        worker.shutdownNow();
        workspaceReaders.shutdownNow();
        super.onDestroy();
    }

    @FunctionalInterface interface Task { Runnable run() throws Exception; }

    private void runTask(Task task, java.util.function.Consumer<Exception> failed) {
        int request = generation;
        worker.execute(() -> {
            try {
                Runnable update = task.run();
                runOnUiThread(() -> { if (request == generation && !isDestroyed()) update.run(); });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (request == generation && !isDestroyed()) failed.accept(failure); });
            }
        });
    }
    private int dp(int value) { return Math.round(getResources().getDisplayMetrics().density * value); }
    private LinearLayout vbox() {
        LinearLayout l=new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setLayoutParams(new LinearLayout.LayoutParams(-1,-2));
        return l;
    }
    private GradientDrawable shape(int fill, int stroke) {
        GradientDrawable bg=new GradientDrawable();
        bg.setColor(fill); bg.setCornerRadius(dp(18));
        if (stroke != 0) bg.setStroke(dp(1),stroke);
        return bg;
    }
    private TextView text(String value,int size,int color,boolean bold) {
        TextView t=new TextView(this); t.setText(value); t.setTextSize(size); t.setTextColor(color);
        t.setTypeface(Typeface.create(bold ? (size >= 24 ? "sans-serif" : "sans-serif-medium") : "sans-serif",
                bold && size >= 24 ? Typeface.BOLD : Typeface.NORMAL));
        if (size >= 24) t.setLetterSpacing(-0.025f);
        return t;
    }
    private void add(LinearLayout parent,View view,int margin) {
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2); p.topMargin=dp(margin); parent.addView(view,p);
    }
    private LinearLayout card(int color) {
        LinearLayout panel=vbox(); panel.setPadding(dp(17),dp(16),dp(17),dp(16));
        panel.setBackground(shape(color,color==Color.WHITE ? LINE:0)); return panel;
    }
    private Button button(String label,boolean primary,Runnable tap) {
        Button b=new Button(this); b.setText(label); b.setAllCaps(false);
        b.setLayoutParams(new LinearLayout.LayoutParams(-1,-2));
        b.setTextColor(primary ? Color.WHITE:INK); b.setTextSize(15); b.setMinHeight(dp(48));
        b.setPadding(dp(12),dp(8),dp(12),dp(8)); b.setBackground(touchSurface(primary ? GREEN : Color.WHITE, primary ? 0 : LINE));
        b.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        b.setOnClickListener(v -> tap.run()); return b;
    }
    private EditText field(String hint,int type) {
        EditText e=new EditText(this); e.setSingleLine(true); e.setTextSize(16); e.setInputType(type);
        e.setLayoutParams(new LinearLayout.LayoutParams(-1,-2));
        e.setHint(hint); e.setHintTextColor(MOSS); e.setTextColor(INK); e.setMinHeight(dp(53));
        e.setBackground(shape(Color.WHITE,LINE)); e.setPadding(dp(13),dp(8),dp(13),dp(8));
        e.setId(View.generateViewId()); return e;
    }
    private void labeled(LinearLayout parent,String label,EditText field) {
        TextView t=text(label,14,INK,true); t.setLabelFor(field.getId());
        add(parent,t,12); add(parent,field,4);
    }
    private String value(EditText field) { return field.getText().toString().trim(); }

    private RippleDrawable touchSurface(int fill, int stroke) {
        return new RippleDrawable(ColorStateList.valueOf(0x263c8862), shape(fill, stroke), shape(Color.WHITE, 0));
    }

    private View brandMark() {
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.app_icon);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        logo.setClipToOutline(true);
        logo.setBackground(shape(FOREST, 0));
        logo.setPadding(dp(2), dp(2), dp(2), dp(2));
        logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        return logo;
    }

    private void frame() {
        navigationBar = null;
        FrameLayout window=new FrameLayout(this);
        window.setBackgroundColor(PAPER);
        window.setLayoutParams(new ViewGroup.LayoutParams(-1,-1));
        window.setOnApplyWindowInsetsListener((v,insets)->{
            int left=0, top=0, right=0, bottom=0;
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                var b=insets.getInsets(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                left=b.left; top=b.top; right=b.right;
                bottom=Math.max(b.bottom, insets.getInsets(WindowInsets.Type.ime()).bottom);
            } else {
                left=insets.getSystemWindowInsetLeft(); top=insets.getSystemWindowInsetTop();
                right=insets.getSystemWindowInsetRight(); bottom=insets.getSystemWindowInsetBottom();
            }
            v.setPadding(left, top, right, bottom);
            if (navigationBar != null) navigationBar.setVisibility(android.os.Build.VERSION.SDK_INT >= 30
                    && insets.isVisible(WindowInsets.Type.ime()) ? View.GONE : View.VISIBLE);
            return insets;
        });

        root=new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setLayoutParams(new FrameLayout.LayoutParams(-1,-1));
        window.addView(root);

        setContentView(window, new ViewGroup.LayoutParams(-1,-1));
        if (getWindow() != null) getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        window.requestApplyInsets();

        ScrollView scroll=new ScrollView(this); scroll.setFillViewport(true);
        scroll.setLayoutParams(new LinearLayout.LayoutParams(-1,0,1.0f));

        body=new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setLayoutParams(new FrameLayout.LayoutParams(-1,-2));
        body.setPadding(dp(20),dp(20),dp(20),dp(28));

        scroll.setVerticalScrollBarEnabled(false);
        int available = getResources().getConfiguration().screenWidthDp;
        scroll.addView(body, new FrameLayout.LayoutParams(available > 720 ? dp(680) : -1, -2, Gravity.CENTER_HORIZONTAL));
        root.addView(scroll, new LinearLayout.LayoutParams(-1,0,1.0f));
    }

    private void signIn(String address,String message) {
        offline=false; generation++; demo=false; session=null; cache.clear(); collectionPages.clear(); workspaceQuery=""; inboxFilter=InboxFilter.INBOX; cancelWorkspaceReads(); frame();
        body.setFocusable(true);
        body.setFocusableInTouchMode(true);

        LinearLayout hero=card(FOREST);
        View mark=brandMark();
        mark.setBackground(shape(LIME,0));
        hero.addView(mark,new LinearLayout.LayoutParams(dp(48),dp(48)));
        add(hero,text("BizFlow",36,Color.WHITE,true),20);
        add(hero,text("Your business workspace",15,PALE,false),4);
        add(body,hero,4);

        add(body,text("Sign in",24,INK,true),16);
        EditText email=field("you@example.com",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        email.setText(address); email.setAutofillHints(View.AUTOFILL_HINT_EMAIL_ADDRESS);
        EditText pass=field("Password",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
        pass.setAutofillHints(View.AUTOFILL_HINT_PASSWORD);
        labeled(body,"Email address",email); labeled(body,"Password",pass);

        CheckBox keep=new CheckBox(this); keep.setText("Keep me signed in"); keep.setTextColor(INK);
        keep.setChecked(remember); keep.setOnCheckedChangeListener((v,checked)-> remember=checked);
        add(body,keep,6);

        TextView status=text(message,14,MOSS,false); status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        if (message != null && !message.isEmpty()) add(body,status,6);

        Button login=button("Sign in",true,()->{});
        login.setOnClickListener(v->{
            String mail=value(email), secret=pass.getText().toString();
            if (!Patterns.EMAIL_ADDRESS.matcher(mail).matches() || secret.isEmpty()) {
                status.setText("Enter your email address and password.");
                if (status.getParent() == null) add(body,status,6);
                return;
            }
            login.setEnabled(false); status.setText("Signing in…");
            if (status.getParent() == null) add(body,status,6);
            runTask(()->{
                WorkspaceApi.Session account=api.signIn(mail,secret);
                WorkspaceApi.Challenge access=api.loadAccess(account);
                return ()->open(account,access);
            }, error->{ pass.setText(""); login.setEnabled(true); status.setText(friendly(error)); });
        });
        add(body,login,12);

        LinearLayout options=new LinearLayout(this);
        options.setLayoutParams(new LinearLayout.LayoutParams(-1, -2));
        options.setOrientation(LinearLayout.HORIZONTAL);

        Button reset=button("Reset password",false,()->{});
        reset.setOnClickListener(v->{
            String mail=value(email);
            if (!Patterns.EMAIL_ADDRESS.matcher(mail).matches()) {
                status.setText("Enter your email address first.");
                if (status.getParent() == null) add(body,status,6);
                return;
            }
            status.setText("Requesting a reset…");
            reset.setEnabled(false);
            if (status.getParent() == null) add(body,status,6);
            runTask(()->{
                api.resetPassword(mail);
                return ()->{
                    reset.setEnabled(true);
                    status.setText("If an account exists for that email, you’ll receive a reset link.");
                };
            },error->{
                reset.setEnabled(true);
                status.setText(friendly(error));
            });
        });
        LinearLayout.LayoutParams p1=new LinearLayout.LayoutParams(0,-2,1.0f);
        p1.rightMargin=dp(4);
        options.addView(reset,p1);

        Button explore=button("Explore demo",false,()->{
            generation++; demo=true; current=Tab.HOME; workspace();
        });
        LinearLayout.LayoutParams p2=new LinearLayout.LayoutParams(0,-2,1.0f);
        p2.leftMargin=dp(4);
        options.addView(explore,p2);

        add(body,options,8);
        body.requestFocus();
    }

    private void open(WorkspaceApi.Session account,WorkspaceApi.Challenge access) {
        open(account,access,destination(getIntent()));
    }

    private void open(WorkspaceApi.Session account,WorkspaceApi.Challenge access,Tab destination) {
        session=account;
        offline=false;
        if (!access.ready) { challenge(access.method,destination); return; }
        if (remember) worker.execute(()->{
            try {
                vault.write(account);
                if(!vault.pending(account.uid).isEmpty())OfflineSync.schedule(this,false);
            }catch(Exception ignored){}
        });
        else worker.execute(vault::clear);
        current=allowed(destination)?destination:Tab.HOME;
        workspace();
        if(remember)startAlerts();
        processPhoto();
    }

    private void challenge(String method,Tab destination) {
        frame(); add(body,text("Verify your sign-in",28,INK,true),10);
        add(body,text("app".equals(method) ? "Enter the code from your authenticator app." :
            "Request a code at your account email address.",16,MOSS,false),8);
        EditText code=field("Six-digit code",InputType.TYPE_CLASS_NUMBER);
        code.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(6)});
        labeled(body,"Verification code",code);
        TextView status=text("",14,MOSS,false); add(body,status,8);
        WorkspaceApi.Session account=session;
        Button verify=button("Verify and continue",true,()->{});
        verify.setOnClickListener(v->{
            String entered=value(code);
            if (!entered.matches("[0-9]{6}")) {status.setText("Enter all six digits.");return;}
            verify.setEnabled(false);status.setText("Verifying…");
            runTask(()->{WorkspaceApi.Challenge result=api.verifyCode(account,entered);return ()->open(account,result,destination);},
              error->{verify.setEnabled(true);status.setText(friendly(error));});
        });
        add(body,verify,10);
        if ("email".equals(method)) {
            Button send=button("Send email code",false,()->{});
            send.setOnClickListener(v->{
                send.setEnabled(false);status.setText("Sending…");
                runTask(()->{api.sendCode(account);return ()->{send.setEnabled(true);status.setText("Check your email for the code.");};},
                  error->{send.setEnabled(true);status.setText(friendly(error));});
            });
            add(body,send,8);
        }
        add(body,button("Back to sign in",false,this::signOut),8);
    }

    private void signOut() {
        alerts.stop();
        if(session!=null)setAlerts(false);
        if(prompt!=null)prompt.cancel();
        prompt=null;
        locked=false;
        offline=false;
        discardPhoto();
        worker.execute(vault::clear);
        signIn("", "");
    }
    private static final Set<Tab> PRIMARY = EnumSet.of(Tab.HOME, Tab.INVOICES, Tab.CLIENTS, Tab.STOCK, Tab.MORE);
    private static final Set<Tab> EDITABLE = EnumSet.of(Tab.NOTES, Tab.PROJECTS, Tab.CLIENTS, Tab.CONTACTS, Tab.DEALS, Tab.STOCK, Tab.EXPENSES);
    private static final Set<Tab> ADDABLE = EnumSet.of(Tab.INVOICES, Tab.CLIENTS, Tab.STOCK, Tab.EXPENSES,
        Tab.NOTES, Tab.PROJECTS, Tab.CONTACTS, Tab.DEALS);
    private boolean allowed(Tab tab) {
        if (tab==Tab.REGISTER) return demo || (session!=null && !WorkspaceApi.isStaff(session) && api.canRead(session,"posTransactions"));
        if (tab==Tab.PROFILE) return !demo && session!=null && session.accessReady;
        return tab==Tab.HOME || tab==Tab.MORE || tab==Tab.PROFIT_SPLIT || tab==Tab.SEARCH || demo ||
            session != null && api.canRead(session,tab.collection);
    }
    private boolean canWrite() { return demo || session != null && !WorkspaceApi.isStaff(session); }
    private void select(Tab next) {
        if (current==next || !allowed(next)) return;
        if(current==Tab.SEARCH)workspaceQuery="";
        generation++;current=next;workspace();
    }

    private void cancelWorkspaceReads() {
        for(Future<?> task:workspaceReads)task.cancel(true);
        workspaceReads.clear();
    }
    private void workspace() {
        cancelWorkspaceReads();
        frame();
        LinearLayout header=new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(20),dp(5),dp(20),dp(7));
        header.addView(brandMark(),new LinearLayout.LayoutParams(dp(40),dp(40)));
        TextView brand=text("BizFlow",22,INK,true);
        brand.setPadding(dp(10),0,0,0);
        header.addView(brand,new LinearLayout.LayoutParams(0,-2,1));
        header.addView(iconAction(Tab.SEARCH,"Search workspace",()->select(Tab.SEARCH)));
        if(allowed(Tab.NOTIFICATIONS)) {
            header.addView(iconAction(Tab.NOTIFICATIONS,"Notifications",()->select(Tab.NOTIFICATIONS)));
        }
        header.addView(iconAction(Tab.PROFILE,demo ? "Exit demo" : "Account",()->{
            if(demo) signIn("", "");
            else select(Tab.PROFILE);
        }));
        root.addView(header,0,new LinearLayout.LayoutParams(-1,-2));
        switch(current) {
            case HOME -> home();
            case MORE -> workspaceMenu(false);
            case REPORTS -> reports();
            case REGISTER -> cashRegister();
            case SEARCH -> new SearchPanel();
            case PROFILE -> profileScreen();
            case NOTIFICATIONS -> notificationInbox();
            case PROFIT_SPLIT -> profitSplit();
            default -> collection(current);
        }
        navigationBar=new LinearLayout(this);
        navigationBar.setGravity(Gravity.CENTER);
        navigationBar.setBackgroundColor(Color.WHITE);
        navigationBar.setPadding(dp(4),dp(6),dp(4),dp(8));
        View divider=new View(this);
        divider.setBackgroundColor(LINE);
        root.addView(divider,new LinearLayout.LayoutParams(-1,dp(1)));
        root.addView(navigationBar,new LinearLayout.LayoutParams(-1,-2));
        for (Tab t:Tab.values()) if (PRIMARY.contains(t) && allowed(t)) {
            LinearLayout target=vbox();
            target.setGravity(Gravity.CENTER);
            target.setMinimumHeight(dp(56));
            target.setPadding(dp(2),dp(4),dp(2),dp(4));
            boolean selected=t==current || (t==Tab.MORE && !PRIMARY.contains(current));
            target.setBackground(touchSurface(Color.WHITE,0));

            FrameLayout indicator=new FrameLayout(this);
            indicator.setBackground(shape(selected ? LIME : Color.WHITE,0));
            View iconView=icon(t,selected ? FOREST : MOSS);
            FrameLayout.LayoutParams iconLp=new FrameLayout.LayoutParams(dp(22),dp(22),Gravity.CENTER);
            indicator.addView(iconView,iconLp);

            LinearLayout.LayoutParams indLp=new LinearLayout.LayoutParams(dp(56),dp(30));
            indLp.gravity=Gravity.CENTER_HORIZONTAL;
            target.addView(indicator,indLp);

            TextView label=text(t.label,11,selected ? INK : MOSS,selected);
            label.setGravity(Gravity.CENTER);
            LinearLayout.LayoutParams txtLp=new LinearLayout.LayoutParams(-2,-2);
            txtLp.topMargin=dp(3);
            txtLp.gravity=Gravity.CENTER_HORIZONTAL;
            target.addView(label,txtLp);

            target.setContentDescription(t.label);
            target.setSelected(selected);
            target.setFocusable(true);
            target.setOnClickListener(v->select(t));
            navigationBar.addView(target,new LinearLayout.LayoutParams(0,-2,1.0f));
        }
    }

    private FrameLayout iconAction(Tab tab,String label,Runnable action) {
        FrameLayout target=new FrameLayout(this);
        LinearLayout.LayoutParams layout=new LinearLayout.LayoutParams(dp(48),dp(48));
        layout.leftMargin=dp(4);
        target.setLayoutParams(layout);
        target.setBackground(touchSurface(current==tab ? LIME : Color.WHITE,LINE));
        target.addView(icon(tab,GREEN),new FrameLayout.LayoutParams(dp(22),dp(22),Gravity.CENTER));
        target.setContentDescription(label);
        target.setFocusable(true);
        target.setOnClickListener(v->action.run());
        return target;
    }

    private void home() {
        add(body,text("Dashboard",34,INK,true),0);
        add(body,text(demo ? "Demo workspace" : WorkspaceApi.displayName(session),15,MOSS,false),3);
        new DashboardPanel();
        add(body,text("Workspace",23,INK,true),24);
        workspaceMenu(true);
    }

    private final class DashboardPanel {
        private final LinearLayout window=root;
        private final LinearLayout summary=vbox();
        private final WorkspaceApi.Session account=session;
        private final int screen=generation;
        private final Set<Tab> pending=EnumSet.noneOf(Tab.class), failed=EnumSet.noneOf(Tab.class);
        private final Map<Tab,List<WorkspaceApi.Record>> records=new EnumMap<>(Tab.class);

        DashboardPanel() {
            add(body,summary,16);
            if(!demo) {
                add(body,text("Based on up to 50 recent invoices and 50 recent clients.",13,MOSS,false),12);
                add(body,button("Refresh dashboard",false,()->load(true)),8);
            }
            for(Tab section:Arrays.asList(Tab.INVOICES,Tab.CLIENTS)){
                if(!allowed(section))continue;
                List<WorkspaceApi.Record> cached=(demo?samples:cache).get(section);
                if(cached!=null)records.put(section,cached);
            }
            load(false);
        }

        private boolean active(){return current==Tab.HOME&&screen==generation&&window==root&&!isDestroyed();}

        private void load(boolean force) {
            if(!demo&&account!=null&&pending.isEmpty()){
                failed.clear();
                for(Tab tab:Arrays.asList(Tab.INVOICES,Tab.CLIENTS)){
                    if(!allowed(tab)||(!force&&records.containsKey(tab)))continue;
                    pending.add(tab);
                    workspaceReads.add(workspaceReaders.submit(()->{
                        try {
                            var result=api.list(account,tab.collection);
                            runOnUiThread(()->loaded(tab,result));
                        } catch(Exception failure) {
                            runOnUiThread(()->loaded(tab,null));
                        }
                    }));
                }
            }
            draw();
        }

        private void loaded(Tab tab,List<WorkspaceApi.Record> result) {
            if(!active())return;
            pending.remove(tab);
            if(result==null)failed.add(tab);
            else{records.put(tab,result);cache.put(tab,result);}
            draw();
        }

        private void draw() {
            summary.removeAllViews();
            if(!pending.isEmpty()) add(summary,text("Loading dashboard data...",13,MOSS,false),4);
            if(!failed.isEmpty()) add(summary,text("Some dashboard data could not refresh.",13,MOSS,false),4);
            List<WorkspaceApi.Record> invoices=records.get(Tab.INVOICES);
            List<WorkspaceApi.Record> clients=records.get(Tab.CLIENTS);
            DashboardSummary.Result stats=null;
            if(invoices!=null){
                List<DashboardSummary.Invoice> inputs=new ArrayList<>();
                for(var invoice:invoices){
                    BigDecimal amount;
                    try{amount=new BigDecimal(invoice.value("total"));}catch(NumberFormatException invalid){continue;}
                    String date=InvoiceDetails.first(invoice,"issueDate","issue_date","createdAt");
                    inputs.add(new DashboardSummary.Invoice(invoice.value("status"),invoice.value("currency"),
                            amount,DashboardSummary.readMonth(date)));
                }
                stats=DashboardSummary.summarize(inputs,java.time.YearMonth.now());
                LinearLayout paid=card(FOREST);
                add(paid,text("Paid invoices",15,PALE,true),0);
                add(paid,text(dashboardAmounts(stats.paid()),30,LIME,true),6);
                add(summary,paid,0);
                reportCard(summary,"Outstanding invoices",dashboardAmounts(stats.outstanding()),"Invoices marked as sent");
            }
            LinearLayout counts=new LinearLayout(MainActivity.this);
            if(clients!=null)drawCount(counts,"Recent clients",clients.size(),Tab.CLIENTS);
            if(stats!=null)drawCount(counts,"Overdue invoices",stats.overdueCount(),Tab.INVOICES);
            if(counts.getChildCount()>0)add(summary,counts,7);
            if(stats!=null&&!stats.trends().isEmpty()){
                Map<String,List<DashboardSummary.Month>> trends=stats.trends();
                revenueCard(summary,trends);
            }
            if(invoices!=null&&!invoices.isEmpty()){
                add(summary,text("Recent invoices",17,INK,true),16);
                for(var invoice:invoices.subList(0,Math.min(3,invoices.size())))
                    add(summary,recordTile(Tab.INVOICES,invoice,recordTitle(Tab.INVOICES,invoice),
                            recordSubtitle(Tab.INVOICES,invoice)),7);
            }
            if(!allowed(Tab.CLIENTS)&&!allowed(Tab.INVOICES))
                add(summary,text("This role has no access to invoice or client totals.",14,MOSS,false),5);
        }

        private void drawCount(LinearLayout group,String title,int amount,Tab tab){
            LinearLayout block=card(Color.WHITE);
            add(block,text(title,13,MOSS,true),0);add(block,text(Integer.toString(amount),22,INK,true),4);
            block.setOnClickListener(v->select(tab));block.setFocusable(true);
            LinearLayout.LayoutParams layout=new LinearLayout.LayoutParams(0,-2,1);
            if(group.getChildCount()>0)layout.leftMargin=dp(8);
            group.addView(block,layout);
        }
    }

    private String decimalCurrency(BigDecimal amount){
        var formatter=java.text.NumberFormat.getNumberInstance();
        formatter.setMinimumFractionDigits(2);formatter.setMaximumFractionDigits(2);
        return formatter.format(amount);
    }

    private String dashboardAmounts(Map<String,BigDecimal> totals){
        if(totals.isEmpty())return "None in this window";
        List<String> labels=new ArrayList<>();
        totals.forEach((currency,amount)->labels.add(currency+" "+decimalCurrency(amount)));
        return String.join("\n",labels);
    }

    private void revenueCard(LinearLayout target,Map<String,List<DashboardSummary.Month>> trends) {
        LinearLayout panel=card(Color.WHITE);
        add(panel,text("Paid invoices by issue month",17,INK,true),0);
        List<String> currencies=new ArrayList<>(trends.keySet());
        Spinner units=new Spinner(this);
        units.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,currencies));
        units.setContentDescription("Revenue currency");
        if(currencies.size()>1)add(panel,units,5);
        TextView value=text("",22,GREEN,true);
        value.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(panel,value,9);
        LinearLayout columns=new LinearLayout(this);
        columns.setBaselineAligned(false);
        add(panel,columns,10);
        java.util.function.Consumer<String> draw=currency->{
            columns.removeAllViews();
            var points=trends.get(currency);
            BigDecimal high=BigDecimal.ZERO,low=BigDecimal.ZERO;
            for(var point:points){
                high=high.max(point.paid());
                low=low.min(point.paid());
            }
            BigDecimal range=high.subtract(low);
            if(range.signum()==0)range=BigDecimal.ONE;
            float baseline=ratio(high,range);
            for(var point:points){
                String full=point.month().format(java.time.format.DateTimeFormatter.ofPattern("MMM yyyy",Locale.getDefault()));
                String shortName=point.month().format(java.time.format.DateTimeFormatter.ofPattern("MMM",Locale.getDefault()));
                String amount=full+"  "+currency+" "+decimalCurrency(point.paid());
                LinearLayout column=vbox();
                column.setContentDescription(amount);
                column.setFocusable(true);
                float level=ratio(high.subtract(point.paid()),range);
                View bar=new View(this){
                    final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
                    @Override protected void onDraw(Canvas canvas){
                        float width=getWidth(),height=getHeight()-dp(2);
                        float base=baseline*height+dp(1),tip=level*height+dp(1);
                        paint.setColor(LINE);
                        canvas.drawRect(0,base-dp(1),width,base+dp(1),paint);
                        paint.setColor(point.paid().signum()<0?0xffb65140:column.isSelected()?GREEN:0xff83b8a0);
                        canvas.drawRoundRect(width*.21f,Math.min(base,tip),width*.79f,Math.max(base,tip),dp(4),dp(4),paint);
                    }
                };
                column.addView(bar,new LinearLayout.LayoutParams(-1,dp(116)));
                TextView label=text(shortName,12,INK,true);
                label.setGravity(Gravity.CENTER);
                add(column,label,6);
                columns.addView(column,new LinearLayout.LayoutParams(0,-2,1));
                column.setOnClickListener(v->{
                    value.setText(amount);
                    for(int i=0;i<columns.getChildCount();i++){
                        LinearLayout child=(LinearLayout)columns.getChildAt(i);
                        child.setSelected(child==column);
                        child.setBackgroundColor(child==column?PALE:Color.TRANSPARENT);
                        child.getChildAt(0).invalidate();
                    }
                });
            }
            columns.getChildAt(columns.getChildCount()-1).performClick();
        };
        draw.accept(currencies.get(0));
        units.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            @Override public void onItemSelected(AdapterView<?> parent,View view,int position,long id){
                draw.accept(currencies.get(position));
            }
            @Override public void onNothingSelected(AdapterView<?> parent){}
        });
        add(target,panel,10);
    }

    private static float ratio(BigDecimal amount,BigDecimal range){
        return amount.divide(range,6,java.math.RoundingMode.HALF_UP).floatValue();
    }

    private void notificationInbox() {
        add(body,text("Notifications",29,INK,true),0);
        add(body,text("Read and organize recent updates from your workspace.",14,MOSS,false),4);
        EditText search=field("Search notifications",InputType.TYPE_CLASS_TEXT);add(body,search,10);
        Spinner filter=new Spinner(this);
        List<String> choices=new ArrayList<>();
        for(InboxFilter choice:InboxFilter.values())choices.add(choice.label);
        filter.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,choices));
        filter.setContentDescription("Notification filter");filter.setSelection(inboxFilter.ordinal());
        add(body,filter,7);
        TextView status=text("",14,MOSS,false);add(body,status,9);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        LinearLayout messages=vbox();add(body,messages,3);
        Runnable draw=()->renderNotifications(messages,status,value(search));
        filter.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            @Override public void onItemSelected(AdapterView<?> parent,View view,int position,long id){
                inboxFilter=InboxFilter.values()[position];draw.run();
            }
            @Override public void onNothingSelected(AdapterView<?> parent){}
        });
        search.addTextChangedListener(new TextWatcher(){
            @Override public void beforeTextChanged(CharSequence s,int start,int count,int after){}
            @Override public void onTextChanged(CharSequence s,int start,int before,int count){draw.run();}
            @Override public void afterTextChanged(Editable s){}
        });
        if(!demo){
            WorkspaceApi.Session account=session;
            Button refresh=button("Refresh notifications",false,()->{});
            Runnable load=()->{
                refresh.setEnabled(false);status.setText("Loading notifications...");
                runTask(()->{
                    List<WorkspaceApi.Record> records=api.list(account,"pushNotifications");
                    return ()->{cache.put(Tab.NOTIFICATIONS,records);refresh.setEnabled(true);draw.run();};
                },failure->{status.setText(friendly(failure));refresh.setEnabled(true);});
            };
            refresh.setOnClickListener(v->load.run());
            add(body,refresh,9);
            if(!cache.containsKey(Tab.NOTIFICATIONS))load.run();else draw.run();
        }else draw.run();
    }

    private void renderNotifications(LinearLayout holder,TextView status,String query){
        List<WorkspaceApi.Record> records=(demo?samples:cache).get(Tab.NOTIFICATIONS);
        holder.removeAllViews();
        if(records==null)return;
        int matches=0, unread=0;
        boolean hasQuery=!query.trim().isEmpty();
        WorkspaceSearch matcher=new WorkspaceSearch(query);
        for (WorkspaceApi.Record record:records){
            boolean read=record.flag("read"), archived=record.flag("archived");
            if(InboxFilter.UNREAD.matches(read,archived))unread++;
            if(!inboxFilter.matches(read,archived))continue;
            String title=recordTitle(Tab.NOTIFICATIONS,record);
            String message=InvoiceDetails.first(record,"body","message");
            if(hasQuery&&(matcher.ready()?matcher.score(title,message)<0:
                    !(title+" "+message).toLowerCase(Locale.ROOT).contains(query.trim().toLowerCase(Locale.ROOT))))continue;
            matches++;
            LinearLayout notification=recordTile(Tab.NOTIFICATIONS,record,title,join(
                    archived?"Archived":read?"Read":"Unread",preview(message)));
            if(InboxFilter.UNREAD.matches(read,archived))notification.setBackground(shape(PALE,LINE));
            add(holder,notification,7);
        }
        status.setText(matches==0?"No matching notifications.":matches+(matches==1?" notification":" notifications")+" · "+unread+" unread in inbox");
    }

    private void showNotification(WorkspaceApi.Record record){
        String title=recordTitle(Tab.NOTIFICATIONS,record);
        String date=record.value("createdAt");
        if(date.length()>10)date=date.substring(0,10);
        String message=InvoiceDetails.first(record,"body","message");
        if(!date.isEmpty())message=date+"\n\n"+message;
        new WorkspaceDialog(this).setTitle(title).setMessage(message)
            .setPositiveButton("Done",null)
            .setNeutralButton(record.flag("read")?"Mark unread":"Mark read",(d,w)->changeNotification(record,"read",!record.flag("read")))
            .setNegativeButton(record.flag("archived")?"Restore":"Archive",(d,w)->changeNotification(record,"archived",!record.flag("archived"))).show();
    }

    private void changeNotification(WorkspaceApi.Record record,String field,boolean value){
        if(demo){
            try{record.fields.put(field,new JSONObject().put("booleanValue",value));workspace();}
            catch(org.json.JSONException invalid){throw new IllegalStateException(invalid);}
            return;
        }
        WorkspaceApi.Session account=session;
        runTask(()->{
            WorkspaceApi.Record saved=api.setNotificationFlag(account,record,field,value);
            return ()->{
                List<WorkspaceApi.Record> cached=cache.get(Tab.NOTIFICATIONS);
                if(cached!=null){
                    List<WorkspaceApi.Record> updated=new ArrayList<>();
                    for(var item:cached)updated.add(item.id.equals(saved.id)?saved:item);
                    cache.put(Tab.NOTIFICATIONS,updated);
                }
                workspace();
                Toast.makeText(this,"Notification updated.",Toast.LENGTH_SHORT).show();
            };
        },failure->Toast.makeText(this,friendly(failure),Toast.LENGTH_LONG).show());
    }

    private void workspaceMenu(boolean highlightsOnly) {
        if (!highlightsOnly) add(body,text("More tools",27,INK,true),0);
        for (Tab tab:Tab.values()) {
            if (tab==Tab.HOME || tab==Tab.MORE || tab==Tab.SEARCH || !allowed(tab)) continue;
            if (highlightsOnly && !PRIMARY.contains(tab) && tab!=Tab.EXPENSES) continue;
            LinearLayout tile=card(Color.WHITE);

            String hint=switch(tab) {
                case INVOICES -> "View invoices and create drafts";
                case CLIENTS -> "View and add clients";
                case STOCK -> "Check quantities and add stock";
                case EXPENSES -> "Review and log expenses";
                case ORDERS -> "Track storefront orders and update their status";
                case POS -> "View completed and refunded sales";
                case REGISTER -> "Record cash sales and sync stock";
                case NOTES -> "Write and organize notes";
                case PROJECTS -> "Manage projects, budgets, and status";
                case CONTACTS -> "Manage CRM contacts";
                case DEALS -> "Track your sales pipeline";
                case NOTIFICATIONS -> "Read workspace updates";
                case REPORTS -> "Review recent invoices and expenses";
                case PROFIT_SPLIT -> "Calculate partner payouts";
                case PROFILE -> "Update your workspace contact details";
                default -> "";
            };
            tile.addView(tileContent(tab,tab==Tab.STOCK ? "Inventory" : tab.label,hint));
            tile.setBackground(touchSurface(Color.WHITE,LINE));
            tile.setOnClickListener(v->select(tab)); tile.setFocusable(true); add(body,tile,9);
        }
    }

    private static final Set<Tab> SEARCH_SECTIONS=EnumSet.of(Tab.INVOICES,Tab.CLIENTS,Tab.STOCK,Tab.EXPENSES,
            Tab.ORDERS,Tab.POS,Tab.NOTES,Tab.PROJECTS,Tab.CONTACTS,Tab.DEALS,Tab.NOTIFICATIONS);

    private record SearchResult(Tab section,WorkspaceApi.Record record,String title,String subtitle,int score){}

    private final class SearchPanel {
        private final LinearLayout container=root;
        private final int screen=generation;
        private final WorkspaceApi.Session account=session;
        private final Map<Tab,List<WorkspaceApi.Record>> sources=new EnumMap<>(Tab.class);
        private final Set<Tab> loading=EnumSet.noneOf(Tab.class), failed=EnumSet.noneOf(Tab.class);
        private final EditText input=field("Search names, invoice numbers, SKUs...",InputType.TYPE_CLASS_TEXT);
        private final TextView status=text("",14,MOSS,false);
        private final LinearLayout matches=vbox();
        private final Button refresh=button("Refresh recent records",false,()->fetch(true));
        private boolean requested;

        SearchPanel() {
            if(demo)sources.putAll(samples);
            else for(Tab tab:SEARCH_SECTIONS)if(allowed(tab)&&cache.containsKey(tab))sources.put(tab,cache.get(tab));
            add(body,text("Workspace search",28,INK,true),0);
            add(body,text(demo?"Search your demo records.":"Search up to 50 recent records in each section you can open.",14,MOSS,false),5);
            labeled(body,"Search workspace",input); input.setText(workspaceQuery);
            input.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH);
            input.setOnEditorActionListener((field,action,event)->{
                if(action!=android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH)return false;
                getSystemService(android.view.inputmethod.InputMethodManager.class).hideSoftInputFromWindow(field.getWindowToken(),0);
                return true;
            });
            status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
            add(body,status,10);
            if(!demo)add(body,refresh,6);
            add(body,matches,2);
            input.addTextChangedListener(new TextWatcher(){
                @Override public void beforeTextChanged(CharSequence s,int start,int count,int after){}
                @Override public void onTextChanged(CharSequence s,int start,int before,int count){
                    workspaceQuery=s.toString();refreshResults();
                }
                @Override public void afterTextChanged(Editable e){}
            });
            refreshResults();
        }

        private boolean active(){return screen==generation&&container==root&&current==Tab.SEARCH&&!isDestroyed();}

        private void refreshResults() {
            WorkspaceSearch query=new WorkspaceSearch(workspaceQuery);
            if(query.ready()&&!demo&&!requested){fetch(false);return;}
            matches.removeAllViews();
            refresh.setEnabled(query.ready()&&loading.isEmpty());
            if(!query.ready()){
                status.setText("Enter at least two letters or numbers.");
                return;
            }
            for(Tab tab:Tab.values()){
                if(tab==Tab.HOME||tab==Tab.MORE||tab==Tab.SEARCH||!allowed(tab))continue;
                if(query.score(tab.label,tab.collection)<0)continue;
                add(matches,button("Open "+tab.label,false,()->select(tab)),7);
            }
            List<SearchResult> results=new ArrayList<>();
            for(Tab tab:SEARCH_SECTIONS){
                List<WorkspaceApi.Record> records=sources.get(tab);
                if(records==null||!allowed(tab))continue;
                for(WorkspaceApi.Record record:records){
                    String title=recordTitle(tab,record), sub=recordSubtitle(tab,record);
                    String extra=switch(tab){
                        case CLIENTS,CONTACTS -> join(record.value("phone"),record.value("address"));
                        case INVOICES,ORDERS,POS -> join(record.value("customerEmail"),record.value("clientEmail"));
                        case STOCK -> join(record.value("barcode"),record.value("category"),record.value("description"));
                        case NOTES -> record.value("content");
                        default -> "";
                    };
                    int score=query.score(title,join(sub,extra));
                    if(score>=0)results.add(new SearchResult(tab,record,title,sub,score));
                }
            }
            results.sort(Comparator.comparingInt(SearchResult::score).reversed().thenComparing(SearchResult::title,String.CASE_INSENSITIVE_ORDER));
            int shown=Math.min(30,results.size());
            for(int index=0;index<shown;index++){
                SearchResult item=results.get(index);
                add(matches,recordTile(item.section(),item.record(),item.title(),join(item.section().label,item.subtitle())),7);
            }
            String label=results.isEmpty()?"No matching records.":shown==1?"1 matching record":shown+" matching records";
            if(results.size()>shown)label="Showing "+shown+" of "+results.size()+" matches";
            if(!loading.isEmpty())label=results.isEmpty()?"Searching recent records...":label+" · Searching more sections";
            if(!failed.isEmpty()&&loading.isEmpty())label+=" Some sections could not load.";
            status.setText(label);
        }

        private void fetch(boolean force) {
            if(demo||account==null||!loading.isEmpty())return;
            requested=true;
            failed.clear();
            if(force)sources.clear();
            for(Tab tab:SEARCH_SECTIONS)if(allowed(tab)&&!sources.containsKey(tab)){
                loading.add(tab);
                workspaceReads.add(workspaceReaders.submit(()->{
                    try{
                        List<WorkspaceApi.Record> records=api.list(account,tab.collection);
                        runOnUiThread(()->complete(tab,records));
                    }catch(Exception failure){
                        runOnUiThread(()->complete(tab,null));
                    }
                }));
            }
            refreshResults();
        }

        private void complete(Tab tab,List<WorkspaceApi.Record> records) {
            if(!active())return;
            loading.remove(tab);
            if(records==null)failed.add(tab);
            else{sources.put(tab,records);cache.put(tab,records);}
            refreshResults();
        }
    }

    private void profileScreen() {
        add(body,text("Profile",28,INK,true),0);
        if(demo||session==null){
            add(body,text("Sign in to view your workspace profile.",14,MOSS,false),8);
            return;
        }
        WorkspaceApi.Session account=session;
        LinearLayout panel=card(Color.WHITE);add(body,panel,13);
        add(panel,text("Sign-in email",13,MOSS,true),0);
        add(panel,text(account.email,17,INK,true),5);
        if(android.os.Build.VERSION.SDK_INT>=28){
            CheckBox lock=new CheckBox(this);
            lock.setText("Fingerprint or face unlock");
            lock.setChecked(lockEnabled(account.uid));
            lock.setOnClickListener(v->{
                boolean enable=lock.isChecked();
                if(enable&&android.os.Build.VERSION.SDK_INT>=29&&
                        getSystemService(android.hardware.biometrics.BiometricManager.class).canAuthenticate()!=0){
                    lock.setChecked(false);
                    Toast.makeText(this,"Set up a supported fingerprint or face in Android settings first.",Toast.LENGTH_LONG).show();
                    return;
                }
                unlock(()->{
                    getPreferences(0).edit().putBoolean("lock:"+account.uid,enable).apply();
                    workspace();
                });
            });
            add(panel,lock,10);
        }
        if(remember){
            CheckBox notify=new CheckBox(this);
            notify.setText("Payment and order alerts");
            notify.setChecked(Alerts.enabled(this,account.uid));
            notify.setOnClickListener(v->{
                if(notify.isChecked()&&android.os.Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0){
                    notify.setChecked(false);
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},83);
                }else setAlerts(notify.isChecked());
            });
            add(panel,notify,5);
            int count=vault.pending(account.uid).size();
            add(panel,text(count+" waiting to sync",14,MOSS,false),8);
            if(count>0)add(panel,button("Retry sync",false,()->OfflineSync.schedule(this,false)),6);
        }
        TextView feedback=text("Loading profile...",14,MOSS,false);
        feedback.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(body,feedback,12);
        LinearLayout form=vbox();add(body,form,2);
        LinearLayout security=card(Color.WHITE);
        add(body,security,12);
        add(body,button("Sign out",false,()->new WorkspaceDialog(this).setTitle("Sign out of BizFlow?")
                .setNegativeButton("Cancel",null).setPositiveButton("Sign out",(dialog,which)->signOut()).show()),12);
        runTask(()->{
            WorkspaceApi.Record record=api.loadProfile(account);
            return ()->showProfileForm(form,feedback,account,record);
        },error->{
            feedback.setText(friendly(error));
            add(form,button("Retry profile",false,()->{generation++;workspace();}),5);
        });
        loadProfileSecurity(security,account);
    }

    private void loadProfileSecurity(LinearLayout panel, WorkspaceApi.Session account) {
        panel.removeAllViews();
        add(panel,text("Two-factor authentication",16,INK,true),0);
        TextView status=text("Checking…",14,MOSS,false);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(panel,status,5);
        runTask(()->{
            WorkspaceApi.TwoFactorStatus result=api.twoFactorStatus(account);
            return ()->{
                if (!result.enabled()) {
                    status.setText("Off. You can set up 2FA under Settings → Security on the website.");
                    return;
                }
                status.setText(switch(result.method()) {
                    case "email" -> "On · Email codes";
                    case "app" -> "On · Authenticator app";
                    default -> "On";
                });
                if (result.verified()) {
                    Button disable=button("Turn off 2FA",false,()->{});
                    disable.setOnClickListener(view->new WorkspaceDialog(this)
                            .setTitle("Turn off two-factor authentication?")
                            .setMessage("BizFlow will stop asking for a verification code when you sign in.")
                            .setNegativeButton("Cancel",null)
                            .setPositiveButton("Turn off",(dialog,which)->disableProfileTwoFactor(panel,account,status,disable))
                            .show());
                    add(panel,disable,10);
                } else if ("email".equals(result.method()) || "app".equals(result.method())) {
                    add(panel,button("Verify sign-in",false,()->{
                        generation++;
                        cancelWorkspaceReads();
                        challenge(result.method(),Tab.PROFILE);
                    }),10);
                }
            };
        },error->{
            status.setText(friendly(error));
            add(panel,button("Retry",false,()->loadProfileSecurity(panel,account)),10);
        });
    }

    private void disableProfileTwoFactor(LinearLayout panel, WorkspaceApi.Session account, TextView status, Button disable) {
        disable.setEnabled(false);
        status.setText("Turning off 2FA…");
        boolean saveSession=remember;
        runTask(()->{
            api.disableTwoFactor(account);
            if (saveSession) try { vault.write(account); } catch (Exception ignored) {}
            return ()->loadProfileSecurity(panel,account);
        },error->{
            status.setText(friendly(error));
            if (error instanceof WorkspaceApi.Failure failure && failure.code==403) {
                panel.removeView(disable);
                add(panel,button("Check verification status",false,()->loadProfileSecurity(panel,account)),10);
            } else {
                disable.setEnabled(true);
            }
        });
    }

    private void showProfileForm(LinearLayout form,TextView feedback,WorkspaceApi.Session account,WorkspaceApi.Record record) {
        form.removeAllViews();
        String role=record.value("role");
        feedback.setText(role.isEmpty()?"Workspace contact details":role.replace('_',' ')+" · Workspace contact details");
        EditText name=profileField(form,"Name",record.value("name"),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_WORDS,false);
        EditText phone=profileField(form,"Phone",record.value("phone"),InputType.TYPE_CLASS_PHONE,false);
        EditText company=profileField(form,"Company",record.value("company"),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_WORDS,false);
        EditText address=profileField(form,"Address",record.value("address"),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE,true);
        EditText bio=profileField(form,"Bio",record.value("bio"),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE,true);
        WorkspaceApi.Record[] currentProfile={record};
        Button save=button("Save profile",true,()->{});
        save.setOnClickListener(v->{
            WorkspaceApi.ProfileUpdate updated=new WorkspaceApi.ProfileUpdate(value(name),value(phone),value(company),value(address),value(bio));
            try{updated.validate();}
            catch(IllegalArgumentException error){feedback.setText(error.getMessage());return;}
            save.setEnabled(false);
            feedback.setText("Saving profile...");
            WorkspaceApi.Record original=currentProfile[0];
            runTask(()->{
                WorkspaceApi.Record result=api.saveProfile(account,original,updated);
                return ()->{
                    currentProfile[0]=result;
                    feedback.setText("Profile saved.");
                    save.setEnabled(true);
                };
            },failure->{feedback.setText(friendly(failure));save.setEnabled(true);});
        });
        add(form,save,14);
    }

    private EditText profileField(LinearLayout form,String label,String initial,int inputType,boolean multiline){
        EditText value=field(label,inputType);
        value.setText(initial);
        if(multiline){value.setSingleLine(false);value.setMinLines(2);value.setGravity(Gravity.TOP|Gravity.START);}
        labeled(form,label,value);
        return value;
    }

    private void collection(Tab tab) {
        add(body,text(tab==Tab.STOCK ? "Inventory" : tab.label,29,INK,true),0);
        boolean paged=!demo&&!WorkspaceApi.usesWorkspaceQuery(tab.collection);
        add(body,text(demo?"Sample records":paged?"Newest records first":"Recent records",14,MOSS,false),4);
        Button older=button("Load older records",false,()->{});
        older.setVisibility(View.GONE);
        EditText query=field("Search this list",InputType.TYPE_CLASS_TEXT);
        add(body,query,12);
        older.setOnClickListener(v->load(tab,query,older,true));
        LinearLayout actions=new LinearLayout(this);
        if (tab==Tab.POS && allowed(Tab.REGISTER))
            actions.addView(button("Open cash register",true,()->select(Tab.REGISTER)),new LinearLayout.LayoutParams(0,-2,1));
        if (canWrite() && ADDABLE.contains(tab))
            actions.addView(button("Add "+singular(tab),true,()->editor(tab, null)),new LinearLayout.LayoutParams(0,-2,1));
        if (!demo) {
            LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,-2,1);p.leftMargin=dp(8);
            actions.addView(button("Refresh",false,()->load(tab,query,older,false)),p);
        }
        add(body,actions,10);
        if(tab==Tab.STOCK)add(body,button("Scan barcode",false,()->capture(80)),8);
        if(tab==Tab.EXPENSES&&canWrite())add(body,button("Scan receipt",false,()->capture(81)),8);
        notice=text("",14,MOSS,false); notice.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(body,notice,9);
        rows=vbox();add(body,rows,1);
        if(paged)add(body,older,8);
        query.addTextChangedListener(new TextWatcher(){
            @Override public void beforeTextChanged(CharSequence s,int a,int c,int f){}
            @Override public void afterTextChanged(Editable e){}
            @Override public void onTextChanged(CharSequence s,int a,int b,int c){
                var records=displayedRecords(tab);
                if(records!=null)render(tab,records,s.toString());
            }
        });
        var data=displayedRecords(tab);
        var page=collectionPages.get(tab);
        if(data!=null)render(tab,data,"");
        if(paged&&page!=null)older.setVisibility(page.nextToken().isEmpty()?View.GONE:View.VISIBLE);
        else if(data==null||paged)load(tab,query,older,false);
    }

    private List<WorkspaceApi.Record> displayedRecords(Tab tab) {
        if(demo)return samples.get(tab);
        WorkspaceApi.RecordPage page=collectionPages.get(tab);
        return page==null?cache.get(tab):page.records();
    }

    private void load(Tab tab,EditText query,Button older,boolean append) {
        WorkspaceApi.RecordPage previous=collectionPages.get(tab);
        if(append&&(previous==null||previous.nextToken().isEmpty()))return;
        WorkspaceApi.Session account=session;
        generation++;
        older.setEnabled(false);
        notice.setText("Loading "+tab.label.toLowerCase(Locale.ROOT)+".");
        runTask(()->{
            if(WorkspaceApi.usesWorkspaceQuery(tab.collection)){
                var data=api.list(account,tab.collection);
                return ()->{cache.put(tab,data);render(tab,data,value(query));};
            }
            var page=api.listPage(account,tab.collection,append?previous.nextToken():"");
            List<WorkspaceApi.Record> data=page.records();
            if(append){
                Map<String,WorkspaceApi.Record> unique=new LinkedHashMap<>();
                previous.records().forEach(record->unique.put(record.id,record));
                page.records().forEach(record->unique.put(record.id,record));
                data=new ArrayList<>(unique.values());
            }
            WorkspaceApi.RecordPage loaded=new WorkspaceApi.RecordPage(data,page.nextToken());
            return ()->{
                if(!append)cache.put(tab,loaded.records());
                collectionPages.put(tab,loaded);
                render(tab,loaded.records(),value(query));
                older.setVisibility(loaded.nextToken().isEmpty()?View.GONE:View.VISIBLE);
                older.setEnabled(true);
            };
        },error->{notice.setText(friendly(error));older.setEnabled(true);});
    }

    private void render(Tab tab,List<WorkspaceApi.Record> data,String search) {
        rows.removeAllViews(); int count=0; WorkspaceSearch query=new WorkspaceSearch(search);
        for (WorkspaceApi.Record record:data) {
            String title=recordTitle(tab,record), subtitle=recordSubtitle(tab,record);
            if(!search.trim().isEmpty() && (query.ready() ? query.score(title,subtitle)<0 :
                    !(title+" "+subtitle).toLowerCase(Locale.ROOT).contains(search.trim().toLowerCase(Locale.ROOT)))) continue;
            count++;
            add(rows,recordTile(tab,record,title,subtitle),8);
        }
        notice.setText(count==0 ? (search.trim().isEmpty()?"No records here yet.":"No matching records.") :
            count+(count==1?" record":" records"));
    }

    private String recordTitle(Tab tab,WorkspaceApi.Record record) {
        String title=switch(tab) {
            case INVOICES -> InvoiceDetails.first(record,"invoiceNumber","invoice_number");
            case ORDERS -> InvoiceDetails.first(record,"orderNumber","order_number");
            case POS -> record.value("transactionNumber");
            case EXPENSES -> record.value("description");
            case NOTES,NOTIFICATIONS -> record.value("title");
            default -> record.value("name");
        };
        return title.trim().isEmpty()?"Untitled "+singular(tab):title;
    }

    private String recordSubtitle(Tab tab,WorkspaceApi.Record record) {
        return switch(tab) {
            case INVOICES -> join(InvoiceDetails.first(record,"customerName","customer_name","clientName","client_name"),
                record.value("currency")+" "+format(record.number("total")),record.value("status"));
            case CLIENTS,CONTACTS -> join(record.value("company"),record.value("email"));
            case NOTES -> preview(record.value("content"));
            case NOTIFICATIONS -> preview(InvoiceDetails.first(record,"body","message"));
            case PROJECTS -> join(record.value("status"),record.value("clientName"),preview(record.value("description")));
            case DEALS -> join(record.value("stage"),format(record.number("value")),record.value("contactName"));
            case ORDERS -> join(record.value("customerName"),record.value("status"),format(record.number("total")));
            case POS -> join(record.value("paymentMethod"),record.value("status"),format(record.number("total")));
            case EXPENSES -> join(record.value("category"),format(record.number("amount")),record.value("status"));
            case STOCK -> join((long)record.number("quantity")+" in stock",record.value("sku"),format(record.number("price")));
            default -> "";
        };
    }

    private LinearLayout recordTile(Tab tab,WorkspaceApi.Record record,String title,String subtitle) {
        LinearLayout tile=card(Color.WHITE);
        tile.addView(tileContent(tab,title,subtitle));
        tile.setBackground(touchSurface(Color.WHITE,LINE));
        tile.setOnClickListener(v->openRecord(tab,record));tile.setFocusable(true);
        return tile;
    }

    private LinearLayout tileContent(Tab tab,String title,String subtitle) {
        LinearLayout row=new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        FrameLayout badge=new FrameLayout(this);
        badge.setBackground(shape(PALE,0));
        badge.addView(icon(tab,GREEN),new FrameLayout.LayoutParams(dp(20),dp(20),Gravity.CENTER));
        row.addView(badge,new LinearLayout.LayoutParams(dp(40),dp(40)));
        LinearLayout labels=vbox();
        labels.setPadding(dp(12),0,dp(8),0);
        add(labels,text(title,16,INK,true),0);
        if(!subtitle.isBlank())add(labels,text(subtitle,14,MOSS,false),3);
        row.addView(labels,new LinearLayout.LayoutParams(0,-2,1));
        TextView chevron=text("\u203a",23,MOSS,false);
        chevron.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        row.addView(chevron);
        return row;
    }

    private View icon(Tab tab,int color) {
        View glyph=new View(this) {
            private final Paint stroke=new Paint(Paint.ANTI_ALIAS_FLAG);
            private final Path path=new Path();
            @Override protected void onDraw(Canvas canvas) {
                canvas.save();
                canvas.scale(getWidth()/24f,getHeight()/24f);
                stroke.setColor(color);
                stroke.setStyle(Paint.Style.STROKE);
                stroke.setStrokeWidth(1.7f);
                stroke.setStrokeCap(Paint.Cap.ROUND);
                stroke.setStrokeJoin(Paint.Join.ROUND);
                switch(tab) {
                    case HOME -> line(canvas,3,10,12,3,21,10,21,21,15,21,15,15,9,15,9,21,3,21,3,10);
                    case INVOICES, EXPENSES -> {
                        line(canvas,5,3,15,3,19,7,19,21,5,21,5,3);
                        line(canvas,9,10,15,10);
                        line(canvas,9,15,15,15);
                    }
                    case CLIENTS, CONTACTS, PROFILE -> {
                        canvas.drawCircle(12,7,3.5f,stroke);
                        canvas.drawArc(4,13,20,25,180,180,false,stroke);
                    }
                    case STOCK, ORDERS -> {
                        line(canvas,3,7,12,3,21,7,21,17,12,21,3,17,3,7,12,11,21,7);
                        line(canvas,12,11,12,21);
                    }
                    case MORE -> {
                        stroke.setStyle(Paint.Style.FILL);
                        for(int x=5;x<=19;x+=7)canvas.drawCircle(x,12,1.6f,stroke);
                    }
                    case SEARCH -> {
                        canvas.drawCircle(10.5f,10.5f,6.2f,stroke);
                        line(canvas,15,15,20,20);
                    }
                    case NOTIFICATIONS -> {
                        canvas.drawArc(6,3,18,15,180,180,false,stroke);
                        line(canvas,6,9,6,14,4,17,20,17,18,14,18,9);
                        line(canvas,10,21,14,21);
                    }
                    case REPORTS, DEALS, PROFIT_SPLIT -> {
                        line(canvas,4,3,4,21,21,21);
                        line(canvas,8,15,12,10,16,12,21,5);
                    }
                    case POS, REGISTER -> {
                        canvas.drawRoundRect(3,5,21,19,3,3,stroke);
                        line(canvas,3,10,21,10);
                        line(canvas,7,15,11,15);
                    }
                    case NOTES, PROJECTS -> {
                        canvas.drawRoundRect(4,4,20,20,2,2,stroke);
                        line(canvas,8,9,16,9);
                        line(canvas,8,14,14,14);
                    }
                }
                canvas.restore();
            }

            private void line(Canvas canvas,float... points) {
                path.reset();
                path.moveTo(points[0],points[1]);
                for(int index=2;index<points.length;index+=2)path.lineTo(points[index],points[index+1]);
                canvas.drawPath(path,stroke);
            }
        };
        glyph.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        return glyph;
    }

    private void openRecord(Tab tab,WorkspaceApi.Record record) {
        if(tab==Tab.INVOICES){invoiceDetails(record);return;}
        if(tab==Tab.POS){receiptDetails(record);return;}
        if(tab==Tab.NOTIFICATIONS){showNotification(record);return;}
        List<String> lines=new ArrayList<>();
        String subtitle=recordSubtitle(tab,record);
        if(!subtitle.trim().isEmpty())lines.add(subtitle);
        for(String key:switch(tab) {
            case CLIENTS,CONTACTS -> new String[]{"phone","address","notes"};
            case NOTES -> new String[]{"content"};
            case NOTIFICATIONS -> new String[]{"body","message"};
            case PROJECTS -> new String[]{"description","startDate","endDate"};
            case ORDERS,POS -> new String[]{"createdAt","customerEmail","notes"};
            case STOCK -> new String[]{"category","description"};
            default -> new String[]{"date","notes"};
        }) {
            String detail=record.value(key);
            if(!detail.trim().isEmpty()&&!lines.contains(detail))lines.add(detail);
        }
        AlertDialog.Builder dialog=new WorkspaceDialog(this).setTitle(recordTitle(tab,record))
            .setMessage(String.join("\n\n",lines)).setPositiveButton("Done",null);
        if(canWrite()&&EDITABLE.contains(tab))dialog.setNeutralButton("Edit",(d,w)->editor(tab,record));
        if(canWrite()&&tab==Tab.ORDERS)dialog.setNeutralButton("Update status",(d,w)->orderStatus(record));
        dialog.show();
    }

    private static String preview(String value) {
        return value.length() <= 110 ? value : value.substring(0,107) + "...";
    }

    private static String join(String... values) {
        List<String> parts=new ArrayList<>();
        for(String v:values) if(v!=null&&!v.trim().isEmpty())parts.add(v);
        return String.join(" · ",parts);
    }
    private static String format(double value) {
        var f=java.text.NumberFormat.getNumberInstance();f.setMinimumFractionDigits(2);f.setMaximumFractionDigits(2);
        return f.format(value);
    }
    private static String singular(Tab tab) {
        return switch(tab){case INVOICES->"invoice";case CLIENTS->"client";case STOCK->"item";case EXPENSES->"expense";case NOTES->"note";case PROJECTS->"project";
            case CONTACTS->"contact";case DEALS->"deal";case ORDERS->"order";default->"record";};
    }


    private static final String[] PROJECT_STATES={"Planning","In Progress","On Hold","Completed","Cancelled"};
    private static final String[] DEAL_STAGES={"Lead","Qualified","Proposal","Negotiation","Closed Won","Closed Lost"};
    private static final String[] ORDER_STATES={"pending","confirmed","processing","shipped","delivered","cancelled"};

    private void editor(Tab tab, WorkspaceApi.Record record) {
        editor(tab,record,null,"");
    }

    private void editor(Tab tab, WorkspaceApi.Record record,ReceiptDraft receipt,String code) {
        if(tab==Tab.INVOICES){invoiceEditor(record);return;}
        LinearLayout form=vbox(); form.setPadding(dp(18),0,dp(18),dp(12));
        boolean contact=tab==Tab.CLIENTS||tab==Tab.CONTACTS, inventory=tab==Tab.STOCK;
        boolean expense=tab==Tab.EXPENSES;
        boolean longText=tab==Tab.NOTES||tab==Tab.PROJECTS;
        EditText name=field("",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        EditText value=field(contact?"name@example.com":longText?"":"0.00",contact?
                InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS:
                longText?InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE:
                InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText extra=field("",inventory?InputType.TYPE_CLASS_NUMBER:tab==Tab.PROJECTS?
                InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL:InputType.TYPE_CLASS_TEXT);

        if(longText){
            value.setSingleLine(false); value.setMinLines(3); value.setGravity(Gravity.TOP|Gravity.START);
        }
        String[] states=tab==Tab.PROJECTS?PROJECT_STATES:tab==Tab.DEALS?DEAL_STAGES:null;
        Spinner status=new Spinner(this);
        if(states!=null) {
            ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,states);
            status.setAdapter(adapter);
        }
        labeled(form,switch(tab){case INVOICES->"Client name";case NOTES->"Title";case EXPENSES->"Description";default->"Name";},name);
        labeled(form,contact?"Email address":inventory?"Unit price":tab==Tab.NOTES?"Note":
                tab==Tab.PROJECTS?"Description":tab==Tab.DEALS?"Deal value":"Amount",value);
        if(tab!=Tab.NOTES && tab!=Tab.DEALS) labeled(form,switch(tab){
            case CLIENTS,CONTACTS->"Company (optional)";case STOCK->"Quantity";
            case EXPENSES->"Category";case PROJECTS->"Budget (optional)";default->"Currency";
        },extra);
        if(states!=null) {
            add(form,text(tab==Tab.DEALS?"Stage":"Status",14,INK,true),12);
            status.setContentDescription(tab==Tab.DEALS?"Deal stage":"Project status");
            add(form,status,5);
        }
        EditText phone=contact?field("",InputType.TYPE_CLASS_PHONE):null;
        EditText address=contact?field("",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE):null;
        EditText date=expense?field("YYYY-MM-DD",InputType.TYPE_CLASS_DATETIME|InputType.TYPE_DATETIME_VARIATION_DATE):null;
        EditText notes=(contact||expense)?field("",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE):null;
        if(contact){
            labeled(form,"Phone (optional)",phone);
            labeled(form,"Address (optional)",address);
        }
        if(expense){
            date.setText(LocalDate.now().toString());
            labeled(form,"Date",date);
        }
        if(notes!=null)labeled(form,"Notes (optional)",notes);
        if(receipt!=null){
            name.setText(receipt.vendor());
            value.setText(receipt.total());
            date.setText(receipt.date());
            add(form,text("Review the scanned details and complete any missing fields.",14,MOSS,false),8);
        }
        EditText barcode=inventory?field("Barcode",InputType.TYPE_CLASS_TEXT):null;
        CheckBox sellable=new CheckBox(this);
        if(inventory){
            barcode.setText(record==null?code:record.value("barcode"));
            labeled(form,"Barcode (optional)",barcode);
            sellable.setText("Available at the cash register");
            sellable.setChecked(record==null || record.flag("sellInPOS"));
            add(form,sellable,7);
        }
        if(record!=null){
            name.setText(record.value(tab==Tab.NOTES?"title":expense?"description":"name"));
            value.setText(record.value(switch(tab){case NOTES->"content";case PROJECTS->"description";case DEALS->"value";case STOCK->"price";case EXPENSES->"amount";default->"email";}));
            extra.setText(record.value(switch(tab){case PROJECTS->"budget";case STOCK->"quantity";case EXPENSES->"category";default->"company";}));
            if(contact){phone.setText(record.value("phone"));address.setText(record.value("address"));}
            if(expense){
                String savedDate=record.value("date");
                if(!savedDate.isEmpty())date.setText(savedDate.split("T",2)[0]);
            }
            if(notes!=null)notes.setText(record.value("notes"));
            if(states!=null) status.setSelection(Math.max(0,Arrays.asList(states).indexOf(record.value(tab==Tab.DEALS?"stage":"status"))));
        }
        TextView error=text("",14,MOSS,false); add(form,error,8);
        ScrollView scroll=new ScrollView(this); scroll.addView(form,new FrameLayout.LayoutParams(-1,-2));
        AlertDialog dialog=new WorkspaceDialog(this)
            .setTitle(record!=null?"Edit "+singular(tab):tab==Tab.INVOICES?"New invoice draft":"Add "+singular(tab))
            .setView(scroll).setNegativeButton("Cancel",null).setPositiveButton("Save",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(save->{
            JSONObject payload;
            try {
                payload=fields(tab,value(name),value(value),value(extra));
                if(contact){
                    payload.put("phone",WorkspaceApi.stringValue(value(phone)))
                            .put("address",WorkspaceApi.stringValue(value(address)));
                }
                if(expense){
                    try {payload.put("date",WorkspaceApi.stringValue(LocalDate.parse(value(date)).toString()));}
                    catch(java.time.format.DateTimeParseException invalid){
                        throw new IllegalArgumentException("Enter a date in YYYY-MM-DD format.");
                    }
                    if(record!=null){payload.remove("status");payload.remove("createdBy");}
                }
                if(notes!=null){
                    if(value(notes).length()>5000)throw new IllegalArgumentException("Keep notes under 5,000 characters.");
                    payload.put("notes",WorkspaceApi.stringValue(value(notes)));
                }
                if(states!=null) payload.put(tab==Tab.DEALS?"stage":"status",WorkspaceApi.stringValue((String)status.getSelectedItem()));
                if(inventory) {
                    payload.put("barcode",WorkspaceApi.stringValue(value(barcode)));
                    payload.put("sellInPOS",WorkspaceApi.boolValue(sellable.isChecked()));
                    if(record!=null) for(String key:new String[]{"sku","category","visibleToCustomers","unit","createdBy"}) payload.remove(key);
                }
            } catch(Exception failure){error.setText(failure.getMessage());return;}
            saveRecord(tab,record,payload,dialog,error);
        }));
        dialog.show();
    }

    private void invoiceDetails(WorkspaceApi.Record record) {
        InvoiceDetails invoice=new InvoiceDetails(record);
        LinearLayout sheet=vbox();sheet.setPadding(dp(20),dp(5),dp(20),dp(18));
        String header=join(invoice.status.isEmpty()?"Invoice":invoice.status.toUpperCase(Locale.ROOT),invoice.currency);
        add(sheet,text(header,13,GREEN,true),4);
        if(!invoice.company.isEmpty())add(sheet,text("From "+invoice.company,16,INK,true),13);
        if(!invoice.issuerAddress().isEmpty())add(sheet,text(invoice.issuerAddress(),14,MOSS,false),4);
        add(sheet,text("Bill to",13,MOSS,true),14);
        add(sheet,text(invoice.client.isEmpty()?"Client unspecified":invoice.client,18,INK,true),4);
        if(!invoice.recipientAddress().isEmpty())add(sheet,text(invoice.recipientAddress(),14,MOSS,false),4);
        if(!invoice.recipientEmail.isEmpty())add(sheet,text(invoice.recipientEmail,14,MOSS,false),4);
        add(sheet,text(join(invoice.issueDate.isEmpty()?"":"Issued "+invoice.issueDate,
                invoice.dueDate.isEmpty()?"":"Due "+invoice.dueDate),14,MOSS,false),10);
        add(sheet,text("Line items",16,INK,true),17);
        if(invoice.items.isEmpty())add(sheet,text("No line items recorded.",14,MOSS,false),6);
        for(var item:invoice.items){
            LinearLayout row=card(PAPER);
            add(row,text(item.description().isEmpty()?"Item":item.description(),15,INK,true),0);
            add(row,text(item.quantity().stripTrailingZeros().toPlainString()+" × "+invoice.money(item.unitPrice())+
                    "  ·  "+invoice.money(item.total()),14,MOSS,false),5);
            add(sheet,row,7);
        }
        add(sheet,text("Subtotal  "+invoice.money(invoice.totals.subtotal()),14,MOSS,false),15);
        if(invoice.totals.discount().signum()!=0)add(sheet,text("Discount  "+invoice.money(invoice.totals.discount()),14,MOSS,false),4);
        add(sheet,text("Tax  "+invoice.money(invoice.totals.tax()),14,MOSS,false),4);
        add(sheet,text("Total  "+invoice.money(invoice.totals.total()),21,INK,true),9);
        if(!invoice.notes.trim().isEmpty()){
            add(sheet,text("Notes",15,INK,true),16);add(sheet,text(invoice.notes,14,MOSS,false),4);
        }
        ScrollView scroll=new ScrollView(this);scroll.addView(sheet,new FrameLayout.LayoutParams(-1,-2));
        AlertDialog.Builder details=new WorkspaceDialog(this)
                .setTitle(invoice.number.isEmpty()?"Invoice":invoice.number).setView(scroll)
                .setPositiveButton("Done",null).setNegativeButton("Share PDF",(d,w)->shareInvoice(invoice));
        AlertDialog dialog=details.create();
        if(canWrite()){
            if(invoice.isDraft()){
                add(sheet,button("Edit draft",false,()->{dialog.dismiss();invoiceEditor(record);}),12);
                if(!invoice.items.isEmpty()&&!invoice.number.isEmpty())
                    add(sheet,button("Mark as issued",false,()->{dialog.dismiss();invoiceStatus(record,"sent");}),6);
            } else if(invoice.status.matches("(?i)sent|pending|overdue|viewed|paid|")){
                boolean paid="paid".equalsIgnoreCase(invoice.status);
                add(sheet,button(paid?"Mark unpaid":"Mark paid",false,
                        ()->{dialog.dismiss();invoiceStatus(record,paid?"sent":"paid");}),12);
            }
            if(!demo&&!invoice.isDraft()&&!invoice.items.isEmpty()&&!invoice.number.isEmpty())
                add(sheet,button("Email invoice",true,()->{dialog.dismiss();emailDocument(DocumentEmail.invoice(invoice));}),9);
        }
        dialog.show();
    }

    private void invoiceStatus(WorkspaceApi.Record record,String status) {
        boolean issued="draft".equalsIgnoreCase(record.value("status"));
        boolean paid="paid".equals(status);
        String title=issued?"Mark as issued":paid?"Mark as paid":"Mark as unpaid";
        LinearLayout form=vbox();
        form.setPadding(dp(20),dp(8),dp(20),dp(14));
        String message=issued?"Keep this invoice number and make the draft ready to email."
                :paid?"Record a payment already received for this invoice.":"Reopen the invoice balance.";
        add(form,text(message,15,INK,false),0);
        TextView error=text("",14,MOSS,false);
        add(form,error,7);
        AlertDialog dialog=new WorkspaceDialog(this).setTitle(title).setView(form)
                .setNegativeButton("Cancel",null).setPositiveButton("Confirm",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            try {
                JSONObject fields=new JSONObject().put("status",WorkspaceApi.stringValue(status));
                if(!issued)fields.put("paidAt",paid?WorkspaceApi.stringValue(java.time.Instant.now().toString())
                        :new JSONObject().put("nullValue",JSONObject.NULL));
                saveRecord(Tab.INVOICES,record,fields,dialog,error);
            } catch(Exception failure){error.setText(friendly(failure));}
        }));
        dialog.show();
    }

    private void receiptDetails(WorkspaceApi.Record record) {
        DocumentEmail receipt=DocumentEmail.receipt(record);
        LinearLayout content=vbox();
        content.setPadding(dp(20),dp(8),dp(20),dp(14));
        add(content,text(receipt.body(),15,INK,false),0);
        ScrollView scroll=new ScrollView(this);
        scroll.addView(content,new FrameLayout.LayoutParams(-1,-2));
        AlertDialog.Builder dialog=new WorkspaceDialog(this).setTitle(receipt.subject()).setView(scroll)
                .setPositiveButton("Done",null).setNegativeButton("Share",(d,w)->{
                    var intent=new android.content.Intent(android.content.Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(android.content.Intent.EXTRA_SUBJECT,receipt.subject())
                        .putExtra(android.content.Intent.EXTRA_TEXT,receipt.subject()+"\n\n"+receipt.body());
                    try {startActivity(android.content.Intent.createChooser(intent,"Share receipt"));}
                    catch(android.content.ActivityNotFoundException failure){
                        Toast.makeText(this,"No receipt sharing app is available.",Toast.LENGTH_LONG).show();
                    }
                });
        if(canWrite()&&!demo)dialog.setNeutralButton("Email",(d,w)->emailDocument(receipt));
        dialog.show();
    }

    private void emailDocument(DocumentEmail document) {
        LinearLayout form=vbox();
        form.setPadding(dp(20),dp(8),dp(20),dp(14));
        EditText recipient=field("name@example.com",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        recipient.setText(document.recipient());
        labeled(form,"Recipient email",recipient);
        TextView status=text("",14,MOSS,false);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(form,status,8);
        AlertDialog dialog=new WorkspaceDialog(this).setTitle("Email "+document.subject()).setView(form)
                .setNegativeButton("Cancel",null).setPositiveButton("Send",null).create();
        dialog.setOnShowListener(d->{
            Button send=dialog.getButton(AlertDialog.BUTTON_POSITIVE), cancel=dialog.getButton(AlertDialog.BUTTON_NEGATIVE);
            send.setOnClickListener(v->{
                String address=value(recipient);
                if(!Patterns.EMAIL_ADDRESS.matcher(address).matches()){
                    status.setText("Enter a valid recipient email address.");return;
                }
                send.setEnabled(false);cancel.setEnabled(false);recipient.setEnabled(false);dialog.setCancelable(false);
                status.setText("Sending...");
                WorkspaceApi.Session account=session;
                runTask(()->{
                    List<String> files=api.sendDocumentEmail(account,document,address);
                    return ()->{
                        dialog.dismiss();
                        String message=files.isEmpty()?"Email accepted for delivery.":"Email accepted with "+String.join(", ",files);
                        Toast.makeText(this,message,Toast.LENGTH_LONG).show();
                    };
                },failure->{
                    send.setEnabled(true);cancel.setEnabled(true);recipient.setEnabled(true);dialog.setCancelable(true);
                    status.setText(failure instanceof java.net.SocketTimeoutException
                            ?"Delivery could not be confirmed. Check with the recipient before sending again.":friendly(failure));
                });
            });
        });
        dialog.show();
    }

    private void shareInvoice(InvoiceDetails invoice) {
        runTask(()->{
            android.net.Uri file=InvoicePdf.create(this,invoice);
            return ()->{
                var intent=new android.content.Intent(android.content.Intent.ACTION_SEND)
                    .setType("application/pdf").putExtra(android.content.Intent.EXTRA_STREAM,file)
                    .addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                intent.setClipData(android.content.ClipData.newUri(getContentResolver(),"Invoice PDF",file));
                try {startActivity(android.content.Intent.createChooser(intent,"Share invoice PDF"));}
                catch(android.content.ActivityNotFoundException failure){Toast.makeText(this,"No PDF sharing app is available.",Toast.LENGTH_LONG).show();}
            };
        },failure->Toast.makeText(this,"Could not create the invoice PDF.",Toast.LENGTH_LONG).show());
    }

    private record InvoiceRow(EditText description,EditText quantity,EditText price,JSONObject original,
                              LinearLayout container) {}

    private void invoiceEditor(WorkspaceApi.Record record) {
        InvoiceDetails existing=record==null?null:new InvoiceDetails(record);
        if(existing!=null&&!existing.isDraft())return;
        LinearLayout form=vbox();form.setPadding(dp(18),0,dp(18),dp(14));
        int decimal=InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL;
        EditText client=field("Client name",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        EditText email=field("name@example.com",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        EditText currency=field("CAD",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
        EditText issue=field("YYYY-MM-DD",InputType.TYPE_CLASS_DATETIME|InputType.TYPE_DATETIME_VARIATION_DATE);
        EditText due=field("YYYY-MM-DD",InputType.TYPE_CLASS_DATETIME|InputType.TYPE_DATETIME_VARIATION_DATE);
        EditText notes=field("Optional invoice notes",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        notes.setSingleLine(false);notes.setMinLines(2);notes.setGravity(Gravity.TOP|Gravity.START);
        String defaultCurrency=Locale.getDefault().getCountry().equals("US")?"USD":"CAD";
        client.setText(existing==null?"":existing.client);
        email.setText(existing==null?"":existing.recipientEmail);
        currency.setText(existing==null||existing.currency.isEmpty()?defaultCurrency:existing.currency);
        issue.setText(existing==null||existing.issueDate.isEmpty()?LocalDate.now().toString():existing.issueDate);
        due.setText(existing==null||existing.dueDate.isEmpty()?LocalDate.now().plusDays(30).toString():existing.dueDate);
        notes.setText(existing==null?"":existing.notes);
        labeled(form,"Client name",client);labeled(form,"Client email (optional)",email);
        labeled(form,"Currency",currency);labeled(form,"Issue date",issue);labeled(form,"Due date",due);
        add(form,text("Line items",18,INK,true),17);
        LinearLayout rows=vbox();add(form,rows,5);
        EditText discount=field("0.00",decimal);
        discount.setText(existing==null?"0":existing.discountValue.stripTrailingZeros().toPlainString());
        Spinner discountMode=new Spinner(this);
        discountMode.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"Percentage","Fixed amount"}));
        discountMode.setContentDescription("Discount type");
        discountMode.setSelection(existing!=null&&"fixed".equals(existing.discountType)?1:0);
        EditText tax=field("0.00",decimal);
        tax.setText(existing==null?"0":existing.taxRate.stripTrailingZeros().toPlainString());
        TextView totals=text("Add an item to calculate the total.",15,INK,true);
        TextView error=text("",14,MOSS,false);
        error.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        List<InvoiceRow> items=new ArrayList<>();
        Runnable refresh=()->{
            try{
                String mode=discountMode.getSelectedItemPosition()==1?"fixed":"percent";
                var computed=InvoiceDetails.calculate(readInvoiceRows(items),mode,optionalInvoiceNumber(discount,mode.equals("fixed")?"discount":"discount percentage"),
                        optionalInvoiceNumber(tax,"tax percentage"));
                totals.setText("Subtotal "+format(computed.subtotal().doubleValue())+"  ·  Tax "+format(computed.tax().doubleValue())+
                        "\nTotal "+value(currency).toUpperCase(Locale.ROOT)+" "+format(computed.total().doubleValue()));
            } catch(IllegalArgumentException validation){
                totals.setText("Complete the items and amounts to calculate the total.");
            }
        };
        TextWatcher watcher=new TextWatcher(){
            @Override public void beforeTextChanged(CharSequence s,int start,int count,int after){}
            @Override public void onTextChanged(CharSequence s,int start,int before,int count){refresh.run();}
            @Override public void afterTextChanged(Editable text){}
        };
        java.util.function.Consumer<InvoiceDetails.Item> addItem=previous->{
            if(items.size()>=50){error.setText("This draft already has 50 items.");return;}
            LinearLayout panel=card(PAPER);
            EditText description=field("Service or product",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
            EditText quantity=field("1",decimal),price=field("0.00",decimal);
            description.setText(previous==null?"":previous.description());
            quantity.setText(previous==null?"1":previous.quantity().stripTrailingZeros().toPlainString());
            price.setText(previous==null?"":previous.unitPrice().stripTrailingZeros().toPlainString());
            labeled(panel,"Description",description);labeled(panel,"Quantity",quantity);labeled(panel,"Unit price",price);
            InvoiceRow row=new InvoiceRow(description,quantity,price,previous==null?null:previous.original(),panel);
            items.add(row);
            add(panel,button("Remove line item",false,()->{items.remove(row);rows.removeView(row.container());refresh.run();}),7);
            add(rows,panel,8);
            for(EditText input:new EditText[]{description,quantity,price})input.addTextChangedListener(watcher);
            refresh.run();
        };
        if(existing==null||existing.items.isEmpty())addItem.accept(null);
        else if(existing.items.size()>50) {
            Toast.makeText(this,"Open drafts with over 50 items on the website.",Toast.LENGTH_LONG).show();return;
        } else existing.items.forEach(addItem);
        add(form,button("Add line item",false,()->addItem.accept(null)),9);
        add(form,text("Discount type",14,INK,true),12);add(form,discountMode,4);
        labeled(form,"Discount",discount);labeled(form,"Tax (%)",tax);labeled(form,"Notes (optional)",notes);
        add(form,totals,13);add(form,error,6);
        for(EditText input:new EditText[]{currency,discount,tax})input.addTextChangedListener(watcher);
        discountMode.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            @Override public void onItemSelected(AdapterView<?> p,View view,int position,long id){refresh.run();}
            @Override public void onNothingSelected(AdapterView<?> p){}
        });
        ScrollView scroll=new ScrollView(this);scroll.addView(form,new FrameLayout.LayoutParams(-1,-2));
        AlertDialog dialog=new WorkspaceDialog(this).setTitle(existing==null?"New invoice draft":"Edit invoice draft")
                .setView(scroll).setNegativeButton("Cancel",null).setPositiveButton("Save draft",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            try{
                String recipient=value(email);
                if(!recipient.isEmpty()&&!Patterns.EMAIL_ADDRESS.matcher(recipient).matches())
                    throw new IllegalArgumentException("Enter a valid client email address.");
                String mode=discountMode.getSelectedItemPosition()==1?"fixed":"percent";
                JSONObject data=InvoiceDetails.draftFields(existing,value(client),recipient,value(currency).toUpperCase(Locale.ROOT),
                        value(issue),value(due),value(notes),readInvoiceRows(items),mode,optionalInvoiceNumber(discount,"discount"),
                        optionalInvoiceNumber(tax,"tax percentage"));
                saveRecord(Tab.INVOICES,record,data,dialog,error);
            } catch(Exception failure){error.setText(failure.getMessage());}
        }));
        dialog.show();
    }

    private List<InvoiceDetails.Item> readInvoiceRows(List<InvoiceRow> rows){
        List<InvoiceDetails.Item> result=new ArrayList<>();
        for(InvoiceRow row:rows) result.add(InvoiceDetails.editedItem(value(row.description()),value(row.quantity()),value(row.price()),row.original()));
        return result;
    }

    private BigDecimal optionalInvoiceNumber(EditText field,String label){
        String input=value(field);
        return input.isEmpty()?BigDecimal.ZERO:InvoiceDetails.validNumber(input,2,label);
    }

    private void saveRecord(Tab tab, WorkspaceApi.Record record, JSONObject payload, AlertDialog dialog, TextView error) {
        if(demo){
            List<WorkspaceApi.Record> records=samples.get(tab);
            if(record==null) records.add(0,new WorkspaceApi.Record(UUID.randomUUID().toString(),payload));
            else {
                payload.keys().forEachRemaining(key -> {
                    try { record.fields.put(key,payload.get(key)); } catch(org.json.JSONException impossible) { throw new IllegalStateException(impossible); }
                });
            }
            dialog.dismiss();workspace();return;
        }
        Button save=dialog.getButton(AlertDialog.BUTTON_POSITIVE);
        save.setEnabled(false); dialog.setCancelable(false); dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(false);
        error.setText("Saving..."); WorkspaceApi.Session account=session;
        runTask(()->{
            if(record==null&&remember){
                OfflineSync.enqueue(this,vault,account.uid,tab.collection,payload);
                String id=payload.getJSONObject("mobileCreationId").getString("stringValue");
                String key="pending:"+account.uid+":"+id;
                try{
                    if(offline)return ()->queued(dialog);
                    api.syncCreation(account,tab.collection,id,payload);
                    vault.remove(key);
                }catch(WorkspaceApi.Failure failure){
                    if(failure.code>=400&&failure.code<500&&failure.code!=429){
                        vault.remove(key);
                        throw failure;
                    }
                    return ()->queued(dialog);
                }catch(java.io.IOException unavailable){return ()->queued(dialog);}
            }else if(record==null) api.save(account,tab.collection,payload);
            else api.update(account,tab.collection,record,payload);
            return ()->{cache.remove(tab);collectionPages.remove(tab);dialog.dismiss();workspace();};
        },failure->{
            save.setEnabled(true);dialog.setCancelable(true);dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(true);
            error.setText(friendly(failure));
        });
    }

    private void queued(AlertDialog dialog){
        dialog.dismiss();
        Toast.makeText(this,"Saved on this device. Sync pending.",Toast.LENGTH_LONG).show();
        if(offline)offlineScreen();
    }

    private void orderStatus(WorkspaceApi.Record record) {
        LinearLayout form=vbox(); form.setPadding(dp(18),dp(8),dp(18),dp(12));
        Spinner status=new Spinner(this);
        status.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,ORDER_STATES));
        status.setContentDescription("Order status");
        status.setSelection(Math.max(0,Arrays.asList(ORDER_STATES).indexOf(record.value("status"))));
        add(form,status,5);
        TextView error=text("",14,MOSS,false); add(form,error,8);
        AlertDialog dialog=new WorkspaceDialog(this).setTitle("Update order status").setView(form)
            .setNegativeButton("Cancel",null).setPositiveButton("Save",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            try {
                JSONObject payload=new JSONObject().put("status",WorkspaceApi.stringValue((String)status.getSelectedItem()));
                saveRecord(Tab.ORDERS,record,payload,dialog,error);
            } catch(Exception failure) {error.setText(friendly(failure));}
        }));
        dialog.show();
    }

    private JSONObject fields(Tab tab,String name,String amount,String extra) throws Exception {
        if(name.trim().isEmpty()||name.length()>200||extra.length()>200)
            throw new IllegalArgumentException("Enter a name or description under 200 characters.");
        JSONObject f=new JSONObject();
        if(tab==Tab.NOTES) {
            if(amount.length()>20000)throw new IllegalArgumentException("Keep notes under 20,000 characters.");
            return f.put("title",WorkspaceApi.stringValue(name)).put("content",WorkspaceApi.stringValue(amount));
        }
        if(tab==Tab.PROJECTS) {
            if(amount.length()>5000)throw new IllegalArgumentException("Keep the description under 5,000 characters.");
            double budget=extra.isEmpty()?0:parseAmount(extra).doubleValue();
            return f.put("name",WorkspaceApi.stringValue(name)).put("description",WorkspaceApi.stringValue(amount))
                .put("budget",WorkspaceApi.numberValue(budget)).put("status",WorkspaceApi.stringValue("Planning"));
        }
        if(tab==Tab.CLIENTS || tab==Tab.CONTACTS) {
            if(!Patterns.EMAIL_ADDRESS.matcher(amount).matches()) throw new IllegalArgumentException("Enter a valid email address.");
            return f.put("name",WorkspaceApi.stringValue(name)).put("email",WorkspaceApi.stringValue(amount))
                .put("company",WorkspaceApi.stringValue(extra));
        }
        BigDecimal decimal=parseAmount(amount);
        double money=decimal.doubleValue();
        if(tab==Tab.DEALS) return f.put("name",WorkspaceApi.stringValue(name))
            .put("value",WorkspaceApi.numberValue(money)).put("stage",WorkspaceApi.stringValue("Lead"));
        if(tab==Tab.EXPENSES) {
            if(decimal.signum()==0)throw new IllegalArgumentException("Enter an amount greater than zero.");
            return f.put("description",WorkspaceApi.stringValue(name)).put("amount",WorkspaceApi.numberValue(money))
                .put("category",WorkspaceApi.stringValue(extra.trim().isEmpty()?"Other":extra))
                .put("date",WorkspaceApi.stringValue(LocalDate.now().toString()))
                .put("status",WorkspaceApi.stringValue("pending"))
                .put("createdBy",WorkspaceApi.stringValue(demo?"demo":session.uid));
        }
        if(tab==Tab.STOCK) {
            int qty;
            try {qty=Integer.parseInt(extra);if(qty<0) throw new NumberFormatException();}
            catch(NumberFormatException invalid){throw new IllegalArgumentException("Enter a nonnegative whole quantity.");}
            return f.put("name",WorkspaceApi.stringValue(name)).put("price",WorkspaceApi.numberValue(money))
                .put("quantity",WorkspaceApi.intValue(qty)).put("category",WorkspaceApi.stringValue("Uncategorized"))
                .put("sku",WorkspaceApi.stringValue("SKU-"+UUID.randomUUID().toString().substring(0,8)))
                .put("visibleToCustomers",WorkspaceApi.boolValue(false)).put("sellInPOS",WorkspaceApi.boolValue(false))
                .put("unit",WorkspaceApi.stringValue("pcs"))
                .put("createdBy",WorkspaceApi.stringValue(demo?"demo":session.uid));
        }
        String currency=extra.toUpperCase(Locale.ROOT);
        try {Currency.getInstance(currency);}
        catch(IllegalArgumentException invalid){throw new IllegalArgumentException("Enter a currency code such as CAD or USD.");}
        JSONObject line=new JSONObject().put("description",WorkspaceApi.stringValue("Services"))
            .put("quantity",WorkspaceApi.intValue(1)).put("unitPrice",WorkspaceApi.numberValue(money))
            .put("total",WorkspaceApi.numberValue(money));
        return f.put("invoiceNumber",WorkspaceApi.stringValue("DRAFT-"+UUID.randomUUID().toString().substring(0,8).toUpperCase(Locale.ROOT)))
            .put("clientName",WorkspaceApi.stringValue(name)).put("customerName",WorkspaceApi.stringValue(name))
            .put("status",WorkspaceApi.stringValue("draft")).put("currency",WorkspaceApi.stringValue(currency))
            .put("issueDate",WorkspaceApi.stringValue(LocalDate.now().toString()))
            .put("dueDate",WorkspaceApi.stringValue(LocalDate.now().plusDays(30).toString()))
            .put("subtotal",WorkspaceApi.numberValue(money)).put("tax",WorkspaceApi.numberValue(0))
            .put("total",WorkspaceApi.numberValue(money))
            .put("lineItems",new JSONObject().put("arrayValue",new JSONObject()
                .put("values",new JSONArray().put(new JSONObject().put("mapValue",new JSONObject().put("fields",line))))));
    }
    private static BigDecimal parseAmount(String amount) {
        BigDecimal decimal;
        try {
            decimal=new BigDecimal(amount);
            if(decimal.signum()<0||decimal.scale()>2||decimal.compareTo(new BigDecimal("100000000"))>=0)throw new NumberFormatException();
        } catch(NumberFormatException invalid) {
            throw new IllegalArgumentException("Enter a nonnegative amount with up to two decimal places.");
        }
        return decimal;
    }

    private void cashRegister() {
        add(body,text("Cash register",29,INK,true),0);
        add(body,text("Record cash payments and update inventory. The register loads up to 50 items from each catalog.",14,MOSS,false),6);
        LinearLayout form=vbox(); add(body,form,8);
        TextView loading=text("Loading catalog...",14,MOSS,false); add(form,loading,5);
        if(demo) {
            List<WorkspaceApi.SaleItem> products=new ArrayList<>();
            for(var item:samples.get(Tab.STOCK)) products.add(new WorkspaceApi.SaleItem(item.id,item.value("name"),
                Math.round(item.number("price")*100),(long)item.number("quantity"),true,"demo"));
            showRegister(form,new WorkspaceApi.SaleCatalog(products,8));
            return;
        }
        WorkspaceApi.Session account=session;
        runTask(()->{var catalog=api.cashCatalog(account);return ()->showRegister(form,catalog);},
            failure->loading.setText(friendly(failure)));
    }

    private void showRegister(LinearLayout form,WorkspaceApi.SaleCatalog catalog) {
        form.removeAllViews();
        if(catalog.items().isEmpty()){
            add(form,text("No items are available. Enable products for POS on the website first.",14,MOSS,false),5);return;
        }
        Spinner products=new Spinner(this);
        List<String> labels=new ArrayList<>();
        for(var item:catalog.items()) labels.add(item.name()+" · "+format(item.priceCents()/100d)+
            (item.stock()>=0?" · "+item.stock()+" left":""));
        products.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,labels));
        products.setContentDescription("POS product");
        add(form,products,4);
        EditText tax=field("Tax %",InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
        tax.setText(BigDecimal.valueOf(catalog.taxPercent()).stripTrailingZeros().toPlainString());
        EditText cash=field("0.00",InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
        LinearLayout cart=vbox();
        TextView totals=text("Cart is empty.",15,INK,true);
        TextView feedback=text("",14,MOSS,false);
        Map<WorkspaceApi.SaleItem,Integer> quantities=new LinkedHashMap<>();
        List<View> changes=new ArrayList<>();
        String saleId=UUID.randomUUID().toString();
        Button record=button("Record cash sale",true,()->{});
        record.setEnabled(false);
        Runnable[] refresh=new Runnable[1];
        refresh[0]=()->{
            cart.removeAllViews();
            for(var entry:quantities.entrySet()){
                WorkspaceApi.SaleItem item=entry.getKey();int qty=entry.getValue();
                LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.CENTER_VERTICAL);
                row.addView(text(item.name()+" × "+qty,15,INK,true),new LinearLayout.LayoutParams(0,-2,1));
                Button remove=button("−",false,()->{
                    if(qty==1)quantities.remove(item);else quantities.put(item,qty-1);
                    refresh[0].run();
                });
                remove.setContentDescription("Remove one "+item.name());row.addView(remove);add(cart,row,5);
            }
            if(quantities.isEmpty()){totals.setText("Cart is empty.");record.setEnabled(false);return;}
            try {
                long subtotal=WorkspaceApi.saleSubtotal(cashLines(quantities));
                BigDecimal rate=parseAmount(value(tax));
                if(rate.compareTo(BigDecimal.valueOf(100))>0) throw new IllegalArgumentException("Tax must be between 0 and 100 percent.");
                long taxValue=WorkspaceApi.saleTax(subtotal,rate), total=Math.addExact(subtotal,taxValue);
                String summary="Subtotal "+format(subtotal/100d)+"  ·  Tax "+format(taxValue/100d)+"\nTotal "+format(total/100d);
                if(!value(cash).isEmpty()) {
                    long received=parseAmount(value(cash)).movePointRight(2).longValueExact();
                    if(received>=total) summary+="  ·  Change "+format((received-total)/100d);
                }
                totals.setText(summary); record.setEnabled(true);
            } catch(IllegalArgumentException | ArithmeticException error) {
                totals.setText(error.getMessage()); record.setEnabled(false);
            }
        };
        Button addLine=button("Add selected item",true,()->{
            var selected=catalog.items().get(products.getSelectedItemPosition());
            int current=quantities.getOrDefault(selected,0);
            if(current>=999||selected.stock()>=0&&current>=selected.stock()){
                feedback.setText("No more stock available for this item.");return;
            }
            feedback.setText("");quantities.put(selected,current+1);refresh[0].run();
        });
        add(form,addLine,7);add(form,cart,7);labeled(form,"Tax percentage",tax);labeled(form,"Cash received",cash);
        add(form,totals,10);add(form,feedback,5);add(form,record,9);
        TextWatcher watcher=new TextWatcher(){
            @Override public void beforeTextChanged(CharSequence s,int start,int count,int after){}
            @Override public void onTextChanged(CharSequence s,int start,int before,int count){refresh[0].run();}
            @Override public void afterTextChanged(Editable text){}
        };
        tax.addTextChangedListener(watcher);cash.addTextChangedListener(watcher);
        record.setOnClickListener(v->{
            try {
                var lines=cashLines(quantities);
                long sub=WorkspaceApi.saleSubtotal(lines), charge=WorkspaceApi.saleTax(sub,parseAmount(value(tax)));
                long received=parseAmount(value(cash)).movePointRight(2).longValueExact();
                if(received<sub+charge)throw new IllegalArgumentException("Cash received must cover the total.");
                new WorkspaceDialog(this).setTitle("Record cash sale?")
                    .setMessage("Total "+format((sub+charge)/100d)+"\nCash received "+format(received/100d))
                    .setNegativeButton("Cancel",null).setPositiveButton("Record",(d,w)->{
                        if(demo){
                            try {
                                samples.get(Tab.POS).add(0,new WorkspaceApi.Record(saleId,new JSONObject()
                                    .put("transactionNumber",WorkspaceApi.stringValue("POS-"+saleId.substring(0,8)))
                                    .put("paymentMethod",WorkspaceApi.stringValue("cash")).put("status",WorkspaceApi.stringValue("completed"))
                                    .put("total",WorkspaceApi.numberValue((sub+charge)/100d))));
                                select(Tab.POS);
                            } catch(Exception failure){feedback.setText(friendly(failure));}
                            return;
                        }
                        record.setEnabled(false);addLine.setEnabled(false);tax.setEnabled(false);cash.setEnabled(false);
                        feedback.setText("Recording...");
                        WorkspaceApi.Session account=session;
                        runTask(()->{
                            api.recordCashSale(account,saleId,lines,charge,received);
                            return ()->{cache.remove(Tab.POS);cache.remove(Tab.STOCK);collectionPages.remove(Tab.STOCK);select(Tab.POS);};
                        },failure->{
                            record.setEnabled(true);addLine.setEnabled(true);tax.setEnabled(true);cash.setEnabled(true);
                            feedback.setText(friendly(failure));
                        });
                    }).show();
            } catch(IllegalArgumentException | ArithmeticException invalid){feedback.setText(invalid.getMessage());}
        });
    }

    private static List<WorkspaceApi.SaleLine> cashLines(Map<WorkspaceApi.SaleItem,Integer> quantities) {
        List<WorkspaceApi.SaleLine> lines=new ArrayList<>();
        quantities.forEach((item,count)->lines.add(new WorkspaceApi.SaleLine(item,count)));
        return lines;
    }

    private void reports() {
        add(body,text("Reports",29,INK,true),0);
        add(body,text("Summary of up to 50 recent records per section.",14,MOSS,false),6);
        LinearLayout reportRows=vbox(); add(body,reportRows,10);
        Runnable refresh=()->{
            reportRows.removeAllViews();
            if(demo) {
                renderReport(reportRows,samples.get(Tab.INVOICES),samples.get(Tab.EXPENSES),samples.get(Tab.STOCK));
                return;
            }
            TextView busy=text("Loading reports...",14,MOSS,false); add(reportRows,busy,6);
            WorkspaceApi.Session account=session;
            runTask(()->{
                List<WorkspaceApi.Record> invoices=api.canRead(account,"invoices")?api.list(account,"invoices"):null;
                List<WorkspaceApi.Record> expenses=api.canRead(account,"expenses")?api.list(account,"expenses"):null;
                List<WorkspaceApi.Record> stock=api.canRead(account,"inventory")?api.list(account,"inventory"):null;
                return ()->renderReport(reportRows,invoices,expenses,stock);
            },error->busy.setText(friendly(error)));
        };
        add(body,button("Refresh reports",false,refresh),9);
        refresh.run();
    }

    private void renderReport(LinearLayout target,List<WorkspaceApi.Record> invoices,
                               List<WorkspaceApi.Record> expenses,List<WorkspaceApi.Record> stock) {
        target.removeAllViews();
        if(invoices!=null) {
            Map<String,BigDecimal> paid=new TreeMap<>();
            Map<String,Integer> statuses=new TreeMap<>();
            int open=0;
            for(var invoice:invoices) {
                String status=invoice.value("status").trim().toLowerCase(Locale.ROOT);
                statuses.merge(status.isEmpty()?"unspecified":status,1,Integer::sum);
                if("paid".equalsIgnoreCase(status)) {
                    String currency=invoice.value("currency");
                    paid.merge(currency.isEmpty()?"Unspecified currency":currency,BigDecimal.valueOf(invoice.number("total")),BigDecimal::add);
                } else if(!status.matches("(?i)draft|cancelled|void")) open++;
            }
            reportCard(target,"Invoices",invoices.size()+" recent invoices · "+open+" open",
                paid.isEmpty()?"No paid invoices in this window.":reportTotals(paid));
            if(!statuses.isEmpty())statusChart(target,statuses,invoices.size());
        }
        if(expenses!=null) {
            Map<String,BigDecimal> amounts=new TreeMap<>();
            Map<String,Map<String,BigDecimal>> categories=new TreeMap<>();
            for(var expense:expenses){
                String currency=expense.value("currency").trim().toUpperCase(Locale.ROOT);
                if(currency.isEmpty())currency=DashboardSummary.UNKNOWN_CURRENCY;
                String category=expense.value("category").trim();
                BigDecimal amount=BigDecimal.valueOf(expense.number("amount"));
                amounts.merge(currency,amount,BigDecimal::add);
                categories.computeIfAbsent(currency,key->new TreeMap<>(String.CASE_INSENSITIVE_ORDER))
                        .merge(category.isEmpty()?"Other":category,amount,BigDecimal::add);
            }
            reportCard(target,"Expenses",expenses.size()+" recent expenses",
                amounts.isEmpty()?"No expenses in this window.":reportTotals(amounts));
            categories.forEach((currency,values)->expenseChart(target,currency,values));
        }
        if(stock!=null) {
            long units=0;
            for(var item:stock) units+=(long)item.number("quantity");
            reportCard(target,"Inventory",stock.size()+" recent items",units+" units across these items");
        }
        if(invoices==null&&expenses==null&&stock==null) add(target,text("Your role has no report sources available.",14,MOSS,false),7);
    }
    private void statusChart(LinearLayout target,Map<String,Integer> counts,int total){
        LinearLayout panel=card(Color.WHITE);
        add(panel,text("Invoice status",17,INK,true),0);
        int[] colors={GREEN,0xffda9841,0xff507caa,0xffa25b79,0xff62a594,0xff8174af,0xff8a796a};
        FrameLayout ring=new FrameLayout(this);
        View segments=new View(this){
            final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas canvas){
                paint.setStyle(Paint.Style.STROKE);
                paint.setStrokeWidth(dp(15));
                float x=getWidth()/2f,y=getHeight()/2f,r=Math.min(x,y)-dp(9);
                float angle=-90;
                int index=0;
                for(int count:counts.values()){
                    float sweep=360f*count/total;
                    paint.setColor(colors[index++%colors.length]);
                    canvas.drawArc(x-r,y-r,x+r,y+r,angle,sweep,false,paint);
                    angle+=sweep;
                }
            }
        };
        ring.addView(segments,new FrameLayout.LayoutParams(-1,-1));
        TextView center=text(Integer.toString(total),25,INK,true);
        center.setGravity(Gravity.CENTER);
        center.setContentDescription(total+" invoices");
        ring.addView(center,new FrameLayout.LayoutParams(-1,-1));
        LinearLayout.LayoutParams layout=new LinearLayout.LayoutParams(-1,dp(128));
        layout.topMargin=dp(14);
        panel.addView(ring,layout);
        int index=0;
        for(var entry:counts.entrySet()){
            LinearLayout row=new LinearLayout(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            View key=new View(this);
            key.setBackgroundColor(colors[index++%colors.length]);
            row.addView(key,new LinearLayout.LayoutParams(dp(10),dp(10)));
            String status=entry.getKey();
            TextView label=text(Character.toUpperCase(status.charAt(0))+status.substring(1),14,INK,false);
            label.setPadding(dp(9),0,dp(6),0);
            row.addView(label,new LinearLayout.LayoutParams(0,-2,1));
            row.addView(text(entry.getValue()+"   "+Math.round(100f*entry.getValue()/total)+"%",14,INK,true));
            add(panel,row,10);
        }
        add(target,panel,9);
    }

    private void expenseChart(LinearLayout target,String currency,Map<String,BigDecimal> values){
        LinearLayout panel=card(Color.WHITE);
        add(panel,text("Expenses by category",17,INK,true),0);
        add(panel,text(currency,14,MOSS,false),4);
        var sorted=new ArrayList<>(values.entrySet());
        sorted.sort((a,b)->b.getValue().abs().compareTo(a.getValue().abs()));
        BigDecimal peak=sorted.get(0).getValue().abs();
        for(var entry:sorted){
            BigDecimal amount=entry.getValue();
            add(panel,text(entry.getKey()+"   "+decimalCurrency(amount),14,INK,true),13);
            ProgressBar bar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
            bar.setMax(1000);
            bar.setProgress(peak.signum()==0?0:Math.round(1000*ratio(amount.abs(),peak)));
            bar.setProgressTintList(ColorStateList.valueOf(amount.signum()<0?0xffb65140:GREEN));
            bar.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            add(panel,bar,4);
        }
        add(target,panel,9);
    }

    private String reportTotals(Map<String,BigDecimal> amounts) {
        List<String> lines=new ArrayList<>();
        amounts.forEach((currency,amount)->lines.add(currency+"  "+format(amount.doubleValue())));
        return String.join("\n",lines);
    }
    private void reportCard(LinearLayout target,String title,String lead,String detail) {
        LinearLayout tile=card(Color.WHITE);
        add(tile,text(title,17,INK,true),0);add(tile,text(lead,14,MOSS,false),5);add(tile,text(detail,15,INK,false),8);
        add(target,tile,9);
    }

    private record PartnerInput(EditText name, EditText invested, EditText percent, View container) {}

    private void profitSplit() {
        add(body,text("Profit Split",29,INK,true),0);
        add(body,text("Split a final amount between partners after returning their investments.",14,MOSS,false),5);
        EditText received=field("0.00",InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
        labeled(body,"Final amount received",received);
        Spinner currency=new Spinner(this);
        currency.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,
            new String[]{"CAD","USD","EUR","GBP","AED","PKR"}));
        currency.setContentDescription("Calculation currency");
        add(body,currency,7);
        CheckBox custom=new CheckBox(this);custom.setText("Use custom percentages");add(body,custom,5);
        LinearLayout partners=vbox();add(body,partners,3);
        List<PartnerInput> entries=new ArrayList<>();
        Runnable addPartner=()->{
            if(entries.size()>=20)return;
            LinearLayout tile=card(Color.WHITE);
            EditText name=field("Partner name",InputType.TYPE_CLASS_TEXT);
            EditText invested=field("0.00",InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
            EditText percent=field("0.00",InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
            name.setText("Partner "+(entries.size()+1));
            labeled(tile,"Partner",name);labeled(tile,"Investment",invested);labeled(tile,"Custom share %",percent);
            PartnerInput entry=new PartnerInput(name,invested,percent,tile);
            add(tile,button("Remove partner",false,()->{
                if(entries.size()>2){entries.remove(entry);partners.removeView(tile);}
            }),7);
            entries.add(entry); add(partners,tile,8);
        };
        addPartner.run();addPartner.run();
        add(body,button("Add partner",false,addPartner),8);
        TextView result=text("",15,INK,false);result.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(body,button("Calculate payouts",true,()->{
            try {
                BigDecimal finalAmount=parseAmount(value(received)), total=BigDecimal.ZERO, pctTotal=BigDecimal.ZERO;
                List<BigDecimal> investments=new ArrayList<>(), shares=new ArrayList<>();
                for(var entry:entries) {
                    BigDecimal investment=parseAmount(value(entry.invested()));
                    investments.add(investment);total=total.add(investment);
                    if(custom.isChecked()){
                        BigDecimal pct=parseAmount(value(entry.percent()));
                        if(pct.compareTo(BigDecimal.valueOf(100))>0)throw new IllegalArgumentException("Each share must be 100% or less.");
                        shares.add(pct);pctTotal=pctTotal.add(pct);
                    }
                }
                if(custom.isChecked() && pctTotal.compareTo(BigDecimal.valueOf(100))!=0)
                    throw new IllegalArgumentException("Custom shares must add up to 100%.");
                if(!custom.isChecked() && total.signum()==0)
                    throw new IllegalArgumentException("Enter at least one investment.");
                BigDecimal profit=finalAmount.subtract(total), remaining=profit;
                String unit=currency.getSelectedItem().toString();
                List<String> lines=new ArrayList<>();
                lines.add("Profit or loss: "+unit+" "+format(profit.doubleValue()));
                for(int i=0;i<entries.size();i++){
                    BigDecimal share=custom.isChecked()?shares.get(i).movePointLeft(2):
                        investments.get(i).divide(total,12,java.math.RoundingMode.HALF_UP);
                    BigDecimal contribution=i==entries.size()-1?remaining:
                        profit.multiply(share).setScale(2,java.math.RoundingMode.HALF_UP);
                    remaining=remaining.subtract(contribution);
                    lines.add(value(entries.get(i).name())+"  "+unit+" "+format(investments.get(i).add(contribution).doubleValue()));
                }
                result.setText(String.join("\n",lines));
            } catch(IllegalArgumentException invalid){result.setText(invalid.getMessage());}
        }),10);
        add(body,result,12);
    }

    private void sampleData() {
        demo=true;
        for(Tab tab:Tab.values())samples.put(tab,new ArrayList<>());
        try {
            samples.get(Tab.CLIENTS).add(new WorkspaceApi.Record("client",fields(Tab.CLIENTS,"Northline Studio","studio@example.com","Northline")));
            samples.get(Tab.STOCK).add(new WorkspaceApi.Record("stock",fields(Tab.STOCK,"Desk organizer","24.00","18")));
            samples.get(Tab.EXPENSES).add(new WorkspaceApi.Record("expense",fields(Tab.EXPENSES,"Office supplies","42.50","Operations")));
            samples.get(Tab.INVOICES).add(new WorkspaceApi.Record("invoice",fields(Tab.INVOICES,"Northline Studio","350.00","CAD")
                .put("invoiceNumber",WorkspaceApi.stringValue("INV-1001")).put("status",WorkspaceApi.stringValue("paid"))));
            String[] demoTotals={"240","430","190","325","160","120","85"};
            for(int i=0;i<demoTotals.length;i++){
                LocalDate date=LocalDate.now().minusMonths(i<5?i+1:i==5?0:2);
                samples.get(Tab.INVOICES).add(new WorkspaceApi.Record("demo-"+i,
                        fields(Tab.INVOICES,"Northline Studio",demoTotals[i],"CAD")
                        .put("invoiceNumber",WorkspaceApi.stringValue("INV-"+(1002+i)))
                        .put("issueDate",WorkspaceApi.stringValue(date.toString()))
                        .put("dueDate",WorkspaceApi.stringValue(date.plusDays(30).toString()))
                        .put("status",WorkspaceApi.stringValue(i<5?"paid":i==5?"sent":"overdue"))));
            }
            samples.get(Tab.EXPENSES).add(new WorkspaceApi.Record("delivery",fields(Tab.EXPENSES,"Courier","19.75","Shipping")));
            samples.get(Tab.EXPENSES).add(new WorkspaceApi.Record("tools",fields(Tab.EXPENSES,"Design tools","68.00","Software")));
            for(var expense:samples.get(Tab.EXPENSES))expense.fields.put("currency",WorkspaceApi.stringValue("CAD"));
            samples.get(Tab.NOTES).add(new WorkspaceApi.Record("note",fields(Tab.NOTES,"Launch checklist","Confirm inventory and invoice schedule","")));
            samples.get(Tab.PROJECTS).add(new WorkspaceApi.Record("project",fields(Tab.PROJECTS,"Store launch","Prepare the storefront for spring","2500")));
            samples.get(Tab.CONTACTS).add(new WorkspaceApi.Record("contact",fields(Tab.CONTACTS,"Maya Chen","maya@example.com","Northline Studio")));
            samples.get(Tab.DEALS).add(new WorkspaceApi.Record("deal",fields(Tab.DEALS,"Spring order","1200","")));
            samples.get(Tab.ORDERS).add(new WorkspaceApi.Record("order",new JSONObject()
                .put("orderNumber",WorkspaceApi.stringValue("ORD-1001")).put("status",WorkspaceApi.stringValue("processing"))
                .put("customerName",WorkspaceApi.stringValue("Northline Studio")).put("total",WorkspaceApi.numberValue(180))));
            samples.get(Tab.POS).add(new WorkspaceApi.Record("sale",new JSONObject()
                .put("transactionNumber",WorkspaceApi.stringValue("POS-1001")).put("status",WorkspaceApi.stringValue("completed"))
                .put("paymentMethod",WorkspaceApi.stringValue("cash")).put("total",WorkspaceApi.numberValue(48))));
            samples.get(Tab.NOTIFICATIONS).add(new WorkspaceApi.Record("alert",new JSONObject()
                .put("title",WorkspaceApi.stringValue("Order received")).put("body",WorkspaceApi.stringValue("Order ORD-1001 is ready to review."))));
        } catch(Exception failure){ throw new IllegalStateException(failure); }
        finally {demo=false;}
    }
    private String friendly(Exception failure) {
        if(failure instanceof WorkspaceApi.Failure f) {
            return switch(f.getMessage()) {
                case "EMAIL_NOT_FOUND","INVALID_PASSWORD","INVALID_LOGIN_CREDENTIALS" -> "Check your email address and password.";
                case "USER_DISABLED" -> "This account is disabled.";
                case "TOO_MANY_ATTEMPTS_TRY_LATER" -> "Too many attempts. Wait a little and try again.";
                case "Missing or insufficient permissions." -> "Your account does not have access to this data.";
                default -> f.getMessage().length()<=180?f.getMessage():"Could not complete the request.";
            };
        }
        if(failure instanceof java.io.IOException) return "Could not reach BizFlow. Check your connection and try again.";
        return "Could not complete the request. Try again.";
    }
}
