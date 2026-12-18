package com.fonda.quizmaster.quiz;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "category")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id")
    private Quiz quiz;

    private int position;

    @Column(nullable = false)
    private String name;

    private String description;

    /** Default question type for questions in this category. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private QuestionKind type;

    @Column(name = "default_points", nullable = false)
    private int defaultPoints = 1;

    @OneToMany(mappedBy = "category", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<Question> questions = new ArrayList<>();

    protected Category() {}

    public Category(String name, String description, QuestionKind type, int defaultPoints) {
        this.name = name;
        this.description = description;
        this.type = type;
        this.defaultPoints = defaultPoints;
    }

    public void addQuestion(Question question) {
        question.setCategory(this);
        if (this.quiz != null && question.getQuiz() == null) {
            question.setQuiz(this.quiz);
        }
        questions.add(question);
    }

    public Long getId() { return id; }
    public Quiz getQuiz() { return quiz; }
    void setQuiz(Quiz quiz) { this.quiz = quiz; }
    public int getPosition() { return position; }
    public void setPosition(int position) { this.position = position; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public QuestionKind getType() { return type; }
    public void setType(QuestionKind type) { this.type = type; }
    public int getDefaultPoints() { return defaultPoints; }
    public void setDefaultPoints(int defaultPoints) { this.defaultPoints = defaultPoints; }
    public List<Question> getQuestions() { return questions; }
}
