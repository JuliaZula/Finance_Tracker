package com.finance.util;

import java.io.BufferedReader;
import java.io.FileReader;
import java.sql.Connection;
import java.sql.Statement;

public class SchemaRunner {

    public static void runSchema(String filePath) {

        try (
                Connection connection = DatabaseConnection.getConnection();
                Statement statement = connection.createStatement();
                BufferedReader reader = new BufferedReader(new FileReader(filePath))
        ) {

            StringBuilder sql = new StringBuilder();
            String line;

            while ((line = reader.readLine()) != null) {
                sql.append(line);
            }

            statement.execute(sql.toString());

            System.out.println("Schema executed successfully.");

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}