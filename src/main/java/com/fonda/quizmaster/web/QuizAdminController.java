package com.fonda.quizmaster.web;

import com.fonda.quizmaster.quiz.QuizService;
import com.fonda.quizmaster.web.dto.OrderRequest;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import com.fonda.quizmaster.web.dto.QuizSummary;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class QuizAdminController {

    private final QuizService quizService;

    public QuizAdminController(QuizService quizService) {
        this.quizService = quizService;
    }

    @GetMapping("/quizzes")
    public List<QuizSummary> listQuizzes() {
        return quizService.listQuizzes();
    }

    @PostMapping("/quizzes")
    @ResponseStatus(HttpStatus.CREATED)
    public QuizDetail createQuiz(@Valid @RequestBody QuizRequest body) {
        return quizService.createQuiz(body);
    }

    @GetMapping("/quizzes/{id}")
    public QuizDetail getQuiz(@PathVariable Long id) {
        return quizService.getQuiz(id);
    }

    @PutMapping("/quizzes/{id}")
    public QuizDetail updateQuiz(@PathVariable Long id, @Valid @RequestBody QuizRequest body) {
        return quizService.updateQuiz(id, body);
    }

    @DeleteMapping("/quizzes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteQuiz(@PathVariable Long id) {
        quizService.deleteQuiz(id);
    }

    @PostMapping("/quizzes/{id}/questions")
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionResponse addQuestion(@PathVariable Long id, @Valid @RequestBody QuestionRequest body) {
        return quizService.addQuestion(id, body);
    }

    @PutMapping("/questions/{id}")
    public QuestionResponse updateQuestion(@PathVariable Long id, @Valid @RequestBody QuestionRequest body) {
        return quizService.updateQuestion(id, body);
    }

    @DeleteMapping("/questions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteQuestion(@PathVariable Long id) {
        quizService.deleteQuestion(id);
    }

    @PutMapping("/quizzes/{id}/order")
    public QuizDetail reorderQuestions(@PathVariable Long id, @Valid @RequestBody OrderRequest body) {
        return quizService.reorder(id, body.questionIds());
    }
}
