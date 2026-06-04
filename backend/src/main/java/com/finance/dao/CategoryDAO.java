package com.finance.dao;

import com.finance.model.Category;
import com.finance.util.DatabaseConnection;

import java.sql.Connection;
import java.sql.Statement;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;

public class CategoryDAO {

    public Category addCategory(Category category) {

        String sql = "INSERT INTO categories(user_id, name, type) VALUES (?, ?, ?)";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)
        ) {

            statement.setInt(1, category.getUserId());
            statement.setString(2, category.getName());
            statement.setString(3, category.getType());

            statement.executeUpdate();

            try (ResultSet generatedKeys = statement.getGeneratedKeys()) {
                if (generatedKeys.next()) {
                    category.setId(generatedKeys.getInt(1));
                }
            }

            return category;

        } catch (Exception e) {
            throw new RuntimeException("Failed to add category", e);
        }
    }

    public List<Category> getAllCategories(int userId) {

        List<Category> categories = new ArrayList<>();

        String sql = "SELECT * FROM categories WHERE user_id = ? ORDER BY type, name";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setInt(1, userId);

            try (ResultSet resultSet = statement.executeQuery()) {
                while (resultSet.next()) {

                    Category category = new Category();

                    category.setId(resultSet.getInt("id"));
                    category.setUserId(resultSet.getInt("user_id"));
                    category.setName(resultSet.getString("name"));
                    category.setType(resultSet.getString("type"));

                    categories.add(category);
                }
            }

        } catch (Exception e) {
            throw new RuntimeException("Failed to load categories", e);
        }

        return categories;
    }

    public Category updateCategory(Category category) {

        String sql = "UPDATE categories SET name = ?, type = ? WHERE id = ? AND user_id = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setString(1, category.getName());
            statement.setString(2, category.getType());
            statement.setInt(3, category.getId());
            statement.setInt(4, category.getUserId());

            int updatedRows = statement.executeUpdate();
            if (updatedRows == 0) {
                throw new IllegalArgumentException("Category not found");
            }

            return category;

        } catch (Exception e) {
            if (e instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e;
            }
            throw new RuntimeException("Failed to update category", e);
        }
    }

    public int countTransactionsByCategory(int id, int userId) {

        String sql = "SELECT COUNT(*) FROM transactions WHERE category_id = ? AND user_id = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setInt(1, id);
            statement.setInt(2, userId);

            try (ResultSet resultSet = statement.executeQuery()) {
                if (resultSet.next()) {
                    return resultSet.getInt(1);
                }
            }

        } catch (Exception e) {
            throw new RuntimeException("Failed to count category transactions", e);
        }

        return 0;
    }

    public void deleteCategory(int id, int userId) {

        int usageCount = countTransactionsByCategory(id, userId);
        if (usageCount > 0) {
            throw new IllegalStateException("Category is used by " + usageCount + " transaction(s)");
        }

        String sql = "DELETE FROM categories WHERE id = ? AND user_id = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setInt(1, id);
            statement.setInt(2, userId);
            int deletedRows = statement.executeUpdate();
            if (deletedRows == 0) {
                throw new IllegalArgumentException("Category not found");
            }

        } catch (Exception e) {
            if (e instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e;
            }
            if (e instanceof IllegalStateException) {
                throw (IllegalStateException) e;
            }
            throw new RuntimeException("Failed to delete category", e);
        }
    }
}
