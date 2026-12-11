package com.vivu.notification.internal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/** Sends through SMTP when configured (Mailpit locally, SES/Resend in production), otherwise logs. */
@Component
class NotificationSender {

    private static final Logger log = LoggerFactory.getLogger(NotificationSender.class);

    private final ObjectProvider<JavaMailSender> mail;
    private final String from;

    NotificationSender(ObjectProvider<JavaMailSender> mail, @Value("${vivu.notification.from-address}") String from) {
        this.mail = mail;
        this.from = from;
    }

    void email(String to, String subject, String body) {
        JavaMailSender sender = mail.getIfAvailable();
        if (sender == null) {
            log.info("[email:log-only] to={} subject={}", to, subject);
            return;
        }
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(from);
        msg.setTo(to);
        msg.setSubject(subject);
        msg.setText(body);
        sender.send(msg); // an exception here makes the event publication retryable
    }
}
