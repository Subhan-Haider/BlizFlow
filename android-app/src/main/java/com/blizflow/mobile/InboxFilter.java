package com.blizflow.mobile;

enum InboxFilter {
    INBOX("Inbox"), UNREAD("Unread"), READ("Read"), ARCHIVED("Archived");

    final String label;

    InboxFilter(String label) { this.label=label; }

    boolean matches(boolean read,boolean archived) {
        return switch(this) {
            case INBOX -> !archived;
            case UNREAD -> !archived && !read;
            case READ -> !archived && read;
            case ARCHIVED -> archived;
        };
    }
}
