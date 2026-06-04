package com.finance.dao;

import com.finance.model.Transaction;
import com.finance.util.DatabaseConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class TransactionDAO {

    public Transaction addTransaction(Transaction transaction) {

        String sql = "INSERT INTO transactions(user_id, category_id, type, amount, description, date, recurring, recurrence_frequency) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)
        ) {

            statement.setInt(1, transaction.getUserId());
            statement.setInt(2, transaction.getCategoryId());
            statement.setString(3, transaction.getType());
            statement.setDouble(4, transaction.getAmount());
            statement.setString(5, transaction.getDescription());
            statement.setDate(6, java.sql.Date.valueOf(transaction.getDate()));
            statement.setBoolean(7, transaction.isRecurring());
            statement.setString(8, transaction.isRecurring() ? transaction.getRecurrenceFrequency() : null);

            statement.executeUpdate();

            try (ResultSet generatedKeys = statement.getGeneratedKeys()) {
                if (generatedKeys.next()) {
                    transaction.setId(generatedKeys.getInt(1));
                }
            }

            return transaction;

        } catch (Exception e) {
            throw new RuntimeException("Failed to add transaction", e);
        }
    }

    public List<Transaction> getAllTransactions(int userId) {

        List<Transaction> transactions = new ArrayList<>();

        String sql = "SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC, id DESC";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setInt(1, userId);

            try (ResultSet resultSet = statement.executeQuery()) {
                while (resultSet.next()) {
                    transactions.add(mapTransaction(resultSet));
                }
            }

        } catch (Exception e) {
            throw new RuntimeException("Failed to load transactions", e);
        }

        return transactions;
    }

    public List<Transaction> getFilteredTransactions(int userId, String search, String type, Integer categoryId, LocalDate dateFrom, LocalDate dateTo, Double amountMin, Double amountMax) {

        List<Transaction> transactions = new ArrayList<>();
        List<Object> parameters = new ArrayList<>();
        StringBuilder sql = new StringBuilder("SELECT * FROM transactions WHERE user_id = ?");
        parameters.add(userId);

        if (search != null && !search.isBlank()) {
            sql.append(" AND LOWER(description) LIKE ?");
            parameters.add("%" + search.toLowerCase() + "%");
        }

        if (type != null && !type.isBlank()) {
            sql.append(" AND type = ?");
            parameters.add(type);
        }

        if (categoryId != null) {
            sql.append(" AND category_id = ?");
            parameters.add(categoryId);
        }

        if (dateFrom != null) {
            sql.append(" AND date >= ?");
            parameters.add(java.sql.Date.valueOf(dateFrom));
        }

        if (dateTo != null) {
            sql.append(" AND date <= ?");
            parameters.add(java.sql.Date.valueOf(dateTo));
        }

        if (amountMin != null) {
            sql.append(" AND amount >= ?");
            parameters.add(amountMin);
        }

        if (amountMax != null) {
            sql.append(" AND amount <= ?");
            parameters.add(amountMax);
        }

        sql.append(" ORDER BY date DESC, id DESC");

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql.toString())
        ) {

            for (int i = 0; i < parameters.size(); i++) {
                statement.setObject(i + 1, parameters.get(i));
            }

            try (ResultSet resultSet = statement.executeQuery()) {
                while (resultSet.next()) {
                    transactions.add(mapTransaction(resultSet));
                }
            }

        } catch (Exception e) {
            throw new RuntimeException("Failed to filter transactions", e);
        }

        return transactions;
    }

    public void updateTransaction(Transaction transaction) {

        String sql = "UPDATE transactions SET category_id = ?, type = ?, amount = ?, description = ?, date = ?, recurring = ?, recurrence_frequency = ? WHERE id = ? AND user_id = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setInt(1, transaction.getCategoryId());
            statement.setString(2, transaction.getType());
            statement.setDouble(3, transaction.getAmount());
            statement.setString(4, transaction.getDescription());
            statement.setDate(5, java.sql.Date.valueOf(transaction.getDate()));
            statement.setBoolean(6, transaction.isRecurring());
            statement.setString(7, transaction.isRecurring() ? transaction.getRecurrenceFrequency() : null);
            statement.setInt(8, transaction.getId());
            statement.setInt(9, transaction.getUserId());

            int updatedRows = statement.executeUpdate();
            if (updatedRows == 0) {
                throw new IllegalArgumentException("Transaction not found");
            }

        } catch (Exception e) {
            if (e instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e;
            }
            throw new RuntimeException("Failed to update transaction", e);
        }
    }

    public void deleteTransaction(int id, int userId) {

        String sql = "DELETE FROM transactions WHERE id = ? AND user_id = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setInt(1, id);
            statement.setInt(2, userId);
            int deletedRows = statement.executeUpdate();
            if (deletedRows == 0) {
                throw new IllegalArgumentException("Transaction not found");
            }

        } catch (Exception e) {
            if (e instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e;
            }
            throw new RuntimeException("Failed to delete transaction", e);
        }
    }

    private Transaction mapTransaction(ResultSet resultSet) throws SQLException {

        Transaction transaction = new Transaction();

        transaction.setId(resultSet.getInt("id"));
        transaction.setUserId(resultSet.getInt("user_id"));
        transaction.setCategoryId(resultSet.getInt("category_id"));
        transaction.setType(resultSet.getString("type"));
        transaction.setAmount(resultSet.getDouble("amount"));
        transaction.setDescription(resultSet.getString("description"));
        transaction.setDate(resultSet.getDate("date").toLocalDate());
        transaction.setRecurring(resultSet.getBoolean("recurring"));
        transaction.setRecurrenceFrequency(resultSet.getString("recurrence_frequency"));

        return transaction;
    }
}
