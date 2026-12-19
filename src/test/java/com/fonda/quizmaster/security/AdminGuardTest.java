package com.fonda.quizmaster.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class AdminGuardTest {

    @Autowired MockMvc mvc;

    @Test
    void loopbackReachesAdminPath() throws Exception {
        int status = mvc.perform(get("/api/admin/quizzes").with(req -> {
                    req.setRemoteAddr("127.0.0.1");
                    return req;
                }))
                .andReturn()
                .getResponse()
                .getStatus();

        assertThat(status).isNotEqualTo(403);
    }

    @Test
    void lanAddressIsForbiddenOnAdminPath() throws Exception {
        mvc.perform(get("/api/admin/quizzes").with(req -> {
                    req.setRemoteAddr("192.168.1.50");
                    return req;
                }))
                .andExpect(status().isForbidden());
    }

    @Test
    void lanAddressIsForbiddenOnMediaPath() throws Exception {
        mvc.perform(get("/media/1").with(req -> {
                    req.setRemoteAddr("192.168.1.50");
                    return req;
                }))
                .andExpect(status().isForbidden());
    }

    @Test
    void lanAddressIsForbiddenOnMasterRoutes() throws Exception {
        mvc.perform(get("/master").with(req -> {
                    req.setRemoteAddr("192.168.1.50");
                    return req;
                }))
                .andExpect(status().isForbidden());

        mvc.perform(get("/master/games/1").with(req -> {
                    req.setRemoteAddr("192.168.1.50");
                    return req;
                }))
                .andExpect(status().isForbidden());
    }

    @Test
    void loopbackReachesMasterRoutesAndForwardsToSpa() throws Exception {
        mvc.perform(get("/master").with(req -> {
                    req.setRemoteAddr("127.0.0.1");
                    return req;
                }))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));

        mvc.perform(get("/master/games/1").with(req -> {
                    req.setRemoteAddr("127.0.0.1");
                    return req;
                }))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void nonAdminPlayRoutesForwardToSpa() throws Exception {
        mvc.perform(get("/play").with(req -> {
                    req.setRemoteAddr("192.168.1.50");
                    return req;
                }))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));

        mvc.perform(get("/play/1").with(req -> {
                    req.setRemoteAddr("192.168.1.50");
                    return req;
                }))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void rootRedirectsLoopbackToMasterAndLanToPlay() throws Exception {
        mvc.perform(get("/").with(req -> {
                    req.setRemoteAddr("127.0.0.1");
                    return req;
                }))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/master"));

        mvc.perform(get("/").with(req -> {
                    req.setRemoteAddr("192.168.1.50");
                    return req;
                }))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/play"));
    }
}
