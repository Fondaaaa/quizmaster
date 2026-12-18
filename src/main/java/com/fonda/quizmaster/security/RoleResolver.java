package com.fonda.quizmaster.security;

import jakarta.servlet.http.HttpServletRequest;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.UnknownHostException;
import org.springframework.stereotype.Component;

@Component
public class RoleResolver {

    public Role resolve(HttpServletRequest request) {
        return resolveAddress(request.getRemoteAddr());
    }

    public Role resolve(InetSocketAddress remoteAddress) {
        if (remoteAddress == null) {
            return Role.PLAYER;
        }
        InetAddress address = remoteAddress.getAddress();
        if (address != null) {
            return address.isLoopbackAddress() ? Role.MASTER : Role.PLAYER;
        }
        return resolveAddress(remoteAddress.getHostString());
    }

    public Role resolveAddress(String remoteAddr) {
        if (remoteAddr == null || remoteAddr.isBlank()) {
            return Role.PLAYER;
        }
        try {
            return InetAddress.getByName(remoteAddr).isLoopbackAddress() ? Role.MASTER : Role.PLAYER;
        } catch (UnknownHostException e) {
            return Role.PLAYER;
        }
    }
}
