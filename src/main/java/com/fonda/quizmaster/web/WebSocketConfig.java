package com.fonda.quizmaster.web;

import com.fonda.quizmaster.security.Role;
import com.fonda.quizmaster.security.RoleResolver;
import java.util.Map;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.server.HandshakeInterceptor;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    static final String SESSION_ROLE_ATTR = "quizmaster.role";

    private final RoleResolver roleResolver;

    public WebSocketConfig(RoleResolver roleResolver) {
        this.roleResolver = roleResolver;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .addInterceptors(roleHandshakeInterceptor());
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(roleChannelInterceptor());
    }

    HandshakeInterceptor roleHandshakeInterceptor() {
        return new HandshakeInterceptor() {
            @Override
            public boolean beforeHandshake(
                    ServerHttpRequest request,
                    ServerHttpResponse response,
                    WebSocketHandler wsHandler,
                    Map<String, Object> attributes) {
                Role role = (request instanceof ServletServerHttpRequest servletRequest)
                        ? roleResolver.resolve(servletRequest.getServletRequest())
                        : roleResolver.resolve(request.getRemoteAddress());
                attributes.put(SESSION_ROLE_ATTR, role);
                return true;
            }

            @Override
            public void afterHandshake(
                    ServerHttpRequest request,
                    ServerHttpResponse response,
                    WebSocketHandler wsHandler,
                    Exception exception) {
                // no-op
            }
        };
    }

    ChannelInterceptor roleChannelInterceptor() {
        return new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor =
                        MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor == null) {
                    return message;
                }
                StompCommand command = accessor.getCommand();
                String destination = accessor.getDestination();
                if (command == StompCommand.SUBSCRIBE && isMasterTopic(destination)) {
                    requireMaster(accessor, message, destination);
                } else if (command == StompCommand.SEND && isMasterCommand(destination)) {
                    requireMaster(accessor, message, destination);
                }
                return message;
            }
        };
    }

    private static void requireMaster(StompHeaderAccessor accessor, Message<?> message, String destination) {
        Map<String, Object> attrs = accessor.getSessionAttributes();
        Object attr = attrs != null ? attrs.get(SESSION_ROLE_ATTR) : null;
        if (attr != Role.MASTER) {
            throw new MessageDeliveryException(message, "Master role required for " + destination);
        }
    }

    private static boolean isMasterTopic(String destination) {
        return destination != null
                && destination.startsWith("/topic/games/")
                && (destination.endsWith("/master") || destination.contains("/master/"));
    }

    private static boolean isMasterCommand(String destination) {
        return destination != null
                && (destination.equals("/app/master") || destination.startsWith("/app/master/"));
    }
}
