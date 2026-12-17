CREATE TABLE quiz (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    description   TEXT,
    type          TEXT NOT NULL,
    settings_json TEXT,
    created_at    TEXT NOT NULL
);

CREATE TABLE question (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id       INTEGER NOT NULL REFERENCES quiz (id) ON DELETE CASCADE,
    position      INTEGER NOT NULL,
    type          TEXT,
    text          TEXT NOT NULL,
    explanation   TEXT,
    options_json  TEXT NOT NULL DEFAULT '[]',
    settings_json TEXT,
    points        INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX idx_question_quiz ON question (quiz_id, position);

CREATE TABLE media (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id INTEGER NOT NULL REFERENCES question (id) ON DELETE CASCADE,
    position    INTEGER NOT NULL DEFAULT 0,
    kind        TEXT NOT NULL,
    role        TEXT NOT NULL,
    path        TEXT NOT NULL
);
CREATE INDEX idx_media_question ON media (question_id, position);
