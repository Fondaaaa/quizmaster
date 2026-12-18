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

    @Convert(converter = JsonConverters.Settings.class)
    @Column(name = "settings_json")
    private QuizSettings settings = QuizSettings.defaults();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "quiz", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<Category> categories = new ArrayList<>();

    protected Quiz() {}

    public Quiz(String name, String description) {
        this.name = name;
        this.description = description;
    }

    public void addCategory(Category category) {
        category.setQuiz(this);
        categories.add(category);
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public QuizSettings getSettings() { return settings; }
    public void setSettings(QuizSettings settings) { this.settings = settings; }
    public Instant getCreatedAt() { return createdAt; }
    public List<Category> getCategories() { return categories; }
}
