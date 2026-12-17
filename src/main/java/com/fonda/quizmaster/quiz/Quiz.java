package com.fonda.quizmaster.quiz;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "quiz")
public class Quiz {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String description;

    /** Default question type for this quiz; picks the engine. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private QuestionKind type;

    @Convert(converter = JsonConverters.Settings.class)
    @Column(name = "settings_json")
    private QuizSettings settings = QuizSettings.defaults();

    @Convert(converter = JsonConverters.IsoInstant.class) // ISO text; the SQLite driver can't round-trip timestamps
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "quiz", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<Question> questions = new ArrayList<>();

    protected Quiz() {}

    public Quiz(String name, String description, QuestionKind type) {
        this.name = name;
        this.description = description;
        this.type = type;
    }

    public void addQuestion(Question question) {
        question.setQuiz(this);
        questions.add(question);
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public QuestionKind getType() { return type; }
    public void setType(QuestionKind type) { this.type = type; }
    public QuizSettings getSettings() { return settings; }
    public void setSettings(QuizSettings settings) { this.settings = settings; }
    public Instant getCreatedAt() { return createdAt; }
    public List<Question> getQuestions() { return questions; }
}
