package com.finance.web;

import com.finance.dao.UserDAO;
import com.finance.model.User;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserDAO userDAO = new UserDAO();

    @PostMapping("/register")
    public String register(@RequestBody User user) {

        if (user.getEmail() == null || user.getEmail().isBlank()) {
            return "Email is required";
        }

        if (userDAO.findByEmail(user.getEmail()) != null) {
            return "Email already registered";
        }

        String passwordError = validatePassword(user.getPassword());
        if (passwordError != null) {
            return passwordError;
        }

        userDAO.addUser(user);

        return "User registered successfully";
    }

    @PostMapping("/login")
    public User login(@RequestBody User credentials) {

        if (credentials.getEmail() == null || credentials.getPassword() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email and password are required");
        }

        User user = userDAO.findByEmailAndPassword(credentials.getEmail(), credentials.getPassword());

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        user.setPassword(null);
        return user;
    }

    @PostMapping
    public String addUser(@RequestBody User user) {

        String passwordError = validatePassword(user.getPassword());
        if (passwordError != null) {
            return passwordError;
        }

        if (userDAO.findByEmail(user.getEmail()) != null) {
            return "Email already registered";
        }

        userDAO.addUser(user);

        return "User added successfully";
    }

    @GetMapping
    public List<User> getAllUsers() {

        List<User> users = userDAO.getAllUsers();
        users.forEach(user -> user.setPassword(null));
        return users;
    }

    private String validatePassword(String password) {

        if (password == null || password.length() < 5) {
            return "Password must have at least 5 characters";
        }

        if (!password.matches(".*\\d.*")) {
            return "Password must contain at least one number";
        }

        return null;
    }
}
