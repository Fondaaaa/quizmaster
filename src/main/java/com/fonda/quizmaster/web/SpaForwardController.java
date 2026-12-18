package com.fonda.quizmaster.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaForwardController {

    @GetMapping({"/", "/play", "/play/{*path}", "/master", "/master/{*path}"})
    public String forwardToIndex() {
        return "forward:/index.html";
    }
}
