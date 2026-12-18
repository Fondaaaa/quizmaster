package com.fonda.quizmaster.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.InetSocketAddress;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;

class RoleResolverTest {

    private final RoleResolver resolver = new RoleResolver();

    @ParameterizedTest
    @ValueSource(strings = {"127.0.0.1", "::1", "0:0:0:0:0:0:0:1"})
    void loopbackAddressesResolveToMaster(String addr) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(addr);

        assertThat(resolver.resolve(request)).isEqualTo(Role.MASTER);
    }

    @ParameterizedTest
    @ValueSource(strings = {"192.168.1.42", "8.8.8.8"})
    void nonLoopbackAddressesResolveToPlayer(String addr) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(addr);

        assertThat(resolver.resolve(request)).isEqualTo(Role.PLAYER);
    }

    @Test
    void ignoresXForwardedForHeader() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("192.168.1.42");
        request.addHeader("X-Forwarded-For", "127.0.0.1");

        assertThat(resolver.resolve(request)).isEqualTo(Role.PLAYER);
    }

    @Test
    void resolvesInetSocketAddresses() {
        assertThat(resolver.resolve(new InetSocketAddress("127.0.0.1", 50000))).isEqualTo(Role.MASTER);
        assertThat(resolver.resolve(new InetSocketAddress("::1", 50000))).isEqualTo(Role.MASTER);
        assertThat(resolver.resolve(new InetSocketAddress("192.168.1.42", 50000))).isEqualTo(Role.PLAYER);
        assertThat(resolver.resolve((InetSocketAddress) null)).isEqualTo(Role.PLAYER);
    }
}
