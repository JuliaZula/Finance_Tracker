package com.finance.util;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DatabaseConnection {

    private static String url = "jdbc:postgresql://db.ddoebxphboqkaaakidug.supabase.co:5432/postgres?sslmode=require&connectTimeout=5&socketTimeout=10";
    private static String user = "postgres";
    private static String password = "qvLemLZQ2HKGMKFy";

    static {
        loadFromEnvironment();
    }

    public static void configure(String jdbcUrl, String jdbcUser, String jdbcPassword) {
        if (jdbcUrl != null && !jdbcUrl.isBlank()) {
            url = jdbcUrl;
        }
        if (jdbcUser != null && !jdbcUser.isBlank()) {
            user = jdbcUser;
        }
        if (jdbcPassword != null) {
            password = jdbcPassword;
        }
    }

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(url, user, password);
    }

    public static String getUrl() {
        return url;
    }

    private static void loadFromEnvironment() {
        String envUrl = System.getenv("DB_URL");
        String envUser = System.getenv("DB_USERNAME");
        String envPassword = System.getenv("DB_PASSWORD");

        if (envUrl != null && !envUrl.isBlank()) {
            url = envUrl;
        }
        if (envUser != null && !envUser.isBlank()) {
            user = envUser;
        }
        if (envPassword != null) {
            password = envPassword;
        }
    }

}
