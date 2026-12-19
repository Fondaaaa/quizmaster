package com.fonda.quizmaster.web;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.server.context.WebServerInitializedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class StartupUrlLogger {

    private static final Logger log = LoggerFactory.getLogger(StartupUrlLogger.class);

    @EventListener
    public void onWebServerInitialized(WebServerInitializedEvent event) {
        int port = event.getWebServer().getPort();
        log.info("{}", formatBanner(port, findLanIpv4Addresses()));
    }

    static String formatBanner(int port, List<String> lanAddresses) {
        var message = new StringBuilder();
        message.append("\n\n  Quizmaster is running:\n");
        message.append("    -> Local:    http://localhost:").append(port).append("/master\n");
        if (lanAddresses.isEmpty()) {
            message.append("    -> Network:  (no LAN address detected)\n");
        } else {
            for (String ip : lanAddresses) {
                message.append("    -> Network:  http://").append(ip).append(":").append(port).append("/play\n");
            }
        }
        return message.toString();
    }

    static List<String> findLanIpv4Addresses() {
        List<String> addresses = new ArrayList<>();
        try {
            for (NetworkInterface iface : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!iface.isUp() || iface.isLoopback() || iface.isVirtual()) {
                    continue;
                }
                for (InetAddress addr : Collections.list(iface.getInetAddresses())) {
                    if (addr instanceof Inet4Address && !addr.isLoopbackAddress() && !addr.isLinkLocalAddress()) {
                        addresses.add(addr.getHostAddress());
                    }
                }
            }
        } catch (SocketException ex) {
            log.debug("Could not enumerate network interfaces", ex);
        }
        return List.copyOf(addresses);
    }
}
