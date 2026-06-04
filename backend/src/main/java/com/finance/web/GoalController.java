package com.finance.web;

import com.finance.dao.GoalDAO;
import com.finance.model.Goal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/goals")
public class GoalController {

    private final GoalDAO goalDAO = new GoalDAO();

    @PostMapping
    public Goal addGoal(@RequestBody Goal goal) {

        validateUserId(goal.getUserId());
        return goalDAO.addGoal(goal);
    }

    @GetMapping
    public List<Goal> getAllGoals(@RequestParam int userId) {

        validateUserId(userId);
        return goalDAO.getAllGoals(userId);
    }

    @PutMapping("/{id}")
    public Goal updateGoal(@PathVariable int id, @RequestParam int userId, @RequestBody Goal goal) {

        goal.setId(id);
        goal.setUserId(userId);
        validateUserId(goal.getUserId());
        try {
            goalDAO.updateGoal(goal);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, e.getMessage(), e);
        }

        return goal;
    }

    @DeleteMapping("/{id}")
    public String deleteGoal(@PathVariable int id, @RequestParam int userId) {

        validateUserId(userId);
        try {
            goalDAO.deleteGoal(id, userId);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, e.getMessage(), e);
        }

        return "Goal deleted successfully";
    }

    private void validateUserId(int userId) {
        if (userId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User id is required");
        }
    }
}
