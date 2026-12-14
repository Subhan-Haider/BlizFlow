package com.blizflow.mobile;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

final class WorkspaceSearch {
    private static final Pattern ACCENTS=Pattern.compile("\\p{M}+");
    private static final Pattern SEPARATORS=Pattern.compile("[^\\p{L}\\p{N}]+");
    private final String query;
    private final String[] words;

    WorkspaceSearch(String input) {
        query=normalize(input);
        words=query.isEmpty()?new String[0]:query.split(" ");
    }

    boolean ready() { return query.length()>=2; }

    int score(String title,String details) {
        if(!ready())return -1;
        String normalizedTitle=normalize(title);
        String all=normalizedTitle+" "+normalize(details);
        if(words.length==1 && normalizedTitle.replace(" ","").equals(query))return 300;
        for(String word:words) if(!all.contains(word))return -1;
        if(normalizedTitle.equals(query))return 300;
        if(normalizedTitle.startsWith(query))return 240;
        if(normalizedTitle.contains(query))return 180;
        int titleHits=0;
        for(String word:words)if(normalizedTitle.contains(word))titleHits++;
        return 60+titleHits*10+(all.contains(query)?5:0);
    }

    private static String normalize(String value) {
        String lower=Normalizer.normalize(value,Normalizer.Form.NFKD).toLowerCase(Locale.ROOT);
        return SEPARATORS.matcher(ACCENTS.matcher(lower).replaceAll("")).replaceAll(" ").trim();
    }
}
