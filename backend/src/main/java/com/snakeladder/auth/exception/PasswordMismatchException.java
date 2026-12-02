package com.snakeladder.auth.exception;

public class PasswordMismatchException extends AuthException {
    public PasswordMismatchException() {
        super("Password and confirm password do not match");
    }
}

