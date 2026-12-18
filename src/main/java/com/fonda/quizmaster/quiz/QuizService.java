package com.fonda.quizmaster.quiz;

import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryRequest;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import com.fonda.quizmaster.web.dto.QuizSummary;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class QuizService {

    private final QuizRepository quizzes;
    private final CategoryRepository categories;
    private final QuestionRepository questions;
    private final MediaStorage mediaStorage;

    public QuizService(
            QuizRepository quizzes,
            CategoryRepository categories,
            QuestionRepository questions,
            MediaStorage mediaStorage) {
        this.quizzes = quizzes;
        this.categories = categories;
        this.questions = questions;
        this.mediaStorage = mediaStorage;
    }

    @Transactional(readOnly = true)
    public List<QuizSummary> listQuizzes() {
        return quizzes.findAll(Sort.by("id")).stream()
                .map(QuizSummary::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuizDetail getQuiz(Long id) {
        return QuizDetail.from(findQuiz(id));
    }

    public QuizDetail createQuiz(QuizRequest req) {
        Quiz quiz = new Quiz(req.name(), req.description());
        quiz.setSettings(req.settings() != null ? req.settings() : QuizSettings.defaults());
        return QuizDetail.from(quizzes.saveAndFlush(quiz));
    }

    public QuizDetail updateQuiz(Long id, QuizRequest req) {
        Quiz quiz = findQuiz(id);
        quiz.setName(req.name());
        quiz.setDescription(req.description());
        if (req.settings() != null) {
            QuizSettings next = req.settings();
            if (isPointScaleLocked(next)) {
                int maxSlots = next.pointScale().size();
                for (Category category : quiz.getCategories()) {
                    if (category.getQuestions().size() > maxSlots) {
                        throw new BadRequestException(
                                "Category '" + category.getName() + "' has "
                                        + category.getQuestions().size()
                                        + " questions, exceeding strict point scale size of " + maxSlots);
                    }
                }
            }
            quiz.setSettings(next);
            if (isPointScaleLocked(next)) {
                for (Category category : quiz.getCategories()) {
                    syncCategoryPointsToScale(category, next.pointScale());
                }
            }
        }
        return QuizDetail.from(quizzes.saveAndFlush(quiz));
    }

    public void deleteQuiz(Long id) {
        Quiz quiz = findQuiz(id);
        List<String> mediaPaths = quiz.getCategories().stream()
                .flatMap(c -> c.getQuestions().stream())
                .flatMap(q -> q.getMedia().stream())
                .map(Media::getPath)
                .toList();
        quizzes.delete(quiz);
        quizzes.flush();
        mediaPaths.forEach(mediaStorage::deleteQuietly);
    }

    public CategoryDetail addCategory(Long quizId, CategoryRequest req) {
        Quiz quiz = findQuiz(quizId);
        int defaultPoints = req.defaultPoints() != null ? req.defaultPoints() : 1;
        Category category = new Category(req.name(), req.description(), req.type(), defaultPoints);
        int nextPosition = quiz.getCategories().isEmpty()
                ? 0
                : quiz.getCategories().getLast().getPosition() + 1;
        category.setPosition(nextPosition);

        quiz.addCategory(category);
        categories.saveAndFlush(category);
        return CategoryDetail.from(category);
    }

    public CategoryDetail updateCategory(Long id, CategoryRequest req) {
        Category category = findCategory(id);
        category.setName(req.name());
        category.setDescription(req.description());
        category.setType(req.type());
        if (req.defaultPoints() != null) {
            category.setDefaultPoints(req.defaultPoints());
        }
        return CategoryDetail.from(categories.saveAndFlush(category));
    }

    public void deleteCategory(Long id) {
        Category category = findCategory(id);
        List<String> mediaPaths = category.getQuestions().stream()
                .flatMap(q -> q.getMedia().stream())
                .map(Media::getPath)
                .toList();
        Quiz quiz = category.getQuiz();
        quiz.getCategories().remove(category);
        List<Category> remaining = quiz.getCategories();
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i);
        }
        quizzes.saveAndFlush(quiz);
        mediaPaths.forEach(mediaStorage::deleteQuietly);
    }

    public QuizDetail reorderCategories(Long quizId, List<Long> orderedCategoryIds) {
        Quiz quiz = findQuiz(quizId);
        if (orderedCategoryIds == null) {
            throw new BadRequestException("Category ids are required");
        }

        Map<Long, Category> byId = new HashMap<>();
        for (Category c : quiz.getCategories()) {
            byId.put(c.getId(), c);
        }

        if (orderedCategoryIds.size() != byId.size()) {
            throw new BadRequestException("Category ids must match the quiz's categories exactly");
        }

        Set<Long> seen = new HashSet<>();
        for (Long cId : orderedCategoryIds) {
            if (cId == null || !byId.containsKey(cId) || !seen.add(cId)) {
                throw new BadRequestException("Category ids must match the quiz's categories exactly");
            }
        }

        for (int i = 0; i < orderedCategoryIds.size(); i++) {
            byId.get(orderedCategoryIds.get(i)).setPosition(i);
        }
        quiz.getCategories().sort(Comparator.comparingInt(Category::getPosition));
        quizzes.saveAndFlush(quiz);
        return QuizDetail.from(quiz);
    }

    public QuestionResponse addQuestionToCategory(Long categoryId, QuestionRequest req) {
        Category category = findCategory(categoryId);
        QuizSettings settings = category.getQuiz().getSettings();
        int nextSlotIndex = category.getQuestions().size();

        if (isPointScaleLocked(settings) && nextSlotIndex >= settings.pointScale().size()) {
            throw new BadRequestException(
                    "Category '" + category.getName()
                            + "' already has the maximum number of questions (" + settings.pointScale().size() + ")");
        }

        List<McOption> options = validateOptions(req.options());
        Question question = new Question(req.text(), req.type(), options);
        question.setExplanation(req.explanation());
        int nextPosition = category.getQuestions().isEmpty()
                ? 0
                : category.getQuestions().getLast().getPosition() + 1;
        question.setPosition(nextPosition);
        int points = resolveQuestionPoints(category, nextSlotIndex, req.points());
        question.setPoints(points);

        category.addQuestion(question);
        questions.saveAndFlush(question);
        return QuestionResponse.from(question);
    }

    public QuestionResponse updateQuestion(Long id, QuestionRequest req) {
        Question question = findQuestion(id);
        List<McOption> options = validateOptions(req.options());

        question.setText(req.text());
        question.setType(req.type());
        question.setExplanation(req.explanation());
        question.setOptions(options);
        int points = resolveQuestionPoints(question.getCategory(), question.getPosition(), req.points());
        question.setPoints(points);

        return QuestionResponse.from(questions.saveAndFlush(question));
    }

    public void deleteQuestion(Long id) {
        Question question = findQuestion(id);
        List<String> mediaPaths = question.getMedia().stream()
                .map(Media::getPath)
                .toList();
        Category category = question.getCategory();
        category.getQuestions().remove(question);
        List<Question> remaining = category.getQuestions();
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i);
        }
        QuizSettings settings = category.getQuiz().getSettings();
        if (isPointScaleLocked(settings)) {
            syncCategoryPointsToScale(category, settings.pointScale());
        }
        categories.saveAndFlush(category);
        mediaPaths.forEach(mediaStorage::deleteQuietly);
    }

    public CategoryDetail reorderCategoryQuestions(Long categoryId, List<Long> orderedQuestionIds) {
        Category category = findCategory(categoryId);
        if (orderedQuestionIds == null) {
            throw new BadRequestException("Question ids are required");
        }

        Map<Long, Question> byId = new HashMap<>();
        for (Question q : category.getQuestions()) {
            byId.put(q.getId(), q);
        }

        if (orderedQuestionIds.size() != byId.size()) {
            throw new BadRequestException("Question ids must match the category's questions exactly");
        }

        Set<Long> seen = new HashSet<>();
        for (Long qId : orderedQuestionIds) {
            if (qId == null || !byId.containsKey(qId) || !seen.add(qId)) {
                throw new BadRequestException("Question ids must match the category's questions exactly");
            }
        }

        for (int i = 0; i < orderedQuestionIds.size(); i++) {
            byId.get(orderedQuestionIds.get(i)).setPosition(i);
        }
        category.getQuestions().sort(Comparator.comparingInt(Question::getPosition));
        QuizSettings settings = category.getQuiz().getSettings();
        if (isPointScaleLocked(settings)) {
            syncCategoryPointsToScale(category, settings.pointScale());
        }
        categories.saveAndFlush(category);
        return CategoryDetail.from(category);
    }

    private boolean isPointScaleLocked(QuizSettings settings) {
        return settings.strictShape() && !settings.pointScale().isEmpty();
    }

    private int resolveQuestionPoints(Category category, int slotIndex, Integer requestedPoints) {
        QuizSettings settings = category.getQuiz().getSettings();
        if (isPointScaleLocked(settings)) {
            return settings.pointScale().get(slotIndex);
        }
        return requestedPoints != null ? requestedPoints : defaultPointsForSlot(category, slotIndex);
    }

    private void syncCategoryPointsToScale(Category category, List<Integer> scale) {
        List<Question> catQuestions = category.getQuestions();
        for (int i = 0; i < catQuestions.size(); i++) {
            catQuestions.get(i).setPoints(scale.get(i));
        }
    }

    private int defaultPointsForSlot(Category category, int slotIndex) {
        List<Integer> scale = category.getQuiz().getSettings().pointScale();
        if (slotIndex >= 0 && slotIndex < scale.size()) {
            return scale.get(slotIndex);
        }
        return category.getDefaultPoints();
    }

    private Quiz findQuiz(Long id) {
        return quizzes.findById(id)
                .orElseThrow(() -> new NotFoundException("Quiz not found: " + id));
    }

    private Category findCategory(Long id) {
        return categories.findById(id)
                .orElseThrow(() -> new NotFoundException("Category not found: " + id));
    }

    private Question findQuestion(Long id) {
        return questions.findById(id)
                .orElseThrow(() -> new NotFoundException("Question not found: " + id));
    }

    private List<McOption> validateOptions(List<McOption> options) {
        if (options == null) {
            return List.of();
        }
        Set<String> seen = new HashSet<>();
        for (McOption option : options) {
            if (!seen.add(option.id())) {
                throw new BadRequestException("Duplicate option id: " + option.id());
            }
        }
        return options;
    }
}
