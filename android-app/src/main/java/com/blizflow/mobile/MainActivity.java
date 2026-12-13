package com.blizflow.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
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
    private static final int PAPER = Color.rgb(242,246,243), INK = Color.rgb(16,38,31);
    private static final int MOSS = Color.rgb(53,80,69), GREEN = Color.rgb(17,90,69);
    private static final int PALE = Color.rgb(222,239,229), LINE = Color.rgb(216,228,220);
    private enum Tab {
        HOME("Home", "", "⌂"), INVOICES("Invoices", "invoices", "▤"),
        CLIENTS("Clients", "clients", "◎"), STOCK("Stock", "inventory", "▧"),
        EXPENSES("Expenses", "expenses", "◈");
        final String label, collection, icon;
        Tab(String label, String collection, String icon) {
            this.label=label; this.collection=collection; this.icon=icon;
        }
    }
    private final WorkspaceApi api = new WorkspaceApi();
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Map<Tab,List<WorkspaceApi.Record>> cache = new EnumMap<>(Tab.class);
    private final Map<Tab,List<WorkspaceApi.Record>> samples = new EnumMap<>(Tab.class);
    private SessionVault vault;
    private WorkspaceApi.Session session;
    private LinearLayout root, body, rows;
    private TextView notice;
    private boolean demo, remember = true;
    private int generation;
    private Tab current = Tab.HOME;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        vault = new SessionVault(this);
        sampleData();
        frame();
        add(body,text("BlizFlow",32,INK,true),20);
        add(body,text("Opening your workspace…",15,MOSS,false),8);
        runTask(() -> {
            WorkspaceApi.Session savedSession = vault.read();
            if (savedSession == null) return () -> signIn("", "");
            WorkspaceApi.Challenge access = api.loadAccess(savedSession);
            return () -> open(savedSession,access);
        }, failure -> signIn("", "Could not restore your session. Sign in again to continue."));
    }

    @Override protected void onDestroy() {
        generation++;
        worker.shutdownNow();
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
        bg.setColor(fill); bg.setCornerRadius(dp(14));
        if (stroke != 0) bg.setStroke(dp(1),stroke);
        return bg;
    }
    private TextView text(String value,int size,int color,boolean bold) {
        TextView t=new TextView(this); t.setText(value); t.setTextSize(size); t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return t;
    }
    private void add(LinearLayout parent,View view,int margin) {
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2); p.topMargin=dp(margin); parent.addView(view,p);
    }
    private LinearLayout card(int color) {
        LinearLayout panel=vbox(); panel.setPadding(dp(16),dp(15),dp(16),dp(15));
        panel.setBackground(shape(color,color==Color.WHITE ? LINE:0)); return panel;
    }
    private Button button(String label,boolean primary,Runnable tap) {
        Button b=new Button(this); b.setText(label); b.setAllCaps(false);
        b.setLayoutParams(new LinearLayout.LayoutParams(-1,-2));
        b.setTextColor(primary ? Color.WHITE:INK); b.setTextSize(15); b.setMinHeight(dp(48));
        b.setPadding(dp(12),dp(8),dp(12),dp(8)); b.setBackground(shape(primary ? GREEN:Color.WHITE,primary ? 0:LINE));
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

    private void frame() {
        FrameLayout window=new FrameLayout(this);
        window.setBackgroundColor(PAPER);
        window.setLayoutParams(new ViewGroup.LayoutParams(-1,-1));
        window.setOnApplyWindowInsetsListener((v,insets)->{
            int top=0, bottom=0;
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                var b=insets.getInsets(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                top=b.top; bottom=b.bottom;
            } else {
                top=insets.getSystemWindowInsetTop(); bottom=insets.getSystemWindowInsetBottom();
            }
            v.setPadding(0, top, 0, bottom);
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
        body.setPadding(dp(20),dp(16),dp(20),dp(23));

        scroll.addView(body, new FrameLayout.LayoutParams(-1, -2));
        root.addView(scroll, new LinearLayout.LayoutParams(-1,0,1.0f));
    }

    private void signIn(String address,String message) {
        generation++; demo=false; session=null; cache.clear(); frame();
        body.setFocusable(true);
        body.setFocusableInTouchMode(true);

        LinearLayout hero=card(Color.rgb(15,58,45));
        add(hero,text("BlizFlow",32,Color.WHITE,true),0);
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

        Button reset=button("Reset password",false,()->{
            String mail=value(email);
            if (!Patterns.EMAIL_ADDRESS.matcher(mail).matches()) {
                status.setText("Enter your email address first.");
                if (status.getParent() == null) add(body,status,6);
                return;
            }
            status.setText("Requesting a reset…");
            if (status.getParent() == null) add(body,status,6);
            runTask(()->{
                api.resetPassword(mail);
                return ()->status.setText("Check your email for a reset link.");
            },error->status.setText(friendly(error)));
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
        session=account;
        if (!access.ready) { challenge(access.method); return; }
        if (remember) worker.execute(()->{try {vault.write(account);} catch (Exception ignored) {}});
        else worker.execute(vault::clear);
        current=Tab.HOME; workspace();
    }

    private void challenge(String method) {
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
            runTask(()->{WorkspaceApi.Challenge result=api.verifyCode(account,entered);return ()->open(account,result);},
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

    private void signOut() { worker.execute(vault::clear); signIn("", ""); }
    private boolean allowed(Tab tab) { return tab==Tab.HOME || demo || session != null && api.canRead(session,tab.collection); }
    private void select(Tab next) { if (current!=next) {generation++;current=next;workspace();} }
    private void workspace() {
        frame();
        LinearLayout header=new LinearLayout(this); header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(20),dp(6),dp(20),dp(6));
        header.addView(text("BlizFlow",21,INK,true),new LinearLayout.LayoutParams(0,-2,1));
        header.addView(button(demo ? "Exit demo" : "Account",false,()->{
            if (demo) {signIn("", "");return;}
            new AlertDialog.Builder(this).setTitle("Workspace account")
                .setMessage(session.email).setNegativeButton("Close",null)
                .setPositiveButton("Sign out",(d,w)->signOut()).show();
        }),new LinearLayout.LayoutParams(-2,-2));
        root.addView(header,0,new LinearLayout.LayoutParams(-1,-2));
        if (current==Tab.HOME) home(); else collection(current);
        LinearLayout navigation=new LinearLayout(this); navigation.setBackgroundColor(Color.WHITE);
        navigation.setPadding(dp(5),dp(5),dp(5),dp(4));
        for (Tab t:Tab.values()) if (allowed(t)) {
            LinearLayout target=vbox(); target.setGravity(Gravity.CENTER);target.setMinimumHeight(dp(55));
            target.setBackground(shape(t==current ? PALE:Color.WHITE,0));
            target.addView(text(t.icon,18,GREEN,true)); target.addView(text(t.label,11,INK,true));
            target.setContentDescription(t.label);target.setSelected(t==current);target.setFocusable(true);
            target.setOnClickListener(v->select(t));
            navigation.addView(target,new LinearLayout.LayoutParams(0,-2,1));
        }
        root.addView(navigation,new LinearLayout.LayoutParams(-1,-2));
    }

    private void home() {
        LinearLayout hero=card(Color.rgb(15,58,45));
        add(hero,text(demo ? "Demo workspace" : "Workspace overview",14,PALE,true),0);
        add(hero,text(demo ? "Good to see you" : "Hello, "+WorkspaceApi.displayName(session),25,Color.WHITE,true),6);
        add(hero,text(demo ? "Sample data. Your account is disconnected." : "Manage your business records from your phone.",14,PALE,false),7);
        add(body,hero,4); add(body,text("Workspace",23,INK,true),24);
        for (Tab tab:Tab.values()) {
            if (tab==Tab.HOME || !allowed(tab)) continue;
            LinearLayout tile=card(Color.WHITE);
            add(tile,text(tab.icon+"   "+tab.label,18,INK,true),0);
            add(tile,text(switch(tab) {
                case INVOICES -> "View invoices and create drafts";
                case CLIENTS -> "View and add contacts";
                case STOCK -> "Check quantities and add stock";
                case EXPENSES -> "Review and log expenses";
                default -> "";
            },14,MOSS,false),5);
            tile.setOnClickListener(v->select(tab));tile.setFocusable(true);add(body,tile,9);
        }
    }

    private void collection(Tab tab) {
        add(body,text(tab==Tab.STOCK ? "Inventory" : tab.label,29,INK,true),0);
        add(body,text(demo ? "Sample records" : "Latest 50 records",14,MOSS,false),4);
        EditText query=field("Search this list",InputType.TYPE_CLASS_TEXT);
        add(body,query,12);
        LinearLayout actions=new LinearLayout(this);
        if (demo || !WorkspaceApi.isStaff(session))
            actions.addView(button("Add "+singular(tab),true,()->editor(tab)),new LinearLayout.LayoutParams(0,-2,1));
        if (!demo) {
            LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,-2,1);p.leftMargin=dp(8);
            actions.addView(button("Refresh",false,()->load(tab,query)),p);
        }
        add(body,actions,10);
        notice=text("",14,MOSS,false); notice.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(body,notice,9);
        rows=vbox();add(body,rows,1);
        query.addTextChangedListener(new TextWatcher(){
            @Override public void beforeTextChanged(CharSequence s,int a,int c,int f){}
            @Override public void afterTextChanged(Editable e){}
            @Override public void onTextChanged(CharSequence s,int a,int b,int c){
                var records=(demo?samples:cache).get(tab);
                if(records!=null)render(tab,records,s.toString());
            }
        });
        var data=(demo?samples:cache).get(tab);
        if(data!=null)render(tab,data,"");else load(tab,query);
    }

    private void load(Tab tab,EditText query) {
        WorkspaceApi.Session account=session;
        generation++;
        notice.setText("Loading "+tab.label.toLowerCase(Locale.ROOT)+"…");
        runTask(()->{
            var data=api.list(account,tab.collection);
            return ()->{cache.put(tab,data);render(tab,data,value(query));};
        },error->notice.setText(friendly(error)));
    }

    private void render(Tab tab,List<WorkspaceApi.Record> data,String search) {
        rows.removeAllViews(); int count=0; String q=search.trim().toLowerCase(Locale.ROOT);
        for (WorkspaceApi.Record r:data) {
            String title=r.value(switch(tab){case INVOICES->"invoiceNumber";case EXPENSES->"description";default->"name";});
            if(title.trim().isEmpty())title="Untitled "+singular(tab);
            String subtitle=switch(tab) {
                case INVOICES -> join(r.value("clientName"),r.value("currency")+" "+format(r.number("total")),r.value("status"));
                case CLIENTS -> join(r.value("company"),r.value("email"));
                case EXPENSES -> join(r.value("category"),format(r.number("amount")),r.value("status"));
                case STOCK -> join((long)r.number("quantity")+" in stock",r.value("sku"),format(r.number("price")));
                default -> "";
            };
            if (!(title+" "+subtitle).toLowerCase(Locale.ROOT).contains(q)) continue;
            count++;
            LinearLayout tile=card(Color.WHITE);add(tile,text(title,16,INK,true),0);
            if(!subtitle.trim().isEmpty())add(tile,text(subtitle,14,MOSS,false),4);
            String displayTitle=title;
            tile.setOnClickListener(v->{
                List<String> lines=new ArrayList<>();
                lines.add(subtitle);
                for(String key:switch(tab) {
                    case CLIENTS->new String[]{"phone","address","notes"};
                    case INVOICES->new String[]{"issueDate","dueDate","customerEmail","notes"};
                    case STOCK->new String[]{"category","description"};
                    default->new String[]{"date","notes"};
                }) {String detail=r.value(key);if(!detail.trim().isEmpty())lines.add(detail);}
                new AlertDialog.Builder(this).setTitle(displayTitle).setMessage(String.join("\n\n",lines))
                  .setPositiveButton("Done",null).show();
            });
            tile.setFocusable(true);add(rows,tile,8);
        }
        notice.setText(count==0 ? (q.isEmpty()?"No records here yet.":"No matching records.") :
            count+(count==1?" record":" records"));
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
        return switch(tab){case INVOICES->"invoice";case CLIENTS->"client";case STOCK->"item";case EXPENSES->"expense";default->"record";};
    }

    private void editor(Tab tab) {
        LinearLayout form=vbox();form.setPadding(dp(18),0,dp(18),dp(12));
        boolean client=tab==Tab.CLIENTS, inventory=tab==Tab.STOCK;
        EditText name=field("",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        EditText value=field(client?"name@example.com":"0.00",client?
            InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS:
            InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText extra=field("",inventory?InputType.TYPE_CLASS_NUMBER:InputType.TYPE_CLASS_TEXT);
        if(tab==Tab.INVOICES)extra.setText("USD");
        labeled(form,tab==Tab.INVOICES?"Client name":tab==Tab.EXPENSES?"Description":"Name",name);
        labeled(form,client?"Email address":inventory?"Unit price":"Amount",value);
        labeled(form,switch(tab){case CLIENTS->"Company (optional)";case STOCK->"Quantity";case EXPENSES->"Category";default->"Currency";},extra);
        TextView error=text("",14,MOSS,false);add(form,error,8);
        ScrollView scroll=new ScrollView(this);scroll.addView(form,new FrameLayout.LayoutParams(-1,-2));
        AlertDialog dialog=new AlertDialog.Builder(this)
            .setTitle(tab==Tab.INVOICES?"New invoice draft":"Add "+singular(tab))
            .setView(scroll).setNegativeButton("Cancel",null).setPositiveButton("Save",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(save->{
            JSONObject payload;
            try {payload=fields(tab,value(name),value(value),value(extra));}
            catch(Exception failure){error.setText(failure.getMessage());return;}
            if(demo){
                samples.get(tab).add(0,new WorkspaceApi.Record(UUID.randomUUID().toString(),payload));
                dialog.dismiss();workspace();return;
            }
            save.setEnabled(false);dialog.setCancelable(false);dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(false);
            error.setText("Saving…");WorkspaceApi.Session account=session;
            runTask(()->{api.save(account,tab.collection,payload);return ()->{cache.remove(tab);dialog.dismiss();workspace();};},
                failure->{save.setEnabled(true);dialog.setCancelable(true);dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(true);error.setText(friendly(failure));});
        }));
        dialog.show();
    }
    private JSONObject fields(Tab tab,String name,String amount,String extra) throws Exception {
        if(name.trim().isEmpty()||name.length()>200||extra.length()>200)
            throw new IllegalArgumentException("Enter a name or description under 200 characters.");
        JSONObject f=new JSONObject();
        if(tab==Tab.CLIENTS) {
            if(!Patterns.EMAIL_ADDRESS.matcher(amount).matches()) throw new IllegalArgumentException("Enter a valid email address.");
            return f.put("name",WorkspaceApi.stringValue(name)).put("email",WorkspaceApi.stringValue(amount))
                .put("company",WorkspaceApi.stringValue(extra));
        }
        BigDecimal decimal;
        try {
            decimal=new BigDecimal(amount);
            if(decimal.signum()<0||decimal.scale()>2||decimal.compareTo(new BigDecimal("100000000"))>=0)throw new NumberFormatException();
        } catch(NumberFormatException invalid) {
            throw new IllegalArgumentException("Enter a nonnegative amount with up to two decimal places.");
        }
        double money=decimal.doubleValue();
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
    private void sampleData() {
        demo=true;
        for(Tab tab:Tab.values())samples.put(tab,new ArrayList<>());
        try {
            samples.get(Tab.CLIENTS).add(new WorkspaceApi.Record("client",fields(Tab.CLIENTS,"Northline Studio","studio@example.com","Northline")));
            samples.get(Tab.STOCK).add(new WorkspaceApi.Record("stock",fields(Tab.STOCK,"Desk organizer","24.00","18")));
            samples.get(Tab.EXPENSES).add(new WorkspaceApi.Record("expense",fields(Tab.EXPENSES,"Office supplies","42.50","Operations")));
            samples.get(Tab.INVOICES).add(new WorkspaceApi.Record("invoice",fields(Tab.INVOICES,"Northline Studio","350.00","CAD")
                .put("invoiceNumber",WorkspaceApi.stringValue("INV-1001")).put("status",WorkspaceApi.stringValue("paid"))));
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
        if(failure instanceof java.io.IOException) return "Could not reach BlizFlow. Check your connection and try again.";
        return "Could not complete the request. Try again.";
    }
}
