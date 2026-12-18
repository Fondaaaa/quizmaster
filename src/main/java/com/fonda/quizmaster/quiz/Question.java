package com.fonda.quizmaster.quiz;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "question")
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id")
    private Quiz quiz;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    private int position;

    /** Null = use the quiz's default type. */
    @Enumerated(EnumType.STRING)
    private QuestionKind type;

    @Column(nullable = false)
    private String text;

    /** Optional text shown on reveal. */
    private String explanation;

    @Convert(converter = JsonConverters.Options.class)
    @Column(name = "options_json", nullable = false)
    private List<McOption> options = new ArrayList<>();

    private int points = 1;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<Media> media = new ArrayList<>();

    protected Question() {}

    public Question(String text, QuestionKind type, List<McOption> options) {
        this.text = text;
        this.type = type;
        this.options = new ArrayList<>(options);
    }

    public void addMedia(Media item) {
        item.setQuestion(this);
        media.add(item);
    }

    public Long getId() { return id; }
    public Quiz getQuiz() { return quiz; }
    void setQuiz(Quiz quiz) { this.quiz = quiz; }
    public Category getCategory() { return category; }
    void setCategory(Category category) { this.category = category; }
    public int getPosition() { return position; }
    public void setPosition(int position) { this.position = position; }
    public QuestionKind getType() { return type; }
    public void setType(QuestionKind type) { this.type = type; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public List<McOption> getOptions() { return options; }
    public void setOptions(List<McOption> options) { this.options = new ArrayList<>(options); }
    public int getPoints() { return points; }
    public void setPoints(int points) { this.points = points; }
    public List<Media> getMedia() { return media; }
}
