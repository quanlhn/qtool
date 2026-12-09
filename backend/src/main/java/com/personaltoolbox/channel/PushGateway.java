package com.personaltoolbox.channel;

import java.util.Map;

/** FCM HTTP v1 port; tests swap in a fake (research R1/R7). */
public interface PushGateway {
    boolean configured();

    /** Data-only web push; GONE means Firebase no longer accepts the token. */
    Delivery send(String token, Map<String, String> data);

    ChannelDtos.PushConfig webConfig();
}
