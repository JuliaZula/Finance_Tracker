package com.finance.web;

import com.finance.dao.TransactionDAO;
import com.finance.model.Transaction;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/transactions")
public class TransactionController {

    private final TransactionDAO transactionDAO = new TransactionDAO();

    @PostMapping
    public Transaction addTransaction(@RequestBody Transaction transaction) {

        validateUserId(transaction.getUserId());
        return transactionDAO.addTransaction(transaction);
    }

    @GetMapping
    public List<Transaction> getAllTransactions(
            @RequestParam int userId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) LocalDate dateFrom,
            @RequestParam(required = false) LocalDate dateTo,
            @RequestParam(required = false) Double amountMin,
            @RequestParam(required = false) Double amountMax
    ) {

        validateUserId(userId);
        if (search != null || type != null || categoryId != null || dateFrom != null || dateTo != null || amountMin != null || amountMax != null) {
            return transactionDAO.getFilteredTransactions(userId, search, type, categoryId, dateFrom, dateTo, amountMin, amountMax);
        }

        return transactionDAO.getAllTransactions(userId);
    }

    @PutMapping("/{id}")
    public Transaction updateTransaction(@PathVariable int id, @RequestParam int userId, @RequestBody Transaction transaction) {

        transaction.setId(id);
        transaction.setUserId(userId);
        validateUserId(transaction.getUserId());
        try {
            transactionDAO.updateTransaction(transaction);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, e.getMessage(), e);
        }

        return transaction;
    }

    @DeleteMapping("/{id}")
    public String deleteTransaction(@PathVariable int id, @RequestParam int userId) {

        validateUserId(userId);
        try {
            transactionDAO.deleteTransaction(id, userId);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, e.getMessage(), e);
        }

        return "Transaction deleted successfully";
    }

    private void validateUserId(int userId) {
        if (userId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User id is required");
        }
    }
}
