package com.personaltoolbox.channel;

/** Outcome of one send. GONE: the recipient is permanently unreachable (bot blocked, token unregistered). */
public enum Delivery {
    SENT,
    FAILED,
    GONE
}
