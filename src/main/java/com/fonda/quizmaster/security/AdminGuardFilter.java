package com.fonda.quizmaster.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class AdminGuardFilter extends OncePerRequestFilter {

    private static final String ADMIN_PREFIX = "/api/admin";
    private static final String MASTER_PREFIX = "/master";
    private static final String MEDIA_PREFIX = "/media";

    private final RoleResolver roleResolver;

    public AdminGuardFilter(RoleResolver roleResolver) {
        this.roleResolver = roleResolver;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !(matchesPrefix(path, ADMIN_PREFIX)
                || matchesPrefix(path, MASTER_PREFIX)
                || matchesPrefix(path, MEDIA_PREFIX));
    }

    private static boolean matchesPrefix(String path, String prefix) {
        return path.equals(prefix) || path.startsWith(prefix + "/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        if (roleResolver.resolve(request) != Role.MASTER) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        filterChain.doFilter(request, response);
    }
}
