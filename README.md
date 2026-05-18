# Zend PHP Certified Engineer Mock Exam

Local project built with plain HTML, CSS, and JavaScript to simulate a Zend-style PHP certification exam.

## Features

- Static local app, no framework required
- Question bank stored in `questions.json`
- `75` questions per attempt
- `90` minute timer
- Topic-balanced exam generation
- Shuffled question order and shuffled answer choices
- Single-answer and selected multi-answer questions
- Final score with `Passed` or `Failed`
- Short review of incorrect answers at the end
- `500` questions in the bank
- Extra trick questions around coercion, precedence, `strpos`, `empty`, `isset`, `match`, `switch`, PDO, autoloading, and PHP 8.x features

## Certification Reference

Official sources consulted on May 18, 2026:

1. Zend PHP Certification Exam  
   https://www.zend.com/training/php-certification-exam
2. Zend Certification Program FAQ  
   https://www.zend.com/training/certification-program-faq

### Confirmed from official sources

- The relevant certification is `Zend PHP Certified Engineer`
- The current page says the exam covers topics through `PHP 8.4`
- The topic areas include PHP Basics, Functions, Data Formats and Types, Web Features, OOP, Security, I/O, Strings and Patterns, Databases/SQL, Arrays, Error Handling, and related PHP concepts

### Historical exam format used for this simulator

- The historical FAQ describes the PHP exam as `75 questions` in `90 minutes`
- The historical FAQ also describes mixed question types:
  - single-answer multiple choice
  - multiple-answer multiple choice
  - free-form typed answers

### Simplifications in this implementation

- This simulator uses only `single-answer` and `multiple-answer` questions
- The simulated passing threshold is `70%`
- The current official certification page does not clearly publish a passing percentage, so this threshold is an approximation for the local simulator, not a confirmed official rule

## Project Files

- `index.html`: main page
- `styles.css`: UI styling
- `app.js`: exam logic
- `questions.json`: question bank
- `Dockerfile`: static server image using nginx
- `docker-compose.yml`: local container startup

## Run Locally

### Option 1: PHP built-in server

```bash
cd ~/Documentos/estudos/php
php -S localhost:8080
```

Open:

`http://localhost:8080`

### Option 2: Python static server

```bash
cd ~/Documentos/estudos/php
python3 -m http.server 8080
```

Open:

`http://localhost:8080`

### Option 3: Docker

```bash
cd ~/Documentos/estudos/php
docker compose up --build
```

Open:

`http://localhost:8080`

## Question Format

Each question supports:

- `mode: "single"` for one correct answer
- `mode: "multiple"` for more than one correct answer
- `answer` as a number for single-answer items
- `answer` as an array of indexes for multiple-answer items

## Customization

- Edit `questions.json` to add or replace questions
- Each attempt uses `75` questions with topic quotas defined in `app.js`
- If you want more variety, expand the bank while keeping the same JSON structure
# prova_php
