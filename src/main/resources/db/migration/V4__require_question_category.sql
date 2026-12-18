INSERT INTO category (quiz_id, position, name, type, default_points)
SELECT q.id, 0, 'General', q.type, 1
FROM quiz q
WHERE EXISTS (SELECT 1 FROM question qs WHERE qs.quiz_id = q.id AND qs.category_id IS NULL)
  AND NOT EXISTS (SELECT 1 FROM category c WHERE c.quiz_id = q.id AND c.position = 0);

UPDATE question qs
SET category_id = (
    SELECT c.id FROM category c WHERE c.quiz_id = qs.quiz_id ORDER BY c.position ASC LIMIT 1
)
WHERE qs.category_id IS NULL;

ALTER TABLE question ALTER COLUMN category_id SET NOT NULL;
DROP INDEX idx_question_quiz;
ALTER TABLE question DROP COLUMN quiz_id;

UPDATE quiz SET settings_json = NULL;
ALTER TABLE quiz DROP COLUMN type;
