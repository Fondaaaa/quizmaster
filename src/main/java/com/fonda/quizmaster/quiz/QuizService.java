package com.fonda.quizmaster.quiz;

import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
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
    private final QuestionRepository questions;
    private final MediaStorage mediaStorage;

    public QuizService(QuizRepository quizzes, QuestionRepository questions, MediaStorage mediaStorage) {
        this.quizzes = quizzes;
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
        Quiz quiz = new Quiz(req.name(), req.description(), req.type());
        quiz.setSettings(req.settings() != null ? req.settings() : QuizSettings.defaults());
        return QuizDetail.from(quizzes.saveAndFlush(quiz));
    }

    public QuizDetail updateQuiz(Long id, QuizRequest req) {
        Quiz quiz = findQuiz(id);
        quiz.setName(req.name());
        quiz.setDescription(req.description());
        quiz.setType(req.type());
        if (req.settings() != null) {
            quiz.setSettings(req.settings());
        }
        return QuizDetail.from(quizzes.saveAndFlush(quiz));
    }

    public void deleteQuiz(Long id) {
        Quiz quiz = findQuiz(id);
        List<String> mediaPaths = quiz.getQuestions().stream()
                .flatMap(q -> q.getMedia().stream())
                .map(Media::getPath)
                .toList();
        quizzes.delete(quiz);
        quizzes.flush();
        mediaPaths.forEach(mediaStorage::deleteQuietly);
    }

    public QuestionResponse addQuestion(Long quizId, QuestionRequest req) {
        Quiz quiz = findQuiz(quizId);
        List<McOption> options = validateOptions(req.options());

        Question question = new Question(req.text(), req.type(), options);
        question.setExplanation(req.explanation());
        int nextPosition = quiz.getQuestions().isEmpty()
                ? 0
                : quiz.getQuestions().getLast().getPosition() + 1;
        question.setPosition(nextPosition);
        int points = req.points() != null ? req.points() : quiz.getSettings().defaultPoints();
        question.setPoints(points);

        quiz.addQuestion(question);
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
        int points = req.points() != null
                ? req.points()
                : question.getQuiz().getSettings().defaultPoints();
        question.setPoints(points);

        return QuestionResponse.from(questions.saveAndFlush(question));
    }

    public void deleteQuestion(Long id) {
        Question question = findQuestion(id);
        List<String> mediaPaths = question.getMedia().stream()
                .map(Media::getPath)
                .toList();
        Quiz quiz = question.getQuiz();
        quiz.getQuestions().remove(question);
        List<Question> remaining = quiz.getQuestions();
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i);
        }
        quizzes.saveAndFlush(quiz);
        mediaPaths.forEach(mediaStorage::deleteQuietly);
    }

    public QuizDetail reorder(Long quizId, List<Long> orderedQuestionIds) {
        Quiz quiz = findQuiz(quizId);
        if (orderedQuestionIds == null) {
            throw new BadRequestException("Question ids are required");
        }

        Map<Long, Question> byId = new HashMap<>();
        for (Question q : quiz.getQuestions()) {
            byId.put(q.getId(), q);
        }

        if (orderedQuestionIds.size() != byId.size()) {
            throw new BadRequestException("Question ids must match the quiz's questions exactly");
        }

        Set<Long> seen = new HashSet<>();
        for (Long qId : orderedQuestionIds) {
            if (qId == null || !byId.containsKey(qId) || !seen.add(qId)) {
                throw new BadRequestException("Question ids must match the quiz's questions exactly");
            }
        }

        for (int i = 0; i < orderedQuestionIds.size(); i++) {
            byId.get(orderedQuestionIds.get(i)).setPosition(i);
        }
        quiz.getQuestions().sort(Comparator.comparingInt(Question::getPosition));
        quizzes.saveAndFlush(quiz);
        return QuizDetail.from(quiz);
    }

    private Quiz findQuiz(Long id) {
        return quizzes.findById(id)
                .orElseThrow(() -> new NotFoundException("Quiz not found: " + id));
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
