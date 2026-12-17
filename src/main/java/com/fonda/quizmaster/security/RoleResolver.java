package com.fonda.quizmaster.security;

import jakarta.servlet.http.HttpServletRequest;
import java.net.InetAddress;
import java.net.UnknownHostException;
import org.springframework.stereotype.Component;

@Component
public class RoleResolver {

    public Role resolve(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr();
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
