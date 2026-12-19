package com.fonda.quizmaster.web;

import com.fonda.quizmaster.quiz.QuizImportExportService;
import com.fonda.quizmaster.quiz.QuizService;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryOrderRequest;
import com.fonda.quizmaster.web.dto.CategoryRequest;
import com.fonda.quizmaster.web.dto.OrderRequest;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import com.fonda.quizmaster.web.dto.QuizSummary;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/admin")
public class QuizAdminController {

    private final QuizService quizService;
    private final QuizImportExportService importExportService;

    public QuizAdminController(QuizService quizService, QuizImportExportService importExportService) {
        this.quizService = quizService;
        this.importExportService = importExportService;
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

    @GetMapping("/quizzes/{id}/export")
    public ResponseEntity<StreamingResponseBody> exportQuiz(@PathVariable Long id) {
        QuizImportExportService.ExportedArchive archive = importExportService.prepareExport(id);
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(archive.filename())
                .build();
        StreamingResponseBody body = out -> importExportService.writeArchive(archive, out);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/zip"))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(body);
    }

    @PostMapping(path = "/quizzes/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public QuizDetail importQuiz(@RequestParam("file") MultipartFile file) {
        return importExportService.importQuiz(file);
    }

    @PostMapping("/quizzes/{quizId}/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryDetail addCategory(@PathVariable Long quizId, @Valid @RequestBody CategoryRequest body) {
        return quizService.addCategory(quizId, body);
    }

    @PutMapping("/categories/{id}")
    public CategoryDetail updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest body) {
        return quizService.updateCategory(id, body);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) {
        quizService.deleteCategory(id);
    }

    @PutMapping("/quizzes/{quizId}/categories/order")
    public QuizDetail reorderCategories(@PathVariable Long quizId, @Valid @RequestBody CategoryOrderRequest body) {
        return quizService.reorderCategories(quizId, body.categoryIds());
    }

    @PostMapping("/categories/{categoryId}/questions")
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionResponse addQuestionToCategory(
            @PathVariable Long categoryId, @Valid @RequestBody QuestionRequest body) {
        return quizService.addQuestionToCategory(categoryId, body);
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

    @PutMapping("/categories/{categoryId}/order")
    public CategoryDetail reorderCategoryQuestions(
            @PathVariable Long categoryId, @Valid @RequestBody OrderRequest body) {
        return quizService.reorderCategoryQuestions(categoryId, body.questionIds());
    }
}
