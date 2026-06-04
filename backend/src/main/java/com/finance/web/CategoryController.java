package com.finance.web;

import com.finance.dao.CategoryDAO;
import com.finance.model.Category;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/categories")
public class CategoryController {

    private final CategoryDAO categoryDAO = new CategoryDAO();

    @PostMapping
    public Category addCategory(@RequestBody Category category) {

        validateCategory(category);

        return categoryDAO.addCategory(category);
    }

    @GetMapping
    public List<Category> getAllCategories(@RequestParam int userId) {

        validateUserId(userId);
        return categoryDAO.getAllCategories(userId);
    }

    @PutMapping("/{id}")
    public Category updateCategory(@PathVariable int id, @RequestParam int userId, @RequestBody Category category) {

        category.setId(id);
        category.setUserId(userId);
        validateCategory(category);
        try {
            return categoryDAO.updateCategory(category);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, e.getMessage(), e);
        }
    }

    @DeleteMapping("/{id}")
    public String deleteCategory(@PathVariable int id, @RequestParam int userId) {

        validateUserId(userId);
        try {
            categoryDAO.deleteCategory(id, userId);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, e.getMessage(), e);
        }

        return "Category deleted successfully";
    }

    private void validateCategory(Category category) {
        validateUserId(category.getUserId());

        if (category.getName() == null || category.getName().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name is required");
        }

        if (!"INCOME".equals(category.getType()) && !"EXPENSE".equals(category.getType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category type must be INCOME or EXPENSE");
        }

        category.setName(category.getName().trim());
    }

    private void validateUserId(int userId) {
        if (userId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User id is required");
        }
    }
}
