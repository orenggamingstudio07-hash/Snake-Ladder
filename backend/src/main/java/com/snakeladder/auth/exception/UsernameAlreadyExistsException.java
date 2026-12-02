package com.snakeladder.auth.exception;

public class UsernameAlreadyExistsException extends AuthException {
    public UsernameAlreadyExistsException(String username) {
        super("Username '" + username + "' is already taken");
    }
}

