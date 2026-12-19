package com.fonda.quizmaster.web;

import com.fonda.quizmaster.security.Role;
import com.fonda.quizmaster.security.RoleResolver;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaForwardController {

    private final RoleResolver roleResolver;

    public SpaForwardController(RoleResolver roleResolver) {
        this.roleResolver = roleResolver;
    }

    @GetMapping("/")
    public String redirectRoot(HttpServletRequest request) {
        return roleResolver.resolve(request) == Role.MASTER
                ? "redirect:/master"
                : "redirect:/play";
    }

    @GetMapping({"/play", "/play/{*path}", "/master", "/master/{*path}"})
    public String forwardToIndex() {
        return "forward:/index.html";
    }
}
