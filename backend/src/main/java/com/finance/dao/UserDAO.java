package com.finance.dao;

import com.finance.model.User;
import com.finance.util.DatabaseConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

public class UserDAO {

    public void addUser(User user) {

        String sql = "INSERT INTO users(name, email, password) VALUES (?, ?, ?)";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)
        ) {

            statement.setString(1, user.getName());
            statement.setString(2, user.getEmail());
            statement.setString(3, user.getPassword());

            statement.executeUpdate();

            try (ResultSet generatedKeys = statement.getGeneratedKeys()) {
                if (generatedKeys.next()) {
                    user.setId(generatedKeys.getInt(1));
                    addDefaultCategories(connection, user.getId());
                }
            }

        } catch (SQLException e) {
            throw new IllegalStateException("Could not add user", e);
        }
    }

    public List<User> getAllUsers() {

        List<User> users = new ArrayList<>();

        String sql = "SELECT * FROM users";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql);
                ResultSet resultSet = statement.executeQuery()
        ) {

            while (resultSet.next()) {

                User user = new User();

                user.setId(resultSet.getInt("id"));
                user.setName(resultSet.getString("name"));
                user.setEmail(resultSet.getString("email"));
                user.setPassword(resultSet.getString("password"));

                users.add(user);
            }

        } catch (SQLException e) {
            throw new IllegalStateException("Could not load users", e);
        }

        return users;
    }

    public User findByEmail(String email) {

        String sql = "SELECT * FROM users WHERE email = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setString(1, email);

            try (ResultSet resultSet = statement.executeQuery()) {
                if (resultSet.next()) {
                    return mapUser(resultSet);
                }
            }

        } catch (SQLException e) {
            throw new IllegalStateException("Could not find user by email", e);
        }

        return null;
    }

    public User findByEmailAndPassword(String email, String password) {

        String sql = "SELECT * FROM users WHERE email = ? AND password = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setString(1, email);
            statement.setString(2, password);

            try (ResultSet resultSet = statement.executeQuery()) {
                if (resultSet.next()) {
                    return mapUser(resultSet);
                }
            }

        } catch (SQLException e) {
            throw new IllegalStateException("Could not find user by email and password", e);
        }

        return null;
    }

    private User mapUser(ResultSet resultSet) throws SQLException {

        User user = new User();

        user.setId(resultSet.getInt("id"));
        user.setName(resultSet.getString("name"));
        user.setEmail(resultSet.getString("email"));
        user.setPassword(resultSet.getString("password"));

        return user;
    }

    private void addDefaultCategories(Connection connection, int userId) throws SQLException {

        String sql = "INSERT INTO categories(user_id, name, type) VALUES (?, ?, ?)";
        String[][] categories = {
                {"Salary", "INCOME"},
                {"Food", "EXPENSE"},
                {"Rent", "EXPENSE"},
                {"Transport", "EXPENSE"},
                {"Entertainment", "EXPENSE"},
                {"Subscriptions", "EXPENSE"}
        };

        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            for (String[] category : categories) {
                statement.setInt(1, userId);
                statement.setString(2, category[0]);
                statement.setString(3, category[1]);
                statement.addBatch();
            }

            statement.executeBatch();
        }
    }
}
