package com.fonda.quizmaster.quiz;

import jakarta.persistence.*;

@Entity
@Table(name = "media")
public class Media {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id")
    private Question question;

    private int position;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MediaKind kind;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MediaRole role;

    /** Path relative to the media dir (generated name, never the client's). */
    @Column(nullable = false)
    private String path;

    protected Media() {}

    public Media(MediaKind kind, MediaRole role, String path) {
        this.kind = kind;
        this.role = role;
        this.path = path;
    }

    public Long getId() { return id; }
    public Question getQuestion() { return question; }
    void setQuestion(Question question) { this.question = question; }
    public int getPosition() { return position; }
    public void setPosition(int position) { this.position = position; }
    public MediaKind getKind() { return kind; }
    public MediaRole getRole() { return role; }
    public String getPath() { return path; }
}
