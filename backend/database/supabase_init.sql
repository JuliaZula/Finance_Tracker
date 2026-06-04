CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(150) NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('INCOME', 'EXPENSE'))
);

CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    type VARCHAR(50) NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    amount DOUBLE PRECISION NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    recurring BOOLEAN DEFAULT FALSE,
    recurrence_frequency VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    target_amount DOUBLE PRECISION NOT NULL,
    current_amount DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);

INSERT INTO users (name, email, password)
SELECT 'Hesam', 'hesam@example.com', '12345'
WHERE NOT EXISTS (
    SELECT 1
    FROM users
    WHERE email = 'hesam@example.com'
);

INSERT INTO categories (user_id, name, type)
SELECT u.id, c.name, c.type
FROM users u
CROSS JOIN (VALUES
    ('Salary', 'INCOME'),
    ('Food', 'EXPENSE'),
    ('Rent', 'EXPENSE'),
    ('Transport', 'EXPENSE'),
    ('Entertainment', 'EXPENSE'),
    ('Subscriptions', 'EXPENSE')
) AS c(name, type)
WHERE u.email = 'hesam@example.com'
  AND NOT EXISTS (
      SELECT 1
      FROM categories existing
      WHERE existing.user_id = u.id
        AND existing.name = c.name
        AND existing.type = c.type
  );

INSERT INTO transactions (user_id, category_id, type, amount, description, date, recurring, recurrence_frequency)
SELECT u.id, c.id, sample.type, sample.amount, sample.description, sample.date::date, sample.recurring, sample.recurrence_frequency
FROM users u
CROSS JOIN (VALUES
    ('Salary', 'INCOME', 1200.00, 'Monthly salary', '2026-01-05', TRUE, 'MONTHLY'),
    ('Salary', 'INCOME', 1200.00, 'Monthly salary', '2026-02-05', TRUE, 'MONTHLY'),
    ('Salary', 'INCOME', 1200.00, 'Monthly salary', '2026-03-05', TRUE, 'MONTHLY'),
    ('Salary', 'INCOME', 1200.00, 'Monthly salary', '2026-04-05', TRUE, 'MONTHLY'),
    ('Salary', 'INCOME', 1200.00, 'Monthly salary', '2026-05-05', TRUE, 'MONTHLY'),
    ('Salary', 'INCOME', 1200.00, 'Monthly salary', '2026-06-01', TRUE, 'MONTHLY'),
    ('Rent', 'EXPENSE', 750.00, 'Apartment rent', '2026-01-01', TRUE, 'MONTHLY'),
    ('Rent', 'EXPENSE', 750.00, 'Apartment rent', '2026-02-01', TRUE, 'MONTHLY'),
    ('Rent', 'EXPENSE', 750.00, 'Apartment rent', '2026-03-01', TRUE, 'MONTHLY'),
    ('Rent', 'EXPENSE', 750.00, 'Apartment rent', '2026-04-01', TRUE, 'MONTHLY'),
    ('Rent', 'EXPENSE', 750.00, 'Apartment rent', '2026-05-01', TRUE, 'MONTHLY'),
    ('Rent', 'EXPENSE', 750.00, 'Apartment rent', '2026-06-01', TRUE, 'MONTHLY'),
    ('Transport', 'EXPENSE', 15.00, 'Metro pass', '2026-01-08', TRUE, 'WEEKLY'),
    ('Transport', 'EXPENSE', 15.00, 'Metro pass', '2026-02-10', TRUE, 'WEEKLY'),
    ('Transport', 'EXPENSE', 15.00, 'Metro pass', '2026-03-12', TRUE, 'WEEKLY'),
    ('Transport', 'EXPENSE', 15.00, 'Metro pass', '2026-04-14', TRUE, 'WEEKLY'),
    ('Transport', 'EXPENSE', 15.00, 'Metro pass', '2026-05-16', TRUE, 'WEEKLY'),
    ('Subscriptions', 'EXPENSE', 12.99, 'Streaming subscription', '2026-01-15', TRUE, 'MONTHLY'),
    ('Subscriptions', 'EXPENSE', 12.99, 'Streaming subscription', '2026-02-15', TRUE, 'MONTHLY'),
    ('Subscriptions', 'EXPENSE', 12.99, 'Streaming subscription', '2026-03-15', TRUE, 'MONTHLY'),
    ('Subscriptions', 'EXPENSE', 12.99, 'Streaming subscription', '2026-04-15', TRUE, 'MONTHLY'),
    ('Subscriptions', 'EXPENSE', 12.99, 'Streaming subscription', '2026-05-15', TRUE, 'MONTHLY'),
    ('Subscriptions', 'EXPENSE', 12.99, 'Streaming subscription', '2026-06-15', TRUE, 'MONTHLY'),
    ('Salary', 'INCOME', 300.00, 'Freelance project', '2026-03-20', FALSE, NULL),
    ('Food', 'EXPENSE', 85.40, 'Weekly groceries', '2026-01-12', FALSE, NULL),
    ('Food', 'EXPENSE', 92.10, 'Weekly groceries', '2026-02-18', FALSE, NULL),
    ('Food', 'EXPENSE', 78.25, 'Weekly groceries', '2026-03-22', FALSE, NULL),
    ('Food', 'EXPENSE', 25.50, 'Lunch with team', '2026-04-09', FALSE, NULL),
    ('Food', 'EXPENSE', 41.30, 'Restaurant dinner', '2026-05-26', FALSE, NULL),
    ('Entertainment', 'EXPENSE', 45.00, 'Cinema tickets', '2026-02-22', FALSE, NULL),
    ('Entertainment', 'EXPENSE', 120.00, 'Concert tickets', '2026-05-18', FALSE, NULL)
) AS sample(category_name, type, amount, description, date, recurring, recurrence_frequency)
JOIN categories c
  ON c.user_id = u.id
 AND c.name = sample.category_name
 AND c.type = sample.type
WHERE u.email = 'hesam@example.com'
  AND NOT EXISTS (
      SELECT 1
      FROM transactions existing
      WHERE existing.user_id = u.id
  );

INSERT INTO goals (user_id, title, target_amount, current_amount)
SELECT u.id, sample.title, sample.target_amount, sample.current_amount
FROM users u
CROSS JOIN (VALUES
    ('Buy a laptop', 1000.00, 250.00),
    ('Emergency fund', 2000.00, 850.00)
) AS sample(title, target_amount, current_amount)
WHERE u.email = 'hesam@example.com'
  AND NOT EXISTS (
      SELECT 1
      FROM goals existing
      WHERE existing.user_id = u.id
  );
