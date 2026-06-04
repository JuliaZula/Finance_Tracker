package com.finance.dao;

import com.finance.model.Goal;
import com.finance.util.DatabaseConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

public class GoalDAO {

    public Goal addGoal(Goal goal) {

        String sql = "INSERT INTO goals(user_id, title, target_amount, current_amount) VALUES (?, ?, ?, ?)";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)
        ) {

            statement.setInt(1, goal.getUserId());
            statement.setString(2, goal.getTitle());
            statement.setDouble(3, goal.getTargetAmount());
            statement.setDouble(4, goal.getCurrentAmount());

            statement.executeUpdate();

            try (ResultSet generatedKeys = statement.getGeneratedKeys()) {
                if (generatedKeys.next()) {
                    goal.setId(generatedKeys.getInt(1));
                }
            }

            return goal;

        } catch (Exception e) {
            throw new RuntimeException("Failed to add goal", e);
        }
    }

    public List<Goal> getAllGoals(int userId) {

        List<Goal> goals = new ArrayList<>();

        String sql = "SELECT * FROM goals WHERE user_id = ? ORDER BY id";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setInt(1, userId);

            try (ResultSet resultSet = statement.executeQuery()) {
                while (resultSet.next()) {

                    Goal goal = new Goal();

                    goal.setId(resultSet.getInt("id"));
                    goal.setUserId(resultSet.getInt("user_id"));
                    goal.setTitle(resultSet.getString("title"));
                    goal.setTargetAmount(resultSet.getDouble("target_amount"));
                    goal.setCurrentAmount(resultSet.getDouble("current_amount"));

                    goals.add(goal);
                }
            }

        } catch (Exception e) {
            throw new RuntimeException("Failed to load goals", e);
        }

        return goals;
    }

    public void updateGoal(Goal goal) {

        String sql = "UPDATE goals SET title = ?, target_amount = ?, current_amount = ? WHERE id = ? AND user_id = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setString(1, goal.getTitle());
            statement.setDouble(2, goal.getTargetAmount());
            statement.setDouble(3, goal.getCurrentAmount());
            statement.setInt(4, goal.getId());
            statement.setInt(5, goal.getUserId());

            int updatedRows = statement.executeUpdate();
            if (updatedRows == 0) {
                throw new IllegalArgumentException("Goal not found");
            }

        } catch (Exception e) {
            if (e instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e;
            }
            throw new RuntimeException("Failed to update goal", e);
        }
    }

    public void deleteGoal(int id, int userId) {

        String sql = "DELETE FROM goals WHERE id = ? AND user_id = ?";

        try (
                Connection connection = DatabaseConnection.getConnection();
                PreparedStatement statement = connection.prepareStatement(sql)
        ) {

            statement.setInt(1, id);
            statement.setInt(2, userId);
            int deletedRows = statement.executeUpdate();
            if (deletedRows == 0) {
                throw new IllegalArgumentException("Goal not found");
            }

        } catch (Exception e) {
            if (e instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e;
            }
            throw new RuntimeException("Failed to delete goal", e);
        }
    }
}
